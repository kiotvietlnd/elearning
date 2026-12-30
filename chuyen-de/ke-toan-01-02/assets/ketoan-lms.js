/* ==========================================================================
   KiotViet Kế toán 01 & 02 - LMS Lesson Kit v2 (ketoan-lms.js)
   Dùng chung cho các bài Intro & Outro khóa Kế toán 01 & Kế toán 02, đi cùng assets/ketoan-lms.css.
   - Nhân vật KiCi (.kici-box / .kici-lead), chữ chạm xem nghĩa {{Khóa|Hiển thị}} trên toàn trang
   - Thẻ lật 3D, tình huống phân vai / trắc nghiệm (.choice), tiến trình các bước (.tl + .tab-stage)
   - Ảnh giao diện lớp 1 (figure.shot, nút Phóng to riêng) và Gallery Giao diện Ôn tập lớp 2 (tự thu thập từ DOM)
   - Tự kiểm cuối bài (.chk-list), nút nổi ? mở Hướng dẫn học tập
   - Lưu tiến độ cùng khóa localStorage "kv_ke_toan_01_02_v1"
   Bài gọi: KVL.init({ code, checkpoints, sections, onReady }). Có bí danh window.KV = window.KVL.
   ========================================================================== */
(function () {
  'use strict';
  var KVL = window.KVL = {};
  window.KV = KVL;
  var STORE = 'kv_ke_toan_01_02_v1';
  var PREF = 'kv_ke_toan_01_02_prefs';
  var cfg = { code: '', sections: [], checkpoints: {} };
  var state = { done: {} };
  var inited = false;

  /* ---------- Lưu tùy chọn ---------- */
  function getPref(k, d) {
    try { var p = JSON.parse(localStorage.getItem(PREF) || '{}'); return k in p ? p[k] : d; } catch (e) { return d; }
  }

  /* ---------- Âm thanh Web Audio ---------- */
  var actx = null;
  function osc(c, t, wave, f1, f2, dur, vol, start) {
    var o = c.createOscillator(), g = c.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(f1, t + start);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + start + dur);
    g.gain.setValueAtTime(vol, t + start);
    g.gain.exponentialRampToValueAtTime(0.001, t + start + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t + start); o.stop(t + start + dur + 0.02);
  }
  KVL.sound = function (type) {
    if (getPref('sound', true) === false) return;
    try {
      var A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      if (!actx) actx = new A();
      if (actx.state === 'suspended') actx.resume();
      var t = actx.currentTime;
      if (type === 'success') { osc(actx, t, 'triangle', 587.33, 880, 0.2, 0.08, 0); }
      else if (type === 'error') { osc(actx, t, 'sawtooth', 160, 115, 0.18, 0.05, 0); }
      else if (type === 'whoosh') { osc(actx, t, 'sine', 280, 840, 0.18, 0.06, 0); }
      else { osc(actx, t, 'sine', 740, 0, 0.06, 0.05, 0); }
    } catch (e) {}
  };

  /* ---------- KiCi ---------- */
  var FACES = {
    hello: '<circle cx="25" cy="30" r="3.4" fill="#5BE92A"/><circle cx="39" cy="30" r="3.4" fill="#5BE92A"/><path d="M26 36.5q6 5 12 0" stroke="#5BE92A" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    explain: '<rect x="21.5" y="27.5" width="7" height="5" rx="2.5" fill="#5BE92A"/><rect x="35.5" y="27.5" width="7" height="5" rx="2.5" fill="#5BE92A"/><path d="M27 37.5h10" stroke="#5BE92A" stroke-width="2.4" stroke-linecap="round"/>',
    hint: '<circle cx="25" cy="30" r="3.4" fill="#5BE92A"/><path d="M35.5 30.5h7" stroke="#5BE92A" stroke-width="2.6" stroke-linecap="round"/><path d="M26 36.5q6 4 12 0" stroke="#5BE92A" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    think: '<circle cx="25" cy="29" r="3" fill="#5BE92A"/><circle cx="39" cy="29" r="3" fill="#5BE92A"/><path d="M28 37.5q4-2.5 8 0" stroke="#5BE92A" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    done: '<path d="M21.5 31q3.5-4 7 0M35.5 31q3.5-4 7 0" stroke="#5BE92A" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M25 36q7 7 14 0" stroke="#5BE92A" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
  };
  KVL.kiciSvg = function (mood) {
    return '<svg viewBox="0 0 64 64" role="img" aria-label="KiCi">' +
      '<line x1="32" y1="5" x2="32" y2="13" stroke="#166def" stroke-width="2.5" stroke-linecap="round"/>' +
      '<circle cx="32" cy="5" r="3.5" fill="#00B63E"/>' +
      '<rect x="4" y="27" width="6" height="12" rx="3" fill="#166def"/>' +
      '<rect x="54" y="27" width="6" height="12" rx="3" fill="#166def"/>' +
      '<rect x="9" y="13" width="46" height="40" rx="14" fill="#002957"/>' +
      '<rect x="15" y="20" width="34" height="24" rx="9" fill="#0b3875"/>' +
      (FACES[mood] || FACES.explain) +
      '<rect x="24" y="53" width="16" height="5" rx="2.5" fill="#166def"/></svg>';
  };

  KVL.termify = function (html) {
    return String(html || '').replace(/\{\{([^}|]+)(?:\|([^}]+))?\}\}/g, function (_, k, label) {
      return '<button type="button" class="term" data-term="' + k.trim() + '" aria-expanded="false">' + (label || k).trim() + '</button>';
    });
  };

  function mountKici() {
    document.querySelectorAll('.kici-box:not([data-ready]), .kici-lead:not([data-ready])').forEach(function (el) {
      var mood = el.getAttribute('data-mood') || 'explain';
      var title = el.getAttribute('data-title') || 'KiCi · Người bạn đồng hành';
      var isLead = el.classList.contains('kici-lead');
      var txt = KVL.termify(el.innerHTML);
      el.innerHTML =
        '<div class="kici-ava">' + KVL.kiciSvg(mood) + '</div>' +
        '<div class="kici-body">' +
          (isLead ? '' : '<div class="kici-name"><i class="fa-solid fa-wand-magic-sparkles"></i> ' + title + '</div>') +
          '<div class="kici-text">' + (isLead ? '<b>KiCi:</b> ' : '') + txt + '</div>' +
        '</div>';
      el.setAttribute('data-ready', '1');
    });
  }

  /* ---------- Chữ chạm xem nghĩa trên toàn trang (kể cả trong danh sách, thẻ, mô phỏng) ---------- */
  function termifyWalk(root) {
    if (!root || !document.createTreeWalker) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || node.nodeValue.indexOf('{{') === -1) return NodeFilter.FILTER_REJECT;
        var p = node.parentNode;
        if (!p || (p.closest && p.closest('script, style, code, pre, textarea, input, button, svg'))) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], cur;
    while ((cur = walker.nextNode())) nodes.push(cur);
    nodes.forEach(function (tn) {
      var text = tn.nodeValue;
      var re = /\{\{([^}|]+)(?:\|([^}]+))?\}\}/g;
      var m, last = 0;
      var frag = document.createDocumentFragment();
      while ((m = re.exec(text)) !== null) {
        if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'term';
        btn.setAttribute('data-term', m[1].trim());
        btn.setAttribute('aria-expanded', 'false');
        btn.textContent = (m[2] || m[1]).trim();
        frag.appendChild(btn);
        last = re.lastIndex;
      }
      if (last === 0) return;
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      tn.parentNode.replaceChild(frag, tn);
    });
  }

  function wireTerms() {
    termifyWalk(document.querySelector('.lms-wrap') || document.body);
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.term');
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      var key = b.getAttribute('data-term');
      var def = (window.KV_TERMS || {})[key];
      if (!def) return;
      var host = b.closest('p, li, td, .kici-text, .tl-panel, .cmp-card, .val-item, .callout, .fb, .ib') || b.parentElement;
      var inside = /^(TD|LI)$/.test(host.tagName);
      var ex = inside ? host.querySelector(':scope > .term-def')
        : (host.nextElementSibling && host.nextElementSibling.classList.contains('term-def') ? host.nextElementSibling : null);
      if (ex) {
        var same = ex.getAttribute('data-term') === key;
        ex.remove();
        if (same) { b.setAttribute('aria-expanded', 'false'); return; }
      }
      var box = document.createElement('div');
      box.className = 'term-def';
      box.setAttribute('data-term', key);
      box.innerHTML = '<b>' + key + ':</b> ' + def;
      if (inside) host.appendChild(box);
      else host.insertAdjacentElement('afterend', box);
      b.setAttribute('aria-expanded', 'true');
      KVL.sound('click');
    });
  }

  /* ---------- Tiến độ theo điểm mốc (cùng khóa lưu với bản cũ) ---------- */
  function load() {
    try {
      var all = JSON.parse(localStorage.getItem(STORE) || '{}');
      var s = all[cfg.code];
      if (s && s.done) state.done = s.done;
    } catch (e) {}
  }
  function secDone(i) {
    var s = (cfg.sections || [])[i];
    return !!(s && s.cp && [].concat(s.cp).every(function (c) { return state.done[c]; }));
  }
  function save(pct) {
    try {
      var all = JSON.parse(localStorage.getItem(STORE) || '{}');
      all[cfg.code] = {
        lessonCode: cfg.code, version: 'cm-lms-v2', pct: pct,
        sec1: secDone(1), sec2: secDone(2), sec3: secDone(3), sec4: secDone(4), sec5: secDone(5),
        done: state.done, updatedAt: new Date().toISOString()
      };
      localStorage.setItem(STORE, JSON.stringify(all));
    } catch (e) {}
  }
  function render() {
    var w = cfg.checkpoints || {}, tot = 0, got = 0;
    Object.keys(w).forEach(function (k) { tot += w[k]; if (state.done[k]) got += w[k]; });
    var pct = tot ? Math.round(got / tot * 100) : 0;
    document.querySelectorAll('.road-stop[data-sec]').forEach(function (el) {
      el.classList.toggle('done', secDone(+el.getAttribute('data-sec')));
    });
    KVL.progress = pct;
    save(pct);
    if (typeof window.kvUpdateTaskBar === 'function') {
      try { window.kvUpdateTaskBar(); } catch (e) {}
    }
  }
  KVL.done = function (id) { if (!id || state.done[id]) return; state.done[id] = true; render(); };
  KVL.isDone = function (id) { return !!state.done[id]; };
  KVL.reset = function () { state.done = {}; render(); };

  /* Đánh dấu "đã xem" khi học viên cuộn tới cuối khung: <section data-cp-view="s1"> */
  function wireViewed() {
    document.querySelectorAll('[data-cp-view]').forEach(function (sec) {
      var ids = sec.getAttribute('data-cp-view').split(',');
      function doneAll() { ids.forEach(function (x) { KVL.done(x.trim()); }); }
      if (ids.every(function (x) { return KVL.isDone(x.trim()); })) return;
      if (!('IntersectionObserver' in window)) { doneAll(); return; }
      var s = document.createElement('span');
      s.className = 'cp-sentinel';
      s.setAttribute('aria-hidden', 'true');
      s.style.cssText = 'display:block;height:1px;margin-top:-1px;';
      sec.appendChild(s);
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { doneAll(); io.disconnect(); } });
      }, { threshold: 0 });
      io.observe(s);
    });
  }

  /* ---------- Lộ trình: bấm chặng để cuộn tới ---------- */
  function wireRoad() {
    var smooth = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    document.querySelectorAll('.road-stop[data-go]').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = document.getElementById(b.getAttribute('data-go'));
        if (t) t.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
        KVL.sound('click');
      });
    });
  }

  /* ---------- Thẻ lật 3D ---------- */
  function wireFlips() {
    document.querySelectorAll('.flip-grid').forEach(function (grid) {
      var box = grid.closest('.flip-wrap') || grid.parentElement;
      var cp = box.getAttribute('data-cp');
      var cards = grid.querySelectorAll('.flip');
      var counter = box.querySelector('.flip-count span');
      var seen = {};
      function update() {
        var n = Object.keys(seen).length;
        if (counter) counter.textContent = n + ' / ' + cards.length + ' thẻ đã lật';
        if (n === cards.length && cp) KVL.done(cp);
      }
      cards.forEach(function (c, i) {
        c.setAttribute('tabindex', '0');
        c.setAttribute('role', 'button');
        var back = c.querySelector('.back');
        if (back && !back.querySelector('.kw')) {
          var en = c.querySelector('.front .en'), vi = c.querySelector('.front .vi');
          back.insertAdjacentHTML('afterbegin', '<div class="kw"><small>Từ khóa</small><b>' + (en ? en.innerHTML : '') + '</b>' + (vi ? '<span>' + vi.innerHTML + '</span>' : '') + '</div>');
        }
        if (back && !back.querySelector('.badge')) back.insertAdjacentHTML('beforeend', '<span class="badge"><i class="fa-solid fa-circle-check"></i> Đã khám phá</span>');
        if (cp && KVL.isDone(cp)) { seen[i] = 1; c.classList.add('seen'); }
        function flip(e) {
          if (e && e.target.closest && e.target.closest('.term')) return;
          c.classList.toggle('flipped');
          KVL.sound('whoosh');
          if (c.classList.contains('flipped')) { seen[i] = 1; c.classList.add('seen'); update(); }
        }
        c.addEventListener('click', flip);
        c.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
        });
      });
      update();
    });
  }

  /* ---------- Tình huống phân vai / bài tính: .choice ---------- */
  function wireChoices() {
    document.querySelectorAll('.choice').forEach(function (ch) {
      var ans = ch.getAttribute('data-answer'), id = ch.getAttribute('data-id');
      var fb = ch.querySelector('.fb-out'), store = ch.querySelector('.fb-store');
      var holder = ch.closest('.card, .quiz-item') || ch.parentElement;
      var status = ch.querySelector('.status') || (holder && holder.querySelector('.status'));
      function mark() { if (status) { status.textContent = 'Đã trả lời đúng'; status.classList.add('ok'); } }
      if (id && KVL.isDone(id)) mark();
      ch.querySelectorAll('.opt').forEach(function (o) {
        o.addEventListener('click', function () {
          var k = o.getAttribute('data-k'), ok = k === ans;
          ch.querySelectorAll('.opt').forEach(function (x) { x.classList.remove('sel'); x.setAttribute('aria-pressed', 'false'); });
          o.classList.add('sel');
          o.setAttribute('aria-pressed', 'true');
          var msg = store && store.querySelector('[data-k="' + k + '"]');
          fb.className = 'fb fb-out ' + (ok ? 'ok' : 'no');
          fb.hidden = false;
          fb.innerHTML = '<div class="kici-ava">' + KVL.kiciSvg(ok ? 'done' : 'hint') + '</div><div>' +
            '<b>' + (ok ? 'Chính xác!' : 'Chưa đúng, thử lại nhé.') + '</b>' + KVL.termify(msg ? msg.innerHTML : '') + '</div>';
          KVL.sound(ok ? 'success' : 'error');
          if (ok) { mark(); KVL.done(id); }
        });
      });
    });
  }

  /* ---------- Tiến trình các bước: .tl + .tab-stage (khóa chiều cao theo bước dài nhất) ---------- */
  function wireTimelines() {
    document.querySelectorAll('.tl').forEach(function (tl) {
      var stage = tl.nextElementSibling;
      if (!(stage && stage.classList.contains('tab-stage'))) stage = tl.parentElement.querySelector(':scope > .tab-stage');
      if (!stage) return;
      var steps = [].slice.call(tl.querySelectorAll('.tl-step'));
      var panes = [].slice.call(stage.querySelectorAll(':scope > .tab-pane'));
      var seen = {}, cp = tl.getAttribute('data-cp');
      function select(i, sound) {
        steps.forEach(function (b, k) { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
        steps[i].classList.add('seen');
        panes.forEach(function (p, k) { p.classList.toggle('active', k === i); p.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
        seen[i] = true;
        if (sound) KVL.sound('click');
        if (cp && Object.keys(seen).length === steps.length) KVL.done(cp);
      }
      steps.forEach(function (b, i) { b.type = 'button'; b.addEventListener('click', function () { select(i, true); }); });
      if (steps.length && panes.length) select(0, false);
    });
  }
  KVL.tabs = function (hostId, panesHtml, initialIdx) {
    var host = typeof hostId === 'string' ? document.getElementById(hostId) : hostId;
    if (!host || !panesHtml || !panesHtml.length) return null;
    var activeIdx = Math.max(0, Math.min(panesHtml.length - 1, initialIdx || 0));
    host.innerHTML = '<div class="tab-stage">' + panesHtml.map(function (html, i) {
      return '<div class="tab-pane' + (i === activeIdx ? ' active' : '') + '" data-tidx="' + i + '">' + KVL.termify(html) + '</div>';
    }).join('') + '</div>';
    var panes = [].slice.call(host.querySelectorAll(':scope > .tab-stage > .tab-pane'));
    return {
      select: function (idx, snd) {
        if (idx < 0 || idx >= panes.length) return;
        activeIdx = idx;
        panes.forEach(function (p, i) { p.classList.toggle('active', i === idx); });
        if (snd) KVL.sound('click');
      },
      getIndex: function () { return activeIdx; }
    };
  };

  /* ---------- Phóng to toàn màn hình (dùng cho nút Phóng to của ảnh lớp 1 và Gallery) ---------- */
  KVL.zoom = function (list, startIdx, onChange) {
    if (document.querySelector('.g-full') || !list || !list.length) return;
    var idx = Math.max(0, Math.min(list.length - 1, startIdx || 0));
    var multi = list.length > 1;
    var opener = document.activeElement;
    var dlg = document.createElement('div');
    dlg.className = 'g-full';
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');
    dlg.setAttribute('aria-label', 'Ảnh phóng to');
    function paint() {
      var cur = list[idx];
      dlg.innerHTML =
        '<button type="button" class="g-full-x" aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>' +
        '<div class="g-stage"><div class="g-imgbox"><img src="' + cur.src + '" alt="' + (cur.alt || '').replace(/"/g, '&quot;') + '"></div></div>' +
        '<div class="g-full-bar">' +
          '<div class="g-full-cap"><b>Ảnh ' + (idx + 1) + ' / ' + list.length + (cur.label ? ' · ' + cur.label : '') + '</b>' +
            (cur.cap ? '<br>' + cur.cap : '') + '<small>' + (multi ? 'Dùng phím ← / → để chuyển ảnh · ' : '') + 'Esc để đóng</small></div>' +
          (multi
            ? '<div class="btn-row">' +
                '<button type="button" class="btn" data-fnav="-1"' + (idx === 0 ? ' disabled' : '') + '><i class="fa-solid fa-arrow-left"></i> Trước</button>' +
                '<button type="button" class="btn btn-primary" data-fnav="1"' + (idx === list.length - 1 ? ' disabled' : '') + '>Tiếp <i class="fa-solid fa-arrow-right"></i></button>' +
              '</div>'
            : '') +
        '</div>';
      var x = dlg.querySelector('.g-full-x');
      if (x) x.focus();
    }
    function go(n) {
      if (n < 0 || n >= list.length || n === idx) return;
      idx = n;
      paint();
      KVL.sound('click');
      if (onChange) onChange(idx);
    }
    function close() {
      dlg.remove();
      document.removeEventListener('keydown', onKey, true);
      if (opener && opener.focus) { try { opener.focus(); } catch (e) {} }
    }
    function onKey(ev) {
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); }
      else if (ev.key === 'ArrowLeft') { ev.preventDefault(); ev.stopPropagation(); go(idx - 1); }
      else if (ev.key === 'ArrowRight') { ev.preventDefault(); ev.stopPropagation(); go(idx + 1); }
    }
    dlg.addEventListener('click', function (ev) {
      var n = ev.target.closest('[data-fnav]');
      if (n && !n.disabled) { go(idx + (+n.getAttribute('data-fnav'))); return; }
      if (ev.target === dlg || ev.target.closest('.g-full-x')) close();
    });
    paint();
    document.body.appendChild(dlg);
    document.addEventListener('keydown', onKey, true);
    KVL.sound('click');
  };

  /* ---------- Ảnh giao diện lớp 1: figure.shot (không phóng to khi bấm vào ảnh, có nút Phóng to riêng) ---------- */
  var SYS = { kv: 'KiotViet', hl: 'Hotel Link', leader: 'Việc của Leader', info: 'Minh họa' };
  function sysLabel(f) {
    var s = f.getAttribute('data-sys') || 'kv';
    if (s === 'ota') return 'Extranet ' + (f.getAttribute('data-ota') || 'OTA');
    return SYS[s] || '';
  }
  function shotItem(f) {
    var img = f.querySelector('img'), cap = f.querySelector('figcaption');
    return {
      src: img ? (img.currentSrc || img.src) : '',
      alt: img ? img.alt : '',
      cap: cap ? cap.textContent.replace(/\s+/g, ' ').trim() : '',
      sys: f.getAttribute('data-sys') || 'kv',
      label: sysLabel(f),
      id: f.getAttribute('data-id') || ''
    };
  }
  function wireShots() {
    document.querySelectorAll('figure.shot:not([data-ready])').forEach(function (f) {
      var img = f.querySelector('img');
      if (!img) return;
      var sys = f.getAttribute('data-sys') || 'kv', label = sysLabel(f);
      var frame = document.createElement('div');
      frame.className = 'shot-frame';
      img.parentNode.insertBefore(frame, img);
      frame.appendChild(img);
      frame.insertAdjacentHTML('beforeend',
        (label ? '<span class="sys">' + label + '</span>' : '') +
        '<button type="button" class="shot-zoom" aria-label="Phóng to ảnh: ' + (img.alt || '').replace(/"/g, '&quot;') + '"><i class="fa-solid fa-expand"></i> Phóng to</button>');
      var cap = f.querySelector('figcaption');
      if (cap && !cap.querySelector('i')) cap.insertAdjacentHTML('afterbegin', '<i class="fa-solid ' + (sys === 'leader' ? 'fa-user-shield' : sys === 'info' ? 'fa-image' : 'fa-display') + '"></i>');
      f.setAttribute('data-ready', '1');
    });
    document.querySelectorAll('.shots:not([data-ready])').forEach(function (set) {
      var figs = [].slice.call(set.querySelectorAll('figure.shot'));
      var cur = 0;
      figs.forEach(function (f, k) {
        var z = f.querySelector('.shot-zoom');
        if (z) z.addEventListener('click', function () { KVL.zoom(figs.map(shotItem), k); });
      });
      set.setAttribute('data-ready', '1');
      if (figs.length < 2) { if (figs[0]) figs[0].classList.add('cur'); return; }
      set.classList.add('multi');
      var nav = document.createElement('div');
      nav.className = 'shot-nav';
      nav.innerHTML = '<span class="lbl"></span><span class="ctl"><button type="button" data-d="-1" aria-label="Màn hình trước"><i class="fa-solid fa-chevron-left"></i></button>' +
        '<span class="dt">' + figs.map(function () { return '<i></i>'; }).join('') + '</span>' +
        '<button type="button" data-d="1" aria-label="Màn hình sau"><i class="fa-solid fa-chevron-right"></i></button></span>';
      set.insertBefore(nav, set.firstChild);
      var dots = nav.querySelectorAll('.dt i'), prev = nav.querySelector('[data-d="-1"]'), next = nav.querySelector('[data-d="1"]');
      function show(k) {
        cur = k;
        figs.forEach(function (f, j) { f.classList.toggle('cur', j === cur); });
        dots.forEach(function (d, j) { d.classList.toggle('on', j === cur); });
        nav.querySelector('.lbl').textContent = 'Màn hình ' + (cur + 1) + ' / ' + figs.length;
        prev.disabled = cur === 0;
        next.disabled = cur === figs.length - 1;
      }
      nav.addEventListener('click', function (e) {
        var b = e.target.closest('[data-d]');
        if (!b || b.disabled) return;
        show(cur + (+b.getAttribute('data-d')));
        KVL.sound('click');
      });
      show(0);
    });
    /* Ảnh đứng riêng (không nằm trong .shots): nút Phóng to xem đúng ảnh đó */
    document.querySelectorAll('figure.shot').forEach(function (f) {
      if (f.closest('.shots') || f.hasAttribute('data-solo')) return;
      f.setAttribute('data-solo', '1');
      var z = f.querySelector('.shot-zoom');
      if (z) z.addEventListener('click', function () { KVL.zoom([shotItem(f)], 0); });
    });
  }

  /* ---------- Gallery Giao diện Ôn tập lớp 2: tự thu thập ảnh từ các figure.shot trong DOM ---------- */
  function buildGallery() {
    var figs = [].slice.call(document.querySelectorAll('.lms-wrap figure.shot'));
    var seenKey = {}, list = [];
    figs.forEach(function (f) {
      var it = shotItem(f);
      var key = it.id || it.src;
      if (!it.src || seenKey[key]) return;
      seenKey[key] = true;
      list.push(it);
    });
    if (!list.length) return;
    var wrap = document.querySelector('.lms-wrap');
    var self = wrap.querySelector('.lms-card[data-role="selfcheck"]') || null;
    var sec = document.createElement('section');
    sec.className = 'lms-card';
    sec.id = 'gallery-card';
    sec.innerHTML =
      '<div class="kici-lead" data-mood="done">Để ôn lại sau phần luyện tập và tra cứu, mình gom ' + list.length + ' ảnh giao diện đã xuất hiện trong bài. Bạn bấm mũi tên hai bên hoặc phím ← → để xem lại từng màn hình nhé.</div>' +
      '<div class="sec-head"><span class="sec-tag"><i class="fa-regular fa-images"></i> Gallery Giao diện</span><h2>Ảnh giao diện ôn tập của bài</h2></div>' +
      '<div id="gallery-host"></div>';
    if (self) wrap.insertBefore(sec, self); else wrap.appendChild(sec);

    var host = sec.querySelector('#gallery-host');
    var idx = 0, multi = list.length > 1, touchX = 0;
    host.innerHTML =
      '<div class="gallery-box">' +
        '<div class="gallery-top">' +
          '<span class="gallery-count"><i class="fa-regular fa-images"></i> Ảnh 1 / ' + list.length + '</span>' +
          '<button type="button" class="gallery-zoom-btn" data-gzoom="1"><i class="fa-solid fa-expand"></i> Phóng to</button>' +
        '</div>' +
        '<div class="gallery-frame' + (multi ? '' : ' single') + '">' +
          '<button type="button" class="gallery-arrow prev" data-gnav="-1" aria-label="Ảnh trước" disabled' + (multi ? '' : ' hidden') + '><i class="fa-solid fa-chevron-left"></i></button>' +
          '<div class="gallery-stage"><img src="" alt=""></div>' +
          '<button type="button" class="gallery-arrow next" data-gnav="1" aria-label="Ảnh tiếp theo"' + (multi ? '' : ' hidden') + '><i class="fa-solid fa-chevron-right"></i></button>' +
        '</div>' +
        '<div class="gallery-cap"></div>' +
        (multi
          ? '<div class="gallery-nav"><div class="gallery-dots">' +
              list.map(function (_, i) { return '<button type="button" class="gallery-dot' + (i === 0 ? ' on' : '') + '" data-gidx="' + i + '" aria-label="Xem ảnh ' + (i + 1) + '"></button>'; }).join('') +
            '</div><p class="gallery-hint"><i class="fa-regular fa-keyboard"></i> Bấm mũi tên hai bên hoặc phím ← / → để chuyển ảnh</p></div>'
          : '') +
      '</div>';
    var countEl = host.querySelector('.gallery-count'), imgEl = host.querySelector('.gallery-stage img'), capEl = host.querySelector('.gallery-cap');
    var prevBtn = host.querySelector('.gallery-arrow.prev'), nextBtn = host.querySelector('.gallery-arrow.next');
    var dots = [].slice.call(host.querySelectorAll('.gallery-dot'));
    function sync(n, snd) {
      idx = Math.max(0, Math.min(list.length - 1, n));
      var cur = list[idx];
      imgEl.src = cur.src;
      imgEl.alt = cur.alt;
      capEl.innerHTML = (cur.label ? '<span class="gallery-sys" data-sys="' + cur.sys + '">' + cur.label + '</span>' : '') + '<span></span>';
      capEl.lastChild.textContent = cur.cap;
      countEl.innerHTML = '<i class="fa-regular fa-images"></i> Ảnh ' + (idx + 1) + ' / ' + list.length;
      if (prevBtn) prevBtn.disabled = idx === 0;
      if (nextBtn) nextBtn.disabled = idx === list.length - 1;
      dots.forEach(function (d, i) { d.classList.toggle('on', i === idx); });
      if (list[idx + 1]) { var pre = new Image(); pre.src = list[idx + 1].src; }
      if (snd) KVL.sound('click');
    }
    sync(0, false);
    host.addEventListener('click', function (e) {
      var nb = e.target.closest('[data-gnav]');
      if (nb && !nb.disabled) { sync(idx + (+nb.getAttribute('data-gnav')), true); return; }
      var db = e.target.closest('[data-gidx]');
      if (db) { sync(+db.getAttribute('data-gidx'), true); return; }
      if (e.target.closest('[data-gzoom]')) KVL.zoom(list, idx, function (n) { sync(n, false); });
    });
    host.addEventListener('touchstart', function (e) { if (e.touches && e.touches[0]) touchX = e.touches[0].clientX; }, { passive: true });
    host.addEventListener('touchend', function (e) {
      if (!e.changedTouches || !e.changedTouches[0]) return;
      var dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 42) { var nx = dx < 0 ? Math.min(list.length - 1, idx + 1) : Math.max(0, idx - 1); if (nx !== idx) sync(nx, true); }
    }, { passive: true });
    if (multi) {
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        if (document.querySelector('.g-full') || document.querySelector('.tour-pop:not([hidden])')) return;
        var ae = document.activeElement;
        if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return;
        var r = sec.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return; /* chỉ chuyển ảnh khi khung Gallery đang hiện trên màn hình */
        var nx = e.key === 'ArrowRight' ? idx + 1 : idx - 1;
        if (nx >= 0 && nx < list.length) { e.preventDefault(); sync(nx, true); }
      });
    }
  }

  /* ---------- Tự kiểm cuối bài ---------- */
  function wireChecklist(host) {
    if (!host || host.getAttribute('data-ready')) return;
    host.setAttribute('data-ready', '1');
    var cp = host.getAttribute('data-cp');
    host.addEventListener('change', function (e) {
      var cb = e.target;
      if (!(cb && cb.type === 'checkbox')) return;
      cb.closest('.chk-row').classList.toggle('checked', cb.checked);
      KVL.sound(cb.checked ? 'success' : 'click');
      var all = host.querySelectorAll('input[type="checkbox"]');
      var n = host.querySelectorAll('input[type="checkbox"]:checked').length;
      if (cp && n === all.length) KVL.done(cp);
    });
  }
  KVL.checklist = function (hostId, items) {
    var host = typeof hostId === 'string' ? document.getElementById(hostId) : hostId;
    if (!host || !items || !items.length) return;
    host.className = 'chk-list';
    host.innerHTML = items.map(function (txt, i) {
      return '<label class="chk-row"><input type="checkbox" data-ci="' + i + '"><span>' + KVL.termify(txt) + '</span></label>';
    }).join('');
    wireChecklist(host);
  };
  function wireChecklists() {
    document.querySelectorAll('.chk-list').forEach(wireChecklist);
  }

  /* ---------- Nút nổi ? -> Hướng dẫn học tập từ đầu đến cuối (không tự chạy khi mở trang) ---------- */
  function buildHelpGuide() {
    var fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'help-fab';
    fab.className = 'help-fab';
    fab.innerHTML = '<span class="q"><i class="fa-solid fa-question"></i></span><span class="txt">Hướng dẫn học</span>';
    fab.title = 'Mở hướng dẫn học tập từng phần cùng KiCi';
    fab.setAttribute('aria-label', 'Mở hướng dẫn học tập');
    document.body.appendChild(fab);

    var backdrop = null, spot = null, pop = null, steps = [], curIdx = 0, rafId = 0;

    function roadmapHtml() {
      var arr = [];
      document.querySelectorAll('.lms-wrap > .lms-card').forEach(function (sec, i) {
        var tagEl = sec.querySelector('.sec-tag, .lesson-eyebrow');
        var tag = tagEl ? tagEl.textContent.replace(/\s+/g, ' ').trim() : ('Mục ' + (i + 1));
        if (i === 0) tag = 'Mở bài và mục tiêu';
        arr.push('<li><b>' + (i + 1) + '.</b> ' + tag + '</li>');
      });
      return '<ol class="tour-roadmap">' + arr.join('') + '</ol>';
    }

    function collectTourSteps() {
      var defs = [
        { sel: '.lms-wrap > .lms-card:first-of-type .kici-box', mood: 'hello', title: 'KiCi là ai? Người bạn đồng hành của bạn',
          body: function () { return '<p>KiCi đứng ở đầu bài và đầu mỗi khung để chào bạn, nói vì sao học phần đó và nhắc điều cần nhớ trước khi bạn đọc chi tiết.</p>' + (document.querySelector('.term') ? '<p><b>Chỗ cần bấm:</b> chữ gạch chân nét đứt màu xanh là thuật ngữ, chạm vào để xem nghĩa ngay tại chỗ.</p>' : '') + '<p>Bấm <b>Tiếp</b> hoặc phím <b>Enter</b>, <b>← →</b> để chuyển bước, <b>Esc</b> để đóng.</p>'; } },
        { sel: '.road-box', mood: 'hint', title: 'Lộ trình các chặng của bài',
          body: function () { return '<p>Bài chia thành các khung xếp từ trên xuống. <b>Chỗ cần bấm:</b> bấm vào một chặng ở đây để cuộn thẳng tới phần đó.</p>' + roadmapHtml(); } },
        { sel: '.cmp-grid-2', mood: 'explain', title: 'Khung so sánh hai cột',
          body: function () { return '<p>Hai hộp đặt cạnh nhau để bạn đối chiếu ngay, không phải bấm chuyển qua lại. Trên điện thoại hai hộp xếp dọc.</p>'; } },
        { sel: '.flow', mood: 'hint', title: 'Sơ đồ luồng Đẩy và Kéo',
          body: function () { return '<p><b>Chỗ cần bấm:</b> bấm các nút bên dưới sơ đồ, nhìn hạt chạy và các con số thay đổi để thấy thông tin đi theo hướng nào.</p>'; } },
        { sel: '.tl', mood: 'explain', title: 'Các bước thao tác',
          body: function () { return '<p><b>Chỗ cần bấm:</b> bấm từng nút bước để xem việc cần làm và màn hình thật. Bước đã xem đổi viền xanh lá. Khung nội dung giữ nguyên chiều cao.</p>'; } },
        { sel: '.sym-list', mood: 'hint', title: 'Cây chẩn đoán',
          body: function () { return '<p><b>Chỗ cần bấm:</b> bấm từng dấu hiệu ở cột trái để xem nguyên nhân và cách xử lý tương ứng.</p>'; } },
        { sel: '.log', mood: 'explain', title: 'Nhật ký thời gian',
          body: function () { return '<p>Đọc từ trên xuống để thấy từng mốc giờ. Các dòng viền vàng là mốc quan trọng.</p>'; } },
        { sel: '.flip-grid', mood: 'explain', title: 'Thẻ lật 3D',
          body: function () { return '<p><b>Chỗ cần bấm:</b> chạm vào từng thẻ xanh đậm để lật. Mặt sau có <b>Ý nghĩa</b> và <b>Ví dụ</b> thực tế.</p>'; } },
        { sel: '.calc .choice', mood: 'hint', title: 'Bài tính nhanh',
          body: function () { return '<p><b>Chỗ cần bấm:</b> chọn một phương án. Hệ thống báo đúng hay sai và giải thích từng đáp án. Chọn chưa đúng thì được chọn lại.</p>'; } },
        { sel: '.choice:not(.calc *)', mood: 'hint', title: 'Tình huống phân vai',
          body: function () { return '<p><b>Chỗ cần bấm:</b> đọc lời khách rồi chọn câu bạn sẽ nói (A, B hoặc C). Lời giải thích hiện ngay sau khi chọn.</p>'; } },
        { sel: '.faq-grid', mood: 'explain', title: 'Thẻ hỏi đáp tra cứu',
          body: function () { return '<p>Mỗi thẻ có câu khách hay hỏi, lý do và các bước hướng dẫn. Bạn không cần học thuộc, chỉ cần biết mở lại khi đang làm việc.</p>'; } },
        { sel: '.shots, figure.shot', mood: 'explain', title: 'Ảnh giao diện thật',
          body: function () { return '<p><b>Chỗ cần bấm:</b> nút <b>Phóng to</b> ở góc ảnh để xem rõ. Có nhiều màn hình thì dùng mũi tên ‹ › phía trên ảnh để chuyển.</p>'; } },
        { sel: '.gallery-box', mood: 'done', title: 'Gallery Giao diện ôn tập',
          body: function () { return '<p><b>Chỗ cần bấm:</b> mũi tên <b>‹ ›</b> hai bên ảnh hoặc phím <b>← →</b> để lướt xem lại, nút <b>Phóng to</b> ở góc trên phải để xem lớn.</p>'; } },
        { sel: '.chk-list', mood: 'done', title: 'Tự kiểm cuối bài',
          body: function () { return '<p><b>Chỗ cần bấm:</b> tích vào từng ô khi bạn chắc chắn đã nắm ý đó, trước khi sang bài tiếp theo.</p>'; } }
      ];
      var out = [];
      defs.forEach(function (d) {
        var el = null;
        try { el = document.querySelector(d.sel); } catch (e) { el = null; }
        if (el) out.push({ el: el, mood: d.mood, title: d.title, body: d.body() });
      });
      /* Khối riêng của từng bài: data-tour="Tiêu đề|Nội dung" */
      document.querySelectorAll('[data-tour]').forEach(function (el) {
        var parts = (el.getAttribute('data-tour') || '').split('|');
        if (parts.length >= 2) out.push({ el: el, mood: 'explain', title: parts[0], body: '<p>' + parts.slice(1).join('|') + '</p>' });
      });
      out.sort(function (a, b) { return (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1; });
      return out.filter(function (s) {
        if (s.el.closest('.tab-pane:not(.active)')) return false;
        var r = s.el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
    }

    function ensureOverlay() {
      if (backdrop) return;
      backdrop = document.createElement('div'); backdrop.className = 'tour-backdrop'; backdrop.hidden = true;
      spot = document.createElement('div'); spot.className = 'tour-spot'; spot.hidden = true;
      pop = document.createElement('div'); pop.className = 'tour-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-modal', 'true'); pop.hidden = true;
      document.body.appendChild(backdrop); document.body.appendChild(spot); document.body.appendChild(pop);
      backdrop.addEventListener('click', closeTour);
      pop.addEventListener('click', function (e) {
        if (e.target.closest('.tour-x')) { closeTour(); return; }
        var nb = e.target.closest('[data-tnav]');
        if (nb && !nb.disabled) {
          var next = curIdx + (+nb.getAttribute('data-tnav'));
          if (next >= steps.length) closeTour(); else showStep(next, true);
        }
      });
      document.addEventListener('keydown', function (e) {
        if (!pop || pop.hidden) return;
        if (e.key === 'Escape') { e.preventDefault(); closeTour(); }
        else if (e.key === 'Enter' || e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault(); e.stopPropagation();
          if (curIdx + 1 < steps.length) showStep(curIdx + 1, true); else closeTour();
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault(); e.stopPropagation();
          if (curIdx > 0) showStep(curIdx - 1, true);
        }
      }, true);
      function reposition() {
        if (!pop || pop.hidden) return;
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(positionCurrent);
      }
      window.addEventListener('resize', reposition, { passive: true });
      window.addEventListener('scroll', reposition, { passive: true });
    }

    function positionCurrent() {
      if (!pop || pop.hidden || !steps[curIdx]) return;
      var raw = steps[curIdx].el.getBoundingClientRect();
      var vw = window.innerWidth, vh = window.innerHeight, pad = 6;
      var sLeft = Math.max(8, raw.left - pad);
      var sRight = Math.min(vw - 8, raw.right + pad);
      var sWidth = Math.max(80, sRight - sLeft);
      var sTop = Math.max(8, raw.top - pad);
      var maxSpotH = Math.max(110, vh - 230);
      var sHeight = Math.min(Math.max(44, raw.height + pad * 2), maxSpotH);
      if (sTop + sHeight > vh - 12) sTop = Math.max(8, vh - 12 - sHeight);
      spot.style.left = sLeft + 'px'; spot.style.top = sTop + 'px';
      spot.style.width = sWidth + 'px'; spot.style.height = sHeight + 'px';
      var pr = pop.getBoundingClientRect();
      var pW = pr.width || Math.min(370, vw - 24), pH = pr.height || 185, gap = 10;
      var pLeft = Math.max(12, Math.min(sLeft, vw - pW - 12));
      var below = vh - (sTop + sHeight) - 12, above = sTop - 12, pTop;
      if (below >= pH + gap) pTop = sTop + sHeight + gap;
      else if (above >= pH + gap) pTop = sTop - pH - gap;
      else pTop = vh - pH - 12;
      pTop = Math.max(12, Math.min(pTop, vh - pH - 12));
      pop.style.left = pLeft + 'px'; pop.style.top = pTop + 'px';
    }

    function renderPop(idx) {
      var st = steps[idx];
      var dots = steps.map(function (_, i) { return '<i class="' + (i === idx ? 'on' : '') + '"></i>'; }).join('');
      pop.innerHTML =
        '<div class="tour-head">' +
          '<div class="kici-ava">' + KVL.kiciSvg(st.mood || 'hello') + '</div>' +
          '<div class="tour-head-meta"><span class="tour-step">Hướng dẫn học tập · Bước ' + (idx + 1) + ' / ' + steps.length + '</span>' +
          '<h4 class="tour-title">' + st.title + '</h4></div>' +
          '<button type="button" class="tour-x" aria-label="Đóng hướng dẫn"><i class="fa-solid fa-xmark"></i></button>' +
        '</div>' +
        '<div class="tour-body">' + st.body + '</div>' +
        '<div class="tour-foot"><div class="tour-dots">' + dots + '</div>' +
          '<div class="tour-actions">' +
            '<button type="button" class="btn" data-tnav="-1"' + (idx === 0 ? ' disabled' : '') + '><i class="fa-solid fa-arrow-left"></i> Trước</button>' +
            '<button type="button" class="btn btn-primary" data-tnav="1">' + (idx === steps.length - 1 ? 'Hoàn tất <i class="fa-solid fa-check"></i>' : 'Tiếp <i class="fa-solid fa-arrow-right"></i>') + '</button>' +
          '</div></div>';
    }

    function showStep(idx, play) {
      curIdx = Math.max(0, Math.min(steps.length - 1, idx));
      renderPop(curIdx);
      var rect = steps[curIdx].el.getBoundingClientRect();
      var desiredTop = Math.max(16, Math.round(window.innerHeight * 0.14));
      window.scrollTo({ top: Math.max(0, window.scrollY + rect.top - desiredTop), behavior: 'auto' });
      requestAnimationFrame(positionCurrent);
      if (play) KVL.sound('click');
    }
    function openTour() {
      steps = collectTourSteps();
      if (!steps.length) return;
      if (fab.blur) fab.blur();
      ensureOverlay();
      backdrop.hidden = false; spot.hidden = false; pop.hidden = false;
      showStep(0, true);
    }
    function closeTour() {
      if (backdrop) backdrop.hidden = true;
      if (spot) spot.hidden = true;
      if (pop) pop.hidden = true;
      KVL.sound('click');
      try { fab.focus({ preventScroll: true }); } catch (e) {}
    }
    fab.addEventListener('click', openTour);
    KVL.openGuide = openTour;
  }

  /* ---------- Nút nổi Hướng dẫn kiểu trang Tính năng (chỉ bật khi cfg.helpTour = true) ---------- */
  function buildIntroTour() {
    if (document.getElementById('help-fab')) return;
    document.body.classList.add('has-help-tour');
    var fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'help-fab';
    fab.className = 'help-fab fab-attn';
    fab.innerHTML = '<span class="q"><i class="fa-solid fa-question"></i></span><span class="txt">Hướng dẫn</span>';
    fab.title = 'Hướng dẫn cách xem trang giới thiệu cùng KiCi';
    fab.setAttribute('aria-label', 'Hướng dẫn');
    document.body.appendChild(fab);

    var backdrop = null, spot = null, pop = null, steps = [], curIdx = 0, rafId = 0;

    function collectSteps() {
      var isOutro = /OUTRO/i.test(cfg.code || '') || !!document.querySelector('.chat-wrap');
      var list = [
        { el: null, mood: 'hello', text: isOutro
          ? 'Mình sẽ hướng dẫn bạn cách xem trang hội thoại mẫu này qua vài bước ngắn. Bạn bấm Tiếp để bắt đầu nhé.'
          : 'Mình sẽ hướng dẫn bạn cách xem trang giới thiệu này qua vài bước ngắn. Bạn bấm Tiếp để bắt đầu nhé.' }
      ];
      var defs = [
        { sel: '.intro-video, .cm-video', mood: 'explain', text: 'Mời bạn bấm xem video giới thiệu ngắn này để nắm nhanh bức tranh toàn khóa.' },
        { sel: '.lms-tip-bar', mood: 'hint', text: 'Khi học trên LMS, bấm Toàn màn hình hoặc đóng thanh danh sách bên phải để đọc thoáng hơn.' },
        { sel: '.reg-box', mood: 'hint', text: 'Khi tạo gian hàng dùng thử để thực hành, bạn nhớ nhập mã giới thiệu 3670 theo 1 trong 2 cách ở khung này.' },
        { sel: '.prog-banner', mood: 'explain', text: 'Thanh tiến độ này cho biết bạn đã hoàn thành tới đâu trong lộ trình các buổi học.' },
        { sel: '.sum-box', mood: 'hint', text: 'Khung mẹo nhanh tóm tắt ý chính giúp bạn vận dụng ngay khi tư vấn hoặc demo cho khách.' },
        { sel: '.compact-flow, .ds-bai, .tier-group', mood: 'explain', text: 'Khu vực này giúp bạn nắm nhanh các nhóm nội dung và thứ tự bài học trong khóa.' },
        { sel: '.chat-wrap', mood: 'explain', text: 'Đọc lần lượt các đoạn hội thoại mẫu giữa khách hàng và chuyên viên KiotViet để luyện phản xạ tư vấn.' },
        { sel: '.lms-req-box, .plan-5d, .next-topic-bar', mood: 'hint', text: 'Nhớ xem kỹ điều kiện hoàn thành và hướng dẫn bước tiếp theo để được ghi nhận kết quả học nhé.' },
        { sel: '#kv-tb-dropup-btn', mood: 'hint', text: 'Bấm nút Checklist ở thanh dưới cùng để xem mình đã đọc xong những mục nào và nhảy thẳng tới mục còn thiếu.' }
      ];
      defs.forEach(function (d) {
        var el = null;
        try { el = document.querySelector(d.sel); } catch (e) { el = null; }
        if (el) {
          var r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) list.push({ el: el, mood: d.mood, text: d.text });
        }
      });
      list.push({ el: null, mood: 'done', text: 'Xong rồi! Khi muốn xem lại hướng dẫn, bạn bấm nút Hướng dẫn ở góc dưới bên phải nhé. Chúc bạn học tốt!' });
      return list;
    }

    function ensureOverlay() {
      if (backdrop) return;
      backdrop = document.createElement('div'); backdrop.className = 'tour-backdrop'; backdrop.hidden = true;
      spot = document.createElement('div'); spot.className = 'tour-spot'; spot.hidden = true;
      pop = document.createElement('div'); pop.className = 'tour-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-modal', 'true'); pop.hidden = true;
      document.body.appendChild(backdrop); document.body.appendChild(spot); document.body.appendChild(pop);
      backdrop.addEventListener('click', function () { closeTour(true); });
      pop.addEventListener('click', function (e) {
        if (e.target.closest('.tour-x')) { closeTour(true); return; }
        var nb = e.target.closest('[data-tnav]');
        if (nb && !nb.disabled) {
          var next = curIdx + (+nb.getAttribute('data-tnav'));
          if (next >= steps.length) closeTour(true); else showStep(next, true);
        }
      });
      document.addEventListener('keydown', function (e) {
        if (!pop || pop.hidden) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeTour(true); }
        else if (e.key === 'Enter' || e.key === 'ArrowRight') {
          e.preventDefault(); e.stopPropagation();
          if (curIdx + 1 < steps.length) showStep(curIdx + 1, true); else closeTour(true);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault(); e.stopPropagation();
          if (curIdx > 0) showStep(curIdx - 1, true);
        }
      }, true);
      function reposition() {
        if (!pop || pop.hidden) return;
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(positionCurrent);
      }
      window.addEventListener('resize', reposition, { passive: true });
      window.addEventListener('scroll', reposition, { passive: true });
    }

    function positionCurrent() {
      if (!pop || pop.hidden || !steps[curIdx]) return;
      var st = steps[curIdx];
      var vw = window.innerWidth, vh = window.innerHeight;
      var pr = pop.getBoundingClientRect();
      var pW = pr.width || Math.min(360, vw - 24);
      var pH = pr.height || 156;
      if (!st.el) {
        backdrop.classList.add('is-dim');
        spot.classList.add('is-center');
        pop.style.left = Math.max(12, Math.round((vw - pW) / 2)) + 'px';
        pop.style.top = Math.max(12, Math.round((vh - pH) / 2)) + 'px';
        return;
      }
      backdrop.classList.remove('is-dim');
      spot.classList.remove('is-center');
      var raw = st.el.getBoundingClientRect();
      var pad = 6;
      var sLeft = Math.max(8, raw.left - pad);
      var sRight = Math.min(vw - 8, raw.right + pad);
      var sWidth = Math.max(60, sRight - sLeft);
      var sTop = Math.max(8, raw.top - pad);
      var gap = 14;
      var sHeight = Math.min(Math.max(44, raw.height + pad * 2), Math.max(88, vh - pH - gap - 28));
      if (sTop + sHeight > vh - 12) sTop = Math.max(8, vh - 12 - sHeight);
      var below = vh - (sTop + sHeight) - 12;
      var above = sTop - 12;
      var pTop;
      if (below >= pH + gap) {
        pTop = sTop + sHeight + gap;
      } else if (above >= pH + gap) {
        pTop = sTop - pH - gap;
      } else {
        sHeight = Math.max(88, vh - sTop - gap - pH - 12);
        pTop = sTop + sHeight + gap;
      }
      spot.style.left = sLeft + 'px';
      spot.style.top = sTop + 'px';
      spot.style.width = sWidth + 'px';
      spot.style.height = sHeight + 'px';

      var pLeft = Math.max(12, Math.min(Math.round(sLeft + (sWidth - pW) / 2), vw - pW - 12));
      pTop = Math.max(12, Math.min(pTop, vh - pH - 12));
      pop.style.left = pLeft + 'px';
      pop.style.top = pTop + 'px';
    }

    function renderPop(idx) {
      var st = steps[idx];
      var last = idx === steps.length - 1;
      pop.innerHTML =
        '<div class="tour-pop-top">' +
          '<div class="kici-ava">' + KVL.kiciSvg(st.mood || 'explain') + '</div>' +
          '<div class="tour-pop-main">' +
            '<div class="tour-kicker">KiCi hướng dẫn</div>' +
            '<div class="tour-msg">' + st.text + '</div>' +
          '</div>' +
          '<button type="button" class="tour-x" aria-label="Đóng hướng dẫn" title="Đóng (ESC)"><i class="fa-solid fa-xmark"></i></button>' +
        '</div>' +
        '<div class="tour-pop-foot">' +
          '<span class="tour-step-lbl">Bước ' + (idx + 1) + '/' + steps.length + '</span>' +
          '<div class="tour-pop-btns">' +
            '<button type="button" class="tour-btn-prev" data-tnav="-1"' + (idx === 0 ? ' disabled' : '') + '>Trước</button>' +
            '<button type="button" class="tour-btn-next" data-tnav="1">' + (last ? 'Hoàn tất' : 'Tiếp') + '</button>' +
          '</div>' +
        '</div>';
    }

    function showStep(idx, play) {
      curIdx = Math.max(0, Math.min(steps.length - 1, idx));
      renderPop(curIdx);
      var st = steps[curIdx];
      if (st.el) {
        var rect = st.el.getBoundingClientRect();
        var desiredTop = Math.max(16, Math.round(window.innerHeight * 0.14));
        window.scrollTo({ top: Math.max(0, window.scrollY + rect.top - desiredTop), behavior: 'auto' });
      }
      requestAnimationFrame(positionCurrent);
      if (play) KVL.sound('click');
    }

    function openTour(silent) {
      steps = collectSteps();
      if (!steps.length) return;
      if (fab.blur) fab.blur();
      ensureOverlay();
      backdrop.hidden = false;
      spot.hidden = false;
      pop.hidden = false;
      window.kvTourOpen = true;
      showStep(0, !silent);
      if (!silent) fab.classList.remove('fab-attn');
    }

    function closeTour(restoreFocus) {
      if (backdrop) backdrop.hidden = true;
      if (spot) spot.hidden = true;
      if (pop) pop.hidden = true;
      window.kvTourOpen = false;
      fab.classList.remove('fab-attn');
      if (restoreFocus) {
        KVL.sound('click');
        try { fab.focus({ preventScroll: true }); } catch (e) {}
      }
    }

    fab.addEventListener('click', function () { openTour(false); });
    KVL.openGuide = function () { openTour(false); };
    if (cfg.autoOpenTour) {
      setTimeout(function () { openTour(true); }, 100);
    }
  }

  /* ---------- Bottom Bar v2 + DropUp Checklist (31 trang Intro & Outro Khóa Cơ bản) ---------- */
  function buildTaskBar() {
    if (document.getElementById('kv-task-bar')) return;
    var secEls = [].slice.call(document.querySelectorAll('.lms-wrap [data-cp-view]'));
    if (!secEls.length) return;
    document.body.classList.add('has-kv-taskbar');

    function escapeHtml(s) {
      return String(s || '').replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }
    function secTitle(el, idx) {
      var h2 = el.querySelector('h2');
      var tag = el.querySelector('.sec-tag');
      var h1 = el.querySelector('h1.lesson-title');
      if (idx === 0 && h1) return 'Mở bài: ' + h1.textContent.replace(/\s+/g, ' ').trim();
      if (tag) {
        var tt = tag.textContent.replace(/\s+/g, ' ').trim();
        if (h2) {
          var ht = h2.textContent.replace(/\s+/g, ' ').trim();
          return ht.length <= 58 ? ht : tt;
        }
        return tt;
      }
      if (h2) return h2.textContent.replace(/\s+/g, ' ').trim();
      return 'Phần ' + (idx + 1);
    }
    function isCpDone(cp) {
      var ids = String(cp || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      if (!ids.length) return false;
      return ids.every(function (id) {
        var tracked = false;
        try { tracked = typeof window.kvTracked === 'function' && window.kvTracked('p:' + id) === true; } catch (e) {}
        return KVL.isDone(id) || tracked;
      });
    }

    var items = secEls.map(function (el, idx) {
      return {
        idx: idx,
        el: el,
        cp: el.getAttribute('data-cp-view') || '',
        title: secTitle(el, idx)
      };
    });
    var hasDriveVideo = !!document.querySelector('.intro-video iframe[src*="drive.google.com"]');

    var bar = document.createElement('div');
    bar.id = 'kv-task-bar';
    bar.innerHTML =
      '<div class="kv-tb-progress-track"><div class="kv-tb-progress-fill" id="kv-tb-progress-fill"></div></div>' +
      '<div class="kv-tb-inner">' +
        '<button type="button" class="kv-tb-dropup-btn" id="kv-tb-dropup-btn" aria-expanded="false" aria-controls="kv-tb-dropup">' +
          '<span class="kv-tb-pct-pill" id="kv-tb-pct-pill">0%</span>' +
          '<span id="kv-tb-count-label">Checklist 0/' + items.length + '</span>' +
          '<i class="fa-solid fa-chevron-up kv-tb-caret"></i>' +
        '</button>' +
        '<span class="kv-tb-sep" aria-hidden="true"></span>' +
        '<div class="kv-tb-msg">' +
          '<i class="fa-solid fa-compass kv-tb-icon" id="kv-tb-icon"></i>' +
          '<span class="kv-tb-text" id="kv-tb-text">Đang tải tiến độ bài học...</span>' +
        '</div>' +
        '<button type="button" class="kv-tb-cta" id="kv-tb-cta">Xem tiếp →</button>' +
      '</div>';

    var dropup = document.createElement('div');
    dropup.id = 'kv-tb-dropup';
    dropup.setAttribute('role', 'dialog');
    dropup.setAttribute('aria-label', 'Checklist hoàn thành bài học');
    dropup.innerHTML =
      '<div class="kv-du-head">' +
        '<div><div class="kv-du-title">Checklist hoàn thành trang</div><div class="kv-du-sub" id="kv-du-subtitle"></div></div>' +
        '<button type="button" class="kv-du-close" id="kv-du-close" aria-label="Đóng checklist"><i class="fa-solid fa-xmark"></i></button>' +
      '</div>' +
      '<div class="kv-du-bar"><div class="kv-du-bar-fill" id="kv-du-bar-fill"></div></div>' +
      '<div class="kv-du-body" id="kv-du-body"></div>' +
      '<div class="kv-du-foot" id="kv-du-foot"></div>';

    document.body.appendChild(dropup);
    document.body.appendChild(bar);

    var isOpen = false;
    var lastHtml = '';
    var currentAction = null;
    var smooth = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    function setOpen(open) {
      isOpen = !!open;
      if (isOpen && bar) {
        dropup.style.bottom = (bar.offsetHeight + 10) + 'px';
      }
      dropup.classList.toggle('is-open', isOpen);
      document.body.classList.toggle('kv-du-open', isOpen);
      var btn = document.getElementById('kv-tb-dropup-btn');
      if (btn) btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (isOpen) update();
    }

    function scrollToEl(el) {
      setOpen(false);
      if (!el) return;
      el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
      el.classList.remove('kv-sec-flash');
      void el.offsetWidth;
      el.classList.add('kv-sec-flash');
      setTimeout(function () { el.classList.remove('kv-sec-flash'); }, 1200);
      KVL.sound('click');
    }

    function renderDropup(doneCount, total, pct, isAll) {
      var subEl = document.getElementById('kv-du-subtitle');
      var fillEl = document.getElementById('kv-du-bar-fill');
      var bodyEl = document.getElementById('kv-du-body');
      var footEl = document.getElementById('kv-du-foot');
      if (subEl) {
        subEl.textContent = isAll
          ? 'Bạn đã xem đủ ' + doneCount + '/' + total + ' phần bắt buộc (100%).'
          : 'Đã xem ' + doneCount + '/' + total + ' phần bắt buộc (' + pct + '%). Bấm vào mục để cuộn tới ngay.';
      }
      if (fillEl) {
        fillEl.style.width = pct + '%';
        fillEl.classList.toggle('is-complete', isAll);
      }
      if (footEl) {
        footEl.innerHTML = '<i class="fa-solid fa-circle-info" style="color:#166def;margin-right:4px;"></i> Cuộn đọc hết từng phần để hệ thống tự động đánh dấu tick xanh.';
      }
      if (!bodyEl) return;

      var html = '<div class="kv-du-group">';
      html += '<div class="kv-du-group-head"><span>Các phần nội dung bắt buộc</span>' +
        '<span class="kv-du-group-badge ' + (isAll ? 'is-done' : '') + '">' + doneCount + '/' + total + '</span></div>';
      items.forEach(function (it) {
        var done = isCpDone(it.cp);
        html += '<button type="button" class="kv-du-item" data-kv-idx="' + it.idx + '">' +
          '<div class="kv-du-item-left">' +
            '<i class="fa-solid ' + (done ? 'fa-circle-check is-done' : 'fa-arrows-rotate is-pending') + ' kv-du-ico"></i>' +
            '<div><div class="kv-du-item-title">' + (it.idx + 1) + '. ' + escapeHtml(it.title) + '</div>' +
            '<div class="kv-du-item-note">' + (done ? 'Bạn đã đọc qua phần này.' : 'Cuộn xuống tới cuối phần để hoàn thành.') + '</div></div>' +
          '</div>' +
          '<span class="kv-du-tag ' + (done ? 'done' : '') + '">' + (done ? 'Đã xem' : 'Chưa xem') + '</span>' +
        '</button>';
      });
      html += '</div>';

      if (hasDriveVideo) {
        html += '<div class="kv-du-group">';
        html += '<div class="kv-du-group-head"><span>Video giới thiệu</span><span class="kv-du-group-badge is-opt">Tham khảo</span></div>';
        html += '<button type="button" class="kv-du-item" data-kv-vid="1">' +
          '<div class="kv-du-item-left">' +
            '<i class="fa-solid fa-circle-play kv-du-ico is-opt"></i>' +
            '<div><div class="kv-du-item-title">Video giới thiệu (Google Drive)</div>' +
            '<div class="kv-du-item-note">Nên xem trước để nắm nhanh bức tranh toàn khóa (không chặn mốc 100%).</div></div>' +
          '</div>' +
          '<span class="kv-du-tag is-ref">Mở →</span>' +
        '</button>';
        html += '</div>';
      }

      if (html === lastHtml || bodyEl.matches(':active')) return;
      lastHtml = html;
      bodyEl.innerHTML = html;
      bodyEl.querySelectorAll('[data-kv-idx]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var i = parseInt(btn.getAttribute('data-kv-idx'), 10);
          if (items[i]) scrollToEl(items[i].el);
        });
      });
      var vb = bodyEl.querySelector('[data-kv-vid]');
      if (vb) {
        vb.addEventListener('click', function () {
          scrollToEl(document.querySelector('.intro-video'));
        });
      }
    }

    function update() {
      var doneCount = 0;
      var firstMissing = null;
      items.forEach(function (it) {
        if (isCpDone(it.cp)) doneCount++;
        else if (!firstMissing) firstMissing = it;
      });
      var total = items.length;
      var pct = total ? Math.round((doneCount / total) * 100) : 100;
      var isAll = doneCount === total;

      bar.classList.toggle('is-done', isAll);
      var pFill = document.getElementById('kv-tb-progress-fill');
      if (pFill) pFill.style.width = pct + '%';
      var pctPill = document.getElementById('kv-tb-pct-pill');
      if (pctPill) pctPill.textContent = pct + '%';
      var cntLbl = document.getElementById('kv-tb-count-label');
      if (cntLbl) cntLbl.textContent = 'Checklist ' + doneCount + '/' + total;
      var duBtn = document.getElementById('kv-tb-dropup-btn');
      if (duBtn) duBtn.classList.toggle('is-complete', isAll);

      var ico = document.getElementById('kv-tb-icon');
      var txt = document.getElementById('kv-tb-text');
      var cta = document.getElementById('kv-tb-cta');
      if (isAll) {
        if (ico) ico.className = 'fa-solid fa-circle-check kv-tb-icon';
        if (txt) {
          txt.textContent = 'Bạn đã xem đủ ' + total + '/' + total + ' mục! Bấm Bài tiếp trên LMS nhé.';
          txt.title = txt.textContent;
        }
        if (cta) {
          cta.textContent = 'Hoàn thành ✓';
          cta.className = 'kv-tb-cta cta-done';
        }
        currentAction = function () { setOpen(!isOpen); };
      } else {
        var left = total - doneCount;
        var nextTitle = firstMissing ? firstMissing.title : '';
        if (ico) ico.className = 'fa-solid fa-compass kv-tb-icon';
        if (txt) {
          txt.textContent = 'Còn ' + left + ' phần chưa đọc xong, tiếp theo: ' + nextTitle;
          txt.title = txt.textContent;
        }
        if (cta) {
          cta.textContent = 'Xem phần tiếp →';
          cta.className = 'kv-tb-cta';
        }
        currentAction = function () { if (firstMissing) scrollToEl(firstMissing.el); };
      }

      if (isOpen) renderDropup(doneCount, total, pct, isAll);
    }

    document.getElementById('kv-tb-dropup-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(!isOpen);
    });
    document.getElementById('kv-du-close').addEventListener('click', function () { setOpen(false); });
    document.getElementById('kv-tb-cta').addEventListener('click', function () {
      if (typeof currentAction === 'function') currentAction();
    });
    document.addEventListener('click', function (e) {
      if (!isOpen) return;
      if (!dropup.contains(e.target) && !bar.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen) setOpen(false);
    });

    window.kvUpdateTaskBar = update;
    update();
  }

  /* ---------- Float Button Zoom In / Zoom Out góc trên bên phải (70% - 150%) ---------- */
  function buildZoomFab() {
    if (document.getElementById('kv-zoom-fab')) return;
    var wrap = document.querySelector('.lms-wrap');
    if (!wrap) return;
    var LEVELS = [70, 80, 90, 100, 120, 150];
    var ZKEY = 'kv_lms_zoom_v1';
    var cur = 100;
    try {
      var saved = parseInt(localStorage.getItem(ZKEY) || '100', 10);
      if (LEVELS.indexOf(saved) !== -1) cur = saved;
    } catch (e) {}

    var box = document.createElement('div');
    box.id = 'kv-zoom-fab';
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Thu phóng nội dung bài học');
    box.innerHTML =
      '<button type="button" class="kv-z-btn" data-zd="-1" title="Thu nhỏ giao diện (70% - 150%)" aria-label="Thu nhỏ"><i class="fa-solid fa-magnifying-glass-minus"></i></button>' +
      '<button type="button" class="kv-z-val" data-zreset="1" title="Bấm để đặt lại 100%" aria-label="Đặt lại 100%">100%</button>' +
      '<button type="button" class="kv-z-btn" data-zd="1" title="Phóng to giao diện (70% - 150%)" aria-label="Phóng to"><i class="fa-solid fa-magnifying-glass-plus"></i></button>' +
      '<button type="button" class="kv-z-toggle" title="Thu phóng nội dung" aria-label="Mở công cụ thu phóng" aria-expanded="false"><i class="fa-solid fa-magnifying-glass"></i></button>';
    document.body.appendChild(box);

    var btnOut = box.querySelector('[data-zd="-1"]');
    var btnIn = box.querySelector('[data-zd="1"]');
    var btnVal = box.querySelector('.kv-z-val');
    var btnTog = box.querySelector('.kv-z-toggle');

    function apply(val, persist) {
      cur = val;
      wrap.style.zoom = val === 100 ? '' : (val / 100);
      btnVal.textContent = val + '%';
      btnVal.classList.toggle('is-scaled', val !== 100);
      btnOut.disabled = (val <= LEVELS[0]);
      btnIn.disabled = (val >= LEVELS[LEVELS.length - 1]);
      if (persist) {
        try { localStorage.setItem(ZKEY, String(val)); } catch (e) {}
      }
    }

    box.addEventListener('click', function (e) {
      var step = e.target.closest('[data-zd]');
      if (step && !step.disabled) {
        var idx = LEVELS.indexOf(cur);
        if (idx === -1) idx = LEVELS.indexOf(100);
        var next = Math.max(0, Math.min(LEVELS.length - 1, idx + parseInt(step.getAttribute('data-zd'), 10)));
        apply(LEVELS[next], true);
        if (KVL && KVL.sound) KVL.sound('click');
        return;
      }
      if (e.target.closest('[data-zreset]')) {
        apply(100, true);
        if (KVL && KVL.sound) KVL.sound('click');
        return;
      }
      if (e.target.closest('.kv-z-toggle')) {
        var exp = box.classList.toggle('is-expanded');
        btnTog.setAttribute('aria-expanded', exp ? 'true' : 'false');
        return;
      }
    });
    document.addEventListener('click', function (e) {
      if (box.classList.contains('is-expanded') && !box.contains(e.target)) {
        box.classList.remove('is-expanded');
        btnTog.setAttribute('aria-expanded', 'false');
      }
    });
    apply(cur, false);
  }

  /* ---------- Khởi tạo ---------- */
  KVL.init = function (c) {
    if (inited) return;
    inited = true;
    cfg = c || cfg;
    function run() {
      load();
      wireTerms();
      mountKici();
      wireRoad();
      wireFlips();
      wireChoices();
      wireTimelines();
      wireShots();
      wireChecklists();
      buildGallery();
      mountKici();
      wireViewed();
      if (cfg.helpTour !== false) buildIntroTour();
      buildTaskBar();
      buildZoomFab();
      render();
      if (cfg.onReady) cfg.onReady();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  };
})();
