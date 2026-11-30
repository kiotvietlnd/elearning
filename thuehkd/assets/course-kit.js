/* ==========================================================================
   KiotViet Course Kit v1.0 (skill course-master)
   - Đọc cấu hình từ window.COURSE (build_lesson.py ghi vào từng bài)
   - Tiến độ lưu localStorage 'kvlesson:<slug>' (nếu bị chặn thì chạy trong bộ nhớ)
   - GIỮ TƯƠNG THÍCH FLEET/AHASLIDES: 5 hàm toàn cục + mã trang intro-*, basic-N, advanced-M
       window.navGoToPage(pageId)
       window.toggleFlashcard3D(sceneEl)
       window.checkQuiz(scope, index, choice)   // choice: boolean
       window.navStepLinear(direction)          // 'next' | 'prev'
       window.getBasicCompletionStats()
     KHÔNG đổi tên, tham số bắt buộc, và không bọc vào closure kín.
   ========================================================================== */
(function () {
  'use strict';
  var C = window.COURSE || { slug: 'bai-hoc', videoId: '', pages: [], quizzes: {}, advTip: '' };
  var KEY = 'kvlesson:' + C.slug;
  var ZOOMS = [70, 80, 90, 100, 120, 150];
  var S = { viewed: {}, checks: {}, quiz: {}, final: {}, adv: false, zoom: 100 };
  var cur = '';

  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) { var o = JSON.parse(raw); for (var k in o) S[k] = o[k]; } } catch (e) {}
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function $(id) { return document.getElementById(id); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pageById(id) { for (var i = 0; i < C.pages.length; i++) if (C.pages[i].id === id) return C.pages[i]; return null; }
  function hasVideo() { return !!(C.videoId && String(C.videoId).trim()); }

  /* ---------- Danh sách điều hướng tuyến tính ---------- */
  function linearList() {
    var out = [];
    C.pages.forEach(function (p) {
      if (p.id === 'intro-video' && !hasVideo()) return;
      if (p.scope === 'advanced' && !S.adv) return;
      out.push(p);
    });
    return out;
  }
  function isDone(p) {
    if (p.scope === 'basic' || p.scope === 'advanced') return !!S.checks[p.id];
    if (p.id === 'final-check') return allFinalChecked();
    return !!S.viewed[p.id];
  }
  function basicPages() { return C.pages.filter(function (p) { return p.scope === 'basic'; }); }
  function allFinalChecked() {
    var n = C.finalCount || 0; if (!n) return false;
    for (var i = 0; i < n; i++) if (!S.final[i]) return false;
    return true;
  }

  /* ---------- Hàm Fleet: thống kê hoàn thành phần cơ bản ---------- */
  window.getBasicCompletionStats = function () {
    var b = basicPages(), done = 0, first = null, firstIdx = -1;
    b.forEach(function (p, i) {
      if (S.checks[p.id]) done++; else if (!first) { first = p; firstIdx = i; }
    });
    var qa = 0, qc = 0;
    for (var k in S.quiz) { qa++; if (S.quiz[k].isCorrect) qc++; }
    return {
      completed: done, total: b.length, allDone: done === b.length,
      firstMissingIndex: firstIdx, firstMissingId: first ? first.id : null, firstMissingTitle: first ? first.title : null,
      quizAnswered: qa, quizCorrect: qc
    };
  };

  /* ---------- Mở/đóng thẻ, đi tới trang ---------- */
  function setOpen(id, open) {
    var el = $(id); if (!el) return;
    el.classList.toggle('open', open);
    var h = el.querySelector('.ck-head'); if (h) h.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  window.navGoToPage = function (pageId) {
    if (pageId === 'intro-video' && !hasVideo()) pageId = 'intro-infographic';
    var p = pageById(pageId);
    if (!p) return;
    if (p.scope === 'advanced' && !S.adv) window.handleAdvancedToggle(true);
    cur = pageId;
    S.viewed[pageId] = true;
    C.pages.forEach(function (x) { setOpen(x.id, x.id === pageId); });
    save();
    refresh();
    var el = $(pageId);
    if (el) { el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }
    closeRail();
  };
  window.navStepLinear = function (direction) {
    var list = linearList();
    var i = -1;
    list.forEach(function (p, k) { if (p.id === cur) i = k; });
    if (i === -1) i = 0;
    if (direction === 'next') {
      if (i >= list.length - 1) { openModal(S.adv ? 'modal-advanced-complete' : 'modal-basic-complete'); return; }
      window.navGoToPage(list[i + 1].id);
    } else if (direction === 'prev') {
      if (i > 0) window.navGoToPage(list[i - 1].id);
    }
  };
  window.toggleFlashcard3D = function (sceneEl) {
    if (!sceneEl) return;
    var el = sceneEl.classList && sceneEl.classList.contains('ck-flip') ? sceneEl : (sceneEl.closest ? sceneEl.closest('.ck-flip') : null) || sceneEl;
    el.classList.toggle('flipped');
  };
  window.checkQuiz = function (scope, index, choice) {
    var id = scope + '-' + index;
    var q = (C.quizzes || {})[id];
    if (!q) return;
    var ok = (choice === q.answer);
    S.quiz[id] = { userChoice: choice, isCorrect: ok };
    save();
    var fb = $('quiz-fb-' + id);
    if (fb) {
      fb.hidden = false;
      fb.className = 'qfb ' + (ok ? 'ok' : 'no');
      fb.innerHTML = '<b>' + (ok ? 'CHÍNH XÁC!' : 'CHƯA CHÍNH XÁC!') + '</b>' + q.why;
    }
    $$('#quiz-' + id + ' .qb button').forEach(function (b) { b.classList.toggle('picked', (b.getAttribute('data-c') === 'true') === choice); });
  };
  window.restartFromBeginning = function () {
    S.viewed = {}; S.checks = {}; S.quiz = {}; S.final = {};
    $$('input[type=checkbox][data-check], input[type=checkbox][data-final]').forEach(function (c) { c.checked = false; });
    $$('.qfb').forEach(function (f) { f.hidden = true; });
    $$('.qb button').forEach(function (b) { b.classList.remove('picked'); });
    closeModal('modal-basic-complete'); closeModal('modal-advanced-complete');
    save();
    window.navGoToPage(hasVideo() ? 'intro-video' : 'intro-infographic');
    window.scrollTo(0, 0);
  };

  /* ---------- Nâng cao ---------- */
  window.handleAdvancedToggle = function (on) {
    S.adv = !!on; save();
    var cb = $('adv-toggle'); if (cb) cb.checked = S.adv;
    var body = $('adv-body'); if (body) body.hidden = !S.adv;
    var lock = $('adv-lock'); if (lock) lock.hidden = S.adv;
    var wrap = $('adv-pages'); if (wrap) wrap.hidden = !S.adv;
    refresh();
  };
  window.toggleAdvChildGroup = function (name) {
    var p = $('adv-list-' + name), i = $('adv-ic-' + name);
    if (!p) return;
    p.hidden = !p.hidden;
    if (i) i.className = 'fa-solid ' + (p.hidden ? 'fa-chevron-down' : 'fa-chevron-up');
  };

  /* ---------- Giao diện ---------- */
  function refresh() {
    var b = basicPages(), done = 0;
    C.pages.forEach(function (p) {
      var d = isDone(p);
      if (p.scope === 'basic' && d) done++;
      var rb = document.querySelector('.rail-b[data-go="' + p.id + '"]');
      if (rb) { rb.classList.toggle('done', d); rb.classList.toggle('cur', p.id === cur); }
      var el = $(p.id);
      if (el) {
        el.classList.toggle('done', d); el.classList.toggle('cur', p.id === cur);
        var st = el.querySelector('.ck-head .st');
        if (st) st.textContent = d ? 'Đã xong' : (S.viewed[p.id] ? 'Đang học' : 'Chưa học');
      }
    });
    var t = $('ck-prog-text'); if (t) t.textContent = done + '/' + b.length;
    var bar = $('ck-prog-bar'); if (bar) bar.style.width = (b.length ? Math.round(done * 100 / b.length) : 0) + '%';
    var bc = $('rail-basic-cnt'); if (bc) bc.textContent = done + '/' + b.length;
    var all = done === b.length;
    var ban = $('ck-complete'); if (ban) ban.hidden = !all;
    var go = $('ck-start'); if (go) {
      var st2 = window.getBasicCompletionStats();
      go.querySelector('span').textContent = done === 0 ? 'Bắt đầu học' : (all ? 'Học lại từ đầu' : 'Học tiếp: ' + st2.firstMissingTitle);
    }
    var nxt = $('ck-nav-next'); if (nxt) nxt.disabled = false;
    var prv = $('ck-nav-prev'); if (prv) { var l = linearList(); prv.disabled = !(l.length && l[0].id !== cur); }
  }
  function openRail() { document.body.classList.add('rail-open'); var bd = $('ck-backdrop'); if (bd) bd.hidden = false; }
  function closeRail() { document.body.classList.remove('rail-open'); var bd = $('ck-backdrop'); if (bd) bd.hidden = true; }
  function openModal(id) { var m = $(id); if (m) m.hidden = false; }
  function closeModal(id) { var m = $(id); if (m) m.hidden = true; }
  window.closeModal = closeModal;
  window.stepZoom = function (d) {
    var i = ZOOMS.indexOf(S.zoom); if (i < 0) i = 3;
    i = Math.max(0, Math.min(ZOOMS.length - 1, i + d));
    S.zoom = ZOOMS[i]; save();
    document.documentElement.style.fontSize = (16 * S.zoom / 100) + 'px';
    var o = $('ck-zoom-out'), n = $('ck-zoom-in'); if (o) o.disabled = i === 0; if (n) n.disabled = i === ZOOMS.length - 1;
  };

  /* ---------- KiCi ---------- */
  var FACES = {
    hello: '<circle cx="25" cy="30" r="3.4" fill="#5BE92A"/><circle cx="39" cy="30" r="3.4" fill="#5BE92A"/><path d="M26 36.5q6 5 12 0" stroke="#5BE92A" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    explain: '<rect x="21.5" y="27.5" width="7" height="5" rx="2.5" fill="#5BE92A"/><rect x="35.5" y="27.5" width="7" height="5" rx="2.5" fill="#5BE92A"/><path d="M27 37.5h10" stroke="#5BE92A" stroke-width="2.4" stroke-linecap="round"/>',
    hint: '<circle cx="25" cy="30" r="3.4" fill="#5BE92A"/><path d="M35.5 30.5h7" stroke="#5BE92A" stroke-width="2.6" stroke-linecap="round"/><path d="M26 36.5q6 4 12 0" stroke="#5BE92A" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    done: '<path d="M21.5 31q3.5-4 7 0M35.5 31q3.5-4 7 0" stroke="#5BE92A" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M25 36q7 7 14 0" stroke="#5BE92A" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
  };
  function kiciSvg(mood) {
    return '<svg viewBox="0 0 64 64" role="img" aria-label="KiCi"><line x1="32" y1="5" x2="32" y2="13" stroke="#166def" stroke-width="2.5" stroke-linecap="round"/><circle cx="32" cy="5" r="3.5" fill="#00B63E"/><rect x="4" y="27" width="6" height="12" rx="3" fill="#166def"/><rect x="54" y="27" width="6" height="12" rx="3" fill="#166def"/><rect x="9" y="13" width="46" height="40" rx="14" fill="#002957"/><rect x="15" y="20" width="34" height="24" rx="9" fill="#0b3875"/>' + (FACES[mood] || FACES.explain) + '<rect x="24" y="53" width="16" height="5" rx="2.5" fill="#166def"/></svg>';
  }
  function mountKici() {
    $$('.kici:not([data-ready])').forEach(function (el) {
      var mood = el.getAttribute('data-mood') || 'explain';
      var named = el.hasAttribute('data-named');
      el.innerHTML = '<div class="kici-ava">' + kiciSvg(mood) + '</div><div class="kici-body">' +
        (named ? '<div class="kici-name">KiCi · Người bạn đồng hành</div>' : '') +
        '<div class="kici-text">' + el.innerHTML + '</div></div>';
      el.setAttribute('data-ready', '1');
    });
    $$('.ck-done .kici-ava').forEach(function (a) { a.innerHTML = kiciSvg('done'); });
  }

  /* ---------- Gắn sự kiện ---------- */
  function wire() {
    document.addEventListener('click', function (e) {
      var t = e.target;
      var go = t.closest && t.closest('[data-go]');
      if (go && !go.classList.contains('ck-head')) { e.preventDefault(); window.navGoToPage(go.getAttribute('data-go')); return; }
      var hd = t.closest && t.closest('.ck-head');
      if (hd) {
        // Accordion: mở một phần thì đóng các phần còn lại; bấm lại phần đang mở thì đóng nó
        var pg = hd.parentNode;
        var open = !pg.classList.contains('open');
        C.pages.forEach(function (x) { setOpen(x.id, open && x.id === pg.id); });
        if (open) {
          cur = pg.id; S.viewed[pg.id] = true; save(); refresh();
          pg.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
        }
        return;
      }
      var shot = t.closest && t.closest('.ck-shot, .ck-info');
      if (shot) { var im = shot.querySelector('img'); if (im) openLightbox(im.getAttribute('src'), im.getAttribute('alt')); return; }
      if (t.closest && t.closest('#ck-lightbox')) { closeModal('ck-lightbox'); return; }
      // Thẻ lật: onclick="toggleFlashcard3D(this)" nằm ngay trên thẻ (để Fleet bám hàm), không xử lý lặp ở đây
    });
    document.addEventListener('change', function (e) {
      var c = e.target;
      if (c.matches && c.matches('input[data-check]')) { S.checks[c.getAttribute('data-check')] = c.checked; save(); refresh(); }
      else if (c.matches && c.matches('input[data-final]')) { S.final[c.getAttribute('data-final')] = c.checked; save(); refresh(); }
      else if (c.id === 'adv-toggle') window.handleAdvancedToggle(c.checked);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeModal('ck-lightbox'); closeRail(); }
      var fl = e.target.closest && e.target.closest('.ck-flip');
      if (fl && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); window.toggleFlashcard3D(fl); }
    });
    var m = $('ck-menu'); if (m) m.addEventListener('click', function () { document.body.classList.contains('rail-open') ? closeRail() : openRail(); });
    var bd = $('ck-backdrop'); if (bd) bd.addEventListener('click', closeRail);
    var tg = $('adv-tg');
    if (tg) {
      tg.addEventListener('mouseenter', function () {
        var tip = $('adv-tip'); if (!tip) return;
        var r = tg.getBoundingClientRect(); tip.style.left = (r.right + 12) + 'px'; tip.style.top = Math.max(50, r.top - 10) + 'px'; tip.hidden = false;
      });
      tg.addEventListener('mouseleave', function () { var tip = $('adv-tip'); if (tip) tip.hidden = true; });
    }
    var st = $('ck-start'); if (st) st.addEventListener('click', function () {
      var s = window.getBasicCompletionStats();
      if (s.allDone) window.restartFromBeginning(); else window.navGoToPage(s.completed === 0 ? (hasVideo() ? 'intro-video' : 'intro-infographic') : s.firstMissingId);
    });
    window.addEventListener('hashchange', applyHash);
  }
  function openLightbox(src, alt) {
    var lb = $('ck-lightbox'); if (!lb) return;
    lb.querySelector('img').src = src; lb.querySelector('img').alt = alt || '';
    lb.querySelector('.cap').textContent = alt || ''; lb.hidden = false;
  }
  function applyHash() {
    var h = (location.hash || '').replace('#', '');
    if (!h) return;
    if (h === 'nc') { window.handleAdvancedToggle(true); return; }
    if (pageById(h)) window.navGoToPage(h);
  }

  function init() {
    load();
    mountKici();
    wire();
    // khôi phục tick đã lưu
    $$('input[data-check]').forEach(function (c) { c.checked = !!S.checks[c.getAttribute('data-check')]; });
    $$('input[data-final]').forEach(function (c) { c.checked = !!S.final[c.getAttribute('data-final')]; });
    for (var qid in S.quiz) {
      var parts = qid.split('-');
      window.checkQuiz(parts[0], parts[1], S.quiz[qid].userChoice);
    }
    window.stepZoom(0);
    window.handleAdvancedToggle(S.adv);
    var first = hasVideo() ? 'intro-video' : 'intro-infographic';
    C.pages.forEach(function (p) { setOpen(p.id, false); });
    cur = '';
    setOpen(first, true);
    refresh();
    if (location.hash) applyHash();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
