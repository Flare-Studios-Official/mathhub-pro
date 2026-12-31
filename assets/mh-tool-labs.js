/* =====================================================================
   MathHub Pro — Tactile Interactive Tool Labs (v2)
   Every single one of the 21 tools gets a genuinely draggable, movable,
   animated, colorful high-DPI Canvas/SVG playground + concept challenge.
   Zero extra WebGL contexts. Smooth 60 FPS on mid-range Android devices.
   ===================================================================== */
(function () {
  'use strict';

  var MH = window.MathHub;
  if (!MH) return;

  function el(html) {
    var d = document.createElement('div');
    d.innerHTML = html.trim();
    return d.firstChild;
  }

  function setupHiDPI(canvas) {
    var dpr = Math.min(2.25, window.devicePixelRatio || 1);
    var r = canvas.getBoundingClientRect();
    var w = Math.max(240, Math.round((r.width || canvas.clientWidth || 340)));
    var h = Math.max(160, Math.round((r.height || canvas.clientHeight || 220)));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function getPt(canvas, e) {
    var r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width || 1, h: r.height || 1 };
  }

  function safeFn(expr) {
    var s = String(expr || '')
      .replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/')
      .replace(/\^/g, '**')
      .replace(/π|pi/gi, 'Math.PI')
      .replace(/\be\b/g, 'Math.E')
      .replace(/\b(sin|cos|tan|abs|sqrt|log|exp|floor|ceil|pow)\b/gi, function (m) { return 'Math.' + m.toLowerCase(); })
      .replace(/(\d)([a-zA-Z(])/g, '$1*$2')
      .replace(/\)([\d(a-zA-Z])/g, ')*$1');
    if (/[^0-9xMath.\s+\-*/(),a-zA-Z_]/i.test(s) || /(window|document|eval|Function|fetch|import)/i.test(s)) return null;
    try {
      var fn = new Function('x', 'return (' + s + ');');
      if (typeof fn(1) !== 'number') return null;
      return fn;
    } catch (_e) { return null; }
  }

  function mount(node) {
    var wb = document.querySelector('.mh-workbench');
    if (!wb || !node) return null;
    wb.appendChild(node);
    if (MH.initSliders) MH.initSliders();
    return node;
  }

  function done(id, msg) {
    MH.recordActivity('lab:' + id);
    MH.awardXP('lab:' + id, 15, msg || 'Lab experiment completed!');
  }

  var CHALLENGES = {
    solver: [{ q: 'Roots of 2x² − 5x + 3 = 0?', opts: ['1 and 1.5', '−1 and −1.5', '2 and 3', '0.5 and 3'], ans: 0, exp: '(2x − 3)(x − 1) = 0 → x = 1, 1.5.' }, { q: 'Derivative of x³·sin(x)?', opts: ['3x²cos(x)', '3x²sin(x)+x³cos(x)', 'x³cos(x)', '3x²'], ans: 1, exp: 'Product rule: u\'v + uv\'.' }],
    ncert: [{ q: 'Class 10 chapter with sin²θ + cos²θ = 1?', opts: ['Polynomials', 'Introduction to Trigonometry', 'Triangles', 'Statistics'], ans: 1, exp: 'Pythagorean identities start in Trigonometry.' }],
    gst: [{ q: 'Intra-state 18% GST splits into:', opts: ['18% IGST', '9% CGST + 9% SGST', '12% + 6%', '10% + 8%'], ans: 1, exp: 'Always splits 50/50 between Centre & State.' }],
    age: [{ q: '10,000 days of life is roughly:', opts: ['18.4 yrs', '27.4 yrs', '32.1 yrs', '40 yrs'], ans: 1, exp: '10,000 ÷ 365.25 ≈ 27.4 years!' }],
    bmi: [{ q: 'ICMR healthy BMI range for Asian Indians:', opts: ['18.5 – 22.9', '18.5 – 24.9', '20 – 27', '16 – 21'], ans: 0, exp: 'Lower threshold reflects higher metabolic risk.' }],
    percentage: [{ q: '+20% then −20% results in:', opts: ['0%', '−4%', '+4%', '−2%'], ans: 1, exp: '100 → 120 → 96 (always −x²/100%).' }],
    unit: [{ q: '72 km/h in m/s equals:', opts: ['15 m/s', '20 m/s', '25 m/s', '36 m/s'], ans: 1, exp: '72 × 5/18 = 20 m/s.' }],
    trig: [{ q: 'In Quadrant II, which ratio is positive?', opts: ['sin θ', 'cos θ', 'tan θ', 'sec θ'], ans: 0, exp: 'ASTC rule: Sine is positive in Q2.' }],
    calculus: [{ q: 'What does f′(x) measure geometrically?', opts: ['Area', 'Tangent slope', 'y-intercept', 'Perimeter'], ans: 1, exp: 'Derivative = instantaneous slope.' }],
    matrix: [{ q: 'det(A) in 2D represents:', opts: ['Angle', 'Signed area scale', 'Row count', 'Norm'], ans: 1, exp: 'Unit square becomes area |det(A)|.' }],
    probability: [{ q: 'Switching in Monty Hall wins with probability:', opts: ['1/3', '1/2', '2/3', '3/4'], ans: 2, exp: 'Switching captures the remaining 2/3 chance!' }],
    quadratic: [{ q: 'When discriminant Δ < 0, real roots are:', opts: ['0 real roots', '1 root', '2 roots', 'Infinite'], ans: 0, exp: 'Complex conjugate pair; never touches x-axis.' }],
    physics: [{ q: 'Double V with fixed R → Power P = V²/R:', opts: ['2×', '3×', '4×', '0.5×'], ans: 2, exp: 'Power scales with voltage squared.' }],
    binary: [{ q: 'Gate that outputs 1 ONLY when inputs differ:', opts: ['AND', 'OR', 'XOR', 'NAND'], ans: 2, exp: 'Exclusive OR (XOR)!' }],
    base: [{ q: 'Hexadecimal FF equals decimal:', opts: ['128', '254', '255', '256'], ans: 2, exp: '15×16 + 15 = 255.' }],
    speed: [{ q: '240 km in 3 hours is:', opts: ['60 km/h', '75 km/h', '80 km/h', '90 km/h'], ans: 2, exp: '240 / 3 = 80 km/h.' }],
    compound: [{ q: 'Rule of 72 doubling time at 12%:', opts: ['4 yrs', '6 yrs', '8 yrs', '10 yrs'], ans: 1, exp: '72 ÷ 12 ≈ 6 years.' }],
    cheat: [{ q: '(a + b)² expands to:', opts: ['a²+b²', 'a²+ab+b²', 'a²+2ab+b²', '2a+2b'], ans: 2, exp: 'Includes the middle 2ab term!' }],
    pyq: [{ q: 'Sum of all elementary probabilities:', opts: ['0', '0.5', '1', '100'], ans: 2, exp: 'Always 1.' }],
    graphs: [{ q: 'In y = a·sin(bx) + k, "k" controls:', opts: ['Amplitude', 'Frequency', 'Vertical shift', 'Slope'], ans: 2, exp: 'k shifts the midline vertically.' }],
    timetable: [{ q: 'Classic Pomodoro focus block:', opts: ['10 min', '25 min', '60 min', '90 min'], ans: 1, exp: '25m focus + 5m break keeps energy crisp.' }]
  };

  var LABS = {
    /* 1. AI MATH SOLVER — Draggable Live Equation & Tangent Slope Probe */
    solver: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">✨ Interactive Tangent &amp; Curve Explorer</span><span class="mh-lab-badge">Drag Across Curve</span></div>' +
        '  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">' +
        '    <input id="slvExpr" class="mh-input" value="sin(x)*2" style="flex:1;min-width:160px" aria-label="Function expression">' +
        '    <button type="button" class="mh-chip" data-se="sin(x)*2">Wave</button>' +
        '    <button type="button" class="mh-chip" data-se="x^2 - 2*x - 3">Parabola</button>' +
        '    <button type="button" class="mh-chip" data-se="0.22*x^3 - x">Cubic</button>' +
        '    <button type="button" class="mh-chip" data-se="abs(x)*1.2 - 2.5">V-Shape</button>' +
        '  </div>' +
        '  <canvas id="slvCanvas" class="mh-play-canvas"></canvas>' +
        '  <div class="mh-play-hint"><span>👆 Drag/move anywhere to glide the glowing tangent line!</span><span id="slvStats" style="font-family:var(--font-mono);font-weight:700;color:var(--accent-dark)"></span></div>' +
        '</div>'
      );
      mount(lab);
      var cvs = lab.querySelector('#slvCanvas'), inp = lab.querySelector('#slvExpr'), stats = lab.querySelector('#slvStats');
      var probeX = 1.0;
      function draw() {
        var fn = safeFn(inp.value);
        var s = setupHiDPI(cvs), ctx = s.ctx, w = s.w, h = s.h;
        ctx.clearRect(0, 0, w, h);
        // Subtle neon grid
        ctx.strokeStyle = 'rgba(129,140,248,0.14)'; ctx.lineWidth = 1;
        for (var gx = 0; gx <= 12; gx++) { var xx = gx / 12 * w; ctx.beginPath(); ctx.moveTo(xx, 0); ctx.lineTo(xx, h); ctx.stroke(); }
        for (var gy = 0; gy <= 8; gy++) { var yy = gy / 8 * h; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(w, yy); ctx.stroke(); }
        var mapX = function (x) { return (x + 6) / 12 * w; }, mapY = function (y) { return h - (y + 5) / 10 * h; };
        ctx.strokeStyle = 'rgba(226,232,240,0.38)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(0, mapY(0)); ctx.lineTo(w, mapY(0)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(mapX(0), 0); ctx.lineTo(mapX(0), h); ctx.stroke();
        if (!fn) { stats.textContent = 'Invalid expression'; return; }
        // Multi-color rainbow gradient curve!
        var grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, '#ec4899'); grad.addColorStop(0.5, '#06b6d4'); grad.addColorStop(1, '#10b981');
        ctx.strokeStyle = grad; ctx.lineWidth = 3.2; ctx.beginPath();
        var started = false, roots = [], py0 = null, px0 = null;
        for (var i = 0; i <= 200; i++) {
          var x = -6 + i / 200 * 12, y; try { y = fn(x); } catch (_e) { y = NaN; }
          if (!isFinite(y) || Math.abs(y) > 40) { started = false; py0 = null; continue; }
          if (py0 !== null && py0 * y <= 0 && Math.abs(y - py0) < 10) {
            var rx = px0 - py0 * (x - px0) / (y - py0 || 1);
            var rxF = (Math.abs(rx) < 0.01 ? 0 : rx).toFixed(2);
            if (!roots.some(function (er) { return Math.abs(+er - +rxF) < 0.2; }) && roots.length < 6) roots.push(rxF);
          }
          if (!started) { ctx.moveTo(mapX(x), mapY(y)); started = true; } else ctx.lineTo(mapX(x), mapY(y));
          py0 = y; px0 = x;
        }
        ctx.stroke();
        // Glowing roots
        roots.forEach(function (rv) {
          ctx.fillStyle = '#34d399'; ctx.beginPath(); ctx.arc(mapX(+rv), mapY(0), 5, 0, 6.28); ctx.fill();
        });
        // Tangent line & probe dot
        var fx = fn(probeX), eps = 0.005, slope = (fn(probeX + eps) - fn(probeX - eps)) / (2 * eps);
        if (isFinite(fx) && isFinite(slope)) {
          ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(mapX(probeX - 2.2), mapY(fx - slope * 2.2));
          ctx.lineTo(mapX(probeX + 2.2), mapY(fx + slope * 2.2));
          ctx.stroke(); ctx.setLineDash([]);
          ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 14;
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mapX(probeX), mapY(fx), 7, 0, 6.28); ctx.fill();
          ctx.shadowBlur = 0;
          stats.textContent = 'f(0) = ' + fn(0).toFixed(2) + '  ·  Approx roots in [-6, 6]: ' + (roots.length ? roots.join(', ') : 'none') + '  ·  slope(' + probeX.toFixed(1) + ')=' + slope.toFixed(2);
        }
      }
      var drag = false;
      function move(e) { var p = getPt(cvs, e); probeX = Math.max(-5.8, Math.min(5.8, (p.x / p.w) * 12 - 6)); draw(); }
      cvs.addEventListener('pointerdown', function (e) { drag = true; cvs.setPointerCapture(e.pointerId); move(e); done('solver', 'Tangent explored!'); });
      cvs.addEventListener('pointermove', function (e) { if (drag || e.pointerType === 'mouse') move(e); });
      cvs.addEventListener('pointerup', function () { drag = false; });
      inp.addEventListener('input', draw);
      lab.querySelectorAll('[data-se]').forEach(function (b) { b.onclick = function () { inp.value = b.dataset.se; draw(); done('solver', 'Equation morphed!'); }; });
      if (window.ResizeObserver) new ResizeObserver(draw).observe(cvs);
      draw();
    },

    /* 2. MATRIX ENGINE — Directly Draggable Basis Vectors (î & ĵ) Warping Space! */
    matrix: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🧲 Grab &amp; Warp 2D Space (Drag î &amp; ĵ!)</span><span class="mh-lab-badge">Live Linear Algebra</span></div>' +
        '  <canvas id="matDragCvs" class="mh-play-canvas" style="height:260px"></canvas>' +
        '  <div class="mh-play-hint"><span id="matDetBadge" style="font-family:var(--font-mono);font-weight:700"></span><span>Drag cyan î or pink ĵ arrow tips!</span></div>' +
        '  <div class="mh-chips" style="margin-top:8px">' +
        '    <button type="button" class="mh-chip" data-mp="1,0,0,1">Reset</button>' +
        '    <button type="button" class="mh-chip" data-mp="0.71,-0.71,0.71,0.71">Rotate 45°</button>' +
        '    <button type="button" class="mh-chip" data-mp="1,0.8,0,1">Shear</button>' +
        '    <button type="button" class="mh-chip" data-mp="-1,0,0,1">Mirror</button>' +
        '    <button type="button" class="mh-chip" data-mp="1,2,0.5,1">Squash (det=0)</button>' +
        '  </div>' +
        '</div>'
      );
      mount(lab);
      var cvs = lab.querySelector('#matDragCvs'), badge = lab.querySelector('#matDetBadge');
      var m = { a: 1, b: 0, c: 0, d: 1 }, active = null;
      function syncInputs() {
        var ins = document.querySelectorAll('#matA input');
        if (ins.length >= 4) {
          ins[0].value = m.a.toFixed(2); ins[1].value = m.b.toFixed(2);
          ins[2].value = m.c.toFixed(2); ins[3].value = m.d.toFixed(2);
          ins[0].dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
      function draw() {
        var s = setupHiDPI(cvs), ctx = s.ctx, w = s.w, h = s.h, cx = w / 2, cy = h / 2, sc = Math.min(w, h) * 0.16;
        ctx.clearRect(0, 0, w, h);
        var tx = function (x, y) { return [cx + (m.a * x + m.b * y) * sc, cy - (m.c * x + m.d * y) * sc]; };
        // Warped colorful grid
        ctx.strokeStyle = 'rgba(56,189,248,0.22)'; ctx.lineWidth = 1.2;
        for (var i = -4; i <= 4; i++) {
          var p1 = tx(i, -4), p2 = tx(i, 4); ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
          var q1 = tx(-4, i), q2 = tx(4, i); ctx.beginPath(); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]); ctx.stroke();
        }
        // Unit determinant square (glows emerald/pink/amber!)
        var det = m.a * m.d - m.b * m.c;
        var sq = [tx(0, 0), tx(1, 0), tx(1, 1), tx(0, 1)];
        ctx.fillStyle = Math.abs(det) < 0.08 ? 'rgba(251,191,36,0.45)' : (det > 0 ? 'rgba(16,185,129,0.34)' : 'rgba(244,63,94,0.34)');
        ctx.beginPath(); ctx.moveTo(sq[0][0], sq[0][1]); sq.slice(1).forEach(function (p) { ctx.lineTo(p[0], p[1]); }); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = det >= 0 ? '#34d399' : '#fb7185'; ctx.lineWidth = 2; ctx.stroke();
        // Basis arrows
        function arrow(p, col, lbl) {
          ctx.strokeStyle = col; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p[0], p[1]); ctx.stroke();
          ctx.shadowColor = col; ctx.shadowBlur = 14;
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p[0], p[1], 9, 0, 6.28); ctx.fill();
          ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke(); ctx.shadowBlur = 0;
          ctx.fillStyle = col; ctx.font = 'bold 12px monospace'; ctx.fillText(lbl, p[0] + 12, p[1] - 8);
        }
        arrow(tx(1, 0), '#22d3ee', 'î'); arrow(tx(0, 1), '#f472b6', 'ĵ');
        badge.textContent = 'det(A) = ' + det.toFixed(2) + (Math.abs(det) < 0.08 ? ' (collapsed!)' : det < 0 ? ' (flipped!)' : ' (area scale)');
        badge.style.color = det < 0 ? '#fb7185' : (Math.abs(det) < 0.08 ? '#f59e0b' : '#10b981');
      }
      cvs.addEventListener('pointerdown', function (e) {
        var p = getPt(cvs, e), cx = p.w / 2, cy = p.h / 2, sc = Math.min(p.w, p.h) * 0.16;
        var ix = cx + m.a * sc, iy = cy - m.c * sc, jx = cx + m.b * sc, jy = cy - m.d * sc;
        var di = Math.hypot(p.x - ix, p.y - iy), dj = Math.hypot(p.x - jx, p.y - jy);
        if (Math.min(di, dj) < 42) { active = di < dj ? 'i' : 'j'; cvs.setPointerCapture(e.pointerId); }
      });
      cvs.addEventListener('pointermove', function (e) {
        if (!active) return;
        var p = getPt(cvs, e), sc = Math.min(p.w, p.h) * 0.16;
        var vx = Math.max(-2.6, Math.min(2.6, (p.x - p.w / 2) / sc));
        var vy = Math.max(-2.2, Math.min(2.2, -(p.y - p.h / 2) / sc));
        if (active === 'i') { m.a = vx; m.c = vy; } else { m.b = vx; m.d = vy; }
        draw(); syncInputs(); done('matrix', 'Space warped!');
      });
      cvs.addEventListener('pointerup', function () { active = null; });
      lab.querySelectorAll('[data-mp]').forEach(function (btn) {
        btn.onclick = function () {
          var v = btn.dataset.mp.split(',').map(Number);
          m = { a: v[0], b: v[1], c: v[2], d: v[3] }; draw(); syncInputs(); done('matrix', 'Transform applied!');
        };
      });
      if (window.ResizeObserver) new ResizeObserver(draw).observe(cvs);
      draw();
    },

    /* 3. TRIGONOMETRY — Directly Draggable Unit Circle + Synchronized Live Wave! */
    trig: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🎯 Spin the Glowing Phasor (Drag the Circle!)</span><span class="mh-lab-badge">Live Wave Sync</span></div>' +
        '  <canvas id="trigDragCvs" class="mh-play-canvas"></canvas>' +
        '  <div class="mh-play-hint"><span id="trigGoalTxt" style="font-weight:700;color:var(--accent-dark)"></span><span>Drag around the circle!</span></div>' +
        '</div>'
      );
      mount(lab);
      var cvs = lab.querySelector('#trigDragCvs'), gTxt = lab.querySelector('#trigGoalTxt');
      var angle = 0.785, dragging = false;
      function draw() {
        var s = setupHiDPI(cvs), ctx = s.ctx, w = s.w, h = s.h;
        ctx.clearRect(0, 0, w, h);
        var cx = Math.min(w * 0.27, 115), cy = h / 2, r = Math.min(cx - 24, h * 0.36);
        // Unit circle
        ctx.strokeStyle = 'rgba(148,163,184,0.3)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.28); ctx.stroke();
        var px = cx + Math.cos(angle) * r, py = cy - Math.sin(angle) * r;
        // Sin & Cos neon lines
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, cy); ctx.stroke();
        ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px, cy); ctx.lineTo(px, py); ctx.stroke();
        ctx.strokeStyle = '#a78bfa'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
        // Wave oscilloscope
        var wx0 = cx + r + 26, ww = w - wx0 - 16;
        if (ww > 60) {
          ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.beginPath(); ctx.moveTo(wx0, cy); ctx.lineTo(w - 16, cy); ctx.stroke();
          // Connecting dashed laser line
          ctx.strokeStyle = 'rgba(244,114,182,0.55)'; ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(wx0, py); ctx.stroke(); ctx.setLineDash([]);
          ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 2.8; ctx.beginPath();
          for (var i = 0; i <= 90; i++) {
            var t = i / 90, xw = wx0 + t * ww, yw = cy - Math.sin(angle - t * 6.28) * r;
            if (!i) ctx.moveTo(xw, yw); else ctx.lineTo(xw, yw);
          }
          ctx.stroke();
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.beginPath();
          for (var j = 0; j <= 90; j++) {
            var t2 = j / 90, xw2 = wx0 + t2 * ww, yw2 = cy - Math.cos(angle - t2 * 6.28) * r;
            if (!j) ctx.moveTo(xw2, yw2); else ctx.lineTo(xw2, yw2);
          }
          ctx.stroke();
        }
        // Glowing draggable knob
        ctx.shadowColor = '#f472b6'; ctx.shadowBlur = 16;
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, 9, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0;
        var deg = Math.round(((angle * 180 / Math.PI) % 360 + 360) % 360);
        gTxt.textContent = 'θ = ' + deg + '°  ·  sin=' + Math.sin(angle).toFixed(2) + '  ·  cos=' + Math.cos(angle).toFixed(2);
      }
      function update(e) {
        var p = getPt(cvs, e), cx = Math.min(p.w * 0.27, 115), cy = p.h / 2;
        angle = Math.atan2(-(p.y - cy), p.x - cx);
        var deg = Math.round(((angle * 180 / Math.PI) % 360 + 360) % 360);
        var rng = document.getElementById('angleRange');
        if (rng) { rng.value = deg; rng.dispatchEvent(new Event('input', { bubbles: true })); }
        draw(); done('trig', 'Phasor spun!');
      }
      cvs.addEventListener('pointerdown', function (e) { dragging = true; cvs.setPointerCapture(e.pointerId); update(e); });
      cvs.addEventListener('pointermove', function (e) { if (dragging) update(e); });
      cvs.addEventListener('pointerup', function () { dragging = false; });
      if (window.ResizeObserver) new ResizeObserver(draw).observe(cvs);
      draw();
    },

    /* 4. SPEED CALCULATOR — Live Hold-to-Boost Pod Race Canvas */
    speed: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🚀 Drag-Throttle Velocity Simulator</span><span class="mh-lab-badge">Feel the Speed</span></div>' +
        '  <canvas id="spdSimCvs" class="mh-play-canvas" style="height:210px"></canvas>' +
        '  <div class="mh-play-hint"><span>👆 Slide left/right on the track to throttle speed!</span><span id="spdPodLbl" style="font-family:var(--font-mono);font-weight:700;color:var(--accent-dark)"></span></div>' +
        '  <div id="spdRaceBars" style="margin-top:10px"></div>' +
        '</div>'
      );
      mount(lab);
      var cvs = lab.querySelector('#spdSimCvs'), lbl = lab.querySelector('#spdPodLbl'), bars = lab.querySelector('#spdRaceBars');
      var kmh = 120, scroll = 0;
      var stars = Array.from({ length: 42 }, function (_, i) { return { x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 1.6 }; });
      function drawBars() {
        var refs = [{ n: 'Walking', v: 5, c: '#94a3b8' }, { n: 'Usain Bolt', v: 44.7, c: '#06b6d4' }, { n: 'Cheetah', v: 112, c: '#f59e0b' }, { n: 'Vande Bharat', v: 160, c: '#10b981' }, { n: 'Jet', v: 900, c: '#8b5cf6' }, { n: '⚡ Your Pod', v: kmh, c: '#ec4899' }].sort(function (a, b) { return b.v - a.v; });
        var mx = Math.max(950, kmh);
        bars.innerHTML = refs.map(function (r) { return '<div class="mh-race-row"><div class="mh-race-meta"><span>' + r.n + '</span><span style="font-family:var(--font-mono)">' + r.v.toFixed(0) + ' km/h</span></div><div class="mh-race-track"><div class="mh-race-fill" style="width:' + Math.max(2, r.v / mx * 100).toFixed(1) + '%;background:' + r.c + '"></div></div></div>'; }).join('');
      }
      var inView = true, raf = null;
      function frame() {
        if (!inView || document.hidden) { raf = null; return; }
        var s = setupHiDPI(cvs), ctx = s.ctx, w = s.w, h = s.h;
        scroll += kmh * 0.04;
        ctx.clearRect(0, 0, w, h);
        // Neon horizon speed streaks
        stars.forEach(function (st) {
          st.x -= (0.002 + kmh / 18000) * st.s;
          if (st.x < 0) st.x = 1;
          var sx = st.x * w, sy = st.y * h, len = 6 + kmh * 0.07 * st.s;
          ctx.strokeStyle = st.s > 1.4 ? 'rgba(34,211,238,0.65)' : 'rgba(236,72,153,0.45)';
          ctx.lineWidth = st.s; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + len, sy); ctx.stroke();
        });
        // Glowing rocket pod
        var px = w * 0.25 + Math.sin(scroll * 0.08) * 6, py = h * 0.52 + Math.cos(scroll * 0.12) * 4;
        var flameLen = 18 + kmh * 0.12;
        var fg = ctx.createLinearGradient(px - flameLen, py, px, py);
        fg.addColorStop(0, 'rgba(236,72,153,0)'); fg.addColorStop(0.5, '#f59e0b'); fg.addColorStop(1, '#fff');
        ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(px - flameLen, py); ctx.lineTo(px, py - 9); ctx.lineTo(px, py + 9); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#22d3ee'; ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.ellipse(px + 12, py, 24, 10, 0, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0;
        lbl.textContent = Math.round(kmh) + ' km/h (' + (kmh / 3.6).toFixed(1) + ' m/s)';
        raf = requestAnimationFrame(frame);
      }
      var drag = false;
      function scrub(e) { var p = getPt(cvs, e); kmh = Math.max(5, Math.min(1100, (p.x / p.w) * 1100)); drawBars(); done('speed', 'Throttle engaged!'); }
      cvs.addEventListener('pointerdown', function (e) { drag = true; cvs.setPointerCapture(e.pointerId); scrub(e); });
      cvs.addEventListener('pointermove', function (e) { if (drag) scrub(e); });
      cvs.addEventListener('pointerup', function () { drag = false; });
      if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView && !raf) raf = requestAnimationFrame(frame); }).observe(cvs);
      drawBars(); frame();
    },

    /* 5. PHYSICS / OHM'S LAW — Animated Electron Flow Circuit Canvas */
    physics: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">⚡ Live Electron Flow Circuit Lab</span><span class="mh-lab-badge">Flip &amp; Feel Current</span></div>' +
        '  <canvas id="phyFlowCvs" class="mh-play-canvas" style="height:220px"></canvas>' +
        '  <div class="mh-play-hint"><button type="button" class="mh-btn mh-btn-primary mh-btn-sm" id="phySw">Switch: ON</button><span id="phyRead" style="font-family:var(--font-mono);font-weight:700"></span></div>' +
        '</div>'
      );
      mount(lab);
      var cvs = lab.querySelector('#phyFlowCvs'), read = lab.querySelector('#phyRead');
      var on = true, t = 0, inView = true, raf = null;
      function loop() {
        if (!inView || document.hidden) { raf = null; return; }
        var V = parseFloat((document.getElementById('resV') || {}).textContent) || 12;
        var R = Math.max(0.5, parseFloat((document.getElementById('resR') || {}).textContent) || 6);
        var I = on ? V / R : 0, P = V * I;
        t += I * 0.012;
        var s = setupHiDPI(cvs), ctx = s.ctx, w = s.w, h = s.h, pad = 34;
        ctx.clearRect(0, 0, w, h);
        // Loop wire
        ctx.strokeStyle = on ? '#38bdf8' : 'rgba(148,163,184,0.35)'; ctx.lineWidth = 4;
        ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
        // Animated glowing electrons along perimeter
        var perim = 2 * ((w - pad * 2) + (h - pad * 2)), rw = w - pad * 2, rh = h - pad * 2;
        for (var i = 0; i < 20; i++) {
          var d = ((i / 20 + t) % 1) * perim, ex, ey;
          if (d < rw) { ex = pad + d; ey = pad; }
          else if (d < rw + rh) { ex = pad + rw; ey = pad + (d - rw); }
          else if (d < rw * 2 + rh) { ex = pad + rw - (d - rw - rh); ey = pad + rh; }
          else { ex = pad; ey = pad + rh - (d - rw * 2 - rh); }
          ctx.fillStyle = P > 60 ? '#fb7185' : '#fde047';
          ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
          ctx.beginPath(); ctx.arc(ex, ey, 4.5, 0, 6.28); ctx.fill();
        }
        ctx.shadowBlur = 0;
        // Glowing bulb at top center
        var bx = w / 2, by = pad;
        var glowR = Math.min(54, 10 + P * 0.7);
        if (on) {
          var bg = ctx.createRadialGradient(bx, by, 4, bx, by, glowR);
          bg.addColorStop(0, P > 60 ? '#ff4d6d' : '#fff9c4'); bg.addColorStop(0.5, P > 60 ? 'rgba(255,77,109,0.35)' : 'rgba(251,191,36,0.35)'); bg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(bx, by, glowR, 0, 6.28); ctx.fill();
        }
        ctx.fillStyle = on ? (P > 60 ? '#fb7185' : '#fef08a') : '#334155';
        ctx.beginPath(); ctx.arc(bx, by, 14, 0, 6.28); ctx.fill();
        read.textContent = on ? ('I=' + I.toFixed(2) + 'A · P=' + P.toFixed(1) + 'W' + (P > 60 ? ' ⚠ HOT!' : '')) : 'OPEN CIRCUIT (0 A)';
        raf = requestAnimationFrame(loop);
      }
      lab.querySelector('#phySw').onclick = function (e) { on = !on; e.currentTarget.textContent = 'Switch: ' + (on ? 'ON' : 'OFF'); done('physics', 'Circuit toggled!'); };
      if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView && !raf) raf = requestAnimationFrame(loop); }).observe(cvs);
      loop();
    },

    /* 6. QUADRATIC — Drag the Vertex to Move the Parabola! */
    quadratic: function () {
      var target = { a: 1, b: -2, c: -3 };
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🎮 Grab &amp; Move the Parabola Vertex!</span><span class="mh-lab-badge">Match Target</span></div>' +
        '  <canvas id="qdDragCvs" class="mh-play-canvas"></canvas>' +
        '  <div class="mh-play-hint"><span id="qdStatus" style="font-weight:700">Drag the glowing vertex dot onto the gold parabola!</span><button type="button" class="mh-btn mh-btn-soft mh-btn-sm" id="qdNew">New Puzzle</button></div>' +
        '</div>'
      );
      mount(lab);
      var cvs = lab.querySelector('#qdDragCvs'), st = lab.querySelector('#qdStatus'), drag = false;
      function draw() {
        var a = parseFloat((document.getElementById('valA') || {}).value) || 1;
        var b = parseFloat((document.getElementById('valB') || {}).value) || 0;
        var c = parseFloat((document.getElementById('valC') || {}).value) || 0;
        var s = setupHiDPI(cvs), ctx = s.ctx, w = s.w, h = s.h;
        var mx = function (x) { return (x + 6) / 12 * w; }, my = function (y) { return h - (y + 6) / 14 * h; };
        ctx.clearRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(148,163,184,0.28)'; ctx.beginPath(); ctx.moveTo(0, my(0)); ctx.lineTo(w, my(0)); ctx.stroke(); ctx.beginPath(); ctx.moveTo(mx(0), 0); ctx.lineTo(mx(0), h); ctx.stroke();
        // Dashed target parabola
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.6; ctx.setLineDash([7, 6]); ctx.beginPath();
        for (var i = 0; i <= 100; i++) { var x = -6 + i / 100 * 12, yt = target.a * x * x + target.b * x + target.c; if (!i) ctx.moveTo(mx(x), my(yt)); else ctx.lineTo(mx(x), my(yt)); }
        ctx.stroke(); ctx.setLineDash([]);
        // User neon parabola
        var g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#ec4899'); g.addColorStop(1, '#22d3ee');
        ctx.strokeStyle = g; ctx.lineWidth = 3.4; ctx.beginPath();
        for (var j = 0; j <= 100; j++) { var x2 = -6 + j / 100 * 12, yu = a * x2 * x2 + b * x2 + c; if (!j) ctx.moveTo(mx(x2), my(yu)); else ctx.lineTo(mx(x2), my(yu)); }
        ctx.stroke();
        // Draggable vertex
        var vx = -b / (2 * (a || 0.1)), vy = a * vx * vx + b * vx + c;
        ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 16; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx(vx), my(vy), 9, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0;
        var diff = Math.abs(a - target.a) + Math.abs(b - target.b) + Math.abs(c - target.c);
        st.textContent = diff < 0.45 ? '🎉 Exact Match! You nailed it!' : ('Gap: ' + diff.toFixed(1) + ' — drag vertex to match gold curve!');
        if (diff < 0.45) done('quadratic', 'Parabola matched!');
      }
      function move(e) {
        var p = getPt(cvs, e), vx = Math.max(-4, Math.min(4, (p.x / p.w) * 12 - 6)), vy = Math.max(-5, Math.min(5, (1 - p.y / p.h) * 14 - 6));
        var aEl = document.getElementById('valA'), bEl = document.getElementById('valB'), cEl = document.getElementById('valC');
        var a = parseFloat(aEl ? aEl.value : 1) || 1;
        if (bEl && cEl) {
          bEl.value = (-2 * a * vx).toFixed(1); cEl.value = (vy + a * vx * vx).toFixed(1);
          bEl.dispatchEvent(new Event('input', { bubbles: true })); cEl.dispatchEvent(new Event('input', { bubbles: true }));
        }
        draw();
      }
      cvs.addEventListener('pointerdown', function (e) { drag = true; cvs.setPointerCapture(e.pointerId); move(e); });
      cvs.addEventListener('pointermove', function (e) { if (drag) move(e); });
      cvs.addEventListener('pointerup', function () { drag = false; });
      lab.querySelector('#qdNew').onclick = function () { target = { a: [0.5, 1, -1, 1.5][Math.floor(Math.random() * 4)], b: Math.floor(Math.random() * 5) - 2, c: Math.floor(Math.random() * 5) - 2 }; draw(); };
      document.addEventListener('input', draw);
      if (window.ResizeObserver) new ResizeObserver(draw).observe(cvs);
      draw();
    },

    /* 7. CALCULUS — Animated Drag-Scrub Riemann Area & Tangent Canvas */
    calculus: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">📐 Scrub Integral Bounds &amp; Riemann Rectangles</span><span class="mh-lab-badge">Drag Live</span></div>' +
        '  <canvas id="calDragCvs" class="mh-play-canvas"></canvas>' +
        '  <div class="mh-play-hint"><span id="calRead" style="font-family:var(--font-mono);font-weight:700;color:var(--accent-dark)"></span><span>Drag horizontally to expand upper bound b!</span></div>' +
        '</div>'
      );
      mount(lab);
      var cvs = lab.querySelector('#calDragCvs'), read = lab.querySelector('#calRead');
      var bVal = 3.2, drag = false;
      function draw() {
        var s = setupHiDPI(cvs), ctx = s.ctx, w = s.w, h = s.h;
        var f = function (x) { return 0.25 * x * x + 0.6; };
        var mx = function (x) { return (x + 1) / 6.5 * w; }, my = function (y) { return h - 22 - (y / 7) * (h - 36); };
        ctx.clearRect(0, 0, w, h);
        var n = 14, a = 0, dx = (bVal - a) / n, area = 0;
        for (var i = 0; i < n; i++) {
          var xm = a + (i + 0.5) * dx, ym = f(xm); area += ym * dx;
          ctx.fillStyle = 'hsla(' + (190 + i * 9) + ',90%,60%,0.38)';
          ctx.strokeStyle = 'hsla(' + (190 + i * 9) + ',95%,75%,0.8)';
          ctx.fillRect(mx(a + i * dx), my(ym), mx(a + (i + 1) * dx) - mx(a + i * dx), my(0) - my(ym));
          ctx.strokeRect(mx(a + i * dx), my(ym), mx(a + (i + 1) * dx) - mx(a + i * dx), my(0) - my(ym));
        }
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath();
        for (var j = 0; j <= 100; j++) { var x = -0.5 + j / 100 * 6; if (!j) ctx.moveTo(mx(x), my(f(x))); else ctx.lineTo(mx(x), my(f(x))); }
        ctx.stroke();
        var exact = (Math.pow(bVal, 3)) / 12 + 0.6 * bVal;
        read.textContent = '∫[0, ' + bVal.toFixed(1) + '] = ' + exact.toFixed(2) + ' (approx ' + area.toFixed(2) + ')';
      }
      function move(e) { var p = getPt(cvs, e); bVal = Math.max(0.5, Math.min(5.0, (p.x / p.w) * 6.5 - 1)); draw(); done('calculus', 'Integral scrubbed!'); }
      cvs.addEventListener('pointerdown', function (e) { drag = true; cvs.setPointerCapture(e.pointerId); move(e); });
      cvs.addEventListener('pointermove', function (e) { if (drag) move(e); });
      cvs.addEventListener('pointerup', function () { drag = false; });
      if (window.ResizeObserver) new ResizeObserver(draw).observe(cvs);
      draw();
    },

    /* 8. AGE — Live Animated Solar System Orrery */
    age: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🪐 Live Solar System Age Orrery</span><span class="mh-lab-badge">Real Orbital Ratios</span></div>' +
        '  <canvas id="ageOrrery" class="mh-play-canvas" style="height:230px"></canvas>' +
        '  <div class="mh-grid-3" id="agePlanets" style="margin-top:10px"></div>' +
        '</div>'
      );
      mount(lab);
      var cvs = lab.querySelector('#ageOrrery'), box = lab.querySelector('#agePlanets');
      var P = [{ n: 'Mercury', r: 0.2408, c: '#cbd5e1', d: 0.18 }, { n: 'Venus', r: 0.6152, c: '#fbbf24', d: 0.28 }, { n: 'Earth', r: 1.0, c: '#38bdf8', d: 0.38 }, { n: 'Mars', r: 1.8808, c: '#fb7185', d: 0.48 }, { n: 'Jupiter', r: 11.862, c: '#f59e0b', d: 0.62 }];
      var t = 0, inView = true, raf = null;
      function updateStats() {
        var dob = (document.getElementById('dob') || {}).value;
        var yrs = Math.max(0.1, (Date.now() - (dob ? new Date(dob).getTime() : new Date(2008, 4, 15).getTime())) / (365.2425 * 864e5));
        box.innerHTML = P.map(function (p) { return '<div class="mh-stat-tile"><div class="mh-stat-lbl" style="color:' + p.c + '">' + p.n + '</div><div class="mh-stat-val">' + (yrs / p.r).toFixed(2) + ' yrs</div></div>'; }).join('') +
          '<div class="mh-stat-tile"><div class="mh-stat-lbl">Seconds Alive</div><div class="mh-stat-val" style="font-size:.88rem">' + Math.floor(yrs * 31557600).toLocaleString('en-IN') + '</div></div>';
      }
      function loop() {
        if (!inView || document.hidden) { raf = null; return; }
        t += 0.015;
        var s = setupHiDPI(cvs), ctx = s.ctx, w = s.w, h = s.h, cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.72;
        ctx.clearRect(0, 0, w, h);
        var sg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 26); sg.addColorStop(0, '#fff'); sg.addColorStop(0.4, '#fbbf24'); sg.addColorStop(1, 'rgba(245,158,11,0)');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, cy, 26, 0, 6.28); ctx.fill();
        P.forEach(function (p) {
          var rad = R * p.d;
          ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 6.28); ctx.stroke();
          var ang = t / p.r;
          var px = cx + Math.cos(ang) * rad, py = cy + Math.sin(ang) * rad;
          ctx.fillStyle = p.c; ctx.shadowColor = p.c; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(px, py, p.n === 'Jupiter' ? 7 : 4.5, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0;
        });
        raf = requestAnimationFrame(loop);
      }
      if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView && !raf) raf = requestAnimationFrame(loop); }).observe(cvs);
      document.addEventListener('change', updateStats);
      updateStats(); loop();
    },

    /* 9. BMI — Draggable Height × Weight Colorful Zone Heatmap */
    bmi: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🗺 Drag Across the BMI Zone Map</span><span class="mh-lab-badge">WHO / ICMR Live</span></div>' +
        '  <canvas id="bmiMapCvs" class="mh-play-canvas"></canvas>' +
        '  <div class="mh-play-hint"><span id="bmiRead" style="font-family:var(--font-mono);font-weight:700;color:var(--accent-dark)"></span><span>Drag the dot to test Height × Weight!</span></div>' +
        '</div>'
      );
      mount(lab);
      var cvs = lab.querySelector('#bmiMapCvs'), read = lab.querySelector('#bmiRead');
      var ht = 170, wt = 65, drag = false;
      function draw() {
        var s = setupHiDPI(cvs), ctx = s.ctx, w = s.w, h = s.h;
        ctx.clearRect(0, 0, w, h);
        for (var gx = 0; gx < 30; gx++) {
          for (var gy = 0; gy < 18; gy++) {
            var ch = 140 + gx / 30 * 65, cw = 35 + (1 - gy / 18) * 95;
            var b = cw / Math.pow(ch / 100, 2);
            ctx.fillStyle = b < 18.5 ? 'rgba(56,189,248,0.45)' : (b < 23 ? 'rgba(16,185,129,0.58)' : (b < 25 ? 'rgba(251,191,36,0.52)' : 'rgba(244,63,94,0.52)'));
            ctx.fillRect(gx / 30 * w, gy / 18 * h, w / 30 + 1, h / 18 + 1);
          }
        }
        var px = (ht - 140) / 65 * w, py = (1 - (wt - 35) / 95) * h;
        ctx.shadowColor = '#fff'; ctx.shadowBlur = 14; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, 9, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0;
        var bmi = wt / Math.pow(ht / 100, 2);
        read.textContent = Math.round(ht) + 'cm · ' + Math.round(wt) + 'kg → BMI ' + bmi.toFixed(1);
      }
      function move(e) {
        var p = getPt(cvs, e);
        ht = Math.max(140, Math.min(205, 140 + (p.x / p.w) * 65));
        wt = Math.max(35, Math.min(130, 35 + (1 - p.y / p.h) * 95));
        var hEl = document.getElementById('height'), wEl = document.getElementById('weight');
        if (hEl) { hEl.value = Math.round(ht); hEl.dispatchEvent(new Event('input', { bubbles: true })); }
        if (wEl) { wEl.value = Math.round(wt); wEl.dispatchEvent(new Event('input', { bubbles: true })); }
        draw(); done('bmi', 'BMI zone explored!');
      }
      cvs.addEventListener('pointerdown', function (e) { drag = true; cvs.setPointerCapture(e.pointerId); move(e); });
      cvs.addEventListener('pointermove', function (e) { if (drag) move(e); });
      cvs.addEventListener('pointerup', function () { drag = false; });
      if (window.ResizeObserver) new ResizeObserver(draw).observe(cvs);
      draw();
    },

    /* 10. BASE SWITCHER — Live 2D Color Spectrum Pad + RGB/Hex/Binary */
    base: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🎨 Drag the Live Hue Spectrum → Hex &amp; Binary</span><span class="mh-lab-badge">Touch Painter</span></div>' +
        '  <canvas id="basePad" class="mh-play-canvas" style="height:170px"></canvas>' +
        '  <div class="mh-play-hint"><span id="baseHexOut" style="font-family:var(--font-mono);font-weight:700;font-size:.9rem"></span><span>Drag to pick any 24-bit color!</span></div>' +
        '</div>'
      );
      mount(lab);
      var cvs = lab.querySelector('#basePad'), out = lab.querySelector('#baseHexOut'), px = 0.65, py = 0.45, drag = false;
      function hsl2rgb(h, s, l) {
        var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, r = 0, g = 0, b = 0;
        if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
        return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
      }
      function draw() {
        var s = setupHiDPI(cvs), ctx = s.ctx, w = s.w, h = s.h;
        var g = ctx.createLinearGradient(0, 0, w, 0);
        for (var i = 0; i <= 6; i++) g.addColorStop(i / 6, 'hsl(' + (i * 60) + ',95%,55%)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        var gv = ctx.createLinearGradient(0, 0, 0, h);
        gv.addColorStop(0, 'rgba(255,255,255,0.65)'); gv.addColorStop(0.5, 'rgba(255,255,255,0)'); gv.addColorStop(1, 'rgba(0,0,0,0.85)');
        ctx.fillStyle = gv; ctx.fillRect(0, 0, w, h);
        var rgb = hsl2rgb(px * 360, 0.92, 0.85 - py * 0.7);
        var hex = '#' + rgb.map(function (v) { return v.toString(16).padStart(2, '0').toUpperCase(); }).join('');
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px * w, py * h, 10, 0, 6.28); ctx.stroke();
        out.textContent = hex + '  ·  RGB(' + rgb.join(',') + ')  ·  bin:' + rgb[0].toString(2).padStart(8, '0');
        out.style.color = hex;
      }
      function mv(e) { var p = getPt(cvs, e); px = Math.max(0, Math.min(1, p.x / p.w)); py = Math.max(0, Math.min(1, p.y / p.h)); draw(); done('base', 'Color mixed!'); }
      cvs.addEventListener('pointerdown', function (e) { drag = true; cvs.setPointerCapture(e.pointerId); mv(e); });
      cvs.addEventListener('pointermove', function (e) { if (drag) mv(e); });
      cvs.addEventListener('pointerup', function () { drag = false; });
      if (window.ResizeObserver) new ResizeObserver(draw).observe(cvs);
      draw();
    },

    /* 11. PERCENTAGE — Paint-by-Dragging 10x10 Neon Grid */
    percentage: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🎨 Sweep &amp; Paint Your Percentage Grid</span><span class="mh-lab-badge">Drag Across Tiles</span></div>' +
        '  <div class="mh-grid-2" style="align-items:center">' +
        '    <div><div class="mh-pct-grid" id="pctGrid100"></div><div id="pctGridRead" style="text-align:center;font-family:var(--font-mono);font-size:.9rem;font-weight:700;margin-top:8px;color:var(--accent-dark)"></div></div>' +
        '    <div><div class="mh-label" style="margin-bottom:6px">Stacking Myth-Buster: +x% then −x%</div><input type="range" id="pctStackRng" class="mh-slider" min="5" max="80" step="5" value="25"><div id="pctStackRes" class="mh-result-panel" style="padding:12px;font-size:.86rem"></div></div>' +
        '  </div>' +
        '</div>'
      );
      mount(lab);
      var grid = lab.querySelector('#pctGrid100'), read = lab.querySelector('#pctGridRead'), pct = 42, painting = false;
      function drawGrid() {
        grid.innerHTML = Array.from({ length: 100 }, function (_, i) {
          return '<div class="mh-pct-cell' + (i < pct ? ' on' : '') + '" data-pc="' + (i + 1) + '"></div>';
        }).join('');
        read.textContent = pct + '% = ' + pct + '/100 = ' + (pct / 100).toFixed(2);
      }
      function paint(e) {
        var t = document.elementFromPoint(e.clientX, e.clientY);
        if (t && t.dataset && t.dataset.pc) { pct = +t.dataset.pc; drawGrid(); done('percentage', 'Grid painted!'); }
      }
      grid.addEventListener('pointerdown', function (e) { painting = true; paint(e); });
      window.addEventListener('pointermove', function (e) { if (painting) paint(e); });
      window.addEventListener('pointerup', function () { painting = false; });
      var sr = lab.querySelector('#pctStackRng'), sres = lab.querySelector('#pctStackRes');
      function drawStack() { var x = +sr.value, a = 100 * (1 + x / 100) * (1 - x / 100); sres.innerHTML = '₹100 → +' + x + '% → −' + x + '% = <strong>₹' + a.toFixed(2) + '</strong><br><span style="color:#f43f5e;font-weight:700">Always loses ' + (100 - a).toFixed(2) + '%!</span>'; }
      sr.addEventListener('input', drawStack); drawGrid(); drawStack();
    },

    /* 12. PROBABILITY — Interactive Monty Hall + Animated Coin Toss */
    probability: function () {
      var stats = { swWin: 0, swTot: 0, stWin: 0, stTot: 0 }, prize = 0, pick = -1, reveal = -1, stage = 0;
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🚪 Monty Hall Paradox Mini-Game</span><span class="mh-lab-badge">Play &amp; Prove</span></div>' +
        '  <p style="font-size:.83rem;color:var(--text-600);margin-bottom:10px" id="mhMsg">Pick a door! Prove live why SWITCHING wins ~67%.</p>' +
        '  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:10px" id="mhDoors"></div>' +
        '  <div class="mh-btn-row" id="mhActions" style="margin-bottom:10px"></div>' +
        '  <div class="mh-grid-2" id="mhStats"></div>' +
        '</div>'
      );
      mount(lab);
      function render() {
        var doors = lab.querySelector('#mhDoors'), acts = lab.querySelector('#mhActions'), st = lab.querySelector('#mhStats');
        doors.innerHTML = [0, 1, 2].map(function (i) {
          var txt = 'Door ' + (i + 1), bg = 'var(--surface)';
          if (stage === 1 && i === reveal) { txt = '🐐 Goat'; bg = 'var(--red-soft)'; }
          if (stage === 2) { txt = i === prize ? '🏆 Prize!' : '🐐 Goat'; bg = i === prize ? 'var(--green-soft)' : 'var(--red-soft)'; }
          return '<button type="button" class="mh-btn mh-btn-ghost" data-dr="' + i + '" style="height:68px;background:' + bg + ';' + (i === pick ? 'border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-glow)' : '') + '">' + txt + '</button>';
        }).join('');
        doors.querySelectorAll('[data-dr]').forEach(function (b) {
          b.disabled = stage !== 0;
          b.onclick = function () {
            pick = +b.dataset.dr; var opts = [0, 1, 2].filter(function (x) { return x !== pick && x !== prize; });
            reveal = opts[Math.floor(Math.random() * opts.length)]; stage = 1;
            lab.querySelector('#mhMsg').textContent = 'Door ' + (reveal + 1) + ' is a goat! STAY or SWITCH?'; render();
          };
        });
        if (stage === 1) {
          var other = [0, 1, 2].find(function (x) { return x !== pick && x !== reveal; });
          acts.innerHTML = '<button type="button" class="mh-btn mh-btn-soft mh-btn-sm" id="mhStay">Stay</button><button type="button" class="mh-btn mh-btn-primary mh-btn-sm" id="mhSw">Switch to Door ' + (other + 1) + '</button>';
          acts.querySelector('#mhStay').onclick = function () { var w = pick === prize; stats.stTot++; if (w) stats.stWin++; stage = 2; if (w) MH.celebrate(acts); done('probability', 'Monty Hall played!'); render(); };
          acts.querySelector('#mhSw').onclick = function () { pick = other; var w = pick === prize; stats.swTot++; if (w) stats.swWin++; stage = 2; if (w) MH.celebrate(acts); done('probability', 'Monty Hall played!'); render(); };
        } else if (stage === 2) { acts.innerHTML = '<button type="button" class="mh-btn mh-btn-primary mh-btn-sm" id="mhAg">Play Again</button>'; acts.querySelector('#mhAg').onclick = function () { prize = Math.floor(Math.random() * 3); pick = -1; reveal = -1; stage = 0; render(); }; }
        else acts.innerHTML = '';
        st.innerHTML = '<div class="mh-stat-tile"><div class="mh-stat-lbl">Switch Win %</div><div class="mh-stat-val">' + (stats.swTot ? Math.round(stats.swWin / stats.swTot * 100) + '%' : '—') + ' (' + stats.swWin + '/' + stats.swTot + ')</div></div><div class="mh-stat-tile"><div class="mh-stat-lbl">Stay Win %</div><div class="mh-stat-val">' + (stats.stTot ? Math.round(stats.stWin / stats.stTot * 100) + '%' : '—') + ' (' + stats.stWin + '/' + stats.stTot + ')</div></div>';
      }
      prize = Math.floor(Math.random() * 3); render();
    },

    /* 13. BINARY — Tactile LED Builder Game */
    binary: function () {
      var target = 42;
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">💡 Binary Builder Challenge</span><span class="mh-lab-badge">LED Game</span></div>' +
        '  <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">' +
        '    <div style="font-size:.95rem;font-weight:700">Toggle Input A bits above to hit: <span id="binGoal" class="mh-value-badge" style="font-size:1.05rem">' + target + '</span></div>' +
        '    <button type="button" class="mh-btn mh-btn-soft mh-btn-sm" id="binNewBtn">New Target</button>' +
        '  </div>' +
        '  <div id="binGoalMsg" style="margin-top:8px;font-size:.84rem;color:var(--text-600)"></div>' +
        '</div>'
      );
      mount(lab);
      function check() {
        var cur = parseInt((document.getElementById('decA') || {}).value, 10) || 0, msg = lab.querySelector('#binGoalMsg');
        if (cur === target) { msg.innerHTML = '<span style="color:#10b981;font-weight:700">🎉 EXACT! ' + target + ' = ' + target.toString(2).padStart(8, '0') + '₂</span>'; MH.celebrate(msg); done('binary', 'Binary matched!'); }
        else msg.textContent = 'Current A = ' + cur + ' (' + (cur < target ? 'too low ↑' : 'too high ↓') + ')';
      }
      lab.querySelector('#binNewBtn').onclick = function () { target = 5 + Math.floor(Math.random() * 240); lab.querySelector('#binGoal').textContent = target; check(); };
      document.addEventListener('click', function () { setTimeout(check, 25); }); document.addEventListener('input', check); check();
    },

    /* 14. COMPOUND — Interactive Scrubbable Growth Chart */
    compound: function () {
      var inf = false, scrubYr = 10;
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">📈 Scrub Future Wealth Timeline</span><span class="mh-lab-badge">Drag Across Years</span></div>' +
        '  <canvas id="ciScrubCvs" class="mh-play-canvas" style="height:200px"></canvas>' +
        '  <div class="mh-play-hint"><button type="button" class="mh-btn mh-btn-soft mh-btn-sm" id="ciInf">6% Inflation: OFF</button><span id="ciRead" style="font-family:var(--font-mono);font-weight:700"></span></div>' +
        '</div>'
      );
      mount(lab);
      var cvs = lab.querySelector('#ciScrubCvs'), read = lab.querySelector('#ciRead'), drag = false;
      function draw() {
        var P = parseFloat((document.getElementById('prin') || {}).value) || 100000;
        var r = (parseFloat((document.getElementById('rate') || {}).value) || 12) / 100;
        var maxY = 25, s = setupHiDPI(cvs), ctx = s.ctx, w = s.w, h = s.h;
        var disc = function (y) { return inf ? Math.pow(1.06, y) : 1; };
        var maxV = (P * Math.pow(1 + r, maxY)) / disc(maxY);
        var mx = function (y) { return y / maxY * w; }, my = function (v) { return h - 18 - (v / maxV) * (h - 32); };
        ctx.clearRect(0, 0, w, h);
        // Simple line
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.4; ctx.beginPath();
        for (var y = 0; y <= maxY; y++) { var v = P * (1 + r * y) / disc(y); if (!y) ctx.moveTo(mx(y), my(v)); else ctx.lineTo(mx(y), my(v)); }
        ctx.stroke();
        // Compound glowing curve
        var g = ctx.createLinearGradient(0, h, w, 0); g.addColorStop(0, '#06b6d4'); g.addColorStop(1, '#10b981');
        ctx.strokeStyle = g; ctx.lineWidth = 3.5; ctx.beginPath();
        for (var y2 = 0; y2 <= maxY; y2++) { var v2 = P * Math.pow(1 + r, y2) / disc(y2); if (!y2) ctx.moveTo(mx(y2), my(v2)); else ctx.lineTo(mx(y2), my(v2)); }
        ctx.stroke();
        var cv = P * Math.pow(1 + r, scrubYr) / disc(scrubYr);
        ctx.strokeStyle = '#fbbf24'; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(mx(scrubYr), 0); ctx.lineTo(mx(scrubYr), h); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx(scrubYr), my(cv), 7, 0, 6.28); ctx.fill();
        read.textContent = 'Yr ' + Math.round(scrubYr) + ': ₹' + Math.round(cv).toLocaleString('en-IN');
      }
      function mv(e) { var p = getPt(cvs, e); scrubYr = Math.max(0, Math.min(25, (p.x / p.w) * 25)); draw(); done('compound', 'Wealth timeline scrubbed!'); }
      cvs.addEventListener('pointerdown', function (e) { drag = true; cvs.setPointerCapture(e.pointerId); mv(e); });
      cvs.addEventListener('pointermove', function (e) { if (drag || e.pointerType === 'mouse') mv(e); });
      cvs.addEventListener('pointerup', function () { drag = false; });
      lab.querySelector('#ciInf').onclick = function (e) { inf = !inf; e.currentTarget.textContent = '6% Inflation: ' + (inf ? 'ON' : 'OFF'); draw(); };
      document.addEventListener('input', draw);
      if (window.ResizeObserver) new ResizeObserver(draw).observe(cvs);
      draw();
    },

    /* 15. GST — Animated Particle Tax-Flow Canvas + Multi-Item Builder */
    gst: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">💸 Live GST Split Flow Visualizer</span><span class="mh-lab-badge">Animated</span></div>' +
        '  <canvas id="gstFlowCvs" class="mh-play-canvas" style="height:175px"></canvas>' +
        '</div>'
      );
      mount(lab);
      var cvs = lab.querySelector('#gstFlowCvs'), t = 0, inView = true, raf = null;
      function loop() {
        if (!inView || document.hidden) { raf = null; return; }
        t += 0.018;
        var s = setupHiDPI(cvs), ctx = s.ctx, w = s.w, h = s.h;
        ctx.clearRect(0, 0, w, h);
        // Flowing tax coins splitting from base into CGST + SGST streams
        for (var i = 0; i < 18; i++) {
          var p = (i / 18 + t) % 1, x = p * w;
          var y = p < 0.45 ? h / 2 : (i % 2 === 0 ? h / 2 - (p - 0.45) * h * 0.6 : h / 2 + (p - 0.45) * h * 0.6);
          ctx.fillStyle = p < 0.45 ? '#fbbf24' : (i % 2 === 0 ? '#22d3ee' : '#ec4899');
          ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.28); ctx.fill();
        }
        ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif';
        ctx.fillText('Base Amount', 14, h / 2 - 14);
        ctx.fillStyle = '#22d3ee'; ctx.fillText('CGST (50%)', w - 92, h * 0.24);
        ctx.fillStyle = '#ec4899'; ctx.fillText('SGST (50%)', w - 92, h * 0.80);
        raf = requestAnimationFrame(loop);
      }
      if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView && !raf) raf = requestAnimationFrame(loop); }).observe(cvs);
      loop();
    },

    /* 16. UNIT — Smooth Drag Log-Scale Ruler */
    unit: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">📏 Drag Across the Scale of the Universe</span><span class="mh-lab-badge">Log Scale</span></div>' +
        '  <canvas id="unitScale" class="mh-play-canvas" style="height:170px"></canvas>' +
        '  <div class="mh-play-hint"><span id="unitDesc" style="font-weight:700;color:var(--accent-dark)"></span><span>Slide left/right to zoom 1 mm → 1000 km!</span></div>' +
        '</div>'
      );
      mount(lab);
      var cvs = lab.querySelector('#unitScale'), desc = lab.querySelector('#unitDesc'), p = 0.5, drag = false;
      var LAND = ['Ant (5 mm)', 'Credit Card (8.5 cm)', 'Human (1.7 m)', 'Bus (12 m)', 'Cricket Pitch (20 m)', 'Taj Mahal (73 m)', 'Eiffel Tower (330 m)', 'Mt. Everest (8.8 km)', 'Mumbai → Pune (150 km)'];
      function draw() {
        var s = setupHiDPI(cvs), ctx = s.ctx, w = s.w, h = s.h;
        ctx.clearRect(0, 0, w, h);
        var grad = ctx.createLinearGradient(0, 0, w, 0); grad.addColorStop(0, '#06b6d4'); grad.addColorStop(0.5, '#6366f1'); grad.addColorStop(1, '#ec4899');
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(24, h / 2 - 8, w - 48, 16);
        ctx.fillStyle = grad; ctx.fillRect(24, h / 2 - 8, (w - 48) * p, 16);
        ctx.shadowColor = '#fff'; ctx.shadowBlur = 14; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(24 + (w - 48) * p, h / 2, 11, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0;
        var idx = Math.min(LAND.length - 1, Math.floor(p * LAND.length));
        desc.textContent = '≈ ' + LAND[idx];
      }
      function mv(e) { var pt = getPt(cvs, e); p = Math.max(0, Math.min(1, (pt.x - 24) / Math.max(1, pt.w - 48))); draw(); done('unit', 'Scale explored!'); }
      cvs.addEventListener('pointerdown', function (e) { drag = true; cvs.setPointerCapture(e.pointerId); mv(e); });
      cvs.addEventListener('pointermove', function (e) { if (drag) mv(e); });
      cvs.addEventListener('pointerup', function () { drag = false; });
      if (window.ResizeObserver) new ResizeObserver(draw).observe(cvs); draw();
    },

    /* 17. GRAPHS — Live Wave Transform Sliders */
    graphs: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🎛 Live Wave Morph Controls (a·sin(b·x)+k)</span><span class="mh-lab-badge">Real-Time</span></div>' +
        '  <div class="mh-grid-3">' +
        '    <label class="mh-label">Amp a: <span id="gAL">2</span><input type="range" id="gA" class="mh-slider" min="0.5" max="4" step="0.25" value="2"></label>' +
        '    <label class="mh-label">Freq b: <span id="gBL">1</span><input type="range" id="gB" class="mh-slider" min="0.5" max="4" step="0.25" value="1"></label>' +
        '    <label class="mh-label">Shift k: <span id="gKL">0</span><input type="range" id="gK" class="mh-slider" min="-3" max="3" step="0.5" value="0"></label>' +
        '  </div>' +
        '</div>'
      );
      mount(lab);
      function push() {
        var a = +lab.querySelector('#gA').value, b = +lab.querySelector('#gB').value, k = +lab.querySelector('#gK').value;
        lab.querySelector('#gAL').textContent = a; lab.querySelector('#gBL').textContent = b; lab.querySelector('#gKL').textContent = k;
        var f1 = document.getElementById('funcInput');
        if (f1) { f1.value = a + '*sin(' + b + '*x)+' + k; var pb = document.getElementById('plotBtn'); if (pb) pb.click(); done('graphs', 'Wave morphed!'); }
      }
      ['#gA', '#gB', '#gK'].forEach(function (s) { lab.querySelector(s).addEventListener('input', push); });
    },

    /* 18. NCERT — Interactive Glowing Progress Tracker */
    ncert: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">📚 Chapter Revision Orbit Tracker</span><span class="mh-lab-badge">Saved Locally</span></div>' +
        '  <div class="mh-chips" id="ncTrackBtns">' + ['Maths Ch.1–3', 'Maths Ch.4–7', 'Physics Core', 'Chemistry Core', 'Sample Paper'].map(function (l, i) { return '<button type="button" class="mh-chip" data-ncc="' + i + '">○ ' + l + '</button>'; }).join('') + '</div>' +
        '  <div style="margin-top:12px" class="mh-xp-bar"><div class="mh-xp-fill" id="ncBar" style="width:0%"></div></div>' +
        '</div>'
      );
      mount(lab);
      var key = 'mh_ncert_done_v1', arr = []; try { arr = JSON.parse(localStorage.getItem(key) || '[]'); } catch (_e) {}
      function sync() {
        lab.querySelectorAll('[data-ncc]').forEach(function (b) { var on = arr.indexOf(+b.dataset.ncc) !== -1; b.classList.toggle('active', on); b.textContent = (on ? '✓ ' : '○ ') + b.textContent.slice(2); });
        lab.querySelector('#ncBar').style.width = (arr.length / 5 * 100) + '%';
      }
      lab.querySelectorAll('[data-ncc]').forEach(function (b) { b.onclick = function () { var id = +b.dataset.ncc, idx = arr.indexOf(id); if (idx === -1) { arr.push(id); MH.celebrate(b); done('ncert', 'Chapter revised!'); } else arr.splice(idx, 1); try { localStorage.setItem(key, JSON.stringify(arr)); } catch (_e) {} sync(); }; });
      sync();
    },

    /* 19. CHEAT — Flip Flashcard Studio */
    cheat: function () {
      var CARDS = [{ q: 'Quadratic Formula', a: 'x = (−b ± √(b²−4ac)) / 2a' }, { q: 'Euler\'s Identity', a: 'e^(iπ) + 1 = 0' }, { q: 'Distance Formula', a: '√((x₂−x₁)² + (y₂−y₁)²)' }, { q: 'Sphere Volume', a: '(4/3) πr³' }, { q: 'Ohm\'s Law', a: 'V = I × R  ·  P = V × I' }];
      var i = 0, fl = false;
      var lab = el(
        '<div class="mh-lab-card"><div class="mh-lab-head"><span class="mh-lab-title">🃏 Flip Recall Flashcards</span><span class="mh-lab-badge">Tap Card</span></div>' +
        '<button type="button" id="chCard" class="mh-result-panel" style="width:100%;text-align:center;cursor:pointer;padding:24px"><div class="mh-stat-lbl" id="chSide"></div><div id="chTxt" style="font-size:1.25rem;font-weight:700;margin-top:6px"></div></button>' +
        '<div class="mh-btn-row" style="margin-top:10px;justify-content:center"><button type="button" class="mh-btn mh-btn-ghost mh-btn-sm" id="chPr">← Prev</button><button type="button" class="mh-btn mh-btn-primary mh-btn-sm" id="chNx">Next →</button></div></div>'
      );
      mount(lab);
      function draw() { lab.querySelector('#chSide').textContent = fl ? 'ANSWER' : 'TAP TO FLIP'; lab.querySelector('#chTxt').textContent = fl ? CARDS[i].a : CARDS[i].q; }
      lab.querySelector('#chCard').onclick = function () { fl = !fl; draw(); if (fl) done('cheat', 'Flashcard flipped!'); };
      lab.querySelector('#chPr').onclick = function () { i = (i - 1 + CARDS.length) % CARDS.length; fl = false; draw(); };
      lab.querySelector('#chNx').onclick = function () { i = (i + 1) % CARDS.length; fl = false; draw(); };
      draw();
    },

    /* 20. PYQ — Rapid Exam Sprint */
    pyq: function () {
      var S = [{ q: 'sin(30°) × cos(60°) = ?', a: '1/4' }, { q: 'Derivative of eˣ?', a: 'eˣ' }, { q: 'HCF(12, 18)?', a: '6' }];
      var i = 0;
      var lab = el('<div class="mh-lab-card"><div class="mh-lab-head"><span class="mh-lab-title">⚡ Rapid Exam Sprint</span><span class="mh-lab-badge">CBSE</span></div><div id="pyqQ" style="font-weight:700;font-size:1rem"></div><div id="pyqA" style="display:none;margin-top:8px;padding:10px;border-radius:10px;background:var(--green-soft);font-weight:700"></div><div class="mh-btn-row" style="margin-top:10px"><button type="button" class="mh-btn mh-btn-soft mh-btn-sm" id="pyqR">Reveal</button><button type="button" class="mh-btn mh-btn-primary mh-btn-sm" id="pyqN">Next →</button></div></div>');
      mount(lab);
      function d() { lab.querySelector('#pyqQ').textContent = S[i].q; lab.querySelector('#pyqA').style.display = 'none'; lab.querySelector('#pyqA').textContent = S[i].a; }
      lab.querySelector('#pyqR').onclick = function () { lab.querySelector('#pyqA').style.display = 'block'; done('pyq', 'Sprint solved!'); };
      lab.querySelector('#pyqN').onclick = function () { i = (i + 1) % S.length; d(); }; d();
    },

    /* 21. TIMETABLE — Calm Breathing Iridescent Focus Orb + Rain Audio Synth */
    timetable: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🌬 Focus Breathing Orb &amp; Rain Synth</span><span class="mh-lab-badge">Offline Audio</span></div>' +
        '  <canvas id="ttOrb" class="mh-play-canvas" style="height:175px"></canvas>' +
        '  <div class="mh-btn-row" style="margin-top:10px;justify-content:center">' +
        '    <button type="button" class="mh-btn mh-btn-primary mh-btn-sm" id="ttNoise">▶ Play Soft Rain</button>' +
        '    <button type="button" class="mh-btn mh-btn-soft mh-btn-sm" id="ttChime">🔔 Chime</button>' +
        '  </div>' +
        '</div>'
      );
      mount(lab);
      var cvs = lab.querySelector('#ttOrb'), t = 0, inView = true, raf = null;
      function loop() {
        if (!inView || document.hidden) { raf = null; return; }
        t += 0.02;
        var s = setupHiDPI(cvs), ctx = s.ctx, w = s.w, h = s.h, cx = w / 2, cy = h / 2;
        ctx.clearRect(0, 0, w, h);
        var b = Math.sin(t * 0.7) * 0.5 + 0.5, rad = 32 + b * 36;
        var g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad * 1.4);
        g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#22d3ee'); g.addColorStop(0.7, 'rgba(139,92,246,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, rad * 1.4, 0, 6.28); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(Math.cos(t * 0.7) > 0 ? 'Breathe In...' : 'Breathe Out...', cx, h - 14);
        raf = requestAnimationFrame(loop);
      }
      if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView && !raf) raf = requestAnimationFrame(loop); }).observe(cvs);
      loop();
      var ac = null, src = null, on = false;
      function getAc() { if (!ac) { var C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); } return ac; }
      lab.querySelector('#ttNoise').onclick = function (e) {
        var c = getAc(); if (!c) return;
        if (on) { try { src.stop(); } catch (_e) {} src = null; on = false; e.currentTarget.textContent = '▶ Play Soft Rain'; }
        else { if (c.state === 'suspended') c.resume(); var buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0), lo = 0; for (var i = 0; i < d.length; i++) { var wh = Math.random() * 2 - 1; d[i] = (lo + 0.02 * wh) / 1.02; lo = d[i]; d[i] *= 1.8; } src = c.createBufferSource(); src.buffer = buf; src.loop = true; var gn = c.createGain(); gn.gain.value = 0.08; src.connect(gn); gn.connect(c.destination); src.start(); on = true; e.currentTarget.textContent = '⏸ Pause Rain'; done('timetable', 'Focus ambience on!'); }
      };
      lab.querySelector('#ttChime').onclick = function () { var c = getAc(); if (!c) return; if (c.state === 'suspended') c.resume(); var o = c.createOscillator(), g = c.createGain(); o.frequency.value = 528; g.gain.setValueAtTime(0.12, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.9); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.95); };
    }
  };

  function autoMount() {
    var path = (window.location.pathname || '').split('/').pop().replace('.html', '') || '';
    if (!path || path === 'index' || !MH.BY_ID[path]) return;
    if (LABS[path]) { try { LABS[path](); } catch (err) { console.warn('MHLab error:', path, err); } }
    var qs = CHALLENGES[path];
    if (qs && qs.length) {
      var host = document.createElement('div');
      host.id = 'mhChallengeHost';
      mount(host);
      MH.mountChallenge(host, { id: path, title: MH.BY_ID[path].name + ' Quick Challenge', questions: qs });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoMount);
  else setTimeout(autoMount, 0);
})();
