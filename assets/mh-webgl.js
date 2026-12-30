/* =====================================================================
   MathHub Pro — Optimized WebGL 2 & 3D Canvas Engine (v4)
   Zero external libraries. Built for smooth 60 FPS on mid-range Android.
   Key optimizations over v3:
     - ALL GL uniform & attribute locations cached once at compile time
     - Zero decorative WebGL hero loops (frees GPU context for real labs)
     - ResizeObserver replaces per-frame getBoundingClientRect() reflows
     - Adaptive DPR + mesh resolution + live frame-time governor
     - Proper IntersectionObserver, visibilitychange & listener cleanup
     - Lazy mounting helper (only initialize WebGL when scrolled near)
     - Interactive hero parameters (morph, twist, wave, spin, burst pulse)
   ===================================================================== */
(function () {
  'use strict';

  var SHAPE_NAMES = ['Orb', 'Torus', 'Knot', 'Crystal', 'Helix', 'Wave'];

  function reduceMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function getPerfTier() {
    var cores = navigator.hardwareConcurrency || 4;
    var mem = navigator.deviceMemory || 4;
    var small = window.innerWidth < 640;
    if (reduceMotion() || cores <= 2 || mem <= 2) return 'low';
    if (small || cores <= 4 || mem <= 4) return 'mid';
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

  function cacheUniforms(gl, prog, names) {
    var map = {};
    for (var i = 0; i < names.length; i++) {
      map[names[i]] = gl.getUniformLocation(prog, names[i]);
    }
    return map;
  }

  function cacheAttribs(gl, prog, names) {
    var map = {};
    for (var i = 0; i < names.length; i++) {
      map[names[i]] = gl.getAttribLocation(prog, names[i]);
    }
    return map;
  }

  function getGL(canvas) {
    try {
      var tier = getPerfTier();
      var opts = {
        alpha: true,
        antialias: tier === 'high',
        powerPreference: tier === 'low' ? 'low-power' : 'default',
        preserveDrawingBuffer: false,
        desynchronized: true
      };
      return canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
    } catch (_e) {
      return null;
    }
  }

  function rotMat3(ry, rx, out) {
    var cy = Math.cos(ry), sy = Math.sin(ry);
    var cx = Math.cos(rx), sx = Math.sin(rx);
    var m = out || new Float32Array(9);
    m[0] = cy;       m[1] = sy * sx;  m[2] = -sy * cx;
    m[3] = 0;        m[4] = cx;       m[5] = sx;
    m[6] = sy;       m[7] = -cy * sx; m[8] = cy * cx;
    return m;
  }

  function lazyMount(el, factory, rootMargin) {
    if (!el || typeof factory !== 'function') return null;
    if (!('IntersectionObserver' in window)) return factory();
    var instance = null;
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        io.disconnect();
        if (!instance) instance = factory();
      }
    }, { rootMargin: rootMargin || '240px 0px' });
    io.observe(el);
    return {
      get: function () { return instance; },
      ensure: function () {
        if (!instance) { io.disconnect(); instance = factory(); }
        return instance;
      }
    };
  }

  function evalManifold(kind, u, v) {
    var TAU = Math.PI * 2;
    var x = 0, y = 0, z = 0;
    if (kind === 0) {
      var th = u * TAU, ph = v * Math.PI, sp = Math.sin(ph);
      var wave = 1.0 + 0.085 * Math.sin(th * 3.0) * sp * sp + 0.065 * Math.cos(th * 2.0 - ph * 2.0) * sp + 0.045 * Math.sin(ph * 3.0);
      var r0 = 0.96 * wave;
      x = r0 * sp * Math.cos(th); y = r0 * Math.cos(ph); z = r0 * sp * Math.sin(th);
    } else if (kind === 1) {
      var tu = u * TAU, tv = v * TAU, R = 0.92;
      var r = 0.36 + 0.04 * Math.sin(tu * 5.0 + tv * 2.0);
      var bx = (R + r * Math.cos(tv)) * Math.cos(tu);
      var by = (R + r * Math.cos(tv)) * Math.sin(tu);
      var bz = r * Math.sin(tv);
      x = bx; y = by * 0.78 - bz * 0.62; z = by * 0.62 + bz * 0.78;
    } else if (kind === 2) {
      var t = u * TAU, w = v * TAU, s = 0.34;
      var cx = (Math.sin(t) + 2.0 * Math.sin(2.0 * t)) * s;
      var cy = (Math.cos(t) - 2.0 * Math.cos(2.0 * t)) * s;
      var cz = (-Math.sin(3.0 * t)) * s * 1.25;
      var tx = (Math.cos(t) + 4.0 * Math.cos(2.0 * t)) * s;
      var ty = (-Math.sin(t) + 4.0 * Math.sin(2.0 * t)) * s;
      var tz = (-3.0 * Math.cos(3.0 * t)) * s * 1.25;
      var tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;
      var nx = -ty, ny = tx, nz = 0;
      var nl = Math.sqrt(nx * nx + ny * ny);
      if (nl < 0.01) { nx = 1; ny = 0; nl = 1; }
      nx /= nl; ny /= nl;
      var bx2 = ty * nz - tz * ny, by2 = tz * nx - tx * nz, bz2 = tx * ny - ty * nx;
      var tr = 0.175 + 0.018 * Math.cos(w * 3.0);
      var cw = Math.cos(w) * tr, sw = Math.sin(w) * tr;
      x = cx + nx * cw + bx2 * sw; y = cy + ny * cw + by2 * sw; z = cz + nz * cw + bz2 * sw;
    } else if (kind === 3) {
      var cu = u * TAU, cv = v * Math.PI - Math.PI * 0.5, e1 = 0.48, e2 = 0.48;
      var spow = function (val, e) { return (val < 0 ? -1 : 1) * Math.pow(Math.abs(val), e); };
      var sc = spow(Math.cos(cv), e1);
      var px = sc * spow(Math.cos(cu), e2) * 1.02;
      var py = spow(Math.sin(cv), e1) * 1.02;
      var pz = sc * spow(Math.sin(cu), e2) * 1.02;
      var tw = py * 0.72, ctw = Math.cos(tw), stw = Math.sin(tw);
      x = px * ctw - pz * stw; y = py; z = px * stw + pz * ctw;
    } else if (kind === 4) {
      var ru = u * TAU, rv = v * 2.0 - 1.0, rad = 0.88, half = 0.56, twist = ru * 1.5;
      var rx = (rad + rv * half * Math.cos(twist)) * Math.cos(ru);
      var ry = (rad + rv * half * Math.cos(twist)) * Math.sin(ru);
      var rz = rv * half * Math.sin(twist);
      x = rx * 0.96; y = ry * 0.72 - rz * 0.68; z = ry * 0.68 + rz * 0.72;
    } else {
      var gx = (u * 2.0 - 1.0) * 1.38, gz = (v * 2.0 - 1.0) * 1.38;
      var d = Math.sqrt(gx * gx + gz * gz) * 4.2;
      var gy = (d < 0.06 ? 1.0 : Math.sin(d) / d) * 0.88 - 0.16 + 0.12 * Math.cos(gx * 3.0 - gz * 2.5);
      x = gx; y = gy * 0.88 - gz * 0.25; z = gy * 0.25 + gz * 0.88;
    }
    return [x, y, z];
  }

  function buildMeshData(kind, segU, segV) {
    var verts = new Float32Array((segU + 1) * (segV + 1) * 3);
    var norms = new Float32Array((segU + 1) * (segV + 1) * 3);
    var eps = 0.005, p = 0;
    for (var j = 0; j <= segV; j++) {
      var v = j / segV;
      for (var i = 0; i <= segU; i++) {
        var u = i / segU;
        var pt = evalManifold(kind, u, v);
        verts[p] = pt[0]; verts[p + 1] = pt[1]; verts[p + 2] = pt[2];
        var pu = evalManifold(kind, Math.min(1, u + eps), v);
        var pv = evalManifold(kind, u, Math.min(1, v + eps));
        var mu = evalManifold(kind, Math.max(0, u - eps), v);
        var mv = evalManifold(kind, u, Math.max(0, v - eps));
        var dux = pu[0] - mu[0], duy = pu[1] - mu[1], duz = pu[2] - mu[2];
        var dvx = pv[0] - mv[0], dvy = pv[1] - mv[1], dvz = pv[2] - mv[2];
        var nx = duy * dvz - duz * dvy;
        var ny = duz * dvx - dux * dvz;
        var nz = dux * dvy - duy * dvx;
        var nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (nl < 1e-6) { nx = pt[0]; ny = pt[1]; nz = pt[2]; nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; }
        norms[p] = nx / nl; norms[p + 1] = ny / nl; norms[p + 2] = nz / nl;
        p += 3;
      }
    }
    return { pos: verts, nrm: norms };
  }

  function buildRingVerts(radius, segs, tiltX, tiltZ) {
    var arr = new Float32Array(segs * 3);
    var cx = Math.cos(tiltX), sx = Math.sin(tiltX), cz = Math.cos(tiltZ), sz = Math.sin(tiltZ);
    for (var i = 0; i < segs; i++) {
      var a = (i / segs) * Math.PI * 2;
      var x = Math.cos(a) * radius, z = Math.sin(a) * radius;
      var y1 = -z * sx, z1 = z * cx;
      arr[i * 3] = x * cz - y1 * sz;
      arr[i * 3 + 1] = x * sz + y1 * cz;
      arr[i * 3 + 2] = z1;
    }
    return arr;
  }

  function sampleAuraParticles(kind, count) {
    var out = new Float32Array(count * 3);
    for (var i = 0; i < count; i++) {
      var u = (i * 0.6180339887) % 1;
      var v = (i + 0.5) / count;
      var pt = evalManifold(kind, u, v);
      var push = 1.14 + 0.30 * (((i * 73) % 100) / 100);
      out[i * 3] = pt[0] * push;
      out[i * 3 + 1] = pt[1] * push;
      out[i * 3 + 2] = pt[2] * push;
    }
    return out;
  }

  /* -------------------------------------------------------------------
     1. INTERACTIVE SCULPTURAL MORPHING HERO (Optimized WebGL 2)
     ------------------------------------------------------------------- */
  function createMorphHero(canvas, options) {
    if (!canvas) return null;
    options = options || {};
    var gl = getGL(canvas);
    if (!gl) return { supported: false, shapes: SHAPE_NAMES, setShape: function () {}, setParams: function () {}, pulse: function () {}, dispose: function () {} };

    var tier = getPerfTier();
    var segU = tier === 'high' ? 48 : (tier === 'mid' ? 34 : 26);
    var segV = tier === 'high' ? 34 : (tier === 'mid' ? 24 : 18);
    var ptCount = tier === 'high' ? 140 : (tier === 'mid' ? 75 : 36);
    var dprCap = tier === 'high' ? 1.5 : (tier === 'mid' ? 1.2 : 1.0);
    var showParticles = tier !== 'low';
    var showRings = true;

    // 1. Lightweight Nebula Backdrop Shader
    var bgVs = 'attribute vec2 aPos; varying vec2 vUv; void main(){ vUv=aPos*0.5+0.5; gl_Position=vec4(aPos,0.0,1.0); }';
    var bgFs = [
      'precision mediump float;',
      'varying vec2 vUv;',
      'uniform float uTime; uniform vec2 uMouse;',
      'void main(){',
      '  vec2 uv = vUv;',
      '  float t = uTime * 0.22;',
      '  vec3 base = mix(vec3(0.025,0.032,0.095), vec3(0.048,0.068,0.165), uv.y * 0.8 + 0.1);',
      '  float a1 = exp(-pow(length(uv - vec2(0.76 + sin(t)*0.07 + uMouse.x*0.035, 0.56 + cos(t*0.8)*0.07)), 2.0) * 3.0);',
      '  float a2 = exp(-pow(length(uv - vec2(0.24 - cos(t*0.7)*0.07, 0.34 + sin(t)*0.05)), 2.0) * 3.2);',
      '  vec3 col = base + vec3(0.11,0.48,0.78)*a1*0.42 + vec3(0.32,0.18,0.72)*a2*0.40;',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n');

    // 2. Sculptural Solid Morphing Manifold with Interactive Twist & Ripple
    var meshVs = [
      'precision mediump float;',
      'attribute vec3 aPosA; attribute vec3 aPosB;',
      'attribute vec3 aNrmA; attribute vec3 aNrmB;',
      'attribute vec2 aUv;',
      'uniform float uMorph; uniform float uTime; uniform mat3 uRot;',
      'uniform float uAspect; uniform float uOffsetX; uniform float uOffsetY; uniform float uScale;',
      'uniform float uTwist; uniform float uWave; uniform float uPulse;',
      'varying vec3 vNrm; varying vec3 vView; varying vec2 vUv; varying float vDisp;',
      'void main(){',
      '  float m = uMorph * uMorph * (3.0 - 2.0 * uMorph);',
      '  vec3 p = mix(aPosA, aPosB, m);',
      '  vec3 n = normalize(mix(aNrmA, aNrmB, m));',
      '  float swirl = sin(uMorph * 3.14159265) * 0.45 + uTwist * 1.15;',
      '  float ang = p.y * swirl;',
      '  float ca = cos(ang), sa = sin(ang);',
      '  p = vec3(p.x*ca - p.z*sa, p.y, p.x*sa + p.z*ca);',
      '  n = normalize(vec3(n.x*ca - n.z*sa, n.y, n.x*sa + n.z*ca));',
      '  float breath = sin(uTime * 1.8 + p.x * 2.8 + p.y * 2.2) * (0.015 + uWave * 0.11);',
      '  float ripple = sin(length(p.xz) * 7.0 - uTime * 7.0) * uPulse * 0.12;',
      '  p += n * (breath + ripple);',
      '  vec3 r = uRot * (p * uScale * (1.0 + uPulse * 0.08));',
      '  float z = r.z + 4.25;',
      '  float fov = 1.82;',
      '  vec2 sc = vec2((r.x * fov / z) / max(0.75, uAspect * 0.72), (r.y * fov / z) * 0.94);',
      '  gl_Position = vec4(sc.x + uOffsetX, sc.y + uOffsetY, clamp(-r.z * 0.18, -0.95, 0.95), 1.0);',
      '  vNrm = normalize(uRot * n);',
      '  vView = normalize(vec3(-r.x, -r.y, 4.25 - r.z));',
      '  vUv = aUv;',
      '  vDisp = p.y * 0.5 + 0.5 + uPulse * 0.35;',
      '}'
    ].join('\n');

    var meshFs = [
      'precision mediump float;',
      'varying vec3 vNrm; varying vec3 vView; varying vec2 vUv; varying float vDisp;',
      'uniform float uTime; uniform float uPulse;',
      'void main(){',
      '  vec3 N = normalize(gl_FrontFacing ? vNrm : -vNrm);',
      '  vec3 V = normalize(vView);',
      '  float d1 = max(dot(N, normalize(vec3(0.65, 0.85, 0.75))), 0.0);',
      '  float d2 = max(dot(N, normalize(vec3(-0.85, 0.2, 0.45))), 0.0);',
      '  float sp = pow(max(dot(reflect(-normalize(vec3(0.65, 0.85, 0.75)), N), V), 0.0), 32.0);',
      '  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.4);',
      '  vec3 irid = mix(vec3(0.18, 0.14, 0.68), vec3(0.04, 0.62, 0.85), clamp(vDisp + sin(uTime*0.6)*0.1, 0.0, 1.0));',
      '  irid = mix(irid, vec3(0.76, 0.24, 0.68), fres * 0.55 + uPulse * 0.20);',
      '  float gu = abs(fract(vUv.x * 16.0) - 0.5);',
      '  float gv = abs(fract(vUv.y * 10.0) - 0.5);',
      '  float line = 1.0 - smoothstep(0.015, 0.055, min(gu, gv));',
      '  vec3 col = vec3(0.04, 0.06, 0.16) + irid * (0.24 + d1 * 0.62 + d2 * 0.22) + vec3(0.86, 0.94, 1.0) * sp * 0.58;',
      '  col += mix(vec3(0.22, 0.86, 1.0), vec3(0.82, 0.40, 0.92), fres) * (fres * 0.68 + line * 0.16 + uPulse * 0.20);',
      '  gl_FragColor = vec4(col, 0.95);',
      '}'
    ].join('\n');

    var ringVs = [
      'precision mediump float;',
      'attribute vec3 aPos; uniform mat3 uRot; uniform float uAspect; uniform float uOffsetX; uniform float uOffsetY; uniform float uScale;',
      'void main(){',
      '  vec3 r = uRot * (aPos * uScale); float z = r.z + 4.25; float fov = 1.82;',
      '  vec2 sc = vec2((r.x * fov / z) / max(0.75, uAspect * 0.72), (r.y * fov / z) * 0.94);',
      '  gl_Position = vec4(sc.x + uOffsetX, sc.y + uOffsetY, 0.2, 1.0);',
      '}'
    ].join('\n');
    var ringFs = 'precision mediump float; uniform vec4 uCol; void main(){ gl_FragColor = uCol; }';

    var ptVs = [
      'precision mediump float;',
      'attribute vec3 aA; attribute vec3 aB; attribute float aR;',
      'uniform float uMorph; uniform float uTime; uniform float uPtScale;',
      'uniform mat3 uRot; uniform float uAspect; uniform float uOffsetX; uniform float uOffsetY; uniform float uScale;',
      'varying float vA; varying float vR;',
      'void main(){',
      '  float m = uMorph * uMorph * (3.0 - 2.0 * uMorph);',
      '  vec3 p = mix(aA, aB, m);',
      '  p += vec3(sin(uTime + aR*20.0), cos(uTime*0.8 + aR*14.0), sin(uTime*1.1 + aR*9.0)) * 0.045;',
      '  vec3 r = uRot * (p * uScale); float z = r.z + 4.25; float fov = 1.82;',
      '  vec2 sc = vec2((r.x * fov / z) / max(0.75, uAspect * 0.72), (r.y * fov / z) * 0.94);',
      '  gl_Position = vec4(sc.x + uOffsetX, sc.y + uOffsetY, 0.0, 1.0);',
      '  gl_PointSize = clamp((5.5 + aR * 4.5) * uPtScale / z, 1.5, 11.0);',
      '  vA = 0.35 + 0.55 * (0.5 + 0.5 * sin(uTime * 2.2 + aR * 18.0)); vR = aR;',
      '}'
    ].join('\n');
    var ptFs = [
      'precision mediump float; varying float vA; varying float vR;',
      'void main(){',
      '  vec2 c = gl_PointCoord - 0.5; float d = dot(c, c); if(d > 0.25) discard;',
      '  float g = exp(-d * 14.0);',
      '  vec3 col = mix(vec3(0.32, 0.90, 1.0), vec3(0.78, 0.50, 1.0), vR);',
      '  gl_FragColor = vec4(col, g * vA);',
      '}'
    ].join('\n');

    var pBg = createProgram(gl, bgVs, bgFs);
    var pMesh = createProgram(gl, meshVs, meshFs);
    var pRing = createProgram(gl, ringVs, ringFs);
    var pPt = createProgram(gl, ptVs, ptFs);
    if (!pBg || !pMesh || !pRing || !pPt) return { supported: false, shapes: SHAPE_NAMES, setShape: function () {}, setParams: function () {}, pulse: function () {}, dispose: function () {} };

    // CACHE ALL UNIFORM & ATTRIBUTE LOCATIONS ONCE
    var uBg = cacheUniforms(gl, pBg, ['uTime', 'uMouse']);
    var aBg = cacheAttribs(gl, pBg, ['aPos']);
    var uMesh = cacheUniforms(gl, pMesh, ['uMorph', 'uTime', 'uRot', 'uAspect', 'uOffsetX', 'uOffsetY', 'uScale', 'uTwist', 'uWave', 'uPulse']);
    var aMesh = cacheAttribs(gl, pMesh, ['aPosA', 'aPosB', 'aNrmA', 'aNrmB', 'aUv']);
    var uRing = cacheUniforms(gl, pRing, ['uRot', 'uAspect', 'uOffsetX', 'uOffsetY', 'uScale', 'uCol']);
    var aRing = cacheAttribs(gl, pRing, ['aPos']);
    var uPt = cacheUniforms(gl, pPt, ['uMorph', 'uTime', 'uPtScale', 'uRot', 'uAspect', 'uOffsetX', 'uOffsetY', 'uScale']);
    var aPt = cacheAttribs(gl, pPt, ['aA', 'aB', 'aR']);

    // Build manifolds lazily on init once
    var meshes = [];
    var pClouds = [];
    for (var k = 0; k < 6; k++) {
      meshes.push(buildMeshData(k, segU, segV));
      pClouds.push(sampleAuraParticles(k, ptCount));
    }

    var indices = [];
    var uvArr = new Float32Array((segU + 1) * (segV + 1) * 2);
    var uvi = 0;
    for (var j = 0; j <= segV; j++) {
      for (var i = 0; i <= segU; i++) {
        uvArr[uvi++] = i / segU; uvArr[uvi++] = j / segV;
        if (j < segV && i < segU) {
          var a = j * (segU + 1) + i, b = a + 1, c = a + (segU + 1), d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
    }

    function mkBuf(data, target, usage) {
      var buf = gl.createBuffer();
      gl.bindBuffer(target || gl.ARRAY_BUFFER, buf);
      gl.bufferData(target || gl.ARRAY_BUFFER, data, usage || gl.STATIC_DRAW);
      return buf;
    }

    var quadBuf = mkBuf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    var uvBuf = mkBuf(uvArr);
    var idxBuf = mkBuf(new Uint16Array(indices), gl.ELEMENT_ARRAY_BUFFER);
    var bPosA = mkBuf(meshes[0].pos, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    var bPosB = mkBuf(meshes[0].pos, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    var bNrmA = mkBuf(meshes[0].nrm, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    var bNrmB = mkBuf(meshes[0].nrm, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    var ring1Buf = mkBuf(buildRingVerts(1.66, 72, 0.35, 0.18));
    var ring2Buf = mkBuf(buildRingVerts(1.90, 72, -0.45, -0.32));
    var bPtA = mkBuf(pClouds[0], gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    var bPtB = mkBuf(pClouds[0], gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    var ptRand = new Float32Array(ptCount);
    for (var pi = 0; pi < ptCount; pi++) ptRand[pi] = Math.random();
    var bPtR = mkBuf(ptRand);

    var targetIdx = 0, morphT = 1.0, morphStart = 0;
    var rotY = 0.45, rotX = 0.24, velY = 0.0, targetRotX = 0.24;
    var mouseX = 0, mouseY = 0, dragging = false, lastPX = 0, lastPY = 0;
    var inView = true, visible = !document.hidden, disposed = false, rafId = null;
    var lastAuto = performance.now(), t0 = performance.now();
    var lastFrame = t0, slowCount = 0;
    var aspect = 1.4, dpr = 1;
    var matTmp = new Float32Array(9), matRing = new Float32Array(9);

    // Interactive parameters
    var params = {
      twist: 0.0,
      wave: 0.15,
      spin: 1.0,
      pulse: 0.0
    };

    function bindAt(loc, buf, size) {
      if (loc < 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    }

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
      idx = ((idx % meshes.length) + meshes.length) % meshes.length;
      if (idx === targetIdx && morphT >= 1.0) { params.pulse = 1.0; return; }
      gl.bindBuffer(gl.ARRAY_BUFFER, bPosA); gl.bufferSubData(gl.ARRAY_BUFFER, 0, meshes[targetIdx].pos);
      gl.bindBuffer(gl.ARRAY_BUFFER, bNrmA); gl.bufferSubData(gl.ARRAY_BUFFER, 0, meshes[targetIdx].nrm);
      gl.bindBuffer(gl.ARRAY_BUFFER, bPtA);  gl.bufferSubData(gl.ARRAY_BUFFER, 0, pClouds[targetIdx]);
      targetIdx = idx;
      gl.bindBuffer(gl.ARRAY_BUFFER, bPosB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, meshes[targetIdx].pos);
      gl.bindBuffer(gl.ARRAY_BUFFER, bNrmB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, meshes[targetIdx].nrm);
      gl.bindBuffer(gl.ARRAY_BUFFER, bPtB);  gl.bufferSubData(gl.ARRAY_BUFFER, 0, pClouds[targetIdx]);
      morphT = 0.0; morphStart = performance.now(); lastAuto = morphStart;
      params.pulse = Math.min(1.0, params.pulse + 0.65);
      if (options.onShapeChange) options.onShapeChange(targetIdx, SHAPE_NAMES[targetIdx], true);
      if (reduceMotion()) { morphT = 1.0; params.pulse = 0; renderFrame(performance.now()); }
      else start();
    }

    function renderFrame(now) {
      if (disposed) return;
      var elapsed = (now - t0) * 0.001;
      var dt = Math.min(0.05, Math.max(0.008, (now - lastFrame) * 0.001));
      lastFrame = now;

      // Adaptive performance governor: shed particle pass on sluggish devices
      if (dt > 0.038 && !dragging && !reduceMotion()) {
        slowCount++;
        if (slowCount > 12) { showParticles = false; }
        if (slowCount > 28) { showRings = false; }
      } else if (slowCount > 0) {
        slowCount = Math.max(0, slowCount - 1);
      }

      if (morphT < 1.0) {
        morphT = Math.min(1.0, (now - morphStart) / 1200);
      } else if (!reduceMotion() && options.autoCycle !== false && now - lastAuto > 6500 && !dragging) {
        setShape((targetIdx + 1) % meshes.length);
      }

      if (params.pulse > 0.005) params.pulse *= Math.pow(0.08, dt);
      else params.pulse = 0;

      if (!dragging && !reduceMotion()) {
        rotY += (0.0045 * params.spin) + velY;
        velY *= 0.92;
        rotX += (targetRotX - rotX) * 0.06;
      }

      var isWide = aspect > 1.28;
      var offX = isWide ? (options.offsetDesktop || 0.40) : 0.0;
      var offY = isWide ? 0.0 : (options.offsetMobile !== undefined ? options.offsetMobile : 0.08);
      var scale = isWide ? (options.scaleDesktop || 0.90) : (options.scaleMobile || 0.78);
      rotMat3(rotY + mouseX * 0.25, rotX + mouseY * 0.14, matTmp);

      gl.clearColor(0.025, 0.032, 0.095, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // Backdrop
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.useProgram(pBg);
      bindAt(aBg.aPos, quadBuf, 2);
      gl.uniform1f(uBg.uTime, reduceMotion() ? 0.8 : elapsed);
      gl.uniform2f(uBg.uMouse, mouseX, mouseY);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // Solid morphing manifold
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(pMesh);
      bindAt(aMesh.aPosA, bPosA, 3);
      bindAt(aMesh.aPosB, bPosB, 3);
      bindAt(aMesh.aNrmA, bNrmA, 3);
      bindAt(aMesh.aNrmB, bNrmB, 3);
      bindAt(aMesh.aUv, uvBuf, 2);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.uniform1f(uMesh.uMorph, morphT);
      gl.uniform1f(uMesh.uTime, reduceMotion() ? 0.0 : elapsed);
      gl.uniformMatrix3fv(uMesh.uRot, false, matTmp);
      gl.uniform1f(uMesh.uAspect, aspect);
      gl.uniform1f(uMesh.uOffsetX, offX);
      gl.uniform1f(uMesh.uOffsetY, offY);
      gl.uniform1f(uMesh.uScale, scale);
      gl.uniform1f(uMesh.uTwist, params.twist);
      gl.uniform1f(uMesh.uWave, params.wave);
      gl.uniform1f(uMesh.uPulse, params.pulse);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);

      // Orbital rings
      if (showRings) {
        gl.depthMask(false); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.useProgram(pRing);
        rotMat3(-elapsed * 0.24 + mouseX * 0.16, 0.25 + Math.sin(elapsed * 0.4) * 0.14, matRing);
        bindAt(aRing.aPos, ring1Buf, 3);
        gl.uniformMatrix3fv(uRing.uRot, false, matRing);
        gl.uniform1f(uRing.uAspect, aspect);
        gl.uniform1f(uRing.uOffsetX, offX);
        gl.uniform1f(uRing.uOffsetY, offY);
        gl.uniform1f(uRing.uScale, scale);
        gl.uniform4f(uRing.uCol, 0.35, 0.88, 1.0, 0.34);
        gl.drawArrays(gl.LINE_LOOP, 0, 72);

        rotMat3(elapsed * 0.18 - mouseX * 0.12, -0.35 + Math.cos(elapsed * 0.35) * 0.12, matRing);
        bindAt(aRing.aPos, ring2Buf, 3);
        gl.uniformMatrix3fv(uRing.uRot, false, matRing);
        gl.uniform4f(uRing.uCol, 0.68, 0.48, 1.0, 0.26);
        gl.drawArrays(gl.LINE_LOOP, 0, 72);
      }

      // Sparkling particles
      if (showParticles) {
        gl.depthMask(false); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.useProgram(pPt);
        bindAt(aPt.aA, bPtA, 3);
        bindAt(aPt.aB, bPtB, 3);
        bindAt(aPt.aR, bPtR, 1);
        gl.uniform1f(uPt.uMorph, morphT);
        gl.uniform1f(uPt.uTime, reduceMotion() ? 0.0 : elapsed);
        gl.uniform1f(uPt.uPtScale, dpr * (tier === 'high' ? 1.45 : 1.2));
        gl.uniformMatrix3fv(uPt.uRot, false, matTmp);
        gl.uniform1f(uPt.uAspect, aspect);
        gl.uniform1f(uPt.uOffsetX, offX);
        gl.uniform1f(uPt.uOffsetY, offY);
        gl.uniform1f(uPt.uScale, scale);
        gl.drawArrays(gl.POINTS, 0, ptCount);
      }
      gl.depthMask(true);
    }

    function loop(now) {
      if (disposed || !visible || !inView || reduceMotion()) { rafId = null; return; }
      renderFrame(now);
      rafId = requestAnimationFrame(loop);
    }
    function start() {
      if (!rafId && !disposed && visible && inView && !reduceMotion()) {
        lastFrame = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    }

    var host = options.interactHost || canvas;
    function onPointerMove(e) {
      var r = host.getBoundingClientRect();
      mouseX = ((e.clientX - r.left) / r.width) * 2 - 1;
      mouseY = -(((e.clientY - r.top) / r.height) * 2 - 1);
      if (dragging) {
        var dx = e.clientX - lastPX, dy = e.clientY - lastPY;
        rotY += dx * 0.011;
        rotX = Math.max(-1.25, Math.min(1.25, rotX + dy * 0.009));
        targetRotX = rotX; velY = dx * 0.0018;
        lastPX = e.clientX; lastPY = e.clientY;
        if (reduceMotion()) renderFrame(performance.now());
      }
    }
    function onPointerDown(e) {
      if (e.target.closest('a,button,input,select,textarea')) return;
      dragging = true; lastPX = e.clientX; lastPY = e.clientY;
      params.pulse = Math.min(1.0, params.pulse + 0.35);
    }
    function onPointerUp() { dragging = false; }

    host.addEventListener('pointermove', onPointerMove, { passive: true });
    host.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });

    var ro = null;
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(function () { resize(); if (reduceMotion() || !rafId) renderFrame(performance.now()); });
      ro.observe(canvas.parentElement);
    } else {
      window.addEventListener('resize', resize, { passive: true });
    }
    var onVis = function () { visible = !document.hidden; if (visible) start(); };
    document.addEventListener('visibilitychange', onVis);

    var io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (en) {
        inView = en[0].isIntersecting;
        if (inView) start();
      }, { threshold: 0.02 });
      io.observe(canvas.parentElement);
    }

    resize();
    if (options.onShapeChange) options.onShapeChange(0, SHAPE_NAMES[0], true);
    renderFrame(performance.now());
    start();

    return {
      supported: true,
      shapes: SHAPE_NAMES,
      setShape: setShape,
      nextShape: function () { setShape((targetIdx + 1) % meshes.length); },
      setParams: function (p) {
        if (!p) return;
        if (p.twist !== undefined) params.twist = p.twist;
        if (p.wave !== undefined) params.wave = p.wave;
        if (p.spin !== undefined) params.spin = p.spin;
        if (reduceMotion() || !rafId) renderFrame(performance.now());
      },
      pulse: function () {
        params.pulse = 1.0;
        velY += 0.04;
        if (reduceMotion()) renderFrame(performance.now());
        else start();
      },
      dispose: function () {
        disposed = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (io) io.disconnect();
        if (ro) ro.disconnect();
        else window.removeEventListener('resize', resize);
        host.removeEventListener('pointermove', onPointerMove);
        host.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        document.removeEventListener('visibilitychange', onVis);
        [quadBuf, uvBuf, idxBuf, bPosA, bPosB, bNrmA, bNrmB, ring1Buf, ring2Buf, bPtA, bPtB, bPtR].forEach(function (b) { gl.deleteBuffer(b); });
        [pBg, pMesh, pRing, pPt].forEach(function (p) { gl.deleteProgram(p); });
      }
    };
  }

  /* -------------------------------------------------------------------
     2. TOOL HERO STAGE — ZERO-WEBGL LIGHTWEIGHT REPLACEMENT
        Previously ran a full-screen WebGL 2 fragment loop on ALL 21 tool
        pages, draining battery and stealing WebGL contexts from real labs.
        Now we let crisp CSS/SVG layered ambient graphics handle heroes!
     ------------------------------------------------------------------- */
  function createToolStageCanvas(canvas, toolId, category) {
    if (canvas && canvas.parentElement) {
      canvas.parentElement.setAttribute('data-domain', toolId || category || 'default');
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }
    return { dispose: function () {} };
  }
  function createAuroraBanner(canvas, category) {
    return createToolStageCanvas(canvas, '', category);
  }

  /* -------------------------------------------------------------------
     3. OPTIMIZED 3D MATHEMATICAL SURFACE LAB (Cached uniforms + RO)
     ------------------------------------------------------------------- */
  function createSurfaceLab(canvas, options) {
    if (!canvas) return null;
    options = options || {};
    var gl = getGL(canvas);
    if (!gl) {
      var msg = document.createElement('div');
      msg.style.cssText = 'color:#cbd5e1;text-align:center;padding:30px;font-size:.86rem;';
      msg.textContent = 'WebGL 3D is not available in this browser. Use the 2D view to keep exploring.';
      canvas.parentElement.appendChild(msg);
      return { supported: false, update: function () {}, resize: function () {}, dispose: function () {} };
    }

    var tier = getPerfTier();
    var N = tier === 'high' ? 38 : (tier === 'mid' ? 28 : 20);
    var dprCap = tier === 'high' ? 1.5 : 1.15;
    var state = {
      preset: options.preset || 'ripple',
      amp: options.amp !== undefined ? options.amp : 1.0,
      freq: options.freq !== undefined ? options.freq : 1.8,
      a: options.a !== undefined ? options.a : 1.0,
      b: options.b !== undefined ? options.b : 0.0,
      c: options.c !== undefined ? options.c : 1.0,
      rotY: 0.65, rotX: 0.50,
      autoSpin: options.autoSpin !== false
    };

    var vs = [
      'precision mediump float;',
      'attribute vec3 aPos; attribute vec3 aNrm;',
      'uniform mat3 uRot; uniform float uAspect;',
      'varying float vH; varying vec3 vN; varying vec2 vXZ;',
      'void main(){',
      '  vec3 r = uRot * aPos; float z = r.z + 4.35; float fov = 1.72;',
      '  gl_Position = vec4((r.x*fov/z)/max(0.82, uAspect*0.74), (r.y*fov/z)*0.96, clamp(-r.z*0.18, -0.95, 0.95), 1.0);',
      '  vH = clamp((aPos.y + 1.15) / 2.3, 0.0, 1.0);',
      '  vN = normalize(uRot * aNrm); vXZ = aPos.xz;',
      '}'
    ].join('\n');

    var fs = [
      'precision mediump float;',
      'varying float vH; varying vec3 vN; varying vec2 vXZ;',
      'void main(){',
      '  vec3 N = normalize(gl_FrontFacing ? vN : -vN);',
      '  vec3 L = normalize(vec3(0.6, 0.9, 0.7)); vec3 V = vec3(0.0, 0.0, 1.0);',
      '  float diff = 0.45 + 0.55 * max(dot(N, L), 0.0);',
      '  float spec = pow(max(dot(reflect(-L, N), V), 0.0), 22.0);',
      '  vec3 c0 = vec3(0.28, 0.20, 0.85); vec3 c1 = vec3(0.04, 0.74, 0.90);',
      '  vec3 c2 = vec3(0.10, 0.86, 0.58); vec3 c3 = vec3(0.99, 0.72, 0.20);',
      '  vec3 base = vH < 0.35 ? mix(c0,c1,vH/0.35) : (vH < 0.72 ? mix(c1,c2,(vH-0.35)/0.37) : mix(c2,c3,(vH-0.72)/0.28));',
      '  float gx = abs(fract(vXZ.x * 3.0) - 0.5); float gz = abs(fract(vXZ.y * 3.0) - 0.5);',
      '  float grid = 1.0 - smoothstep(0.03, 0.09, min(gx, gz));',
      '  gl_FragColor = vec4(base * diff + vec3(1.0) * spec * 0.42 + vec3(0.9, 0.97, 1.0) * grid * 0.26, 0.95);',
      '}'
    ].join('\n');

    var prog = createProgram(gl, vs, fs);
    if (!prog) return { supported: false, update: function () {}, resize: function () {}, dispose: function () {} };

    var uLoc = cacheUniforms(gl, prog, ['uRot', 'uAspect']);
    var aPos = gl.getAttribLocation(prog, 'aPos');
    var aNrm = gl.getAttribLocation(prog, 'aNrm');

    var triIdx = [];
    for (var row = 0; row < N - 1; row++) {
      for (var col = 0; col < N - 1; col++) {
        var i0 = row * N + col, i1 = i0 + 1, i2 = i0 + N, i3 = i2 + 1;
        triIdx.push(i0, i2, i1, i1, i2, i3);
      }
    }
    var idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triIdx), gl.STATIC_DRAW);

    var verts = new Float32Array(N * N * 3);
    var norms = new Float32Array(N * N * 3);
    var vBuf = gl.createBuffer();
    var nBuf = gl.createBuffer();
    var matTmp = new Float32Array(9);

    function evalY(x, z) {
      var rr = Math.sqrt(x * x + z * z), y = 0;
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
      return Math.max(-1.4, Math.min(1.4, y));
    }

    function rebuildMesh() {
      var k = 0, eps = 0.05;
      for (var r = 0; r < N; r++) {
        var z = (r / (N - 1) - 0.5) * 3.0;
        for (var c = 0; c < N; c++) {
          var x = (c / (N - 1) - 0.5) * 3.0;
          verts[k] = x; verts[k + 1] = evalY(x, z); verts[k + 2] = z;
          var hx = evalY(x + eps, z) - evalY(x - eps, z);
          var hz = evalY(x, z + eps) - evalY(x, z - eps);
          var nx = -hx, ny = 2 * eps, nz = -hz;
          var nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
          norms[k] = nx / nl; norms[k + 1] = ny / nl; norms[k + 2] = nz / nl;
          k += 3;
        }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, vBuf);
      gl.bufferData(gl.ARRAY_BUFFER, verts, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, nBuf);
      gl.bufferData(gl.ARRAY_BUFFER, norms, gl.DYNAMIC_DRAW);
    }

    var aspect = 1.4, dragging = false, lx = 0, ly = 0, disposed = false, inView = true, raf = null;

    function resize() {
      var rect = canvas.parentElement.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      var dpr = Math.min(dprCap, window.devicePixelRatio || 1);
      var w = Math.max(200, Math.round(rect.width * dpr));
      var h = Math.max(160, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      aspect = w / h;
      gl.viewport(0, 0, w, h);
    }

    function draw() {
      if (disposed) return;
      gl.clearColor(0.032, 0.042, 0.105, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, vBuf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, nBuf);
      gl.enableVertexAttribArray(aNrm);
      gl.vertexAttribPointer(aNrm, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.uniformMatrix3fv(uLoc.uRot, false, rotMat3(state.rotY, state.rotX, matTmp));
      gl.uniform1f(uLoc.uAspect, aspect);
      gl.drawElements(gl.TRIANGLES, triIdx.length, gl.UNSIGNED_SHORT, 0);
    }

    function loop() {
      if (disposed || !inView || document.hidden || !state.autoSpin) { raf = null; return; }
      if (!dragging && !reduceMotion()) state.rotY += 0.005;
      draw();
      raf = requestAnimationFrame(loop);
    }
    function start() { if (!raf && !disposed && inView && !document.hidden && state.autoSpin && !reduceMotion()) raf = requestAnimationFrame(loop); }

    function onPD(e) { dragging = true; lx = e.clientX; ly = e.clientY; try { canvas.setPointerCapture(e.pointerId); } catch (_e) {} }
    function onPU() { dragging = false; }
    function onPM(e) {
      if (!dragging) return;
      state.rotY += (e.clientX - lx) * 0.011;
      state.rotX = Math.max(-1.2, Math.min(1.2, state.rotX + (e.clientY - ly) * 0.009));
      lx = e.clientX; ly = e.clientY;
      draw();
    }
    canvas.addEventListener('pointerdown', onPD);
    window.addEventListener('pointerup', onPU);
    canvas.addEventListener('pointermove', onPM);

    var ro = null;
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(function () { resize(); draw(); });
      ro.observe(canvas.parentElement);
    } else {
      window.addEventListener('resize', resize, { passive: true });
    }
    var onVis = function () { if (!document.hidden) start(); };
    document.addEventListener('visibilitychange', onVis);

    var io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (en) {
        inView = en[0].isIntersecting;
        if (inView) { draw(); start(); }
      }, { threshold: 0.02 });
      io.observe(canvas);
    }

    rebuildMesh(); resize(); draw(); start();

    return {
      supported: true,
      update: function (patch) {
        Object.assign(state, patch || {});
        rebuildMesh(); draw();
        if (state.autoSpin) start();
      },
      resize: function () { resize(); draw(); },
      dispose: function () {
        disposed = true;
        if (raf) cancelAnimationFrame(raf);
        if (io) io.disconnect();
        if (ro) ro.disconnect();
        else window.removeEventListener('resize', resize);
        canvas.removeEventListener('pointerdown', onPD);
        window.removeEventListener('pointerup', onPU);
        canvas.removeEventListener('pointermove', onPM);
        document.removeEventListener('visibilitychange', onVis);
        gl.deleteBuffer(vBuf); gl.deleteBuffer(nBuf); gl.deleteBuffer(idxBuf); gl.deleteProgram(prog);
      }
    };
  }

  /* -------------------------------------------------------------------
     4. ZERO-REFLOW 2D-CANVAS 3D PROJECTION SCENE (Trig, Matrix, Prob, Speed)
     ------------------------------------------------------------------- */
  function createLine3DScene(canvas, drawCallback, opts) {
    if (!canvas) return null;
    opts = opts || {};
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    var rotY = opts.rotY !== undefined ? opts.rotY : 0.55;
    var rotX = opts.rotX !== undefined ? opts.rotX : 0.42;
    var autoSpin = opts.autoSpin !== false;
    var dprCap = getPerfTier() === 'low' ? 1.15 : 1.5;
    var dragging = false, lx = 0, ly = 0, raf = null, disposed = false, inView = true;
    var cw = 320, ch = 220;

    function resize() {
      var parent = canvas.parentElement;
      if (!parent) return;
      var r = parent.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return;
      var dpr = Math.min(dprCap, window.devicePixelRatio || 1);
      var w = Math.max(200, Math.round(r.width * dpr));
      var h = Math.max(150, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
      }
      cw = w; ch = h;
    }

    function project(x, y, z, w, h) {
      var cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
      var x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      var y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
      var fov = Math.min(w, h) * 0.44;
      var s = 3.2 / (3.8 + z2);
      return [w * 0.5 + x1 * fov * s, h * 0.5 - y2 * fov * s, z2, s];
    }

    function renderOne(now) {
      drawCallback(ctx, cw, ch, project, now * 0.001, rotY, rotX);
    }

    function loop(now) {
      if (disposed || !inView || document.hidden) { raf = null; return; }
      if (!dragging && autoSpin && !reduceMotion()) rotY += 0.0032;
      renderOne(now);
      raf = requestAnimationFrame(loop);
    }
    function start() {
      if (!raf && !disposed && inView && !document.hidden) raf = requestAnimationFrame(loop);
    }

    function onPD(e) { dragging = true; lx = e.clientX; ly = e.clientY; try { canvas.setPointerCapture(e.pointerId); } catch (_e) {} }
    function onPU() { dragging = false; }
    function onPM(e) {
      if (!dragging) return;
      rotY += (e.clientX - lx) * 0.011;
      rotX = Math.max(-1.1, Math.min(1.1, rotX + (e.clientY - ly) * 0.009));
      lx = e.clientX; ly = e.clientY;
      renderOne(performance.now());
    }
    canvas.addEventListener('pointerdown', onPD);
    window.addEventListener('pointerup', onPU);
    canvas.addEventListener('pointermove', onPM);

    var ro = null;
    if ('ResizeObserver' in window && canvas.parentElement) {
      ro = new ResizeObserver(function () { resize(); renderOne(performance.now()); });
      ro.observe(canvas.parentElement);
    } else {
      window.addEventListener('resize', resize, { passive: true });
    }
    var onVis = function () { if (!document.hidden) start(); };
    document.addEventListener('visibilitychange', onVis);

    var io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (en) {
        inView = en[0].isIntersecting;
        if (inView) { resize(); renderOne(performance.now()); start(); }
      }, { threshold: 0.02 });
      io.observe(canvas);
    }

    resize();
    renderOne(performance.now());
    start();

    return {
      redraw: function () { renderOne(performance.now()); },
      setAutoSpin: function (v) { autoSpin = !!v; if (v) start(); },
      dispose: function () {
        disposed = true;
        if (raf) cancelAnimationFrame(raf);
        if (io) io.disconnect();
        if (ro) ro.disconnect();
        else window.removeEventListener('resize', resize);
        canvas.removeEventListener('pointerdown', onPD);
        window.removeEventListener('pointerup', onPU);
        canvas.removeEventListener('pointermove', onPM);
        document.removeEventListener('visibilitychange', onVis);
      }
    };
  }

  window.MHWebGL = {
    SHAPE_NAMES: SHAPE_NAMES,
    getPerfTier: getPerfTier,
    lazyMount: lazyMount,
    createMorphHero: createMorphHero,
    createToolStageCanvas: createToolStageCanvas,
    createAuroraBanner: createAuroraBanner,
    createSurfaceLab: createSurfaceLab,
    createLine3DScene: createLine3DScene
  };
})();
