/* =====================================================================
   KiotViet E-Learning — v2 Seamless Explorer Engine (kv-explorer.js)
   Option A: Category Cards Grid -> 2-Column Playlist / All-in-One Modal
   Designed for Retail first, cleanly reusable for FNB, Salon, Hotel, Thuế HKD.
   ===================================================================== */
(function () {
  'use strict';

  const K = window.KVCore;
  if (!K) {
    console.error('[KVExplorer] KVCore is required before kv-explorer.js');
    return;
  }

  const TAX_CATEGORIES = [
    'Thiết lập ban đầu Thuế - Kế toán',
    'Tờ khai Thuế HKD',
    'Kế toán HKD - Sổ kế toán',
    'Kế toán HKD - Giao dịch',
    'Kế toán HKD - Hạch toán',
    'Đăng ký Chữ ký số',
    'Thiết lập ban đầu HĐĐT',
    'Phát hành HĐĐT',
    'Xử lý sai sót HĐĐT',
    'Chứng từ điện tử & Phiếu xuất kho'
  ];

  // Smart category icon mapper (Vietnamese accent-insensitive)
  function getCategoryIcon(catName) {
    const k = K.removeVietnameseTones(catName || '');
    if (k.includes('dat ban') || k.includes('goi mon') || k.includes('che bien') || k.includes('thuc don') || k.includes('kiotviet fnb')) return 'fa-utensils';
    if (k.includes('foodapp')) return 'fa-bag-shopping';
    if (k.includes('lich hen') || k.includes('dat lich')) return 'fa-calendar-check';
    if (k.includes('ho so khach hang') || k.includes('danh gia')) return 'fa-clipboard-user';
    if (k.includes('hikiot') || k.includes('hoi vien')) return 'fa-mobile-screen-button';
    if (k.includes('dat phong') || k.includes('nhan phong') || k.includes('tra phong') || k.includes('buong phong') || k.includes('gia phong')) return 'fa-bed';
    if (k.includes('luu tru')) return 'fa-passport';
    if (k.includes('the tu')) return 'fa-id-card';
    if (k.includes('ota') || k.includes('ical') || k.includes('kenh ban')) return 'fa-globe';
    if (k.includes('cap nhat don')) return 'fa-pen-to-square';
    if (k.includes('bat dau')) return 'fa-rocket';
    if (k.includes('danh muc')) return 'fa-folder-tree';
    if (k.includes('mua hang')) return 'fa-cart-shopping';
    if (k.includes('hoa don') || k.includes('dau vao')) return 'fa-file-invoice-dollar';
    if (k.includes('giao van') || k.includes('giao hang') || k.includes('van chuyen')) return 'fa-truck-fast';
    if (k.includes('thanh toan') || k.includes('ket ca') || k.includes('so quy')) return 'fa-credit-card';
    if (k.includes('hang hoa') || k.includes('kho hang') || k.includes('thuc don')) return 'fa-boxes-stacked';
    if (k.includes('thiet bi') || k.includes('phan cung')) return 'fa-print';
    if (k.includes('ban online') || k.includes('tmdt') || k.includes('zalo') || k.includes('web') || k.includes('facebook') || k.includes('foodapp')) return 'fa-store';
    if (k.includes('chuyen nganh') || k.includes('phong kham')) return 'fa-briefcase-medical';
    if (k.includes('nhan vien')) return 'fa-users';
    if (k.includes('khach hang') || k.includes('cham soc')) return 'fa-heart';
    if (k.includes('thiet lap') && (k.includes('hddt') || k.includes('thue'))) return 'fa-file-invoice-dollar';
    if (k.includes('thiet lap')) return 'fa-sliders';
    if (k.includes('api')) return 'fa-plug';
    if (k.includes('chu ky so')) return 'fa-signature';
    if (k.includes('sai sot')) return 'fa-triangle-exclamation';
    if (k.includes('phat hanh') || k.includes('to khai') || k.includes('chung tu') || k.includes('ke toan') || k.includes('hddt')) return 'fa-file-invoice';
    if (k.includes('khoi tao') || k.includes('lam quen')) return 'fa-rocket';
    if (k.includes('giai phap')) return 'fa-layer-group';
    if (k.includes('bao cao') || k.includes('phan tich')) return 'fa-chart-line';
    if (k.includes('khuyen mai') || k.includes('voucher') || k.includes('coupon') || k.includes('tich diem')) return 'fa-tags';
    if (k.includes('giao dich') || k.includes('dat hang') || k.includes('tra hang') || k.includes('ban hang') || k.includes('tra cuu')) return 'fa-cash-register';
    if (k.includes('nha cung cap')) return 'fa-handshake';
    return 'fa-layer-group';
  }

  function resIconsHtml(item) {
    const yt = Boolean(K.getYoutubeId(item.youtube));
    const inf = Boolean(item.infographic);
    const gh = Boolean(item.github);
    const hd = Boolean(item.hdsd);
    return `
      <span class="kv-res-icons" aria-label="Học liệu có sẵn">
        <i class="fa-brands fa-youtube ri-yt ${yt ? 'is-on' : ''}" title="${yt ? 'Có Video hướng dẫn' : 'Chưa có Video'}"></i>
        <i class="fa-regular fa-image ri-info ${inf ? 'is-on' : ''}" title="${inf ? 'Có Infographic' : 'Chưa có Infographic'}"></i>
        <i class="fa-solid fa-graduation-cap ri-gh ${gh ? 'is-on' : ''}" title="${gh ? 'Có bài Học Online' : 'Chưa có Học Online'}"></i>
        <i class="fa-solid fa-book-open ri-hdsd ${hd ? 'is-on' : ''}" title="${hd ? 'Có bài viết HDSD' : 'Chưa có HDSD'}"></i>
      </span>`;
  }

  function start(cfg) {
    if (!cfg || !Array.isArray(cfg.scopes) || !cfg.scopes.length) return;

    const normCat = (c) => K.removeVietnameseTones(String(c || '').trim());
    const renameMap = new Map();
    if (cfg.renameCategories && typeof cfg.renameCategories === 'object') {
      Object.entries(cfg.renameCategories).forEach(([from, to]) => {
        if (from && to) renameMap.set(normCat(from), String(to).trim());
      });
    }
    const mapCat = (raw) => {
      const s = String(raw || '').trim();
      return renameMap.get(normCat(s)) || s;
    };
    const moveEndSet = (Array.isArray(cfg.moveCategoriesToEnd) && cfg.moveCategoriesToEnd.length)
      ? new Set(cfg.moveCategoriesToEnd.map(normCat))
      : null;

    const scopes = cfg.scopes.map(s => ({
      ...s,
      coursesLower: (s.courses || []).map(c => c.trim().toLowerCase()),
      excludeSet: (s.excludeCategories && s.excludeCategories.length)
        ? new Set(s.excludeCategories.map(normCat))
        : null,
      includeSet: (s.includeCategories && s.includeCategories.length)
        ? new Set(s.includeCategories.map(normCat))
        : null
    }));
    const allAllowedLower = new Set(scopes.flatMap(s => s.coursesLower));
    const steps = cfg.steps || [];

    let allLessons = [];
    let activeScopeKey = scopes[0].key;
    let activeMode = 'all'; // 'all' | 'video'
    let searchQuery = '';
    let currentStepIdx = 0;
    let stepPlayerReady = false;

    // Playlist Modal State
    let pmState = {
      open: false,
      title: '',
      icon: 'fa-layer-group',
      items: [],
      filteredItems: [],
      idx: 0,
      tab: 'video', // 'video' | 'infographic' | 'online'
      isSingle: false,
      preferVideo: false
    };

    K.media.registerPlayer('mainStepIframe');

    // ---------- 1. Sticky Sliding-Pill Sub-Nav + Scroll-Spy ----------
    const subnav = document.getElementById('kvSubnav');
    const track = document.getElementById('kvSubnavTrack');
    const pill = document.getElementById('kvSubnavPill');
    const navBtns = track ? [...track.querySelectorAll('.kv-subnav-btn')] : [];
    let activeSecId = navBtns[0]?.dataset.target || '';
    let isManualScroll = false;
    let manualTimer = null;

    function movePill(btn) {
      if (!pill || !btn) return;
      pill.style.width = btn.offsetWidth + 'px';
      pill.style.transform = `translateX(${btn.offsetLeft}px)`;
    }

    function setActiveNav(secId, updateHash = false) {
      if (!secId) return;
      activeSecId = secId;
      let activeBtn = null;
      navBtns.forEach(b => {
        const on = b.dataset.target === secId;
        b.classList.toggle('is-active', on);
        if (on) activeBtn = b;
      });
      if (activeBtn) {
        movePill(activeBtn);
        if (track && track.scrollWidth > track.clientWidth) {
          const left = activeBtn.offsetLeft - track.clientWidth / 2 + activeBtn.offsetWidth / 2;
          track.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
        }
      }
      if (updateHash) history.replaceState(null, '', '#' + secId);
    }

    navBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.target);
        if (!target) return;
        isManualScroll = true;
        clearTimeout(manualTimer);
        setActiveNav(btn.dataset.target, true);
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        manualTimer = setTimeout(() => { isManualScroll = false; }, 900);
      });
    });

    if (subnav) {
      const checkStuck = () => subnav.classList.toggle('is-stuck', subnav.getBoundingClientRect().top <= 70);
      window.addEventListener('scroll', checkStuck, { passive: true });
      checkStuck();
    }

    const sectionEls = navBtns.map(b => document.getElementById(b.dataset.target)).filter(Boolean);
    if ('IntersectionObserver' in window && sectionEls.length) {
      const spy = new IntersectionObserver((entries) => {
        if (isManualScroll) return;
        const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length) setActiveNav(visible[0].target.id, false);
      }, { rootMargin: '-26% 0px -60% 0px', threshold: 0 });
      sectionEls.forEach(el => spy.observe(el));
    }

    window.addEventListener('resize', () => {
      const cur = navBtns.find(b => b.dataset.target === activeSecId);
      if (cur) movePill(cur);
    }, { passive: true });
    const initPillPos = () => {
      const hashId = location.hash.replace(/^#/, '');
      const found = navBtns.find(b => b.dataset.target === hashId);
      setActiveNav(found ? found.dataset.target : activeSecId, false);
    };
    setTimeout(initPillPos, 50);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => setTimeout(initPillPos, 20));

    // ---------- 2. Stage 01: 6 Onboarding Steps ----------
    function selectStep(idx, autoplay = true) {
      if (!steps.length) return;
      currentStepIdx = (idx + steps.length) % steps.length;
      const item = steps[currentStepIdx];
      const ind = document.getElementById('activeStepIndicator');
      const title = document.getElementById('activeStepTitle');
      const desc = document.getElementById('activeStepDesc');
      const ytLink = document.getElementById('activeYoutubeDirect');

      if (ind) ind.textContent = `${cfg.stepUnit || 'Bước'} ${currentStepIdx + 1} / ${steps.length}`;
      if (title) title.textContent = item.title;
      if (desc && item.desc) desc.textContent = item.desc;
      if (ytLink) ytLink.href = `https://www.youtube.com/watch?v=${item.videoId}`;

      document.querySelectorAll('.kv-step-card').forEach((el, i) => {
        el.classList.toggle('is-active', i === currentStepIdx);
      });

      if (autoplay || stepPlayerReady) {
        stepPlayerReady = true;
        const ph = document.getElementById('stepPlaceholder');
        if (ph) ph.style.display = 'none';
        K.media.activatePlayer('mainStepIframe', item.videoId, autoplay);
      }
    }

    document.querySelectorAll('.kv-step-card').forEach(btn => {
      btn.addEventListener('click', () => selectStep(parseInt(btn.dataset.step, 10), true));
    });
    document.getElementById('nextStepBtn')?.addEventListener('click', () => selectStep(currentStepIdx + 1, true));
    document.getElementById('stepPlaceholder')?.addEventListener('click', () => selectStep(currentStepIdx, true));
    document.getElementById('stepOpenDetailBtn')?.addEventListener('click', () => {
      const st = steps[currentStepIdx];
      if (!st) return;
      const key = K.removeVietnameseTones(st.matchTitle || st.title);
      const found = allLessons.find(l => K.removeVietnameseTones(l.noiDung).includes(key))
        || allLessons.find(l => K.getYoutubeId(l.youtube) === st.videoId);
      if (found) {
        openSingleModal(found, found.infographic ? 'infographic' : (found.github ? 'online' : 'video'));
      } else {
        K.showToast('Không tìm thấy chi tiết bài học tương ứng.');
      }
    });

    const stepFrame = document.getElementById('mainStepIframe');
    if (stepFrame && steps.length) {
      selectStep(0, false);
      K.media.observeLazy(stepFrame, () => {
        if (!stepPlayerReady) {
          stepPlayerReady = true;
          const ph = document.getElementById('stepPlaceholder');
          if (ph) ph.style.display = 'none';
          stepFrame.src = K.toYoutubeEmbed(steps[currentStepIdx].videoId, false);
        }
      });
    }

    // ---------- 3. Stage 02: Explorer Helpers ----------
    function getScopeLessons(scopeKey) {
      const sc = scopes.find(s => s.key === scopeKey) || scopes[0];
      return allLessons.filter(l => {
        if (!sc.coursesLower.includes(l.khoaHoc.trim().toLowerCase())) return false;
        const catNorm = normCat(l.phanLoai || 'Khác');
        if (sc.includeSet && !sc.includeSet.has(catNorm)) return false;
        if (sc.excludeSet && sc.excludeSet.has(catNorm)) return false;
        return true;
      });
    }

    function updateHeroAndScopeCounts() {
      // Hero stats reflect PRIMARY scope (e.g. Retail 139 / 110 / 30)
      const primary = getScopeLessons(scopes[0].key);
      const pVids = primary.filter(l => Boolean(K.getYoutubeId(l.youtube))).length;
      const pCats = new Set(primary.map(l => l.phanLoai || 'Khác')).size;

      const sL = document.getElementById('heroStatLessons');
      const sV = document.getElementById('heroStatVideos');
      const sC = document.getElementById('heroStatCats');
      if (sL) sL.textContent = String(primary.length);
      if (sV) sV.textContent = String(pVids);
      if (sC) sC.textContent = String(pCats);

      // Update scope tab counters
      scopes.forEach(sc => {
        const list = getScopeLessons(sc.key);
        const badge = document.getElementById(`scopeCount-${sc.key}`);
        if (badge) badge.textContent = String(list.length);
      });

      // Update mode toggle video count for active scope
      const curList = getScopeLessons(activeScopeKey);
      const curVids = curList.filter(l => Boolean(K.getYoutubeId(l.youtube))).length;
      const mv = document.getElementById('modeVideoCount');
      const ma = document.getElementById('modeAllCount');
      if (ma) ma.textContent = String(curList.length);
      if (mv) mv.textContent = String(curVids);
    }

    function renderExplorer() {
      const container = document.getElementById('explorerBody');
      if (!container) return;

      const scopeList = getScopeLessons(activeScopeKey);
      const modeList = activeMode === 'video'
        ? scopeList.filter(l => Boolean(K.getYoutubeId(l.youtube)))
        : scopeList;

      const q = K.removeVietnameseTones(searchQuery.trim());

      // Case A: Searching inline -> flat matching cards
      if (q) {
        const matches = modeList.filter(l =>
          K.removeVietnameseTones(`${l.noiDung} ${l.moTa} ${l.phanLoai} ${l.khoaHoc}`).includes(q)
        );
        if (!matches.length) {
          container.innerHTML = `
            <div class="kv-empty-state">
              <i class="fa-regular fa-folder-open"></i>
              <h3>Không tìm thấy tính năng phù hợp</h3>
              <p>Hãy thử từ khóa khác hoặc chuyển đổi giữa “Tất cả học liệu” và “Chỉ xem Video”.</p>
              <button type="button" class="kv-btn kv-btn--outline kv-btn--sm" id="expEmptyClear"><i class="fa-solid fa-rotate-left"></i><span>Xóa từ khóa tìm kiếm</span></button>
            </div>`;
          document.getElementById('expEmptyClear')?.addEventListener('click', () => {
            searchQuery = '';
            const inp = document.getElementById('expSearchInput');
            if (inp) inp.value = '';
            document.getElementById('expSearchClear')?.classList.remove('is-show');
            renderExplorer();
          });
          return;
        }
        container.innerHTML = `
          <div class="kv-band-head">
            <h3><i class="fa-solid fa-magnifying-glass"></i>Kết quả tìm kiếm</h3>
            <span>${matches.length} bài học khớp từ khóa</span>
          </div>
          <div class="kv-search-grid">
            ${matches.map((it, idx) => `
              <button type="button" class="kv-sres-card" data-sridx="${idx}">
                <div>
                  <div class="kv-single-top" style="margin-bottom:8px;">
                    <span class="kv-cpill">${K.escapeHtml(it.phanLoai || it.khoaHoc)}</span>
                    <span class="kv-single-tag">${K.escapeHtml(it.khoaHoc)}</span>
                  </div>
                  <div class="kv-sres-title">${K.escapeHtml(it.noiDung)}</div>
                  <p class="kv-sres-desc" style="margin-top:6px;">${K.escapeHtml(it.moTa || 'Xem chi tiết Video, Infographic, Học Online và HDSD.')}</p>
                </div>
                <div class="kv-single-foot">
                  ${resIconsHtml(it)}
                  <span class="kv-single-open">Xem ngay <i class="fa-solid fa-arrow-right"></i></span>
                </div>
              </button>`).join('')}
          </div>`;
        container.querySelectorAll('[data-sridx]').forEach(btn => {
          btn.addEventListener('click', () => {
            const item = matches[parseInt(btn.dataset.sridx, 10)];
            if (item) openSingleModal(item, activeMode === 'video' ? 'video' : null);
          });
        });
        return;
      }

      // Case B: Group by Phân loại in exact Google Sheet STT order (Option A — unified grid)
      const groupsMap = new Map();
      modeList.forEach(item => {
        const cat = item.phanLoai || 'Khác';
        if (!groupsMap.has(cat)) groupsMap.set(cat, []);
        groupsMap.get(cat).push(item);
      });

      let categories = [];
      groupsMap.forEach((items, name) => {
        categories.push({ name, items });
      });
      if (moveEndSet) {
        categories = [
          ...categories.filter(g => !moveEndSet.has(normCat(g.name))),
          ...categories.filter(g => moveEndSet.has(normCat(g.name)))
        ];
      }

      if (!categories.length) {
        container.innerHTML = '<div class="kv-empty-state"><i class="fa-regular fa-folder-open"></i><h3>Chưa có dữ liệu</h3></div>';
        return;
      }

      const vidPillCls = activeMode === 'video' ? 'kv-cpill kv-cpill--vid-strong' : 'kv-cpill kv-cpill--vid';
      container.innerHTML = `
        <div class="kv-band-head">
          <h3><i class="fa-solid fa-layer-group"></i>Nhóm tính năng theo phân loại</h3>
          <span>${categories.length} nhóm · Theo thứ tự Google Sheet</span>
        </div>
        <div class="kv-cat-grid">
          ${categories.map((g, ci) => {
            const isSingle = g.items.length === 1;
            const vidCount = g.items.filter(x => Boolean(K.getYoutubeId(x.youtube))).length;
            const icon = getCategoryIcon(g.name);

            if (isSingle) {
              const it = g.items[0];
              const descText = it.moTa
                ? it.moTa
                : (it.noiDung && it.noiDung !== g.name ? it.noiDung : 'Xem chi tiết Video, Infographic, Học Online và HDSD.');
              return `
                <button type="button" class="kv-cat-card" data-cidx="${ci}">
                  <div>
                    <div class="kv-cat-top">
                      <span class="kv-cat-ic"><i class="fa-solid ${icon}"></i></span>
                      <div class="kv-cat-counts">
                        <span class="kv-cpill">1 bài</span>
                        ${vidCount ? `<span class="${vidPillCls}"><i class="fa-brands fa-youtube"></i>1</span>` : ''}
                      </div>
                    </div>
                    <h4 class="kv-cat-title" style="margin-top:14px;">${K.escapeHtml(g.name)}</h4>
                    <p class="kv-cat-desc">${K.escapeHtml(descText)}</p>
                  </div>
                  <div class="kv-cat-foot">
                    ${resIconsHtml(it)}
                    <span class="kv-single-open">${activeMode === 'video' ? 'Xem Video' : 'Xem ngay'} <i class="fa-solid fa-arrow-right"></i></span>
                  </div>
                </button>`;
            }

            const preview = g.items.slice(0, 3).map(x => `<span>• ${K.escapeHtml(x.noiDung)}</span>`).join('');
            return `
              <button type="button" class="kv-cat-card" data-cidx="${ci}">
                <div>
                  <div class="kv-cat-top">
                    <span class="kv-cat-ic"><i class="fa-solid ${icon}"></i></span>
                    <div class="kv-cat-counts">
                      <span class="kv-cpill">${g.items.length} bài</span>
                      ${vidCount ? `<span class="${vidPillCls}"><i class="fa-brands fa-youtube"></i>${vidCount}</span>` : ''}
                    </div>
                  </div>
                  <h4 class="kv-cat-title" style="margin-top:14px;">${K.escapeHtml(g.name)}</h4>
                  <div class="kv-cat-preview">${preview}</div>
                </div>
                <div class="kv-cat-foot">
                  <span>${activeMode === 'video' ? 'Mở Playlist Video' : 'Mở danh sách chi tiết'}</span>
                  <i class="fa-solid fa-arrow-right"></i>
                </div>
              </button>`;
          }).join('')}
        </div>`;

      container.querySelectorAll('[data-cidx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const g = categories[parseInt(btn.dataset.cidx, 10)];
          if (!g) return;
          if (g.items.length === 1) {
            openSingleModal(g.items[0], activeMode === 'video' ? 'video' : null);
          } else {
            openPlaylistModal(g.name, getCategoryIcon(g.name), g.items, 0, activeMode === 'video');
          }
        });
      });
    }

    // Scope & Mode Events
    document.querySelectorAll('.kv-scope-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeScopeKey = btn.dataset.scope;
        document.querySelectorAll('.kv-scope-btn').forEach(b => b.classList.toggle('is-active', b === btn));
        updateHeroAndScopeCounts();
        renderExplorer();
      });
    });
    document.querySelectorAll('.kv-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeMode = btn.dataset.mode;
        document.querySelectorAll('.kv-mode-btn').forEach(b => b.classList.toggle('is-active', b === btn));
        renderExplorer();
      });
    });

    const expSearch = document.getElementById('expSearchInput');
    const expClear = document.getElementById('expSearchClear');
    expSearch?.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      expClear?.classList.toggle('is-show', Boolean(searchQuery.trim()));
      renderExplorer();
    });
    expClear?.addEventListener('click', () => {
      searchQuery = '';
      if (expSearch) expSearch.value = '';
      expClear.classList.remove('is-show');
      renderExplorer();
    });

    document.getElementById('randomVideoBtn')?.addEventListener('click', () => {
      const vids = getScopeLessons(activeScopeKey).filter(l => Boolean(K.getYoutubeId(l.youtube)));
      if (!vids.length) {
        K.showToast('Chưa có video trong nhóm này.');
        return;
      }
      const chosen = vids[Math.floor(Math.random() * vids.length)];
      const sameCatVids = vids.filter(v => v.phanLoai === chosen.phanLoai);
      if (sameCatVids.length >= 2) {
        const idx = Math.max(0, sameCatVids.indexOf(chosen));
        openPlaylistModal(chosen.phanLoai || 'Video', getCategoryIcon(chosen.phanLoai), sameCatVids, idx, true);
      } else {
        openSingleModal(chosen, 'video');
      }
    });

    // ---------- 4. Hero Unified Quick Search (Searches ALL scopes, opens Modal directly) ----------
    const hInp = document.getElementById('heroExplorerSearch');
    const hDd = document.getElementById('heroExplorerDropdown');
    document.getElementById('heroJumpCategoriesBtn')?.addEventListener('click', () => {
      document.getElementById('kho-tinh-nang')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    function renderHeroDd(val) {
      if (!hDd) return;
      const q = K.removeVietnameseTones((val || '').trim());
      if (!q) { hDd.classList.remove('is-open'); return; }
      const matches = allLessons.filter(l =>
        K.removeVietnameseTones(`${l.noiDung} ${l.moTa} ${l.phanLoai} ${l.khoaHoc}`).includes(q)
      );
      if (!matches.length) {
        hDd.innerHTML = '<div class="kv-dd-empty">Không tìm thấy tính năng phù hợp.</div>';
        hDd.classList.add('is-open');
        return;
      }
      const slice = matches.slice(0, 14);
      hDd.innerHTML = slice.map((item, idx) => `
        <button type="button" class="kv-dd-item" data-hres="${idx}">
          <div class="kv-dd-item-main">
            <div class="kv-dd-item-title">${K.escapeHtml(item.noiDung)}</div>
            <div class="kv-dd-item-desc">${K.escapeHtml(item.phanLoai || '')}${item.moTa ? ' · ' + K.escapeHtml(item.moTa) : ''}</div>
          </div>
          <span class="kv-dd-badge">${K.escapeHtml(item.khoaHoc)}</span>
        </button>`).join('');
      hDd.classList.add('is-open');
      hDd.querySelectorAll('[data-hres]').forEach(btn => {
        btn.addEventListener('click', () => {
          hDd.classList.remove('is-open');
          const chosen = slice[parseInt(btn.dataset.hres, 10)];
          if (chosen) openSingleModal(chosen, null);
        });
      });
    }
    hInp?.addEventListener('input', (e) => renderHeroDd(e.target.value));
    hInp?.addEventListener('focus', (e) => { if (e.target.value.trim()) renderHeroDd(e.target.value); });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#heroOmniWrap')) hDd?.classList.remove('is-open');
    });

    // ---------- 5. 2-Column Playlist / All-in-One Modal ----------
    function ensurePlaylistModal() {
      if (document.getElementById('kvPlaylistModal')) return;
      const div = document.createElement('div');
      div.innerHTML = `
        <div id="kvPlaylistModal" class="kv-modal-backdrop" role="dialog" aria-modal="true" aria-label="Chi tiết tính năng và video">
          <div class="kv-pm-box" id="kvPmBox">
            <div class="kv-pm-head">
              <div class="kv-pm-head-info">
                <span class="kv-pm-head-ic" id="kvPmHeadIc"><i class="fa-solid fa-layer-group"></i></span>
                <div style="min-width:0;">
                  <h3 id="kvPmHeadTitle">Tên phân loại</h3>
                  <div class="kv-pm-head-sub" id="kvPmHeadSub">0 bài học</div>
                </div>
              </div>
              <button type="button" class="kv-modal-close" id="kvPmClose" aria-label="Đóng">&times;</button>
            </div>

            <div class="kv-pm-body">
              <aside class="kv-pm-side">
                <div class="kv-pm-side-search">
                  <i class="fa-solid fa-magnifying-glass"></i>
                  <input type="text" id="kvPmFilter" autocomplete="off" placeholder="Lọc nhanh trong nhóm...">
                </div>
                <div class="kv-pm-list no-scrollbar" id="kvPmList"></div>
              </aside>

              <div class="kv-pm-main">
                <div class="kv-pm-lesson-top">
                  <div class="kv-pm-badges">
                    <span class="kv-cpill" id="kvPmCourseBadge">Retail 01</span>
                    <span class="kv-cpill" id="kvPmCatBadge">Phân loại</span>
                  </div>
                  <h4 id="kvPmLessonTitle">Tên bài học</h4>
                  <p id="kvPmLessonDesc"></p>
                </div>

                <div class="kv-pm-tabs no-scrollbar" role="tablist">
                  <button type="button" class="kv-pm-tab" data-tab="video" id="kvPmTabVideo"><i class="fa-brands fa-youtube"></i><span>Video</span></button>
                  <button type="button" class="kv-pm-tab" data-tab="infographic" id="kvPmTabInfo"><i class="fa-regular fa-image"></i><span>Infographic</span></button>
                  <button type="button" class="kv-pm-tab" data-tab="online" id="kvPmTabOnline"><i class="fa-solid fa-graduation-cap"></i><span>Học Online</span></button>
                </div>

                <div class="kv-pm-stage" id="kvPmStage"></div>
              </div>
            </div>

            <div class="kv-pm-foot">
              <div class="kv-pm-foot-group" id="kvPmNavGroup">
                <button type="button" class="kv-btn kv-btn--outline kv-btn--sm" id="kvPmPrev"><i class="fa-solid fa-chevron-left"></i><span>Bài trước</span></button>
                <button type="button" class="kv-btn kv-btn--outline kv-btn--sm" id="kvPmNext"><span>Bài tiếp</span><i class="fa-solid fa-chevron-right"></i></button>
              </div>
              <div class="kv-pm-foot-group">
                <button type="button" class="kv-btn kv-btn--soft kv-btn--sm" id="kvPmCopyLink"><i class="fa-solid fa-link"></i><span>Copy link</span></button>
                <a id="kvPmExtMedia" href="#" target="_blank" rel="noopener noreferrer" class="kv-btn kv-btn--soft kv-btn--sm"><i class="fa-solid fa-arrow-up-right-from-square"></i><span>Mở tab mới</span></a>
                <a id="kvPmHdsd" href="#" target="_blank" rel="noopener noreferrer" class="kv-btn kv-btn--primary kv-btn--sm"><i class="fa-solid fa-book-open"></i><span>Xem HDSD</span></a>
              </div>
            </div>
          </div>
        </div>`;
      document.body.appendChild(div.firstElementChild);

      const modal = document.getElementById('kvPlaylistModal');
      const closePm = () => {
        pmState.open = false;
        const st = document.getElementById('kvPmStage');
        if (st) st.innerHTML = ''; // kill active iframe audio immediately
        modal.classList.remove('is-open');
        if (!document.querySelector('.kv-modal-backdrop.is-open, .kv-viewer-backdrop.is-open')) {
          document.body.classList.remove('modal-open');
        }
      };

      document.getElementById('kvPmClose')?.addEventListener('click', closePm);
      modal.addEventListener('click', (e) => { if (e.target === modal) closePm(); });

      document.getElementById('kvPmFilter')?.addEventListener('input', (e) => {
        const q = K.removeVietnameseTones(e.target.value.trim());
        pmState.filteredItems = q
          ? pmState.items.filter(it => K.removeVietnameseTones(`${it.noiDung} ${it.khoaHoc}`).includes(q))
          : [...pmState.items];
        renderPmSidebar();
      });

      document.querySelectorAll('.kv-pm-tab').forEach(btn => {
        btn.addEventListener('click', () => {
          if (btn.disabled) return;
          pmState.tab = btn.dataset.tab;
          renderPmStage(true);
        });
      });

      document.getElementById('kvPmPrev')?.addEventListener('click', () => {
        if (pmState.items.length < 2) return;
        pmState.idx = (pmState.idx - 1 + pmState.items.length) % pmState.items.length;
        renderPmCurrentLesson(true);
      });
      document.getElementById('kvPmNext')?.addEventListener('click', () => {
        if (pmState.items.length < 2) return;
        pmState.idx = (pmState.idx + 1) % pmState.items.length;
        renderPmCurrentLesson(true);
      });
      document.getElementById('kvPmCopyLink')?.addEventListener('click', () => {
        const it = pmState.items[pmState.idx];
        if (!it) return;
        const shareUrl = `${location.origin}${location.pathname}?bai=${encodeURIComponent(it.noiDung)}`;
        K.copyText(shareUrl);
      });

      document.addEventListener('keydown', (e) => {
        if (!pmState.open) return;
        if (e.key === 'Escape') closePm();
        else if (!pmState.isSingle && e.key === 'ArrowRight') {
          if (document.activeElement?.tagName === 'INPUT') return;
          document.getElementById('kvPmNext')?.click();
        } else if (!pmState.isSingle && e.key === 'ArrowLeft') {
          if (document.activeElement?.tagName === 'INPUT') return;
          document.getElementById('kvPmPrev')?.click();
        }
      });
    }

    function pickDefaultTab(item, preferVideo, forcedTab = null) {
      const hasV = Boolean(K.getYoutubeId(item.youtube));
      const hasI = Boolean(item.infographic);
      const hasO = Boolean(item.github);
      if (forcedTab === 'video' && hasV) return 'video';
      if (forcedTab === 'infographic' && hasI) return 'infographic';
      if (forcedTab === 'online' && hasO) return 'online';
      if (preferVideo && hasV) return 'video';
      if (hasV) return 'video';
      if (hasI) return 'infographic';
      if (hasO) return 'online';
      return 'infographic';
    }

    function renderPmSidebar() {
      const list = document.getElementById('kvPmList');
      if (!list) return;
      const curItem = pmState.items[pmState.idx];
      if (!pmState.filteredItems.length) {
        list.innerHTML = '<div style="padding:18px;text-align:center;font-size:12.5px;color:var(--mute);">Không có bài khớp.</div>';
        return;
      }
      list.innerHTML = pmState.filteredItems.map(it => {
        const origIdx = pmState.items.indexOf(it);
        const active = it === curItem;
        return `
          <button type="button" class="kv-pm-item ${active ? 'is-active' : ''}" data-pmidx="${origIdx}">
            <span class="kv-pm-item-num">${origIdx + 1}</span>
            <div class="kv-pm-item-main">
              <div class="kv-pm-item-title">${K.escapeHtml(it.noiDung)}</div>
              <div class="kv-pm-item-meta">
                <span>${K.escapeHtml(it.khoaHoc)}</span>
                ${resIconsHtml(it)}
              </div>
            </div>
          </button>`;
      }).join('');
      list.querySelectorAll('[data-pmidx]').forEach(btn => {
        btn.addEventListener('click', () => {
          pmState.idx = parseInt(btn.dataset.pmidx, 10);
          renderPmCurrentLesson(true);
        });
      });
      list.querySelector('.kv-pm-item.is-active')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    function renderPmStage(autoplayVideo = true) {
      const it = pmState.items[pmState.idx];
      const stage = document.getElementById('kvPmStage');
      const extBtn = document.getElementById('kvPmExtMedia');
      if (!it || !stage) return;

      document.querySelectorAll('.kv-pm-tab').forEach(b => {
        b.classList.toggle('is-active', b.dataset.tab === pmState.tab);
      });

      stage.className = 'kv-pm-stage';
      let extHref = it.hdsd || '#';

      if (pmState.tab === 'video' && K.getYoutubeId(it.youtube)) {
        stage.classList.add('is-video');
        stage.innerHTML = `<iframe src="${K.toYoutubeEmbed(it.youtube, autoplayVideo)}" title="${K.escapeAttr(it.noiDung)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
        extHref = `https://www.youtube.com/watch?v=${K.getYoutubeId(it.youtube)}`;
      } else if (pmState.tab === 'infographic' && it.infographic) {
        stage.innerHTML = `<img src="${K.escapeAttr(it.infographic)}" alt="Infographic ${K.escapeAttr(it.noiDung)}" loading="lazy"><span class="kv-info-zoom"><i class="fa-solid fa-magnifying-glass-plus"></i> Phóng to toàn màn hình</span>`;
        stage.querySelector('img')?.addEventListener('click', () => K.openViewer(it.infographic, it.noiDung, 'IMAGE', it.khoaHoc));
        extHref = it.infographic;
      } else if (pmState.tab === 'online' && it.github) {
        stage.classList.add('is-online');
        stage.innerHTML = `<iframe src="${K.escapeAttr(it.github)}" title="E-Learning ${K.escapeAttr(it.noiDung)}" allowfullscreen></iframe>`;
        extHref = it.github;
      } else {
        stage.innerHTML = '<div style="padding:36px;text-align:center;color:var(--mute);font-size:13.5px;"><i class="fa-regular fa-file-lines" style="font-size:28px;display:block;margin-bottom:8px;opacity:.45;"></i>Mục này hiện chưa có học liệu ở tab đang chọn. Vui lòng xem HDSD ở nút bên dưới.</div>';
      }

      if (extBtn) {
        extBtn.href = extHref;
        extBtn.style.display = extHref && extHref !== '#' ? '' : 'none';
      }
    }

    function renderPmCurrentLesson(autoplayVideo = true) {
      const it = pmState.items[pmState.idx];
      if (!it) return;
      const cc = K.courseColor(it.khoaHoc);
      const cb = document.getElementById('kvPmCourseBadge');
      const catb = document.getElementById('kvPmCatBadge');
      if (cb) {
        cb.textContent = it.khoaHoc;
        cb.style.background = cc.bg;
        cb.style.color = cc.color;
        cb.style.borderColor = cc.border;
      }
      if (catb) catb.textContent = it.phanLoai || pmState.title;
      document.getElementById('kvPmLessonTitle').textContent = it.noiDung;
      document.getElementById('kvPmLessonDesc').textContent = it.moTa || 'Tài liệu hướng dẫn nghiệp vụ chuẩn hóa KiotViet.';

      const tv = document.getElementById('kvPmTabVideo');
      const ti = document.getElementById('kvPmTabInfo');
      const to = document.getElementById('kvPmTabOnline');
      if (tv) tv.disabled = !K.getYoutubeId(it.youtube);
      if (ti) ti.disabled = !it.infographic;
      if (to) to.disabled = !it.github;

      const hdsd = document.getElementById('kvPmHdsd');
      if (hdsd) {
        hdsd.href = it.hdsd || '#';
        hdsd.style.display = it.hdsd ? '' : 'none';
      }

      // Auto-select available tab if current tab isn't available on this lesson
      const curDisabled = (pmState.tab === 'video' && tv?.disabled)
        || (pmState.tab === 'infographic' && ti?.disabled)
        || (pmState.tab === 'online' && to?.disabled);
      if (curDisabled) pmState.tab = pickDefaultTab(it, pmState.preferVideo);

      if (!pmState.isSingle) renderPmSidebar();
      renderPmStage(autoplayVideo);
    }

    function openPlaylistModal(title, icon, items, startIdx = 0, preferVideo = false, forcedTab = null) {
      ensurePlaylistModal();
      K.media.pauseAllExcept('__none__');
      pmState = {
        open: true,
        title,
        icon: icon || 'fa-layer-group',
        items: [...items],
        filteredItems: [...items],
        idx: startIdx,
        tab: pickDefaultTab(items[startIdx], preferVideo, forcedTab),
        isSingle: items.length <= 1,
        preferVideo
      };

      const box = document.getElementById('kvPmBox');
      box.classList.toggle('is-single', pmState.isSingle);
      document.getElementById('kvPmHeadIc').innerHTML = `<i class="fa-solid ${pmState.icon}"></i>`;
      document.getElementById('kvPmHeadTitle').textContent = title;
      const vidCount = items.filter(x => Boolean(K.getYoutubeId(x.youtube))).length;
      document.getElementById('kvPmHeadSub').textContent = pmState.isSingle
        ? items[0].khoaHoc
        : `${items.length} bài học · ${vidCount} video`;
      const fInp = document.getElementById('kvPmFilter');
      if (fInp) fInp.value = '';
      const navGrp = document.getElementById('kvPmNavGroup');
      if (navGrp) navGrp.style.display = pmState.isSingle ? 'none' : '';

      renderPmCurrentLesson(true);
      K.openModalEl(document.getElementById('kvPlaylistModal'));
    }

    function openSingleModal(item, forcedTab = null) {
      if (!item) return;
      openPlaylistModal(
        item.phanLoai || item.noiDung,
        getCategoryIcon(item.phanLoai),
        [item],
        0,
        forcedTab === 'video',
        forcedTab
      );
    }

    // ---------- 6. Stage 03 Canva Lazy Load + thuehkd 53 Links Filter & Demo Modal ----------
    const canvaEl = document.getElementById('canvaEmbedIframe');
    if (canvaEl && canvaEl.dataset.src) {
      K.media.observeLazy(canvaEl, (el) => {
        if (!el.src || el.src === 'about:blank') el.src = el.dataset.src;
      }, '380px 0px');
    }

    const hdsdFilter = document.getElementById('hdsdQuickFilter');
    if (hdsdFilter) {
      const countEl = document.getElementById('hdsdLinkCount');
      const allLinks = [...document.querySelectorAll('.kv-hdsd-link')];
      const totalLinks = allLinks.length;
      if (countEl) countEl.textContent = `${totalLinks} tài liệu`;

      const SYNONYMS = {
        tt152: 'thong tu 152',
        tt88: 'thong tu 88',
        nd141: 'nghi dinh 141',
        nd68: 'nghi dinh 68',
        hddt: 'hoa don dien tu',
        einvoice: 'hoa don dien tu',
        cks: 'chu ky so',
        hkd: 'ho kinh doanh',
        gtgt: 'gia tri gia tang',
        tncn: 'thu nhap ca nhan'
      };
      hdsdFilter.addEventListener('input', (e) => {
        const rawQ = K.removeVietnameseTones(e.target.value.trim());
        const q = SYNONYMS[rawQ.replace(/\s+/g, '')] || rawQ;
        let shown = 0;
        allLinks.forEach(a => {
          const hay = K.removeVietnameseTones(a.textContent + ' ' + (a.dataset.group || ''));
          const match = !rawQ || hay.includes(rawQ) || hay.includes(q);
          a.style.display = match ? '' : 'none';
          if (match) shown++;
        });
        document.querySelectorAll('.kv-hdsd-group').forEach(grp => {
          const any = [...grp.querySelectorAll('.kv-hdsd-link')].some(a => a.style.display !== 'none');
          grp.style.display = any ? '' : 'none';
        });
        document.querySelectorAll('.kv-hdsd-system').forEach(sys => {
          const any = [...sys.querySelectorAll('.kv-hdsd-group')].some(g => g.style.display !== 'none');
          sys.style.display = any ? '' : 'none';
        });
        if (countEl) countEl.textContent = rawQ ? `${shown} / ${totalLinks} tài liệu` : `${totalLinks} tài liệu`;
      });
    }

    document.querySelectorAll('[data-open-demo]').forEach(btn => {
      btn.addEventListener('click', () => K.openModalEl(document.getElementById('demoModal')));
    });

    // Universal Modal Viewer trigger for Intro / Outro / Quiz links
    document.querySelectorAll('[data-open-viewer]').forEach(el => {
      el.addEventListener('click', (e) => {
        if (el.tagName === 'A' && (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) return;
        const src = el.dataset.viewerSrc || el.getAttribute('href');
        if (!src || src === '#') return;
        e.preventDefault();
        K.openViewer(src, el.dataset.viewerTitle || el.textContent.trim(), el.dataset.viewerType || 'IFRAME', el.dataset.viewerBadge || 'Khóa học');
      });
    });

    // ---------- 7. Stage 04 Core-Value Accordion AI Prompts ----------
    const vcs = [...document.querySelectorAll('.kv-vc')];
    const openVc = (idx) => vcs.forEach((c, i) => c.classList.toggle('is-open', i === idx));
    vcs.forEach((card, idx) => {
      card.addEventListener('pointerenter', () => {
        if (window.matchMedia('(hover: hover)').matches) openVc(idx);
      });
      card.addEventListener('click', (e) => {
        if (e.target.closest('.kv-vc-copy')) return;
        openVc(idx);
      });
      const copyBtn = card.querySelector('.kv-vc-copy');
      const promptEl = card.querySelector('.kv-vc-d');
      copyBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        openVc(idx);
        K.copyText(promptEl?.innerText || '', copyBtn, promptEl);
      });
    });
    if (vcs.length) openVc(0);

    // ---------- 8. Load Data & Deep-link ?bai= ----------
    let deepLinkHandled = false;
    K.loadLessons((rows) => {
      allLessons = rows
        .filter(it => allAllowedLower.has(it.khoaHoc.trim().toLowerCase()))
        .map(it => renameMap.size ? { ...it, phanLoai: mapCat(it.phanLoai) } : it);
      updateHeroAndScopeCounts();
      renderExplorer();

      if (!deepLinkHandled && allLessons.length) {
        deepLinkHandled = true;
        const qBai = new URLSearchParams(window.location.search).get('bai');
        if (qBai) {
          const target = K.removeVietnameseTones(qBai);
          const found = allLessons.find(l => K.removeVietnameseTones(l.noiDung).includes(target));
          if (found) openSingleModal(found, null);
        }
      }
    });
  }

  window.KVExplorer = { start, TAX_CATEGORIES };
})();
