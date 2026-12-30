/* =====================================================================
   MathHub Pro — Tool-Specific Interactive Labs & Challenges (v1)
   Lightweight, zero-dependency, offline-safe interactive upgrades for
   ALL 21 tool pages. Uses SVG/CSS/WebAudio (zero extra WebGL contexts).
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

  function safeFn(expr) {
    var s = String(expr || '')
      .replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/')
      .replace(/\^/g, '**')
      .replace(/π|pi/gi, 'Math.PI')
      .replace(/\be\b/g, 'Math.E')
      .replace(/\b(sin|cos|tan|abs|sqrt|log|exp|floor|ceil|pow)\b/gi, function (m) { return 'Math.' + m.toLowerCase(); })
      .replace(/(\d)([a-zA-Z(])/g, '$1*$2')
      .replace(/\)([\d(a-zA-Z])/g, ')*$1');
    if (/[^0-9xMath.\s+\-*/(),a-zA-Z_]/i.test(s)) return null;
    if (/(window|document|eval|Function|fetch|import|global)/i.test(s)) return null;
    try {
      var fn = new Function('x', 'return (' + s + ');');
      var t = fn(1);
      if (typeof t !== 'number') return null;
      return fn;
    } catch (_e) { return null; }
  }

  function mountAfterWorkbench(node) {
    var wb = document.querySelector('.mh-workbench');
    if (!wb || !node) return null;
    wb.appendChild(node);
    if (MH.initSliders) MH.initSliders();
    return node;
  }

  function markLabDone(toolId, label) {
    MH.recordActivity('lab:' + toolId);
    MH.awardXP('lab:' + toolId, 15, label || 'Lab experiment completed!');
  }

  /* -------------------------------------------------------------------
     TOOL CHALLENGES BANK (Unique, real math/science/finance questions)
     ------------------------------------------------------------------- */
  var CHALLENGES = {
    solver: [
      { q: 'What are the roots of 2x² − 5x + 3 = 0?', opts: ['x = 1 and x = 1.5', 'x = −1 and x = −1.5', 'x = 2 and x = 3', 'x = 0.5 and x = 3'], ans: 0, exp: 'Factoring: (2x − 3)(x − 1) = 0 → x = 1.5 or x = 1.' },
      { q: 'If 3(x − 2) = 12, what is x?', opts: ['4', '5', '6', '8'], ans: 2, exp: 'x − 2 = 4 → x = 6.' },
      { q: 'What is the derivative of x³ · sin(x)?', opts: ['3x² cos(x)', '3x² sin(x) + x³ cos(x)', 'x³ cos(x)', '3x² + cos(x)'], ans: 1, exp: 'Product rule: (u·v)\' = u\'v + uv\'.' }
    ],
    ncert: [
      { q: 'Which CBSE Class 10 chapter introduces sin²θ + cos²θ = 1?', opts: ['Polynomials', 'Introduction to Trigonometry', 'Triangles', 'Statistics'], ans: 1, exp: 'Fundamental Pythagorean identities appear in Trigonometry.' },
      { q: 'In Class 12 Maths, what is ∫ (1/x) dx?', opts: ['−1/x² + C', 'ln|x| + C', 'eˣ + C', 'x⁰ + C'], ans: 1, exp: 'The antiderivative of 1/x is ln|x| + C.' }
    ],
    gst: [
      { q: 'On an intra-state sale with 18% GST, how is the tax split?', opts: ['18% IGST', '9% CGST + 9% SGST', '12% CGST + 6% SGST', '10% CGST + 8% SGST'], ans: 1, exp: 'Intra-state GST splits evenly between Central (CGST) and State (SGST).' },
      { q: 'If a bill is ₹1,180 inclusive of 18% GST, what is the base price?', opts: ['₹967.60', '₹1,000', '₹1,018', '₹980'], ans: 1, exp: 'Base = 1180 / 1.18 = ₹1,000.' }
    ],
    age: [
      { q: 'Roughly how many days are in 10,000 days of life?', opts: ['~18.4 years', '~27.4 years', '~32.1 years', '~40.0 years'], ans: 1, exp: '10,000 ÷ 365.25 ≈ 27.38 years!' },
      { q: 'On Mars (orbital period 687 Earth days), a 20-Earth-year-old is roughly:', opts: ['~10.6 Martian years', '~20 Martian years', '~37.6 Martian years', '~5.2 Martian years'], ans: 0, exp: 'Mars takes 1.88× longer to orbit the Sun, so 20 / 1.88 ≈ 10.6 years.' }
    ],
    bmi: [
      { q: 'What is the BMI formula?', opts: ['weight / height', 'weight (kg) / height (m)²', 'height / weight²', 'weight × height'], ans: 1, exp: 'BMI = mass in kilograms divided by height in meters squared.' },
      { q: 'ICMR recommends a lower healthy BMI cutoff for Asian Indians compared to WHO:', opts: ['18.5 – 22.9', '18.5 – 24.9', '20.0 – 27.0', '16.0 – 21.0'], ans: 0, exp: 'ICMR uses 23.0+ as overweight due to higher metabolic risk profiles.' }
    ],
    percentage: [
      { q: 'If a price increases by 20% and then drops by 20%, the net change is:', opts: ['0%', '−4%', '+4%', '−2%'], ans: 1, exp: '100 → 120 → 96. That is always −(x²/100)% = −4%!' },
      { q: '15% of 200 equals:', opts: ['20', '25', '30', '35'], ans: 2, exp: '0.15 × 200 = 30 (and equals 200% of 15!).' }
    ],
    unit: [
      { q: 'How many meters per second is 72 km/h?', opts: ['15 m/s', '20 m/s', '25 m/s', '36 m/s'], ans: 1, exp: 'Multiply km/h by 5/18: 72 × 5 / 18 = 20 m/s.' },
      { q: 'What temperature is equal in both Celsius and Fahrenheit?', opts: ['0°', '−32°', '−40°', '−100°'], ans: 2, exp: 'F = 1.8(−40) + 32 = −40°!' }
    ],
    trig: [
      { q: 'In Quadrant II (90° to 180°), which trig ratio is positive?', opts: ['sin θ', 'cos θ', 'tan θ', 'sec θ'], ans: 0, exp: 'ASTC rule: Only Sine (and Cosecant) is positive in Quadrant II.' },
      { q: 'What is tan(45°)?', opts: ['0', '0.5', '1', '√3'], ans: 2, exp: 'sin(45°) = cos(45°) = 1/√2, so their ratio is 1.' }
    ],
    calculus: [
      { q: 'What does the derivative f′(x) measure geometrically?', opts: ['Area under curve', 'Slope of tangent line', 'y-intercept', 'Arc length'], ans: 1, exp: 'The derivative gives the instantaneous slope of the curve at x.' },
      { q: 'As the number of Riemann rectangles n → ∞, the sum converges to:', opts: ['The derivative', 'The exact definite integral', 'Zero', 'The maximum value'], ans: 1, exp: 'Riemann sums approximate area; the limit defines the definite integral.' }
    ],
    matrix: [
      { q: 'What does the determinant det(A) represent geometrically in 2D?', opts: ['Rotation angle', 'Signed area scaling factor', 'Vector length', 'Number of rows'], ans: 1, exp: 'A unit square transforms into a parallelogram of area |det(A)|.' },
      { q: 'When is a 2×2 matrix non-invertible (singular)?', opts: ['det(A) = 1', 'det(A) = 0', 'det(A) < 0', 'trace(A) = 0'], ans: 1, exp: 'When det = 0, space collapses onto a line or point and cannot be undone.' }
    ],
    probability: [
      { q: 'In the Monty Hall problem, switching doors wins with probability:', opts: ['1/3', '1/2', '2/3', '3/4'], ans: 2, exp: 'Your initial pick has 1/3 chance; switching captures the remaining 2/3 chance!' },
      { q: 'If you flip a fair coin 1,000 times, the Law of Large Numbers says heads approaches:', opts: ['100%', '75%', '50%', '25%'], ans: 2, exp: 'Experimental probability converges toward theoretical 0.5 as trials grow.' }
    ],
    quadratic: [
      { q: 'If discriminant Δ = b² − 4ac is negative, how many real roots exist?', opts: ['0 real roots', '1 repeated root', '2 distinct roots', 'Infinite'], ans: 0, exp: 'Negative Δ gives complex conjugate roots; the parabola never crosses the x-axis.' },
      { q: 'Changing sign of "a" from +1 to −1 flips the parabola:', opts: ['Left to right', 'Upside down', 'Wider', 'Higher'], ans: 1, exp: 'Positive a opens upward (U-shape); negative a opens downward (∩-shape).' }
    ],
    physics: [
      { q: 'If voltage doubles while resistance stays constant, current:', opts: ['Halves', 'Stays the same', 'Doubles', 'Quadruples'], ans: 2, exp: 'I = V/R, so current is directly proportional to voltage.' },
      { q: 'If voltage doubles across a fixed resistor, dissipated power P = V²/R:', opts: ['Doubles', 'Triples', 'Quadruples', 'Halves'], ans: 2, exp: 'Power scales with the square of voltage: 2² = 4×!' }
    ],
    binary: [
      { q: 'Which logic gate outputs 1 ONLY when inputs are different?', opts: ['AND', 'OR', 'XOR', 'NAND'], ans: 2, exp: 'XOR (Exclusive OR) outputs 1 for (1,0) and (0,1).' },
      { q: 'What is decimal value of 8-bit binary 00101010?', opts: ['38', '40', '42', '46'], ans: 2, exp: '32 + 8 + 2 = 42.' }
    ],
    base: [
      { q: 'What is hexadecimal FF in decimal?', opts: ['128', '254', '255', '256'], ans: 2, exp: '15 × 16 + 15 = 240 + 15 = 255 (max 8-bit byte).' },
      { q: 'How many binary bits equal exactly 1 hexadecimal digit?', opts: ['2 bits', '3 bits', '4 bits', '8 bits'], ans: 2, exp: '2⁴ = 16, so each hex digit encodes 4 bits (a nibble).' }
    ],
    speed: [
      { q: 'A train travels 240 km in 3 hours. Its average speed is:', opts: ['60 km/h', '75 km/h', '80 km/h', '90 km/h'], ans: 2, exp: 'v = d/t = 240 / 3 = 80 km/h.' },
      { q: 'On a distance-time graph, a steeper straight line indicates:', opts: ['Slower speed', 'Faster speed', 'Stopped object', 'Deceleration'], ans: 1, exp: 'Slope = Δdistance / Δtime = speed.' }
    ],
    compound: [
      { q: 'By the Rule of 72, ₹1,00,000 at 12% compound interest doubles in about:', opts: ['4 years', '6 years', '8 years', '10 years'], ans: 1, exp: '72 ÷ 12 = 6 years approximately.' },
      { q: 'Why does Compound Interest beat Simple Interest dramatically over 20 years?', opts: ['Higher tax', 'Interest earns interest', 'Lower principal', 'Fixed rate'], ans: 1, exp: 'Exponential compounding grows on both principal and past interest.' }
    ],
    cheat: [
      { q: 'Area of a circle with radius r is:', opts: ['2πr', 'πr²', 'πd²', '4πr²'], ans: 1, exp: 'Circumference is 2πr; area is πr².' },
      { q: '(a + b)² expands to:', opts: ['a² + b²', 'a² + ab + b²', 'a² + 2ab + b²', '2a + 2b'], ans: 2, exp: 'Don’t forget the middle term 2ab!' }
    ],
    pyq: [
      { q: 'In CBSE Class 10 Boards, the sum of probabilities of all elementary events is:', opts: ['0', '0.5', '1', '100'], ans: 2, exp: 'Total probability across the complete sample space is always 1.' },
      { q: 'The mean of the first 5 natural numbers (1, 2, 3, 4, 5) is:', opts: ['2.5', '3', '3.5', '4'], ans: 1, exp: '(1+2+3+4+5) / 5 = 15 / 5 = 3.' }
    ],
    graphs: [
      { q: 'In y = a·sin(b·x) + k, what does parameter "k" control?', opts: ['Amplitude', 'Frequency', 'Vertical shift', 'Slope'], ans: 2, exp: 'k moves the midline of the wave up or down.' },
      { q: 'Where does y = x² − 9 cross the x-axis?', opts: ['x = ±9', 'x = ±3', 'x = 0', 'x = 3 only'], ans: 1, exp: 'x² = 9 → x = +3 and x = −3.' }
    ],
    timetable: [
      { q: 'In classic Pomodoro technique, a focus sprint lasts:', opts: ['10 min', '25 min', '60 min', '90 min'], ans: 1, exp: '25 minutes of deep work followed by a 5-minute break prevents fatigue.' },
      { q: 'What helps memory retention most during revision?', opts: ['Re-reading passively', 'Active recall testing', 'Skipping breaks', 'Multitasking'], ans: 1, exp: 'Retrieving answers from memory strengthens neural pathways.' }
    ]
  };

  /* -------------------------------------------------------------------
     INDIVIDUAL TOOL LAB BUILDERS
     ------------------------------------------------------------------- */
  var LABS = {
    /* 1. AI Math Solver — Live Equation Playground */
    solver: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head">' +
        '    <span class="mh-lab-title">🧪 Interactive Equation Playground</span>' +
        '    <span class="mh-lab-badge">Instant Preview</span>' +
        '  </div>' +
        '  <p style="font-size:.83rem;color:var(--text-600);margin-bottom:10px">Type or pick a function to inspect its live graph, roots &amp; y-intercept instantaneously — even offline.</p>' +
        '  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">' +
        '    <input id="slvExpr" class="mh-input" value="x^2 - 2*x - 3" style="flex:1;min-width:180px" aria-label="Equation to preview">' +
        '    <button type="button" class="mh-btn mh-btn-soft mh-btn-sm" data-se="x^2 - 2*x - 3">Quadratic</button>' +
        '    <button type="button" class="mh-btn mh-btn-soft mh-btn-sm" data-se="sin(x)*2">Wave</button>' +
        '    <button type="button" class="mh-btn mh-btn-soft mh-btn-sm" data-se="0.2*x^3 - x">Cubic</button>' +
        '    <button type="button" class="mh-btn mh-btn-soft mh-btn-sm" data-se="abs(x) - 2">Abs |x|</button>' +
        '  </div>' +
        '  <div class="mh-visual-box" style="padding:10px">' +
        '    <svg id="slvPlot" viewBox="0 0 420 180" style="width:100%;max-height:190px"></svg>' +
        '    <div id="slvStats" style="font-size:.79rem;color:var(--text-600);margin-top:6px;font-family:var(--font-mono)"></div>' +
        '  </div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      var inp = lab.querySelector('#slvExpr'), svg = lab.querySelector('#slvPlot'), stats = lab.querySelector('#slvStats');
      function draw() {
        var fn = safeFn(inp.value);
        if (!fn) { stats.textContent = 'Enter a valid expression in x (e.g. x^2 - 4)'; return; }
        var W = 420, H = 180, xmin = -6, xmax = 6, ymin = -5, ymax = 5;
        var mapX = function (x) { return ((x - xmin) / (xmax - xmin)) * W; };
        var mapY = function (y) { return H - ((y - ymin) / (ymax - ymin)) * H; };
        var path = '', roots = [], prevY = null, prevX = null;
        for (var i = 0; i <= 160; i++) {
          var x = xmin + (i / 160) * (xmax - xmin);
          var y; try { y = fn(x); } catch (_e) { y = NaN; }
          if (!isFinite(y) || Math.abs(y) > 40) { prevY = null; continue; }
          if (prevY !== null && prevY * y <= 0 && Math.abs(y - prevY) < 10) {
            var rx = prevX - prevY * (x - prevX) / (y - prevY || 1);
            var rxFmt = (Math.abs(rx) < 0.01 ? 0 : rx).toFixed(2);
            var dup = roots.some(function (er) { return Math.abs(Number(er) - Number(rxFmt)) < 0.18; });
            if (!dup && roots.length < 6) roots.push(rxFmt);
          }
          var px = mapX(x).toFixed(1), py = mapY(y).toFixed(1);
          path += (prevY === null ? 'M' : 'L') + px + ' ' + py;
          prevY = y; prevX = x;
        }
        var y0 = NaN; try { y0 = fn(0); } catch (_e) {}
        svg.innerHTML =
          '<line x1="0" y1="' + mapY(0) + '" x2="' + W + '" y2="' + mapY(0) + '" stroke="var(--border-strong)" stroke-width="1.2"/>' +
          '<line x1="' + mapX(0) + '" y1="0" x2="' + mapX(0) + '" y2="' + H + '" stroke="var(--border-strong)" stroke-width="1.2"/>' +
          '<path d="' + path + '" fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linejoin="round"/>' +
          (isFinite(y0) && y0 >= ymin && y0 <= ymax ? '<circle cx="' + mapX(0) + '" cy="' + mapY(y0) + '" r="4.5" fill="var(--accent-2)"/>' : '') +
          roots.map(function (r) { return '<circle cx="' + mapX(Number(r)) + '" cy="' + mapY(0) + '" r="4.5" fill="#10b981"/>'; }).join('');
        stats.textContent = 'f(0) = ' + (isFinite(y0) ? y0.toFixed(2) : '—') + '  ·  Approx roots in [-6, 6]: ' + (roots.length ? roots.join(', ') : 'none');
      }
      inp.addEventListener('input', function () { draw(); markLabDone('solver', 'Equation explored!'); });
      lab.querySelectorAll('[data-se]').forEach(function (b) {
        b.addEventListener('click', function () { inp.value = b.dataset.se; draw(); markLabDone('solver', 'Equation explored!'); });
      });
      draw();
    },

    /* 2. Speed Calculator — Live Speed Comparison Race Track */
    speed: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head">' +
        '    <span class="mh-lab-title">🏁 Live Speed Comparison Race</span>' +
        '    <span class="mh-lab-badge">Real-World Scale</span>' +
        '  </div>' +
        '  <p style="font-size:.82rem;color:var(--text-600);margin-bottom:12px">See how your live calculated speed stacks up against athletes, wildlife, trains, and jets.</p>' +
        '  <div id="spdRaceBars"></div>' +
        '  <div class="mh-divider" style="margin:14px 0"></div>' +
        '  <div style="font-size:.8rem;font-weight:700;color:var(--text-800);margin-bottom:6px">Live Distance-Time Slope Graph (slope = speed)</div>' +
        '  <div class="mh-visual-box" style="padding:10px"><svg id="spdSlopeSvg" viewBox="0 0 400 130" style="width:100%;max-height:140px"></svg></div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      var bars = lab.querySelector('#spdRaceBars'), svg = lab.querySelector('#spdSlopeSvg');
      var REFS = [
        { name: 'Walking', kmh: 5, col: '#94a3b8' },
        { name: 'Usain Bolt (peak)', kmh: 44.7, col: '#06b6d4' },
        { name: 'Cheetah', kmh: 112, col: '#f59e0b' },
        { name: 'Vande Bharat', kmh: 160, col: '#10b981' },
        { name: 'Commercial Jet', kmh: 900, col: '#6366f1' }
      ];
      function updateRace() {
        var elMain = document.getElementById('spdResMain');
        var txt = elMain ? elMain.textContent : '60 km/h';
        var kmh = parseFloat(txt) || 60;
        if (/h\s+\d+m/.test(txt)) kmh = 60;
        var list = REFS.concat([{ name: '⚡ Your Speed', kmh: kmh, col: 'var(--accent)' }]).sort(function (a, b) { return b.kmh - a.kmh; });
        var max = Math.max(950, kmh);
        bars.innerHTML = list.map(function (r) {
          var pct = Math.max(2, Math.min(100, (r.kmh / max) * 100));
          return '<div class="mh-race-row">' +
            '<div class="mh-race-meta"><span>' + MH.escapeHtml(r.name) + '</span><span style="font-family:var(--font-mono)">' + r.kmh.toFixed(1) + ' km/h</span></div>' +
            '<div class="mh-race-track"><div class="mh-race-fill" style="width:' + pct.toFixed(1) + '%;background:' + r.col + '"></div></div></div>';
        }).join('');
        // Slope graph over 0..5 hours
        var maxD = Math.max(50, kmh * 5);
        var x2 = 380, y2 = 110 - Math.min(98, (kmh * 5 / maxD) * 95);
        svg.innerHTML =
          '<line x1="36" y1="110" x2="385" y2="110" stroke="var(--border-strong)" stroke-width="1.2"/>' +
          '<line x1="36" y1="12" x2="36" y2="110" stroke="var(--border-strong)" stroke-width="1.2"/>' +
          '<path d="M36 110 L' + x2 + ' ' + y2.toFixed(1) + ' L' + x2 + ' 110 Z" fill="var(--accent-soft)" opacity="0.7"/>' +
          '<line x1="36" y1="110" x2="' + x2 + '" y2="' + y2.toFixed(1) + '" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"/>' +
          '<text x="42" y="24" font-size="11" fill="var(--text-600)" font-family="var(--font-mono)">In 5h: ' + (kmh * 5).toFixed(0) + ' km</text>' +
          '<text x="345" y="125" font-size="10" fill="var(--text-500)">5 hr</text>';
      }
      updateRace();
      document.addEventListener('input', updateRace);
      document.addEventListener('click', function () { setTimeout(updateRace, 40); });
    },

    /* 3. GST Calculator — Live Multi-Item Invoice Builder */
    gst: function () {
      var items = [{ name: 'Laptop Accessory', price: 1500, rate: 18 }, { name: 'Textbook Set', price: 800, rate: 5 }];
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🧾 Interactive Multi-Item Invoice Builder</span><span class="mh-lab-badge">Live Breakdown</span></div>' +
        '  <div id="gstItems" style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px"></div>' +
        '  <div class="mh-btn-row" style="margin-bottom:12px">' +
        '    <button type="button" class="mh-btn mh-btn-soft mh-btn-sm" id="gstAddBtn">+ Add Line Item</button>' +
        '  </div>' +
        '  <div class="mh-grid-3" id="gstInvTotals"></div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      function render() {
        var box = lab.querySelector('#gstItems'), tot = lab.querySelector('#gstInvTotals');
        var sumBase = 0, sumTax = 0;
        box.innerHTML = items.map(function (it, i) {
          var tax = it.price * it.rate / 100;
          sumBase += it.price; sumTax += tax;
          return '<div style="display:grid;grid-template-columns:1.5fr 1fr .8fr auto;gap:6px;align-items:center">' +
            '<input class="mh-input" style="height:38px;font-size:.82rem" data-gn="' + i + '" value="' + MH.escapeHtml(it.name) + '" aria-label="Item name">' +
            '<input type="number" class="mh-input" style="height:38px;font-size:.82rem" data-gp="' + i + '" value="' + it.price + '" min="0" aria-label="Item price">' +
            '<select class="mh-select" style="height:38px;font-size:.82rem" data-gr="' + i + '" aria-label="GST slab">' +
            [0, 5, 12, 18, 28].map(function (s) { return '<option value="' + s + '"' + (s === it.rate ? ' selected' : '') + '>' + s + '%</option>'; }).join('') +
            '</select>' +
            '<button type="button" class="mh-btn mh-btn-ghost mh-btn-sm" data-gd="' + i + '" aria-label="Remove item">×</button></div>';
        }).join('');
        tot.innerHTML =
          '<div class="mh-stat-tile"><div class="mh-stat-lbl">Total Base</div><div class="mh-stat-val">₹' + sumBase.toFixed(0) + '</div></div>' +
          '<div class="mh-stat-tile"><div class="mh-stat-lbl">Total GST</div><div class="mh-stat-val" style="color:var(--accent-dark)">₹' + sumTax.toFixed(2) + '</div></div>' +
          '<div class="mh-stat-tile"><div class="mh-stat-lbl">Grand Total</div><div class="mh-stat-val">₹' + (sumBase + sumTax).toFixed(2) + '</div></div>';
        box.querySelectorAll('[data-gn]').forEach(function (x) { x.oninput = function () { items[+x.dataset.gn].name = x.value; }; });
        box.querySelectorAll('[data-gp]').forEach(function (x) { x.oninput = function () { items[+x.dataset.gp].price = Math.max(0, +x.value || 0); render(); }; });
        box.querySelectorAll('[data-gr]').forEach(function (x) { x.onchange = function () { items[+x.dataset.gr].rate = +x.value; render(); markLabDone('gst', 'Invoice slab tested!'); }; });
        box.querySelectorAll('[data-gd]').forEach(function (x) { x.onclick = function () { items.splice(+x.dataset.gd, 1); render(); }; });
      }
      lab.querySelector('#gstAddBtn').addEventListener('click', function () {
        items.push({ name: 'New Item ' + (items.length + 1), price: 500, rate: 12 });
        render(); markLabDone('gst', 'Invoice built!');
      });
      render();
    },

    /* 4. Age Calculator — Planetary Age Explorer + Live Ticker */
    age: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🪐 Your Age Across the Solar System</span><span class="mh-lab-badge">Live Orbital Math</span></div>' +
        '  <div id="agePlanets" class="mh-grid-3"></div>' +
        '  <div class="mh-divider" style="margin:14px 0"></div>' +
        '  <div id="ageLiveTick" style="text-align:center;font-family:var(--font-mono);font-size:1.05rem;font-weight:700;color:var(--accent-dark)"></div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      var PLANETS = [
        { name: 'Mercury', ratio: 0.2408, icon: '☿' },
        { name: 'Venus', ratio: 0.6152, icon: '♀' },
        { name: 'Mars', ratio: 1.8808, icon: '♂' },
        { name: 'Jupiter', ratio: 11.862, icon: '♃' },
        { name: 'Saturn', ratio: 29.457, icon: '♄' },
        { name: 'Neptune', ratio: 164.79, icon: '♆' }
      ];
      function refresh() {
        var dobEl = document.getElementById('dob');
        var d = dobEl && dobEl.value ? new Date(dobEl.value) : new Date(2008, 4, 15);
        var secs = Math.max(0, (Date.now() - d.getTime()) / 1000);
        var earthYears = secs / (365.2425 * 86400);
        lab.querySelector('#agePlanets').innerHTML = PLANETS.map(function (p) {
          return '<div class="mh-stat-tile"><div class="mh-stat-lbl">' + p.icon + ' ' + p.name + '</div><div class="mh-stat-val">' + (earthYears / p.ratio).toFixed(2) + ' yrs</div></div>';
        }).join('');
        lab.querySelector('#ageLiveTick').textContent = '⏱ You have been alive ~' + Math.floor(secs).toLocaleString('en-IN') + ' seconds';
      }
      refresh();
      var dob = document.getElementById('dob');
      if (dob) dob.addEventListener('change', function () { refresh(); markLabDone('age', 'Planetary age explored!'); });
      var timer = setInterval(refresh, 1000);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
      window.addEventListener('beforeunload', function () { clearInterval(timer); });
    },

    /* 5. BMI Calculator — Interactive Target Weight Planner */
    bmi: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🎯 Interactive Target Weight Planner</span><span class="mh-lab-badge">WHO vs ICMR</span></div>' +
        '  <div class="mh-field">' +
        '    <div class="mh-label-row"><label class="mh-label" for="bmiTargetRng">Explore Target Weight (kg)</label><span class="mh-value-badge" id="bmiTargetLbl">65 kg</span></div>' +
        '    <input type="range" id="bmiTargetRng" class="mh-slider" min="35" max="130" step="0.5" value="65">' +
        '  </div>' +
        '  <div class="mh-grid-3" id="bmiTargetOut" style="margin-top:10px"></div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      var rng = lab.querySelector('#bmiTargetRng'), lbl = lab.querySelector('#bmiTargetLbl'), out = lab.querySelector('#bmiTargetOut');
      function update() {
        var hEl = document.getElementById('height'), wEl = document.getElementById('weight');
        var hm = Math.max(1, (parseFloat(hEl ? hEl.value : 170) || 170) / 100);
        var curW = parseFloat(wEl ? wEl.value : 65) || 65;
        var tgt = parseFloat(rng.value) || 65;
        lbl.textContent = tgt.toFixed(1) + ' kg';
        var tBmi = tgt / (hm * hm);
        var diff = tgt - curW;
        var weeks = Math.abs(diff) / 0.5;
        var icmr = tBmi < 18.5 ? 'Underweight' : (tBmi < 23 ? 'Healthy (ICMR)' : (tBmi < 25 ? 'Overweight (ICMR)' : 'Obese'));
        out.innerHTML =
          '<div class="mh-stat-tile"><div class="mh-stat-lbl">Target BMI</div><div class="mh-stat-val">' + tBmi.toFixed(1) + '</div></div>' +
          '<div class="mh-stat-tile"><div class="mh-stat-lbl">Weight Delta</div><div class="mh-stat-val">' + (diff >= 0 ? '+' : '') + diff.toFixed(1) + ' kg</div></div>' +
          '<div class="mh-stat-tile"><div class="mh-stat-lbl">Zone · ~Pace</div><div class="mh-stat-val" style="font-size:.86rem">' + icmr + ' · ' + Math.round(weeks) + ' wk</div></div>';
      }
      rng.addEventListener('input', function () { update(); markLabDone('bmi', 'Target BMI planned!'); });
      document.addEventListener('input', update);
      update();
    },

    /* 6. Percentage Calculator — Interactive 10x10 Visual Grid & Stacking Myth-Buster */
    percentage: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🟩 Interactive 10×10 Grid &amp; Discount Stacking Lab</span><span class="mh-lab-badge">Tap / Paint</span></div>' +
        '  <div class="mh-grid-2" style="align-items:center">' +
        '    <div>' +
        '      <div class="mh-pct-grid" id="pctGrid100"></div>' +
        '      <div id="pctGridRead" style="text-align:center;font-family:var(--font-mono);font-size:.88rem;font-weight:700;margin-top:8px;color:var(--accent-dark)">42% = 42 / 100 = 0.42</div>' +
        '    </div>' +
        '    <div>' +
        '      <div class="mh-label" style="margin-bottom:6px">Stacking Myth-Buster: +x% then −x%</div>' +
        '      <input type="range" id="pctStackRng" class="mh-slider" min="5" max="80" step="5" value="20">' +
        '      <div id="pctStackRes" class="mh-result-panel" style="padding:12px;font-size:.85rem"></div>' +
        '    </div>' +
        '  </div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      var grid = lab.querySelector('#pctGrid100'), read = lab.querySelector('#pctGridRead');
      var pctVal = 42;
      function drawGrid() {
        grid.innerHTML = Array.from({ length: 100 }, function (_, i) {
          return '<button type="button" class="mh-pct-cell' + (i < pctVal ? ' on' : '') + '" data-pc="' + (i + 1) + '" aria-label="Set ' + (i + 1) + ' percent"></button>';
        }).join('');
        read.textContent = pctVal + '% = ' + pctVal + '/100 = ' + (pctVal / 100).toFixed(2);
        grid.querySelectorAll('.mh-pct-cell').forEach(function (c) {
          c.onclick = function () { pctVal = +c.dataset.pc; drawGrid(); markLabDone('percentage', 'Grid painted!'); };
        });
      }
      var sr = lab.querySelector('#pctStackRng'), sres = lab.querySelector('#pctStackRes');
      function drawStack() {
        var x = +sr.value;
        var after = 100 * (1 + x / 100) * (1 - x / 100);
        sres.innerHTML = 'Start: <strong>₹100</strong> → +' + x + '% = ₹' + (100 + x) + ' → −' + x + '% = <strong>₹' + after.toFixed(2) + '</strong><br>' +
          '<span style="color:var(--red);font-weight:700">Net change: ' + (after - 100).toFixed(2) + '%</span> (always −x²/100%)';
      }
      sr.addEventListener('input', drawStack);
      drawGrid(); drawStack();
    },

    /* 7. Unit Converter — Visual Magnitude Anchor */
    unit: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">📏 Real-World Magnitude Visualizer</span><span class="mh-lab-badge">Live Scale</span></div>' +
        '  <p style="font-size:.82rem;color:var(--text-600);margin-bottom:10px">Enter any value above to compare its magnitude against real-world landmarks.</p>' +
        '  <div id="unitAnchorBars"></div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      var box = lab.querySelector('#unitAnchorBars');
      function update() {
        var v = Math.abs(parseFloat((document.getElementById('inputValue') || {}).value) || 1);
        var o = Math.abs(parseFloat((document.getElementById('outputValue') || {}).value) || v);
        var m = Math.max(v, o, 1);
        var items = [
          { lbl: 'Input Value', val: v, col: 'var(--accent)' },
          { lbl: 'Converted Output', val: o, col: 'var(--accent-2)' },
          { lbl: 'Reference ×10', val: m * 0.65, col: '#94a3b8' }
        ];
        box.innerHTML = items.map(function (it) {
          var w = Math.max(4, Math.min(100, (Math.log10(it.val + 1) / Math.log10(m + 2)) * 100));
          return '<div class="mh-race-row"><div class="mh-race-meta"><span>' + it.lbl + '</span><span style="font-family:var(--font-mono)">' + it.val.toLocaleString(undefined, { maximumFractionDigits: 3 }) + '</span></div>' +
            '<div class="mh-race-track"><div class="mh-race-fill" style="width:' + w.toFixed(1) + '%;background:' + it.col + '"></div></div></div>';
        }).join('');
      }
      document.addEventListener('input', update);
      document.addEventListener('change', update);
      update();
    },

    /* 8. Trigonometry — Angle Target Mini-Game */
    trig: function () {
      var targets = [
        { label: 'sin(θ) ≈ 0.50 (Q1 or Q2)', check: function (rad) { return Math.abs(Math.sin(rad) - 0.5) < 0.04; } },
        { label: 'cos(θ) ≈ −0.50', check: function (rad) { return Math.abs(Math.cos(rad) + 0.5) < 0.04; } },
        { label: 'sin(θ) ≈ cos(θ) (45° or 225°)', check: function (rad) { return Math.abs(Math.sin(rad) - Math.cos(rad)) < 0.05; } },
        { label: 'sin(θ) ≈ −0.87 (240° or 300°)', check: function (rad) { return Math.abs(Math.sin(rad) + 0.866) < 0.04; } }
      ];
      var ti = 0;
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🎯 Angle Target Challenge</span><span class="mh-lab-badge">Drag Slider</span></div>' +
        '  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
        '    <div style="font-weight:700;font-size:.94rem" id="trigGoal"></div>' +
        '    <button type="button" class="mh-btn mh-btn-soft mh-btn-sm" id="trigNextGoal">Next Target</button>' +
        '  </div>' +
        '  <div id="trigGoalStatus" style="margin-top:8px;font-size:.84rem;color:var(--text-600)">Move the angle slider above to lock onto the target!</div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      function check() {
        var rEl = document.getElementById('angleRange');
        var deg = rEl ? parseFloat(rEl.value) : 0;
        var rad = deg * Math.PI / 180;
        lab.querySelector('#trigGoal').textContent = 'Target: ' + targets[ti].label;
        var ok = targets[ti].check(rad);
        var st = lab.querySelector('#trigGoalStatus');
        if (ok) {
          st.innerHTML = '<span style="color:#059669;font-weight:700">✓ Locked in at ' + deg.toFixed(0) + '°! Great intuition!</span>';
          markLabDone('trig', 'Angle target locked!');
        } else {
          st.textContent = 'Current θ = ' + deg.toFixed(0) + '° · sin=' + Math.sin(rad).toFixed(2) + ' · cos=' + Math.cos(rad).toFixed(2);
        }
      }
      lab.querySelector('#trigNextGoal').addEventListener('click', function () { ti = (ti + 1) % targets.length; check(); });
      document.addEventListener('input', check);
      check();
    },

    /* 9. Calculus — Integral Bounds [a, b] Explorer */
    calculus: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">📐 Interactive Integral Bounds Lab [a, b]</span><span class="mh-lab-badge">Live Area</span></div>' +
        '  <div class="mh-grid-2">' +
        '    <div class="mh-field"><div class="mh-label-row"><label class="mh-label" for="calA">Lower Bound a</label><span class="mh-value-badge" id="calALbl">0</span></div><input type="range" id="calA" class="mh-slider" min="-3" max="2" step="0.5" value="0"></div>' +
        '    <div class="mh-field"><div class="mh-label-row"><label class="mh-label" for="calB">Upper Bound b</label><span class="mh-value-badge" id="calBLbl">3</span></div><input type="range" id="calB" class="mh-slider" min="0" max="5" step="0.5" value="3"></div>' +
        '  </div>' +
        '  <div class="mh-grid-3" id="calIntStats" style="margin-top:10px"></div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      var aEl = lab.querySelector('#calA'), bEl = lab.querySelector('#calB');
      function update() {
        var a = +aEl.value, b = +bEl.value;
        if (b <= a) { b = a + 0.5; }
        lab.querySelector('#calALbl').textContent = a;
        lab.querySelector('#calBLbl').textContent = b;
        var f = function (x) { return 0.25 * x * x + 0.5; };
        var n = 100, dx = (b - a) / n, area = 0;
        for (var i = 0; i < n; i++) area += f(a + (i + 0.5) * dx) * dx;
        var exact = (b * b * b - a * a * a) / 12 + 0.5 * (b - a);
        lab.querySelector('#calIntStats').innerHTML =
          '<div class="mh-stat-tile"><div class="mh-stat-lbl">∫(0.25x²+0.5) dx</div><div class="mh-stat-val">' + exact.toFixed(3) + '</div></div>' +
          '<div class="mh-stat-tile"><div class="mh-stat-lbl">Midpoint n=100</div><div class="mh-stat-val">' + area.toFixed(3) + '</div></div>' +
          '<div class="mh-stat-tile"><div class="mh-stat-lbl">Abs Error</div><div class="mh-stat-val">' + Math.abs(exact - area).toFixed(5) + '</div></div>';
      }
      aEl.addEventListener('input', function () { update(); markLabDone('calculus', 'Integral bounds tested!'); });
      bEl.addEventListener('input', function () { update(); markLabDone('calculus', 'Integral bounds tested!'); });
      update();
    },

    /* 10. Matrix Engine — Live 2D Transform Presets */
    matrix: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🧭 One-Tap Geometric Transform Presets</span><span class="mh-lab-badge">Live Basis</span></div>' +
        '  <div class="mh-chips">' +
        '    <button type="button" class="mh-chip" data-mp="1,0,0,1">Identity</button>' +
        '    <button type="button" class="mh-chip" data-mp="0.71,-0.71,0.71,0.71">Rotate 45°</button>' +
        '    <button type="button" class="mh-chip" data-mp="1,0.8,0,1">Shear X</button>' +
        '    <button type="button" class="mh-chip" data-mp="-1,0,0,1">Reflect Y</button>' +
        '    <button type="button" class="mh-chip" data-mp="1.5,0,0,0.6">Stretch</button>' +
        '    <button type="button" class="mh-chip" data-mp="1,2,0.5,1">Collapse (det=0)</button>' +
        '  </div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      lab.querySelectorAll('[data-mp]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var vals = btn.dataset.mp.split(',').map(Number);
          var inputs = document.querySelectorAll('#matA input');
          if (inputs.length >= 4) {
            inputs[0].value = vals[0]; inputs[1].value = vals[1];
            inputs[2].value = vals[2]; inputs[3].value = vals[3];
            inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
            markLabDone('matrix', 'Matrix transform applied!');
          }
        });
      });
    },

    /* 11. Probability — Interactive Monty Hall Mini-Game */
    probability: function () {
      var stats = { swWin: 0, swTot: 0, stWin: 0, stTot: 0 };
      var prize = 0, pick = -1, reveal = -1, stage = 0;
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🚪 Monty Hall Paradox Mini-Game</span><span class="mh-lab-badge">Play &amp; Prove</span></div>' +
        '  <p style="font-size:.82rem;color:var(--text-600);margin-bottom:10px" id="mhMsg">Pick a door! One hides a prize; two hide goats. Watch why SWITCHING wins ~67%.</p>' +
        '  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:10px" id="mhDoors"></div>' +
        '  <div class="mh-btn-row" id="mhActions" style="margin-bottom:10px"></div>' +
        '  <div class="mh-grid-2" id="mhStats"></div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      function render() {
        var doors = lab.querySelector('#mhDoors'), acts = lab.querySelector('#mhActions'), st = lab.querySelector('#mhStats');
        doors.innerHTML = [0, 1, 2].map(function (i) {
          var txt = 'Door ' + (i + 1);
          var bg = 'var(--surface)';
          if (stage === 1 && i === reveal) { txt = '🐐 Goat'; bg = 'var(--red-soft)'; }
          if (stage === 2) {
            if (i === prize) { txt = '🏆 Prize!'; bg = 'var(--green-soft)'; }
            else { txt = '🐐 Goat'; bg = 'var(--red-soft)'; }
          }
          var sel = i === pick ? 'border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-glow)' : '';
          return '<button type="button" class="mh-btn mh-btn-ghost" data-dr="' + i + '" style="height:66px;font-size:.92rem;background:' + bg + ';' + sel + '">' + txt + '</button>';
        }).join('');
        doors.querySelectorAll('[data-dr]').forEach(function (b) {
          b.disabled = stage !== 0;
          b.onclick = function () {
            pick = +b.dataset.dr;
            var opts = [0, 1, 2].filter(function (x) { return x !== pick && x !== prize; });
            reveal = opts[Math.floor(Math.random() * opts.length)];
            stage = 1;
            lab.querySelector('#mhMsg').textContent = 'Host opens Door ' + (reveal + 1) + ' (goat). Do you STAY with Door ' + (pick + 1) + ' or SWITCH?';
            render();
          };
        });
        if (stage === 1) {
          var other = [0, 1, 2].find(function (x) { return x !== pick && x !== reveal; });
          acts.innerHTML =
            '<button type="button" class="mh-btn mh-btn-soft mh-btn-sm" id="mhStay">Stay (Door ' + (pick + 1) + ')</button>' +
            '<button type="button" class="mh-btn mh-btn-primary mh-btn-sm" id="mhSwitch">Switch (Door ' + (other + 1) + ')</button>';
          acts.querySelector('#mhStay').onclick = function () {
            var win = pick === prize; stats.stTot++; if (win) stats.stWin++;
            stage = 2; lab.querySelector('#mhMsg').textContent = win ? 'You stayed and WON!' : 'You stayed and got a goat!';
            if (win) MH.celebrate(acts); markLabDone('probability', 'Monty Hall tested!'); render();
          };
          acts.querySelector('#mhSwitch').onclick = function () {
            pick = other; var win = pick === prize; stats.swTot++; if (win) stats.swWin++;
            stage = 2; lab.querySelector('#mhMsg').textContent = win ? 'You switched and WON! 🎉' : 'Switched and got a goat — keep playing to see 2/3!';
            if (win) MH.celebrate(acts); markLabDone('probability', 'Monty Hall tested!'); render();
          };
        } else if (stage === 2) {
          acts.innerHTML = '<button type="button" class="mh-btn mh-btn-primary mh-btn-sm" id="mhAgain">Play Again</button>';
          acts.querySelector('#mhAgain').onclick = function () { prize = Math.floor(Math.random() * 3); pick = -1; reveal = -1; stage = 0; lab.querySelector('#mhMsg').textContent = 'Pick a door!'; render(); };
        } else { acts.innerHTML = ''; }
        st.innerHTML =
          '<div class="mh-stat-tile"><div class="mh-stat-lbl">Switch Win Rate</div><div class="mh-stat-val">' + (stats.swTot ? Math.round(stats.swWin / stats.swTot * 100) + '%' : '—') + ' (' + stats.swWin + '/' + stats.swTot + ')</div></div>' +
          '<div class="mh-stat-tile"><div class="mh-stat-lbl">Stay Win Rate</div><div class="mh-stat-val">' + (stats.stTot ? Math.round(stats.stWin / stats.stTot * 100) + '%' : '—') + ' (' + stats.stWin + '/' + stats.stTot + ')</div></div>';
      }
      prize = Math.floor(Math.random() * 3);
      render();
    },

    /* 12. Quadratic Solver — Match the Target Parabola Game */
    quadratic: function () {
      var target = { a: 1, b: -2, c: -3 };
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🎮 Match the Mystery Parabola</span><span class="mh-lab-badge">Visual Puzzle</span></div>' +
        '  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px">' +
        '    <span id="qdStatus" style="font-size:.86rem;font-weight:600;color:var(--text-800)">Match the dashed curve using sliders a, b, c!</span>' +
        '    <button type="button" class="mh-btn mh-btn-soft mh-btn-sm" id="qdNew">New Puzzle</button>' +
        '  </div>' +
        '  <div class="mh-visual-box" style="padding:10px"><svg id="qdGameSvg" viewBox="0 0 360 150" style="width:100%;max-height:160px"></svg></div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      function render() {
        var a = parseFloat((document.getElementById('valA') || {}).value) || 1;
        var b = parseFloat((document.getElementById('valB') || {}).value) || 0;
        var c = parseFloat((document.getElementById('valC') || {}).value) || 0;
        var W = 360, H = 150, mapX = function (x) { return (x + 5) / 10 * W; }, mapY = function (y) { return H - (y + 6) / 14 * H; };
        var pT = '', pU = '';
        for (var i = 0; i <= 80; i++) {
          var x = -5 + i / 8;
          var yt = target.a * x * x + target.b * x + target.c;
          var yu = a * x * x + b * x + c;
          pT += (i ? 'L' : 'M') + mapX(x).toFixed(1) + ' ' + mapY(yt).toFixed(1);
          pU += (i ? 'L' : 'M') + mapX(x).toFixed(1) + ' ' + mapY(yu).toFixed(1);
        }
        lab.querySelector('#qdGameSvg').innerHTML =
          '<line x1="0" y1="' + mapY(0) + '" x2="' + W + '" y2="' + mapY(0) + '" stroke="var(--border-strong)"/>' +
          '<line x1="' + mapX(0) + '" y1="0" x2="' + mapX(0) + '" y2="' + H + '" stroke="var(--border-strong)"/>' +
          '<path d="' + pT + '" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-dasharray="6 5"/>' +
          '<path d="' + pU + '" fill="none" stroke="var(--accent)" stroke-width="2.6"/>';
        var diff = Math.abs(a - target.a) + Math.abs(b - target.b) + Math.abs(c - target.c);
        var st = lab.querySelector('#qdStatus');
        if (diff < 0.35) {
          st.innerHTML = '<span style="color:#059669">✓ Exact Match! Target was y = ' + target.a + 'x² + (' + target.b + ')x + (' + target.c + ')</span>';
          markLabDone('quadratic', 'Parabola matched!');
        } else {
          st.textContent = 'Gap score: ' + diff.toFixed(1) + ' (aim below 0.35!) · Dashed = target';
        }
      }
      lab.querySelector('#qdNew').onclick = function () {
        target = {
          a: [-1, 0.5, 1, 1.5, 2][Math.floor(Math.random() * 5)],
          b: Math.floor(Math.random() * 5) - 2,
          c: Math.floor(Math.random() * 5) - 2
        };
        render();
      };
      document.addEventListener('input', render);
      render();
    },

    /* 13. Ohm's Law — Interactive Power Switch & V-I Curve */
    physics: function () {
      var on = true;
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🔌 Live Switch &amp; V-I Characteristic Curve</span><span class="mh-lab-badge">Interactive</span></div>' +
        '  <div class="mh-btn-row" style="margin-bottom:10px">' +
        '    <button type="button" class="mh-btn mh-btn-primary mh-btn-sm" id="phySwitchBtn">Switch: ON</button>' +
        '    <span id="phySafety" style="font-size:.82rem;font-weight:700;color:#059669">Circuit Normal</span>' +
        '  </div>' +
        '  <div class="mh-visual-box" style="padding:10px"><svg id="phyViSvg" viewBox="0 0 380 130" style="width:100%;max-height:140px"></svg></div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      function draw() {
        var V = parseFloat((document.getElementById('resV') || {}).textContent) || 12;
        var R = parseFloat((document.getElementById('resR') || {}).textContent) || 6;
        var I = on ? (V / Math.max(0.1, R)) : 0;
        var P = V * I;
        var saf = lab.querySelector('#phySafety');
        if (!on) { saf.textContent = 'Open Circuit — 0 A flowing'; saf.style.color = 'var(--text-500)'; }
        else if (P > 60) { saf.textContent = '⚠ Overload! ' + P.toFixed(1) + ' W dissipated'; saf.style.color = '#dc2626'; }
        else { saf.textContent = '✓ Flowing ' + I.toFixed(2) + ' A (' + P.toFixed(1) + ' W)'; saf.style.color = '#059669'; }
        var flow = document.getElementById('circuitFlow');
        if (flow) flow.style.opacity = on ? '1' : '0.12';
        var W = 380, H = 130, x2 = 355, maxV = Math.max(24, V * 1.4), maxI = maxV / Math.max(0.5, R);
        var px = 38 + (V / maxV) * (x2 - 38), py = 110 - (I / Math.max(0.1, maxI)) * 90;
        lab.querySelector('#phyViSvg').innerHTML =
          '<line x1="38" y1="110" x2="360" y2="110" stroke="var(--border-strong)"/>' +
          '<line x1="38" y1="14" x2="38" y2="110" stroke="var(--border-strong)"/>' +
          '<line x1="38" y1="110" x2="355" y2="20" stroke="var(--accent)" stroke-width="2.4" stroke-dasharray="' + (on ? 'none' : '5 5') + '"/>' +
          '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="6" fill="' + (P > 60 ? '#dc2626' : '#10b981') + '"/>' +
          '<text x="44" y="24" font-size="10.5" fill="var(--text-600)" font-family="var(--font-mono)">Slope = 1/R = ' + (1 / Math.max(0.1, R)).toFixed(3) + ' S</text>';
      }
      lab.querySelector('#phySwitchBtn').onclick = function (e) {
        on = !on;
        e.currentTarget.textContent = on ? 'Switch: ON' : 'Switch: OFF';
        markLabDone('physics', 'Circuit switch tested!');
        draw();
      };
      document.addEventListener('input', draw);
      draw();
    },

    /* 14. Binary Logic — 8-Bit Decimal Target Game */
    binary: function () {
      var target = 42;
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">💡 Binary Builder Challenge</span><span class="mh-lab-badge">LED Game</span></div>' +
        '  <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">' +
        '    <div style="font-size:.95rem;font-weight:700">Toggle Input A bits above to equal: <span id="binGoal" class="mh-value-badge" style="font-size:1rem">' + target + '</span></div>' +
        '    <button type="button" class="mh-btn mh-btn-soft mh-btn-sm" id="binNewBtn">New Target</button>' +
        '  </div>' +
        '  <div id="binGoalMsg" style="margin-top:8px;font-size:.84rem;color:var(--text-600)"></div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      function check() {
        var cur = parseInt((document.getElementById('decA') || {}).value, 10) || 0;
        var msg = lab.querySelector('#binGoalMsg');
        if (cur === target) {
          msg.innerHTML = '<span style="color:#059669;font-weight:700">✓ Boom! ' + target + ' = ' + target.toString(2).padStart(8, '0') + '₂</span>';
          markLabDone('binary', 'Binary target built!');
        } else {
          msg.textContent = 'Current A = ' + cur + ' (' + (cur < target ? 'too low ↑' : 'too high ↓') + ')';
        }
      }
      lab.querySelector('#binNewBtn').onclick = function () { target = 5 + Math.floor(Math.random() * 240); lab.querySelector('#binGoal').textContent = target; check(); };
      document.addEventListener('click', function () { setTimeout(check, 25); });
      document.addEventListener('input', check);
      check();
    },

    /* 15. Base Switcher — Live RGB / Hex Color Mixer */
    base: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🎨 Live RGB ⇄ Hex ⇄ Binary Color Mixer</span><span class="mh-lab-badge">Real-Time</span></div>' +
        '  <div class="mh-grid-2" style="align-items:center">' +
        '    <div style="display:flex;flex-direction:column;gap:6px">' +
        '      <label class="mh-label">R: <span id="mxR">79</span><input type="range" id="rngR" class="mh-slider" min="0" max="255" value="79"></label>' +
        '      <label class="mh-label">G: <span id="mxG">70</span><input type="range" id="rngG" class="mh-slider" min="0" max="255" value="70"></label>' +
        '      <label class="mh-label">B: <span id="mxB">229</span><input type="range" id="rngB" class="mh-slider" min="0" max="255" value="229"></label>' +
        '    </div>' +
        '    <div id="mxBox" style="border-radius:16px;padding:22px;text-align:center;color:#fff;font-family:var(--font-mono);font-weight:700;text-shadow:0 1px 4px rgba(0,0,0,.45)">#4F46E5</div>' +
        '  </div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      function draw() {
        var r = +lab.querySelector('#rngR').value, g = +lab.querySelector('#rngG').value, b = +lab.querySelector('#rngB').value;
        lab.querySelector('#mxR').textContent = r; lab.querySelector('#mxG').textContent = g; lab.querySelector('#mxB').textContent = b;
        var hex = '#' + [r, g, b].map(function (n) { return n.toString(16).padStart(2, '0').toUpperCase(); }).join('');
        var box = lab.querySelector('#mxBox');
        box.style.background = hex;
        box.innerHTML = hex + '<br><span style="font-size:.72rem;opacity:.92">dec(' + r + ',' + g + ',' + b + ')</span>';
      }
      ['#rngR', '#rngG', '#rngB'].forEach(function (s) {
        lab.querySelector(s).addEventListener('input', function () { draw(); markLabDone('base', 'RGB hex mixed!'); });
      });
      draw();
    },

    /* 16. Compound Interest — Scenario Battle & Inflation Toggle */
    compound: function () {
      var inf = false;
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">📊 Lump Sum vs Simple vs SIP Battle</span><span class="mh-lab-badge">Real Value</span></div>' +
        '  <div class="mh-btn-row" style="margin-bottom:10px">' +
        '    <button type="button" class="mh-btn mh-btn-soft mh-btn-sm" id="ciInfBtn">Inflation Adjustment (6%): OFF</button>' +
        '  </div>' +
        '  <div id="ciBattleBars"></div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      function draw() {
        var P = parseFloat((document.getElementById('prin') || {}).value) || 100000;
        var r = (parseFloat((document.getElementById('rate') || {}).value) || 12) / 100;
        var t = parseFloat((document.getElementById('time') || {}).value) || 10;
        var disc = inf ? Math.pow(1.06, t) : 1;
        var simple = (P * (1 + r * t)) / disc;
        var comp = (P * Math.pow(1 + r, t)) / disc;
        var early = (P * Math.pow(1 + r, t + 5)) / (inf ? Math.pow(1.06, t + 5) : 1);
        var mx = Math.max(simple, comp, early, 1);
        lab.querySelector('#ciBattleBars').innerHTML = [
          { n: 'Simple Interest (' + t + 'y)', v: simple, c: '#94a3b8' },
          { n: 'Compound Interest (' + t + 'y)', v: comp, c: '#059669' },
          { n: 'Start 5 Yrs Earlier (' + (t + 5) + 'y)', v: early, c: '#6366f1' }
        ].map(function (row) {
          return '<div class="mh-race-row"><div class="mh-race-meta"><span>' + row.n + '</span><span style="font-family:var(--font-mono)">₹' + Math.round(row.v).toLocaleString('en-IN') + '</span></div>' +
            '<div class="mh-race-track"><div class="mh-race-fill" style="width:' + Math.max(4, row.v / mx * 100).toFixed(1) + '%;background:' + row.c + '"></div></div></div>';
        }).join('');
      }
      lab.querySelector('#ciInfBtn').onclick = function (e) {
        inf = !inf;
        e.currentTarget.textContent = 'Inflation Adjustment (6%): ' + (inf ? 'ON' : 'OFF');
        markLabDone('compound', 'Inflation impact compared!');
        draw();
      };
      document.addEventListener('input', draw);
      draw();
    },

    /* 17. NCERT Hub — Study Readiness Tracker */
    ncert: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">📚 Study Tracker &amp; Quick Self-Check</span><span class="mh-lab-badge">Saved Locally</span></div>' +
        '  <p style="font-size:.82rem;color:var(--text-600);margin-bottom:8px">Tap any textbook card above to explore, and track chapters you finish revising today.</p>' +
        '  <div class="mh-chips" id="ncTrackBtns">' +
        ['Maths Ch.1–3', 'Maths Ch.4–7', 'Physics Core', 'Chemistry Core', 'Sample Revision'].map(function (lbl, i) {
          return '<button type="button" class="mh-chip" data-ncc="' + i + '">○ ' + lbl + '</button>';
        }).join('') +
        '  </div>' +
        '  <div style="margin-top:10px" class="mh-xp-bar"><div class="mh-xp-fill" id="ncBar" style="width:0%"></div></div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      var key = 'mh_ncert_done_v1';
      var done = []; try { done = JSON.parse(localStorage.getItem(key) || '[]'); } catch (_e) {}
      function sync() {
        lab.querySelectorAll('[data-ncc]').forEach(function (b) {
          var on = done.indexOf(+b.dataset.ncc) !== -1;
          b.classList.toggle('active', on);
          b.textContent = (on ? '✓ ' : '○ ') + b.textContent.slice(2);
        });
        lab.querySelector('#ncBar').style.width = (done.length / 5 * 100) + '%';
      }
      lab.querySelectorAll('[data-ncc]').forEach(function (b) {
        b.onclick = function () {
          var id = +b.dataset.ncc, idx = done.indexOf(id);
          if (idx === -1) { done.push(id); markLabDone('ncert', 'Chapter progress saved!'); } else done.splice(idx, 1);
          try { localStorage.setItem(key, JSON.stringify(done)); } catch (_e) {}
          sync();
        };
      });
      sync();
    },

    /* 18. Formula Cheat Sheet — Interactive Flip Flashcard Studio */
    cheat: function () {
      var CARDS = [
        { q: 'Quadratic Formula', a: 'x = (−b ± √(b² − 4ac)) / 2a' },
        { q: 'Distance Formula', a: 'd = √((x₂ − x₁)² + (y₂ − y₁)²)' },
        { q: 'Volume of Sphere', a: 'V = (4/3) πr³' },
        { q: 'Euler\'s Identity', a: 'e^(iπ) + 1 = 0' },
        { q: 'Ohm\'s Law', a: 'V = I × R  ·  P = V × I' },
        { q: 'Compound Interest', a: 'A = P(1 + r/n)^(nt)' }
      ];
      var i = 0, flipped = false;
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🃏 Active Recall Flashcard Studio</span><span class="mh-lab-badge">Tap to Flip</span></div>' +
        '  <button type="button" id="chCard" class="mh-result-panel" style="width:100%;text-align:center;cursor:pointer;padding:24px;border:1.5px solid var(--cat-border)">' +
        '    <div class="mh-stat-lbl" id="chSide">QUESTION</div>' +
        '    <div style="font-family:var(--font-display);font-size:1.25rem;font-weight:700;color:var(--text-900);margin-top:6px" id="chTxt"></div>' +
        '  </button>' +
        '  <div class="mh-btn-row" style="margin-top:10px;justify-content:center">' +
        '    <button type="button" class="mh-btn mh-btn-ghost mh-btn-sm" id="chPrev">← Prev</button>' +
        '    <button type="button" class="mh-btn mh-btn-soft mh-btn-sm" id="chFlip">Flip Card</button>' +
        '    <button type="button" class="mh-btn mh-btn-primary mh-btn-sm" id="chNext">Next →</button>' +
        '  </div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      function draw() {
        lab.querySelector('#chSide').textContent = flipped ? 'ANSWER (' + (i + 1) + '/' + CARDS.length + ')' : 'PROMPT (' + (i + 1) + '/' + CARDS.length + ')';
        lab.querySelector('#chTxt').textContent = flipped ? CARDS[i].a : CARDS[i].q;
      }
      var flip = function () { flipped = !flipped; draw(); if (flipped) markLabDone('cheat', 'Flashcard practiced!'); };
      lab.querySelector('#chCard').onclick = flip;
      lab.querySelector('#chFlip').onclick = flip;
      lab.querySelector('#chPrev').onclick = function () { i = (i - 1 + CARDS.length) % CARDS.length; flipped = false; draw(); };
      lab.querySelector('#chNext').onclick = function () { i = (i + 1) % CARDS.length; flipped = false; draw(); };
      draw();
    },

    /* 19. PYQ — Timed Rapid Revision Sprint */
    pyq: function () {
      var SPRINT = [
        { q: 'sin(30°) × cos(60°) = ?', a: '1/4' },
        { q: 'Derivative of eˣ = ?', a: 'eˣ' },
        { q: 'HCF of 12 and 18 = ?', a: '6' },
        { q: 'Sum of interior angles of triangle = ?', a: '180°' }
      ];
      var i = 0;
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">⚡ Rapid Exam Recall Sprint</span><span class="mh-lab-badge">CBSE Mode</span></div>' +
        '  <div style="font-size:.98rem;font-weight:700" id="pyqQ"></div>' +
        '  <div id="pyqA" style="display:none;margin-top:8px;padding:10px;border-radius:10px;background:var(--green-soft);font-family:var(--font-mono);font-weight:700;color:#065f46"></div>' +
        '  <div class="mh-btn-row" style="margin-top:10px">' +
        '    <button type="button" class="mh-btn mh-btn-soft mh-btn-sm" id="pyqRev">Reveal Answer</button>' +
        '    <button type="button" class="mh-btn mh-btn-primary mh-btn-sm" id="pyqNext">Next Prompt →</button>' +
        '  </div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      function draw() { lab.querySelector('#pyqQ').textContent = SPRINT[i].q; lab.querySelector('#pyqA').style.display = 'none'; lab.querySelector('#pyqA').textContent = SPRINT[i].a; }
      lab.querySelector('#pyqRev').onclick = function () { lab.querySelector('#pyqA').style.display = 'block'; markLabDone('pyq', 'Revision prompt practiced!'); };
      lab.querySelector('#pyqNext').onclick = function () { i = (i + 1) % SPRINT.length; draw(); };
      draw();
    },

    /* 20. Graph Plotter — Live Parametric a, b, k Sliders */
    graphs: function () {
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🎛 Live Wave Transform Controls (a·sin(b·x) + k)</span><span class="mh-lab-badge">Real-Time</span></div>' +
        '  <div class="mh-grid-3">' +
        '    <label class="mh-label">Amplitude a: <span id="gAL">2</span><input type="range" id="gA" class="mh-slider" min="0.5" max="4" step="0.25" value="2"></label>' +
        '    <label class="mh-label">Frequency b: <span id="gBL">1</span><input type="range" id="gB" class="mh-slider" min="0.5" max="4" step="0.25" value="1"></label>' +
        '    <label class="mh-label">Shift k: <span id="gKL">0</span><input type="range" id="gK" class="mh-slider" min="-3" max="3" step="0.5" value="0"></label>' +
        '  </div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      function push() {
        var a = +lab.querySelector('#gA').value, b = +lab.querySelector('#gB').value, k = +lab.querySelector('#gK').value;
        lab.querySelector('#gAL').textContent = a; lab.querySelector('#gBL').textContent = b; lab.querySelector('#gKL').textContent = k;
        var f1 = document.getElementById('funcInput');
        if (f1) {
          f1.value = a + '*sin(' + b + '*x)+' + k;
          var pb = document.getElementById('plotBtn');
          if (pb) pb.click();
          markLabDone('graphs', 'Live wave transformed!');
        }
      }
      ['#gA', '#gB', '#gK'].forEach(function (s) { lab.querySelector(s).addEventListener('input', push); });
    },

    /* 21. Study Timer — Offline Web Audio Calming Focus Sound Synth */
    timetable: function () {
      var audioCtx = null, noiseNode = null, playing = false;
      var lab = el(
        '<div class="mh-lab-card">' +
        '  <div class="mh-lab-head"><span class="mh-lab-title">🎧 Ambient Focus Audio Lab</span><span class="mh-lab-badge">Offline Synth</span></div>' +
        '  <p style="font-size:.82rem;color:var(--text-600);margin-bottom:10px">Soft synthesized brown-noise rain to help you lock into deep study — zero downloads, works offline.</p>' +
        '  <div class="mh-btn-row">' +
        '    <button type="button" class="mh-btn mh-btn-primary mh-btn-sm" id="ttNoiseBtn">▶ Play Soft Rain</button>' +
        '    <button type="button" class="mh-btn mh-btn-soft mh-btn-sm" id="ttChimeBtn">🔔 Test Chime</button>' +
        '  </div>' +
        '</div>'
      );
      mountAfterWorkbench(lab);
      function getCtx() { if (!audioCtx) { var C = window.AudioContext || window.webkitAudioContext; if (C) audioCtx = new C(); } return audioCtx; }
      lab.querySelector('#ttNoiseBtn').onclick = function (e) {
        var ctx = getCtx(); if (!ctx) return;
        if (playing) {
          if (noiseNode) { try { noiseNode.stop(); } catch (_e) {} noiseNode = null; }
          playing = false; e.currentTarget.textContent = '▶ Play Soft Rain';
        } else {
          if (ctx.state === 'suspended') ctx.resume();
          var buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
          var data = buf.getChannelData(0), lastOut = 0;
          for (var i = 0; i < data.length; i++) {
            var w = Math.random() * 2 - 1;
            data[i] = (lastOut + (0.02 * w)) / 1.02;
            lastOut = data[i]; data[i] *= 1.8;
          }
          var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
          var gain = ctx.createGain(); gain.gain.value = 0.08;
          src.connect(gain); gain.connect(ctx.destination); src.start();
          noiseNode = src; playing = true;
          e.currentTarget.textContent = '⏸ Pause Rain';
          markLabDone('timetable', 'Focus ambience activated!');
        }
      };
      lab.querySelector('#ttChimeBtn').onclick = function () {
        var ctx = getCtx(); if (!ctx) return;
        if (ctx.state === 'suspended') ctx.resume();
        var osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = 'sine'; osc.frequency.value = 528;
        g.gain.setValueAtTime(0.12, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
        osc.connect(g); g.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.95);
      };
    }
  };

  /* Auto-detect current tool page and mount its lab + challenge! */
  function autoMount() {
    var path = (window.location.pathname || '').split('/').pop().replace('.html', '') || '';
    if (!path || path === 'index' || !MH.BY_ID[path]) return;
    if (LABS[path]) {
      try { LABS[path](); } catch (err) { console.warn('MHLab error on', path, err); }
    }
    var qs = CHALLENGES[path];
    if (qs && qs.length) {
      var host = document.createElement('div');
      host.id = 'mhChallengeHost';
      mountAfterWorkbench(host);
      MH.mountChallenge(host, { id: path, title: MH.BY_ID[path].name + ' Quick Challenge', questions: qs });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoMount);
  else setTimeout(autoMount, 0);
})();
