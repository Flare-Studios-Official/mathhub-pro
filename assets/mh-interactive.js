/* =====================================================================
   MathHub Pro — Shared Interactive & Gamified Platform JS (v4)
   Features:
     - Guaranteed-visible inline SVG icons for all nav controls (offline-safe)
     - Theme toggle (Warm Alabaster / Midnight Study Mode)
     - Honest local XP, Explorer Ranks, Daily Missions & 10 Achievements
     - Pure-CSS celebration bursts (zero canvas overhead)
     - Smart tool discovery recommender & reusable challenge widget
     - Live-filled sliders, scroll reveals, subtle desktop tilt, copy/toast
     - Zero decorative WebGL hero loops (frees GPU for real tool labs)
   ===================================================================== */
(function () {
  'use strict';

  var STORAGE_FAVS = 'mh_favorites_v1';
  var STORAGE_RECENT = 'mh_recent_v1';
  var STORAGE_STREAK = 'mh_activity_v1';
  var STORAGE_THEME = 'mh_theme_v1';
  var STORAGE_NOTES = 'mh_experiments_v1';

  /* --- Crisp Inline SVG Icons (never blank, zero CDN dependency) --- */
  var MH_SVG = {
    moon: '<svg class="mh-svg-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    sun: '<svg class="mh-svg-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>',
    heart: '<svg class="mh-svg-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    heartFill: '<svg class="mh-svg-ico filled" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    shuffle: '<svg class="mh-svg-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
    grid: '<svg class="mh-svg-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>',
    menu: '<svg class="mh-svg-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    check: '<svg class="mh-svg-ico sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    sparkles: '<svg class="mh-svg-ico sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 5.8L20 10.7l-5.3 2.5L12 19l-2.7-5.8L4 10.7l6.1-1.9L12 3z"/></svg>',
    flame: '<svg class="mh-svg-ico sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2s4 4.2 4 8a4 4 0 0 1-8 0c0-1.5.5-2.8 1-3.8C7.5 8 6 10.4 6 13a6 6 0 0 0 12 0c0-4.5-3.5-8.5-6-11z"/></svg>',
    trophy: '<svg class="mh-svg-ico sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9H4a2 2 0 0 1-2-2V5h4m12 4h2a2 2 0 0 0 2-2V5h-4M6 4h12v5a6 6 0 0 1-12 0V4zM12 15v4m-4 0h8"/></svg>',
    compass: '<svg class="mh-svg-ico sm" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    arrowRight: '<svg class="mh-svg-ico sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>'
  };

  var CATALOG = [
    { id: 'solver', name: 'AI Math Solver', href: 'solver.html', icon: 'fas fa-robot', cat: 'mathematics', catLabel: 'Mathematics', badge: 'AI', desc: 'Equation playground, challenge deck & AI step-by-step solver.', related: ['quadratic', 'calculus', 'trig', 'cheat'] },
    { id: 'ncert', name: 'NCERT Hub', href: 'ncert.html', icon: 'fas fa-book-open', cat: 'study', catLabel: 'Study resources', badge: 'Class 1–12', desc: 'Interactive NCERT explorer with chapter previews & progress.', related: ['pyq', 'cheat', 'timetable', 'solver'] },
    { id: 'gst', name: 'GST Calculator', href: 'gst.html', icon: 'fas fa-receipt', cat: 'finance', catLabel: 'Finance', badge: 'Tax Lab', desc: 'Interactive CGST/SGST/IGST donut & multi-item invoice builder.', related: ['percentage', 'compound', 'age', 'unit'] },
    { id: 'age', name: 'Age Calculator', href: 'age.html', icon: 'fas fa-calendar-check', cat: 'calculators', catLabel: 'Calculators', badge: 'Timeline', desc: 'Live countdown, planetary ages & life milestones explorer.', related: ['bmi', 'percentage', 'timetable', 'speed'] },
    { id: 'bmi', name: 'BMI Calculator', href: 'bmi.html', icon: 'fas fa-heartbeat', cat: 'calculators', catLabel: 'Calculators', badge: 'Gauge', desc: 'WHO vs ICMR scale, target weight planner & live body gauge.', related: ['age', 'percentage', 'unit', 'speed'] },
    { id: 'percentage', name: 'Percentage Calculator', href: 'percentage.html', icon: 'fas fa-percent', cat: 'calculators', catLabel: 'Calculators', badge: 'Visual', desc: 'Interactive 10×10 grid painter, rings & markup stacking lab.', related: ['gst', 'compound', 'probability', 'age'] },
    { id: 'unit', name: 'Unit Converter', href: 'unit.html', icon: 'fas fa-ruler-combined', cat: 'calculators', catLabel: 'Calculators', badge: 'Compare', desc: 'Visual magnitude bars, real-world anchors & instant conversions.', related: ['speed', 'physics', 'bmi', 'percentage'] },
    { id: 'trig', name: 'Trigonometry', href: 'trig.html', icon: 'fas fa-drafting-compass', cat: 'mathematics', catLabel: 'Mathematics', badge: '3D Lab', desc: 'Draggable unit circle, live waves, 3D helix & angle challenge.', related: ['graphs', 'calculus', 'quadratic', 'cheat'] },
    { id: 'calculus', name: 'Calculus Hub', href: 'calculus.html', icon: 'fas fa-infinity', cat: 'mathematics', catLabel: 'Mathematics', badge: '3D Lab', desc: 'Movable tangent, Riemann sums, integral bounds & 3D surface.', related: ['graphs', 'trig', 'quadratic', 'solver'] },
    { id: 'matrix', name: 'Matrix Engine', href: 'matrix.html', icon: 'fas fa-border-all', cat: 'mathematics', catLabel: 'Mathematics', badge: '3D Lab', desc: 'Drag basis vectors live to transform 2D grids & 3D cubes.', related: ['quadratic', 'calculus', 'binary', 'solver'] },
    { id: 'probability', name: 'Probability Calculator', href: 'probability.html', icon: 'fas fa-dice', cat: 'mathematics', catLabel: 'Mathematics', badge: 'Games', desc: 'Coin/dice trials, convergence chart & Monty Hall mini-game.', related: ['percentage', 'graphs', 'cheat', 'matrix'] },
    { id: 'quadratic', name: 'Quadratic Solver', href: 'quadratic.html', icon: 'fas fa-square-root-variable', cat: 'mathematics', catLabel: 'Mathematics', badge: 'Game', desc: 'Live parabola, roots, 3D paraboloid & parabola-match game.', related: ['graphs', 'calculus', 'solver', 'cheat'] },
    { id: 'physics', name: "Ohm's Law", href: 'physics.html', icon: 'fas fa-bolt', cat: 'science', catLabel: 'Science', badge: 'Circuit', desc: 'Interactive switch, glowing bulb, electrons & V-I curve lab.', related: ['speed', 'unit', 'binary', 'cheat'] },
    { id: 'binary', name: 'Binary Logic', href: 'binary.html', icon: 'fas fa-microchip', cat: 'science', catLabel: 'Science', badge: 'Gates', desc: '8-bit LEDs, interactive gate sandbox & binary builder game.', related: ['base', 'physics', 'matrix', 'unit'] },
    { id: 'base', name: 'Base Switcher', href: 'base.html', icon: 'fas fa-code', cat: 'science', catLabel: 'Science', badge: 'RGB', desc: 'Place-value tower, division ladder & live hex color mixer.', related: ['binary', 'unit', 'physics', 'speed'] },
    { id: 'speed', name: 'Speed Calculator', href: 'speed.html', icon: 'fas fa-tachometer-alt', cat: 'science', catLabel: 'Science', badge: '3D Track', desc: '3D velocity tunnel, live speed race chart & d-t slope lab.', related: ['unit', 'physics', 'graphs', 'percentage'] },
    { id: 'compound', name: 'Compound Interest', href: 'compound.html', icon: 'fas fa-chart-line', cat: 'finance', catLabel: 'Finance', badge: 'SIP Lab', desc: 'Lump Sum vs SIP vs Simple battle with inflation toggle.', related: ['gst', 'percentage', 'graphs', 'age'] },
    { id: 'cheat', name: 'Formula Cheat Sheet', href: 'cheat.html', icon: 'fas fa-file-alt', cat: 'study', catLabel: 'Study resources', badge: 'Cards', desc: 'Interactive formula cards, live evaluators & flashcard mode.', related: ['pyq', 'ncert', 'quadratic', 'trig'] },
    { id: 'pyq', name: 'Previous Year Papers', href: 'pyq.html', icon: 'fas fa-archive', cat: 'study', catLabel: 'Study resources', badge: 'CBSE', desc: 'Readiness ring, paper status tracker & rapid revision sprint.', related: ['ncert', 'cheat', 'timetable', 'solver'] },
    { id: 'graphs', name: 'Graph Plotter', href: 'graphs.html', icon: 'fas fa-chart-area', cat: 'mathematics', catLabel: 'Mathematics', badge: '2D+3D', desc: 'Zoom/pan 2D grapher, live a/b/k sliders & 3D surface studio.', related: ['quadratic', 'calculus', 'trig', 'probability'] },
    { id: 'timetable', name: 'Study Timer', href: 'timetable.html', icon: 'fas fa-clock', cat: 'study', catLabel: 'Study resources', badge: 'Focus', desc: 'Ambient focus studio, Web Audio rain synth & session chart.', related: ['pyq', 'ncert', 'cheat', 'age'] }
  ];

  var BY_ID = {};
  CATALOG.forEach(function (t) { BY_ID[t.id] = t; });

  var RANKS = [
    { min: 0, title: 'Curious' },
    { min: 60, title: 'Tinkerer' },
    { min: 150, title: 'Explorer' },
    { min: 300, title: 'Analyst' },
    { min: 520, title: 'Mathematician' },
    { min: 850, title: 'Grandmaster' }
  ];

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
      btn.innerHTML = t === 'dark' ? MH_SVG.sun : MH_SVG.moon;
    });
  }
  applyTheme(getTheme());

  function toggleTheme() {
    var next = getTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    toast(next === 'dark' ? 'Midnight Study Mode enabled' : 'Light Reading Mode enabled');
  }

  /* --- Guarantee Crisp Inline SVGs in ALL Navigation Controls --- */
  function upgradeNavIcons() {
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      var dark = getTheme() === 'dark';
      btn.innerHTML = dark ? MH_SVG.sun : MH_SVG.moon;
      btn.setAttribute('aria-label', dark ? 'Switch to light reading mode' : 'Switch to midnight study mode');
      if (!btn._mhThemeBound) {
        btn._mhThemeBound = true;
        btn.addEventListener('click', toggleTheme);
      }
    });
    var randBtn = document.getElementById('mhRandomBtn');
    if (randBtn) {
      randBtn.innerHTML = MH_SVG.shuffle;
      randBtn.setAttribute('aria-label', 'Open a random tool');
      randBtn.setAttribute('title', 'Random Tool');
    }
    var backBtn = document.querySelector('.mh-back-btn');
    if (backBtn) {
      var hasLabel = !!backBtn.querySelector('.mh-btn-label');
      backBtn.innerHTML = MH_SVG.grid + (hasLabel ? '<span class="mh-btn-label">Tools</span>' : '');
      backBtn.setAttribute('aria-label', 'Browse all 21 tools');
      backBtn.setAttribute('title', 'All 21 Tools');
    }
    var menuToggle = document.getElementById('menuToggle');
    if (menuToggle && !menuToggle.querySelector('svg')) {
      menuToggle.innerHTML = MH_SVG.menu;
    }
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
    document.querySelectorAll('.mh-slider').forEach(function (el) {
      updateSliderFill(el);
      if (!el._mhFillBound) {
        el._mhFillBound = true;
        el.addEventListener('input', function () { updateSliderFill(el); });
        el.addEventListener('change', function () { updateSliderFill(el); });
      }
    });
  }

  /* --- Dates, Favorites, Recent & Activity --- */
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
    if (i === -1) {
      favs.push(id); added = true;
      awardXP('fav:' + id, 5, null, true);
    } else { favs.splice(i, 1); added = false; }
    writeJSON(STORAGE_FAVS, favs);
    toast(added ? ('Saved ' + BY_ID[id].name + ' to Favorites') : ('Removed ' + BY_ID[id].name));
    syncHeroMeta();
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
    var data = getActivity();
    var isNew = data.explored.indexOf(id) === -1;
    recordActivity('tool:' + id);
    if (isNew) awardXP('visit:' + id, 10, null, true);
  }
  function clearRecent() { writeJSON(STORAGE_RECENT, []); toast('Cleared recently used tools'); }

  function getActivity() {
    var d = readJSON(STORAGE_STREAK, { days: {}, explored: [], challenges: [], labs: [], xp: 0, xpLog: [], daily: {} });
    if (!d || typeof d !== 'object') d = {};
    if (!d.days) d.days = {};
    if (!Array.isArray(d.explored)) d.explored = [];
    if (!Array.isArray(d.challenges)) d.challenges = [];
    if (!Array.isArray(d.labs)) d.labs = [];
    if (!Array.isArray(d.xpLog)) d.xpLog = [];
    if (!d.daily) d.daily = {};
    if (typeof d.xp !== 'number') d.xp = d.explored.length * 10 + d.challenges.length * 25;
    return d;
  }

  function ensureTodayBucket(data) {
    var tk = todayKey();
    if (!data.daily[tk]) data.daily[tk] = { tools: [], challenges: 0, labs: 0 };
    return data.daily[tk];
  }

  function recordActivity(tag) {
    var data = getActivity(), today = todayKey();
    data.days[today] = (data.days[today] || 0) + 1;
    var bucket = ensureTodayBucket(data);
    if (tag && tag.indexOf('tool:') === 0) {
      var id = tag.slice(5);
      if (BY_ID[id]) {
        if (data.explored.indexOf(id) === -1) data.explored.push(id);
        if (bucket.tools.indexOf(id) === -1) bucket.tools.push(id);
      }
    }
    if (tag && tag.indexOf('challenge:') === 0) {
      var cid = tag.slice(10);
      if (data.challenges.indexOf(cid) === -1) data.challenges.push(cid);
      bucket.challenges = (bucket.challenges || 0) + 1;
    }
    if (tag && tag.indexOf('lab:') === 0) {
      var lid = tag.slice(4);
      if (data.labs.indexOf(lid) === -1) data.labs.push(lid);
      bucket.labs = (bucket.labs || 0) + 1;
    }
    writeJSON(STORAGE_STREAK, data);
    syncHeroMeta();
    return data;
  }

  function awardXP(key, amount, label, silent) {
    var data = getActivity();
    if (key && data.xpLog.indexOf(key) !== -1) return false;
    if (key) data.xpLog.push(key);
    data.xp = (data.xp || 0) + amount;
    writeJSON(STORAGE_STREAK, data);
    syncHeroMeta();
    if (!silent) {
      toast('+' + amount + ' XP' + (label ? ' · ' + label : ''), 'xp');
    }
    return true;
  }

  function getXP() { return getActivity().xp || 0; }
  function getRank() {
    var xp = getXP(), cur = RANKS[0], next = RANKS[1] || null;
    for (var i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].min) { cur = RANKS[i]; next = RANKS[i + 1] || null; }
    }
    var pct = next ? Math.min(100, Math.round(((xp - cur.min) / (next.min - cur.min)) * 100)) : 100;
    return { title: cur.title, xp: xp, nextMin: next ? next.min : cur.min, pct: pct, isMax: !next };
  }

  function getStreakDays() {
    var days = getActivity().days || {}, cursor = todayKey();
    if (!days[cursor]) { cursor = prevDayKey(cursor); if (!days[cursor]) return 0; }
    var n = 0;
    while (days[cursor]) { n++; cursor = prevDayKey(cursor); }
    return n;
  }

  function getDailyMissions() {
    var data = getActivity();
    var b = data.daily[todayKey()] || { tools: [], challenges: 0, labs: 0 };
    return [
      { id: 'm_tools', title: 'Explore 2 tools today', progress: Math.min(2, (b.tools || []).length), target: 2, xp: 20, done: (b.tools || []).length >= 2 },
      { id: 'm_chal', title: 'Solve 1 challenge or quiz', progress: Math.min(1, b.challenges || 0), target: 1, xp: 25, done: (b.challenges || 0) >= 1 },
      { id: 'm_lab', title: 'Complete 1 interactive experiment', progress: Math.min(1, b.labs || 0), target: 1, xp: 25, done: (b.labs || 0) >= 1 }
    ];
  }

  function getAchievements() {
    var a = getActivity(), f = getFavorites(), st = getStreakDays(), xp = getXP();
    return [
      { id: 'first', label: 'First Step', desc: 'Open any tool', icon: 'fa-compass', unlocked: a.explored.length >= 1 },
      { id: 'five', label: 'Explorer', desc: 'Try 5 different tools', icon: 'fa-rocket', unlocked: a.explored.length >= 5 },
      { id: 'ten', label: 'Lab Scholar', desc: 'Try 10 different tools', icon: 'fa-flask', unlocked: a.explored.length >= 10 },
      { id: 'all21', label: 'Master of 21', desc: 'Visit all 21 tools', icon: 'fa-crown', unlocked: a.explored.length >= 21 },
      { id: 'fav', label: 'Curator', desc: 'Save a favorite tool', icon: 'fa-heart', unlocked: f.length >= 1 },
      { id: 'quiz', label: 'Problem Solver', desc: 'Solve a challenge', icon: 'fa-trophy', unlocked: a.challenges.length >= 1 },
      { id: 'lab3', label: 'Experimenter', desc: 'Complete 3 tool labs', icon: 'fa-atom', unlocked: a.labs.length >= 3 },
      { id: 'streak3', label: 'Momentum', desc: 'Reach a 3-day streak', icon: 'fa-fire', unlocked: st >= 3 },
      { id: 'xp200', label: 'Rising Star', desc: 'Earn 200 real XP', icon: 'fa-star', unlocked: xp >= 200 },
      { id: 'streak7', label: 'Dedicated', desc: 'Reach a 7-day streak', icon: 'fa-medal', unlocked: st >= 7 }
    ];
  }

  function getRecommendation(excludeId) {
    var explored = getActivity().explored;
    var cur = BY_ID[excludeId];
    var pool = cur && cur.related ? cur.related.map(function (id) { return BY_ID[id]; }).filter(Boolean) : CATALOG;
    var unvisited = pool.filter(function (t) { return explored.indexOf(t.id) === -1 && t.id !== excludeId; });
    if (unvisited.length) return unvisited[0];
    var anyNew = CATALOG.filter(function (t) { return explored.indexOf(t.id) === -1 && t.id !== excludeId; });
    if (anyNew.length) return anyNew[Math.floor(Date.now() / 60000) % anyNew.length];
    return pool[0] || CATALOG[0];
  }

  function saveExperiment(toolId, note) {
    var all = readJSON(STORAGE_NOTES, {});
    all[toolId] = { note: note, savedAt: Date.now() };
    writeJSON(STORAGE_NOTES, all);
  }
  function getExperiment(toolId) {
    var all = readJSON(STORAGE_NOTES, {});
    return all[toolId] || null;
  }

  function resetAllLocalData() {
    try {
      localStorage.removeItem(STORAGE_FAVS);
      localStorage.removeItem(STORAGE_RECENT);
      localStorage.removeItem(STORAGE_STREAK);
      localStorage.removeItem(STORAGE_NOTES);
    } catch (_e) {}
    syncHeroMeta();
    toast('Local progress & history cleared');
  }

  /* --- UI Helpers --- */
  var toastEl = null, toastTimer = null;
  function toast(msg, kind) {
    if (!document.body) return;
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'mh-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.className = 'mh-toast' + (kind === 'xp' ? ' xp' : '');
    toastEl.innerHTML = (kind === 'xp' ? MH_SVG.sparkles : MH_SVG.check) + ' <span>' + escapeHtml(msg) + '</span>';
    void toastEl.offsetWidth;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { if (toastEl) toastEl.classList.remove('show'); }, 2400);
  }

  function celebrate(originEl) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var wrap = document.createElement('div');
    wrap.className = 'mh-confetti-wrap';
    var rect = originEl && originEl.getBoundingClientRect ? originEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
    var ox = rect.left + rect.width / 2;
    var oy = rect.top + rect.height / 2;
    var colors = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#f43f5e', '#a855f7'];
    for (var i = 0; i < 20; i++) {
      var dot = document.createElement('span');
      dot.className = 'mh-confetti-dot';
      var angle = (Math.PI * 2 * i) / 20 + (Math.random() - 0.5) * 0.3;
      var dist = 55 + Math.random() * 110;
      dot.style.left = ox + 'px';
      dot.style.top = oy + 'px';
      dot.style.background = colors[i % colors.length];
      dot.style.setProperty('--dx', Math.round(Math.cos(angle) * dist) + 'px');
      dot.style.setProperty('--dy', Math.round(Math.sin(angle) * dist - 30) + 'px');
      dot.style.setProperty('--rot', Math.round((Math.random() - 0.5) * 540) + 'deg');
      wrap.appendChild(dot);
    }
    document.body.appendChild(wrap);
    setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }, 950);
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

  /* --- Reusable Interactive Challenge Card --- */
  function mountChallenge(container, cfg) {
    if (!container || !cfg || !cfg.questions || !cfg.questions.length) return;
    var idx = 0;
    function render() {
      var q = cfg.questions[idx % cfg.questions.length];
      var cid = (cfg.id || 'tool') + ':' + idx;
      container.innerHTML =
        '<div class="mh-challenge-card">' +
        '  <div class="mh-lab-head">' +
        '    <span class="mh-lab-title">' + MH_SVG.trophy + ' ' + escapeHtml(cfg.title || 'Quick Concept Challenge') + '</span>' +
        '    <div style="display:flex;align-items:center;gap:8px">' +
        '      <span class="mh-lab-badge">+25 XP</span>' +
        '      <button type="button" class="mh-btn mh-btn-ghost mh-btn-sm" data-ch-next>Next Question</button>' +
        '    </div>' +
        '  </div>' +
        '  <div style="font-weight:650;font-size:.96rem;color:var(--text-900);line-height:1.45">' + escapeHtml(q.q) + '</div>' +
        '  <div class="mh-challenge-opts">' +
        q.opts.map(function (o, i) { return '<button type="button" class="mh-ch-opt" data-ch-i="' + i + '">' + escapeHtml(o) + '</button>'; }).join('') +
        '  </div>' +
        '  <div data-ch-fb style="display:none;margin-top:11px"></div>' +
        '</div>';
      var fb = container.querySelector('[data-ch-fb]');
      container.querySelector('[data-ch-next]').addEventListener('click', function () {
        idx = (idx + 1) % cfg.questions.length;
        render();
      });
      container.querySelectorAll('[data-ch-i]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var pick = Number(btn.getAttribute('data-ch-i'));
          var ok = pick === q.ans;
          container.querySelectorAll('[data-ch-i]').forEach(function (b, j) {
            b.disabled = true;
            if (j === q.ans) b.classList.add('correct');
            else if (j === pick) b.classList.add('wrong');
          });
          fb.style.display = 'block';
          fb.innerHTML = '<div class="mh-alert ' + (ok ? 'mh-alert-ok' : 'mh-alert-err') + '">' +
            '<div><strong>' + (ok ? 'Spot on!' : 'Good try —') + '</strong> ' + escapeHtml(q.exp) + '</div></div>';
          if (ok) {
            celebrate(btn);
            recordActivity('challenge:' + cid);
            awardXP('chal:' + cid, 25, 'Challenge solved!');
          }
        });
      });
    }
    render();
  }

  /* --- Sync Hero XP/Streak Pill --- */
  function syncHeroMeta() {
    var pill = document.getElementById('mhHeroMeta');
    if (!pill) return;
    var r = getRank(), st = getStreakDays(), act = getActivity();
    pill.innerHTML =
      '<span class="mh-meta-pill">' + MH_SVG.sparkles + ' <strong>' + r.xp + ' XP</strong> · ' + escapeHtml(r.title) + '</span>' +
      '<span class="mh-meta-pill">' + MH_SVG.flame + ' <strong>' + st + 'd</strong> streak</span>' +
      '<span class="mh-meta-pill">' + MH_SVG.compass + ' <strong>' + act.explored.length + '/21</strong> explored</span>';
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
        card.style.transform = 'perspective(760px) rotateY(' + (px * 5.5).toFixed(2) + 'deg) rotateX(' + (-py * 5.5).toFixed(2) + 'deg) translateY(-4px)';
      });
      card.addEventListener('pointerleave', function () { card.style.transform = ''; });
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
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  /* --- Init Tool Page --- */
  function initToolPage(toolId) {
    syncYear();
    initSliders();
    var tool = BY_ID[toolId];
    if (!tool) return;
    recordVisit(toolId);

    // Ensure theme toggle button exists in nav with guaranteed inline SVG
    var actions = document.querySelector('.mh-nav-actions');
    if (actions && !actions.querySelector('[data-theme-toggle]')) {
      var tBtn = document.createElement('button');
      tBtn.type = 'button';
      tBtn.className = 'mh-icon-btn';
      tBtn.setAttribute('data-theme-toggle', '1');
      tBtn.innerHTML = getTheme() === 'dark' ? MH_SVG.sun : MH_SVG.moon;
      actions.insertBefore(tBtn, actions.firstChild);
    }

    // Wire Favorite with guaranteed inline SVG
    var favBtn = document.getElementById('mhFavBtn');
    if (favBtn) {
      var syncFav = function () {
        var f = isFavorite(toolId);
        favBtn.classList.toggle('is-fav', f);
        favBtn.setAttribute('aria-pressed', f ? 'true' : 'false');
        favBtn.setAttribute('aria-label', f ? 'Remove from favorites' : 'Save tool to favorites');
        favBtn.setAttribute('title', f ? 'Saved in Favorites' : 'Save to Favorites');
        favBtn.innerHTML = (f ? MH_SVG.heartFill : MH_SVG.heart) + '<span class="mh-btn-label">' + (f ? 'Saved' : 'Save') + '</span>';
      };
      syncFav();
      favBtn.addEventListener('click', function () {
        var added = toggleFavorite(toolId);
        if (added) celebrate(favBtn);
        syncFav();
      });
    }

    var randBtn = document.getElementById('mhRandomBtn');
    if (randBtn) randBtn.addEventListener('click', function () { openRandomTool(toolId); });

    upgradeNavIcons();
    applyTheme(getTheme());

    // Zero-WebGL domain hero enhancement + live XP/streak pill
    var hero = document.querySelector('.mh-tool-hero');
    if (hero) {
      hero.setAttribute('data-domain', toolId);
      var heroInner = hero.querySelector('.mh-tool-hero-inner');
      if (heroInner && !document.getElementById('mhHeroMeta')) {
        var meta = document.createElement('div');
        meta.id = 'mhHeroMeta';
        meta.className = 'mh-hero-meta';
        meta.setAttribute('aria-label', 'Your local learning progress');
        heroInner.appendChild(meta);
        syncHeroMeta();
      }
    }

    // Smart Discover Next banner before Related Tools
    var relSection = document.querySelector('.mh-related');
    if (relSection && !document.getElementById('mhDiscoverBar')) {
      var rec = getRecommendation(toolId);
      if (rec) {
        var bar = document.createElement('div');
        bar.id = 'mhDiscoverBar';
        bar.className = 'mh-discover-bar';
        bar.innerHTML =
          '<div>' +
          '  <strong style="font-size:.9rem;color:var(--text-900);display:inline-flex;align-items:center;gap:6px">' + MH_SVG.compass + ' Discover Next: ' + escapeHtml(rec.name) + '</strong>' +
          '  <p>' + escapeHtml(rec.desc) + '</p>' +
          '</div>' +
          '<a href="' + rec.href + '" class="mh-btn mh-btn-primary mh-btn-sm">Try ' + escapeHtml(rec.name) + ' ' + MH_SVG.arrowRight + '</a>';
        relSection.parentNode.insertBefore(bar, relSection);
      }
    }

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
    setTimeout(initSliders, 120);
  }

  window.MathHub = {
    SVG: MH_SVG,
    CATALOG: CATALOG, BY_ID: BY_ID,
    todayKey: todayKey, getTheme: getTheme, applyTheme: applyTheme, toggleTheme: toggleTheme,
    upgradeNavIcons: upgradeNavIcons,
    getFavorites: getFavorites, isFavorite: isFavorite, toggleFavorite: toggleFavorite,
    getRecent: getRecent, recordVisit: recordVisit, clearRecent: clearRecent,
    getActivity: getActivity, recordActivity: recordActivity,
    awardXP: awardXP, getXP: getXP, getRank: getRank, getStreakDays: getStreakDays,
    getDailyMissions: getDailyMissions, getAchievements: getAchievements,
    getRecommendation: getRecommendation,
    saveExperiment: saveExperiment, getExperiment: getExperiment,
    resetAllLocalData: resetAllLocalData,
    mountChallenge: mountChallenge, celebrate: celebrate, syncHeroMeta: syncHeroMeta,
    copyText: copyText, toast: toast, openRandomTool: openRandomTool,
    syncYear: syncYear, initToolPage: initToolPage, initTiltCards: initTiltCards,
    initSliders: initSliders, updateSliderFill: updateSliderFill,
    initReveals: initReveals, popEl: popEl, escapeHtml: escapeHtml
  };

  function initRipples() {
    if (window._mhRipplesBound) return;
    window._mhRipplesBound = true;
    var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (rm) return;
    document.addEventListener('pointerdown', function (e) {
      var btn = e.target.closest('button, .mh-btn, .mh-chip, .mh-tab, .mh-icon-btn, .mh-back-btn, .morph-pill, .cat-chip, .fx-btn, .pal-dot, .quiz-opt, .mh-ch-opt');
      if (!btn) return;
      var dot = document.createElement('span');
      dot.className = 'mh-ripple';
      dot.style.left = e.clientX + 'px';
      dot.style.top = e.clientY + 'px';
      document.body.appendChild(dot);
      setTimeout(function () { if (dot.parentNode) dot.parentNode.removeChild(dot); }, 580);
    }, { passive: true });
  }

  function boot() {
    syncYear();
    upgradeNavIcons();
    applyTheme(getTheme());
    initSliders();
    initReveals();
    initRipples();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
