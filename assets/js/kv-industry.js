/* =====================================================================
   KiotViet E-Learning — Seamless Vertical Industry Page Engine
   Powers: retail/, fnb/, salon/, hotel/, thuehkd/
   Reads window.KV_INDUSTRY_CONFIG and wires:
   - Sticky Sliding-Pill Sub-Nav + IntersectionObserver Scroll-Spy
   - Hero Quick Search (jumps to #tra-cuu and selects lesson)
   - Section 01: Core Steps Video Player (lazy-load + cross-pause)
   - Section 02: Explore Videos (sorted newest, inline filter, random, modal)
   - Section 03: Canva HDSD (lazy-load) OR thuehkd Bento 53-link filter + Demo modal
   - Section 04: Lesson Lookup & Infographic (deep-link ?bai= + Lightbox + 3 buttons)
   - Section 05: AI Agent + Core-Value Accordion Prompts (.kv-vc)
   ===================================================================== */
(function () {
  'use strict';

  const K = window.KVCore;
  if (!K) {
    console.error('[KVIndustry] KVCore is required before kv-industry.js');
    return;
  }

  function start(cfg) {
    if (!cfg) return;
    let lessonsData = [];
    let exploreList = [];
    let currentStepIdx = 0;
    let currentExploreIdx = 0;
    let stepPlayerReady = false;
    let explorePlayerReady = false;

    const allowedLower = (cfg.allowedCourses || []).map(c => c.trim().toLowerCase());
    const steps = cfg.steps || [];

    // Register YouTube iframes for smart auto-pause across sections
    K.media.registerPlayer('mainStepIframe');
    K.media.registerPlayer('explorePlayerIframe');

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
        // Keep active pill visible inside horizontal scroll track on mobile
        if (track && track.scrollWidth > track.clientWidth) {
          const left = activeBtn.offsetLeft - track.clientWidth / 2 + activeBtn.offsetWidth / 2;
          track.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
        }
      }
      if (updateHash) {
        history.replaceState(null, '', '#' + secId);
      }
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
      const checkStuck = () => {
        const r = subnav.getBoundingClientRect();
        subnav.classList.toggle('is-stuck', r.top <= 70);
      };
      window.addEventListener('scroll', checkStuck, { passive: true });
      checkStuck();
    }

    const sectionEls = navBtns.map(b => document.getElementById(b.dataset.target)).filter(Boolean);
    if ('IntersectionObserver' in window && sectionEls.length) {
      const spy = new IntersectionObserver((entries) => {
        if (isManualScroll) return;
        const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length) {
          setActiveNav(visible[0].target.id, false);
        }
      }, { rootMargin: '-28% 0px -58% 0px', threshold: 0 });
      sectionEls.forEach(el => spy.observe(el));
    }

    window.addEventListener('resize', () => {
      const cur = navBtns.find(b => b.dataset.target === activeSecId);
      if (cur) movePill(cur);
    }, { passive: true });

    // Initial pill position after fonts ready
    const initPillPos = () => {
      const hashId = location.hash.replace(/^#/, '');
      const found = navBtns.find(b => b.dataset.target === hashId);
      setActiveNav(found ? found.dataset.target : activeSecId, false);
    };
    setTimeout(initPillPos, 50);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => setTimeout(initPillPos, 20));
    }

    // ---------- 2. Section 01: Core Steps Video Player ----------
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

    // Lazy load first step iframe when Section 01 scrolls near viewport
    const stepStage = document.getElementById('mainStepIframe');
    if (stepStage && steps.length) {
      selectStep(0, false);
      K.media.observeLazy(stepStage, () => {
        if (!stepPlayerReady) {
          stepPlayerReady = true;
          const ph = document.getElementById('stepPlaceholder');
          if (ph) ph.style.display = 'none';
          stepStage.src = K.toYoutubeEmbed(steps[currentStepIdx].videoId, false);
        }
      });
    }

    // ---------- 3. Section 02: Explore Videos ----------
    function renderExploreGrid(filterQuery = '') {
      const grid = document.getElementById('exploreCardsTrack');
      const countBadge = document.getElementById('exploreCountBadge');
      if (!grid) return;

      const q = K.removeVietnameseTones(filterQuery.trim());
      const items = exploreList
        .map((it, idx) => ({ it, idx }))
        .filter(({ it }) => !q || K.removeVietnameseTones(`${it.noiDung} ${it.moTa} ${it.khoaHoc}`).includes(q));

      if (countBadge) countBadge.textContent = `${items.length} video`;

      if (!items.length) {
        grid.innerHTML = '<div style="grid-column:1/-1;padding:24px;text-align:center;color:var(--mute);font-size:13px;">Không tìm thấy video phù hợp.</div>';
        return;
      }

      grid.innerHTML = items.map(({ it, idx }) => `
        <button type="button" class="kv-vid-card ${idx === currentExploreIdx ? 'is-active' : ''}" data-vidx="${idx}">
          <div class="kv-vid-card-top">
            <span>${K.escapeHtml(it.khoaHoc)}</span>
            <i class="fa-brands fa-youtube"></i>
          </div>
          <div class="kv-vid-card-title">${K.escapeHtml(it.noiDung)}</div>
        </button>`).join('');

      grid.querySelectorAll('[data-vidx]').forEach(btn => {
        btn.addEventListener('click', () => {
          selectExploreVideo(parseInt(btn.dataset.vidx, 10), true);
        });
      });
    }

    function selectExploreVideo(idx, autoplay = true) {
      if (!exploreList.length) return;
      currentExploreIdx = Math.max(0, Math.min(exploreList.length - 1, idx));
      const item = exploreList[currentExploreIdx];
      const badge = document.getElementById('exploreCourseBadge');
      const title = document.getElementById('exploreVideoTitle');
      const desc = document.getElementById('exploreVideoDesc');

      if (badge) badge.textContent = item.khoaHoc;
      if (title) title.textContent = item.noiDung;
      if (desc) desc.textContent = item.moTa || 'Video hướng dẫn thao tác thực tế trên phần mềm KiotViet.';

      document.querySelectorAll('#exploreCardsTrack .kv-vid-card').forEach(el => {
        el.classList.toggle('is-active', parseInt(el.dataset.vidx, 10) === currentExploreIdx);
      });

      const vid = K.getYoutubeId(item.youtube);
      if (vid && (autoplay || explorePlayerReady)) {
        explorePlayerReady = true;
        const ph = document.getElementById('explorePlaceholder');
        if (ph) ph.style.display = 'none';
        K.media.activatePlayer('explorePlayerIframe', vid, autoplay);
      }
    }

    function initExploreVideos() {
      exploreList = lessonsData
        .filter(item => Boolean(K.getYoutubeId(item.youtube)))
        .sort((a, b) => {
          const da = K.parseDate(a.dateStr);
          const db = K.parseDate(b.dateStr);
          if (da && db) return db - da;
          if (da) return -1;
          if (db) return 1;
          return 0;
        });

      const statVid = document.getElementById('heroStatVideos');
      if (statVid) statVid.textContent = `${exploreList.length}`;

      if (!exploreList.length) return;
      renderExploreGrid(document.getElementById('exploreFilterInput')?.value || '');
      selectExploreVideo(0, false);

      const frame = document.getElementById('explorePlayerIframe');
      if (frame && !explorePlayerReady) {
        K.media.observeLazy(frame, () => {
          if (!explorePlayerReady && exploreList[currentExploreIdx]) {
            explorePlayerReady = true;
            const ph = document.getElementById('explorePlaceholder');
            if (ph) ph.style.display = 'none';
            frame.src = K.toYoutubeEmbed(exploreList[currentExploreIdx].youtube, false);
          }
        });
      }
    }

    document.getElementById('explorePlaceholder')?.addEventListener('click', () => selectExploreVideo(currentExploreIdx, true));
    document.getElementById('exploreFilterInput')?.addEventListener('input', (e) => renderExploreGrid(e.target.value));
    document.getElementById('randomExploreBtn')?.addEventListener('click', () => {
      if (exploreList.length < 2) return;
      let r = currentExploreIdx;
      while (r === currentExploreIdx) r = Math.floor(Math.random() * exploreList.length);
      selectExploreVideo(r, true);
    });

    // All Videos Modal
    function openAllVideosModal() {
      const m = document.getElementById('allVideosModal');
      renderModalVideos('');
      K.openModalEl(m);
      setTimeout(() => document.getElementById('modalVideoSearchInput')?.focus(), 60);
    }
    function renderModalVideos(q) {
      const list = document.getElementById('modalVideosList');
      if (!list) return;
      const clean = K.removeVietnameseTones((q || '').trim());
      const items = exploreList
        .map((it, idx) => ({ it, idx }))
        .filter(({ it }) => !clean || K.removeVietnameseTones(`${it.noiDung} ${it.moTa} ${it.khoaHoc}`).includes(clean));
      if (!items.length) {
        list.innerHTML = '<div class="kv-dd-empty">Không tìm thấy video phù hợp.</div>';
        return;
      }
      list.innerHTML = items.map(({ it, idx }) => `
        <button type="button" class="kv-dd-item" data-mvidx="${idx}">
          <div class="kv-dd-item-main">
            <div class="kv-dd-item-title">${K.escapeHtml(it.noiDung)}</div>
            <div class="kv-dd-item-desc">${K.escapeHtml(it.moTa || '')}</div>
          </div>
          <span class="kv-dd-badge">${K.escapeHtml(it.khoaHoc)}</span>
        </button>`).join('');
      list.querySelectorAll('[data-mvidx]').forEach(btn => {
        btn.addEventListener('click', () => {
          selectExploreVideo(parseInt(btn.dataset.mvidx, 10), true);
          K.closeModalEl(document.getElementById('allVideosModal'));
        });
      });
    }
    document.getElementById('openAllVideosBtn')?.addEventListener('click', openAllVideosModal);
    document.getElementById('modalVideoSearchInput')?.addEventListener('input', (e) => renderModalVideos(e.target.value));

    // ---------- 4. Section 03: Lazy-load Canva OR Live-Filter thuehkd 53 Links ----------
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
        if (countEl) countEl.textContent = q ? `${shown} / ${totalLinks} tài liệu` : `${totalLinks} tài liệu`;
      });
    }

    // Demo Account Modal (thuehkd)
    document.querySelectorAll('[data-open-demo]').forEach(btn => {
      btn.addEventListener('click', () => K.openModalEl(document.getElementById('demoModal')));
    });

    // ---------- 5. Section 04: Lesson Lookup & Infographic ----------
    function selectLesson(item, scrollToLookup = false) {
      if (!item) return;
      const badge = document.getElementById('lessonCourseBadge');
      const title = document.getElementById('lessonTitle');
      const desc = document.getElementById('lessonDesc');
      const resBox = document.getElementById('resultContainer');
      const actBox = document.getElementById('lessonActionsUnderImg');
      const cc = K.courseColor(item.khoaHoc);

      if (badge) {
        badge.textContent = item.khoaHoc;
        badge.style.background = cc.bg;
        badge.style.color = cc.color;
        badge.style.borderColor = cc.border;
      }
      if (title) title.textContent = item.noiDung;
      if (desc) desc.textContent = item.moTa || 'Mô tả chi tiết bài học đang được cập nhật.';

      if (resBox) {
        if (item.infographic) {
          resBox.style.cursor = 'zoom-in';
          resBox.innerHTML = `
            <img src="${K.escapeAttr(item.infographic)}" alt="Infographic ${K.escapeAttr(item.noiDung)}" loading="lazy">
            <span class="kv-info-zoom"><i class="fa-solid fa-magnifying-glass-plus"></i> Phóng to Infographic</span>`;
          resBox.onclick = () => K.openViewer(item.infographic, item.noiDung, 'IMAGE', item.khoaHoc);
        } else {
          resBox.style.cursor = 'default';
          resBox.innerHTML = '<div style="padding:40px;text-align:center;color:var(--mute);font-size:13px;"><i class="fa-regular fa-image" style="font-size:32px;display:block;margin-bottom:8px;opacity:.45;"></i>Chưa có ảnh Infographic cho chủ đề này.</div>';
          resBox.onclick = null;
        }
      }

      if (actBox) {
        const gh = item.github
          ? `<button type="button" class="kv-btn kv-btn--gradient" data-la="gh"><i class="fa-solid fa-graduation-cap"></i><span>Học Online</span></button>`
          : `<button type="button" class="kv-btn kv-btn--soft" disabled><i class="fa-solid fa-graduation-cap"></i><span>Học Online</span></button>`;
        const hdsd = item.hdsd
          ? `<a href="${K.escapeAttr(item.hdsd)}" target="_blank" rel="noopener noreferrer" class="kv-btn kv-btn--outline"><i class="fa-solid fa-book-open"></i><span>Xem HDSD</span><i class="fa-solid fa-arrow-up-right-from-square" style="font-size:10px;opacity:.7;"></i></a>`
          : `<button type="button" class="kv-btn kv-btn--soft" disabled><i class="fa-solid fa-book-open"></i><span>Xem HDSD</span></button>`;
        const yt = item.youtube
          ? `<button type="button" class="kv-btn kv-btn--yt" data-la="yt"><i class="fa-brands fa-youtube"></i><span>Xem Video</span></button>`
          : `<button type="button" class="kv-btn kv-btn--soft" disabled><i class="fa-brands fa-youtube"></i><span>Xem Video</span></button>`;
        actBox.innerHTML = gh + hdsd + yt;
        actBox.querySelector('[data-la="gh"]')?.addEventListener('click', () => {
          K.openViewer(item.github, `E-Learning: ${item.noiDung}`, 'IFRAME', item.khoaHoc);
        });
        actBox.querySelector('[data-la="yt"]')?.addEventListener('click', () => {
          K.openViewer(K.toYoutubeEmbed(item.youtube, true), `Video: ${item.noiDung}`, 'VIDEO', item.khoaHoc);
        });
      }

      if (scrollToLookup) {
        document.getElementById('tra-cuu')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    function wireDropdownSearch(inputId, listId, shouldScroll) {
      const inp = document.getElementById(inputId);
      const dd = document.getElementById(listId);
      if (!inp || !dd) return;

      const render = (val) => {
        const q = K.removeVietnameseTones((val || '').trim());
        const matches = q
          ? lessonsData.filter(l => K.removeVietnameseTones(`${l.noiDung} ${l.moTa} ${l.khoaHoc}`).includes(q))
          : lessonsData.slice(0, 12);

        if (!q && !val) {
          dd.classList.remove('is-open');
          return;
        }
        if (!matches.length) {
          dd.innerHTML = '<div class="kv-dd-empty">Không tìm thấy bài học phù hợp.</div>';
          dd.classList.add('is-open');
          return;
        }
        const slice = matches.slice(0, 20);
        dd.innerHTML = slice.map((item, idx) => `
          <button type="button" class="kv-dd-item" data-sidx="${idx}">
            <div class="kv-dd-item-main">
              <div class="kv-dd-item-title">${K.escapeHtml(item.noiDung)}</div>
              <div class="kv-dd-item-desc">${K.escapeHtml(item.moTa || '')}</div>
            </div>
            <span class="kv-dd-badge">${K.escapeHtml(item.khoaHoc)}</span>
          </button>`).join('');
        dd.classList.add('is-open');
        dd.querySelectorAll('[data-sidx]').forEach(btn => {
          btn.addEventListener('click', () => {
            const chosen = slice[parseInt(btn.dataset.sidx, 10)];
            if (chosen) {
              inp.value = chosen.noiDung;
              const other = document.getElementById(shouldScroll ? 'searchInput' : 'heroIndustrySearch');
              if (other && shouldScroll) other.value = chosen.noiDung;
              dd.classList.remove('is-open');
              selectLesson(chosen, shouldScroll);
            }
          });
        });
      };

      inp.addEventListener('input', (e) => render(e.target.value));
      inp.addEventListener('focus', (e) => { if (e.target.value.trim()) render(e.target.value); });
      document.addEventListener('click', (e) => {
        if (!e.target.closest('#' + inputId) && !e.target.closest('#' + listId)) {
          dd.classList.remove('is-open');
        }
      });
    }

    wireDropdownSearch('searchInput', 'suggestionsList', false);
    wireDropdownSearch('heroIndustrySearch', 'heroIndustrySuggestions', true);

    // All Topics Modal (Industry scoped)
    function openAllTopicsModal() {
      renderModalTopics('');
      K.openModalEl(document.getElementById('allTopicsModal'));
      setTimeout(() => document.getElementById('modalSearchInput')?.focus(), 60);
    }
    function renderModalTopics(q) {
      const box = document.getElementById('modalTopicsList');
      if (!box) return;
      const clean = K.removeVietnameseTones((q || '').trim());
      const items = lessonsData.filter(l => !clean || K.removeVietnameseTones(`${l.noiDung} ${l.moTa} ${l.khoaHoc}`).includes(clean));
      if (!items.length) {
        box.innerHTML = '<div class="kv-dd-empty">Không tìm thấy chủ đề phù hợp.</div>';
        return;
      }
      box.innerHTML = items.map((it, idx) => `
        <button type="button" class="kv-dd-item" data-tidx="${idx}">
          <div class="kv-dd-item-main">
            <div class="kv-dd-item-title">${K.escapeHtml(it.noiDung)}</div>
            <div class="kv-dd-item-desc">${K.escapeHtml(it.moTa || '')}</div>
          </div>
          <span class="kv-dd-badge">${K.escapeHtml(it.khoaHoc)}</span>
        </button>`).join('');
      box.querySelectorAll('[data-tidx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const item = items[parseInt(btn.dataset.tidx, 10)];
          if (item) {
            const si = document.getElementById('searchInput');
            if (si) si.value = item.noiDung;
            selectLesson(item, true);
          }
          K.closeModalEl(document.getElementById('allTopicsModal'));
        });
      });
    }
    document.querySelectorAll('[data-open-topics]').forEach(btn => btn.addEventListener('click', openAllTopicsModal));
    document.getElementById('modalSearchInput')?.addEventListener('input', (e) => renderModalTopics(e.target.value));

    // ---------- 6. Section 05: Core Value Accordion AI Prompts (.kv-vc) ----------
    const vcs = [...document.querySelectorAll('.kv-vc')];
    const openVc = (idx) => {
      vcs.forEach((c, i) => c.classList.toggle('is-open', i === idx));
    };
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

    // ---------- 7. Load & Filter Lessons Data ----------
    function onData(allRows) {
      lessonsData = allRows.filter(item => allowedLower.includes(item.khoaHoc.trim().toLowerCase()));
      const statLess = document.getElementById('heroStatLessons');
      if (statLess) statLess.textContent = `${lessonsData.length}`;

      if (!lessonsData.length) return;

      // Support ?bai= deep link
      const params = new URLSearchParams(window.location.search);
      const qBai = params.get('bai');
      let defaultLesson = null;
      if (qBai) {
        const cleanQ = K.removeVietnameseTones(qBai);
        defaultLesson = lessonsData.find(it => K.removeVietnameseTones(it.noiDung).includes(cleanQ));
      }
      if (!defaultLesson && cfg.defaultLessonQuery) {
        const target = K.removeVietnameseTones(cfg.defaultLessonQuery);
        defaultLesson = lessonsData.find(it => K.removeVietnameseTones(`${it.noiDung} ${it.moTa}`).includes(target));
      }
      if (!defaultLesson) {
        defaultLesson = lessonsData.find(i => !/extra/i.test(i.khoaHoc)) || lessonsData[0];
      }
      selectLesson(defaultLesson, false);
      initExploreVideos();
    }

    K.loadLessons(onData);
  }

  window.KVIndustry = { start };
})();
