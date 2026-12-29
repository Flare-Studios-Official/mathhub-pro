/* =====================================================================
   MathHub Pro — Shared Interactive Platform JS
   Single catalog, favorites, recent tools, streak, copy/toast, auto-year
   Zero external dependencies. Graceful localStorage fallbacks.
   ===================================================================== */
(function () {
  'use strict';

  var STORAGE_FAVS = 'mh_favorites_v1';
  var STORAGE_RECENT = 'mh_recent_v1';
  var STORAGE_STREAK = 'mh_activity_v1';

  var CATALOG = [
    { id: 'solver', name: 'AI Math Solver', href: 'solver.html', icon: 'fas fa-robot', cat: 'mathematics', catLabel: 'Mathematics', badge: 'AI', desc: 'Type or upload a math problem for instant step-by-step solutions.', related: ['quadratic', 'calculus', 'trig', 'cheat'] },
    { id: 'ncert', name: 'NCERT Hub', href: 'ncert.html', icon: 'fas fa-book-open', cat: 'study', catLabel: 'Study resources', badge: 'Class 1–12', desc: 'Direct access to NCERT textbooks and solutions for the syllabus.', related: ['pyq', 'cheat', 'timetable', 'solver'] },
    { id: 'gst', name: 'GST Calculator', href: 'gst.html', icon: 'fas fa-receipt', cat: 'finance', catLabel: 'Finance', badge: 'Tax Slabs', desc: 'Inclusive & exclusive GST with CGST, SGST, and IGST breakdowns.', related: ['percentage', 'compound', 'age', 'unit'] },
    { id: 'age', name: 'Age Calculator', href: 'age.html', icon: 'fas fa-calendar-check', cat: 'calculators', catLabel: 'Calculators', badge: '', desc: 'Exact age in years, months, and days with birthday countdown.', related: ['bmi', 'percentage', 'timetable', 'speed'] },
    { id: 'bmi', name: 'BMI Calculator', href: 'bmi.html', icon: 'fas fa-heartbeat', cat: 'calculators', catLabel: 'Calculators', badge: '', desc: 'Check Body Mass Index and healthy weight range for Indian standards.', related: ['age', 'percentage', 'unit', 'speed'] },
    { id: 'percentage', name: 'Percentage Calculator', href: 'percentage.html', icon: 'fas fa-percent', cat: 'calculators', catLabel: 'Calculators', badge: '', desc: 'Find X% of Y, percentage changes, exam marks, and discounts.', related: ['gst', 'compound', 'probability', 'age'] },
    { id: 'unit', name: 'Unit Converter', href: 'unit.html', icon: 'fas fa-ruler-combined', cat: 'calculators', catLabel: 'Calculators', badge: '', desc: 'Convert length, weight, temperature, area, speed, and data units.', related: ['speed', 'physics', 'bmi', 'percentage'] },
    { id: 'trig', name: 'Trigonometry', href: 'trig.html', icon: 'fas fa-drafting-compass', cat: 'mathematics', catLabel: 'Mathematics', badge: '', desc: 'Explore sin, cos, tan, cosec, sec, and cot with a live unit circle.', related: ['graphs', 'calculus', 'quadratic', 'cheat'] },
    { id: 'calculus', name: 'Calculus Hub', href: 'calculus.html', icon: 'fas fa-infinity', cat: 'mathematics', catLabel: 'Mathematics', badge: '', desc: 'Compute derivatives & integrals with live polynomial graphs.', related: ['graphs', 'trig', 'quadratic', 'solver'] },
    { id: 'matrix', name: 'Matrix Engine', href: 'matrix.html', icon: 'fas fa-border-all', cat: 'mathematics', catLabel: 'Mathematics', badge: '', desc: 'Calculate determinants, transposes, inverses, sums, and products.', related: ['quadratic', 'calculus', 'binary', 'solver'] },
    { id: 'probability', name: 'Probability Calculator', href: 'probability.html', icon: 'fas fa-dice', cat: 'mathematics', catLabel: 'Mathematics', badge: '', desc: 'Calculate event odds and test live coin & dice simulations.', related: ['percentage', 'graphs', 'cheat', 'matrix'] },
    { id: 'quadratic', name: 'Quadratic Solver', href: 'quadratic.html', icon: 'fas fa-square-root-variable', cat: 'mathematics', catLabel: 'Mathematics', badge: '', desc: 'Find real & complex roots, discriminant, and live parabola graph.', related: ['graphs', 'calculus', 'solver', 'cheat'] },
    { id: 'physics', name: "Ohm's Law", href: 'physics.html', icon: 'fas fa-bolt', cat: 'science', catLabel: 'Science', badge: '', desc: 'Interactive Voltage, Current, Resistance, Power & circuit simulator.', related: ['speed', 'unit', 'binary', 'cheat'] },
    { id: 'binary', name: 'Binary Logic', href: 'binary.html', icon: 'fas fa-microchip', cat: 'science', catLabel: 'Science', badge: '', desc: 'Binary arithmetic, bit toggles, and Boolean logic truth tables.', related: ['base', 'physics', 'matrix', 'unit'] },
    { id: 'base', name: 'Base Switcher', href: 'base.html', icon: 'fas fa-code', cat: 'science', catLabel: 'Science', badge: '', desc: 'Convert live between Binary, Decimal, Octal, and Hexadecimal.', related: ['binary', 'unit', 'physics', 'speed'] },
    { id: 'speed', name: 'Speed Calculator', href: 'speed.html', icon: 'fas fa-tachometer-alt', cat: 'science', catLabel: 'Science', badge: '', desc: 'Solve speed, distance, or time with live motion visualization.', related: ['unit', 'physics', 'graphs', 'percentage'] },
    { id: 'compound', name: 'Compound Interest', href: 'compound.html', icon: 'fas fa-chart-line', cat: 'finance', catLabel: 'Finance', badge: '', desc: 'Project lump-sum & SIP wealth growth with interactive charts.', related: ['gst', 'percentage', 'graphs', 'age'] },
    { id: 'cheat', name: 'Formula Cheat Sheet', href: 'cheat.html', icon: 'fas fa-file-alt', cat: 'study', catLabel: 'Study resources', badge: '', desc: 'Searchable CBSE Class 8–12 formulas with copy & save buttons.', related: ['pyq', 'ncert', 'quadratic', 'trig'] },
    { id: 'pyq', name: 'Previous Year Papers', href: 'pyq.html', icon: 'fas fa-archive', cat: 'study', catLabel: 'Study resources', badge: 'CBSE', desc: 'Filterable CBSE Class 10 & 12 board papers and exam checklist.', related: ['ncert', 'cheat', 'timetable', 'solver'] },
    { id: 'graphs', name: 'Graph Plotter', href: 'graphs.html', icon: 'fas fa-chart-area', cat: 'mathematics', catLabel: 'Mathematics', badge: '', desc: 'Plot algebraic & trig functions with zoom, pan, and trace.', related: ['quadratic', 'calculus', 'trig', 'probability'] },
    { id: 'timetable', name: 'Study Timer', href: 'timetable.html', icon: 'fas fa-clock', cat: 'study', catLabel: 'Study resources', badge: 'Pomodoro', desc: 'Pomodoro focus ring, custom intervals, tasks & daily session log.', related: ['pyq', 'ncert', 'cheat', 'age'] }
  ];

  var BY_ID = {};
  CATALOG.forEach(function (t) { BY_ID[t.id] = t; });

  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_e) {
      return fallback;
    }
  }

  function writeJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (_e) {
      return false;
    }
  }

  function todayKey() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function prevDayKey(key) {
    var parts = key.split('-').map(Number);
    var d = new Date(parts[0], parts[1] - 1, parts[2]);
    d.setDate(d.getDate() - 1);
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  /* --- Favorites --- */
  function getFavorites() {
    var list = readJSON(STORAGE_FAVS, []);
    return Array.isArray(list) ? list.filter(function (id) { return !!BY_ID[id]; }) : [];
  }

  function isFavorite(id) {
    return getFavorites().indexOf(id) !== -1;
  }

  function toggleFavorite(id) {
    if (!BY_ID[id]) return false;
    var favs = getFavorites();
    var idx = favs.indexOf(id);
    var added;
    if (idx === -1) {
      favs.push(id);
      added = true;
    } else {
      favs.splice(idx, 1);
      added = false;
    }
    writeJSON(STORAGE_FAVS, favs);
    toast(added ? ('Saved ' + BY_ID[id].name + ' to Favorites') : ('Removed ' + BY_ID[id].name + ' from Favorites'));
    return added;
  }

  /* --- Recent tools --- */
  function getRecent() {
    var list = readJSON(STORAGE_RECENT, []);
    return Array.isArray(list) ? list.filter(function (id) { return !!BY_ID[id]; }) : [];
  }

  function recordVisit(id) {
    if (!BY_ID[id]) return;
    var recent = getRecent().filter(function (x) { return x !== id; });
    recent.unshift(id);
    if (recent.length > 8) recent = recent.slice(0, 8);
    writeJSON(STORAGE_RECENT, recent);
    recordActivity('tool:' + id);
  }

  function clearRecent() {
    writeJSON(STORAGE_RECENT, []);
    toast('Cleared recently used tools');
  }

  /* --- Real Local Activity & Streak --- */
  function getActivity() {
    var data = readJSON(STORAGE_STREAK, { days: {}, explored: [], challenges: [] });
    if (!data || typeof data !== 'object') data = { days: {}, explored: [], challenges: [] };
    if (!data.days) data.days = {};
    if (!Array.isArray(data.explored)) data.explored = [];
    if (!Array.isArray(data.challenges)) data.challenges = [];
    return data;
  }

  function recordActivity(tag) {
    var data = getActivity();
    var today = todayKey();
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
    var days = getActivity().days || {};
    var cursor = todayKey();
    if (!days[cursor]) {
      cursor = prevDayKey(cursor);
      if (!days[cursor]) return 0;
    }
    var streak = 0;
    while (days[cursor]) {
      streak += 1;
      cursor = prevDayKey(cursor);
    }
    return streak;
  }

  function resetAllLocalData() {
    try {
      localStorage.removeItem(STORAGE_FAVS);
      localStorage.removeItem(STORAGE_RECENT);
      localStorage.removeItem(STORAGE_STREAK);
    } catch (_e) { /* ignore */ }
    toast('Local progress & history cleared');
  }

  /* --- Toast Notification --- */
  var toastEl = null;
  var toastTimer = null;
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
    toastTimer = setTimeout(function () {
      if (toastEl) toastEl.classList.remove('show');
    }, 2300);
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* --- Copy helper --- */
  function copyText(text, label) {
    var msg = label || 'Copied to clipboard';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast(msg);
      }).catch(function () {
        fallbackCopy(text, msg);
      });
    } else {
      fallbackCopy(text, msg);
    }
  }

  function fallbackCopy(text, msg) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      toast(msg);
    } catch (_e) {
      toast('Copy failed — please copy manually');
    }
    document.body.removeChild(ta);
  }

  /* --- Random Tool --- */
  function openRandomTool(excludeId) {
    var pool = CATALOG.filter(function (t) { return t.id !== excludeId; });
    if (!pool.length) pool = CATALOG;
    var pick = pool[Math.floor(Math.random() * pool.length)];
    window.location.href = pick.href;
  }

  /* --- Update Dynamic Year --- */
  function syncYear() {
    var y = String(new Date().getFullYear());
    document.querySelectorAll('.current-year').forEach(function (el) {
      el.textContent = y;
    });
  }

  /* --- Initialize Tool Page Chrome --- */
  function initToolPage(toolId) {
    syncYear();
    var tool = BY_ID[toolId];
    if (!tool) return;
    recordVisit(toolId);

    // Wire Favorite button
    var favBtn = document.getElementById('mhFavBtn');
    if (favBtn) {
      var updateFavUI = function () {
        var fav = isFavorite(toolId);
        favBtn.classList.toggle('is-fav', fav);
        favBtn.setAttribute('aria-pressed', fav ? 'true' : 'false');
        var ico = favBtn.querySelector('i');
        if (ico) ico.className = fav ? 'fas fa-heart' : 'far fa-heart';
        var lbl = favBtn.querySelector('.mh-btn-label');
        if (lbl) lbl.textContent = fav ? 'Saved' : 'Save';
      };
      updateFavUI();
      favBtn.addEventListener('click', function () {
        toggleFavorite(toolId);
        updateFavUI();
      });
    }

    // Wire Random button
    var randBtn = document.getElementById('mhRandomBtn');
    if (randBtn) {
      randBtn.addEventListener('click', function () { openRandomTool(toolId); });
    }

    // Render Related Tools
    var relContainer = document.getElementById('mhRelatedGrid');
    if (relContainer) {
      var relIds = (tool.related || []).slice(0, 4);
      relContainer.innerHTML = relIds.map(function (rid) {
        var rt = BY_ID[rid];
        if (!rt) return '';
        return '<a href="' + rt.href + '" class="mh-rel-card cat-' + rt.cat + '">' +
          '<span class="mh-rel-ico" aria-hidden="true"><i class="' + rt.icon + '"></i></span>' +
          '<h3>' + escapeHtml(rt.name) + '</h3>' +
          '<p>' + escapeHtml(rt.desc) + '</p>' +
          '</a>';
      }).join('');
    }
  }

  /* --- Render Reusable Number Animation --- */
  function popEl(el) {
    if (!el) return;
    el.classList.remove('mh-pop');
    void el.offsetWidth;
    el.classList.add('mh-pop');
  }

  window.MathHub = {
    CATALOG: CATALOG,
    BY_ID: BY_ID,
    todayKey: todayKey,
    getFavorites: getFavorites,
    isFavorite: isFavorite,
    toggleFavorite: toggleFavorite,
    getRecent: getRecent,
    recordVisit: recordVisit,
    clearRecent: clearRecent,
    getActivity: getActivity,
    recordActivity: recordActivity,
    getStreakDays: getStreakDays,
    resetAllLocalData: resetAllLocalData,
    copyText: copyText,
    toast: toast,
    openRandomTool: openRandomTool,
    syncYear: syncYear,
    initToolPage: initToolPage,
    popEl: popEl,
    escapeHtml: escapeHtml
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncYear);
  } else {
    syncYear();
  }
})();
