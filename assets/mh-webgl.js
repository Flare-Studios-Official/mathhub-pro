/* =====================================================================
   MathHub Pro — Next-Gen Pure WebGL 2 Sculptural & Interactive Engine
   Zero external libraries. Adaptive DPR & mesh resolution. Mobile-first.
   Capabilities:
     1. createMorphHero(canvas, opts):
        - Volumetric Aurora nebula shader backdrop + subtle twinkling stars
        - SOLID lit iridescent morphing 3D parametric sculpture (64x48 grid)
          morphing smoothly across 6 distinct mathematical manifolds:
          [Orb, Torus, Trefoil Knot, Crystal, Helix Ribbon, Ripple Wave]
        - Built-in shader contour lattice, Fresnel rim glow & 3-point specular
        - Tilted glowing gyroscope orbital rings
        - Companion sparkling GPU particle aura with curl swirl on morph
        - Touch/mouse orbit drag with inertia + scroll tilt + offscreen pause
     2. createToolStageCanvas(canvas, toolId, category):
        - Domain-specific procedural WebGL 2 animated backdrops across tools:
          waves | lattice | flow | matrix | bars | gaussian | radial | aurora
     3. createSurfaceLab(canvas, opts):
        - Lit shaded 3D mathematical surface (z = f(x,y)) with crisp contour
          wireframe overlay, specular lighting, base axes & height ramp
     4. createTrig3D(canvas, getState):
        - Interactive 3D unit circle & rotating phasor + evolving sin/cos ribbon
     5. createMatrix3D(canvas, getMat):
        - Interactive 3D unit cube & basis vectors transformed live by A
     6. createSpeed3D(canvas, getState):
        - 3D perspective motion tunnel with moving speed orbs & light trails
     7. createProbability3D(canvas, getState):
        - Live interactive 3D tumbling die / Gaussian particle cloud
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

  function getGL(canvas) {
    try {
      var opts = { alpha: true, antialias: true, powerPreference: 'default', preserveDrawingBuffer: false };
      return canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
    } catch (_e) {
      return null;
    }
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

  function evalManifold(kind, u, v) {
    // u, v in [0, 1] — closed or smoothly bounded parametric surface
    var TAU = Math.PI * 2;
    var x = 0, y = 0, z = 0;

    if (kind === 0) {
      // Smooth Harmonic Organic Orb (sculptural liquid sphere, zero sharp creases)
      var th = u * TAU;
      var ph = v * Math.PI;
      var sp = Math.sin(ph);
      var wave = 1.0
        + 0.085 * Math.sin(th * 3.0) * sp * sp
        + 0.065 * Math.cos(th * 2.0 - ph * 2.0) * sp
        + 0.045 * Math.sin(ph * 3.0);
      var r0 = 0.96 * wave;
      x = r0 * sp * Math.cos(th);
      y = r0 * Math.cos(ph);
      z = r0 * sp * Math.sin(th);
    } else if (kind === 1) {
      // Sculptural Rippled Torus (tilted toward camera)
      var tu = u * TAU;
      var tv = v * TAU;
      var R = 0.92;
      var r = 0.36 + 0.04 * Math.sin(tu * 5.0 + tv * 2.0);
      var bx = (R + r * Math.cos(tv)) * Math.cos(tu);
      var by = (R + r * Math.cos(tv)) * Math.sin(tu);
      var bz = r * Math.sin(tv);
      x = bx;
      y = by * 0.78 - bz * 0.62;
      z = by * 0.62 + bz * 0.78;
    } else if (kind === 2) {
      // True Braided Trefoil Knot Tube (with Frenet-like frame)
      var t = u * TAU;
      var w = v * TAU;
      var s = 0.34;
      var cx = (Math.sin(t) + 2.0 * Math.sin(2.0 * t)) * s;
      var cy = (Math.cos(t) - 2.0 * Math.cos(2.0 * t)) * s;
      var cz = (-Math.sin(3.0 * t)) * s * 1.25;
      var tx = (Math.cos(t) + 4.0 * Math.cos(2.0 * t)) * s;
      var ty = (-Math.sin(t) + 4.0 * Math.sin(2.0 * t)) * s;
      var tz = (-3.0 * Math.cos(3.0 * t)) * s * 1.25;
      var tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;
      var nx = -ty, ny = tx, nz = 0;
      var nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (nl < 0.01) { nx = 1; ny = 0; nz = 0; nl = 1; }
      nx /= nl; ny /= nl; nz /= nl;
      var bx2 = ty * nz - tz * ny;
      var by2 = tz * nx - tx * nz;
      var bz2 = tx * ny - ty * nx;
      var tr = 0.175 + 0.018 * Math.cos(w * 3.0);
      var cw = Math.cos(w) * tr, sw = Math.sin(w) * tr;
      x = cx + nx * cw + bx2 * sw;
      y = cy + ny * cw + by2 * sw;
      z = cz + nz * cw + bz2 * sw;
    } else if (kind === 3) {
      // Twisted Superellipsoid Crystal (octa/rounded cube hybrid)
      var cu = u * TAU;
      var cv = v * Math.PI - Math.PI * 0.5;
      var e1 = 0.48, e2 = 0.48;
      var spow = function (val, e) {
        var sg = val < 0 ? -1 : 1;
        return sg * Math.pow(Math.abs(val), e);
      };
      var sc = spow(Math.cos(cv), e1);
      var px = sc * spow(Math.cos(cu), e2) * 1.02;
      var py = spow(Math.sin(cv), e1) * 1.02;
      var pz = sc * spow(Math.sin(cu), e2) * 1.02;
      // subtle helical twist for dimensional drama
      var tw = py * 0.72;
      var ctw = Math.cos(tw), stw = Math.sin(tw);
      x = px * ctw - pz * stw;
      y = py;
      z = px * stw + pz * ctw;
    } else if (kind === 4) {
      // Sculptural Twisted Ribbon / Möbius-inspired Harmonic Shell
      var ru = u * TAU;
      var rv = v * 2.0 - 1.0;
      var rad = 0.88;
      var half = 0.56;
      var twist = ru * 1.5;
      var rx = (rad + rv * half * Math.cos(twist)) * Math.cos(ru);
      var ry = (rad + rv * half * Math.cos(twist)) * Math.sin(ru);
      var rz = rv * half * Math.sin(twist);
      // tilt slightly
      x = rx * 0.96;
      y = ry * 0.72 - rz * 0.68;
      z = ry * 0.68 + rz * 0.72;
    } else {
      // Rippling 3D Sinc Interference Wave Surface
      var gx = (u * 2.0 - 1.0) * 1.38;
      var gz = (v * 2.0 - 1.0) * 1.38;
      var d = Math.sqrt(gx * gx + gz * gz) * 4.2;
      var gy = (d < 0.06 ? 1.0 : Math.sin(d) / d) * 0.88 - 0.16;
      // add gentle secondary diagonal ripple
      gy += 0.12 * Math.cos(gx * 3.0 - gz * 2.5);
      // slight tilt toward viewer
      x = gx;
      y = gy * 0.88 - gz * 0.25;
      z = gy * 0.25 + gz * 0.88;
    }
    return [x, y, z];
  }

  function buildMeshData(kind, segU, segV) {
    var verts = new Float32Array((segU + 1) * (segV + 1) * 3);
    var norms = new Float32Array((segU + 1) * (segV + 1) * 3);
    var eps = 0.004;
    var p = 0;

    for (var j = 0; j <= segV; j++) {
      var v = j / segV;
      for (var i = 0; i <= segU; i++) {
        var u = i / segU;
        var pt = evalManifold(kind, u, v);
        verts[p] = pt[0]; verts[p + 1] = pt[1]; verts[p + 2] = pt[2];

        // Finite-difference normal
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
    var cx = Math.cos(tiltX), sx = Math.sin(tiltX);
    var cz = Math.cos(tiltZ), sz = Math.sin(tiltZ);
    for (var i = 0; i < segs; i++) {
      var a = (i / segs) * Math.PI * 2;
      var x = Math.cos(a) * radius;
      var y = 0;
      var z = Math.sin(a) * radius;
      // tilt X then Z
      var y1 = y * cx - z * sx;
      var z1 = y * sx + z * cx;
      var x2 = x * cz - y1 * sz;
      var y2 = x * sz + y1 * cz;
      arr[i * 3] = x2; arr[i * 3 + 1] = y2; arr[i * 3 + 2] = z1;
    }
    return arr;
  }

  function sampleAuraParticles(kind, count) {
    var out = new Float32Array(count * 3);
    for (var i = 0; i < count; i++) {
      var u = ((i * 0.6180339887) % 1);
      var v = (i + 0.5) / count;
      var pt = evalManifold(kind, u, v);
      var push = 1.12 + 0.34 * (((i * 73) % 100) / 100);
      out[i * 3] = pt[0] * push;
      out[i * 3 + 1] = pt[1] * push;
      out[i * 3 + 2] = pt[2] * push;
    }
    return out;
  }

  /* -------------------------------------------------------------------
     1. FLAGSHIP HOMEPAGE HERO: Lit Iridescent Morphing 3D Sculpture
     ------------------------------------------------------------------- */
  function createMorphHero(canvas, options) {
    if (!canvas) return null;
    options = options || {};
    var gl = getGL(canvas);
    var tier = getPerfTier();

    if (!gl) {
      canvas.style.display = 'none';
      if (options.onShapeChange) options.onShapeChange(0, SHAPE_NAMES[0], false);
      return { setShape: function () {}, dispose: function () {}, supported: false };
    }

    var segU = tier === 'high' ? 60 : (tier === 'mid' ? 44 : 30);
    var segV = tier === 'high' ? 42 : (tier === 'mid' ? 30 : 22);
    var ptCount = tier === 'high' ? 520 : (tier === 'mid' ? 320 : 180);
    var dprCap = tier === 'high' ? 2 : (tier === 'mid' ? 1.5 : 1);

    // Precompute all 6 manifolds & particle clouds
    var meshes = [], pClouds = [];
    for (var m = 0; m < 6; m++) {
      meshes.push(buildMeshData(m, segU, segV));
      pClouds.push(sampleAuraParticles(m, ptCount));
    }

    // UV & index buffers (reused across all manifolds!)
    var uvArr = new Float32Array((segU + 1) * (segV + 1) * 2);
    var up = 0;
    for (var vj = 0; vj <= segV; vj++) {
      for (var ui = 0; ui <= segU; ui++) {
        uvArr[up++] = ui / segU;
        uvArr[up++] = vj / segV;
      }
    }
    var indices = [];
    for (var r = 0; r < segV; r++) {
      for (var c = 0; c < segU; c++) {
        var i0 = r * (segU + 1) + c;
        var i1 = i0 + 1;
        var i2 = i0 + (segU + 1);
        var i3 = i2 + 1;
        indices.push(i0, i2, i1, i1, i2, i3);
      }
    }

    // Pass 1: Atmospheric Cosmic Aurora Backdrop
    var bgVS = 'attribute vec2 aPos; varying vec2 vUv; void main(){ vUv=aPos*0.5+0.5; gl_Position=vec4(aPos,0.0,1.0); }';
    var bgFS = [
      'precision mediump float;',
      'varying vec2 vUv;',
      'uniform float uTime;',
      'uniform vec2 uMouse;',
      'void main(){',
      '  vec2 uv = vUv;',
      '  float t = uTime * 0.22;',
      '  vec2 p = uv - 0.5;',
      '  float w1 = sin(uv.x*3.2 + t + uMouse.x*0.8) * cos(uv.y*2.5 - t*0.55) * 0.5 + 0.5;',
      '  float w2 = sin((uv.x*2.2 - uv.y*2.8) + t*0.75 + uMouse.y*0.7) * 0.5 + 0.5;',
      '  float w3 = cos(length(p*2.0) * 2.8 - t*0.95) * 0.5 + 0.5;',
      '  vec3 base = vec3(0.018, 0.022, 0.068);',
      '  vec3 indigo = vec3(0.24, 0.16, 0.72);',
      '  vec3 violet = vec3(0.46, 0.14, 0.70);',
      '  vec3 cyan = vec3(0.03, 0.50, 0.74);',
      '  vec3 rose = vec3(0.68, 0.18, 0.44);',
      '  vec3 col = base;',
      '  col += indigo * smoothstep(0.18, 0.96, w1) * 0.42;',
      '  col += violet * smoothstep(0.35, 0.98, w2 * (1.0 - uv.y*0.35)) * 0.30;',
      '  col += cyan * smoothstep(0.30, 0.96, w3 * uv.y) * 0.26;',
      '  col += rose * smoothstep(0.72, 1.0, w1*w2) * 0.22;',
      '  // Soft atmospheric halo behind sculpture',
      '  float glow = exp(-dot(p*vec2(1.4,1.6), p*vec2(1.4,1.6)) * 2.6);',
      '  col += vec3(0.10, 0.14, 0.36) * glow * 0.75;',
      '  // Crisp pinpoint radial twinkling stars (no square blocks!)',
      '  vec2 sc = uv * vec2(34.0, 20.0);',
      '  vec2 gv = floor(sc);',
      '  vec2 fv = fract(sc) - 0.5;',
      '  float h = fract(sin(dot(gv, vec2(127.1, 311.7))) * 43758.5453);',
      '  if(h > 0.90){',
      '    vec2 off = vec2(fract(h*13.7)-0.5, fract(h*29.3)-0.5) * 0.6;',
      '    float d = length(fv - off);',
      '    float tw = 0.55 + 0.45 * sin(uTime * (1.6 + h*2.0) + h * 70.0);',
      '    float st = smoothstep(0.11, 0.0, d) * tw;',
      '    col += mix(vec3(0.72, 0.88, 1.0), vec3(1.0, 0.86, 0.95), fract(h*7.1)) * st * 0.72;',
      '  }',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n');

    // Pass 2: Lit Iridescent Morphing 3D Parametric Mesh
    var meshVS = [
      'precision mediump float;',
      'attribute vec3 aPosA; attribute vec3 aPosB;',
      'attribute vec3 aNrmA; attribute vec3 aNrmB;',
      'attribute vec2 aUv;',
      'uniform float uMorph; uniform float uTime;',
      'uniform mat3 uRot; uniform float uAspect;',
      'uniform float uOffsetX; uniform float uOffsetY; uniform float uScale;',
      'varying vec3 vNrm; varying vec3 vView; varying vec2 vUv; varying float vSwirl; varying float vY;',
      'void main(){',
      '  float e = uMorph * uMorph * (3.0 - 2.0 * uMorph);',
      '  float swirl = sin(e * 3.14159265);',
      '  vec3 pos = mix(aPosA, aPosB, e);',
      '  float pulse = 0.025 * sin(uTime * 1.8 + pos.x * 3.0 + pos.y * 2.6);',
      '  pos += normalize(mix(aNrmA, aNrmB, e) + vec3(0.0001)) * (pulse + 0.08 * swirl * sin(aUv.x * 18.84 + uTime * 3.2));',
      '  float ta = swirl * 0.50 * pos.y;',
      '  float c = cos(ta), s = sin(ta);',
      '  pos = vec3(pos.x*c - pos.z*s, pos.y, pos.x*s + pos.z*c);',
      '  vec3 nrm = normalize(mix(aNrmA, aNrmB, e) + vec3(0.0001));',
      '  vec3 r = uRot * (pos * uScale);',
      '  vec3 rn = normalize(uRot * nrm);',
      '  float z = r.z + 3.65;',
      '  float fov = 1.92;',
      '  float sx = (r.x * fov / z) / max(0.76, uAspect * 0.88) + uOffsetX;',
      '  float sy = (r.y * fov / z) * 0.94 + uOffsetY;',
      '  gl_Position = vec4(sx, sy, clamp(-r.z * 0.28, -0.95, 0.95), 1.0);',
      '  vNrm = rn;',
      '  vView = normalize(vec3(0.0, 0.0, 1.0) - r * 0.22);',
      '  vUv = aUv;',
      '  vSwirl = swirl;',
      '  vY = pos.y;',
      '}'
    ].join('\n');

    var meshFS = [
      'precision mediump float;',
      'varying vec3 vNrm; varying vec3 vView; varying vec2 vUv; varying float vSwirl; varying float vY;',
      'uniform float uTime;',
      'vec3 palette(float t){',
      '  // Liquid prism bismuth: deep indigo -> electric violet -> magenta -> cyan -> amber',
      '  vec3 a = vec3(0.32, 0.24, 0.52);',
      '  vec3 b = vec3(0.42, 0.34, 0.40);',
      '  vec3 c = vec3(1.0, 1.0, 1.0);',
      '  vec3 d = vec3(0.18, 0.42, 0.68);',
      '  return a + b * cos(6.28318 * (c * t + d));',
      '}',
      'void main(){',
      '  vec3 N = normalize(gl_FrontFacing ? vNrm : -vNrm);',
      '  vec3 V = normalize(vView);',
      '  float ndv = max(dot(N, V), 0.0);',
      '  float fresnel = pow(1.0 - ndv, 2.7);',
      '  // Dramatic 3-point gallery lighting with rich dark shadow pockets',
      '  vec3 L1 = normalize(vec3(0.8, 0.9, 0.72));',
      '  vec3 L2 = normalize(vec3(-0.9, -0.25, 0.35));',
      '  vec3 L3 = normalize(vec3(0.0, -0.95, -0.35));',
      '  float d1 = pow(max(dot(N, L1), 0.0), 1.4);',
      '  float d2 = pow(max(dot(N, L2), 0.0), 1.8);',
      '  float s1 = pow(max(dot(reflect(-L1, N), V), 0.0), 46.0);',
      '  float s2 = pow(max(dot(reflect(-L2, N), V), 0.0), 26.0);',
      '  vec3 iri = palette(ndv * 0.95 + vY * 0.36 + uTime * 0.07 + sin(vUv.x * 6.28318) * 0.18);',
      '  // Deep obsidian-sapphire base so bright iridescence pops with real 3D volume',
      '  vec3 col = vec3(0.04, 0.04, 0.13) + iri * (0.16 + 0.56 * d1 + 0.24 * d2);',
      '  // Rim glow (cyan key + violet/rose rim)',
      '  col += mix(vec3(0.22, 0.86, 1.0), vec3(0.95, 0.42, 0.85), smoothstep(-0.4, 0.7, N.x)) * fresnel * 0.92;',
      '  // Crisp glassy specular highlights',
      '  col += vec3(1.0, 0.93, 0.80) * s1 * 1.05;',
      '  col += vec3(0.58, 0.45, 1.0) * s2 * 0.42;',
      '  col += vec3(0.06, 0.75, 0.62) * max(dot(N, L3), 0.0) * 0.22;',
      '  // Delicate hairline mathematical contour grid',
      '  float lu = abs(fract(vUv.x * 16.0 - 0.5) - 0.5);',
      '  float lv = abs(fract(vUv.y * 12.0 - 0.5) - 0.5);',
      '  float grid = 1.0 - smoothstep(0.010, 0.038, min(lu, lv));',
      '  col += mix(vec3(0.58, 0.90, 1.0), vec3(1.0, 0.84, 0.52), vSwirl) * grid * (0.12 + 0.34 * fresnel + 0.22 * vSwirl);',
      '  col = clamp(col, 0.0, 1.0);',
      '  gl_FragColor = vec4(col, 0.96);',
      '}'
    ].join('\n');

    // Pass 3: Luminous Orbital Rings
    var ringVS = [
      'precision mediump float;',
      'attribute vec3 aPos;',
      'uniform mat3 uRot; uniform float uAspect; uniform float uOffsetX; uniform float uOffsetY; uniform float uScale;',
      'void main(){',
      '  vec3 r = uRot * (aPos * uScale);',
      '  float z = r.z + 3.55;',
      '  float fov = 1.88;',
      '  gl_Position = vec4((r.x*fov/z)/max(0.76,uAspect*0.88)+uOffsetX, (r.y*fov/z)*0.94+uOffsetY, clamp(-r.z*0.28,-0.95,0.95), 1.0);',
      '}'
    ].join('\n');
    var ringFS = 'precision mediump float; uniform vec4 uCol; void main(){ gl_FragColor = uCol; }';

    // Pass 4: Sparkling Companion Particle Aura
    var ptVS = [
      'precision mediump float;',
      'attribute vec3 aA; attribute vec3 aB; attribute float aR;',
      'uniform float uMorph; uniform float uTime; uniform float uPtScale;',
      'uniform mat3 uRot; uniform float uAspect; uniform float uOffsetX; uniform float uOffsetY; uniform float uScale;',
      'varying float vD; varying float vR;',
      'void main(){',
      '  float e = uMorph*uMorph*(3.0-2.0*uMorph);',
      '  float swirl = sin(e * 3.14159265);',
      '  vec3 p = mix(aA, aB, e);',
      '  p *= 1.0 + 0.04*sin(uTime*1.4 + aR*6.28) + 0.34*swirl;',
      '  p.x += sin(p.y*3.2 + uTime*1.6 + aR*6.28) * 0.24 * swirl;',
      '  p.y += cos(p.z*3.2 + uTime*1.4 + aR*6.28) * 0.24 * swirl;',
      '  vec3 r = uRot * (p * uScale);',
      '  float z = r.z + 3.55;',
      '  float fov = 1.88;',
      '  gl_Position = vec4((r.x*fov/z)/max(0.76,uAspect*0.88)+uOffsetX, (r.y*fov/z)*0.94+uOffsetY, clamp(-r.z*0.28,-0.95,0.95), 1.0);',
      '  vD = clamp((r.z + 1.8)/3.4, 0.0, 1.0);',
      '  vR = aR;',
      '  gl_PointSize = clamp((uPtScale * (1.8 + vD*3.6 + swirl*1.6)) / z * 2.2, 1.8, 12.0);',
      '}'
    ].join('\n');
    var ptFS = [
      'precision mediump float;',
      'varying float vD; varying float vR;',
      'void main(){',
      '  float d = length(gl_PointCoord - 0.5);',
      '  if(d > 0.5) discard;',
      '  float g = pow(1.0 - d*2.0, 1.8);',
      '  vec3 c = vR > 0.72 ? vec3(1.0, 0.82, 0.38) : (vR > 0.38 ? vec3(0.45, 0.96, 1.0) : vec3(0.66, 0.55, 1.0));',
      '  float a = g * (0.45 + 0.55*vD);',
      '  gl_FragColor = vec4(c*a, a);',
      '}'
    ].join('\n');

    var pBg = createProgram(gl, bgVS, bgFS);
    var pMesh = createProgram(gl, meshVS, meshFS);
    var pRing = createProgram(gl, ringVS, ringFS);
    var pPt = createProgram(gl, ptVS, ptFS);
    if (!pBg || !pMesh || !pRing || !pPt) {
      canvas.style.display = 'none';
      return { setShape: function () {}, dispose: function () {}, supported: false };
    }

    // Create buffers
    function mkBuf(data, type, mode) {
      var b = gl.createBuffer();
      gl.bindBuffer(type || gl.ARRAY_BUFFER, b);
      gl.bufferData(type || gl.ARRAY_BUFFER, data, mode || gl.STATIC_DRAW);
      return b;
    }

    var quadBuf = mkBuf(new Float32Array([-1,-1, 1,-1, -1,1, 1,1]));
    var uvBuf = mkBuf(uvArr);
    var idxBuf = mkBuf(new Uint16Array(indices), gl.ELEMENT_ARRAY_BUFFER);

    var bPosA = mkBuf(meshes[0].pos, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    var bPosB = mkBuf(meshes[0].pos, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    var bNrmA = mkBuf(meshes[0].nrm, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    var bNrmB = mkBuf(meshes[0].nrm, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);

    var ring1Buf = mkBuf(buildRingVerts(1.68, 96, 0.35, 0.18));
    var ring2Buf = mkBuf(buildRingVerts(1.92, 96, -0.45, -0.32));

    var bPtA = mkBuf(pClouds[0], gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    var bPtB = mkBuf(pClouds[0], gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    var ptRand = new Float32Array(ptCount);
    for (var pi = 0; pi < ptCount; pi++) ptRand[pi] = Math.random();
    var bPtR = mkBuf(ptRand);

    // State
    var targetIdx = 0, morphT = 1.0, morphStart = 0;
    var rotY = 0.45, rotX = 0.24, velY = 0.0, targetRotX = 0.24;
    var mouseX = 0, mouseY = 0, dragging = false, lastPX = 0, lastPY = 0;
    var inView = true, visible = !document.hidden, disposed = false, rafId = null;
    var lastAuto = performance.now(), t0 = performance.now();
    var aspect = 1.4, dpr = 1;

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
      if (idx === targetIdx && morphT >= 1.0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, bPosA); gl.bufferSubData(gl.ARRAY_BUFFER, 0, meshes[targetIdx].pos);
      gl.bindBuffer(gl.ARRAY_BUFFER, bNrmA); gl.bufferSubData(gl.ARRAY_BUFFER, 0, meshes[targetIdx].nrm);
      gl.bindBuffer(gl.ARRAY_BUFFER, bPtA);  gl.bufferSubData(gl.ARRAY_BUFFER, 0, pClouds[targetIdx]);
      targetIdx = idx;
      gl.bindBuffer(gl.ARRAY_BUFFER, bPosB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, meshes[targetIdx].pos);
      gl.bindBuffer(gl.ARRAY_BUFFER, bNrmB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, meshes[targetIdx].nrm);
      gl.bindBuffer(gl.ARRAY_BUFFER, bPtB);  gl.bufferSubData(gl.ARRAY_BUFFER, 0, pClouds[targetIdx]);
      morphT = 0.0; morphStart = performance.now(); lastAuto = morphStart;
      if (options.onShapeChange) options.onShapeChange(targetIdx, SHAPE_NAMES[targetIdx], true);
      if (reduceMotion()) { morphT = 1.0; renderFrame(performance.now()); }
    }

    function bindAttrib(prog, name, buf, size) {
      var loc = gl.getAttribLocation(prog, name);
      if (loc < 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    }

    function renderFrame(now) {
      if (disposed) return;
      var elapsed = (now - t0) * 0.001;
      var scrollBias = Math.min(1, (window.scrollY || 0) / 500);

      if (morphT < 1.0) {
        morphT = Math.min(1.0, (now - morphStart) / 1400);
      } else if (!reduceMotion() && options.autoCycle !== false && now - lastAuto > 5200 && !dragging) {
        setShape((targetIdx + 1) % meshes.length);
      }

      if (!dragging && !reduceMotion()) {
        rotY += 0.0055 + velY;
        velY *= 0.94;
        rotX += (targetRotX + scrollBias * 0.35 - rotX) * 0.06;
      }

      var isWide = aspect > 1.28;
      var offX = isWide ? (options.offsetDesktop || 0.38) : 0.0;
      var offY = isWide ? 0.0 : (options.offsetMobile !== undefined ? options.offsetMobile : 0.0);
      var scale = isWide ? (options.scaleDesktop || 1.04) : (options.scaleMobile || 0.96);
      var rot = rotMat3(rotY + mouseX * 0.30, rotX + mouseY * 0.18);

      gl.clearColor(0.024, 0.032, 0.088, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // 1. Aurora cosmic backdrop
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(pBg);
      bindAttrib(pBg, 'aPos', quadBuf, 2);
      gl.uniform1f(gl.getUniformLocation(pBg, 'uTime'), reduceMotion() ? 0.8 : elapsed);
      gl.uniform2f(gl.getUniformLocation(pBg, 'uMouse'), mouseX, mouseY);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 2. Lit iridescent solid morphing sculpture
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(pMesh);
      bindAttrib(pMesh, 'aPosA', bPosA, 3);
      bindAttrib(pMesh, 'aPosB', bPosB, 3);
      bindAttrib(pMesh, 'aNrmA', bNrmA, 3);
      bindAttrib(pMesh, 'aNrmB', bNrmB, 3);
      bindAttrib(pMesh, 'aUv', uvBuf, 2);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.uniform1f(gl.getUniformLocation(pMesh, 'uMorph'), morphT);
      gl.uniform1f(gl.getUniformLocation(pMesh, 'uTime'), reduceMotion() ? 0.0 : elapsed);
      gl.uniformMatrix3fv(gl.getUniformLocation(pMesh, 'uRot'), false, rot);
      gl.uniform1f(gl.getUniformLocation(pMesh, 'uAspect'), aspect);
      gl.uniform1f(gl.getUniformLocation(pMesh, 'uOffsetX'), offX);
      gl.uniform1f(gl.getUniformLocation(pMesh, 'uOffsetY'), offY);
      gl.uniform1f(gl.getUniformLocation(pMesh, 'uScale'), scale);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);

      // 3. Delicate glowing orbital rings
      gl.depthMask(false);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(pRing);
      var rRot1 = rotMat3(-elapsed * 0.25 + mouseX * 0.2, 0.25 + Math.sin(elapsed * 0.4) * 0.15);
      bindAttrib(pRing, 'aPos', ring1Buf, 3);
      gl.uniformMatrix3fv(gl.getUniformLocation(pRing, 'uRot'), false, rRot1);
      gl.uniform1f(gl.getUniformLocation(pRing, 'uAspect'), aspect);
      gl.uniform1f(gl.getUniformLocation(pRing, 'uOffsetX'), offX);
      gl.uniform1f(gl.getUniformLocation(pRing, 'uOffsetY'), offY);
      gl.uniform1f(gl.getUniformLocation(pRing, 'uScale'), scale);
      gl.uniform4f(gl.getUniformLocation(pRing, 'uCol'), 0.35, 0.88, 1.0, 0.36);
      gl.drawArrays(gl.LINE_LOOP, 0, 96);

      var rRot2 = rotMat3(elapsed * 0.18 - mouseX * 0.15, -0.35 + Math.cos(elapsed * 0.35) * 0.12);
      bindAttrib(pRing, 'aPos', ring2Buf, 3);
      gl.uniformMatrix3fv(gl.getUniformLocation(pRing, 'uRot'), false, rRot2);
      gl.uniform4f(gl.getUniformLocation(pRing, 'uCol'), 0.68, 0.48, 1.0, 0.28);
      gl.drawArrays(gl.LINE_LOOP, 0, 96);

      // 4. Sparkling companion particles
      gl.useProgram(pPt);
      bindAttrib(pPt, 'aA', bPtA, 3);
      bindAttrib(pPt, 'aB', bPtB, 3);
      bindAttrib(pPt, 'aR', bPtR, 1);
      gl.uniform1f(gl.getUniformLocation(pPt, 'uMorph'), morphT);
      gl.uniform1f(gl.getUniformLocation(pPt, 'uTime'), reduceMotion() ? 0.0 : elapsed);
      gl.uniform1f(gl.getUniformLocation(pPt, 'uPtScale'), dpr * (tier === 'high' ? 1.55 : 1.3));
      gl.uniformMatrix3fv(gl.getUniformLocation(pPt, 'uRot'), false, rot);
      gl.uniform1f(gl.getUniformLocation(pPt, 'uAspect'), aspect);
      gl.uniform1f(gl.getUniformLocation(pPt, 'uOffsetX'), offX);
      gl.uniform1f(gl.getUniformLocation(pPt, 'uOffsetY'), offY);
      gl.uniform1f(gl.getUniformLocation(pPt, 'uScale'), scale);
      gl.drawArrays(gl.POINTS, 0, ptCount);
      gl.depthMask(true);
    }

    function loop(now) {
      if (disposed || !visible || !inView || reduceMotion()) { rafId = null; return; }
      renderFrame(now);
      rafId = requestAnimationFrame(loop);
    }
    function start() {
      if (!rafId && !disposed && visible && inView && !reduceMotion()) rafId = requestAnimationFrame(loop);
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
        targetRotX = rotX;
        velY = dx * 0.0018;
        lastPX = e.clientX; lastPY = e.clientY;
        renderFrame(performance.now());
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
    var onResize = function () { resize(); renderFrame(performance.now()); };
    window.addEventListener('resize', onResize, { passive: true });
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
      dispose: function () {
        disposed = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (io) io.disconnect();
        host.removeEventListener('pointermove', onPointerMove);
        host.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVis);
        [quadBuf, uvBuf, idxBuf, bPosA, bPosB, bNrmA, bNrmB, ring1Buf, ring2Buf, bPtA, bPtB, bPtR].forEach(function (b) { gl.deleteBuffer(b); });
        [pBg, pMesh, pRing, pPt].forEach(function (p) { gl.deleteProgram(p); });
      }
    };
  }

  /* -------------------------------------------------------------------
     2. DOMAIN-SPECIFIC PROCEDURAL WEBGL 2 TOOL HERO STAGES (All 21 Tools)
     ------------------------------------------------------------------- */
  var HUE_MAP = {
    mathematics: [0.24, 0.22, 0.88,  0.04, 0.68, 0.90],
    calculators: [0.04, 0.56, 0.76,  0.34, 0.36, 0.90],
    science:     [0.02, 0.62, 0.44,  0.05, 0.66, 0.82],
    finance:     [0.78, 0.46, 0.06,  0.04, 0.62, 0.42],
    study:       [0.76, 0.14, 0.36,  0.38, 0.30, 0.88]
  };

  var MODE_MAP = {
    trig: 1, graphs: 1, calculus: 1,         // Fourier harmonic wave ribbons
    quadratic: 2, matrix: 2, solver: 2,      // Perspective geometric lattice
    physics: 3, speed: 3,                    // Energy flow streamlines
    binary: 4, base: 4,                      // Digital isometric bit grid
    gst: 5, compound: 5, percentage: 5,      // Rising harmonic growth bars
    probability: 6,                          // Gaussian bell curve waves
    age: 7, bmi: 7, unit: 7                  // Concentric harmonic radial rings
    // ncert, pyq, cheat, timetable -> mode 0 (serene aurora caustics)
  };

  function createToolStageCanvas(canvas, toolId, category) {
    if (!canvas || reduceMotion()) return null;
    var gl = getGL(canvas);
    if (!gl) { canvas.style.display = 'none'; return null; }

    var pal = HUE_MAP[category] || HUE_MAP.mathematics;
    var mode = MODE_MAP[toolId] || 0;

    var vs = 'attribute vec2 a; varying vec2 v; void main(){ v=a*0.5+0.5; gl_Position=vec4(a,0.,1.); }';
    var fs = [
      'precision mediump float;',
      'varying vec2 v;',
      'uniform float uT;',
      'uniform vec3 uC1; uniform vec3 uC2;',
      'uniform float uMode;',
      'void main(){',
      '  vec2 uv = v;',
      '  float t = uT * 0.45;',
      '  // Rich dark atmospheric base with aurora drift',
      '  float n = sin(uv.x*3.4 + t*0.55) * cos(uv.y*2.6 - t*0.4) * 0.5 + 0.5;',
      '  vec3 col = vec3(0.032, 0.044, 0.115) + uC1*smoothstep(0.1,0.95,n)*0.55 + uC2*smoothstep(0.25,1.0,uv.x*(1.0-uv.y*0.35))*0.42;',
      '  if(uMode < 0.5){',
      '    // Mode 0: Serene Caustic Aurora (study resources)',
      '    float c = sin(uv.x*6.0 + uv.y*3.0 + t)*cos(uv.y*5.0 - t*0.7);',
      '    col += mix(uC1, uC2, uv.x) * smoothstep(0.55, 1.0, c) * 0.34;',
      '  } else if(uMode < 1.5){',
      '    // Mode 1: Flowing Fourier Wave Ribbons (trig, graphs, calculus)',
      '    for(float i=1.0; i<=3.0; i+=1.0){',
      '      float wy = 0.5 + sin(uv.x*(4.0+i*1.8) + t*(0.8+i*0.35) + i)*0.18;',
      '      float line = smoothstep(0.022, 0.002, abs(uv.y - wy));',
      '      col += mix(vec3(0.45,0.96,1.0), vec3(0.75,0.62,1.0), i/3.0) * line * 0.62;',
      '    }',
      '  } else if(uMode < 2.5){',
      '    // Mode 2: Perspective Geometric Grid (quadratic, matrix, solver)',
      '    vec2 p = vec2((uv.x-0.5)/(uv.y*0.65+0.35), uv.y*2.4 - t*0.35);',
      '    float gx = smoothstep(0.06, 0.0, abs(fract(p.x*3.0)-0.5));',
      '    float gy = smoothstep(0.06, 0.0, abs(fract(p.y*2.5)-0.5));',
      '    float fade = smoothstep(0.0, 0.65, 1.0-uv.y);',
      '    col += vec3(0.55, 0.85, 1.0) * max(gx, gy) * fade * 0.36;',
      '  } else if(uMode < 3.5){',
      '    // Mode 3: Electric / Velocity Streamlines (physics, speed)',
      '    float sy = floor(uv.y * 10.0) / 10.0;',
      '    float sp = 0.8 + fract(sin(sy*123.4)*456.7)*1.4;',
      '    float streak = smoothstep(0.0, 0.14, fract(uv.x*1.6 - t*sp + sy)) * smoothstep(0.32, 0.14, fract(uv.x*1.6 - t*sp + sy));',
      '    float band = smoothstep(0.18, 0.0, abs(fract(uv.y*10.0)-0.5));',
      '    col += vec3(0.35, 1.0, 0.82) * streak * band * 0.65;',
      '  } else if(uMode < 4.5){',
      '    // Mode 4: Digital Isometric Bit Grid (binary, base)',
      '    vec2 cell = floor(uv * vec2(26.0, 9.0));',
      '    vec2 f = fract(uv * vec2(26.0, 9.0)) - 0.5;',
      '    float on = step(0.58, sin(cell.x*2.1 + cell.y*3.7 + floor(t*2.4)*1.3)*0.5 + 0.5);',
      '    float dot = smoothstep(0.32, 0.12, max(abs(f.x), abs(f.y)));',
      '    col += vec3(0.28, 0.96, 0.78) * on * dot * 0.42;',
      '  } else if(uMode < 5.5){',
      '    // Mode 5: Rising Harmonic Growth Bars (gst, compound, percentage)',
      '    float bx = floor(uv.x * 18.0);',
      '    float h = 0.25 + 0.45 * (sin(bx*0.55 + t*0.8)*0.5+0.5) * (0.4 + 0.6*(bx/18.0));',
      '    float inside = step(uv.y, h) * smoothstep(0.42, 0.28, abs(fract(uv.x*18.0)-0.5));',
      '    col += mix(uC1, vec3(1.0,0.82,0.34), uv.y) * inside * 0.34;',
      '  } else if(uMode < 6.5){',
      '    // Mode 6: Gaussian Distribution Curve (probability)',
      '    float x = (uv.x - 0.5) * 4.2;',
      '    float sig = 0.65 + 0.22 * sin(t*0.7);',
      '    float bell = exp(-(x*x)/(2.0*sig*sig)) * 0.68 + 0.12;',
      '    float line = smoothstep(0.03, 0.004, abs(uv.y - bell));',
      '    float fill = smoothstep(bell+0.01, bell-0.01, uv.y) * 0.22;',
      '    col += vec3(0.52, 0.88, 1.0) * (line * 0.75 + fill);',
      '  } else {',
      '    // Mode 7: Concentric Harmonic Radial Ripples (age, bmi, unit)',
      '    vec2 p = (uv - 0.5) * vec2(2.2, 1.0);',
      '    float d = length(p);',
      '    float ring = smoothstep(0.14, 0.0, abs(fract(d*4.5 - t*0.55)-0.5));',
      '    col += vec3(0.45, 0.92, 1.0) * ring * smoothstep(1.3, 0.1, d) * 0.40;',
      '  }',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n');

    var prog = createProgram(gl, vs, fs);
    if (!prog) return null;
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    var aLoc = gl.getAttribLocation(prog, 'a');
    var inView = true, disposed = false, raf = null, t0 = performance.now(), lastDraw = 0;

    function resize() {
      var r = canvas.parentElement.getBoundingClientRect();
      var w = Math.max(180, Math.round(r.width * 0.8));
      var h = Math.max(90, Math.round(r.height * 0.8));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
    }
    function loop(now) {
      if (disposed || !inView || document.hidden) { raf = null; return; }
      if (now - lastDraw > 32) {
        lastDraw = now;
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(aLoc);
        gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
        gl.uniform1f(gl.getUniformLocation(prog, 'uT'), (now - t0) * 0.001);
        gl.uniform3f(gl.getUniformLocation(prog, 'uC1'), pal[0], pal[1], pal[2]);
        gl.uniform3f(gl.getUniformLocation(prog, 'uC2'), pal[3], pal[4], pal[5]);
        gl.uniform1f(gl.getUniformLocation(prog, 'uMode'), mode);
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

  function createAuroraBanner(canvas, category) {
    return createToolStageCanvas(canvas, '', category);
  }

  /* -------------------------------------------------------------------
     3. UPGRADED LIT 3D MATHEMATICAL SURFACE LAB (Solid + Contour Wire)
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
    var N = tier === 'high' ? 40 : (tier === 'mid' ? 28 : 22);
    var state = {
      preset: options.preset || 'ripple',
      amp: options.amp !== undefined ? options.amp : 1.0,
      freq: options.freq !== undefined ? options.freq : 1.8,
      a: options.a !== undefined ? options.a : 1.0,
      b: options.b !== undefined ? options.b : 0.0,
      c: options.c !== undefined ? options.c : 1.0,
      rotY: 0.65,
      rotX: 0.50,
      autoSpin: options.autoSpin !== false
    };

    var vs = [
      'precision mediump float;',
      'attribute vec3 aPos;',
      'attribute vec3 aNrm;',
      'uniform mat3 uRot;',
      'uniform float uAspect;',
      'varying float vH;',
      'varying vec3 vN;',
      'varying vec2 vXZ;',
      'void main(){',
      '  vec3 r = uRot * aPos;',
      '  float z = r.z + 4.35;',
      '  float fov = 1.72;',
      '  gl_Position = vec4((r.x*fov/z)/max(0.82, uAspect*0.74), (r.y*fov/z)*0.96, clamp(-r.z*0.18, -0.95, 0.95), 1.0);',
      '  vH = clamp((aPos.y + 1.15) / 2.3, 0.0, 1.0);',
      '  vN = normalize(uRot * aNrm);',
      '  vXZ = aPos.xz;',
      '}'
    ].join('\n');

    var fs = [
      'precision mediump float;',
      'varying float vH; varying vec3 vN; varying vec2 vXZ;',
      'void main(){',
      '  vec3 N = normalize(gl_FrontFacing ? vN : -vN);',
      '  vec3 L = normalize(vec3(0.6, 0.9, 0.7));',
      '  vec3 V = vec3(0.0, 0.0, 1.0);',
      '  float diff = 0.45 + 0.55 * max(dot(N, L), 0.0);',
      '  float spec = pow(max(dot(reflect(-L, N), V), 0.0), 24.0);',
      '  vec3 c0 = vec3(0.28, 0.20, 0.85);',
      '  vec3 c1 = vec3(0.04, 0.74, 0.90);',
      '  vec3 c2 = vec3(0.10, 0.86, 0.58);',
      '  vec3 c3 = vec3(0.99, 0.72, 0.20);',
      '  vec3 base = vH < 0.35 ? mix(c0,c1,vH/0.35) : (vH < 0.72 ? mix(c1,c2,(vH-0.35)/0.37) : mix(c2,c3,(vH-0.72)/0.28));',
      '  // crisp contour grid directly in shader',
      '  float gx = abs(fract(vXZ.x * 3.0) - 0.5);',
      '  float gz = abs(fract(vXZ.y * 3.0) - 0.5);',
      '  float grid = 1.0 - smoothstep(0.03, 0.09, min(gx, gz));',
      '  vec3 col = base * diff + vec3(1.0) * spec * 0.45 + vec3(0.9, 0.97, 1.0) * grid * 0.26;',
      '  gl_FragColor = vec4(col, 0.94);',
      '}'
    ].join('\n');

    var prog = createProgram(gl, vs, fs);
    if (!prog) return { supported: false, update: function () {}, dispose: function () {} };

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
    var aPos = gl.getAttribLocation(prog, 'aPos');
    var aNrm = gl.getAttribLocation(prog, 'aNrm');

    function evalY(x, z) {
      var rr = Math.sqrt(x * x + z * z);
      var y = 0;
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
          var y = evalY(x, z);
          verts[k] = x; verts[k + 1] = y; verts[k + 2] = z;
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
      var dpr = Math.min(2, window.devicePixelRatio || 1);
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
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, vBuf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, nBuf);
      gl.enableVertexAttribArray(aNrm);
      gl.vertexAttribPointer(aNrm, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.uniformMatrix3fv(gl.getUniformLocation(prog, 'uRot'), false, rotMat3(state.rotY, state.rotX));
      gl.uniform1f(gl.getUniformLocation(prog, 'uAspect'), aspect);
      gl.drawElements(gl.TRIANGLES, triIdx.length, gl.UNSIGNED_SHORT, 0);
    }

    function loop() {
      if (disposed || !inView || document.hidden) { raf = null; return; }
      if (state.autoSpin && !dragging && !reduceMotion()) state.rotY += 0.0055;
      draw();
      raf = requestAnimationFrame(loop);
    }
    function start() { if (!raf && !disposed && inView && !document.hidden) raf = requestAnimationFrame(loop); }

    canvas.addEventListener('pointerdown', function (e) { dragging = true; lx = e.clientX; ly = e.clientY; try { canvas.setPointerCapture(e.pointerId); } catch (_e) {} });
    window.addEventListener('pointerup', function () { dragging = false; });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      state.rotY += (e.clientX - lx) * 0.011;
      state.rotX = Math.max(-1.2, Math.min(1.2, state.rotX + (e.clientY - ly) * 0.009));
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
        gl.deleteBuffer(vBuf); gl.deleteBuffer(nBuf); gl.deleteBuffer(idxBuf); gl.deleteProgram(prog);
      }
    };
  }

  /* -------------------------------------------------------------------
     4. INTERACTIVE 3D GEOMETRY HELPERS (for Trig, Matrix & Physics tools)
     ------------------------------------------------------------------- */
  function createLine3DScene(canvas, drawCallback) {
    if (!canvas) return null;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    var rotY = 0.55, rotX = 0.42, dragging = false, lx = 0, ly = 0, raf = null, disposed = false, inView = true;

    function resize() {
      var r = canvas.parentElement.getBoundingClientRect();
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var w = Math.max(220, Math.round(r.width * dpr));
      var h = Math.max(180, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }
    function project(x, y, z, w, h) {
      var cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
      var x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      var y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
      var fov = Math.min(w, h) * 0.44;
      var s = 3.2 / (3.8 + z2);
      return [w * 0.5 + x1 * fov * s, h * 0.5 - y2 * fov * s, z2, s];
    }
    function loop(now) {
      if (disposed || !inView || document.hidden) { raf = null; return; }
      resize();
      if (!dragging && !reduceMotion()) rotY += 0.003;
      drawCallback(ctx, canvas.width, canvas.height, project, now * 0.001, rotY, rotX);
      raf = requestAnimationFrame(loop);
    }
    function start() { if (!raf && !disposed && inView && !document.hidden) raf = requestAnimationFrame(loop); }
    canvas.addEventListener('pointerdown', function (e) { dragging = true; lx = e.clientX; ly = e.clientY; try { canvas.setPointerCapture(e.pointerId); } catch (_e) {} });
    window.addEventListener('pointerup', function () { dragging = false; });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      rotY += (e.clientX - lx) * 0.011;
      rotX = Math.max(-1.1, Math.min(1.1, rotX + (e.clientY - ly) * 0.009));
      lx = e.clientX; ly = e.clientY;
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView) start(); }).observe(canvas);
    }
    start();
    return {
      redraw: function () { resize(); drawCallback(ctx, canvas.width, canvas.height, project, performance.now() * 0.001, rotY, rotX); },
      dispose: function () { disposed = true; if (raf) cancelAnimationFrame(raf); }
    };
  }

  window.MHWebGL = {
    SHAPE_NAMES: SHAPE_NAMES,
    getPerfTier: getPerfTier,
    createMorphHero: createMorphHero,
    createToolStageCanvas: createToolStageCanvas,
    createAuroraBanner: createAuroraBanner,
    createSurfaceLab: createSurfaceLab,
    createLine3DScene: createLine3DScene
  };
})();
