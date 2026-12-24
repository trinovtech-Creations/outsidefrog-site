/* of-models.js 1.4 – shared 3D model kit for the SoCo and fufu labs.
   Plain script, global OFM. Needs three.js r128 (global THREE). No external assets, no fetch.
   Colours follow the labs' current linear workflow, so canvas textures look the same as before.
   How to use it: README.md in this folder. */
(function () {
  'use strict';
  const OFM = (window.OFM = { version: '1.4' });
  const PI = Math.PI, TAU = PI * 2;
  const V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0);
  const PAL = (OFM.palette = { coral: '#ff6f59', sky: '#3f8cff', sun: '#ffc531', mint: '#21c79a', grape: '#9b7bff', cream: '#f7f0df', ink: '#1d2433' });
  const TONES = [PAL.coral, PAL.sky, PAL.sun, PAL.mint, PAL.grape];

  /* =====================================================================
     GEOMETRY – rounded shapes with exact smooth normals
     ===================================================================== */
  const cache = new Map();
  const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };

  // Joins rings of N points into a shell. put(i, ring) -> [x, y, z, nx, ny, nz]
  function shell(rings, N, put, capB, capT, W, D) {
    const pos = [], nor = [], uv = [], idx = [];
    const add = (a) => { pos.push(a[0], a[1], a[2]); nor.push(a[3], a[4], a[5]); uv.push(a[0] / W + 0.5, 0.5 - a[2] / D); };
    for (const R of rings) for (let i = 0; i < N; i++) add(put(i, R));
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) { const k = (i + 1) % N, A = j * N + i, B = j * N + k; idx.push(A, A + N, B, B, A + N, B + N); }
    const cap = (j, up) => { const R = rings[j], o = pos.length / 3; add([R.x || 0, R.y, R.z || 0, 0, up ? 1 : -1, 0]); for (let i = 0; i < N; i++) { const k = (i + 1) % N; if (up) idx.push(o, j * N + k, j * N + i); else idx.push(o, j * N + i, j * N + k); } };
    if (capB) cap(0, false); if (capT) cap(rings.length - 1, true);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }
  // rounded-rectangle rings: { w, d, r, y, o (outward normal), u (upward normal), x, z (centre offset) }
  function loft(rings, cs, capB, capT, W, D) {
    return shell(rings, 4 * (cs + 1), (n, R) => {
      const q = Math.floor(n / (cs + 1)), a = (q + (n % (cs + 1)) / cs) * PI / 2, c = Math.cos(a), s = Math.sin(a), sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1;
      return [(R.x || 0) + sx * (R.w / 2 - R.r) + c * R.r, R.y, (R.z || 0) + sz * (R.d / 2 - R.r) + s * R.r, c * R.o, R.u, s * R.o];
    }, capB, capT, W, D);
  }
  // slab: rounded corners seen from above (radius r) and a soft edge (bevel b), centred on the origin
  function slab(w, h, d, r, b, cs, bs) {
    cs = cs || 6; bs = bs || 3; r = Math.min(r, w / 2, d / 2); b = Math.min(b == null ? h * 0.2 : b, h / 2, r * 0.98);
    return memo(['s', w, h, d, r, b, cs, bs].join(), () => {
      const rs = [];
      for (const e of [-1, 1]) for (let i = 0; i <= bs; i++) { const f = (e < 0 ? -1 + i / bs : i / bs) * PI / 2, t = b - b * Math.cos(f); rs.push({ w: w - 2 * t, d: d - 2 * t, r: r - t, y: e * (h / 2 - b) + b * Math.sin(f), o: Math.cos(f), u: Math.sin(f) }); }
      return loft(rs, cs, true, true, w, d);
    });
  }
  // frame: a slab with a rounded window cut through it; the window centre is offset by (ix, iz)
  function frame(w, h, d, r, iw, id, ir, ix, iz, b, cs) {
    cs = cs || 7; const bs = 3, rs = [{ w, d, r, y: -h / 2, o: 1, u: 0 }];
    for (let i = 0; i <= bs; i++) { const f = (i / bs) * PI / 2, t = b - b * Math.cos(f); rs.push({ w: w - 2 * t, d: d - 2 * t, r: r - t, y: h / 2 - b + b * Math.sin(f), o: Math.cos(f), u: Math.sin(f) }); }
    for (let i = 0; i <= bs; i++) { const f = (1 - i / bs) * PI / 2, t = b - b * Math.cos(f); rs.push({ w: iw + 2 * t, d: id + 2 * t, r: ir + t, y: h / 2 - b + b * Math.sin(f), o: -Math.cos(f), u: Math.sin(f), x: ix, z: iz }); }
    rs.push({ w: iw, d: id, r: ir, y: -h / 2, o: -1, u: 0, x: ix, z: iz });
    return loft(rs, cs, false, false, w, d);
  }
  // barrel: a cylinder or cone (top radius r1, bottom r2) with softened rims
  function barrel(r1, r2, h, b, seg, bs) {
    seg = seg || 24; bs = bs || 2; b = Math.min(b, h / 2, r1, r2);
    return memo(['p', r1, r2, h, b, seg, bs].join(), () => {
      const sl = Math.atan2(r2 - r1, h), rs = [];
      for (let i = 0; i <= bs; i++) { const f = -PI / 2 + (i / bs) * (PI / 2 + sl); rs.push({ r: r2 - b + b * Math.cos(f), y: -h / 2 + b + b * Math.sin(f), o: Math.cos(f), u: Math.sin(f) }); }
      for (let i = 0; i <= bs; i++) { const f = sl + (i / bs) * (PI / 2 - sl); rs.push({ r: r1 - b + b * Math.cos(f), y: h / 2 - b + b * Math.sin(f), o: Math.cos(f), u: Math.sin(f) }); }
      const R = Math.max(r1, r2) * 2; return shell(rs, seg, (i, q) => { const a = (i / seg) * TAU, c = Math.cos(a), s = Math.sin(a); return [c * q.r, q.y, s * q.r, c * q.o, q.u, s * q.o]; }, true, true, R, R);
    });
  }
  const puck = (r, h, b, seg) => barrel(r, r, h, b, seg || 24, 2);
  // rbox: every edge rounded by r, faces stay truly flat, texture mapping like BoxGeometry
  function rbox(w, h, d, r, s) {
    s = s || 2; r = Math.min(r, w / 2, h / 2, d / 2);
    return memo(['r', w, h, d, r, s].join(), () => {
      const n = 2 * s + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv, H = [w / 2 - r, h / 2 - r, d / 2 - r], t = V(), per = (n + 1) * (n + 1);
      const f = (c) => { const i = Math.round((c + 0.5) * n); return i <= s ? [-1, Math.tan(-(1 - i / s) * PI / 4)] : [1, Math.tan(((i - s - 1) / s) * PI / 4)]; };
      for (let i = 0; i < p.count; i++) {
        const a = [f(p.getX(i)), f(p.getY(i)), f(p.getZ(i))]; t.set(a[0][1], a[1][1], a[2][1]).normalize(); q.setXYZ(i, t.x, t.y, t.z);
        const x = a[0][0] * H[0] + t.x * r, y = a[1][0] * H[1] + t.y * r, z = a[2][0] * H[2] + t.z * r; p.setXYZ(i, x, y, z);
        const X = x / w, Y = y / h, Z = z / d, F = Math.floor(i / per); // faces: +x -x +y -y +z -z
        u.setXY(i, 0.5 + [-Z, Z, X, X, X, -X][F], 0.5 + [Y, Y, -Z, Z, Y, Y][F]);
      }
      return g;
    });
  }
  const ball = (r, a, b) => memo(['b', r, a, b].join(), () => new THREE.SphereGeometry(r, a || 12, b || 8));
  const rod = (r1, r2, h, s) => memo(['c', r1, r2, h, s].join(), () => new THREE.CylinderGeometry(r1, r2, h, s || 12));
  const lathe = (pts, s) => memo('l' + s + JSON.stringify(pts), () => new THREE.LatheGeometry(pts.map((a) => new THREE.Vector2(a[0], a[1])), s || 18));
  const capsule = (r, len, a, b) => memo(['k', r, len, a, b].join(), () => { const g = new THREE.SphereGeometry(r, a || 10, b || 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (p.getY(i) >= -1e-6 ? len / 2 : -len / 2)); return g; });
  const donut = (R, r, a, b, arc) => memo(['t', R, r, a, b, arc].join(), () => new THREE.TorusGeometry(R, r, a || 8, b || 24, arc || TAU));
  const cut = (key, draw, depth, bevel) => memo('x' + key, () => { const s = new THREE.Shape(); draw(s); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 8 }); g.translate(0, 0, -depth / 2); return g; });

  // softBox / softCyl: drop-in for BoxGeometry / CylinderGeometry. Always a fresh copy, so callers may edit it.
  OFM.softBox = function (w, h, d) { const m = Math.min(w, h, d), M = Math.max(w, h, d); if (!(m > 0.012) || M < 0.05) return new THREE.BoxGeometry(w, h, d); return rbox(w, h, d, Math.min(m * 0.26, 0.045), m > 0.25 ? 2 : 1).clone(); };
  OFM.softCyl = function (r1, r2, h, s) { s = s || 24; const lo = Math.min(r1, r2); if (lo < 0.03 || h < 0.012 || s < 10) return new THREE.CylinderGeometry(r1, r2, h, s); return barrel(r1, r2, h, Math.min(h * 0.26, lo * 0.26, 0.03), Math.max(s, 24), 2).clone(); };

  // part + merge: many coloured shapes become ONE mesh (one draw call) through vertex colours
  function part(geo, color, x, y, z, rot, scale) {
    const q = new THREE.Quaternion(); if (rot) q.setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]));
    return { geo, color, m: new THREE.Matrix4().compose(V(x, y, z), q, scale ? (Array.isArray(scale) ? V(...scale) : V(scale, scale, scale)) : V(1, 1, 1)) };
  }
  function merge(parts) {
    let nv = 0, ni = 0; for (const p of parts) { nv += p.geo.attributes.position.count; ni += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count; }
    const P = new Float32Array(nv * 3), Q = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const v = V(), nm = new THREE.Matrix3(), c = new THREE.Color(); let o = 0, k = 0;
    for (const p of parts) {
      const a = p.geo.attributes.position, b = p.geo.attributes.normal; nm.getNormalMatrix(p.m); c.set(p.color);
      for (let i = 0; i < a.count; i++) { const j = (o + i) * 3; v.fromBufferAttribute(a, i).applyMatrix4(p.m); P[j] = v.x; P[j + 1] = v.y; P[j + 2] = v.z; v.fromBufferAttribute(b, i).applyMatrix3(nm).normalize(); Q[j] = v.x; Q[j + 1] = v.y; Q[j + 2] = v.z; C[j] = c.r; C[j + 1] = c.g; C[j + 2] = c.b; }
      if (p.geo.index) for (let i = 0; i < p.geo.index.count; i++) I[k++] = p.geo.index.getX(i) + o; else for (let i = 0; i < a.count; i++) I[k++] = o + i;
      o += a.count;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
  }
  Object.assign(OFM, { slab, frame, barrel, puck, rbox, capsule, part, merge });

  /* =====================================================================
     MATERIALS AND SMALL HELPERS
     ===================================================================== */
  const std = (c, r, m, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, o || {}));
  const MAT = (OFM.mat = {
    plastic: (c, o) => std(c, 0.4, 0, o),
    soft: (c, o) => std(c, 0.72, 0, o),
    metal: (c, o) => std(c || '#c9ced6', 0.3, 0.55, o),
    gloss: (c, o) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.45, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.2 }, o || {})),
  });
  const VC = { soft: std('#fff', 0.7, 0, { vertexColors: true }), plastic: std('#fff', 0.42, 0, { vertexColors: true }), metal: std('#fff', 0.3, 0.55, { vertexColors: true }) };
  function mesh(geo, mat, x, y, z, parent, shadow) { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = shadow !== false; m.receiveShadow = true; if (parent) parent.add(m); return m; }
  const group = (x, y, z, p) => { const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); if (p) p.add(g); return g; };
  const ghost = (m) => { m.raycast = () => {}; return m; }; // visible, but never catches a click
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }
  function shade(c, k) { const a = new THREE.Color(c); if (k < 0) a.multiplyScalar(1 + k); else a.lerp(new THREE.Color('#fff'), k); return '#' + a.getHexString(); }
  const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
  const PRINT = (w, s) => `${w} ${s}px Verdana, "DejaVu Sans", Geneva, Arial, sans-serif`; // the typeface on the real SoCo blocks
  const FONT = (w, s) => `${w} ${s}px Fredoka, Nunito, Arial, sans-serif`;
  function flat(draw, w, d, px, lit) { // picture lying on a top face
    const pw = px || 128, t = canvasTex(pw, Math.round((pw * d) / w), draw), o = { map: t, transparent: true, depthWrite: false };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lit ? std('#fff', 0.7, 0, o) : new THREE.MeshBasicMaterial(o)); m.rotation.x = -PI / 2; m.receiveShadow = !!lit; return m;
  }
  const rr = (x, X, Y, W, H, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); };

  /* =====================================================================
     STUDIO LIGHT (opt-in) – soft reflections, balanced so whites are not washed out
     OFM.studio(renderer | null, scene, { hemi, sun, level, front, mood: 'bright' | 'bench' | 'soft', lite })   later: OFM.light.mood('bench')
     front: 0..1.5 adds a large soft panel behind the viewer, so upright faces are not grey (fufu uses 1)
     renderer may be null: it is picked up right before the first picture is drawn. hemi / sun are dimmed by COLOUR,
     so code that animates their intensity (K.lightLevel) keeps working.
     Computers without a usable graphics chip: there the processor paints every point itself, and the full look needs 12 seconds and more
     for the first picture. The kit notices this and switches to the light look: simple matt surfaces, plain shadows, no reflections.
     It counts for every standard material of the page, also the lab's own. OFM.light.lite tells which look is on.
     To see it on any computer: window.OFM_LITE = true before this script (false forces the full look).
     ===================================================================== */
  /* The studio that surfaces reflect: a softbox above, two strip lights, the warm desk below and a white panel behind the viewer.
     three.js can draw such a map (PMREMGenerator), but that takes up to a second, and five without a graphics chip. This calculates
     the same map directly, in the layout three.js expects: 768 x 768, eleven stages from sharp to very soft, six cube faces each. */
  function studioMap(level, front) {
    const N = 768, px = new Uint8Array(N * N * 4), bg = [0.17, 0.18, 0.205], O = V(), up = V(0, 1, 0), Q = [];
    const panel = (w, h, k, x, y, z) => { // a flat light, facing the middle: its axes, half sizes and distance, and points spread over it, each with its share of the view
      const X = V(), Y = V(), Z = V(), p = V(x, y, z), D = p.length(), s = []; new THREE.Matrix4().lookAt(O, p, up).extractBasis(X, Y, Z); w /= 2; h /= 2;
      const n = Math.min(12, Math.ceil(Math.atan(w / D) * 24)), m = Math.min(12, Math.ceil(Math.atan(h / D) * 24)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = p.clone().addScaledVector(X, w * ((2 * i + 1) / n - 1)).addScaledVector(Y, h * ((2 * j + 1) / m - 1)), r = q.length(); s.push(q.x / r, q.y / r, q.z / r, ((4 * w * h) / (n * m)) * D / (r * r * r)); }
      Q.push({ X, Y, Z: Z.negate(), w, h, D, nw: Math.hypot(w, D), nh: Math.hypot(h, D), s, k: k.map((c, i) => c - bg[i]) });
    };
    panel(6, 3.2, [3.3, 3.22, 3.08], -2.5, 11, 3.5); panel(1.6, 8, [3.4, 3.4, 3.6], 11, 4.5, 5); panel(1.2, 7, [2.6, 2.4, 2.2], -11, 3.5, 4); panel(26, 26, [0.26, 0.21, 0.15], 0, -9, 0);
    if (front) panel(17, 8, [1.12 * front, 1.09 * front, 1.04 * front], 1, 4.5, 12);
    const side = (d, s) => (d > 3 * s ? 1 : d < -3 * s ? 0 : 1 / (1 + Math.exp((-1.7 * d) / s))); // how much of a soft spot lies on this side of an edge
    [0, 128, 64, 32, 16, 16, 16, 16, 16, 16, 16].forEach((n, stage) => { // stage 0 (256 per face) is stage 1 again, every value filling 2 x 2
      const S = Math.hypot(0.03, stage > 4 ? [0.125, 0.215, 0.35, 0.446, 0.526, 0.582][stage - 5] : 1 / n) * (stage > 6 ? 0.9 : 1), soft = stage > 4, K = 1 / (S * S), all = (K / (TAU * (1 - Math.exp(-2 * K))));
      const x0 = 3 * (256 - 2 * n), y0 = 512 + (stage > 4 ? 32 * (stage - 4) : 0);
      for (let f = 0; f < 6; f++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const u = (2 * i) / (n - 1) - 1, v = (2 * j) / (n - 1) - 1, l = 1 / Math.sqrt(1 + u * u + v * v), x = l * [1, -u, -u, -1, -u, u][f], y = l * [v, 1, v, v, -1, v][f], z = l * [u, -v, 1, -u, v, -1][f]; let r = bg[0], g = bg[1], b = bg[2];
        for (const q of Q) {
          let c = 0;
          if (soft) { for (let e = 0; e < q.s.length; e += 4) c += q.s[e + 3] * Math.exp(K * (x * q.s[e] + y * q.s[e + 1] + z * q.s[e + 2] - 1)); c *= all; }
          else { const Z = (x * q.Z.x + y * q.Z.y + z * q.Z.z), X = (x * q.X.x + y * q.X.y + z * q.X.z) * q.D, Y = (x * q.Y.x + y * q.Y.y + z * q.Y.z) * q.D; c = Math.max(0, side((Z * q.w - X) / q.nw, S) + side((Z * q.w + X) / q.nw, S) - 1) * Math.max(0, side((Z * q.h - Y) / q.nh, S) + side((Z * q.h + Y) / q.nh, S) - 1); }
          if (c > 0) { r += c * q.k[0]; g += c * q.k[1]; b += c * q.k[2]; }
        }
        r *= level; g *= level; b *= level; const e = Math.ceil(Math.log2(Math.max(r, g, b, 1e-6))), m = 255 / Math.pow(2, e);
        const col = (f % 3) * n + i, row = (f > 2 ? n : 0) + j, put = (X, Y) => { const o = (Y * N + X) * 4; px[o] = r * m + 0.5; px[o + 1] = g * m + 0.5; px[o + 2] = b * m + 0.5; px[o + 3] = e + 128; };
        put(x0 + col, y0 + row); if (stage === 1) for (let t = 0; t < 4; t++) put(2 * col + (t & 1), 2 * row + (t >> 1));
      }
    });
    const t = new THREE.DataTexture(px, N, N, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.CubeUVReflectionMapping); t.encoding = THREE.RGBEEncoding; t.name = 'OFM studio'; t.needsUpdate = true; return t;
  }
  const FULL = { vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader };
  const noChip = (R) => { const g = R.getContext(); let n = String(g.getParameter(g.RENDERER)); const x = /webkit/i.test(n) && g.getExtension('WEBGL_debug_renderer_info'); if (x) n = String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)); return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(n); };
  OFM.studio = function (renderer, scene, o) {
    o = o || {}; const out = { ready: false, lite: false, texture: null }, keep = [];
    let off = false, prev = null;
    // strength of the light from above, from below and of the sun; the light look has no reflections, there the first two do that work too
    const MOOD = { bright: [0.2, 0.2, 0.86], bench: [0.14, 0.14, 0.78], soft: [0.2, 0.2, 0.74] }, PLAIN = { bright: [0.68, 0.45, 0.86], bench: [0.62, 0.45, 0.78], soft: [0.7, 0.95, 0.76] }; let mood = o.mood;
    const paint = () => { const T = out.lite ? PLAIN : MOOD, k = T[mood] || T.bright; keep.forEach(([c, v, i]) => c.copy(v).multiplyScalar(k[i])); }, dim = (c, i) => keep.push([c, c.clone(), i]);
    function make(R) {
      if (off || out.ready) return; out.ready = true; out.lite = o.lite != null ? !!o.lite : window.OFM_LITE != null ? !!window.OFM_LITE : noChip(R);
      const simple = THREE.ShaderLib.lambert; Object.assign(THREE.ShaderLib.physical, out.lite ? { vertexShader: simple.vertexShader, fragmentShader: simple.fragmentShader } : FULL);
      if (out.lite) R.shadowMap.type = THREE.BasicShadowMap; else { prev = scene.environment; scene.environment = out.texture = studioMap(o.level == null ? 1 : o.level, o.front || 0); }
      if (o.hemi) { dim(o.hemi.color, 0); dim(o.hemi.groundColor, 1); } if (o.sun) dim(o.sun.color, 2); paint();
    }
    // contact shadows: three.js uses a 500 unit deep shadow range, there a bias of -0.0005 lifts every shadow a quarter unit off its object
    const sh = o.sun && o.sun.shadow, was = sh && { near: sh.camera.near, far: sh.camera.far, bias: sh.bias, nb: sh.normalBias };
    if (sh) { sh.camera.near = 1; sh.camera.far = 45; sh.bias = -0.0004; sh.normalBias = 0.012; sh.camera.updateProjectionMatrix(); }
    if (renderer) make(renderer);
    else { const old = scene.onBeforeRender; scene.onBeforeRender = function (R) { scene.onBeforeRender = old; make(R); return old.apply(this, arguments); }; }
    out.mood = (name) => { mood = name; paint(); }; OFM.light = out;
    out.dispose = () => { off = true; if (sh) { sh.camera.near = was.near; sh.camera.far = was.far; sh.bias = was.bias; sh.normalBias = was.nb; sh.camera.updateProjectionMatrix(); } if (!out.ready) return; if (out.texture) { scene.environment = prev; out.texture.dispose(); } keep.forEach(([c, v]) => c.copy(v)); };
    return out;
  };

  /* =====================================================================
     PEOPLE – height about 1.2, feet at y = 0, face to +z
     opts: skin, hair, shirt, pants, style ('short' default | 'plaits' | 'curly' | 'bob' | 'bun' | 'auto'), glasses, bag (colour)
     userData: { head: Group, body: Mesh, legs: [Mesh, Mesh], arms: [Mesh, Mesh], autoArms: true }
     ===================================================================== */
  const HAIR = (OFM.hairStyles = ['short', 'plaits', 'curly', 'bob', 'bun']);
  const hash = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  OFM.person = function (o) {
    o = o || {}; const skin = o.skin || '#c98d5f', hair = o.hair || '#1d1a17', shirt = o.shirt || '#1e5eff', pants = o.pants || '#34405a';
    const style = o.style === 'auto' ? HAIR[hash(skin + hair + shirt + pants) % HAIR.length] : HAIR.includes(o.style) ? o.style : 'short';
    const G = memo(['person', skin, hair, shirt, pants, style, !!o.glasses, o.bag || ''].join(), () => {
      const dark = shade(shirt, -0.2), lite = mix(shirt, '#ffffff', 0.8), blush = mix(skin, '#ff5f56', 0.3), lip = mix(skin, '#7a1f26', 0.7);
      const b = [
        part(lathe([[0.204, -0.252], [0.2, -0.1], [0.186, 0.06], [0.164, 0.155], [0.124, 0.216], [0.074, 0.244], [0, 0.246]], 16), shirt, 0, 0, 0, null, [1, 1, 0.86]),
        part(lathe([[0, -0.3], [0.178, -0.3], [0.206, -0.29], [0.211, -0.268], [0.204, -0.25]], 16), dark, 0, 0, 0, null, [1, 1, 0.86]),
        part(rod(0.06, 0.068, 0.09, 8), skin, 0, 0.265, 0), part(donut(0.076, 0.019, 5, 14), lite, 0, 0.24, 0, [PI / 2, 0, 0], [1, 0.95, 1]),
      ];
      for (let i = 0; i < 2; i++) b.push(part(ball(0.0115, 6, 4), lite, 0, 0.11 - i * 0.1, 0.1525 + i * 0.013));
      if (o.bag) b.push(part(rbox(0.27, 0.32, 0.13, 0.055, 2), o.bag, 0, 0.02, -0.215), part(rbox(0.19, 0.13, 0.05, 0.022, 1), shade(o.bag, -0.15), 0, -0.05, -0.285), part(donut(0.042, 0.011, 5, 10, PI), shade(o.bag, -0.3), 0, 0.17, -0.2));
      const arm = [part(capsule(0.056, 0.075, 8, 6), shirt, 0, -0.045, 0), part(rod(0.054, 0.052, 0.018, 10), dark, 0, -0.104, 0), part(capsule(0.038, 0.12, 8, 6), skin, 0, -0.16, 0), part(ball(0.046, 8, 6), skin, 0, -0.262, 0.004)];
      const leg = [part(capsule(0.066, 0.1, 9, 6), pants, 0, 0.035, 0), part(rod(0.047, 0.047, 0.07, 8), '#f4f4f0', 0, -0.062, 0), part(ball(0.07, 10, 7), '#fafaf6', 0, -0.082, 0.026, null, [0.88, 0.62, 1.36]), part(barrel(0.064, 0.064, 0.024, 0.008, 12, 1), '#3a4050', 0, -0.118, 0.026, null, [0.98, 1, 1.5])];
      const h = [part(ball(0.2, 20, 13), skin, 0, 0, 0, null, [1, 0.98, 0.97]), part(ball(0.021, 7, 5), mix(skin, '#ff5f56', 0.14), 0, -0.022, 0.196)];
      for (const e of [-1, 1]) h.push(
        part(ball(0.042, 7, 5), skin, e * 0.196, -0.012, 0, null, [0.55, 1, 0.8]), part(ball(0.03, 9, 7), '#17171c', e * 0.07, 0.03, 0.186, [0, e * 0.35, 0], [0.86, 1.15, 0.74]), part(ball(0.009, 5, 4), '#ffffff', e * 0.07 + 0.009, 0.043, 0.205),
        part(capsule(0.0075, 0.036, 5, 4), hair, e * 0.072, 0.088, 0.177, [-0.45, 0, PI / 2 - e * 0.14]), part(ball(0.032, 7, 5), blush, e * 0.12, -0.044, 0.152, [0, e * 0.68, 0], [1, 0.66, 0.3]));
      h.push(part(donut(0.045, 0.0075, 4, 9, PI * 0.72), lip, 0, -0.04, 0.186, [0.28, 0, PI + PI * 0.14]));
      if (o.glasses) { for (const e of [-1, 1]) h.push(part(donut(0.046, 0.006, 5, 16), '#22252b', e * 0.07, 0.03, 0.208)); h.push(part(rod(0.005, 0.005, 0.05, 5), '#22252b', 0, 0.035, 0.21, [0, 0, PI / 2])); }
      const cap = memo('cap', () => new THREE.SphereGeometry(0.215, 18, 7, 0, TAU, 0, PI * 0.52));
      if (style === 'curly') {
        h.push(part(cap, hair, 0, 0.008, -0.012, [-0.36, 0, 0]));
        for (const c of [[-0.13, 0.13, 0.1], [-0.045, 0.165, 0.125], [0.045, 0.165, 0.125], [0.13, 0.13, 0.1], [-0.19, 0.08, 0.02], [0.19, 0.08, 0.02], [-0.1, 0.2, 0.03], [0, 0.222, 0.04], [0.1, 0.2, 0.03], [-0.19, 0.03, -0.07], [0.19, 0.03, -0.07], [-0.08, 0.19, -0.09], [0.08, 0.19, -0.09], [-0.12, 0.05, -0.18], [0.12, 0.05, -0.18], [0, 0.11, -0.19]]) h.push(part(ball(0.066, 7, 5), hair, c[0], c[1], c[2]));
      } else if (style === 'short') {
        h.push(part(cap, hair, 0, 0.012, -0.012, [-0.42, 0, 0]));
        for (const f of [[-0.09, 0.158, 0.102, 0.5], [-0.02, 0.174, 0.112, 0.25], [0.058, 0.172, 0.1, -0.1]]) h.push(part(ball(0.066, 9, 6), hair, f[0], f[1], f[2], [0.5, 0, f[3]], [1.25, 0.62, 0.78]));
      } else {
        h.push(part(cap, hair, 0, 0.012, -0.012, [-0.36, 0, 0]));
        for (const e of [-1, 1]) h.push(part(ball(0.12, 10, 7), hair, e * 0.088, 0.112, 0.085, [0.62, e * 0.35, e * -0.5], [1.06, 0.6, 0.92])); // centre parting
        if (style === 'bob') for (const e of [-1, 0, 1]) h.push(part(ball(0.115, 9, 7), hair, e * 0.132, -0.066, e ? -0.05 : -0.12, null, [0.74, 1.14, 0.84]));
        if (style === 'bun') h.push(part(ball(0.088, 10, 7), hair, 0, 0.225, -0.075), part(donut(0.054, 0.018, 5, 12), PAL.sun, 0, 0.17, -0.055, [PI / 2 - 0.35, 0, 0]));
        if (style === 'plaits') for (const e of [-1, 1]) {
          for (let i = 0; i < 4; i++) h.push(part(ball(0.049 - i * 0.004, 7, 5), hair, e * (0.2 + i * 0.012), -0.05 - i * 0.055, -0.035, null, [1, 0.86, 1]));
          h.push(part(ball(0.024, 6, 4), PAL.coral, e * 0.24, -0.258, -0.034)); for (const s of [-1, 1]) h.push(part(ball(0.034, 6, 4), PAL.coral, e * 0.24 + s * 0.032, -0.254, -0.03, [0, 0, s * 0.35], [1, 0.72, 0.5]));
        }
      }
      return { body: merge(b), arm: merge(arm), leg: merge(leg), head: merge(h) };
    });
    // own material per person, so a recolour or fade never leaks to somebody else
    const m = VC.soft.clone(), g = new THREE.Group();
    const legs = [mesh(G.leg, m, -0.088, 0.13, 0, g), mesh(G.leg, m, 0.088, 0.13, 0, g)], body = mesh(G.body, m, 0, 0.55, 0, g), head = group(0, 0.98, 0, g); mesh(G.head, m, 0, 0, 0, head);
    const arms = [-1, 1].map((e) => { const a = mesh(G.arm, m, e * 0.172, 0.16, 0, body); a.rotation.z = e * 0.2; return a; });
    const u = (g.userData = { body, head, legs, arms, style, autoArms: true });
    // arms swing by themselves when somebody moves the legs (or their hip groups)
    const ang = (l) => l.rotation.x + (l.parent && l.parent !== g ? l.parent.rotation.x : 0);
    body.onBeforeRender = () => { if (!u.autoArms) return; const a = ang(legs[0]), b = ang(legs[1]), s = (a - b) / 2, q = (a + b) / 2; arms[0].rotation.x = -s * 0.9 + q * 0.4; arms[1].rotation.x = s * 0.9 + q * 0.4; };
    return g;
  };
  // OFM.pose(person, 'idle' | 'wave' | 'cheer' | 'think' | 'rest', seconds) – call every frame. 'rest' gives control back.
  OFM.pose = function (p, name, t) {
    const u = p.userData, [a, b] = u.arms, H = u.head; if (u.y0 == null) u.y0 = p.position.y; u.autoArms = name === 'rest'; t = t || 0;
    p.position.y = u.y0; a.rotation.set(0, 0, -0.2); b.rotation.set(0, 0, 0.2); H.rotation.set(0, 0, 0); if (name === 'rest') return;
    const s = Math.sin(t * 1.7) * 0.05;
    if (name === 'idle') { a.rotation.set(s, 0, -0.22 - s * 0.6); b.rotation.set(-s, 0, 0.22 + s * 0.6); H.rotation.set(s * 0.6, Math.sin(t * 0.8) * 0.22, 0); }
    if (name === 'wave') { a.rotation.z = -0.22; b.rotation.set(0, 0, 2.55 + Math.sin(t * 9) * 0.32); H.rotation.z = -0.1; }
    if (name === 'cheer') { p.position.y = u.y0 + Math.abs(Math.sin(t * 6)) * 0.13 * p.scale.y; a.rotation.z = -2.6 + Math.sin(t * 12) * 0.22; b.rotation.z = 2.6 - Math.sin(t * 12) * 0.22; H.rotation.set(-0.12, 0, Math.sin(t * 6) * 0.08); }
    if (name === 'think') { b.rotation.set(-2.25, 0, -0.42); H.rotation.set(0.06, 0.16, 0.12 + s); }
  };

  /* =====================================================================
     ROBOT CAR – forward is +x; g.children[0] is the painted body (recolour that)
     ===================================================================== */
  OFM.car = function (color) {
    const g = new THREE.Group(); mesh(slab(0.9, 0.16, 0.56, 0.15, 0.055), MAT.gloss(color || '#ffc928'), 0, 0.2, 0, g);
    const G = memo('car', () => {
      const p = [part(slab(0.94, 0.045, 0.59, 0.16, 0.02, 5, 2), '#2b3040', 0, 0.135, 0), part(slab(0.5, 0.03, 0.4, 0.04, 0.006, 3, 1), '#17885a', -0.06, 0.295, 0), part(rbox(0.15, 0.024, 0.15, 0.006, 1), '#1b1d23', -0.02, 0.321, -0.04), part(rbox(0.2, 0.026, 0.09, 0.012, 1), '#3f8cff', -0.17, 0.321, 0.12), part(rbox(0.1, 0.024, 0.05, 0.005, 1), '#f3f3ee', -0.2, 0.32, -0.12), part(rbox(0.05, 0.13, 0.32, 0.018, 1), '#2456c9', 0.455, 0.235, 0)];
      for (let i = 0; i < 4; i++) p.push(part(rbox(0.026, 0.02, 0.018, 0.004, 1), TONES[i], 0.13, 0.318, -0.12 + i * 0.05));
      const m = [part(ball(0.055, 12, 8), '#d5d9e0', -0.33, 0.056, 0), part(rod(0.075, 0.075, 0.05, 14), '#9aa3b2', -0.33, 0.105, 0)];
      for (const e of [-1, 1]) {
        p.push(part(rbox(0.22, 0.09, 0.07, 0.02, 1), '#ffc531', 0.17, 0.12, e * 0.235), part(puck(0.036, 0.02, 0.006, 14), '#fff6d0', 0.452, 0.19, e * 0.215, [0, 0, -PI / 2]), part(puck(0.026, 0.02, 0.006, 12), '#ff4d43', -0.45, 0.2, e * 0.19, [0, 0, PI / 2]));
        m.push(part(rod(0.062, 0.062, 0.07, 18), '#d5d9e0', 0.482, 0.24, e * 0.085, [0, 0, PI / 2])); // ultrasonic "eyes" with a glint
        p.push(part(rod(0.047, 0.047, 0.012, 16), '#15171c', 0.514, 0.24, e * 0.085, [0, 0, PI / 2]), part(ball(0.013, 7, 5), '#ffffff', 0.519, 0.258, e * 0.085 - 0.014, null, [0.4, 1, 1]));
      }
      const w = [part(lathe([[0.098, -0.05], [0.15, -0.05], [0.166, -0.036], [0.17, 0], [0.166, 0.036], [0.15, 0.05], [0.098, 0.05]], 24), '#262932', 0, 0, 0, [PI / 2, 0, 0])];
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; w.push(part(memo('knob', () => new THREE.BoxGeometry(0.012, 0.022, 0.084)), '#262932', Math.cos(a) * 0.166, Math.sin(a) * 0.166, 0, [0, 0, a])); }
      w.push(part(rod(0.045, 0.045, 0.106, 14), '#ffffff', 0, 0, 0, [PI / 2, 0, 0]), part(donut(0.098, 0.014, 6, 20), '#ffffff', 0, 0, 0.04), part(donut(0.098, 0.014, 6, 20), '#ffffff', 0, 0, -0.04));
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; w.push(part(rbox(0.09, 0.028, 0.09, 0.01, 1), i ? '#ffffff' : PAL.coral, Math.cos(a) * 0.066, Math.sin(a) * 0.066, 0, [0, 0, a])); }
      return { p: merge(p), m: merge(m), w: merge(w) };
    });
    mesh(G.p, VC.plastic, 0, 0, 0, g); mesh(G.m, VC.metal, 0, 0, 0, g);
    const W = [0.33, -0.33].map((z) => { const w = group(0.2, 0.17, z, g); mesh(G.w, VC.soft, 0, 0, 0, w); return w; });
    return { g, W, spin(a) { W.forEach((w) => (w.rotation.z -= a)); } };
  };

  /* =====================================================================
     ELECTRONICS
     ===================================================================== */
  // printed circuit board texture: solder mask, traces, vias, gold corner pads
  function pcbTex(w, d, col, seed, routes) {
    return memo(['pcb', w, d, col, seed].join(), () => canvasTex(1024, Math.round((1024 * d) / w), (x, W, H) => {
      let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, sx = W / w, X = (a) => W / 2 + a * sx, Z = (a) => H / 2 + a * sx;
      x.fillStyle = col; x.fillRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = shade(col, 0.2);
      for (const r of routes) { x.lineWidth = 7; const [ax, az, bx, bz] = r, dx = bx - ax, dz = bz - az, k = Math.min(Math.abs(dx), Math.abs(dz)); x.beginPath(); x.moveTo(X(ax), Z(az)); if (Math.abs(dx) > Math.abs(dz)) x.lineTo(X(bx - Math.sign(dx) * k), Z(az)); else x.lineTo(X(ax), Z(bz - Math.sign(dz) * k)); x.lineTo(X(bx), Z(bz)); x.stroke(); }
      x.lineWidth = 3; for (let i = 0; i < 26; i++) { const a = rnd() * W, b = rnd() * H, l = 30 + rnd() * 90, e = rnd() < 0.5 ? 1 : -1; x.beginPath(); x.moveTo(a, b); x.lineTo(a + l, b); x.lineTo(a + l + 26, b + 26 * e); x.stroke(); x.fillStyle = '#e2c15a'; x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill(); x.fillStyle = shade(col, -0.4); x.beginPath(); x.arc(a, b, 2, 0, 7); x.fill(); }
      for (const a of [-1, 1]) for (const b of [-1, 1]) { const cx = W / 2 + a * (W / 2 - 42), cy = H / 2 + b * (H / 2 - 42); x.fillStyle = '#e2c15a'; x.beginPath(); x.arc(cx, cy, 24, 0, 7); x.fill(); x.fillStyle = '#2a2620'; x.beginPath(); x.arc(cx, cy, 13, 0, 7); x.fill(); }
      x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 3; x.strokeRect(12, 12, W - 24, H - 24);
    }));
  }
  function board(w, d, col, seed, routes, p) { return mesh(slab(w, 0.12, d, 0.13, 0.02, 5, 2), std('#fff', 0.45, 0, { map: pcbTex(w, d, col, seed, routes) }), 0, 0.06, 0, p); }
  const cube1 = (k, a, b, c) => memo('q' + k, () => new THREE.BoxGeometry(a, b, c));
  // chip with legs on four sides at (x, z), on a board whose top is y = 0.12
  function chip(w, x, z, P, M, n) {
    P.push(part(rbox(w, 0.09, w, 0.018, 1), '#1d1f24', x, 0.175, z)); const s = cube1('leg', 0.03, 0.03, 0.09);
    for (let i = 0; i < n; i++) { const t = (-0.5 + (i + 0.5) / n) * w * 0.9; for (const e of [-1, 1]) M.push(part(s, '#d5d9e0', x + t, 0.135, z + e * (w / 2 + 0.03)), part(s, '#d5d9e0', x + e * (w / 2 + 0.03), 0.135, z + t, [0, PI / 2, 0])); }
  }
  const smd = (x, z, c, P, M, turn) => { P.push(part(rbox(0.07, 0.045, 0.06, 0.008, 1), c, x, 0.142, z, [0, turn ? PI / 2 : 0, 0])); for (const e of [-1, 1]) M.push(part(cube1('smd', 0.025, 0.044, 0.062), '#e6e9ee', x + (turn ? 0 : e * 0.045), 0.142, z + (turn ? e * 0.045 : 0), [0, turn ? PI / 2 : 0, 0])); };
  const can = (x, z, r, h, P, M) => { M.push(part(puck(r, h, r * 0.18, 18), '#dfe3ea', x, 0.12 + h / 2, z)); P.push(part(rod(r * 1.08, r * 1.08, 0.03, 16), '#22252b', x, 0.135, z)); };
  const usb = (x, z, ry, M, P) => { M.push(part(rbox(0.32, 0.13, 0.24, 0.05, 2), '#d5d9e0', x, 0.185, z, [0, ry, 0])); P.push(part(rbox(0.24, 0.06, 0.02, 0.01, 1), '#15171c', x + Math.sin(ry) * 0.115, 0.185, z + Math.cos(ry) * 0.115, [0, ry, 0])); };

  // 5 mm LED on two legs. { group, material, on, set(v) }
  OFM.led = function (color) {
    const g = new THREE.Group(); mesh(memo('ledlegs', () => merge([-0.04, 0.04].map((a) => part(rod(0.013, 0.013, 0.22, 6), '#d5d9e0', a, 0.11, 0)))), VC.metal, 0, 0, 0, g);
    const mat = std(color, 0.18, 0, { emissive: new THREE.Color(color), emissiveIntensity: 0.05, transparent: true, opacity: 0.93 });
    mesh(lathe([[0, 0.22], [0.13, 0.22], [0.135, 0.235], [0.13, 0.255], [0.11, 0.262], [0.108, 0.38], [0.1, 0.425], [0.078, 0.462], [0.042, 0.484], [0, 0.49]], 20), mat, 0, 0, 0, g);
    const r = { group: g, material: mat, on: false, set(v) { r.on = !!v; mat.emissiveIntensity = v ? 1.8 : 0.05; } }; return r;
  };
  /* Real 63-column breadboard, white and without printed lines, as in the SoCo photos. Origin: middle of its bottom.
     userData: { cols, pitch, hole(col, row) } gives the place of a hole on the top face. col 0 .. cols-1;
     row 0-4 = back block, 5-9 = front block, 'R0' 'R1' = back rails, 'R2' 'R3' = front rails.
     The five holes of one column in one block are joined; so is every hole of one rail. */
  const RAIL = { R0: -10, R1: -9, R2: 9, R3: 10 }, rowAt = (r) => (r in RAIL ? RAIL[r] : r < 5 ? r - 5.25 : r - 3.75);
  OFM.breadboard = function (w, h, d) {
    w = w || 2.592; h = h || 0.135; d = d || 0.98; const p = d / 24.5, n = Math.max(5, Math.floor(w / p - 2.6 + 1e-6) + 1), x0 = (-(n - 1) * p) / 2, rail = (i) => i > 0 && i < n - 2 && (i - 1) % 6 < 5;
    const t = memo(['bread', w, d].join(), () => canvasTex(2048, Math.round((2048 * d) / w), (x, W, H) => {
      const q = (p * W) / w, X = (i) => W / 2 + (x0 * W) / w + i * q, Z = (r) => H / 2 + r * q; x.fillStyle = '#f3f3ef'; x.fillRect(0, 0, W, H);
      const k = x.createLinearGradient(0, Z(-0.7), 0, Z(0.7)); k.addColorStop(0, '#b9bab6'); k.addColorStop(0.35, '#d3d4cf'); k.addColorStop(1, '#ecece7'); x.fillStyle = k; x.fillRect(0, Z(-0.62), W, q * 1.24); // the groove in the middle
      for (const r of [-7.15, 7.15]) { x.fillStyle = '#c9cac5'; x.fillRect(0, Z(r) - 2, W, 3.5); x.fillStyle = '#ffffff'; x.fillRect(0, Z(r) + 2, W, 3); }
      const hole = (i, r) => { const a = X(i), b = Z(r), s = q * 0.6, e = q * 0.4; x.fillStyle = '#dcdcd6'; x.fillRect(a - s / 2, b - s / 2, s, s); x.fillStyle = '#4b4e57'; x.fillRect(a - e / 2, b - e / 2, e, e); };
      for (let i = 0; i < n; i++) { for (let r = 0; r < 10; r++) hole(i, rowAt(r)); if (rail(i)) for (const r in RAIL) hole(i, RAIL[r]); }
    }));
    const m = mesh(slab(w, h, d, 0.03, Math.min(0.012, h * 0.15), 3, 2), std('#fff', 0.55, 0, { map: t }), 0, h / 2, 0);
    if (h > 0.12) mesh(memo(['bump', w, h, d].join(), () => merge([-0.36, -0.12, 0.12, 0.36].map((f) => part(puck(0.03, 0.05, 0.012, 14), '#f3f3ef', f * w, 0, d / 2 + 0.014, [PI / 2, 0, 0])))), VC.soft, 0, 0, 0, m); // the little pegs on the front edge
    m.userData = { cols: n, pitch: p, x0, rail, hole: (c, r) => V(m.position.x + x0 + c * p, m.position.y + h / 2, m.position.z + rowAt(r) * p) }; return m;
  };
  // sensor modules for Level 1. Origin on the desk; same footprint as the simple ones in core.js. 'light' | 'sound' | 'ultrasonic'
  OFM.sensor = function (kind) {
    const g = new THREE.Group(), P = [], M = [], pins = (x, y) => { for (let i = -1; i <= 1; i++) { P.push(part(rbox(0.07, 0.07, 0.075, 0.01, 1), '#1b1d23', x, y, i * 0.085)); M.push(part(cube1('pin3', 0.09, 0.026, 0.026), '#f0c040', x + 0.05, y, i * 0.085)); } };
    if (kind === 'ultrasonic') {
      P.push(part(rbox(0.05, 0.4, 0.75, 0.02, 2), '#2456c9', 0, 0.27, 0), part(rbox(0.26, 0.1, 0.5, 0.035, 2), PAL.sun, 0.02, 0.05, 0));
      for (const e of [-1, 1]) { M.push(part(puck(0.132, 0.15, 0.02, 24), '#d5d9e0', -0.095, 0.28, e * 0.2, [0, 0, PI / 2])); P.push(part(rod(0.104, 0.104, 0.012, 22), '#22252b', -0.168, 0.28, e * 0.2, [0, 0, PI / 2]), part(ball(0.022, 8, 6), '#ffffff', -0.175, 0.318, e * 0.2 + 0.03, null, [0.4, 1, 1])); for (const y of [0.12, 0.42]) M.push(part(puck(0.024, 0.06, 0.004, 12), '#f0c040', 0, y, e * 0.33, [0, 0, PI / 2])); }
      M.push(part(rbox(0.05, 0.06, 0.13, 0.024, 2), '#dfe3ea', -0.045, 0.42, 0)); P.push(part(rbox(0.03, 0.09, 0.13, 0.006, 1), '#1d1f24', 0.035, 0.28, 0)); for (let i = 0; i < 4; i++) M.push(part(cube1('pin4', 0.12, 0.026, 0.026), '#f0c040', 0.07, 0.3 + 0.0 * i, -0.12 + i * 0.08));
    } else {
      const red = kind === 'sound'; P.push(part(slab(0.5, 0.06, 0.42, 0.05, 0.012, 4, 2), red ? '#c62e3a' : '#2456c9', 0, 0.05, 0));
      for (const e of [-1, 1]) M.push(part(puck(0.028, 0.064, 0.003, 14), '#f0c040', -0.205, 0.05, e * 0.165)); pins(0.2, 0.105);
      P.push(part(rbox(0.085, 0.085, 0.085, 0.012, 1), '#3f8cff', 0.06, 0.12, -0.135), part(rbox(0.09, 0.03, 0.07, 0.006, 1), '#1d1f24', 0.06, 0.095, 0.14)); M.push(part(puck(0.026, 0.016, 0.004, 12), '#e6b422', 0.06, 0.168, -0.135));
      if (red) { M.push(part(puck(0.098, 0.14, 0.016, 24), '#d5d9e0', -0.08, 0.15, 0)); P.push(part(rod(0.07, 0.07, 0.008, 20), '#22252b', -0.08, 0.222, 0)); }
      else { P.push(part(puck(0.1, 0.05, 0.014, 24), '#f2c79a', -0.06, 0.13, 0)); for (let i = 0; i < 5; i++) P.push(part(rbox(i === 0 || i === 4 ? 0.09 : 0.14, 0.006, 0.012, 0.003, 1), '#b0472f', -0.06, 0.157, -0.056 + i * 0.028)); for (let i = 0; i < 4; i++) P.push(part(cube1('ldr', 0.012, 0.006, 0.028), '#b0472f', -0.06 + (i % 2 ? -0.064 : 0.064) * (i === 0 || i === 3 ? 0.68 : 1), 0.157, -0.042 + i * 0.028)); }
    }
    mesh(merge(P), VC.plastic, 0, 0, 0, g); mesh(merge(M), VC.metal, 0, 0, 0, g); return g;
  };
  // flat screen on a stand: panel w x h centred at height y; its glass front is z = 0.06, put your picture plane at z = 0.066
  OFM.monitor = function (w, h, y) {
    const g = new THREE.Group(), s = Math.min(1, w / 3); mesh(slab(w, 0.12, h, 0.09, 0.03, 6, 3), MAT.plastic('#23262e'), 0, y, 0, g).rotation.x = PI / 2;
    mesh(merge([part(rbox(w * 0.6, h * 0.55, 0.08, 0.03, 2), '#30343d', 0, y, -0.08), part(rbox(0.3 * s, y, 0.07, 0.03, 2), '#c9ced6', 0, y / 2, -0.13), part(slab(1.5 * s, 0.06, 0.8 * s, 0.3 * s, 0.02, 7, 2), '#c9ced6', 0, 0.03, -0.02)]), VC.metal, 0, 0, 0, g); mesh(puck(0.018, 0.01, 0.003, 10), std('#7dffb0', 0.4, 0, { emissive: '#22c55e', emissiveIntensity: 1 }), w / 2 - 0.12, y - h / 2 + 0.035, 0.058, g, false).rotation.x = PI / 2; return g;
  };
  // small loudspeaker, 0.55 x 0.75 x 0.45, front to +z, sound leaves at (0, 0.42, 0.24)
  OFM.speaker = function (color) {
    const g = new THREE.Group(), dish = (r) => lathe([[r, 0], [r * 1.12, 0], [r * 1.12, r * 0.12], [r, r * 0.16], [r * 0.45, -r * 0.18], [0, -r * 0.2]], 26);
    mesh(merge([part(rbox(0.55, 0.75, 0.45, 0.07, 3), color || '#2b2f38', 0, 0.375, 0), part(dish(0.17), '#8a92a2', 0, 0.3, 0.226, [PI / 2, 0, 0]), part(ball(0.062, 14, 8), PAL.sun, 0, 0.3, 0.214, null, [1, 1, 0.5]), part(dish(0.075), '#8a92a2', 0, 0.585, 0.226, [PI / 2, 0, 0]), part(ball(0.03, 10, 7), PAL.sun, 0, 0.585, 0.22, null, [1, 1, 0.5])]), VC.plastic, 0, 0, 0, g); return g;
  };
  // USB cable through the given points, with a plug at each end (plugs: [true, true])
  OFM.cable = function (points, o) {
    o = Object.assign({ color: '#eef0f3', r: 0.035, plugs: [true, true], plug: '#ffffff' }, o || {}); const cu = new THREE.CatmullRomCurve3(points.map((a) => (a.isVector3 ? a : V(a[0], a[1], a[2])))), g = new THREE.Group();
    const m = mesh(new THREE.TubeGeometry(cu, Math.max(24, points.length * 14), o.r, 10, false), MAT.soft(o.color), 0, 0, 0, g); m.curve = cu;
    [0, 1].forEach((k) => { if (!o.plugs[k]) return; const p = cu.getPointAt(k), t = cu.getTangentAt(k).multiplyScalar(k ? 1 : -1), q = mesh(rbox(o.r * 3.6, o.r * 2.6, o.r * 6.5, o.r * 1.1, 2), MAT.plastic(o.plug), 0, 0, 0, g); q.position.copy(p); q.lookAt(p.clone().add(t)); }); g.userData.curve = cu; return g;
  };

  /* =====================================================================
     THE REAL SoCo KIT, measured from the photos in outsidefrog-site/public/media/soco (1 unit = 64 mm)
     ===================================================================== */
  const WHITE = '#f4f4f0';
  const SC = (OFM.soco = { W: 2.6, D: 1.37, H: 0.5, boardZ: -0.135, boardH: 0.135, pitch: 0.04, slitY: 0.3, blockH: 0.38, indent: 0.64, full: [2.05, 0.745], bar: [2.05, 0.375], brace: [2.69, 0.375] });
  // The three headers behind the three slits in the right end. Pin names: the course book's names on the version 1 controller
  // (P0-P4 = OP1-OP5, P5 P6 P9 = IN1-IN3, P7 P8 = the two analog pins). The order inside a header is our choice, no photo shows it.
  OFM.socoPins = [['M2', 'motor'], ['M1', 'motor'], ['PWM', 'motor'], ['5V', 'power'], ['GND', 'gnd'], ['P0', 'out'], ['P1', 'out'], ['P2', 'out'], ['P3', 'out'], ['P4', 'out'], ['P5', 'in'], ['P6', 'in'], ['P9', 'in'], ['P7', 'analog'], ['P8', 'analog']].map(([name, kind], i) => ({ name, kind, z: -0.56 + i * 0.08 }));
  const PINC = (OFM.pinColors = { motor: '#8a93a5', power: '#e5383b', gnd: '#23262e', out: '#ff6f59', in: '#3f8cff', analog: '#21a883' });
  const radial = (stops) => canvasTex(128, 128, (x) => { const k = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([a, c]) => k.addColorStop(a, c)); x.fillStyle = k; x.fillRect(0, 0, 128, 128); });
  const softGlow = () => memo('softglow', () => radial([[0, 'rgba(255,255,255,1)'], [0.18, 'rgba(255,255,255,.62)'], [0.45, 'rgba(255,255,255,.2)'], [1, 'rgba(255,255,255,0)']]));
  // light that spills on a flat surface; a bright halo round a lamp. Set .material.opacity
  const spill = (color, size, x, y, z, p) => { const m = ghost(new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: softGlow(), color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.renderOrder = 3; p.add(m); return m; };
  const halo = (color, size, x, y, z, p) => { const s = ghost(new THREE.Sprite(new THREE.SpriteMaterial({ map: softGlow(), color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))); s.scale.set(size, size, 1); s.position.set(x, y, z); s.renderOrder = 4; p.add(s); return s; };

  /* The controller, lying flat: 2.6 x 0.5 x 1.37, origin on the desk in its middle, breadboard on its right (+x).
     options: { screenTexture, breadboard: true, pins: false (pin names on the lid, for wiring), slits: true }
     returns { group, screen, show(big, small, color), leds[4], led(i, on), keys{power,ok,up,down,left,right,b1..b4}, press(name, 0..1),
               breadboard, usb, power, pins{ P3: { kind, plug, out, label } }, probe(name, 'high' | 'low' | null) } */
  OFM.socoController = function (o) {
    o = Object.assign({ screenTexture: null, breadboard: true, pins: false, slits: true }, o || {}); const { W, D, H } = SC, g = new THREE.Group(), m = MAT.soft(WHITE), sx = -0.563;
    mesh(slab(W, H - 0.09, D, 0.08, 0.035, 6, 3), m, 0, (H - 0.09) / 2, 0, g); mesh(memo('scf', () => frame(W, 0.13, D, 0.08, 0.93, 0.69, 0.035, sx, 0, 0.028, 6)), m, 0, H - 0.065, 0, g);
    mesh(slab(0.96, 0.02, 0.72, 0.03, 0.004, 3, 1), MAT.gloss('#10131a', { roughness: 0.18 }), sx, H - 0.075, 0, g, false);
    const own = o.screenTexture ? null : canvasTex(384, 282, (x) => { x.fillStyle = '#161b26'; x.fillRect(0, 0, 384, 282); });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.66), new THREE.MeshBasicMaterial({ map: o.screenTexture || own })); screen.rotation.x = -PI / 2; screen.position.set(sx, H - 0.0625, 0); g.add(screen);
    const show = (big, small, color) => { if (!own) return; const x = own.image.getContext('2d'); x.fillStyle = '#161b26'; x.fillRect(0, 0, 384, 282); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = color || '#5df08c'; if (big) { let f = 92; x.font = PRINT(700, f); while (x.measureText(big).width > 350 && f > 22) x.font = PRINT(700, (f -= 4)); x.fillText(big, 192, small ? 122 : 144); } if (small) { x.fillStyle = '#9fb0c8'; let f = 36; x.font = PRINT(600, f); while (x.measureText(small).width > 356 && f > 16) x.font = PRINT(600, (f -= 2)); x.fillText(small, 192, 218); } own.needsUpdate = true; };
    const dip = '#e2e2dd', dark = '#17191f', bits = [part(slab(1.0, 0.008, 0.14, 0.07, 0.003, 6, 1), dip, 0.603, H, -0.367), part(slab(1.03, 0.008, 0.22, 0.06, 0.003, 5, 1), dip, 0.63, H, 0.4175), part(puck(0.29, 0.008, 0.003, 36), dip, 0.617, H, 0), part(rbox(0.03, 0.09, 0.26, 0.03, 2), dark, -W / 2 + 0.006, 0.24, -0.2)], gold = [];
    if (o.slits) { for (const z of [-0.4, 0, 0.4]) bits.push(part(rbox(0.03, 0.105, 0.38, 0.02, 2), dark, W / 2 - 0.008, SC.slitY, z)); OFM.socoPins.forEach((p) => gold.push(part(cube1('spin', 0.012, 0.022, 0.022), '#f0c040', W / 2 + 0.006, SC.slitY, p.z))); mesh(merge(gold), VC.metal, 0, 0, 0, g, false); }
    mesh(merge(bits), VC.soft, 0, 0, 0, g, false);
    // indicator LEDs: a pinhole; the lit one glows through the white lid as in the photos
    const lit = () => memo('ledlid', () => radial([[0, '#fff6cf'], [0.11, '#ffb27a'], [0.17, '#d6246e'], [0.27, '#d6246e'], [0.33, 'rgba(255,70,120,.62)'], [0.6, 'rgba(255,90,130,.22)'], [1, 'rgba(255,90,130,0)']]));
    const leds = [0.304, 0.5, 0.697, 0.9].map((x) => { const h = mesh(memo('pinhole', () => rod(0.014, 0.014, 0.004, 12)), MAT.soft('#2a2c33'), x, H + 0.004, -0.367, g, false), s = ghost(new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), new THREE.MeshBasicMaterial({ map: lit(), transparent: true, depthWrite: false }))); s.rotation.x = -PI / 2; s.position.set(x, H + 0.0075, -0.367); s.visible = false; s.renderOrder = 2; g.add(s); return { hole: h, light: s }; });
    const keys = {}, K1 = '#262a33', key = (n, geo, c, x, z, h) => { const k = mesh(geo, MAT.plastic(c, { emissive: 0x000000 }), x, H + h / 2 - 0.014, z, g); k.userData = { key: n, y0: k.position.y }; return (keys[n] = k); };
    key('power', puck(0.078, 0.05, 0.016, 22), '#d8323a', 1.009, -0.55, 0.05); key('ok', puck(0.1, 0.045, 0.014, 24), K1, 0.617, 0, 0.045);
    const tri = memo('arrow', () => { const s = new THREE.Shape(); s.moveTo(-0.1, 0); s.lineTo(0.1, 0); s.lineTo(0.026, 0.058); s.quadraticCurveTo(0, 0.076, -0.026, 0.058); s.closePath(); const q = new THREE.ExtrudeGeometry(s, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 2, curveSegments: 6 }); q.rotateX(-PI / 2); q.translate(0, -0.012, 0); return q; });
    for (const [n, dx, dz, r] of [['up', 0, -1, 0], ['right', 1, 0, -PI / 2], ['down', 0, 1, PI], ['left', -1, 0, PI / 2]]) key(n, tri, K1, 0.617 + dx * 0.14, dz * 0.14, 0.044).rotation.y = r;
    [0.279, 0.52, 0.742, 0.983].forEach((x, i) => key('b' + (i + 1), slab(0.165, 0.05, 0.155, 0.038, 0.014, 4, 2), K1, x, 0.4175, 0.05));
    let bb = null; if (o.breadboard) { bb = OFM.breadboard(); bb.position.x = W / 2 + 1.296; bb.position.z = SC.boardZ; g.add(bb); }
    const pins = {}; OFM.socoPins.forEach((p) => (pins[p.name] = { name: p.name, kind: p.kind, plug: V(W / 2 - 0.01, SC.slitY, p.z), out: V(1, 0, 0), label: V(W / 2 - 0.09, H + 0.01, p.z) }));
    let probe = () => {};
    if (o.pins) { // a strip with the pin names on the edge of the lid, right above the slits, with a small square per pin that shows its state
      const s = mesh(new THREE.PlaneGeometry(0.17, 1.24), std('#fff', 0.7, 0, { transparent: true, map: memo('pinstrip', () => canvasTex(176, 1284, (x, w, h) => { rr(x, 1, 1, w - 2, h - 2, 16); x.fillStyle = '#ffffff'; x.fill(); const k = 1284 / 1.24; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const p of OFM.socoPins) { const y = (p.z + 0.62) * k; x.fillStyle = PINC[p.kind]; rr(x, 8, y - 35, 124, 70, 14); x.fill(); x.fillStyle = '#ffffff'; x.font = PRINT(700, p.name.length > 2 ? 46 : 54); x.fillText(p.name, 70, y + 4); } })) }), W / 2 - 0.092, H + 0.004, 0, g, false); s.rotation.x = -PI / 2; s.castShadow = false;
      const q = quads(OFM.socoPins.map((p) => [0.028, 0.045, W / 2 - 0.029, H + 0.006, p.z, 0, 0, 0, 1, 1])), col = new Float32Array(OFM.socoPins.length * 12).fill(0.78); q.setAttribute('color', new THREE.BufferAttribute(col, 3)); ghost(mesh(q, new THREE.MeshBasicMaterial({ vertexColors: true }), 0, 0, 0, g, false));
      const cc = new THREE.Color(); probe = (name, st) => { const i = OFM.socoPins.findIndex((p) => p.name === name); if (i < 0) return; cc.set(st === 'high' ? '#ff2d2d' : st === 'low' ? '#1f62ff' : '#c4c8d0'); for (let v = 0; v < 4; v++) cc.toArray(col, (i * 4 + v) * 3); q.attributes.color.needsUpdate = true; };
    }
    return { group: g, screen, show, leds, led(i, on) { leds[i].light.visible = !!on; }, keys, press(n, k) { const q = keys[n]; if (q) q.position.y = q.userData.y0 - 0.024 * k; }, breadboard: bb, usb: V(-W / 2, 0.24, -0.2), power: V(W / 2, 0.1, 0.6), pins, probe };
  };

  // flat pictures from one texture: [w, d, x, y, z, turn, u0, v0, u1, v1]
  function quads(list) {
    const P = [], N = [], U = [], I = [];
    list.forEach(([w, d, x, y, z, a, u0, v0, u1, v1], k) => { const c = Math.cos(a), s = Math.sin(a); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = (i * w) / 2, Z = (j * d) / 2; P.push(x + X * c + Z * s, y, z - X * s + Z * c); N.push(0, 1, 0); U.push(i < 0 ? u0 : u1, 1 - (j < 0 ? v0 : v1)); } const n = k * 4; I.push(n, n + 2, n + 1, n, n + 3, n + 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
  }

  // tiles: 'pin' blue, 'op' teal diamond, 'num' light, 'unit' slate, 'blank'
  const TILE = { pin: ['#1f6fbe', '#ffffff'], op: ['#2f9088', '#ffffff'], num: ['#e4dbd7', '#1d2026'], unit: ['#4d627c', '#ffffff'], blank: [null, null] };
  const tileKind = (OFM.tileKind = (t) => (t == null || t === '' ? 'blank' : /^(P|M)\d/i.test(t) ? 'pin' : /^[=+\-−<>×÷*/≠≤≥!%]+$/.test(t) ? 'op' : /^[\d.,०-९]+$/.test(t) ? 'num' : 'unit'));
  const tileFace = (x, t, cx, cy, s, turn) => { const [bg, fg] = TILE[tileKind(t)]; if (!bg) return; x.fillStyle = bg; rr(x, cx - s / 2, cy - s / 2, s, s, s * 0.12); x.fill(); x.save(); x.translate(cx, cy); if (turn) x.rotate(PI / 4); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; let f = s * (tileKind(t) === 'op' ? 0.7 : 0.6); x.font = PRINT(700, f); while (x.measureText(t).width > s * 0.82 && f > 12) x.font = PRINT(700, (f -= 2)); x.fillText(t, 0, s * 0.045); x.restore(); };
  // one loose tile, 0.3 x 0.075 x 0.3, origin at the middle of its bottom
  OFM.tile = function (text, turn) {
    const t = text == null ? '' : String(text), g = new THREE.Group(); if (turn == null) turn = tileKind(t) === 'op'; mesh(slab(0.3, 0.075, 0.3, 0.04, 0.014, 3, 2), memo('tilem', () => MAT.plastic('#fbfbf8')), 0, 0.0375, 0, g);
    if (t) { const m = mesh(quads([[0.235, 0.235, 0, 0.0765, 0, 0, 0, 0, 1, 1]]), std('#fff', 0.7, 0, { transparent: true, map: memo('tile' + t + turn, () => canvasTex(128, 128, (x) => tileFace(x, t, 64, 64, 126, turn))) }), 0, 0, 0, g, false); m.castShadow = false; } if (turn) g.rotation.y = PI / 4; return g;
  };

  const ICON = {
    START: (x) => { x.fillStyle = '#8e2a2a'; x.beginPath(); x.moveTo(23, 18); x.lineTo(50, 34); x.lineTo(23, 50); x.fill(); }, END: (x) => { x.fillStyle = '#8e2a2a'; x.fillRect(20, 20, 28, 28); },
    WHILE: (x) => { x.beginPath(); x.arc(34, 34, 14, -0.5, 4.6); x.stroke(); x.beginPath(); x.moveTo(33, 11); x.lineTo(43, 21); x.lineTo(30, 27); x.fill(); }, SET: (x) => { x.beginPath(); x.moveTo(34, 52); x.lineTo(34, 18); x.moveTo(24, 29); x.lineTo(34, 17); x.lineTo(44, 29); x.stroke(); },
    WAIT: (x) => { x.beginPath(); x.arc(34, 38, 16, 0, 7); x.moveTo(34, 38); x.lineTo(34, 28); x.moveTo(34, 38); x.lineTo(41, 41); x.moveTo(29, 14); x.lineTo(39, 14); x.moveTo(34, 14); x.lineTo(34, 21); x.stroke(); }, IF: (x) => { x.font = PRINT(700, 46); x.fillText('?', 34, 37); }, '{': (x) => { x.fillStyle = '#2d4a78'; x.font = PRINT(700, 42); x.fillText('{', 34, 34); }, '}': (x) => { x.fillStyle = '#6b5327'; x.font = PRINT(700, 42); x.fillText('}', 34, 34); },
  };
  // the words on the blocks in the photos; the two IF words are from the concept film (Sanskrit) and our own translation (Hindi)
  OFM.blockWords = { hi: { START: 'शुरू', WHILE: 'जब तक', SET: 'रखो', WAIT: 'ठहरो', END: 'अंत', IF: 'अगर' }, sa: { START: 'आरम्भः', WHILE: 'यावत्', SET: 'स्थापय', WAIT: 'प्रतीक्षस्व', END: 'समाप्तिः', IF: 'यदि' } };
  const KIND = { START: 'bar', END: 'bar', '{': 'brace', '}': 'brace' }, SOCK = [0.145, 0.375, 0.606, 0.83], TZ = 0.055;
  OFM.blockKind = (w) => KIND[w] || 'full';
  const blockGeo = (kind) => memo('blk' + kind, () => {
    const [w, d] = SC[kind], h = SC.blockH, p = [part(slab(w, h, d - 0.012, 0.045, 0.024, 4, 2), WHITE, 0, h / 2, 0)];
    if (kind === 'full') SOCK.forEach((f, i) => { const x = -w / 2 + f * 2.05, a = i === 1 ? PI / 4 : 0; for (const e of [-0.152, 0.152]) p.push(part(puck(0.066, 0.004, 0.0015, 18), '#d0d1cc', x + Math.sin(a) * e, h, TZ + Math.cos(a) * e)); p.push(part(slab(0.3, 0.075, 0.3, 0.04, 0.014, 3, 2), '#fcfcf9', x, h + 0.0375, TZ, [0, a, 0])); });
    return merge(p);
  });
  const printGeo = (kind) => memo('prn' + kind, () => {
    const [w, d] = SC[kind], h = SC.blockH + 0.002, X = (f) => -w / 2 + f * 2.05, full = kind === 'full', z = full ? -d / 2 + 0.1 : 0, S = 512, T = full ? 192 : 72, u = (a, b, c, e) => [a / S, b / T, c / S, e / T];
    const q = [[0.152, 0.152, X(0.088), h, z, 0, ...u(2, 2, 70, 70)], [0.47, 0.152, X(full ? 0.284 : 0.337), h, z, 0, ...u(76, 2, 286, 70)]];
    if (full) SOCK.forEach((f, i) => q.push([0.235, 0.235, X(f), h + 0.0755, TZ, i === 1 ? PI / 4 : 0, ...u(i * 118 + 2, 76, i * 118 + 114, 188)])); return quads(q);
  });
  /* One programming block. { word: 'SET', tiles: ['P3', '=', '1', null], lang: 'en' | 'hi' | 'sa' }  Origin: middle of its bottom.
     returns { group, word, kind, w, d, h, sockets[4], tiles, setTiles(list), setLang(l), state(null | 'run' | 'select' | 'error') } */
  OFM.slotBlock = function (o) {
    const word = o.word, kind = o.kind || (o.tiles && o.tiles.length ? 'full' : OFM.blockKind(word)), [w, d] = SC[kind], h = SC.blockH, g = new THREE.Group(), full = kind === 'full', body = VC.soft.clone(); mesh(blockGeo(kind), body, 0, 0, 0, g);
    const tex = canvasTex(512, full ? 192 : 72, () => {}), pr = mesh(printGeo(kind), std('#fff', 0.75, 0, { map: tex, transparent: true }), 0, 0, 0, g, false); ghost(pr); tex.anisotropy = 16;
    const lamp = mesh(memo('blamp', () => rod(0.015, 0.015, 0.005, 12)), new THREE.MeshBasicMaterial({ color: '#1c1e24' }), w / 2 - 0.115, h + 0.001, full ? -d / 2 + 0.115 : -0.06, g, false); ghost(lamp); let rim = null;
    const r = { group: g, word, kind, w, d, h, lang: o.lang || 'en', tiles: full ? [0, 1, 2, 3].map((i) => (o.tiles && o.tiles[i] != null ? String(o.tiles[i]) : '')) : null, sockets: full ? SOCK.map((f) => V(-w / 2 + f * 2.05, h, TZ)) : [], body,
      paint() {
        const x = tex.image.getContext('2d'); x.clearRect(0, 0, 512, 192); x.lineCap = x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle'; const ink = '#4b5058', plate = (a, b) => { x.fillStyle = '#edf0f5'; x.fillRect(a, 2, b, 68); x.strokeStyle = '#c3c9d4'; x.lineWidth = 2.5; x.strokeRect(a + 1, 3, b - 2, 66); x.fillStyle = x.strokeStyle = ink; x.lineWidth = 4.5; };
        plate(2, 68); if (ICON[word]) ICON[word](x); plate(76, 210); const t = (OFM.blockWords[r.lang] || {})[word] || word; x.fillStyle = word === 'START' || word === 'END' ? '#8e2a2a' : ink; let f = word === '{' || word === '}' ? 42 : 36; x.font = PRINT(700, f); while (x.measureText(t).width > 192 && f > 14) x.font = PRINT(700, (f -= 2)); x.fillText(t, 181, 38);
        if (full) r.tiles.forEach((q, i) => tileFace(x, q, i * 118 + 58, 132, 112, i === 1)); tex.needsUpdate = true;
      },
      setTiles(l) { if (!full) return; r.tiles = [0, 1, 2, 3].map((i) => (l && l[i] != null ? String(l[i]) : '')); r.paint(); }, setLang(l) { r.lang = l; r.paint(); },
      state(s) { if (s && !rim) { rim = mesh(memo('rim' + kind, () => frame(w - 0.004, 0.02, d - 0.016, 0.045, w - 0.08, d - 0.09, 0.03, 0, 0, 0.006, 4)), new THREE.MeshBasicMaterial({ color: '#2f6bff' }), 0, h + 0.004, 0, g, false); ghost(rim); } if (rim) { rim.visible = !!s; rim.material.color.set(s === 'error' ? '#ff4a3d' : s === 'select' ? '#ffb400' : '#2f6bff'); } lamp.material.color.set(s === 'run' ? '#35e06f' : s === 'error' ? '#ff4a3d' : '#1c1e24'); },
      dispose() { tex.dispose(); pr.material.dispose(); body.dispose(); lamp.material.dispose(); if (rim) rim.material.dispose(); } };
    r.paint(); return r;
  };
  // places for a list of words: [{ x, z, ind }] – x = left edge + indent + half width, z = middle of the block
  OFM.slotLayout = (words) => { let z = 0, ind = 0; const out = words.map((w) => { const [bw, d] = SC[OFM.blockKind(w)]; if (w === '}') ind = Math.max(0, ind - 1); const q = { x: ind * SC.indent + bw / 2, z: z + d / 2, ind }; z += d; if (w === '{') ind++; return q; }); out.depth = z; return out; };
  // a whole program, e.g. [{ word: 'START' }, { word: 'WHILE', tiles: ['1', '=', '1'] }, { word: '{' }, ...]. Origin: its back left corner.
  OFM.slotProgram = function (list, lang) { const g = new THREE.Group(), at = OFM.slotLayout(list.map((o) => o.word)), blocks = list.map((o, i) => { const b = OFM.slotBlock(Object.assign({ lang }, o)); b.group.position.set(at[i].x, 0, at[i].z); g.add(b.group); return b; }); return { group: g, blocks, depth: at.depth, highlight(i) { blocks.forEach((b, k) => b.state(k === i ? 'run' : null)); } }; };

  /* Parts that plug into the breadboard. Origin: the hole of pin 1, on the board's top face; pin 2 is `span` columns to the right.
     kind: 'led' { color, flip } | 'resistor' | 'buzzer' | 'button' { color }
     returns { group, kind, span, pins: [name, name], pick (mesh to click), light(0..1), burn(on), press(0..1) } */
  const LEDC = (OFM.ledColors = { red: ['#ff3b30', '#ff4a3d'], yellow: ['#ffd23c', '#ffb020'], green: ['#22c55e', '#38f07e'], white: ['#f6f8ff', '#e6f0ff'] });
  OFM.plugPart = function (kind, o) {
    o = o || {}; const q = SC.pitch, span = { led: 2, resistor: 6, buzzer: 3, button: 3 }[kind], mid = (span * q) / 2, g = new THREE.Group(), b = group(mid, 0, 0, g), steel = '#cfd4dc'; if (o.flip) b.rotation.y = PI;
    const r = { group: g, kind, span, pins: kind === 'led' ? (o.flip ? ['k', 'a'] : ['a', 'k']) : kind === 'buzzer' ? (o.flip ? ['n', 'p'] : ['p', 'n']) : ['1', '2'], light() {}, burn() {}, press() {}, pick: null };
    if (kind === 'led') {
      const [c, lc] = LEDC[o.color] || LEDC.red; mesh(memo('plled', () => merge([part(rod(0.0085, 0.0085, 0.19, 7), steel, -mid, 0.085, 0), part(rod(0.0085, 0.0085, 0.19, 7), steel, mid, 0.085, 0), part(rbox(0.014, 0.07, 0.014, 0.003, 1), steel, -0.02, 0.215, 0), part(rbox(0.03, 0.055, 0.016, 0.004, 1), steel, 0.016, 0.21, 0), part(barrel(0.022, 0.012, 0.02, 0.003, 12, 1), steel, 0.012, 0.245, 0)])), VC.metal, 0, 0, 0, b);
      const m = std(c, 0.16, 0, { emissive: new THREE.Color(lc), emissiveIntensity: 0.06, transparent: true, opacity: 0.8 }); r.pick = mesh(lathe([[0, 0.172], [0.071, 0.172], [0.075, 0.18], [0.075, 0.198], [0.064, 0.204], [0.063, 0.272], [0.057, 0.303], [0.043, 0.326], [0.022, 0.338], [0, 0.341]], 22), m, 0, 0, 0, b);
      const h = halo(lc, 0.95, 0, 0.27, 0, b), core = halo('#ffffff', 0.2, 0, 0.27, 0, b), s = spill(lc, 1.15, 0, 0.004, 0, b); let burnt = false;
      r.light = (k) => { if (burnt) k = 0; m.emissiveIntensity = 0.06 + 1.5 * k; m.opacity = 0.8 + 0.18 * Math.min(1, k); h.material.opacity = Math.min(1, 0.85 * k); core.material.opacity = Math.min(1, 0.9 * k); s.material.opacity = Math.min(0.75, 0.5 * k); };
      r.burn = (on) => { burnt = !!on; m.color.set(on ? '#3a3330' : c); m.emissive.set(on ? '#000000' : lc); if (on) r.light(0); };
    } else if (kind === 'resistor') { // 330 ohm: orange, orange, brown, gold
      const y = 0.062, P = [part(lathe([[0, -0.075], [0.022, -0.075], [0.031, -0.064], [0.031, -0.04], [0.025, -0.03], [0.025, 0.03], [0.031, 0.04], [0.031, 0.064], [0.022, 0.075], [0, 0.075]], 16), '#e6cd9d', 0, y, 0, [0, 0, PI / 2])]; for (const [x, c, rr2] of [[-0.053, '#f08a24', 0.0318], [-0.018, '#f08a24', 0.0258], [0.008, '#7a4a22', 0.0258], [0.053, '#c9a227', 0.0318]]) P.push(part(rod(rr2, rr2, 0.012, 16), c, x, y, 0, [0, 0, PI / 2]));
      r.pick = mesh(memo('plres', () => merge(P)), VC.plastic, 0, 0, 0, b); mesh(memo('plresl', () => { const M = []; for (const e of [-1, 1]) M.push(part(rod(0.0085, 0.0085, mid - 0.075, 7), steel, e * (mid + 0.075) / 2, y, 0, [0, 0, PI / 2]), part(ball(0.0085, 7, 5), steel, e * mid, y, 0), part(rod(0.0085, 0.0085, y + 0.02, 7), steel, e * mid, y / 2 - 0.01, 0)); return merge(M); }), VC.metal, 0, 0, 0, b);
    } else if (kind === 'buzzer') {
      r.pick = mesh(memo('plbuz', () => merge([part(lathe([[0, 0.02], [0.105, 0.02], [0.112, 0.03], [0.112, 0.15], [0.1, 0.166], [0.032, 0.168], [0.026, 0.155], [0, 0.155]], 26), '#22252b', 0, 0, 0), part(cube1('plus', 0.034, 0.003, 0.009), '#ffffff', -0.068, 0.1685, 0), part(cube1('plus', 0.034, 0.003, 0.009), '#ffffff', -0.068, 0.1685, 0, [0, PI / 2, 0])])), VC.plastic, 0, 0, 0, b);
      mesh(memo('plbuzl', () => merge([-1, 1].map((e) => part(rod(0.0085, 0.0085, 0.05, 7), steel, e * mid, 0.005, 0)))), VC.metal, 0, 0, 0, b); r.pulse = (k) => b.scale.setScalar(1 + 0.05 * k);
    } else if (kind === 'button') {
      mesh(memo('plbtn', () => { const P = [part(rbox(0.2, 0.075, 0.2, 0.014, 2), '#22252b', 0, 0.045, 0)]; return merge(P); }), VC.plastic, 0, 0, 0, b); mesh(memo('plbtnm', () => { const M = [part(slab(0.196, 0.012, 0.196, 0.016, 0.004, 3, 1), '#c9ced6', 0, 0.088, 0)]; for (const x of [-1, 1]) for (const z of [-1, 1]) M.push(part(puck(0.013, 0.012, 0.004, 10), '#8f96a3', x * 0.078, 0.097, z * 0.078), part(rbox(0.018, 0.06, 0.01, 0.003, 1), steel, x * mid, 0.01, z * 0.102)); return merge(M); }), VC.metal, 0, 0, 0, b);
      const cap = mesh(puck(0.066, 0.06, 0.018, 24), MAT.plastic(o.color || PAL.sun, { emissive: 0x000000 }), 0, 0.124, 0, b); r.pick = cap; r.press = (k) => { cap.position.y = 0.124 - 0.026 * k; };
    }
    return r;
  };
  const PLUG = 0.15, dupont = () => memo('dupont', () => MAT.plastic('#1b1d23')), jack = (g) => mesh(rbox(0.046, 0.046, PLUG, 0.008, 1), dupont(), 0, 0, 0, g);
  // lets the curve cu run from place a to place b: it leaves both plugs straight and then bends
  function bend(cu, a, b, o) {
    cu.v0.copy(a.p).addScaledVector(a.out, PLUG); cu.v3.copy(b.p).addScaledVector(b.out, PLUG); const k = Math.min(0.85, 0.16 + cu.v0.distanceTo(cu.v3) * 0.42) * (o.slack || 1), side = o.side || 0;
    cu.v1.copy(cu.v0).addScaledVector(a.out, k * 0.75); if (a.out.y < 0.5) cu.v1.y += k * 0.55; cu.v1.z += side; cu.v2.copy(cu.v3).addScaledVector(b.out, k); cu.v2.z += side; return cu;
  }
  /* A wire in the hand: { group, lay(a, b), dispose() }. lay() moves the same tube to new places, so it may be called on every frame */
  OFM.looseWire = function (o) {
    o = o || {}; const N = 28, S = 8, r = o.r || 0.0155, g = new THREE.Group(), cu = new THREE.CubicBezierCurve3(V(), V(), V(), V()), geo = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * (S + 1) * 3), nor = new Float32Array(pos.length), idx = [], ring = [], P = Array.from({ length: N + 1 }, () => V()), MIX = P.map((_, i) => { const t = i / N, s = 1 - t; return [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]; }), T = V(), A = V(), C = V(), Z = V(0, 0, 1);
    for (let j = 0; j <= S; j++) { ring.push([-Math.cos((j / S) * PI * 2), Math.sin((j / S) * PI * 2)]); for (let i = 1; j && i <= N; i++) { const q = (S + 1) * (i - 1) + j - 1, w = (S + 1) * i + j - 1; idx.push(q, w, q + 1, w, w + 1, q + 1); } }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); geo.setIndex(idx);
    const m = std(o.color || '#ffb400', 0.45, 0), tube = mesh(geo, m, 0, 0, 0, g), ends = [jack(g), jack(g)]; tube.frustumCulled = false;
    const seat = (h, e) => { h.position.copy(e.p).addScaledVector(e.out, PLUG / 2); h.quaternion.setFromUnitVectors(Z, e.out); };
    return { group: g, curve: cu, lay(a, b) {
      bend(cu, a, b, o); let n = 0; for (let i = 0; i <= N; i++) { const w = MIX[i]; P[i].copy(cu.v0).multiplyScalar(w[0]).addScaledVector(cu.v1, w[1]).addScaledVector(cu.v2, w[2]).addScaledVector(cu.v3, w[3]); }
      for (let i = 0; i <= N; i++) { // each ring stands square to the wire and is turned as little as possible against the ring before it
        T.subVectors(P[Math.min(N, i + 1)], P[Math.max(0, i - 1)]).normalize(); if (!i) A.set(Math.abs(T.x) < 0.8 ? 1 : 0, 0, Math.abs(T.x) < 0.8 ? 0 : 1); A.addScaledVector(T, -A.dot(T)).normalize(); C.crossVectors(T, A);
        for (let j = 0; j <= S; j++, n += 3) { const c = ring[j][0], s = ring[j][1], x = c * A.x + s * C.x, y = c * A.y + s * C.y, z = c * A.z + s * C.z; nor[n] = x; nor[n + 1] = y; nor[n + 2] = z; pos[n] = P[i].x + r * x; pos[n + 1] = P[i].y + r * y; pos[n + 2] = P[i].z + r * z; }
      }
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; seat(ends[0], a); seat(ends[1], b);
    }, dispose() { geo.dispose(); m.dispose(); } };
  };
  /* Jumper wire. a, b: { p: Vector3 (the hole or pin), out: Vector3 (the way the plug points) }.
     returns { group, tube, curve, flow(speed), tick(dt), select(on), dispose() }; flow > 0 runs from a to b */
  OFM.jumper = function (a, b, o) {
    o = o || {}; const g = new THREE.Group(), cu = bend(new THREE.CubicBezierCurve3(V(), V(), V(), V()), a, b, o), col = o.color || '#ffffff';
    const pulse = memo('pulse', () => canvasTex(64, 4, (x) => { const q = x.createLinearGradient(0, 0, 64, 0); q.addColorStop(0, '#000'); q.addColorStop(0.45, '#000'); q.addColorStop(0.7, '#fff'); q.addColorStop(0.78, '#fff'); q.addColorStop(0.9, '#000'); q.addColorStop(1, '#000'); x.fillStyle = q; x.fillRect(0, 0, 64, 4); })).clone(); pulse.wrapS = THREE.RepeatWrapping; pulse.repeat.set(Math.max(2, Math.round(cu.getLength() * 6)), 1); pulse.needsUpdate = true;
    const m = std(col, 0.45, 0, { emissive: new THREE.Color('#ffd21f'), emissiveMap: pulse, emissiveIntensity: 0 }), tube = mesh(new THREE.TubeGeometry(cu, 30, o.r || 0.0155, 8, false), m, 0, 0, 0, g);
    for (const e of [a, b]) { const h = jack(g); h.position.copy(e.p).addScaledVector(e.out, PLUG / 2); h.lookAt(e.p.clone().addScaledVector(e.out, 9)); } let v = 0;
    return { group: g, tube, curve: cu, material: m, flow(s) { v = s || 0; m.emissiveIntensity = v ? 1.25 : 0; }, tick(dt) { if (v) pulse.offset.x = (pulse.offset.x - v * dt) % 1; }, select(on) { if (on) { m.emissiveMap = null; m.emissive.set('#ff9d00'); m.emissiveIntensity = 0.75; } else { m.emissiveMap = pulse; m.emissive.set('#ffd21f'); m.emissiveIntensity = v ? 1.25 : 0; } m.needsUpdate = true; }, dispose() { tube.geometry.dispose(); m.dispose(); pulse.dispose(); } };
  };
  // brown leather desk mat with a stitched edge, as under the kit in the photos. Top face at y = 0.02
  OFM.deskMat = function (w, d, color) {
    color = color || '#8d5535'; const t = memo(['mat', w, d, color].join(), () => canvasTex(2048, Math.round((2048 * d) / w), (x, W, H) => {
      let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, k = W / w; x.fillStyle = color; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 26; i++) { const a = rnd() * W, b = rnd() * H, r = (0.6 + rnd() * 1.6) * k, q = x.createRadialGradient(a, b, 0, a, b, r), c = rnd() < 0.5 ? '255,205,160' : '50,20,5'; q.addColorStop(0, `rgba(${c},.05)`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.fillRect(a - r, b - r, r * 2, r * 2); }
      for (let i = 0; i < 26000; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(255,220,180,.045)' : 'rgba(50,20,5,.05)'; x.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 1.6, 1 + rnd() * 1.6); }
      x.strokeStyle = 'rgba(236,200,160,.7)'; x.lineWidth = Math.max(1.5, 0.014 * k); x.setLineDash([0.07 * k, 0.045 * k]); rr(x, 0.12 * k, 0.12 * k, W - 0.24 * k, H - 0.24 * k, 0.16 * k); x.stroke();
    }));
    return ghost(mesh(slab(w, 0.02, d, 0.24, 0.006, 6, 1), std('#fff', 0.7, 0, { map: t }), 0, 0.01, 0, null, false));
  };
  /* Open box with one tray per kind of part. list: [{ k: 'led', color: 'red', name: 'Red LED' }, ...]
     returns { group, w, d, h, cells: [{ ...item, x, z, w, d }] }. Origin: middle of its bottom, labels on the front (+z) */
  OFM.partsBox = function (list) {
    const cw = 0.31, D = 0.5, H = 0.14, t = 0.022, W = list.length * cw + t, g = new THREE.Group(), P = [], S = [], M = [], steel = '#cfd4dc', cells = [];
    const pose = (x, y, z, a, b, c) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(a, b, c)), V(1, 1, 1)), put = (to, m, geo, color, x, y, z, rot) => to.push({ geo, color, m: m.clone().multiply(part(geo, color, x, y, z, rot).m) });
    P.push(part(slab(W + 0.03, 0.03, D + 0.03, 0.05, 0.01, 4, 2), WHITE, 0, 0.015, 0), part(rbox(W, H, t, 0.009, 1), WHITE, 0, H / 2 + 0.01, -D / 2 + t / 2), part(rbox(W, 0.1, t, 0.009, 1), WHITE, 0, 0.06, D / 2 - t / 2), part(rbox(W, 0.016, 0.16, 0.006, 1), WHITE, 0, 0.058, D / 2 + 0.056, [0.66, 0, 0]));
    for (let i = 0; i <= list.length; i++) P.push(part(rbox(t, i % list.length ? 0.1 : H, D, 0.009, 1), WHITE, -W / 2 + t / 2 + i * cw, i % list.length ? 0.06 : H / 2 + 0.01, 0));
    const bulb = lathe([[0, 0], [0.071, 0], [0.075, 0.008], [0.075, 0.026], [0.064, 0.032], [0.063, 0.1], [0.057, 0.131], [0.043, 0.154], [0.022, 0.166], [0, 0.169]], 14), leg = rod(0.0075, 0.0075, 0.15, 6);
    list.forEach((c, i) => {
      const x = -W / 2 + t + cw / 2 - t / 2 + i * cw, tint = c.k === 'led' ? mix((LEDC[c.color] || LEDC.red)[0], '#ffffff', c.color === 'white' ? 0 : 0.62) : c.k === 'resistor' ? '#f6e3c0' : c.k === 'buzzer' ? '#d9deea' : '#ffe9b0'; cells.push(Object.assign({}, c, { x, z: 0, w: cw - t, d: D - 2 * t }));
      P.push(part(rbox(cw - t, 0.01, D - 2 * t, 0.004, 1), c.k === 'led' && c.color === 'white' ? '#b9c6de' : tint, x, 0.034, 0));
      if (c.k === 'led') for (const [dx, y, z, a] of [[0.0, 0.112, -0.15, 0.25], [0.03, 0.112, 0.0, -0.3], [-0.02, 0.112, 0.15, 0.12], [0.02, 0.2, -0.075, 1.2]]) { const m = pose(x + dx, y, z, 0, a, PI / 2); put(S, m, bulb, (LEDC[c.color] || LEDC.red)[0], 0, -0.03, 0); for (const e of [-0.02, 0.02]) put(M, m, leg, steel, e, -0.1, 0); }
      else if (c.k === 'resistor') for (const [dx, y, z, a] of [[0, 0.07, -0.16, 0.1], [0.01, 0.07, -0.06, -0.2], [-0.01, 0.07, 0.05, 0.16], [0, 0.07, 0.15, -0.08], [0, 0.125, -0.01, 0.9]]) { const m = pose(x + dx, y, z, 0, a, PI / 2); put(S, m, lathe([[0, -0.075], [0.022, -0.075], [0.031, -0.064], [0.031, -0.04], [0.025, -0.03], [0.025, 0.03], [0.031, 0.04], [0.031, 0.064], [0.022, 0.075], [0, 0.075]], 12), '#e6cd9d', 0, 0, 0); for (const [q, col, r] of [[-0.053, '#f08a24', 0.0318], [-0.018, '#f08a24', 0.0258], [0.008, '#7a4a22', 0.0258], [0.053, '#c9a227', 0.0318]]) put(S, m, rod(r, r, 0.012, 12), col, 0, q, 0); for (const e of [-1, 1]) put(M, m, rod(0.007, 0.007, 0.05, 6), steel, 0, e * 0.1, 0); }
      else if (c.k === 'buzzer') for (const [dx, z] of [[0, -0.115], [0.01, 0.12]]) { const m = pose(x + dx, 0.04, z, 0, 0.4 + z, 0); put(S, m, lathe([[0, 0], [0.105, 0], [0.112, 0.01], [0.112, 0.13], [0.1, 0.146], [0.032, 0.148], [0.026, 0.135], [0, 0.135]], 22), '#22252b', 0, 0, 0); put(S, m, cube1('plus', 0.034, 0.003, 0.009), '#ffffff', -0.068, 0.1485, 0); put(S, m, cube1('plus', 0.034, 0.003, 0.009), '#ffffff', -0.068, 0.1485, 0, [0, PI / 2, 0]); }
      else for (const [dx, z, a] of [[0, -0.12, 0.12], [0.01, 0.115, -0.1]]) { const m = pose(x + dx, 0.04, z, 0, a, 0); put(S, m, rbox(0.2, 0.075, 0.2, 0.014, 1), '#22252b', 0, 0.04, 0); put(M, m, slab(0.196, 0.012, 0.196, 0.016, 0.004, 3, 1), '#c9ced6', 0, 0.082, 0); put(S, m, puck(0.066, 0.06, 0.018, 18), PAL.sun, 0, 0.115, 0); }
    });
    mesh(merge(P), VC.soft, 0, 0, 0, g); mesh(merge(S), VC.plastic, 0, 0, 0, g); mesh(merge(M), VC.metal, 0, 0, 0, g);
    const k = 220, l = mesh(new THREE.PlaneGeometry(W - 0.02, 0.13), std('#fff', 0.7, 0, { map: canvasTex(list.length * k, Math.round((list.length * k * 0.13) / (W - 0.02)), (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; list.forEach((c, i) => { x.fillStyle = '#d5dbe6'; if (i) x.fillRect(i * k - 1, 12, 3, h - 24); x.fillStyle = '#2b3242'; let f = 44; x.font = FONT(700, f); while (x.measureText(c.name).width > k - 16) x.font = FONT(700, (f -= 2)); x.fillText(c.name, (i + 0.5) * k, h / 2 + 2); }); }) }), 0, 0.0655, D / 2 + 0.0615, g, false); l.rotation.x = -PI / 2 + 0.66;
    return { group: g, w: W, d: D, h: H, cells };
  };
  // a little cloud of smoke at pos (in the space of parent); needs a tween function: tween(seconds, k => {}, done), e.g. K.fx
  OFM.smoke = function (parent, pos, tween) {
    for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softGlow(), color: i % 2 ? '#6b6f78' : '#9aa0ab', transparent: true, opacity: 0, depthWrite: false })), a = i * 2.4, r = 0.03 + (i % 3) * 0.02; ghost(s); parent.add(s); tween(1.5 + i * 0.16, (k) => { const q = Math.max(0, k * 1.25 - i * 0.03); s.position.set(pos.x + Math.cos(a) * r * (1 + q * 2.5), pos.y + q * 0.62, pos.z + Math.sin(a) * r * (1 + q * 2.5)); s.scale.setScalar(0.1 + q * 0.34); s.material.opacity = 0.6 * Math.sin(Math.min(1, q) * PI); }, () => { parent.remove(s); s.material.dispose(); }); }
  };

  /* =====================================================================
     SoCo LAB DROP-INS – same signatures and return values as core.js
     Call OFM.installSoCo(K) after core.js and before K.start().
     options: { only: ['makePerson', ...], soften: true (rounded K.box and K.cyl for every activity) }
     ===================================================================== */
  OFM.installSoCo = function (K, o) {
    o = o || {}; const old = {}, want = (n) => !o.only || o.only.includes(n), set = (n, f) => { if (want(n)) { old[n] = K[n]; K[n] = f; } };

    if (o.soften !== false) {
      set('box', (w, h, d, c, x, y, z, p) => K.mesh(OFM.softBox(w, h, d), c, x, y, z, p));
      set('cyl', (r1, r2, h, c, x, y, z, p, s) => K.mesh(c && c.isMaterial && c.map ? new THREE.CylinderGeometry(r1, r2, h, s || 24) : OFM.softCyl(r1, r2, h, s), c, x, y, z, p));
    }
    set('makePerson', function (p, q) { const g = OFM.person(q); if (p) p.add(g); return g; });
    set('makeCar', function (p, col) { const c = OFM.car(col); if (p) p.add(c.g); return c; });
    set('makeLED', function (color, x, z, p) {
      const l = OFM.led(color), g = l.group; g.position.set(x, 0.1, z); p.add(g); const gl = K.glow(color === '#fff6d8' ? '#ffffff' : color, 0.9, g, 0, 0.36, 0);
      const r = { g, on: false, set(v) { r.on = !!v; l.set(v); gl.visible = !!v; } }; return r;
    });

    set('makeSoCo', function (p, opt) {
      opt = opt || {}; const g = group(opt.x || 0, 0, opt.z || 0, p), S = K.scene, P1 = [], P2 = [], P3 = [], P = [], M = [];
      for (let i = 0; i < 6; i++) P1.push(V(-1.3, 0.36, -0.55 + i * 0.22)); for (let i = 0; i < 5; i++) P2.push(V(-0.48 + i * 0.24, 0.36, -0.82)); for (let i = 0; i < 4; i++) P3.push(V(1.3, 0.36, -0.33 + i * 0.22));
      // the real white controller. Its headers sit on the sides here, exactly where the activities plug their wires in
      const c = OFM.socoController({ breadboard: false, slits: false }); c.group.scale.setScalar(0.96); c.group.position.z = -0.08; g.add(c.group); c.led(3, true); c.show('RUN ▶', 'SoCo');
      const strip = (list, along) => { const a = list[0], b = list[list.length - 1], len = (along === 'z' ? b.z - a.z : b.x - a.x) + 0.2, w = along === 'z' ? [0.15, len] : [len, 0.15]; P.push(part(rbox(w[0], 0.24, w[1], 0.03, 2), WHITE, (a.x + b.x) / 2, 0.2, (a.z + b.z) / 2), part(rbox(w[0] - 0.05, 0.03, w[1] - 0.05, 0.01, 1), '#1b1d23', (a.x + b.x) / 2, 0.318, (a.z + b.z) / 2)); list.forEach((v) => M.push(part(cube1('pin', 0.045, 0.08, 0.045), '#f0c040', v.x, 0.35, v.z))); };
      strip(P1, 'z'); strip(P2, 'x'); strip(P3, 'z');
      const bb = OFM.breadboard(2.9, 0.1, 0.72); bb.position.z = -1.95; g.add(bb); // output bank on a breadboard
      const leds = { red: K.makeLED('#ff3b30', -1.0, -1.95, g), green: K.makeLED('#22c55e', -0.55, -1.95, g), white: K.makeLED('#fff6d8', -0.1, -1.95, g) };
      P.push(part(lathe([[0, 0.1], [0.17, 0.1], [0.175, 0.115], [0.175, 0.275], [0.16, 0.297], [0.06, 0.3], [0.045, 0.28], [0, 0.28]], 24), '#22252b', 0.55, 0, -1.95)); M.push(part(donut(0.055, 0.009, 5, 16), '#d5d9e0', 0.55, 0.3, -1.95, [PI / 2, 0, 0]));
      const Wr = {}, cols = { red: '#ff3b30', green: '#22c55e', white: '#f4f4f0' }; let i = 0;
      for (const k of ['red', 'green', 'white']) { const lp = leds[k].g.position; Wr[k] = K.wire(K.arc(V(lp.x, 0.2, lp.z), P2[i], 0.25), cols[k], g); i++; }
      Wr.buzz = K.wire(K.arc(V(0.55, 0.3, -1.95), P2[3], 0.25), '#ff7aa8', g);
      const mo = group(2.5, 0, 0.35, g), fan = group(0, 0.55, 0.34, mo); // fan motor with a finger guard
      const F = memo('fan', () => {
        const bl = cut('blade', (s) => { s.moveTo(-0.035, 0.05); s.bezierCurveTo(-0.13, 0.18, -0.12, 0.4, 0.0, 0.42); s.bezierCurveTo(0.14, 0.42, 0.13, 0.2, 0.035, 0.05); s.closePath(); }, 0.012, 0.006), f = [part(lathe([[0, -0.04], [0.075, -0.04], [0.078, 0.02], [0.055, 0.055], [0, 0.068]], 18), '#ffffff', 0, 0, 0, [PI / 2, 0, 0])];
        for (let j = 0; j < 3; j++) f.push({ geo: bl, color: [PAL.sky, PAL.coral, PAL.mint][j], m: new THREE.Matrix4().makeRotationZ((j * TAU) / 3).multiply(new THREE.Matrix4().makeRotationY(0.42)) });
        const b = [part(rbox(0.52, 0.12, 0.42, 0.05, 2), '#ffc928', 0, 0.06, 0), part(rbox(0.16, 0.42, 0.16, 0.05, 2), '#ffc928', 0, 0.28, 0)], m = [part(puck(0.125, 0.26, 0.03, 22), '#d5d9e0', 0, 0.55, 0.03, [PI / 2, 0, 0]), part(rod(0.02, 0.02, 0.2, 8), '#9aa3b2', 0, 0.55, 0.23, [PI / 2, 0, 0]), part(donut(0.47, 0.012, 6, 40), '#d5d9e0', 0, 0.55, 0.3)];
        for (let j = 0; j < 3; j++) { const a = PI / 2 + (j * TAU) / 3; m.push(part(rod(0.009, 0.009, 0.36, 6), '#d5d9e0', Math.cos(a) * 0.29, 0.55 + Math.sin(a) * 0.29, 0.2, [0, 0, a - PI / 2])); }
        return { f: merge(f), b: merge(b), m: merge(m) };
      });
      mesh(F.f, VC.plastic, 0, 0, 0, fan); mesh(F.b, VC.plastic, 0, 0, 0, mo); mesh(F.m, VC.metal, 0, 0, 0, mo); Wr.motor = K.wire(K.arc(V(2.3, 0.3, 0.35), P3[1], 0.3), '#ff8a3d', g);
      K.tag('Inputs P5 P6 P9', -1.3, 0.85, 0.95, g, { k: 0.24 }); K.tag('Outputs P0-P4', 0, 0.85, -0.6, g, { k: 0.24 }); K.tag('Motors M1 M2', 1.3, 0.85, 0.75, g, { k: 0.24 });
      const pin = { red: 'P0', green: 'P1', white: 'P2' }; // book names of OP1, OP2, OP3 on the version 1 controller
      const r = {
        g, P1, P2, P3, leds, wires: Wr, fanSpeed: 0, controller: c,
        led(q, v) { if (q === 'all') { ['red', 'green', 'white'].forEach((k) => r.led(k, v)); return; } if (!leds[q]) return; if (leds[q].on !== !!v) c.show(pin[q] + ' = ' + (v ? 1 : 0), q + ' LED'); leds[q].set(v); K.flash(Wr[q]); },
        allOff() { ['red', 'green', 'white'].forEach((k) => leds[k].set(false)); r.motor(0); c.show('RUN ▶', 'SoCo'); },
        buzz(kind) { K.flash(Wr.buzz); c.show('P3 = 1', 'buzzer'); const wp = g.localToWorld(V(0.55, 0.35, -1.95)), n = kind === 'triple' ? 3 : 1, d = kind === 'long' ? 0.6 : 0.12; for (let j = 0; j < n; j++) setTimeout(() => { K.beep(1200, d); K.ring(S, wp, '#ff7aa8', 0.8, 0.6, 'z'); }, j * 220); },
        motor(sp) { const v = sp || 0; if (v !== r.fanSpeed) c.show(v ? 'M1 ▶' : 'M1 ■', v ? 'motor on' : 'motor off'); r.fanSpeed = v; if (v) K.flash(Wr.motor, 600); },
        update(dt) { fan.rotation.z -= r.fanSpeed * dt * 22; },
        world(v) { return g.localToWorld(v.clone()); },
      };
      if (opt.rail) {
        mesh(slab(4.7, 0.14, 0.78, 0.09, 0.03), MAT.soft(WHITE), 0, 0.07, 1.78, g); K.tag('Slot rail (10 slots)', 0, 0.55, 2.35, g, { k: 0.22 });
        for (let j = 0; j < 10; j++) { const x = -2.07 + j * 0.46; P.push(part(slab(0.4, 0.02, 0.6, 0.05, 0.006, 3, 1), '#c3cad6', x, 0.15, 1.78)); for (const e of [-1, 1]) M.push(part(cube1('pad', 0.06, 0.006, 0.03), '#f0c040', x + e * 0.08, 0.1595, 1.54)); }
        r.slotPos = (j) => V(-2.07 + j * 0.46, 0.16, 1.78); const u = OFM.cable([[0, 0.12, 0.6], [0, 0.1, 0.8], [0, 0.09, 1.15], [0, 0.09, 1.36]], { plugs: [true, true], r: 0.03 }); g.add(u);
      }
      mesh(merge(P), VC.soft, 0, 0, 0, g); mesh(merge(M), VC.metal, 0, 0, 0, g); return r;
    });

    set('makeAI', function (p, opt) {
      const { x = 0, z = 0, w = 2.4, d = 1.8, col = '#2456c9', name = 'AI', mic = true, spk = true } = opt || {};
      const g = group(x, 0, z, p), P = [], M = [], cx = -w * 0.15, nx = w * 0.18, nz = -d * 0.2, rz = d * 0.25, R = [];
      for (let i = 0; i < 6; i++) R.push([cx + 0.4, -0.25 + i * 0.09, nx, nz - 0.18 + i * 0.07], [cx + 0.4, 0.1 + i * 0.05, nx, rz - 0.1 + i * 0.04], [cx - 0.4, -0.25 + i * 0.1, -w / 2 + 0.1, -0.45 + i * 0.18]);
      board(w, d, col, 23, R, g); chip(0.76, cx, 0, P, M, 11); K.topLabel(name, 0.64, 0.64, cx, 0.2225, 0, g, { h: 256, fs: 64 });
      const npuMat = std('#4b2fa8', 0.35, 0, { emissive: new THREE.Color('#9b7bff'), emissiveIntensity: 0 }), npu = mesh(rbox(0.5, 0.08, 0.5, 0.025, 2), npuMat, nx, 0.16, nz, g); K.topLabel('NPU', 0.4, 0.4, nx, 0.2025, nz, g, { bg: '#4b2fa8', h: 256, fs: 90 });
      M.push(part(donut(0.38, 0.012, 4, 4), '#f0c040', nx, 0.128, nz, [PI / 2, 0, PI / 4])); // gold frame round the NPU
      for (const e of [-1, 1]) P.push(part(rbox(0.23, 0.06, 0.3, 0.012, 1), '#22252b', nx + e * 0.13, 0.15, rz));
      const n = Math.floor((w - 0.9) / 0.13); for (let i = 0; i < n; i++) { const px = -w / 2 + 0.45 + i * 0.13; P.push(part(rbox(0.125, 0.1, 0.16, 0.015, 1), '#1b1d23', px, 0.17, -d / 2 + 0.13)); M.push(part(cube1('pin2', 0.035, 0.1, 0.035), '#f0c040', px, 0.25, -d / 2 + 0.13)); }
      usb(-w / 2 + 0.12, -d * 0.12, -PI / 2, M, P); for (let i = 0; i < 4; i++) smd(w / 2 - 0.13, -0.05 + i * 0.13 - d * 0.12, i % 2 ? '#c9a27a' : '#2b2f38', P, M);
      const r = { g, npuMesh: npu, chip: V(cx, 0.2, 0), npu: V(nx, 0.2, nz), edge: V(w / 2, 0.14, 0) };
      if (mic) { M.push(part(puck(0.085, 0.07, 0.015, 18), '#d5d9e0', w * 0.35, 0.155, d * 0.32)); P.push(part(rod(0.035, 0.035, 0.006, 10), '#15171c', w * 0.35, 0.192, d * 0.32)); r.mic = V(w * 0.35, 0.2, d * 0.32); }
      if (spk) { P.push(part(lathe([[0, 0.12], [0.2, 0.12], [0.205, 0.13], [0.205, 0.19], [0.19, 0.205], [0.165, 0.2], [0.07, 0.165], [0, 0.165]], 24), '#30343d', -w * 0.35, 0, d * 0.3), part(ball(0.065, 12, 6), '#8a92a2', -w * 0.35, 0.165, d * 0.3, null, [1, 0.5, 1])); r.spk = V(-w * 0.35, 0.22, d * 0.3); }
      mesh(merge(P), VC.plastic, 0, 0, 0, g); mesh(merge(M), VC.metal, 0, 0, 0, g);
      r.think = (ms) => { npuMat.emissiveIntensity = 1.2; clearTimeout(r._t); r._t = setTimeout(() => (npuMat.emissiveIntensity = 0), ms || 600); }; r.world = (v) => g.localToWorld(v.clone()); return r;
    });

    set('makeCam', function (p, stereo) {
      const g = group(0, 0, 0, p); mesh(lathe([[0, 0], [0.26, 0], [0.27, 0.015], [0.26, 0.04], [0.12, 0.062], [0.055, 0.1], [0, 0.1]], 28), MAT.plastic('#30343d'), 0, 0, 0, g);
      const pole = mesh(rod(0.032, 0.032, 1, 14), MAT.metal('#c3c9d4'), 0, 0.5, 0, g), head = group(0, 1, 0, g), W = stereo ? 1.0 : 0.42, lens = [];
      const P = [part(rbox(W, 0.25, 0.24, 0.075, 3), '#f4f5f8', 0, 0, 0), part(slab(W - 0.05, 0.02, 0.2, 0.09, 0.008, 5, 1), '#22252b', 0, 0, 0.115, [PI / 2, 0, 0]), part(ball(0.05, 10, 7), '#30343d', 0, -0.14, 0), part(ball(0.011, 7, 5), '#ff4d43', W / 2 - (stereo ? 0.5 : 0.055), 0.068, 0.126)], M = [];
      const glass = MAT.gloss('#16264d', { roughness: 0.06, clearcoat: 1, emissive: '#1e5eff', emissiveIntensity: 0.25 });
      for (const lx of stereo ? [-0.32, 0.32] : [0]) { P.push(part(lathe([[0.062, 0], [0.095, 0], [0.095, 0.075], [0.086, 0.09], [0.07, 0.09], [0.058, 0.05]], 24), '#1b1d23', lx, 0, 0.115, [PI / 2, 0, 0])); M.push(part(donut(0.083, 0.007, 6, 24), '#d5d9e0', lx, 0, 0.2)); mesh(ball(0.064, 18, 12), glass, lx, 0, 0.158, head, false).scale.z = 0.55; P.push(part(ball(0.012, 6, 5), '#ffffff', lx - 0.02, 0.022, 0.19)); lens.push(V(lx, 0, 0.22)); }
      mesh(merge(P), VC.plastic, 0, 0, 0, head); mesh(merge(M), VC.metal, 0, 0, 0, head);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.4, 4, 1, true), new THREE.MeshBasicMaterial({ color: '#5aa9ff', transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })); cone.position.z = 1.3; cone.rotation.x = -PI / 2; cone.rotation.y = PI / 4; cone.visible = false; head.add(cone);
      return { g, head, lens, cone, set(x, z, h, t) { g.position.set(x, 0, z); pole.scale.y = h; pole.position.y = h / 2; head.position.y = h; g.updateMatrixWorld(true); head.lookAt(V(t[0], t[1], t[2])); }, look(on) { cone.visible = !!on; }, lensWorld(i) { return head.localToWorld(lens[i || 0].clone()); } };
    });
    return { uninstall() { Object.assign(K, old); } };
  };

  /* =====================================================================
     fufu
     ===================================================================== */
  const CREAM = PAL.cream, KEYC = '#fffaf0';
  // Built from the films in outsidefrog-site/public/media/fufu. Sizes and key places are those of the fufu lab.
  // Lamps and keys glow by themselves: set material.emissive and emissiveIntensity as before, the light around them follows.
  const FU = (OFM.fufu = { keypadTop: 0.34, cupHeight: 0.56, cupFloor: 0.07, consoleTop: -1.9, seat: (size) => 0.074 + (size || 0.66) / 2 }), INKY = '#5d5647', DIP = '#e9e1cd';
  const learner = (OFM.learnerColors = [PAL.coral, PAL.sky, PAL.sun, PAL.mint]);

  // a block with soft edges and hollows in its flat top, as a list of parts. hollows: [{ x, z, w, d, r, depth, floor (colour) }], w = d = 2r makes a round one
  function hollowed(w, h, d, r, b, hollows, color, cs) {
    cs = cs || 8; const bs = 4, hb = 0.015, T = h / 2, out = [], rs = [], N = 4 * (cs + 1);
    const ring = (W, D, R, X, Z) => Array.from({ length: N }, (_, n) => { const q = Math.floor(n / (cs + 1)), a = ((q + (n % (cs + 1)) / cs) * PI) / 2; return new THREE.Vector2(X + (q === 0 || q === 3 ? 1 : -1) * (W / 2 - R) + Math.cos(a) * R, Z + (q < 2 ? 1 : -1) * (D / 2 - R) + Math.sin(a) * R); });
    for (const e of [-1, 1]) { const bb = e < 0 ? Math.min(b, 0.05) : b; for (let i = 0; i <= bs; i++) { const f = ((e < 0 ? -1 + i / bs : i / bs) * PI) / 2, t = bb - bb * Math.cos(f); rs.push({ w: w - 2 * t, d: d - 2 * t, r: r - t, y: e * (T - bb) + bb * Math.sin(f), o: Math.cos(f), u: Math.sin(f) }); } }
    out.push(part(loft(rs, cs, true, false, w, d), color, 0, 0, 0));
    const lap = 0.003, outer = ring(w - 2 * b + lap, d - 2 * b + lap, r - b + lap / 2, 0, 0), hole = (q, e, k) => ring(q.w + 2 * hb - lap + e, q.d + 2 * hb - lap + e, q.r + hb - lap / 2, (q.x || 0) + k * 0.00007, (q.z || 0) + k * 0.00031), holes = hollows.map((q) => hole(q, 0, 0)), all = outer.concat(...holes), pos = [], nor = [], idx = []; // the top overlaps the soft edges a little: no gaps
    all.forEach((p) => { pos.push(p.x, T, p.y); nor.push(0, 1, 0); });
    THREE.ShapeUtils.triangulateShape(outer.slice(), hollows.map((q, k) => hole(q, 0.0008, k + 1))).forEach(([i, j, k]) => { const p = all[i], q = all[j], s = all[k]; if ((q.y - p.y) * (s.x - p.x) - (q.x - p.x) * (s.y - p.y) > 0) idx.push(i, j, k); else idx.push(i, k, j); });
    const top = new THREE.BufferGeometry(); top.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); top.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); top.setIndex(idx); out.push(part(top, color, 0, 0, 0));
    for (const q of hollows) {
      const x = q.x || 0, z = q.z || 0, g = []; for (let i = 0; i <= 3; i++) { const f = ((1 - i / 3) * PI) / 2, t = hb - hb * Math.cos(f); g.push({ w: q.w + 2 * t, d: q.d + 2 * t, r: q.r + t, y: T - hb + hb * Math.sin(f), o: -Math.cos(f), u: Math.sin(f), x, z }); }
      const low = { w: q.w, d: q.d, r: q.r, y: T - q.depth, o: -1, u: 0, x, z }; g.push(low); out.push(part(loft(g, cs, false, false, w, d), q.wall || color, 0, 0, 0), part(loft([low], cs, false, true, w, d), q.floor || DIP, 0, 0, 0));
    }
    return out;
  }
  // a raised plate of any outline (drawn as a THREE.Shape in x and z) with a soft top edge
  function plaque(key, draw, n, h, b) {
    return memo(['pq', key, n, h, b].join(), () => {
      const s = new THREE.Shape(); draw(s); let p = s.getSpacedPoints(n); p.pop(); if (THREE.ShapeUtils.isClockWise(p)) p.reverse(); const N = p.length, c = p.map((q, i) => { const a = p[(i + N - 1) % N], e = p[(i + 1) % N], l = Math.hypot(e.x - a.x, e.y - a.y) || 1; return { x: q.x, z: q.y, nx: (e.y - a.y) / l, nz: -(e.x - a.x) / l }; });
      const rs = [{ t: 0, y: -h / 2, o: 1, u: 0 }]; for (let i = 0; i <= 4; i++) { const f = ((i / 4) * PI) / 2; rs.push({ t: b - b * Math.cos(f), y: h / 2 - b + b * Math.sin(f), o: Math.cos(f), u: Math.sin(f) }); }
      return shell(rs, N, (i, R) => { const q = c[i]; return [q.x - q.nx * R.t, R.y, q.z - q.nz * R.t, q.nx * R.o, R.u, q.nz * R.o]; }, false, true, 1, 1);
    });
  }
  const glowBox = () => memo('glowbox', () => canvasTex(128, 128, (x) => { x.shadowColor = '#fff'; x.shadowBlur = 22; x.shadowOffsetX = 200; x.fillStyle = '#fff'; for (let i = 0; i < 2; i++) { rr(x, 30 - 200, 30, 68, 68, 20); x.fill(); } }));
  // light in the plastic around a lamp or key. It follows the lamp's own emissive colour, so the lab's code only sets that. tint: the key itself takes the colour, too
  function aura(lamp, w, d, y, p, o) {
    o = o || {}; const q = lamp.material, m = new THREE.MeshBasicMaterial({ map: o.box ? glowBox() : softGlow(), transparent: true, opacity: 0, depthWrite: false }), a = ghost(new THREE.Mesh(memo('plane1', () => new THREE.PlaneGeometry(1, 1)), m)), base = q.color.clone();
    if (!o.up) a.rotation.x = -PI / 2; a.scale.set(w, d, 1); a.position.set(o.x == null ? lamp.position.x : o.x, y, o.z == null ? lamp.position.z : o.z); a.visible = false; a.renderOrder = 2; p.add(a);
    lamp.onBeforeRender = () => { const e = q.emissive, k = e.r + e.g + e.b > 0.02 ? Math.min(1, q.emissiveIntensity * (o.gain || 1)) : 0; a.visible = k > 0.01; if (a.visible) { m.color.copy(e); m.opacity = k; } if (o.tint) q.color.copy(base).lerp(e, k * o.tint); };
    return a;
  }
  const vcMat = (o) => std('#fff', 0.42, 0, Object.assign({ vertexColors: true, emissive: 0x000000 }, o || {})), lampMat = (c) => std(c || '#d8d0bd', 0.3, 0, { emissive: 0x000000 });

  /* CONSOLE, lying flat: 4.9 x 0.36 x 3.6, screen 4.2 x 2.625 at z = -0.24. The lower edge is at z = 1.7 as before, the upper edge at -1.9 (even frame, as on the real one).
     { screenTexture, label: true } -> { group, screen, lights[4] } */
  OFM.fufuConsole = function (o) {
    o = o || {}; const g = new THREE.Group(), T = 0.18;
    const body = mesh(memo('fcon', () => {
      const p = hollowed(4.9, 0.36, 3.6, 0.44, 0.11, [{ x: 0, z: -0.14, w: 4.3, d: 2.725, r: 0.07, depth: 0.05, floor: '#11141b', wall: '#e6ddc8' }, ...[0, 1, 2, 3].map((k) => ({ x: -0.6 + k * 0.4, z: 1.52, w: 0.15, d: 0.15, r: 0.075, depth: 0.02, floor: DIP }))], CREAM, 9);
      for (const z of [-0.35, 0.35]) p.push(part(rbox(0.03, 0.09, 0.27, 0.03, 2), '#2b2f38', -2.443, 0, z)); // two USB-C sockets on the left side
      return merge(p);
    }), VC.plastic, 0, 0, -0.1, g);
    const screen = new THREE.Mesh(memo('fscr', () => new THREE.PlaneGeometry(4.2, 2.625)), new THREE.MeshBasicMaterial({ map: o.screenTexture || null, color: o.screenTexture ? '#fff' : '#f3f2ee' })); screen.rotation.x = -PI / 2; screen.position.set(0, T - 0.038, -0.24); g.add(screen);
    const glare = ghost(flat((x, p) => { const k = x.createLinearGradient(0, 0, p, p); k.addColorStop(0, 'rgba(255,255,255,.13)'); k.addColorStop(0.3, 'rgba(255,255,255,.04)'); k.addColorStop(0.31, 'rgba(255,255,255,0)'); x.fillStyle = k; x.fillRect(0, 0, p, p); }, 1, 1, 256)); glare.scale.set(4.2, 2.625, 1); glare.position.set(0, T - 0.032, -0.24); g.add(glare);
    const lights = [0, 1, 2, 3].map((k) => { const x = -0.6 + k * 0.4, l = mesh(memo('flight', () => lathe([[0.056, 0], [0.056, 0.01], [0.044, 0.022], [0.022, 0.029], [0, 0.031]], 24)), lampMat(), x, T - 0.019, 1.42, g, false); aura(l, 0.48, 0.48, T + 0.004, g, { gain: 1.5 }); return l; });
    if (o.label !== false) { const d = ghost(flat((x, p) => { x.font = `800 ${p * 0.4}px Inter, Nunito, Arial, sans-serif`; x.textBaseline = 'middle'; x.textAlign = 'right'; x.fillStyle = '#4a463c'; x.fillText('fu', p / 2, p / 2); x.textAlign = 'left'; x.fillStyle = '#2f6bf5'; x.fillText('fu', p / 2, p / 2); }, 0.72, 0.72, 256)); d.position.set(1.8, T + 0.004, 1.42); g.add(d); }
    return { group: g, body, screen, lights };
  };

  /* KEYPAD: 2.3 x 0.34 x 2.15, origin on the desk. Keys: up down left right ok back listen power opt0..opt3.
     keys[name] is a Group with userData { click: 'key', key, y0, travel }, children[0] is the key itself (own material).
     -> { group, keys, leds[4], jackAt(k), press(name, 0..1), light(name, colour | null, 0..1) }   { accent: true } gives a blue OK key */
  OFM.keypad = function (o) {
    o = o || {}; const g = new THREE.Group(), KT = FU.keypadTop, keys = {}, CX = -0.45, CZ = -0.17, jackAt = (k) => V(-1.17, KT * 0.55, -0.55 + k * 0.36);
    mesh(memo('kpad', () => {
      const round = (x, z, r, depth) => ({ x, z, w: 2 * r, d: 2 * r, r, depth });
      const p = hollowed(2.3, KT, 2.15, 0.37, 0.075, [{ x: -0.27, z: -0.885, w: 1.42, d: 0.15, r: 0.074, depth: 0.016, floor: '#dfd6bf' }, round(CX, CZ, 0.228, 0.028), round(0.62, -0.33, 0.226, 0.028), round(0.62, 0.2, 0.226, 0.028), round(0.74, -0.79, 0.168, 0.028), { x: 0, z: 0.735, w: 2.08, d: 0.43, r: 0.1, depth: 0.04 }], CREAM, 8).map((q) => { q.m.setPosition(0, KT / 2, 0); return q; });
      for (let k = 0; k < 4; k++) { const j = jackAt(k); p.push(part(donut(0.076, 0.02, 8, 22), learner[k], -1.152, j.y, j.z, [0, PI / 2, 0]), part(rod(0.058, 0.058, 0.03, 16), '#17191f', -1.146, j.y, j.z, [0, 0, PI / 2])); } // earphone sockets, one colour for each learner
      p.push(part(rbox(0.24, 0.085, 0.03, 0.03, 2), '#2b2f38', -0.6, KT * 0.5, -1.071)); return merge(p); // USB-C at the back
    }), VC.plastic, 0, 0, 0, g);
    const leds = [0, 1, 2, 3].map((k) => { const l = mesh(memo('kled', () => lathe([[0.03, 0], [0.03, 0.004], [0.018, 0.012], [0, 0.014]], 14)), lampMat('#5a5244'), -0.885 + k * 0.3, KT - 0.009, -0.885, g, false); aura(l, 0.34, 0.34, KT + 0.003, g, { gain: 1.1 }); return l; });
    // h: how far the key stands out of the lid, sink: how deep its hollow is
    const add = (n, geo, x, z, h, sink, glow, icon) => {
      const k = group(x, KT - sink + (h + sink) / 2, z, g), m = mesh(geo, vcMat(), 0, 0, 0, k); k.userData = { click: 'key', key: n, y0: k.position.y, travel: 0.06 }; if (icon) { icon.position.y = (h + sink) / 2 + 0.003; k.add(ghost(icon)); } aura(m, glow[0], glow[1], KT + 0.004, g, { x, z, gain: 2.2, tint: n === 'power' ? 0 : 0.6, box: glow[2] }); keys[n] = k; return k;
    };
    // arrow keys: raised triangles whose base follows the round OK key, with a smaller triangle on top, as on the real one
    const A = 0.388, arrow = (w, tip, base, r, sag) => (s) => { // tip up (-z), base below; every corner is a real arc of radius r, the base bows inwards by sag
      const P = [[0, tip], [w, base], [-w, base]], dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
      P.forEach((p, i) => { const u = dir(p, P[(i + 2) % 3]), v = dir(p, P[(i + 1) % 3]), half = Math.acos(u[0] * v[0] + u[1] * v[1]) / 2, t = r / Math.tan(half), m = dir([0, 0], [u[0] + v[0], u[1] + v[1]]), c = [p[0] + (m[0] * r) / Math.sin(half), p[1] + (m[1] * r) / Math.sin(half)], a = [p[0] + u[0] * t, p[1] + u[1] * t], e = [p[0] + v[0] * t, p[1] + v[1] * t], a0 = Math.atan2(a[1] - c[1], a[0] - c[0]); let da = Math.atan2(e[1] - c[1], e[0] - c[0]) - a0; while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI;
        if (!i) s.moveTo(a[0], a[1]); else if (i === 2) s.quadraticCurveTo(0, base - 2 * sag, a[0], a[1]); else s.lineTo(a[0], a[1]); for (let k = 1; k <= 8; k++) s.lineTo(c[0] + Math.cos(a0 + (da * k) / 8) * r, c[1] + Math.sin(a0 + (da * k) / 8) * r); });
      s.closePath();
    };
    const H = 0.094; [['up', 0, -1, 0], ['left', -1, 0, PI / 2], ['down', 0, 1, PI], ['right', 1, 0, -PI / 2]].forEach(([n, dx, dz, a]) => { const k = add(n, memo('karr' + n, () => merge([part(plaque('arr', arrow(0.248, -0.2, 0.124, 0.048, 0.016), 120, H, 0.028), KEYC, 0, 0, 0, [0, a, 0]), part(plaque('arr2', arrow(0.1, -0.084, 0.052, 0.015, 0), 60, 0.012, 0.004), INKY, -0.015 * dx, H / 2 + 0.002, -0.015 * dz, [0, a, 0])])), CX + dx * A, CZ + dz * A, H, 0, [0.62, 0.62]); const t = mesh(memo('khit', () => new THREE.BoxGeometry(0.4, 0.02, 0.36)), MAT.soft('#fff'), 0, 0, 0, k, false); t.rotation.y = a; t.visible = false; }); // the unseen plate makes the whole square catch the finger
    const ink = (draw, s, c) => flat((x, p) => { x.strokeStyle = x.fillStyle = c || INKY; x.lineCap = x.lineJoin = 'round'; draw(x, p); }, s, s, 160), dish = (r, h, c) => memo(['kdish', r, h, c].join(), () => merge([part(lathe([[r, 0], [r, h - 0.03], [r - 0.009, h - 0.01], [r - 0.03, h], [r * 0.62, h - 0.004], [r * 0.3, h - 0.012], [0, h - 0.014]], 40), c, 0, -h / 2, 0)])); // round keys have a shallow dish for the fingertip
    add('ok', dish(0.192, 0.133, o.accent ? '#2f6bf5' : KEYC), CX, CZ, 0.105, 0.028, [0.74, 0.74], ink((x, p) => { x.font = `800 ${p * 0.36}px Inter, Nunito, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('OK', p / 2, p / 2 + 3); }, 0.3, o.accent ? '#ffffff' : '#4a4436'));
    add('back', dish(0.19, 0.128, KEYC), 0.62, -0.33, 0.1, 0.028, [0.7, 0.7], ink((x, p) => { x.lineWidth = p * 0.085; x.beginPath(); x.moveTo(p * 0.3, p * 0.4); x.lineTo(p * 0.58, p * 0.4); x.arc(p * 0.58, p * 0.55, p * 0.15, -PI / 2, PI / 2); x.lineTo(p * 0.38, p * 0.7); x.stroke(); x.beginPath(); x.moveTo(p * 0.4, p * 0.24); x.lineTo(p * 0.22, p * 0.4); x.lineTo(p * 0.4, p * 0.56); x.closePath(); x.fill(); }, 0.3));
    add('listen', dish(0.19, 0.128, KEYC), 0.62, 0.2, 0.1, 0.028, [0.7, 0.7], ink((x, p) => { x.fillRect(p * 0.2, p * 0.4, p * 0.13, p * 0.2); x.beginPath(); x.moveTo(p * 0.3, p * 0.41); x.lineTo(p * 0.5, p * 0.25); x.lineTo(p * 0.5, p * 0.75); x.lineTo(p * 0.3, p * 0.59); x.closePath(); x.fill(); x.lineWidth = p * 0.065; for (const r of [0.13, 0.25]) { x.beginPath(); x.arc(p * 0.52, p / 2, p * r, -0.85, 0.85); x.stroke(); } }, 0.3, '#2f6bf5'));
    add('power', dish(0.135, 0.118, '#e0402f'), 0.74, -0.79, 0.09, 0.028, [0.6, 0.6], ink((x, p) => { x.lineWidth = p * 0.1; x.beginPath(); x.arc(p / 2, p * 0.53, p * 0.24, -PI / 2 + 0.7, PI * 1.5 - 0.7); x.stroke(); x.beginPath(); x.moveTo(p / 2, p * 0.2); x.lineTo(p / 2, p * 0.5); x.stroke(); }, 0.22, '#ffffff'));
    for (let k = 0; k < 4; k++) add('opt' + k, memo('kopt' + k, () => { const h = 0.165, p = [part(slab(0.45, h, 0.335, 0.09, 0.036, 6, 4), KEYC, 0, 0, 0)]; for (let d = 0; d <= k; d++) p.push(part(lathe([[0.036, 0], [0.034, 0.012], [0.02, 0.023], [0, 0.026]], 16), '#1d2433', (d - k / 2) * 0.094, h / 2 - 0.001, 0)); return merge(p); }), -0.81 + k * 0.54, 0.735, 0.125, 0.04, [0.78, 0.66, true]); // 1 to 4 raised dots, no letters
    return {
      group: g, keys, leds, jackAt,
      press(n, k) { const q = keys[n]; if (q) q.position.y = q.userData.y0 - q.userData.travel * Math.max(0, Math.min(1, k)); },
      light(n, c, k) { const q = keys[n]; if (!q) return; const m = q.children[0].material; m.emissive.set(c || 0); m.emissiveIntensity = c ? (k == null ? 0.32 : k * 0.45) : 0; },
    };
  };

  /* SLOT: a deep cup with a U-shaped notch on both sides, so neighbours form a channel. The cube sinks in and stands on the grey floor.
     pitch = distance between two slots. Origin on the desk. -> { group, led }   Cube centre when it sits: OFM.fufu.seat(size) */
  OFM.slotCup = function (pitch) {
    const w = (pitch || 1) - 0.035, d = 1, g = new THREE.Group(), geo = memo('cup' + w, () => {
      const hw = Math.min(0.72, w - 0.085), hd = 0.72, H = FU.cupHeight, t = Math.min((w - hw) / 2, (d - hd) / 2), b = Math.min(0.03, t * 0.3), ro = 0.15, ri = 0.07, cs = 6, c = [], deep = 0.21, n0 = 0.105, n1 = 0.2;
      const corner = (q) => { for (let i = 0; i <= cs; i++) { const a = ((q + i / cs) * PI) / 2, x = Math.cos(a), z = Math.sin(a), sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1; c.push([sx * (w / 2 - ro) + x * ro, sz * (d / 2 - ro) + z * ro, sx * (hw / 2 - ri) + x * ri, sz * (hd / 2 - ri) + z * ri, x, z, H]); } };
      const half = [0.27, n1, 0.186, 0.172, 0.158, 0.146, 0.133, 0.119, n0, 0.05], zs = [...half, ...half.slice().reverse().map((z) => -z)], side = (s, list) => list.forEach((z) => { const k = Math.max(0, Math.min(1, (Math.abs(z) - n0) / (n1 - n0))); c.push([(s * w) / 2, z, (s * hw) / 2, z, s, 0, H - deep * (1 - k * k * (3 - 2 * k))]); });
      corner(0); corner(1); side(-1, zs); corner(2); corner(3); side(1, zs.slice().reverse());
      const N = c.length, pos = [], idx = [], ring = (f) => c.forEach((q) => pos.push(...f(q))), arc = [0, 0.33, 0.67, 1].map((k) => [b - b * Math.cos((k * PI) / 2), b * Math.sin((k * PI) / 2)]);
      ring((q) => [q[0] - q[4] * 0.035, 0, q[1] - q[5] * 0.035]); ring((q) => [q[0] - q[4] * 0.008, 0.012, q[1] - q[5] * 0.008]); ring((q) => [q[0], 0.04, q[1]]); ring((q) => [q[0], q[6] - b - 0.03, q[1]]);
      for (const [i, y] of arc) ring((q) => [q[0] - q[4] * i, q[6] - b + y, q[1] - q[5] * i]);
      for (const [i, y] of arc.slice().reverse()) ring((q) => [q[2] + q[4] * i, q[6] - b + y, q[3] + q[5] * i]);
      ring((q) => [q[2], q[6] - b - 0.03, q[3]]); ring((q) => [q[2], FU.cupFloor - 0.01, q[3]]);
      for (let j = 0; j < pos.length / 3 / N - 1; j++) for (let i = 0; i < N; i++) { const k = (i + 1) % N, A = j * N + i, B = j * N + k; idx.push(A, A + N, B, B, A + N, B + N); }
      const cup = new THREE.BufferGeometry(); cup.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cup.setIndex(idx); cup.computeVertexNormals();
      const p = [part(cup, CREAM, 0, 0, 0), part(slab(hw + 0.02, 0.02, hd + 0.02, 0.08, 0.004, 5, 1), '#cdd6d6', 0, FU.cupFloor - 0.01, 0), part(slab(0.44, 0.012, 0.074, 0.036, 0.004, 5, 1), '#b9ae96', 0, 0.14, d / 2 + 0.001, [PI / 2, 0, 0])];
      for (const e of [-1, 1]) for (const s of [-1, 1]) p.push(part(cube1('cpin', 0.03, 0.004, 0.036), '#23262e', e * hw * 0.27 + s * 0.028, FU.cupFloor + 0.001, 0.03)); // contacts in the floor
      for (const z of [-0.07, 0.07]) p.push(part(rod(0.022, 0.022, 0.05, 10), '#e0b13c', -w / 2 - 0.012, 0.17, z, [0, 0, PI / 2]), part(rod(0.028, 0.028, 0.008, 12), '#e0b13c', w / 2 + 0.001, 0.17, z, [0, 0, PI / 2])); // slots link to each other
      return merge(p);
    });
    mesh(geo, VC.plastic, 0, 0, 0, g); const led = mesh(rbox(0.4, 0.045, 0.022, 0.011, 2), lampMat(), 0, 0.14, d / 2 + 0.01, g, false); aura(led, 0.74, 0.3, 0.14, g, { up: true, x: 0, z: d / 2 + 0.012, gain: 1.15, box: true }); return { group: g, led };
  };

  // CUBE: texture = the label canvas for the top, tone = plain colour of the front. The labels are slightly raised, with round corners
  OFM.cube = function (texture, size, tone) {
    const s = size || 0.66, g = new THREE.Group(), k = s * 0.8; mesh(rbox(s, s, s, s * 0.13, 3), memo('cubem', () => MAT.gloss('#fdfaf3')), 0, 0, 0, g);
    const geo = memo('stick' + s, () => { const q = slab(k, 0.012, k, k * 0.17, 0.003, 6, 1).clone(), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.5 + (u.getX(i) - 0.5) * 0.93, 0.5 + (u.getY(i) - 0.5) * 0.93); return q; }); // crops the texture's empty border
    mesh(geo, new THREE.MeshBasicMaterial({ map: texture }), 0, s / 2 + 0.003, 0, g, false); mesh(geo, tone ? memo('tone' + tone, () => std(tone, 0.5, 0, { emissive: tone, emissiveIntensity: 0.25 })) : new THREE.MeshBasicMaterial({ map: texture }), 0, 0, s / 2 + 0.003, g, false).rotation.x = PI / 2; return g;
  };
  // the way of a cube into a cup or back: up, across, then straight down. t = 0..1. Returns out (or a new Vector3)
  OFM.dropPath = function (from, to, t, out) {
    out = out || V(); const top = Math.max(from.y, to.y) + 1.05, a = 0.7; if (t >= a) { const k = (t - a) / (1 - a); return out.set(to.x, top + (to.y - top) * k * k, to.z); }
    const k = t / a, s = k * k * (3 - 2 * k); return out.set(from.x + (to.x - from.x) * s, from.y + (top - from.y) * Math.sin((Math.min(1, k * 1.5) * PI) / 2), from.z + (to.z - from.z) * s);
  };

  // EARPHONES of one learner in world places: { x, z (middle of the two buds), jack (Vector3 of the socket), color, n (number on the badge) } -> Group
  OFM.earphones = function (o) {
    const g = new THREE.Group(), c = o.color || PAL.sky, x = o.x, z = o.z, j = o.jack, white = '#f7f4ec', P = [], tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 7, false);
    for (const s of [-1, 1]) {
      const X = x + s * 0.2, y = 0.135, along = [0, 0, -s * PI / 2]; // the bud lies on its side, the soft tip points outwards
      P.push(part(lathe([[0, -0.1], [0.07, -0.095], [0.115, -0.06], [0.13, -0.005], [0.12, 0.045], [0.085, 0.075], [0.055, 0.085]], 24), white, X, y, z, along), part(donut(0.122, 0.009, 6, 28), c, X + s * 0.012, y, z, [0, PI / 2, 0]), part(lathe([[0.05, 0.075], [0.098, 0.082], [0.106, 0.108], [0.094, 0.15], [0.06, 0.176], [0.034, 0.18], [0.03, 0.15]], 22), c, X, y, z, along));
      P.push(part(capsule(0.042, 0.24, 12, 8), white, X - s * 0.015, 0.078, z + 0.16, [PI / 2 + 0.16, 0, 0]), part(puck(0.034, 0.05, 0.008, 12), c, X - s * 0.015, 0.05, z + 0.315, [PI / 2, 0, 0]));
    }
    const split = V(x + 0.05, 0.035, z + 0.62), from = (s) => [V(x + s * 0.185, 0.05, z + 0.33), V(x + s * 0.17, 0.028, z + 0.43), V(x + 0.05 + s * 0.06, 0.026, z + 0.55), split];
    P.push(part(tube(from(-1), 0.017), c, 0, 0, 0), part(tube(from(1), 0.017), c, 0, 0, 0), part(capsule(0.036, 0.09, 10, 8), white, split.x, split.y + 0.004, split.z, [PI / 2, 0, 0]));
    const end = V(j.x - 0.2, j.y, j.z); P.push(part(tube([split, V(split.x + 0.16, 0.026, split.z + 0.12), V((split.x + j.x) / 2, 0.026, (split.z + j.z) / 2 + 0.14), V(j.x - 0.5, 0.05, j.z + 0.03), V(j.x - 0.32, j.y * 0.8, j.z), end], 0.021), c, 0, 0, 0));
    P.push(part(puck(0.052, 0.17, 0.014, 16), '#2b2f38', j.x - 0.12, j.y, j.z, [0, 0, PI / 2]), part(donut(0.052, 0.01, 6, 18), c, j.x - 0.06, j.y, j.z, [0, PI / 2, 0]), part(rod(0.03, 0.02, 0.07, 10), '#2b2f38', j.x - 0.23, j.y, j.z, [0, 0, PI / 2]));
    mesh(merge(P), VC.plastic, 0, 0, 0, g);
    if (o.n != null) { const d = flat((q, p) => { q.fillStyle = c; q.beginPath(); q.arc(p / 2, p / 2, p * 0.44, 0, 7); q.fill(); q.fillStyle = '#fff'; q.font = `800 ${p * 0.52}px Inter, Nunito, Arial, sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(String(o.n), p / 2, p * 0.53); }, 0.32, 0.32); d.position.set(x - 0.62, 0.012, z); g.add(d); }
    return g;
  };

  // PENCIL as the stand: from the point at the console's back to its tip on the desk
  OFM.pencil = function (top, foot, color) {
    const L = top.distanceTo(foot), g = new THREE.Group(), R = 0.078, hex = memo('hex' + L.toFixed(3), () => { const q = new THREE.CylinderGeometry(R, R, L - 0.5, 6).toNonIndexed(); q.computeVertexNormals(); return q; }), y0 = -L / 2;
    mesh(merge([part(hex, color || '#f2b91f', 0, y0 + 0.27 + (L - 0.5) / 2, 0), part(new THREE.CylinderGeometry(R * 1.0, 0.026, 0.2, 12), '#eecb95', 0, y0 + 0.17, 0), part(new THREE.CylinderGeometry(0.026, 0.004, 0.07, 10), '#34363c', 0, y0 + 0.035, 0), part(lathe([[R * 0.98, 0], [R * 0.98, 0.08], [0.05, 0.112], [0, 0.115]], 18), '#f08fa6', 0, L / 2 - 0.115, 0)]), VC.plastic, 0, 0, 0, g);
    mesh(merge([part(lathe([[R * 0.9, 0], [R * 1.05, 0], [R * 1.05, 0.025], [R * 0.98, 0.035], [R * 1.05, 0.045], [R * 1.05, 0.075], [R * 0.98, 0.085], [R * 1.05, 0.095], [R * 1.05, 0.12], [R * 0.9, 0.12]], 20), '#cfd4da', 0, L / 2 - 0.23, 0)]), VC.metal, 0, 0, 0, g);
    g.quaternion.setFromUnitVectors(V(0, 1, 0), top.clone().sub(foot).normalize()); g.position.copy(top).add(foot).multiplyScalar(0.5); return g;
  };

  // LAPTOP of the teacher, same sizes as in the lab: origin on the desk. { screenTexture } -> { group, hinge, screen (2.96 x 1.85) }
  OFM.laptop = function (o) {
    o = o || {}; const g = new THREE.Group(), body = '#59616f', hinge = group(0, 0.12, -1.02, g); hinge.rotation.x = -0.26;
    mesh(memo('lapb', () => {
      const p = hollowed(3.2, 0.11, 2.1, 0.13, 0.03, [{ x: 0, z: -0.3, w: 2.84, d: 1.02, r: 0.05, depth: 0.014, floor: '#3a404b' }, { x: 0, z: 0.64, w: 0.92, d: 0.54, r: 0.06, depth: 0.006, floor: '#667080' }], body, 5).map((q) => { q.m.setPosition(0, 0.062, 0); return q; }), key = (x, z, w) => p.push(part(rbox(w, 0.03, 0.165, 0.014, 1), '#20242c', x, 0.115, z));
      for (let r = 0; r < 4; r++) for (let i = 0; i < 14; i++) key(-1.3 + i * 0.2, -0.71 + r * 0.2, 0.175); for (const [x, w] of [[-1.3, 0.175], [-1.1, 0.175], [-0.88, 0.23], [0, 1.4], [0.88, 0.23], [1.1, 0.175], [1.3, 0.175]]) key(x, 0.09, w);
      p.push(part(rod(0.045, 0.045, 2.5, 14), '#2b2f38', 0, 0.105, -1.03, [0, 0, PI / 2])); for (const x of [-1.35, 1.35]) for (const z of [-0.85, 0.85]) p.push(part(puck(0.07, 0.02, 0.004, 14), '#20242c', x, 0.006, z)); return merge(p);
    }), VC.plastic, 0, 0, 0, g);
    mesh(memo('lapl', () => merge([part(slab(3.2, 0.07, 2.05, 0.12, 0.025, 6, 3), body, 0, 1.025, 0, [PI / 2, 0, 0]), part(slab(3.12, 0.012, 1.97, 0.09, 0.004, 6, 1), '#15181e', 0, 1.025, 0.032, [PI / 2, 0, 0]), part(rod(0.014, 0.014, 0.006, 12), '#3f8cff', 0, 2.005, 0.04, [PI / 2, 0, 0])])), VC.plastic, 0, 0, 0, hinge);
    const screen = new THREE.Mesh(memo('lscr', () => new THREE.PlaneGeometry(2.96, 1.85)), new THREE.MeshBasicMaterial({ map: o.screenTexture || null, color: o.screenTexture ? '#fff' : '#1f232b' })); screen.position.set(0, 1.04, 0.041); hinge.add(screen); return { group: g, hinge, screen };
  };

  /* =====================================================================
     DESK, PROPS AND ROOM – decoration only, never catches clicks
     ===================================================================== */
  OFM.wood = function (base) {
    base = base || '#d9a36a'; return memo('wood' + base, () => canvasTex(1024, 1024, (x, W, H) => {
      let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, N = 6; x.fillStyle = base; x.fillRect(0, 0, W, H);
      for (let p = 0; p < N; p++) { const y0 = (p * H) / N, hh = H / N; x.fillStyle = shade(base, (rnd() - 0.6) * 0.1); x.fillRect(0, y0, W, hh); x.lineWidth = 2; for (let i = 0; i < 12; i++) { x.strokeStyle = `rgba(120,66,24,${0.04 + rnd() * 0.08})`; const y = y0 + 6 + rnd() * (hh - 12), a = 2 + rnd() * 6, f = rnd() * 6; x.beginPath(); for (let u = 0; u <= W; u += 32) x.lineTo(u, Math.min(y0 + hh - 3, Math.max(y0 + 3, y + Math.sin(u / 170 + f) * a))); x.stroke(); } x.fillStyle = 'rgba(96,52,18,.22)'; x.fillRect(0, y0, W, 2); }
    }));
  };
  // desk w x d, top face at y = 0, centred on its own origin
  OFM.desk = function (w, d, o) { o = o || {}; const g = slab(w, 0.5, d, 0.5, 0.12, 8, 4).clone(); g.translate(0, -0.25, 0); return mesh(g, std('#fff', 0.6, 0, { map: OFM.wood(o.color) }), 0, 0, 0, null, false); };

  const gear = (R, n) => cut(['gear', R, n].join(), (s) => { const st = TAU / n; for (let i = 0; i < n; i++) { const a = i * st, q = [[0, 0.84], [0.22, 0.84], [0.32, 1], [0.62, 1], [0.72, 0.84]]; q.forEach(([f, k], j) => { const x = Math.cos(a + f * st) * R * k, y = Math.sin(a + f * st) * R * k; if (!i && !j) s.moveTo(x, y); else s.lineTo(x, y); }); } s.closePath(); const h = new THREE.Path(); h.absarc(0, 0, R * 0.24, 0, TAU, true); s.holes.push(h); }, R * 0.18, R * 0.04);
  const PROPS = {
    plant(p) { p.push(part(lathe([[0, 0], [0.27, 0], [0.3, 0.03], [0.38, 0.5], [0.42, 0.52], [0.42, 0.62], [0.36, 0.62], [0.34, 0.54], [0, 0.54]], 28), PAL.coral, 0, 0, 0), part(rod(0.34, 0.34, 0.02, 20), '#5b3d28', 0, 0.55, 0)); for (let i = 0; i < 13; i++) { const a = i * 2.4, t = 0.2 + (i % 4) * 0.24, l = 0.62 + (i % 3) * 0.1, c = Math.cos(a), s = Math.sin(a); p.push(part(ball(0.2, 9, 7), i % 2 ? '#1fa076' : '#35c48c', c * l * Math.sin(t), 0.55 + l * Math.cos(t), s * l * Math.sin(t), [s * t, 0, -c * t], [0.6, 1.9, 0.26])); } },
    pencils(p) { p.push(part(lathe([[0, 0], [0.28, 0], [0.3, 0.03], [0.3, 0.68], [0.285, 0.7], [0.26, 0.68], [0.26, 0.06], [0, 0.06]], 28), PAL.sky, 0, 0, 0)); TONES.forEach((c, i) => { const a = i * 1.257, r = [Math.sin(a) * 0.17, 0, -Math.cos(a) * 0.17], q = new THREE.Euler(r[0], r[1], r[2]); [[rod(0.045, 0.045, 0.95, 6), c, 0.475], [rod(0.014, 0.045, 0.11, 6), '#f0cf9c', 1.005], [rod(0.001, 0.014, 0.035, 6), '#2b2f38', 1.077]].forEach(([geo, col, y]) => { const v = V(0, y, 0).applyEuler(q); p.push(part(geo, col, v.x + Math.cos(a) * 0.08, v.y + 0.1, v.z + Math.sin(a) * 0.08, r)); }); }); },
    books(p) { let y = 0; for (const [w, h, d, c, r] of [[1.5, 0.24, 1.05, PAL.grape, 0.08], [1.36, 0.2, 0.98, PAL.sun, -0.1], [1.2, 0.17, 0.9, PAL.mint, 0.16]]) { p.push(part(rbox(w, h, d, 0.045, 2), c, 0, y + h / 2, 0, [0, r, 0]), part(rbox(w - 0.05, h - 0.08, d - 0.02, 0.01, 1), '#fffaf0', Math.cos(r) * 0.045, y + h / 2, -Math.sin(r) * 0.045, [0, r, 0])); y += h; } },
    lamp(p) { p.push(part(lathe([[0, 0], [0.42, 0], [0.44, 0.03], [0.4, 0.09], [0.08, 0.12], [0, 0.12]], 28), PAL.sun, 0, 0, 0), part(capsule(0.045, 1.2, 10, 8), '#f4f4f0', -0.17, 0.7, 0, [0, 0, 0.28]), part(capsule(0.045, 0.85, 10, 8), '#f4f4f0', 0.0, 1.6, 0, [0, 0, -0.85]), part(ball(0.085, 12, 8), PAL.sun, -0.34, 1.3, 0), part(lathe([[0.33, 0.0], [0.36, 0.01], [0.33, 0.13], [0.24, 0.25], [0.12, 0.32], [0, 0.33]], 26), PAL.sun, 0.4, 1.62, 0, [0, 0, -0.3]), part(lathe([[0, 0.29], [0.11, 0.28], [0.22, 0.21], [0.3, 0.1], [0.33, 0.0]].reverse().map((a) => [a[0], a[1]]).reverse(), 26), '#fff6cf', 0.4, 1.62, 0, [0, 0, -0.3]), part(ball(0.12, 12, 8), '#fffbe6', 0.42, 1.69, 0)); },
    toolbox(p) { p.push(part(rbox(1.5, 0.62, 0.72, 0.09, 3), PAL.coral, 0, 0.31, 0), part(rbox(1.54, 0.16, 0.76, 0.06, 2), '#e2513c', 0, 0.62, 0), part(donut(0.24, 0.045, 8, 18, PI), '#2b2f38', 0, 0.7, 0)); for (const e of [-1, 1]) p.push(part(rbox(0.16, 0.2, 0.05, 0.02, 1), PAL.sun, e * 0.42, 0.55, 0.385)); },
    spool(p) { for (const e of [-1, 1]) p.push(part(puck(0.62, 0.06, 0.02, 40), '#2b2f38', 0, 0.62, e * 0.2, [PI / 2, 0, 0]), part(puck(0.2, 0.065, 0.01, 24), '#dfe3ea', 0, 0.62, e * 0.2, [PI / 2, 0, 0])); for (let i = 0; i < 6; i++) p.push(part(donut(0.46, 0.036, 8, 40), i % 2 ? PAL.mint : shade(PAL.mint, -0.08), 0, 0.62, -0.15 + i * 0.06)); p.push(part(rod(0.44, 0.44, 0.34, 30), PAL.mint, 0, 0.62, 0, [PI / 2, 0, 0])); },
    gears(p) { p.push(part(gear(0.6, 14), PAL.sun, 0, 0.6, 0), part(gear(0.4, 10), PAL.sky, 0.86, 0.42, 0.02, [0, 0, 0.32]), part(rbox(1.7, 0.1, 0.5, 0.04, 2), '#f4f4f0', 0.35, 0.05, 0)); },
    headphones(p, c) { c = c || PAL.sky; p.push(part(donut(0.5, 0.055, 9, 30, PI), c, 0, 0.42, 0), part(donut(0.47, 0.035, 8, 26, PI * 0.7), '#fffaf0', 0, 0.42, 0, [0, 0, PI * 0.15])); for (const e of [-1, 1]) p.push(part(puck(0.25, 0.14, 0.05, 28), c, e * 0.5, 0.3, 0, [0, 0, PI / 2]), part(puck(0.21, 0.13, 0.055, 26), '#fffaf0', e * 0.4, 0.3, 0, [0, 0, PI / 2])); },
  };
  OFM.props = Object.keys(PROPS);
  OFM.prop = function (kind, color) { const g = new THREE.Group(); if (!PROPS[kind]) return g; ghost(mesh(memo('prop' + kind + (color || ''), () => { const p = []; PROPS[kind](p, color); return merge(p); }), VC.plastic, 0, 0, 0, g)); return g; };

  // wall behind the desk. Put group.position at the middle of the desk's BACK edge (y = 0 is the desk top).
  // { style: 'class' | 'maker', width (of the desk), wall, wallDark (colours), glow (0..0.6: brighter wall and posters), dark, props: true }   group.userData.setDark(on)
  OFM.room = function (o) {
    o = Object.assign({ style: 'class', width: 18, wall: '#b4dcff', wallDark: '#26385f', glow: 0, dark: false, props: true }, o || {}); const g = new THREE.Group(), hw = o.width / 2, maker = o.style === 'maker';
    const gm = memo('wallg', () => canvasTex(4, 256, (x, W, H) => { const k = x.createLinearGradient(0, 0, 0, H); k.addColorStop(0, '#ffffff'); k.addColorStop(0.45, '#fdfdfd'); k.addColorStop(1, '#c9ced8'); x.fillStyle = k; x.fillRect(0, 0, W, H); })), wm = std(o.wall, 0.95, 0, { map: gm, emissiveMap: gm, emissive: 0x000000 });
    g.userData.wall = ghost(mesh(new THREE.PlaneGeometry(o.width * 4, 22), wm, 0, 5.5, -0.7, g, false));
    const b = [], line = (t) => V(-hw * 0.95 + t * hw * 1.9, 3.55 - Math.sin(((t * 3) % 1) * PI) * 0.4, -0.5), n = Math.round(o.width * 1.35), flag = cut('flag', (s) => { s.moveTo(-0.23, 0); s.lineTo(0.23, 0); s.lineTo(0, -0.46); s.closePath(); }, 0.02, 0.01);
    for (let i = 0; i < n; i++) { const p = line((i + 0.5) / n), q = line((i + 0.7) / n), r = line((i + 0.3) / n); b.push(part(flag, TONES[i % 5], p.x, p.y, p.z, [0.06, 0, Math.atan2(q.y - r.y, q.x - r.x)])); }
    b.push(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 49 }, (_, i) => line(i / 48.001))), 96, 0.014, 5), '#ffffff', 0, 0.01, 0)); ghost(mesh(merge(b), VC.soft, 0, 0, 0, g));
    const pics = [], poster = (x, w, h, tone, draw) => { const f = group(x, 1.75, -0.62, g); ghost(mesh(frame(w + 0.24, 0.1, h + 0.24, 0.1, w, h, 0.04, 0, 0, 0.03, 5), MAT.plastic('#fffaf0'), 0, 0, 0, f)).rotation.x = PI / 2; const s = ghost(mesh(new THREE.PlaneGeometry(w, h), std('#fff', 0.8, 0, { map: canvasTex(384, Math.round((384 * h) / w), (c, W, H) => { c.fillStyle = tone; c.fillRect(0, 0, W, H); c.lineJoin = c.lineCap = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle'; draw(c, W, H); }) }), 0, 0, 0.01, f, false)); s.material.emissiveMap = s.material.map; pics.push(s.material); return s; };
    const words = (list) => (c, W, H) => { c.font = FONT(700, H * 0.42); list.forEach((t, i) => { c.fillStyle = TONES[(i * 2 + 1) % 5]; c.fillText(t, (W * (i + 0.5)) / list.length, H / 2 + 6); }); };
    const hills = (c, W, H) => { c.fillStyle = PAL.sun; c.beginPath(); c.arc(W * 0.74, H * 0.3, H * 0.14, 0, 7); c.fill(); for (const [x, y, r, k] of [[0.2, 1.25, 0.72, PAL.mint], [0.8, 1.35, 0.8, '#19a681']]) { c.fillStyle = k; c.beginPath(); c.arc(W * x, H * y, H * r, 0, 7); c.fill(); } };
    const circuit = (c, W, H) => { c.strokeStyle = PAL.ink; c.lineWidth = 7; c.beginPath(); c.moveTo(W * 0.18, H * 0.5); c.lineTo(W * 0.18, H * 0.2); c.lineTo(W * 0.82, H * 0.2); c.lineTo(W * 0.82, H * 0.8); c.lineTo(W * 0.18, H * 0.8); c.lineTo(W * 0.18, H * 0.62); c.moveTo(W * 0.09, H * 0.5); c.lineTo(W * 0.27, H * 0.5); c.moveTo(W * 0.13, H * 0.62); c.lineTo(W * 0.23, H * 0.62); c.stroke(); c.fillStyle = PAL.sun; c.beginPath(); c.arc(W * 0.82, H * 0.5, H * 0.13, 0, 7); c.fill(); c.stroke(); c.fillStyle = PAL.coral; c.fillRect(W * 0.4, H * 0.14, W * 0.2, H * 0.12); c.strokeRect(W * 0.4, H * 0.14, W * 0.2, H * 0.12); };
    const px = Math.min(hw - 2.6, 6.2); poster(-px, 2.3, 1.55, '#fff4d6', maker ? circuit : words(['A', 'b', 'c'])); poster(px, 2.3, 1.55, maker ? '#fff4d6' : '#d9efff', maker ? words(['0', '1', '0']) : hills); if (!maker) poster(px - 3.0, 1.6, 1.55, '#ffe3dc', words(['1', '2']));
    if (maker) ghost(mesh(merge([part(gear(0.8, 16), PAL.grape, -px + 2.75, 2.05, -0.6), part(gear(0.52, 11), PAL.mint, -px + 3.9, 1.5, -0.6, [0, 0, 0.2]), part(gear(0.4, 9), PAL.coral, -px + 3.72, 2.5, -0.6)]), VC.plastic, 0, 0, 0, g));
    if (o.props) for (const [k, x, z, r] of maker ? [['toolbox', -hw * 0.62, 0.75, 0.2], ['spool', hw * 0.6, 0.75, -0.35], ['plant', hw * 0.83, 0.8, 0], ['books', -hw * 0.86, 0.9, 0.3], ['gears', hw * 0.34, 0.7, -0.1]] : [['books', -hw * 0.6, 0.85, 0.15], ['lamp', -hw * 0.82, 0.8, 0.2], ['pencils', hw * 0.42, 0.75, 0], ['plant', hw * 0.66, 0.85, 0]]) { const q = OFM.prop(k); q.position.set(x, 0, z); q.rotation.y = r; g.add(q); }
    g.userData.setDark = (on) => { wm.color.set(on ? o.wallDark : o.wall); wm.emissive.copy(wm.color).multiplyScalar(on ? o.glow * 0.4 : o.glow); pics.forEach((m) => m.emissive.setScalar(on ? 0 : o.glow)); }; g.userData.setDark(o.dark); return g;
  };

  // turns the SoCo lab's plain desk into a wooden one and puts a wall behind it. Nothing in the lab files changes. { style, wood (colour), room: false to skip the wall }
  OFM.decorateSoCo = function (K, o) {
    o = Object.assign({ style: 'maker', wood: '#e3b27a' }, o || {}); const S = K.scene; let desk = null; S.children.forEach((m) => { const q = m.isMesh && m.geometry.parameters; if (q && q.width > 12 && q.depth > 8) desk = m; }); if (!desk) return null;
    const q = desk.geometry.parameters, t = OFM.wood(o.wood).clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2); const was = desk.material; desk.material = std('#fff', 0.62, 0, { map: t });
    // twice as wide (with its front edge), so its ends stay out of the picture when the camera looks past the code card
    const wide = S.children.filter((m) => { const p = m.isMesh && m.geometry.parameters; return m === desk || (p && p.width === q.width && p.depth < 0.2); }); wide.forEach((m) => (m.scale.x *= 2));
    let room = null; if (o.room !== false) { room = OFM.room({ style: o.style, width: q.width, wall: '#bfe0ff', wallDark: '#2b4272' }); room.position.set(desk.position.x, 0, desk.position.z - q.depth / 2); S.add(room);
      // day or night: the wall looks at the scene's background each time it is drawn. So the lab may set that colour later or change it at any time, and undo() leaves no listener behind
      let seen = -1; room.userData.wall.onBeforeRender = () => { const c = S.background, h = c && c.isColor ? c.getHex() : -1; if (h < 0 || h === seen) return; seen = h; room.userData.setDark(c.r * 0.3 + c.g * 0.6 + c.b * 0.1 < 0.4); }; }
    return { room, desk, undo() { desk.material.dispose(); t.dispose(); desk.material = was; wide.forEach((m) => (m.scale.x /= 2)); if (room) S.remove(room); } };
  };

  OFM.count = function (root) { let t = 0, n = 0; root.traverse((m) => { if (!m.isMesh) return; n++; const q = m.geometry; t += (q.index ? q.index.count : q.attributes.position.count) / 3; }); return { triangles: Math.round(t), meshes: n }; };
})();
