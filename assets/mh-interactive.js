/* =====================================================================
   MathHub Pro — Shared Interactive Platform JS (v3)
   Theme toggle, domain-specific WebGL 2 tool hero stages, live-filled
   slider progress tracks, scroll reveals, 3D tilt, favorites, recent
   tools, real streak & achievements, copy/toast, random tool, auto-year
   ===================================================================== */
(function () {
  'use strict';

  var STORAGE_FAVS = 'mh_favorites_v1';
  var STORAGE_RECENT = 'mh_recent_v1';
  var STORAGE_STREAK = 'mh_activity_v1';
  var STORAGE_THEME = 'mh_theme_v1';

  var CATALOG = [
    { id: 'solver', name: 'AI Math Solver', href: 'solver.html', icon: 'fas fa-robot', cat: 'mathematics', catLabel: 'Mathematics', badge: 'AI', desc: 'Type or upload a math problem for instant step-by-step solutions.', related: ['quadratic', 'calculus', 'trig', 'cheat'] },
    { id: 'ncert', name: 'NCERT Hub', href: 'ncert.html', icon: 'fas fa-book-open', cat: 'study', catLabel: 'Study resources', badge: 'Class 1–12', desc: 'Direct access to NCERT textbooks and solutions for the syllabus.', related: ['pyq', 'cheat', 'timetable', 'solver'] },
    { id: 'gst', name: 'GST Calculator', href: 'gst.html', icon: 'fas fa-receipt', cat: 'finance', catLabel: 'Finance', badge: 'Tax Slabs', desc: 'Inclusive & exclusive GST with animated CGST/SGST/IGST visuals.', related: ['percentage', 'compound', 'age', 'unit'] },
    { id: 'age', name: 'Age Calculator', href: 'age.html', icon: 'fas fa-calendar-check', cat: 'calculators', catLabel: 'Calculators', badge: '', desc: 'Exact age breakdown, birthday countdown & life milestones timeline.', related: ['bmi', 'percentage', 'timetable', 'speed'] },
    { id: 'bmi', name: 'BMI Calculator', href: 'bmi.html', icon: 'fas fa-heartbeat', cat: 'calculators', catLabel: 'Calculators', badge: '', desc: 'Interactive BMI scale with WHO & Indian standards visualization.', related: ['age', 'percentage', 'unit', 'speed'] },
    { id: 'percentage', name: 'Percentage Calculator', href: 'percentage.html', icon: 'fas fa-percent', cat: 'calculators', catLabel: 'Calculators', badge: '', desc: 'Animated percentage rings, change bars & reverse discount lab.', related: ['gst', 'compound', 'probability', 'age'] },
    { id: 'unit', name: 'Unit Converter', href: 'unit.html', icon: 'fas fa-ruler-combined', cat: 'calculators', catLabel: 'Calculators', badge: '', desc: 'Convert length, weight, temp, area, speed & data visually.', related: ['speed', 'physics', 'bmi', 'percentage'] },
    { id: 'trig', name: 'Trigonometry', href: 'trig.html', icon: 'fas fa-drafting-compass', cat: 'mathematics', catLabel: 'Mathematics', badge: '3D Lab', desc: '3D rotating unit circle synchronized with live sine & cosine waves.', related: ['graphs', 'calculus', 'quadratic', 'cheat'] },
    { id: 'calculus', name: 'Calculus Hub', href: 'calculus.html', icon: 'fas fa-infinity', cat: 'mathematics', catLabel: 'Mathematics', badge: '3D Lab', desc: 'Movable tangent line, Riemann sums & interactive 3D surface lab.', related: ['graphs', 'trig', 'quadratic', 'solver'] },
    { id: 'matrix', name: 'Matrix Engine', href: 'matrix.html', icon: 'fas fa-border-all', cat: 'mathematics', catLabel: 'Mathematics', badge: '3D Lab', desc: 'Matrix ops, det, inverse & live 2D/3D basis-vector transformations.', related: ['quadratic', 'calculus', 'binary', 'solver'] },
    { id: 'probability', name: 'Probability Calculator', href: 'probability.html', icon: 'fas fa-dice', cat: 'mathematics', catLabel: 'Mathematics', badge: 'Sim', desc: 'Event odds plus live coin, dice & distribution histogram simulator.', related: ['percentage', 'graphs', 'cheat', 'matrix'] },
    { id: 'quadratic', name: 'Quadratic Solver', href: 'quadratic.html', icon: 'fas fa-square-root-variable', cat: 'mathematics', catLabel: 'Mathematics', badge: '3D Lab', desc: 'Roots, discriminant, live parabola & WebGL 3D paraboloid view.', related: ['graphs', 'calculus', 'solver', 'cheat'] },
    { id: 'physics', name: "Ohm's Law", href: 'physics.html', icon: 'fas fa-bolt', cat: 'science', catLabel: 'Science', badge: 'Lab', desc: 'Interactive Voltage, Current, Resistance, Power & circuit simulator.', related: ['speed', 'unit', 'binary', 'cheat'] },
    { id: 'binary', name: 'Binary Logic', href: 'binary.html', icon: 'fas fa-microchip', cat: 'science', catLabel: 'Science', badge: 'Gates', desc: '8-bit LED toggles, animated logic gate schematic & truth tables.', related: ['base', 'physics', 'matrix', 'unit'] },
    { id: 'base', name: 'Base Switcher', href: 'base.html', icon: 'fas fa-code', cat: 'science', catLabel: 'Science', badge: '', desc: 'Live Decimal, Binary, Octal, Hex, place-value & hex color preview.', related: ['binary', 'unit', 'physics', 'speed'] },
    { id: 'speed', name: 'Speed Calculator', href: 'speed.html', icon: 'fas fa-tachometer-alt', cat: 'science', catLabel: 'Science', badge: '3D Track', desc: 'Kinematics with animated 3D velocity track & unit conversions.', related: ['unit', 'physics', 'graphs', 'percentage'] },
    { id: 'compound', name: 'Compound Interest', href: 'compound.html', icon: 'fas fa-chart-line', cat: 'finance', catLabel: 'Finance', badge: 'SIP', desc: 'Compare Lump Sum, Simple Interest & SIP growth interactively.', related: ['gst', 'percentage', 'graphs', 'age'] },
    { id: 'cheat', name: 'Formula Cheat Sheet', href: 'cheat.html', icon: 'fas fa-file-alt', cat: 'study', catLabel: 'Study resources', badge: '', desc: 'Searchable Class 8–12 formulas with copy & saved favourites.', related: ['pyq', 'ncert', 'quadratic', 'trig'] },
    { id: 'pyq', name: 'Previous Year Papers', href: 'pyq.html', icon: 'fas fa-archive', cat: 'study', catLabel: 'Study resources', badge: 'CBSE', desc: 'Filterable CBSE Class 10 & 12 archives with progress tracking.', related: ['ncert', 'cheat', 'timetable', 'solver'] },
    { id: 'graphs', name: 'Graph Plotter', href: 'graphs.html', icon: 'fas fa-chart-area', cat: 'mathematics', catLabel: 'Mathematics', badge: '2D+3D', desc: 'Dual-function 2D graphing + WebGL 2 3D mathematical surfaces.', related: ['quadratic', 'calculus', 'trig', 'probability'] },
    { id: 'timetable', name: 'Study Timer', href: 'timetable.html', icon: 'fas fa-clock', cat: 'study', catLabel: 'Study resources', badge: 'Focus', desc: 'Ambient Pomodoro ring, custom intervals, tasks & study log.', related: ['pyq', 'ncert', 'cheat', 'age'] }
  ];

  var BY_ID = {};
  CATALOG.forEach(function (t) { BY_ID[t.id] = t; });

  function readJSON(key, fb) {
    try { var r = localStorage.getItem(key); return r ? JSON.parse(r) : fb; } catch (_e) { return fb; }
  }
  function writeJSON(key, v) {
    try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch (_e) { return false; }
  }

  /* --- Theme Toggle --- */
  function getTheme() {
    try { return localStorage.getItem(STORAGE_THEME) || 'light'; } catch (_e) { return 'light'; }
  }
  function applyTheme(theme) {
    var t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem(STORAGE_THEME, t); } catch (_e) {}
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light reading mode' : 'Switch to midnight study mode');
      btn.setAttribute('title', t === 'dark' ? 'Light Reading Mode' : 'Midnight Study Mode');
      var ico = btn.querySelector('i');
      if (ico) ico.className = t === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    });
  }
  applyTheme(getTheme());

  function toggleTheme() {
    var next = getTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    toast(next === 'dark' ? 'Midnight Study Mode enabled' : 'Light Reading Mode enabled');
  }

  /* --- Live-Filled Gradient Track for All .mh-slider Range Inputs --- */
  function updateSliderFill(el) {
    var min = parseFloat(el.min); if (isNaN(min)) min = 0;
    var max = parseFloat(el.max); if (isNaN(max)) max = 100;
    var val = parseFloat(el.value); if (isNaN(val)) val = min;
    var pct = max > min ? Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100)) : 0;
    el.style.setProperty('--pct', pct.toFixed(2) + '%');
  }
  function initSliders() {
    document.querySelectorAll('.mh-slider, input[type="range"]').forEach(function (el) {
      if (el.classList.contains('mh-slider')) {
        updateSliderFill(el);
        if (!el._mhFillBound) {
          el._mhFillBound = true;
          el.addEventListener('input', function () { updateSliderFill(el); });
          el.addEventListener('change', function () { updateSliderFill(el); });
        }
      }
    });
  }

  /* --- Dates & Streak --- */
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function prevDayKey(key) {
    var p = key.split('-').map(Number);
    var d = new Date(p[0], p[1] - 1, p[2]);
    d.setDate(d.getDate() - 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function getFavorites() {
    var l = readJSON(STORAGE_FAVS, []);
    return Array.isArray(l) ? l.filter(function (id) { return !!BY_ID[id]; }) : [];
  }
  function isFavorite(id) { return getFavorites().indexOf(id) !== -1; }
  function toggleFavorite(id) {
    if (!BY_ID[id]) return false;
    var favs = getFavorites(), i = favs.indexOf(id), added;
    if (i === -1) { favs.push(id); added = true; } else { favs.splice(i, 1); added = false; }
    writeJSON(STORAGE_FAVS, favs);
    toast(added ? ('Saved ' + BY_ID[id].name + ' to Favorites') : ('Removed ' + BY_ID[id].name));
    return added;
  }

  function getRecent() {
    var l = readJSON(STORAGE_RECENT, []);
    return Array.isArray(l) ? l.filter(function (id) { return !!BY_ID[id]; }) : [];
  }
  function recordVisit(id) {
    if (!BY_ID[id]) return;
    var r = getRecent().filter(function (x) { return x !== id; });
    r.unshift(id);
    writeJSON(STORAGE_RECENT, r.slice(0, 8));
    recordActivity('tool:' + id);
  }
  function clearRecent() { writeJSON(STORAGE_RECENT, []); toast('Cleared recently used tools'); }

  function getActivity() {
    var d = readJSON(STORAGE_STREAK, { days: {}, explored: [], challenges: [] });
    if (!d || typeof d !== 'object') d = { days: {}, explored: [], challenges: [] };
    if (!d.days) d.days = {};
    if (!Array.isArray(d.explored)) d.explored = [];
    if (!Array.isArray(d.challenges)) d.challenges = [];
    return d;
  }
  function recordActivity(tag) {
    var data = getActivity(), today = todayKey();
    data.days[today] = (data.days[today] || 0) + 1;
    if (tag && tag.indexOf('tool:') === 0) {
      var id = tag.slice(5);
      if (BY_ID[id] && data.explored.indexOf(id) === -1) data.explored.push(id);
    }
    if (tag && tag.indexOf('challenge:') === 0) {
      var cid = tag.slice(10);
      if (data.challenges.indexOf(cid) === -1) data.challenges.push(cid);
    }
    writeJSON(STORAGE_STREAK, data);
    return data;
  }
  function getStreakDays() {
    var days = getActivity().days || {}, cursor = todayKey();
    if (!days[cursor]) { cursor = prevDayKey(cursor); if (!days[cursor]) return 0; }
    var n = 0;
    while (days[cursor]) { n++; cursor = prevDayKey(cursor); }
    return n;
  }
  function getAchievements() {
    var a = getActivity(), f = getFavorites();
    return [
      { id: 'first', label: 'First Step', desc: 'Open any tool', icon: 'fa-compass', unlocked: a.explored.length >= 1 },
      { id: 'five', label: 'Explorer', desc: 'Try 5 different tools', icon: 'fa-rocket', unlocked: a.explored.length >= 5 },
      { id: 'ten', label: 'Lab Scholar', desc: 'Try 10 different tools', icon: 'fa-flask', unlocked: a.explored.length >= 10 },
      { id: 'fav', label: 'Curator', desc: 'Save a favorite tool', icon: 'fa-heart', unlocked: f.length >= 1 },
      { id: 'quiz', label: 'Problem Solver', desc: 'Solve a daily challenge', icon: 'fa-trophy', unlocked: a.challenges.length >= 1 }
    ];
  }
  function resetAllLocalData() {
    try { localStorage.removeItem(STORAGE_FAVS); localStorage.removeItem(STORAGE_RECENT); localStorage.removeItem(STORAGE_STREAK); } catch (_e) {}
    toast('Local progress & history cleared');
  }

  /* --- UI Helpers --- */
  var toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!document.body) return;
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'mh-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = '<i class="fas fa-check-circle" aria-hidden="true"></i> <span>' + escapeHtml(msg) + '</span>';
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { if (toastEl) toastEl.classList.remove('show'); }, 2300);
  }
  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function copyText(text, label) {
    var msg = label || 'Copied to clipboard';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(msg); }).catch(function () { fallbackCopy(text, msg); });
    } else fallbackCopy(text, msg);
  }
  function fallbackCopy(text, msg) {
    var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast(msg); } catch (_e) { toast('Copy failed'); }
    document.body.removeChild(ta);
  }
  function openRandomTool(excludeId) {
    var pool = CATALOG.filter(function (t) { return t.id !== excludeId; });
    window.location.href = (pool.length ? pool : CATALOG)[Math.floor(Math.random() * (pool.length || CATALOG.length))].href;
  }
  function syncYear() {
    var y = String(new Date().getFullYear());
    document.querySelectorAll('.current-year').forEach(function (el) { el.textContent = y; });
  }
  function popEl(el) {
    if (!el) return;
    el.classList.remove('mh-pop'); void el.offsetWidth; el.classList.add('mh-pop');
  }

  /* --- Subtle 3D Perspective Card Tilt (desktop fine pointer only) --- */
  function initTiltCards() {
    var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || rm) return;
    document.querySelectorAll('[data-tilt]').forEach(function (card) {
      if (card._mhTilt) return;
      card._mhTilt = true;
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = 'perspective(760px) rotateY(' + (px * 6.5).toFixed(2) + 'deg) rotateX(' + (-py * 6.5).toFixed(2) + 'deg) translateY(-4px)';
      });
      card.addEventListener('pointerleave', function () {
        card.style.transform = '';
      });
    });
  }

  /* --- Smooth Scroll Reveal Observer --- */
  function initReveals() {
    var items = document.querySelectorAll('.mh-reveal');
    if (!items.length || !('IntersectionObserver' in window)) return;
    var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (rm) return;
    document.documentElement.classList.add('mh-reveal-ready');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in-view'); io.unobserve(en.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  /* --- Init Tool Page (Theme + Domain-Specific WebGL Hero + Sliders + Related) --- */
  function initToolPage(toolId) {
    syncYear();
    initSliders();
    var tool = BY_ID[toolId];
    if (!tool) return;
    recordVisit(toolId);

    // Theme toggle button in nav
    var actions = document.querySelector('.mh-nav-actions');
    if (actions && !actions.querySelector('[data-theme-toggle]')) {
      var tBtn = document.createElement('button');
      tBtn.type = 'button';
      tBtn.className = 'mh-icon-btn';
      tBtn.setAttribute('data-theme-toggle', '1');
      tBtn.innerHTML = '<i class="fas fa-moon" aria-hidden="true"></i>';
      tBtn.addEventListener('click', toggleTheme);
      actions.insertBefore(tBtn, actions.firstChild);
    }
    applyTheme(getTheme());

    // Domain-specific WebGL 2 shader hero stage
    var hero = document.querySelector('.mh-tool-hero');
    if (hero && window.MHWebGL && !hero.querySelector('.mh-aurora-canvas')) {
      var c = document.createElement('canvas');
      c.className = 'mh-aurora-canvas';
      c.setAttribute('aria-hidden', 'true');
      hero.insertBefore(c, hero.firstChild);
      try {
        if (window.MHWebGL.createToolStageCanvas) {
          window.MHWebGL.createToolStageCanvas(c, toolId, tool.cat);
        } else {
          window.MHWebGL.createAuroraBanner(c, tool.cat);
        }
      } catch (_e) {}
    }

    // Wire Favorite
    var favBtn = document.getElementById('mhFavBtn');
    if (favBtn) {
      var syncFav = function () {
        var f = isFavorite(toolId);
        favBtn.classList.toggle('is-fav', f);
        favBtn.setAttribute('aria-pressed', f ? 'true' : 'false');
        var i = favBtn.querySelector('i'); if (i) i.className = f ? 'fas fa-heart' : 'far fa-heart';
        var l = favBtn.querySelector('.mh-btn-label'); if (l) l.textContent = f ? 'Saved' : 'Save';
      };
      syncFav();
      favBtn.addEventListener('click', function () { toggleFavorite(toolId); syncFav(); });
    }

    var randBtn = document.getElementById('mhRandomBtn');
    if (randBtn) randBtn.addEventListener('click', function () { openRandomTool(toolId); });

    // Related Tools
    var relContainer = document.getElementById('mhRelatedGrid');
    if (relContainer) {
      relContainer.innerHTML = (tool.related || []).slice(0, 4).map(function (rid) {
        var rt = BY_ID[rid]; if (!rt) return '';
        return '<a href="' + rt.href + '" class="mh-rel-card cat-' + rt.cat + '" data-tilt>' +
          '<span class="mh-rel-ico" aria-hidden="true"><i class="' + rt.icon + '"></i></span>' +
          '<h3>' + escapeHtml(rt.name) + '</h3>' +
          '<p>' + escapeHtml(rt.desc) + '</p></a>';
      }).join('');
    }
    initTiltCards();
    initReveals();
    // Re-run slider fills slightly after page inline script sets initial values
    setTimeout(initSliders, 120);
  }

  window.MathHub = {
    CATALOG: CATALOG, BY_ID: BY_ID,
    todayKey: todayKey, getTheme: getTheme, applyTheme: applyTheme, toggleTheme: toggleTheme,
    getFavorites: getFavorites, isFavorite: isFavorite, toggleFavorite: toggleFavorite,
    getRecent: getRecent, recordVisit: recordVisit, clearRecent: clearRecent,
    getActivity: getActivity, recordActivity: recordActivity, getStreakDays: getStreakDays,
    getAchievements: getAchievements, resetAllLocalData: resetAllLocalData,
    copyText: copyText, toast: toast, openRandomTool: openRandomTool,
    syncYear: syncYear, initToolPage: initToolPage, initTiltCards: initTiltCards,
    initSliders: initSliders, updateSliderFill: updateSliderFill,
    initReveals: initReveals, popEl: popEl, escapeHtml: escapeHtml
  };

  function boot() {
    syncYear();
    applyTheme(getTheme());
    initSliders();
    initReveals();
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      if (!b._mhThemeBound) { b._mhThemeBound = true; b.addEventListener('click', toggleTheme); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
