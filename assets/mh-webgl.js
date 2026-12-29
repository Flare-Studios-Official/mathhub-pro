/* =====================================================================
   MathHub Pro — Pure WebGL 2 Morphing Geometry & Shader Engine
   Zero external libraries (~14KB raw). Works offline & on mobile!
   Features:
     - GPU vertex-shader morphing between 6 real 3D mathematical manifolds:
       (Sphere, Torus, Cube Lattice, Trefoil Knot, Double Helix, Wave Saddle)
     - Organic Aurora liquid shader background
     - Real-time 3D Mathematical Surface Lab (z = f(x, y)) with orbit/touch
     - Adaptive DPR & particle density, IntersectionObserver offscreen pause,
       visibilitychange pause, resource disposal & graceful 2D fallback
   ===================================================================== */
(function () {
  'use strict';

  var reduceMotion = function () {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  };

  function getPerfTier() {
    var cores = navigator.hardwareConcurrency || 4;
    var mem = navigator.deviceMemory || 4;
    var isSmall = window.innerWidth < 640;
    if (reduceMotion() || cores <= 2 || mem <= 2) return 'low';
    if (isSmall || cores <= 4 || mem <= 4) return 'mid';
    return 'high';
  }

  function compileShader(gl, type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('MHWebGL shader error:', gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    var vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    var fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('MHWebGL link error:', gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  function getGL(canvas) {
    try {
      var opts = { alpha: true, antialias: true, powerPreference: 'default', preserveDrawingBuffer: false };
      return canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
    } catch (_e) {
      return null;
    }
  }

  /* -------------------------------------------------------------------
     1. Mathematical 3D Manifold Generators (returns Float32Array xyz)
     ------------------------------------------------------------------- */
  function sampleManifold(kind, count) {
    var out = new Float32Array(count * 3);
    var golden = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < count; i++) {
      var t = i / count;
      var x = 0, y = 0, z = 0;

      if (kind === 0) {
        // Fibonacci Sphere
        var yy = 1 - t * 2;
        var rad = Math.sqrt(Math.max(0, 1 - yy * yy));
        var th = golden * i;
        x = Math.cos(th) * rad * 1.15;
        y = yy * 1.15;
        z = Math.sin(th) * rad * 1.15;
      } else if (kind === 1) {
        // Torus
        var u = (i * 0.6180339887 * Math.PI * 2);
        var v = t * Math.PI * 2 * 19.0;
        var R = 1.0, r = 0.42;
        x = (R + r * Math.cos(v)) * Math.cos(u);
        y = (R + r * Math.cos(v)) * Math.sin(u);
        z = r * Math.sin(v);
        // rotate slightly so hole faces camera
        var ry = y * 0.72 - z * 0.69;
        var rz = y * 0.69 + z * 0.72;
        y = ry; z = rz;
      } else if (kind === 2) {
        // Cube Lattice + Faces
        var face = i % 6;
        var s = 0.92;
        var a = (((i * 73) % count) / count) * 2 - 1;
        var b = (((i * 197 + 31) % count) / count) * 2 - 1;
        // pull ~35% of points sharply onto cube edges for sculptural clarity
        if (i % 3 === 0) {
          a = a > 0 ? 1 : -1;
        }
        if (face === 0) { x = s; y = a * s; z = b * s; }
        else if (face === 1) { x = -s; y = a * s; z = b * s; }
        else if (face === 2) { x = a * s; y = s; z = b * s; }
        else if (face === 3) { x = a * s; y = -s; z = b * s; }
        else if (face === 4) { x = a * s; y = b * s; z = s; }
        else { x = a * s; y = b * s; z = -s; }
      } else if (kind === 3) {
        // Trefoil Knot
        var kt = t * Math.PI * 2;
        var jitter = ((i * 37) % 100) / 100 - 0.5;
        var tube = 0.14;
        var ja = (i * 2.39996);
        x = (Math.sin(kt) + 2 * Math.sin(2 * kt)) * 0.42 + Math.cos(ja) * tube * (0.4 + Math.abs(jitter));
        y = (Math.cos(kt) - 2 * Math.cos(2 * kt)) * 0.42 + Math.sin(ja) * tube * (0.4 + Math.abs(jitter));
        z = (-Math.sin(3 * kt)) * 0.55 + jitter * 0.12;
      } else if (kind === 4) {
        // Double Helix (strand + connecting rungs)
        var ht = (t - 0.5) * 2.6;
        var ang = ht * 3.8;
        var hr = 0.72;
        if (i % 5 === 0) {
          // bridge rung
          var lerp = (((i * 29) % 100) / 100) * 2 - 1;
          x = Math.cos(ang) * hr * lerp;
          z = Math.sin(ang) * hr * lerp;
          y = ht * 0.92;
        } else {
          var strand = i % 2 === 0 ? 0 : Math.PI;
          var jr = 0.05 * Math.sin(i * 13.7);
          x = Math.cos(ang + strand) * (hr + jr);
          z = Math.sin(ang + strand) * (hr + jr);
          y = ht * 0.92;
        }
      } else {
        // 3D Ripple Wave Surface z = sin(r)/r
        var side = Math.ceil(Math.sqrt(count));
        var gx = ((i % side) / side - 0.5) * 2.7;
        var gz = (Math.floor(i / side) / side - 0.5) * 2.7;
        var dist = Math.sqrt(gx * gx + gz * gz) * 3.2;
        var gy = (dist < 0.05 ? 1 : Math.sin(dist) / dist) * 0.95 - 0.15;
        x = gx; y = gy; z = gz;
      }

      out[i * 3] = x;
      out[i * 3 + 1] = y;
      out[i * 3 + 2] = z;
    }
    return out;
  }

  var SHAPE_NAMES = ['Sphere', 'Torus', 'Cube', 'Trefoil', 'Helix', 'Wave'];

  /* -------------------------------------------------------------------
     2. Homepage Hero: WebGL 2 Aurora Liquid Backdrop + GPU Morphing Cloud
     ------------------------------------------------------------------- */
  function createMorphHero(canvas, options) {
    if (!canvas) return null;
    options = options || {};
    var gl = getGL(canvas);
    var tier = getPerfTier();

    // Graceful CSS fallback if WebGL is unavailable
    if (!gl) {
      canvas.style.display = 'none';
      if (options.onShapeChange) options.onShapeChange(0, SHAPE_NAMES[0], false);
      return { setShape: function () {}, dispose: function () {}, supported: false };
    }

    var count = tier === 'high' ? 2200 : (tier === 'mid' ? 1150 : 600);
    var dprCap = tier === 'high' ? 2 : (tier === 'mid' ? 1.5 : 1);

    // Precompute all 6 manifolds once (reused GPU buffers!)
    var shapes = [];
    for (var s = 0; s < 6; s++) shapes.push(sampleManifold(s, count));

    // Aurora fullscreen quad shader
    var auroraVS = 'attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos*0.5+0.5; gl_Position = vec4(aPos,0.0,1.0); }';
    var auroraFS = [
      'precision mediump float;',
      'varying vec2 vUv;',
      'uniform float uTime;',
      'uniform vec2 uMouse;',
      'uniform float uSeed;',
      'void main(){',
      '  vec2 uv = vUv;',
      '  float t = uTime * 0.22 + uSeed;',
      '  float w1 = sin(uv.x * 3.2 + t + uMouse.x * 1.4) * 0.5 + 0.5;',
      '  float w2 = cos(uv.y * 2.8 - t * 0.8 + uMouse.y * 1.1) * 0.5 + 0.5;',
      '  float w3 = sin((uv.x + uv.y) * 2.6 + t * 0.65) * 0.5 + 0.5;',
      '  vec3 base = vec3(0.032, 0.045, 0.105);',
      '  vec3 indigo = vec3(0.32, 0.29, 0.86);',
      '  vec3 cyan = vec3(0.04, 0.68, 0.84);',
      '  vec3 emerald = vec3(0.06, 0.72, 0.52);',
      '  vec3 amber = vec3(0.95, 0.58, 0.14);',
      '  vec3 col = base;',
      '  col += indigo * smoothstep(0.15, 0.95, w1 * (1.0 - uv.y * 0.45)) * 0.58;',
      '  col += cyan * smoothstep(0.22, 0.92, w2 * uv.x) * 0.42;',
      '  col += emerald * smoothstep(0.45, 1.0, w3 * (1.0 - uv.x)) * 0.22;',
      '  col += amber * smoothstep(0.76, 1.0, w1 * w2) * 0.16;',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n');

    // GPU Morphing Particle Shader
    var ptVS = [
      'precision mediump float;',
      'attribute vec3 aFrom;',
      'attribute vec3 aTo;',
      'attribute float aRand;',
      'uniform float uMorph;',
      'uniform float uTime;',
      'uniform float uPointScale;',
      'uniform mat3 uRot;',
      'uniform float uAspect;',
      'uniform float uOffsetX;',
      'varying float vDepth;',
      'varying float vColorMix;',
      'varying float vEdge;',
      'void main(){',
      '  float e = uMorph * uMorph * (3.0 - 2.0 * uMorph);',
      '  vec3 pos = mix(aFrom, aTo, e);',
      '  // Organic curl swirl peak mid-transition',
      '  float swirl = sin(e * 3.14159265);',
      '  pos.x += sin(pos.y * 3.5 + uTime * 2.0 + aRand * 6.28) * 0.22 * swirl;',
      '  pos.y += cos(pos.z * 3.5 + uTime * 1.7 + aRand * 6.28) * 0.22 * swirl;',
      '  pos.z += sin(pos.x * 3.5 - uTime * 1.5 + aRand * 6.28) * 0.18 * swirl;',
      '  // Gentle breathing motion',
      '  pos *= 1.0 + 0.025 * sin(uTime * 1.2 + aRand * 6.28);',
      '  vec3 r = uRot * pos;',
      '  float z = r.z + 3.45;',
      '  float fov = 1.62;',
      '  float px = (r.x * fov / z) / max(0.75, uAspect * 0.72) + uOffsetX;',
      '  float py = (r.y * fov / z) * 0.88;',
      '  gl_Position = vec4(px, py, clamp(r.z * 0.2, -0.9, 0.9), 1.0);',
      '  vDepth = clamp((r.z + 1.4) / 2.8, 0.0, 1.0);',
      '  vColorMix = clamp(0.5 + 0.5 * pos.y + 0.25 * sin(aRand * 6.28 + uTime * 0.5), 0.0, 1.0);',
      '  vEdge = aRand;',
      '  gl_PointSize = clamp((uPointScale * (2.6 + vDepth * 3.8 + swirl * 1.4)) / z * 2.5, 2.2, 14.0);',
      '}'
    ].join('\n');

    var ptFS = [
      'precision mediump float;',
      'varying float vDepth;',
      'varying float vColorMix;',
      'varying float vEdge;',
      'void main(){',
      '  vec2 uv = gl_PointCoord - 0.5;',
      '  float d = length(uv);',
      '  if (d > 0.5) discard;',
      '  float glow = pow(1.0 - d * 2.0, 1.45);',
      '  vec3 c1 = vec3(0.45, 0.96, 1.00);',   // electric cyan
      '  vec3 c2 = vec3(0.62, 0.52, 1.00);',   // luminous indigo
      '  vec3 c3 = vec3(0.28, 0.96, 0.72);',   // emerald
      '  vec3 c4 = vec3(1.00, 0.80, 0.34);',   // solar amber spark
      '  vec3 col = mix(c2, c1, vColorMix);',
      '  col = mix(col, c3, smoothstep(0.55, 1.0, vEdge) * 0.58);',
      '  if (vEdge > 0.90) col = mix(col, c4, 0.82);',
      '  float core = smoothstep(0.22, 0.0, d) * 0.55;',
      '  col = mix(col, vec3(1.0), core);',
      '  float alpha = glow * (0.48 + 0.72 * vDepth);',
      '  gl_FragColor = vec4(col * alpha, alpha);',
      '}'
    ].join('\n');

    var progAurora = createProgram(gl, auroraVS, auroraFS);
    var progPts = createProgram(gl, ptVS, ptFS);
    if (!progAurora || !progPts) {
      canvas.style.display = 'none';
      return { setShape: function () {}, dispose: function () {}, supported: false };
    }

    // Buffers
    var quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);

    var randArr = new Float32Array(count);
    for (var i = 0; i < count; i++) randArr[i] = Math.random();
    var randBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, randBuf);
    gl.bufferData(gl.ARRAY_BUFFER, randArr, gl.STATIC_DRAW);

    var bufFrom = gl.createBuffer();
    var bufTo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufFrom);
    gl.bufferData(gl.ARRAY_BUFFER, shapes[0], gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufTo);
    gl.bufferData(gl.ARRAY_BUFFER, shapes[0], gl.DYNAMIC_DRAW);

    // Uniform/Attrib locations
    var aQPos = gl.getAttribLocation(progAurora, 'aPos');
    var uATime = gl.getUniformLocation(progAurora, 'uTime');
    var uAMouse = gl.getUniformLocation(progAurora, 'uMouse');
    var uASeed = gl.getUniformLocation(progAurora, 'uSeed');

    var aFrom = gl.getAttribLocation(progPts, 'aFrom');
    var aTo = gl.getAttribLocation(progPts, 'aTo');
    var aRand = gl.getAttribLocation(progPts, 'aRand');
    var uMorph = gl.getUniformLocation(progPts, 'uMorph');
    var uPTime = gl.getUniformLocation(progPts, 'uTime');
    var uPtScale = gl.getUniformLocation(progPts, 'uPointScale');
    var uRot = gl.getUniformLocation(progPts, 'uRot');
    var uAspect = gl.getUniformLocation(progPts, 'uAspect');
    var uOffsetX = gl.getUniformLocation(progPts, 'uOffsetX');

    var curIdx = 0, targetIdx = 0, morphT = 1.0, morphStart = 0;
    var rotY = 0.4, rotX = 0.25, velY = 0.0, targetRotX = 0.25;
    var mouseX = 0, mouseY = 0, dragging = false, lastPX = 0, lastPY = 0;
    var inView = true, visible = !document.hidden, disposed = false, rafId = null;
    var lastAuto = performance.now();
    var t0 = performance.now();
    var aspect = 1.6, dpr = 1;

    function resize() {
      var rect = canvas.parentElement.getBoundingClientRect();
      dpr = Math.min(dprCap, window.devicePixelRatio || 1);
      var w = Math.max(200, Math.round(rect.width * dpr));
      var h = Math.max(160, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
      }
      aspect = w / h;
      gl.viewport(0, 0, w, h);
    }

    function setShape(idx) {
      idx = ((idx % shapes.length) + shapes.length) % shapes.length;
      if (idx === targetIdx && morphT >= 1.0) return;
      // bake current visual snapshot into from-buffer by switching source
      gl.bindBuffer(gl.ARRAY_BUFFER, bufFrom);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, shapes[targetIdx]);
      curIdx = targetIdx;
      targetIdx = idx;
      gl.bindBuffer(gl.ARRAY_BUFFER, bufTo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, shapes[targetIdx]);
      morphT = 0.0;
      morphStart = performance.now();
      lastAuto = morphStart;
      if (options.onShapeChange) options.onShapeChange(targetIdx, SHAPE_NAMES[targetIdx], true);
      if (reduceMotion()) { morphT = 1.0; renderFrame(performance.now()); }
    }

    function rotMat3(ry, rx) {
      var cy = Math.cos(ry), sy = Math.sin(ry);
      var cx = Math.cos(rx), sx = Math.sin(rx);
      return new Float32Array([
        cy, sy * sx, -sy * cx,
        0,  cx,       sx,
        sy, -cy * sx, cy * cx
      ]);
    }

    function renderFrame(now) {
      if (disposed) return;
      var elapsed = (now - t0) * 0.001;
      var scrollBias = Math.min(1, (window.scrollY || 0) / 520);

      // Update morph
      if (morphT < 1.0) {
        morphT = Math.min(1.0, (now - morphStart) / 1350);
      } else if (!reduceMotion() && options.autoCycle !== false && now - lastAuto > 6200 && !dragging) {
        setShape((targetIdx + 1) % shapes.length);
      }

      if (!dragging && !reduceMotion()) {
        rotY += 0.0032 + velY;
        velY *= 0.94;
        rotX += (targetRotX + scrollBias * 0.35 - rotX) * 0.06;
      }

      gl.clearColor(0.025, 0.035, 0.085, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      // 1. Aurora background pass
      gl.disable(gl.BLEND);
      gl.useProgram(progAurora);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(aQPos);
      gl.vertexAttribPointer(aQPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(uATime, reduceMotion() ? 0.5 : elapsed);
      gl.uniform2f(uAMouse, mouseX, mouseY);
      gl.uniform1f(uASeed, options.seed || 0.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 2. Additive GPU Particle Morph pass
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(progPts);

      gl.bindBuffer(gl.ARRAY_BUFFER, bufFrom);
      gl.enableVertexAttribArray(aFrom);
      gl.vertexAttribPointer(aFrom, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, bufTo);
      gl.enableVertexAttribArray(aTo);
      gl.vertexAttribPointer(aTo, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, randBuf);
      gl.enableVertexAttribArray(aRand);
      gl.vertexAttribPointer(aRand, 1, gl.FLOAT, false, 0, 0);

      var offsetX = (options.offsetDesktop && aspect > 1.25) ? options.offsetDesktop : 0.0;
      gl.uniform1f(uMorph, morphT);
      gl.uniform1f(uPTime, reduceMotion() ? 0.0 : elapsed);
      gl.uniform1f(uPtScale, dpr * (tier === 'high' ? 1.5 : 1.35));
      gl.uniformMatrix3fv(uRot, false, rotMat3(rotY + mouseX * 0.28, rotX + mouseY * 0.18));
      gl.uniform1f(uAspect, aspect);
      gl.uniform1f(uOffsetX, offsetX);
      gl.drawArrays(gl.POINTS, 0, count);
    }

    function loop(now) {
      if (disposed || !visible || !inView || reduceMotion()) { rafId = null; return; }
      renderFrame(now);
      rafId = requestAnimationFrame(loop);
    }

    function start() {
      if (!rafId && !disposed && visible && inView && !reduceMotion()) {
        rafId = requestAnimationFrame(loop);
      }
    }

    // Pointer & touch interaction on the hero host
    var host = canvas.parentElement;
    function onPointerMove(e) {
      var r = host.getBoundingClientRect();
      mouseX = ((e.clientX - r.left) / r.width) * 2 - 1;
      mouseY = -(((e.clientY - r.top) / r.height) * 2 - 1);
      if (dragging) {
        var dx = e.clientX - lastPX, dy = e.clientY - lastPY;
        rotY += dx * 0.008;
        rotX = Math.max(-1.2, Math.min(1.2, rotX + dy * 0.006));
        targetRotX = rotX;
        velY = dx * 0.0014;
        lastPX = e.clientX; lastPY = e.clientY;
      }
    }
    function onPointerDown(e) {
      if (e.target.closest('a,button,input,select,textarea')) return;
      dragging = true; lastPX = e.clientX; lastPY = e.clientY;
    }
    function onPointerUp() { dragging = false; }

    host.addEventListener('pointermove', onPointerMove, { passive: true });
    host.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('resize', function () { resize(); renderFrame(performance.now()); }, { passive: true });

    var onVis = function () { visible = !document.hidden; if (visible) start(); };
    document.addEventListener('visibilitychange', onVis);

    var io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (inView) start();
      }, { threshold: 0.02 });
      io.observe(host);
    }

    resize();
    if (options.onShapeChange) options.onShapeChange(0, SHAPE_NAMES[0], true);
    renderFrame(performance.now());
    start();

    return {
      supported: true,
      shapes: SHAPE_NAMES,
      setShape: setShape,
      nextShape: function () { setShape((targetIdx + 1) % shapes.length); },
      dispose: function () {
        disposed = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (io) io.disconnect();
        host.removeEventListener('pointermove', onPointerMove);
        host.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        document.removeEventListener('visibilitychange', onVis);
        gl.deleteBuffer(quadBuf); gl.deleteBuffer(randBuf); gl.deleteBuffer(bufFrom); gl.deleteBuffer(bufTo);
        gl.deleteProgram(progAurora); gl.deleteProgram(progPts);
      }
    };
  }

  /* -------------------------------------------------------------------
     3. Lightweight Aurora Shader Banner (1 quad draw call for tool heroes)
     ------------------------------------------------------------------- */
  var HUE_MAP = {
    mathematics: [0.22, 0.25, 0.85,  0.04, 0.62, 0.88],
    calculators: [0.03, 0.56, 0.72,  0.34, 0.36, 0.88],
    science:     [0.02, 0.58, 0.44,  0.04, 0.64, 0.80],
    finance:     [0.72, 0.44, 0.06,  0.04, 0.58, 0.42],
    study:       [0.74, 0.14, 0.34,  0.36, 0.32, 0.85]
  };

  function createAuroraBanner(canvas, category) {
    if (!canvas || reduceMotion()) return null;
    var gl = getGL(canvas);
    if (!gl) { canvas.style.display = 'none'; return null; }

    var pal = HUE_MAP[category] || HUE_MAP.mathematics;
    var vs = 'attribute vec2 a; varying vec2 v; void main(){ v=a*0.5+0.5; gl_Position=vec4(a,0.,1.); }';
    var fs = [
      'precision mediump float;',
      'varying vec2 v;',
      'uniform float uT;',
      'uniform vec3 uC1;',
      'uniform vec3 uC2;',
      'void main(){',
      '  float t = uT * 0.25;',
      '  float n = sin(v.x*3.6 + t) * cos(v.y*2.8 - t*0.7) * 0.5 + 0.5;',
      '  float m = sin((v.x - v.y)*2.4 + t*0.9) * 0.5 + 0.5;',
      '  vec3 base = vec3(0.04, 0.055, 0.13);',
      '  vec3 col = base + uC1 * smoothstep(0.1, 0.95, n) * 0.65 + uC2 * smoothstep(0.2, 1.0, m * v.x) * 0.55;',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n');
    var prog = createProgram(gl, vs, fs);
    if (!prog) return null;
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    var aLoc = gl.getAttribLocation(prog, 'a');
    var uT = gl.getUniformLocation(prog, 'uT');
    var uC1 = gl.getUniformLocation(prog, 'uC1');
    var uC2 = gl.getUniformLocation(prog, 'uC2');
    var inView = true, disposed = false, raf = null, t0 = performance.now(), lastDraw = 0;

    function resize() {
      var r = canvas.parentElement.getBoundingClientRect();
      var w = Math.max(160, Math.round(r.width * 0.75));
      var h = Math.max(80, Math.round(r.height * 0.75));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
    }

    function loop(now) {
      if (disposed || !inView || document.hidden) { raf = null; return; }
      // Cap ambient hero shader to ~30fps for low battery/CPU footprint
      if (now - lastDraw > 33) {
        lastDraw = now;
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(aLoc);
        gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
        gl.uniform1f(uT, (now - t0) * 0.001);
        gl.uniform3f(uC1, pal[0], pal[1], pal[2]);
        gl.uniform3f(uC2, pal[3], pal[4], pal[5]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      raf = requestAnimationFrame(loop);
    }

    function start() { if (!raf && !disposed && inView && !document.hidden) raf = requestAnimationFrame(loop); }
    resize(); start();
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', start);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView) start(); }).observe(canvas.parentElement);
    }
    return { dispose: function () { disposed = true; if (raf) cancelAnimationFrame(raf); gl.deleteBuffer(buf); gl.deleteProgram(prog); } };
  }

  /* -------------------------------------------------------------------
     4. Real-Time WebGL 2 3D Mathematical Surface Lab (z = f(x, y))
        Used in index Playground, calculus.html, quadratic.html, graphs.html
     ------------------------------------------------------------------- */
  function createSurfaceLab(canvas, options) {
    if (!canvas) return null;
    options = options || {};
    var gl = getGL(canvas);
    if (!gl) {
      var msg = document.createElement('div');
      msg.style.cssText = 'color:#cbd5e1;text-align:center;padding:30px;font-size:.86rem;';
      msg.textContent = 'WebGL 3D is not available in this browser. Switch to 2D view to keep exploring.';
      canvas.parentElement.appendChild(msg);
      return { supported: false, update: function () {}, dispose: function () {} };
    }

    var tier = getPerfTier();
    var N = tier === 'high' ? 42 : (tier === 'mid' ? 30 : 22);
    var state = {
      preset: options.preset || 'ripple',
      amp: options.amp !== undefined ? options.amp : 1.0,
      freq: options.freq !== undefined ? options.freq : 1.8,
      a: options.a !== undefined ? options.a : 1.0,
      b: options.b !== undefined ? options.b : 0.0,
      c: options.c !== undefined ? options.c : 1.0,
      rotY: 0.65,
      rotX: 0.52,
      autoSpin: options.autoSpin !== false
    };

    var vs = [
      'precision mediump float;',
      'attribute vec3 aPos;',
      'uniform mat3 uRot;',
      'uniform float uAspect;',
      'varying float vH;',
      'void main(){',
      '  vec3 r = uRot * aPos;',
      '  float z = r.z + 4.4;',
      '  float fov = 1.65;',
      '  gl_Position = vec4((r.x * fov / z) / max(0.85, uAspect * 0.72), (r.y * fov / z) * 0.95, clamp(r.z * 0.15, -0.9, 0.9), 1.0);',
      '  vH = clamp((aPos.y + 1.2) / 2.4, 0.0, 1.0);',
      '  gl_PointSize = 3.2;',
      '}'
    ].join('\n');

    var fs = [
      'precision mediump float;',
      'varying float vH;',
      'void main(){',
      '  vec3 low = vec3(0.32, 0.25, 0.92);',
      '  vec3 mid = vec3(0.05, 0.76, 0.88);',
      '  vec3 hi  = vec3(0.98, 0.72, 0.22);',
      '  vec3 col = vH < 0.55 ? mix(low, mid, vH / 0.55) : mix(mid, hi, (vH - 0.55) / 0.45);',
      '  gl_FragColor = vec4(col, 0.9);',
      '}'
    ].join('\n');

    var prog = createProgram(gl, vs, fs);
    if (!prog) return { supported: false, update: function () {}, dispose: function () {} };

    // Build wireframe line indices once
    var indices = [];
    for (var row = 0; row < N; row++) {
      for (var col = 0; col < N; col++) {
        var i = row * N + col;
        if (col < N - 1) indices.push(i, i + 1);
        if (row < N - 1) indices.push(i, i + N);
      }
    }
    var idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    var verts = new Float32Array(N * N * 3);
    var vBuf = gl.createBuffer();
    var aPos = gl.getAttribLocation(prog, 'aPos');
    var uRot = gl.getUniformLocation(prog, 'uRot');
    var uAspect = gl.getUniformLocation(prog, 'uAspect');

    function rebuildMesh() {
      var k = 0;
      for (var r = 0; r < N; r++) {
        var z = (r / (N - 1) - 0.5) * 3.0;
        for (var c = 0; c < N; c++) {
          var x = (c / (N - 1) - 0.5) * 3.0;
          var y = 0;
          var rr = Math.sqrt(x * x + z * z);
          if (state.preset === 'ripple') {
            var d = rr * state.freq * 2.0;
            y = (d < 0.04 ? 1 : Math.sin(d) / d) * state.amp * 1.15;
          } else if (state.preset === 'saddle') {
            y = (x * x - z * z) * 0.34 * state.amp;
          } else if (state.preset === 'wave') {
            y = Math.sin(x * state.freq) * Math.cos(z * state.freq) * 0.65 * state.amp;
          } else if (state.preset === 'bowl') {
            y = (state.a * x * x + state.b * x * z + state.c * z * z) * 0.24 * state.amp - 0.55;
          } else {
            y = Math.sin(x * state.freq + z * state.freq * 0.8) * 0.55 * state.amp;
          }
          y = Math.max(-1.4, Math.min(1.4, y));
          verts[k++] = x; verts[k++] = y; verts[k++] = z;
        }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, vBuf);
      gl.bufferData(gl.ARRAY_BUFFER, verts, gl.DYNAMIC_DRAW);
    }

    function rotMat3(ry, rx) {
      var cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
      return new Float32Array([cy, sy*sx, -sy*cx, 0, cx, sx, sy, -cy*sx, cy*cx]);
    }

    var aspect = 1.4, dragging = false, lx = 0, ly = 0, disposed = false, inView = true, raf = null;

    function resize() {
      var rect = canvas.parentElement.getBoundingClientRect();
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var w = Math.max(200, Math.round(rect.width * dpr));
      var h = Math.max(160, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      aspect = w / h;
      gl.viewport(0, 0, w, h);
    }

    function draw() {
      if (disposed) return;
      gl.clearColor(0.03, 0.04, 0.095, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, vBuf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.uniformMatrix3fv(uRot, false, rotMat3(state.rotY, state.rotX));
      gl.uniform1f(uAspect, aspect);
      gl.drawElements(gl.LINES, indices.length, gl.UNSIGNED_SHORT, 0);
    }

    function loop() {
      if (disposed || !inView || document.hidden) { raf = null; return; }
      if (state.autoSpin && !dragging && !reduceMotion()) state.rotY += 0.005;
      draw();
      raf = requestAnimationFrame(loop);
    }
    function start() { if (!raf && !disposed && inView && !document.hidden) raf = requestAnimationFrame(loop); }

    canvas.addEventListener('pointerdown', function (e) { dragging = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
    window.addEventListener('pointerup', function () { dragging = false; });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      state.rotY += (e.clientX - lx) * 0.01;
      state.rotX = Math.max(-1.2, Math.min(1.2, state.rotX + (e.clientY - ly) * 0.008));
      lx = e.clientX; ly = e.clientY;
      draw();
    });
    window.addEventListener('resize', function () { resize(); draw(); }, { passive: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView) start(); }).observe(canvas);
    }

    rebuildMesh(); resize(); draw(); start();

    return {
      supported: true,
      update: function (patch) {
        Object.assign(state, patch || {});
        rebuildMesh();
        draw();
      },
      resize: function () { resize(); draw(); },
      dispose: function () {
        disposed = true;
        if (raf) cancelAnimationFrame(raf);
        gl.deleteBuffer(vBuf); gl.deleteBuffer(idxBuf); gl.deleteProgram(prog);
      }
    };
  }

  window.MHWebGL = {
    SHAPE_NAMES: SHAPE_NAMES,
    getPerfTier: getPerfTier,
    createMorphHero: createMorphHero,
    createAuroraBanner: createAuroraBanner,
    createSurfaceLab: createSurfaceLab
  };
})();
