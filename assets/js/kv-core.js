/* =====================================================================
   KiotViet E-Learning — Shared Core JS Engine (kv-core.js)
   Handles: SVG logo sprite, Adaptive Header/Footer/ToTop, Interactive
   Hero 72px Grid Canvas, Pointer Glow, Reveal, KPI Counter, CSV Sync,
   Smart Media Coordinator (auto-pause + lazy load), Ctrl+K Global Search,
   Shared Modals / Lightbox / Toast, LMS-safe Clipboard Copy.
   ===================================================================== */
(function () {
  'use strict';

  const CSV_PRIMARY = 'https://docs.google.com/spreadsheets/d/1qofU1zM9WJ9fDrxxrmziBUHiMQ0K9BQxh5fKthGrKYI/export?format=csv&gid=0';
  const CSV_BACKUP = 'https://docs.google.com/spreadsheets/d/1qofU1zM9WJ9fDrxxrmziBUHiMQ0K9BQxh5fKthGrKYI/gviz/tq?tqx=out:csv';
  const ARROW_DIAG_SVG = '<svg viewBox="0 0 17 17" aria-hidden="true"><path fill="currentColor" d="M15.625 0H.625C.28 0 0 .28 0 .625S.28 1.25.625 1.25h13.491L.183 15.183a.625.625 0 0 0 .884.884L15 2.134v13.491c0 .345.28.625.625.625s.625-.28.625-.625V.625C16.25.28 15.97 0 15.625 0Z"/></svg>';

  const NAV_ITEMS = [
    { key: 'retail', label: 'Retail', icon: 'fa-shop', path: 'retail/' },
    { key: 'fnb', label: 'FNB', icon: 'fa-utensils', path: 'fnb/' },
    { key: 'salon', label: 'Salon', icon: 'fa-spa', path: 'salon/' },
    { key: 'hotel', label: 'Hotel', icon: 'fa-hotel', path: 'hotel/' },
    { key: 'thuehkd', label: 'Thuế HKD', icon: 'fa-scale-balanced', path: 'thuehkd/' },
    { key: 'kivia', label: 'Kivia', icon: 'fa-calculator', path: 'kivia/' },
    { key: 'updates', label: 'Tính năng mới', icon: 'fa-bolt', path: 'tinh-nang-moi/', feature: true }
  ];

  // Shared state
  let currentPageKey = 'home';
  let globalLessons = [];
  let lessonsLoadedCallbacks = [];
  let registeredPlayers = new Set();
  let toastTimer = null;

  const PAGE_INDUSTRY_META = {
    retail: { label: 'KiotViet Retail', match: l => removeVietnameseTones(l.khoaHoc).includes('retail') },
    fnb: { label: 'KiotViet FNB', match: l => removeVietnameseTones(l.khoaHoc).includes('fnb') },
    salon: { label: 'KiotViet Salon', match: l => removeVietnameseTones(l.khoaHoc).includes('salon') },
    hotel: { label: 'KiotViet Hotel', match: l => removeVietnameseTones(l.khoaHoc).includes('hotel') },
    thuehkd: { label: 'Thuế HKD & Kế toán', match: l => { const k = removeVietnameseTones(l.khoaHoc); return k.includes('ke toan') || k.includes('thue'); } },
    kivia: { label: 'Kế toán Kivia', match: l => removeVietnameseTones(l.khoaHoc).includes('kivia') }
  };

  // ---------- Helpers ----------
  function removeVietnameseTones(str) {
    if (!str) return '';
    return String(str)
      .replace(/^\ufeff/, '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase();
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }

  function cleanYoutubeUrl(url) {
    return url ? String(url).replace(/\s+/g, '').replace(/you\s*tube/gi, 'youtube') : '';
  }

  function getYoutubeId(url) {
    if (!url) return null;
    const clean = cleanYoutubeUrl(url);
    const match = clean.match(/^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/);
    return (match && match[2].length === 11) ? match[2] : null;
  }

  function toYoutubeEmbed(urlOrId, autoplay = false) {
    const id = (urlOrId && urlOrId.length === 11 && /^[a-zA-Z0-9_-]{11}$/.test(urlOrId))
      ? urlOrId
      : getYoutubeId(urlOrId);
    if (!id) return '';
    return `https://www.youtube.com/embed/${id}?enablejsapi=1&autoplay=${autoplay ? 1 : 0}&rel=0&modestbranding=1&cc_load_policy=0&iv_load_policy=3`;
  }

  function parseDate(dateStr) {
    if (!dateStr) return null;
    const m = String(dateStr).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) return null;
    const d = parseInt(m[1], 10);
    const mo = parseInt(m[2], 10) - 1;
    const y = parseInt(m[3], 10);
    const dt = new Date(y, mo, d);
    return isNaN(dt.getTime()) ? null : dt;
  }

  function normalizeRow(row) {
    if (!row) return null;
    if (Array.isArray(row)) {
      const khoaHoc = String(row[0] || '').trim();
      const noiDung = String(row[1] || '').trim();
      if (!khoaHoc || !noiDung || khoaHoc.toLowerCase() === 'khóa học') return null;
      return {
        khoaHoc,
        noiDung,
        hdsd: String(row[2] || '').trim(),
        infographic: String(row[3] || '').trim(),
        youtube: cleanYoutubeUrl(row[4] || ''),
        github: String(row[5] || '').trim(),
        moTa: String(row[6] || '').trim(),
        dateStr: String(row[7] || '').trim() || 'Trước T06/2026',
        phanLoai: String(row[8] || '').trim()
      };
    }
    const keys = Object.keys(row);
    const findKey = (name) => {
      const target = removeVietnameseTones(name).replace(/\s/g, '');
      return keys.find(k => removeVietnameseTones(k).replace(/\s/g, '') === target) || name;
    };
    const khoaHoc = String(row.khoaHoc || row[findKey('Khóa học')] || '').trim();
    const noiDung = String(row.noiDung || row[findKey('Nội dung')] || '').trim();
    if (!khoaHoc || !noiDung) return null;
    return {
      khoaHoc,
      noiDung,
      hdsd: String(row.hdsd || row[findKey('HDSD')] || '').trim(),
      youtube: cleanYoutubeUrl(row.youtube || row[findKey('Youtube')] || row[findKey('YouTube')] || ''),
      infographic: String(row.infographic || row[findKey('Infographic')] || '').trim(),
      github: String(row.github || row[findKey('Github')] || '').trim(),
      moTa: String(row.moTa || row[findKey('Mô tả')] || '').trim(),
      dateStr: String(row.dateStr || row[findKey('Ngày')] || row[findKey('Thời gian')] || '').trim() || 'Trước T06/2026',
      phanLoai: String(row.phanLoai || row[findKey('Phân loại')] || row[findKey('Phân loại tính năng')] || '').trim(),
      updateType: String(row.updateType || row[findKey('Loại cập nhật')] || '').trim(),
      updateNote: String(row.updateNote || row[findKey('Điểm mới cập nhật')] || row[findKey('Ghi chú cập nhật')] || '').trim()
    };
  }

  function courseColor(khoaHoc) {
    const k = String(khoaHoc || '').toLowerCase();
    if (k.includes('retail')) return { bg: '#EFF6FF', color: '#0369A1', border: '#BAE6FD' };
    if (k.includes('fnb')) return { bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' };
    if (k.includes('salon')) return { bg: '#FDF2F8', color: '#BE185D', border: '#FBCFE8' };
    if (k.includes('hotel')) return { bg: '#ECFDF5', color: '#047857', border: '#A7F3D0' };
    if (k.includes('kế toán') || k.includes('thue')) return { bg: '#F0FDFA', color: '#0F766E', border: '#99F6E4' };
    if (k.includes('kivia')) return { bg: '#EEF2FF', color: '#4338CA', border: '#C7D2FE' };
    return { bg: '#F1F5F9', color: '#334155', border: '#CBD5E1' };
  }

  // ---------- Toast ----------
  function showToast(msg) {
    let el = document.getElementById('kvToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'kvToast';
      el.className = 'kv-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.innerHTML = '<i class="fa-solid fa-circle-check"></i><span></span>';
      document.body.appendChild(el);
    }
    el.querySelector('span').textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), 2600);
  }

  // ---------- LMS-safe Clipboard Copy ----------
  function copyText(text, btn, sourceEl) {
    const clean = String(text || '').replace(/^"|"$/g, '').trim();
    const onOk = () => {
      showToast('Đã sao chép vào bộ nhớ tạm');
      if (btn) {
        const orig = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Đã chép';
        setTimeout(() => { btn.innerHTML = orig; }, 1900);
      }
    };
    const fallback = () => {
      let ok = false;
      try {
        const ta = document.createElement('textarea');
        ta.value = clean;
        ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (_) {
        ok = false;
      }
      if (ok) {
        onOk();
      } else if (window.getSelection && sourceEl) {
        const sel = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(sourceEl);
        sel.removeAllRanges();
        sel.addRange(range);
        showToast('Đã bôi đen văn bản — nhấn Ctrl+C để sao chép');
      }
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(clean).then(onOk).catch(fallback);
    } else {
      fallback();
    }
  }

  // ---------- KiotViet Exact Brand Logo SVG Sprite ----------
  function injectLogoSprite() {
    if (document.getElementById('kv-logo-sprite')) return;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'kv-logo-sprite';
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    svg.innerHTML = `
      <defs>
        <radialGradient id="kv-ig1" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(-4.83496 20.0062) scale(28.2461 41.5635)">
          <stop stop-color="#3AE3FF"/><stop offset="1" stop-color="#0070F4"/>
        </radialGradient>
        <radialGradient id="kv-ig2" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(21.9458 19.9106) scale(17.6495 29.5395)">
          <stop stop-color="#5BE92A"/><stop offset=".39166" stop-color="#2DCF34"/><stop offset="1" stop-color="#00B63E"/>
        </radialGradient>
        <path id="kv-P1" d="M12.0942 1.2992C5.06021 4.49529 0.158691 11.6672 0.158691 20.0014C0.158691 28.3345 5.06021 35.5053 12.0942 38.7019C13.8444 39.4833 14.9282 39.6774 15.8534 39.6774C19.3588 39.6774 20.9642 28.2702 20.9642 20.0009C20.9642 11.7304 19.3594 0.322586 15.8534 0.322586C14.9282 0.322586 13.8444 0.517794 12.0942 1.29808V1.2992Z"/>
        <path id="kv-P2" d="M32.7425 8.84949L23.598 18.1364C23.0026 18.7411 22.6118 19.3314 22.6118 20.0246C22.6118 20.7184 23.0026 21.3074 23.598 21.9121L32.7425 31.199C33.3137 31.781 33.8258 32.03 34.5201 32.03C36.9741 32.03 39.5239 25.8371 39.5239 20.0246C39.5239 14.2115 36.9747 8.01978 34.5201 8.01978C33.8251 8.01978 33.3137 8.26876 32.7425 8.85014V8.84949Z"/>
        <path id="kv-LT" fill-rule="evenodd" d="M68.8141 14.8919C67.6946 14.8919 66.7875 14.0214 66.7875 12.9462C66.7875 11.8706 67.6951 11 68.8141 11C69.9331 11 70.8407 11.8706 70.8407 12.9462C70.8407 14.0214 69.9331 14.8919 68.8141 14.8919ZM66.983 28.1936V16.3199C66.983 16.3199 67.6092 16.7285 68.792 16.7285C69.9754 16.7285 70.6016 16.3199 70.6016 16.3199V28.1936H66.983ZM112.439 16.3199V28.1936H112.439H116.058V16.3199C116.058 16.3199 115.432 16.7285 114.249 16.7285C113.065 16.7285 112.439 16.3199 112.439 16.3199ZM114.269 14.8919C113.15 14.8919 112.243 14.0214 112.243 12.9462C112.243 11.8706 113.15 11 114.269 11C115.389 11 116.296 11.8706 116.296 12.9462C116.296 14.0214 115.388 14.8919 114.269 14.8919ZM106.171 28.1936L111.714 11.3746H107.86L103.657 25.1739L99.451 11.3746H95.6012L101.144 28.1936H106.171ZM82.0874 21.8221C82.0874 19.5381 81.0154 18.2149 79.1611 18.2149C77.3323 18.2149 76.2602 19.5381 76.2602 21.8221C76.2602 24.1066 77.3323 25.4292 79.1611 25.4292C81.0154 25.4292 82.0874 24.1061 82.0874 21.8221ZM72.7733 21.8221C72.7733 17.8058 75.3814 15.0893 79.1611 15.0893C82.9651 15.0893 85.5738 17.8064 85.5738 21.8221C85.5738 25.8372 82.9645 28.5553 79.1611 28.5553C75.382 28.5553 72.7733 25.8377 72.7733 21.8221ZM92.1779 23.9701V18.3694H92.1785H95.2376V15.7532H92.1785V11.3619H89.6523L88.7481 15.7532H86.6593V18.3694H88.7961V24.4438C88.7961 27.4006 90.1672 28.5548 93.0008 28.5548C94.1537 28.5548 95.2371 28.3419 95.2371 28.3419V25.4231H93.7643C92.5702 25.4231 92.1779 25.0307 92.1779 23.9701ZM137 18.3694V23.9701C137 25.0307 137.392 25.4231 138.586 25.4231H140.059V28.3419C140.059 28.3419 138.976 28.5548 137.823 28.5548C134.989 28.5548 133.617 27.4006 133.617 24.4438V18.3694H131.481V15.7532H133.57L134.474 11.3619H137V15.7532H140.059V18.3694H137ZM124.348 17.9747C125.934 17.9747 126.885 18.8648 127.006 20.4037H121.74C121.861 18.9367 122.91 17.9747 124.348 17.9747ZM124.324 15.0899C120.739 15.0899 118.228 17.8549 118.228 21.8227C118.228 25.8617 120.74 28.5548 124.398 28.5548C126.836 28.5548 128.737 27.594 129.982 25.67L127.518 23.7706C126.616 25.0686 125.665 25.67 124.398 25.67C122.812 25.67 121.837 24.6356 121.74 22.832H130.35C130.35 22.832 130.395 22.3616 130.395 21.8227C130.395 17.7997 127.933 15.0899 124.324 15.0899ZM56.1079 28.1941H52.4888V11.3623H56.1079V28.1941ZM62.1151 28.1941H66.2587L60.5592 19.3685L65.975 11.3612H62.0529L57.0084 19.033C56.8898 19.2052 56.8316 19.4037 56.8327 19.6021C56.8332 19.801 56.8931 19.9994 57.0124 20.1706L62.1151 28.1941Z"/>
        <symbol id="KV-LOGO-W" viewBox="0 0 141 40"><use href="#kv-P1" fill="#fff"/><use href="#kv-P2" fill="#fff"/><use href="#kv-LT" fill="#fff"/></symbol>
        <symbol id="KV-LOGO-C" viewBox="0 0 141 40"><use href="#kv-P1" fill="url(#kv-ig1)"/><use href="#kv-P2" fill="url(#kv-ig2)"/><use href="#kv-LT" fill="#002957"/></symbol>
      </defs>`;
    document.body.insertBefore(svg, document.body.firstChild);
  }

  // ---------- Header, Mobile Drawer, Footer, Back-to-Top ----------
  function initChrome(activeKey, rootPath = './') {
    currentPageKey = activeKey || 'home';
    injectLogoSprite();
    const hdrMount = document.getElementById('kvHeader');
    const ftrMount = document.getElementById('kvFooter');

    if (hdrMount) {
      hdrMount.className = 'kv-hdr is-dark';
      const navLinksHtml = NAV_ITEMS.map(it => {
        const cls = [
          it.feature ? 'is-feature' : '',
          it.key === activeKey ? 'is-active' : ''
        ].filter(Boolean).join(' ');
        return `<a href="${rootPath}${it.path}" class="${cls}"><i class="fa-solid ${it.icon}"></i><span>${it.label}</span></a>`;
      }).join('');

      hdrMount.innerHTML = `
        <div class="kv-wrap kv-hdr-inner">
          <a href="${rootPath}" class="kv-brand" aria-label="KiotViet E-Learning Trang chủ">
            <span class="kv-brand-logo">
              <svg viewBox="0 0 141 40"><use class="logo-w" href="#KV-LOGO-W"/><use class="logo-c" href="#KV-LOGO-C"/></svg>
            </span>
            <span class="kv-brand-sep" aria-hidden="true"></span>
            <span class="kv-brand-tag">E-Learning</span>
          </a>
          <nav class="kv-nav no-scrollbar" aria-label="Điều hướng chính">${navLinksHtml}</nav>
          <div class="kv-hdr-actions">
            <button type="button" class="kv-search-btn" id="kvOpenGlobalSearch" aria-label="Tìm nhanh bài học (Ctrl+K)">
              <i class="fa-solid fa-magnifying-glass"></i>
              <span class="kv-search-label">Tìm bài học</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button type="button" class="kv-mob-btn" id="kvMobMenuBtn" aria-label="Mở menu" aria-expanded="false">
              <i class="fa-solid fa-bars"></i>
            </button>
          </div>
        </div>`;

      // Mobile drawer
      let drawer = document.getElementById('kvMobDrawer');
      if (!drawer) {
        drawer = document.createElement('div');
        drawer.id = 'kvMobDrawer';
        drawer.className = 'kv-mob-drawer';
        drawer.setAttribute('aria-label', 'Menu di động');
        document.body.appendChild(drawer);
      }
      drawer.innerHTML = `
        <a href="${rootPath}" class="${activeKey === 'home' ? 'is-active' : ''}"><i class="fa-solid fa-house"></i><span>Trang chủ E-Learning</span></a>
        ${NAV_ITEMS.map(it => `<a href="${rootPath}${it.path}" class="${it.key === activeKey ? 'is-active' : ''}"><i class="fa-solid ${it.icon}"></i><span>${it.key === 'updates' ? 'Tính năng mới & Update' : (it.key === 'kivia' ? 'Kế toán Kivia' : 'KiotViet ' + it.label)}</span></a>`).join('')}
      `;

      const mobBtn = document.getElementById('kvMobMenuBtn');
      if (mobBtn) {
        mobBtn.addEventListener('click', () => {
          const open = drawer.classList.toggle('is-open');
          mobBtn.setAttribute('aria-expanded', String(open));
          mobBtn.innerHTML = open ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
        });
      }

      document.getElementById('kvOpenGlobalSearch')?.addEventListener('click', openGlobalSearch);
    }

    if (ftrMount) {
      ftrMount.className = 'kv-ftr';
      ftrMount.innerHTML = `
        <div class="kv-wrap">
          <div class="kv-ftr-grid">
            <div class="kv-ftr-brand">
              <svg viewBox="0 0 141 40" aria-label="KiotViet"><use href="#KV-LOGO-C"/></svg>
              <p>Team Đào tạo<br><span class="kv-blue">KiotViet E-Learning</span></p>
            </div>
            <div>
              <span class="kv-ftr-lb">Chuyên trang đào tạo</span>
              <div class="kv-ftr-links">
                <a href="${rootPath}">Trang chủ</a>
                <a href="${rootPath}retail/">KiotViet Retail</a>
                <a href="${rootPath}fnb/">KiotViet FNB</a>
                <a href="${rootPath}salon/">KiotViet Salon</a>
                <a href="${rootPath}hotel/">KiotViet Hotel</a>
                <a href="${rootPath}thuehkd/">Thuế HKD</a>
                <a href="${rootPath}kivia/">Kế toán Kivia</a>
                <a href="${rootPath}tinh-nang-moi/">Tính năng mới</a>
                <a href="https://daotao.kiotviet.com/" target="_blank" rel="noopener noreferrer">LMS KiotViet</a>
              </div>
            </div>
            <div>
              <span class="kv-ftr-lb">Liên hệ hỗ trợ đào tạo</span>
              <a class="kv-ftr-contact" href="mailto:daotao@kiotviet.com">
                <i class="fa-regular fa-envelope"></i>
                <span>daotao@kiotviet.com</span>
              </a>
              <div>
                <a class="kv-ftr-tag" href="https://www.kiotviet.vn/ho-tro/" target="_blank" rel="noopener noreferrer">
                  <i class="fa-solid fa-book-bookmark"></i>
                  <span>Cổng HDSD KiotViet</span>
                  <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:10px;"></i>
                </a>
              </div>
            </div>
          </div>
          <div class="kv-ftr-bottom">
            <span>© 2026 KIOTVIET. Hệ thống học tập nội bộ chuẩn hóa toàn diện.</span>
            <span>Thiết kế bởi KiotViet L&amp;D Team</span>
          </div>
        </div>`;
    }

    // Floating Back-to-Top button
    if (!document.getElementById('kvToTop')) {
      const btn = document.createElement('button');
      btn.id = 'kvToTop';
      btn.type = 'button';
      btn.className = 'kv-totop';
      btn.setAttribute('aria-label', 'Về đầu trang');
      btn.innerHTML = '<span class="kv-totop-ic"><svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 12V2M2.5 6.5 7 2l4.5 4.5"/></svg></span><span class="kv-totop-lbl">Về đầu trang</span>';
      btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
      document.body.appendChild(btn);
    }

    // Observe Hero for Adaptive Dark <-> Light header + ToTop
    const heroEl = document.querySelector('.kv-hero');
    const hdrEl = document.getElementById('kvHeader');
    const toTop = document.getElementById('kvToTop');

    const updateScrollChrome = () => {
      const y = window.scrollY || window.pageYOffset || 0;
      if (hdrEl) {
        hdrEl.classList.toggle('is-scrolled', y > 24);
        if (heroEl) {
          const heroBottom = heroEl.offsetTop + heroEl.offsetHeight;
          hdrEl.classList.toggle('is-dark', y < Math.max(40, heroBottom - 80));
        } else {
          hdrEl.classList.remove('is-dark');
        }
      }
      if (toTop) toTop.classList.toggle('is-on', y > 360);
    };
    window.addEventListener('scroll', updateScrollChrome, { passive: true });
    window.addEventListener('resize', updateScrollChrome, { passive: true });
    updateScrollChrome();

    // Inject shared modals + Ctrl+K listener
    injectSharedModals();
  }

  // ---------- Interactive 72px Hero Grid Canvas (from about-us.html) ----------
  function initHeroGrid(canvasSelector = '.kv-hero-grid', heroSelector = '.kv-hero') {
    const canvas = document.querySelector(canvasSelector);
    const hero = document.querySelector(heroSelector);
    if (!canvas || !hero) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let W = 0, H = 0, DPR = 1, active = true, raf = null;
    const mouse = { x: -9999, y: -9999, sx: -9999, sy: -9999, on: 0, ton: 0 };
    const GRID = 72;

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = hero.clientWidth;
      H = hero.clientHeight;
      canvas.width = Math.max(1, Math.floor(W * DPR));
      canvas.height = Math.max(1, Math.floor(H * DPR));
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      draw();
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      const ox = ((W - 1280) / 2) % GRID;
      const oy = 0;
      const R = 240;
      const mx = mouse.sx, my = mouse.sy, on = mouse.on;

      if (on > 0.02) {
        const cx = Math.floor((mx - ox) / GRID) * GRID + ox;
        const cy = Math.floor((my - oy) / GRID) * GRID + oy;
        ctx.fillStyle = `rgba(255,255,255,${(0.055 * on).toFixed(3)})`;
        ctx.fillRect(cx, cy, GRID, GRID);
      }

      ctx.lineWidth = 1;
      for (let x = ox - GRID; x <= W + GRID; x += GRID) {
        const k = on * Math.max(0, 1 - Math.abs(x - mx) / R);
        ctx.strokeStyle = `rgba(255,255,255,${(0.065 + k * 0.16).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, H);
        ctx.stroke();
      }
      for (let y = oy; y <= H + GRID; y += GRID) {
        const k = on * Math.max(0, 1 - Math.abs(y - my) / R);
        ctx.strokeStyle = `rgba(255,255,255,${(0.065 + k * 0.16).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(W, y + 0.5);
        ctx.stroke();
      }

      for (let x = ox - GRID; x <= W + GRID; x += GRID) {
        for (let y = oy; y <= H + GRID; y += GRID) {
          const d = Math.hypot(x - mx, y - my);
          const k = on * Math.max(0, 1 - d / R);
          if (k < 0.03 && ((Math.round(x) + Math.round(y)) % (GRID * 2) !== 0)) continue;
          const sz = 3 + k * 4.5;
          ctx.strokeStyle = `rgba(145,203,253,${(0.18 + k * 0.72).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(x - sz + 0.5, y + 0.5);
          ctx.lineTo(x + sz + 0.5, y + 0.5);
          ctx.moveTo(x + 0.5, y - sz + 0.5);
          ctx.lineTo(x + 0.5, y + sz + 0.5);
          ctx.stroke();
        }
      }
    }

    function loop() {
      if (!active) { raf = null; return; }
      mouse.sx += (mouse.x - mouse.sx) * 0.14;
      mouse.sy += (mouse.y - mouse.sy) * 0.14;
      mouse.on += (mouse.ton - mouse.on) * 0.08;
      draw();
      if (mouse.on > 0.005 || mouse.ton > 0) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = null;
      }
    }

    function kick() {
      if (!reduce && active && !raf) raf = requestAnimationFrame(loop);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    if (!reduce) {
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        mouse.x = e.clientX - r.left;
        mouse.y = e.clientY - r.top;
        mouse.ton = 1;
        if (mouse.sx < -9000) { mouse.sx = mouse.x; mouse.sy = mouse.y; }
        kick();
      }, { passive: true });
      hero.addEventListener('pointerleave', () => { mouse.ton = 0; kick(); }, { passive: true });
    }

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        active = entries[0].isIntersecting;
        if (!active && raf) { cancelAnimationFrame(raf); raf = null; }
      }, { threshold: 0 });
      io.observe(hero);
    }
  }

  // ---------- Scroll Reveal, Pointer Glow, KPI Scramble ----------
  function initEffects() {
    // 1. Reveal
    const reveals = document.querySelectorAll('.kv-reveal');
    if ('IntersectionObserver' in window && reveals.length) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach(en => {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.06, rootMargin: '0px 0px -30px 0px' });
      reveals.forEach(el => io.observe(el));
    } else {
      reveals.forEach(el => el.classList.add('is-in'));
    }

    // 2. Pointer glow on .kv-glow-card
    document.querySelectorAll('.kv-glow-card').forEach(card => {
      if (!card.querySelector('.kv-glow')) {
        const g = document.createElement('span');
        g.className = 'kv-glow';
        g.setAttribute('aria-hidden', 'true');
        card.prepend(g);
      }
      const setPos = (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--gx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--gy', (e.clientY - r.top) + 'px');
      };
      card.addEventListener('pointerenter', setPos, { passive: true });
      card.addEventListener('pointermove', setPos, { passive: true });
    });

    // 3. KPI number scramble/count-up (inspired by about-us Quote 2)
    // Only animate multi-digit KPI values, reading latest dataset.kpi each frame so live updates never mismatch
    const kpis = document.querySelectorAll('[data-kpi]');
    if (kpis.length) {
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduce) {
        kpis.forEach((el, idx) => {
          const raw = String(el.dataset.kpi || el.textContent || '');
          if (raw.replace(/\D/g, '').length < 2) return;
          const start = performance.now() + 120 + idx * 100;
          const dur = 750;
          const ease = t => 1 - Math.pow(1 - t, 3);
          const tick = (now) => {
            const target = String(el.dataset.kpi || raw);
            const t = (now - start) / dur;
            if (t < 0) { requestAnimationFrame(tick); return; }
            if (t >= 1) { el.textContent = target; return; }
            let pos = 0;
            const n = target.replace(/\D/g, '').length;
            el.textContent = target.replace(/\d/g, ch => (pos++ < Math.floor(ease(t) * n) ? ch : String(Math.random() * 10 | 0)));
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
      }
    }
  }

  // ---------- Smart Media Coordinator (Auto-pause & Lazy-load) ----------
  const media = {
    registerPlayer(id) {
      registeredPlayers.add(id);
    },
    pauseAllExcept(exceptId) {
      registeredPlayers.forEach(id => {
        if (id === exceptId) return;
        const el = document.getElementById(id);
        if (el && el.tagName === 'IFRAME' && el.src && el.src !== 'about:blank' && el.contentWindow) {
          try {
            el.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', '*');
          } catch (_) {}
        }
      });
    },
    activatePlayer(id, videoIdOrUrl, autoplay = true) {
      const el = document.getElementById(id);
      if (!el) return;
      const embedUrl = toYoutubeEmbed(videoIdOrUrl, autoplay);
      if (!embedUrl) return;
      registeredPlayers.add(id);
      this.pauseAllExcept(id);
      el.dataset.currentVid = getYoutubeId(videoIdOrUrl) || videoIdOrUrl;
      if (el.src !== embedUrl) {
        el.src = embedUrl;
      }
    },
    observeLazy(el, onEnter, rootMargin = '280px 0px') {
      if (!el) return;
      if (!('IntersectionObserver' in window)) {
        onEnter(el);
        return;
      }
      const io = new IntersectionObserver((entries) => {
        if (entries.some(e => e.isIntersecting)) {
          io.disconnect();
          onEnter(el);
        }
      }, { rootMargin });
      io.observe(el);
    }
  };

  // ---------- 3-Layer Google Sheets CSV Data Loader ----------
  function loadLessons(callback) {
    if (typeof callback === 'function') lessonsLoadedCallbacks.push(callback);

    const emit = (rows) => {
      globalLessons = rows;
      lessonsLoadedCallbacks.forEach(cb => {
        try { cb(rows); } catch (err) { console.error('[KVCore] callback error:', err); }
      });
    };

    // Layer 1: Instant Fallback (0ms, works offline and file:///)
    if (Array.isArray(window.KV_FALLBACK_LESSONS) && window.KV_FALLBACK_LESSONS.length > 0) {
      const normalized = window.KV_FALLBACK_LESSONS.map(normalizeRow).filter(Boolean);
      globalLessons = normalized;
      if (typeof callback === 'function') callback(normalized);
    }

    // Layer 2: Stop safely on file:/// or missing Papa
    if (typeof Papa === 'undefined' || window.location.protocol === 'file:') {
      return;
    }

    // Prevent duplicate concurrent fetches
    if (loadLessons._fetching) return;
    loadLessons._fetching = true;

    const tryParse = (url, onFail) => {
      Papa.parse(url, {
        download: true,
        header: true,
        skipEmptyLines: 'greedy',
        transformHeader: h => h.trim().replace(/^\ufeff/, ''),
        complete: (results) => {
          const rows = (results && Array.isArray(results.data))
            ? results.data.map(normalizeRow).filter(Boolean)
            : [];
          if (rows.length > 10) {
            emit(rows);
          } else if (onFail) {
            onFail();
          }
        },
        error: () => { if (onFail) onFail(); }
      });
    };

    tryParse(CSV_PRIMARY, () => tryParse(CSV_BACKUP, null));
  }

  // ---------- Shared Modals: Global Search (Ctrl+K), Lesson Detail, Viewer, Lightbox ----------
  function injectSharedModals() {
    if (document.getElementById('kvGlobalSearchModal')) return;

    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <!-- Global Search Modal (Ctrl + K) -->
      <div id="kvGlobalSearchModal" class="kv-modal-backdrop" role="dialog" aria-modal="true" aria-label="Tìm kiếm toàn bộ bài học">
        <div class="kv-modal-box">
          <div class="kv-modal-head">
            <div class="kv-modal-head-title">
              <i class="fa-solid fa-magnifying-glass kv-blue"></i>
              <h3>Tìm nhanh toàn bộ bài học KiotViet (<span id="kvGlobalCount">390+</span> bài)</h3>
            </div>
            <button type="button" class="kv-modal-close" data-kv-close aria-label="Đóng">&times;</button>
          </div>
          <div class="kv-modal-search">
            <i class="fa-solid fa-search"></i>
            <input type="text" id="kvGlobalSearchInput" autocomplete="off" placeholder="Nhập tên tính năng, nghiệp vụ (GrabMart, Sổ quỹ, TT152, Báo bếp...)">
          </div>
          <div class="kv-modal-body">
            <div class="kv-modal-list" id="kvGlobalSearchResults"></div>
          </div>
        </div>
      </div>

      <!-- Lesson Detail Modal -->
      <div id="kvLessonModal" class="kv-modal-backdrop" role="dialog" aria-modal="true" aria-label="Chi tiết bài học">
        <div class="kv-modal-box kv-modal-box--wide">
          <div class="kv-modal-head">
            <div class="kv-modal-head-title">
              <span id="kvLmBadge" class="kv-dd-badge">Retail</span>
              <h3 id="kvLmTitle">Tên bài học</h3>
            </div>
            <button type="button" class="kv-modal-close" data-kv-close aria-label="Đóng">&times;</button>
          </div>
          <div class="kv-modal-body" style="display:flex;flex-direction:column;gap:16px;">
            <p id="kvLmDesc" style="font-size:14px;line-height:1.62;color:var(--sec);"></p>
            <div id="kvLmInfoBox" class="kv-info-frame" style="min-height:220px;max-height:420px;"></div>
            <div id="kvLmActions" class="kv-media-actions kv-media-actions--3" style="margin-top:0;"></div>
          </div>
        </div>
      </div>

      <!-- Fullscreen Viewer (Iframe / Video / Image Lightbox) -->
      <div id="kvViewerModal" class="kv-viewer-backdrop" role="dialog" aria-modal="true" aria-label="Xem nội dung chi tiết">
        <div class="kv-viewer-head">
          <div class="kv-viewer-title">
            <span id="kvViewerBadge" class="kv-dd-badge" style="background:var(--kv);color:#fff;">KiotViet</span>
            <h3 id="kvViewerTitle">Nội dung chi tiết</h3>
          </div>
          <div class="kv-viewer-actions">
            <a id="kvViewerExt" href="#" target="_blank" rel="noopener noreferrer" class="kv-viewer-ext">
              <span>Mở tab mới</span>
              <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:10px;"></i>
            </a>
            <button type="button" class="kv-viewer-close" id="kvViewerClose" aria-label="Đóng">&times;</button>
          </div>
        </div>
        <div class="kv-viewer-stage" id="kvViewerStage">
          <iframe id="kvViewerIframe" src="" allowfullscreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" style="display:none;"></iframe>
          <img id="kvViewerImg" src="" alt="Infographic" style="display:none;">
        </div>
      </div>`;
    document.body.appendChild(wrap);

    // Close handlers
    document.querySelectorAll('.kv-modal-backdrop').forEach(bd => {
      bd.addEventListener('click', (e) => {
        if (e.target === bd) closeModalEl(bd);
      });
    });
    document.querySelectorAll('[data-kv-close]').forEach(btn => {
      btn.addEventListener('click', () => {
        const bd = btn.closest('.kv-modal-backdrop');
        if (bd) closeModalEl(bd);
      });
    });
    document.getElementById('kvViewerClose')?.addEventListener('click', closeViewer);
    document.getElementById('kvViewerStage')?.addEventListener('click', (e) => {
      if (e.target.id === 'kvViewerStage') closeViewer();
    });

    // Search input
    document.getElementById('kvGlobalSearchInput')?.addEventListener('input', (e) => {
      renderGlobalResults(e.target.value);
    });

    // Keyboard shortcuts (Ctrl+K / Cmd+K & Escape)
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openGlobalSearch();
      } else if (e.key === 'Escape') {
        closeAllModals();
      }
    });
  }

  function openModalEl(el) {
    if (!el) return;
    el.classList.add('is-open');
    document.body.classList.add('modal-open');
  }

  function closeModalEl(el) {
    if (!el) return;
    el.classList.remove('is-open');
    if (!document.querySelector('.kv-modal-backdrop.is-open, .kv-viewer-backdrop.is-open')) {
      document.body.classList.remove('modal-open');
    }
  }

  function closeViewer() {
    const v = document.getElementById('kvViewerModal');
    const iframe = document.getElementById('kvViewerIframe');
    const img = document.getElementById('kvViewerImg');
    if (iframe) { iframe.src = ''; iframe.style.display = 'none'; }
    if (img) { img.src = ''; img.style.display = 'none'; }
    if (v) v.classList.remove('is-open');
    if (!document.querySelector('.kv-modal-backdrop.is-open')) {
      document.body.classList.remove('modal-open');
    }
  }

  function closeAllModals() {
    closeViewer();
    document.querySelectorAll('.kv-modal-backdrop.is-open').forEach(bd => bd.classList.remove('is-open'));
    document.body.classList.remove('modal-open');
  }

  function openGlobalSearch() {
    injectSharedModals();
    if (!globalLessons.length && Array.isArray(window.KV_FALLBACK_LESSONS)) {
      globalLessons = window.KV_FALLBACK_LESSONS.map(normalizeRow).filter(Boolean);
    }
    const cnt = document.getElementById('kvGlobalCount');
    if (cnt && globalLessons.length) cnt.textContent = String(globalLessons.length);
    const modal = document.getElementById('kvGlobalSearchModal');
    openModalEl(modal);
    const inp = document.getElementById('kvGlobalSearchInput');
    if (inp) {
      renderGlobalResults(inp.value);
      setTimeout(() => inp.focus(), 60);
    }
  }

  function renderGlobalResults(query) {
    const box = document.getElementById('kvGlobalSearchResults');
    if (!box) return;
    const q = removeVietnameseTones((query || '').trim());
    const indMeta = PAGE_INDUSTRY_META[currentPageKey] || null;
    let hintHtml = '';
    let matches = [];

    if (!q) {
      if (indMeta) {
        matches = globalLessons.filter(indMeta.match);
        hintHtml = `<div class="kv-dd-empty" style="text-align:left;padding:8px 14px 10px;font-size:12px;border-bottom:1px solid var(--line-soft);margin-bottom:4px;">Gợi ý bài học <strong>${escapeHtml(indMeta.label)}</strong> (${matches.length} bài) · Gõ từ khóa để tìm trên toàn bộ ${globalLessons.length} bài KiotViet.</div>`;
      } else {
        box.innerHTML = `<div class="kv-dd-empty" style="padding:28px 18px;font-size:13.5px;color:var(--mute);">Nhập từ khóa để tìm nhanh trên toàn bộ <strong>${globalLessons.length}</strong> bài học KiotViet<br><span style="font-size:12px;opacity:.85;">Ví dụ: GrabMart, Đặt phòng, TT152, Kivia...</span></div>`;
        return;
      }
    } else {
      matches = globalLessons.filter(l => removeVietnameseTones(`${l.noiDung} ${l.moTa} ${l.phanLoai || ''} ${l.khoaHoc}`).includes(q));
      if (indMeta && matches.length > 1) {
        const local = matches.filter(indMeta.match);
        const others = matches.filter(l => !indMeta.match(l));
        matches = local.concat(others);
      }
    }

    if (!matches.length) {
      box.innerHTML = '<div class="kv-dd-empty">Không tìm thấy bài học phù hợp. Vui lòng thử từ khóa khác.</div>';
      return;
    }

    const slice = matches.slice(0, 80);
    box.innerHTML = hintHtml + slice.map((item, idx) => {
      const cc = courseColor(item.khoaHoc);
      return `
        <button type="button" class="kv-dd-item" data-gidx="${idx}">
          <div class="kv-dd-item-main">
            <div class="kv-dd-item-title">${escapeHtml(item.noiDung)}</div>
            <div class="kv-dd-item-desc">${escapeHtml(item.moTa || 'Xem chi tiết bài học và Infographic')}</div>
          </div>
          <span class="kv-dd-badge" style="background:${cc.bg};color:${cc.color};border:1px solid ${cc.border};">${escapeHtml(item.khoaHoc)}</span>
        </button>`;
    }).join('') + (matches.length > 80 ? `<div class="kv-dd-empty">Đang hiển thị 80 / ${matches.length} kết quả. Gõ thêm từ khóa để thu hẹp.</div>` : '');

    box.querySelectorAll('[data-gidx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = slice[parseInt(btn.dataset.gidx, 10)];
        closeModalEl(document.getElementById('kvGlobalSearchModal'));
        if (item) openLessonModal(item);
      });
    });
  }

  function openLessonModal(item) {
    if (!item) return;
    injectSharedModals();
    const badge = document.getElementById('kvLmBadge');
    const title = document.getElementById('kvLmTitle');
    const desc = document.getElementById('kvLmDesc');
    const infoBox = document.getElementById('kvLmInfoBox');
    const actions = document.getElementById('kvLmActions');
    const cc = courseColor(item.khoaHoc);

    if (badge) {
      badge.textContent = item.khoaHoc;
      badge.style.background = cc.bg;
      badge.style.color = cc.color;
      badge.style.border = `1px solid ${cc.border}`;
    }
    if (title) title.textContent = item.noiDung;
    if (desc) desc.textContent = item.moTa || 'Tài liệu hướng dẫn nghiệp vụ chuẩn hóa KiotViet.';

    if (infoBox) {
      if (item.infographic) {
        infoBox.style.cursor = 'zoom-in';
        infoBox.innerHTML = `<img src="${escapeAttr(item.infographic)}" alt="Infographic ${escapeAttr(item.noiDung)}" loading="lazy"><span class="kv-info-zoom"><i class="fa-solid fa-magnifying-glass-plus"></i> Phóng to</span>`;
        infoBox.onclick = () => openViewer(item.infographic, item.noiDung, 'IMAGE', item.khoaHoc);
      } else {
        infoBox.style.cursor = 'default';
        infoBox.innerHTML = '<div style="padding:36px;text-align:center;color:var(--mute);font-size:13px;"><i class="fa-regular fa-image" style="font-size:28px;display:block;margin-bottom:8px;opacity:.5;"></i>Chưa có ảnh Infographic cho bài học này.</div>';
        infoBox.onclick = null;
      }
    }

    if (actions) {
      const gh = item.github
        ? `<button type="button" class="kv-btn kv-btn--gradient" data-act="gh"><i class="fa-solid fa-graduation-cap"></i><span>Học Online</span></button>`
        : `<button type="button" class="kv-btn kv-btn--soft" disabled><i class="fa-solid fa-graduation-cap"></i><span>Học Online</span></button>`;
      const hdsd = item.hdsd
        ? `<a href="${escapeAttr(item.hdsd)}" target="_blank" rel="noopener noreferrer" class="kv-btn kv-btn--outline"><i class="fa-solid fa-book-open"></i><span>Xem HDSD</span><i class="fa-solid fa-arrow-up-right-from-square" style="font-size:10px;opacity:.7;"></i></a>`
        : `<button type="button" class="kv-btn kv-btn--soft" disabled><i class="fa-solid fa-book-open"></i><span>Xem HDSD</span></button>`;
      const yt = item.youtube
        ? `<button type="button" class="kv-btn kv-btn--yt" data-act="yt"><i class="fa-brands fa-youtube"></i><span>Xem Video</span></button>`
        : `<button type="button" class="kv-btn kv-btn--soft" disabled><i class="fa-brands fa-youtube"></i><span>Xem Video</span></button>`;
      actions.innerHTML = gh + hdsd + yt;
      actions.querySelector('[data-act="gh"]')?.addEventListener('click', () => {
        openViewer(item.github, `E-Learning: ${item.noiDung}`, 'IFRAME', item.khoaHoc);
      });
      actions.querySelector('[data-act="yt"]')?.addEventListener('click', () => {
        openViewer(toYoutubeEmbed(item.youtube, true), `Video: ${item.noiDung}`, 'VIDEO', item.khoaHoc);
      });
    }

    openModalEl(document.getElementById('kvLessonModal'));
  }

  function openViewer(url, title, type = 'IFRAME', category = 'KiotViet') {
    if (!url) return;
    injectSharedModals();
    media.pauseAllExcept('__none__');
    const modal = document.getElementById('kvViewerModal');
    const iframe = document.getElementById('kvViewerIframe');
    const img = document.getElementById('kvViewerImg');
    const tEl = document.getElementById('kvViewerTitle');
    const bEl = document.getElementById('kvViewerBadge');
    const extEl = document.getElementById('kvViewerExt');

    if (tEl) tEl.textContent = title || 'Nội dung chi tiết';
    if (bEl) bEl.textContent = category || 'KiotViet';
    if (extEl) extEl.href = type === 'VIDEO' ? url.replace('/embed/', '/watch?v=').split('?')[0] : url;

    if (type === 'IMAGE') {
      iframe.src = '';
      iframe.style.display = 'none';
      img.src = url;
      img.style.display = 'block';
    } else {
      img.src = '';
      img.style.display = 'none';
      iframe.src = url;
      iframe.style.display = 'block';
    }

    openModalEl(modal);
  }

  window.KVCore = {
    ARROW_DIAG_SVG,
    initChrome,
    initHeroGrid,
    initEffects,
    loadLessons,
    media,
    openGlobalSearch,
    openLessonModal,
    openViewer,
    openModalEl,
    closeModalEl,
    closeViewer,
    closeAllModals,
    showToast,
    copyText,
    removeVietnameseTones,
    escapeHtml,
    escapeAttr,
    cleanYoutubeUrl,
    getYoutubeId,
    toYoutubeEmbed,
    parseDate,
    courseColor
  };
})();
