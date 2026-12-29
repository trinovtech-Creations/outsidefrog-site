/* Camera */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, PI = Math.PI;
  /* Where the light goes. The faces of the glasses from the front to the chip: radius of the curve (0 = flat), height above the board, how much slower light is behind it (0: only a place, not a face).
     The same numbers as in kit/cad/camera.py, so the light in the demo really meets where it would meet in the real lens. s: how far the lens is turned out, in mm */
  const GLASS = [[13.138, 22.236, 1.7725], [3.384, 21.336, 1], [66.342, 16.785, 1.8467], [-8.491, 13.147, 1], [0, 11.82, 0], [13.058, 10.672, 1.6204], [-2.606, 7.179, 1.8467], [-4.808, 6.479, 1]], FLAT = [[0, 3.51, 1.517], [0, 3.21, 1], [0, 1.77, 1.517], [0, 1.27, 1], [0, 0.94, 0]], HOLE = 1.36;
  function ray(from, a, s) {
    let [x, z] = from, dx = Math.sin(a), dz = -Math.cos(a), n = 1; const W = [[x, z]];
    for (const [R, h0, m] of [...GLASS.map((q) => [q[0], q[1] + s, q[2]]), ...FLAT]) {
      let t, nx = 0, nz = 1;
      if (!R) t = (h0 - z) / dz; else { const cz = z - (h0 - R), b = x * dx + cz * dz, d = b * b - (x * x + cz * cz - R * R); if (d < 0) return null; t = -b - Math.sign(R) * Math.sqrt(d); nx = (x + t * dx) / R; nz = (z + t * dz - (h0 - R)) / R; }
      x += t * dx; z += t * dz; W.push([x, z]); if (!m) { if (h0 > 5) W.hole = x; continue; }
      const e = n / m; let c = -(nx * dx + nz * dz); if (c < 0) { nx = -nx; nz = -nz; c = -c; } const k = 1 - e * e * (1 - c * c); if (k < 0) return null; const q = e * c - Math.sqrt(k); dx = e * dx + q * nx; dz = e * dz + q * nz; n = m;
    }
    return W;
  }
  // the ray that goes through the small hole in the middle of the lens at u (-1 to 1)
  function aim(from, u, s) { let a = Math.atan2(-from[0], from[1] - 19.5 - s), W = null; for (let i = 0; i < 12; i++) { W = ray(from, a, s); const V = ray(from, a + 1e-3, s); if (!W || !V) { a *= 0.96; continue; } const e = W.hole - u * HOLE; if (Math.abs(e) < 1e-5) break; a -= Math.max(-0.1, Math.min(0.1, (e * 1e-3) / (V.hole - W.hole))); } return W; }

  /* The camera stands on the edge of its board and looks to the left. UP: height of the lens axis over the desk, AX: how far it is behind the middle, DOLL: where the toy stands */
  const UP = 12.62, AX = -3.25, DOLL = -47.6, TOP = 2.37, N = [[3, 4], [6, 8], [12, 16], [48, 64]], here = (x, y, z) => [y - UP, -x, z];
  const SCREEN = [-15, 39.5, -19], LIGHT = [['#ff3b2f', [DOLL + 2.5, 20]], ['#1f7bff', [DOLL + 4.9, 4.4]]].map(([c, [x, y]]) => ({ c, at: [x, y], from: [y - UP, -x - TOP] }));
  const ALL = [[[-52, 1.5, -14], [5, 56, -4]], [-0.06, 0.34, 1]], LENS = [[[-29, 4, -4], [0, 21, -2]], [-0.14, 0.2, 1]], CHIP = [[[-8, 8, -5.5], [-2.6, 17.2, -1]], [-0.95, 0.3, 0.85]];
  const HALF = [['Image sensor', 'front', 'face'], ['Lens holder', 'front', 'face'], ['Colour filter glass', 'front', 'face'], ['Lens tube', 'front', 'face'], ['Lens tube', 'lock front', 'lock face'], ['Glass lenses', 'front', 'face'], ['Front ring', 'front', 'face']];

  /* the toy as the camera sees it: 48 x 64 squares, and k squares are one millimetre */
  function photo() {
    const big = document.createElement('canvas'), q = 6, W = 48 * q, H = 64 * q; big.width = W; big.height = H; const c = big.getContext('2d'), k = 2.02 * q; let g;
    g = c.createLinearGradient(0, 0, 0, H / 2); g.addColorStop(0, '#a9d4f2'); g.addColorStop(1, '#f3ead9'); c.fillStyle = g; c.fillRect(0, 0, W, H); g = c.createLinearGradient(0, H * 0.5, 0, H); g.addColorStop(0, '#5fae95'); g.addColorStop(1, '#17735c'); c.fillStyle = g; c.fillRect(0, H * 0.52, W, H);
    c.translate(W / 2, H / 2); c.scale(k, k); const y = (h) => UP - h, el = (x, h, a, b, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y(h), a, b, 0, 0, PI * 2); c.fill(); }, side = (a, b, r) => { const s = c.createLinearGradient(-r, 0, r, 0); s.addColorStop(0, a); s.addColorStop(0.45, b); s.addColorStop(1, a); return s; };
    c.fillStyle = 'rgba(255,255,255,.35)'; for (const e of [-1, 1]) for (const x of [6, 13, 22]) { c.beginPath(); c.moveTo(e * x * 0.25, 0.8); c.lineTo(e * x * 1.6, 16); c.lineTo(e * (x * 1.6 + 0.5), 16); c.lineTo(e * (x * 0.25 + 0.1), 0.8); c.fill(); }
    c.fillStyle = side('#b9824a', '#e2b27a', 6); c.beginPath(); c.roundRect(-6, y(2), 12, 2.6, 0.7); c.fill();
    c.fillStyle = side('#1c4fb0', '#3f86ff', 5); c.beginPath(); c.moveTo(-5, y(2)); c.lineTo(5, y(2)); c.bezierCurveTo(4.9, y(6), 3.9, y(9), 3.1, y(12.4)); c.lineTo(-3.1, y(12.4)); c.bezierCurveTo(-3.9, y(9), -4.9, y(6), -5, y(2)); c.fill();
    for (const h of [5, 7.6]) el(0, h, 0.5, 0.5, '#ffd76a'); el(0, 14.9, 3.7, 3.7, '#f2c49a'); el(0, 12.2, 3.5, 1.05, '#ffc531');
    for (const e of [-1, 1]) { el(e * 1.35, 15.2, 0.5, 0.62, '#1d1d22'); el(e * 2.25, 13.95, 0.75, 0.5, '#ee8f7c'); } el(0, 14.35, 0.55, 0.5, '#e0a070'); c.strokeStyle = '#8e3b2c'; c.lineWidth = 0.34; c.lineCap = 'round'; c.beginPath(); c.arc(0, y(13.95), 1.15, 0.35, PI - 0.35); c.stroke();
    c.fillStyle = side('#c01c1c', '#ff4a3c', 4); c.beginPath(); c.moveTo(-4, y(16.6)); c.bezierCurveTo(-3.2, y(19), -1.6, y(22), 0, y(23.8)); c.bezierCurveTo(1.6, y(22), 3.2, y(19), 4, y(16.6)); c.fill(); c.fillStyle = '#fffaf2'; c.beginPath(); c.roundRect(-4.4, y(17.3), 8.8, 1.3, 0.65); c.fill(); el(0, 23.9, 1.1, 1.1, '#fffaf2');
    const s = document.createElement('canvas'); s.width = 48; s.height = 64; const x = s.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(big, 0, 0, 48, 64); return x.getImageData(0, 0, 48, 64).data;
  }
  /* every point of the picture becomes a round spot of this width (in squares) when the light does not meet on the chip */
  function soften(A, wide) {
    const r = wide / 2, m = Math.ceil(r), K = []; for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const w = Math.max(0, Math.min(1, r + 0.5 - Math.hypot(i, j))); if (w) K.push([i, j, w]); }
    const O = new Float32Array(48 * 64 * 3); for (let y = 0; y < 64; y++) for (let x = 0; x < 48; x++) { let a = 0, b = 0, c = 0, w = 0; for (const [i, j, v] of K) { const q = (Math.max(0, Math.min(63, y + j)) * 48 + Math.max(0, Math.min(47, x + i))) * 4; a += A[q] * v; b += A[q + 1] * v; c += A[q + 2] * v; w += v; } const o = (y * 48 + x) * 3; O[o] = a / w; O[o + 1] = b / w; O[o + 2] = c / w; } return O;
  }
  const squares = (O, n, f) => { const [w, h] = N[n], k = 48 / w; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let a = 0, b = 0, c = 0; for (let y = j * k; y < (j + 1) * k; y++) for (let x = i * k; x < (i + 1) * k; x++) { const o = (y * 48 + x) * 3; a += O[o]; b += O[o + 1]; c += O[o + 2]; } const q = k * k; f(i, j, a / q, b / q, c / q); } };

  /* a flat band along points (in one plane), w wide */
  function band(geo, W, w, k) { const A = geo.attributes.position.array, U = geo.attributes.uv.array; let l = 0; W.forEach((p, i) => { const a = W[Math.max(0, i - 1)], b = W[Math.min(W.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / d) * w / 2, ny = ((b[0] - a[0]) / d) * w / 2; if (i) l += Math.hypot(p[0] - a[0], p[1] - a[1]); for (const e of [0, 1]) { const o = i * 2 + e, s = e ? 1 : -1; A[o * 3] = p[0] + nx * s; A[o * 3 + 1] = p[1] + ny * s; A[o * 3 + 2] = k; U[o * 2] = l / 7; U[o * 2 + 1] = e; } }); geo.attributes.position.needsUpdate = geo.attributes.uv.needsUpdate = true; geo.computeBoundingSphere(); }
  const strip = (n) => { const g = new T.BufferGeometry(), I = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 4), 2)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 6).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(I); return g; };

  C.part('camera', {
    n: 'Camera', tag: 'The eye', model: 'camera', view: [-0.5, 0.6, 1], focus: [[-13, 0, -12], [13, 25.5, 17]], size: '25 mm wide, 24 mm deep and 25 mm high, without the cable',
    what: 'A camera catches light and turns it into numbers. A picture is a big table of numbers, one for every tiny square.',
    pieces: [
      P('Two screws', 'They come from below, go through the board and hold the lens holder tight.', 'come from below and hold the lens holder', { out: [0, 0, 0] }),
      P('Camera board', 'It carries the chip and the small parts that feed it. The white socket takes the flat cable.', 'has a white socket on it', { out: [0, 8, 0] }),
      P('Image sensor', 'More than a million tiny light sensors in rows. Each one measures the light for one small square of the picture, a pixel. Hair-thin gold wires lead out of the chip.', 'has more than a million tiny light sensors', { out: [0, 14.5, 0] }),
      P('Lens holder', 'A black box that keeps out all light, except the light that comes through the lens. It has a fine thread inside.', 'keeps other light out', { out: [0, 20, 0] }),
      P('Colour filter glass', 'It stops infrared light. We cannot see that light, but the chip can, and the colours would look wrong. The glass is blue-green, but the light that it throws back looks pink.', 'stops light that we cannot see', { out: [0, 30.5, 0] }),
      P('Lens tube', 'It holds the glasses and has a thread like a screw. One full turn moves them by half a millimetre. That makes the picture sharp.', 'you turn to make the picture sharp', { out: [21, -4, 0] }),
      P('Glass lenses', 'Four glasses, two of them glued together, with black rings between them. They bend the light, so that it meets in one sharp picture on the chip.', 'bend the light', { out: [21, 15.5, 0] }),
      P('Front ring', 'It is screwed in from the front and keeps the glasses from falling out.', 'keeps the glasses from falling out', { out: [21, 22, 0] }),
      P('Flat cable', '20 flat wires side by side in white plastic. They carry the picture away, as numbers.', 'has 20 wires side by side', { out: [0, 3, 6] }),
    ],
    demo: {
      t: 'Light from the toy goes through four glasses and makes a small picture on the chip, upside down. Turn the lens until the light meets on the chip. Then choose the squares: when can you see who it is?',
      ui: [{ k: 's', type: 'range', label: 'Turn the lens out', min: 0, max: 3, step: 0.1, v: 2.7, unit: ' turns' }, { k: 'n', type: 'pick', label: 'Squares', list: ['3×4', '6×8', '12×16', '48×64'], v: 1 }, { k: 'c', type: 'pick', label: 'Look at', list: ['Outside', 'Cut open', 'Glasses', 'Chip'], v: 1 }],
      hide: ['Flat cable'], box: ALL[0], view: ALL[1], lift: UP,
      start(p, X) {
        const B = X.B, calm = (m, k) => { m.material.userData.u.uGrain.value = k; return m; }; p.root.rotation.z = PI / 2; X.cam = 1; X.open = 0; X.s = 2.7; X.key = '';
        // a wooden block carries the camera
        calm(B.box(6, 6.05, 12, '#dcb27c', -10.4, 3.03, AX, { m: 'wood', e: 0.5 }), 0.03);
        // the toy: a wooden doll with a red hat
        const put = (f) => f(DOLL, AX), eye = (a, h, r) => [DOLL + Math.cos(a) * Math.sqrt(Math.max(0, r * r - (h - 14.9) ** 2)), h, AX + Math.sin(a) * Math.sqrt(Math.max(0, r * r - (h - 14.9) ** 2))];
        put((x, z) => {
          calm(B.cyl(6, 6, 2, '#dcb27c', x, 1, z, { m: 'wood' }), 0.03); calm(B.turn([[0, 0], [4.7, 0], [5, 0.35], [4.95, 1.6], [4.4, 5], [3.7, 8], [3.1, 10], [0, 10.3]], '#2f6fe0', x, 2, z), 0.02); calm(B.ring(3.05, 0.95, '#ffc531', x, 12.2, z, { r: [PI / 2, 0, 0], m: 'soft' }), 0.3); calm(B.ball(3.7, '#f2c49a', x, 14.9, z), 0.02);
          B.turn([[0, 0], [3.95, 0], [4.05, 0.4], [3.6, 1.4], [2.5, 3.6], [1.25, 5.8], [0.4, 7.2], [0, 7.4]], '#e02a22', x, 16.5, z, { m: 'soft' }); B.ring(3.8, 0.66, '#fffaf2', x, 16.95, z, { r: [PI / 2, 0, 0], m: 'soft' }); B.ball(1.1, '#fffaf2', x, 23.9, z, { m: 'soft' });
          for (const e of [-1, 1]) { B.ball(0.55, '#1d1d22', ...eye(e * 0.38, 15.3, 3.62), { m: 'gloss' }); B.ball(0.75, '#ee8f7c', ...eye(e * 0.68, 14, 3.25)); } B.ball(0.62, '#e0a070', ...eye(0, 14.4, 3.7)); for (const h of [5, 7.6]) B.ball(0.5, '#ffd76a', x + (h > 6 ? 3.95 : 4.7), h, z);
          const w = []; for (let i = 0; i <= 8; i++) { const a = -0.33 + (0.66 * i) / 8; w.push(eye(a, 13.15 - 0.5 * Math.cos((a / 0.33) * 1.4), 3.72)); } B.wire(w, 0.16, '#8e3b2c');
        });
        // the light: two bundles, one from the hat and one from the coat, three rays each
        const tex = C.canvas(64, 4, (c) => { const g = c.createLinearGradient(0, 0, 64, 0); [[0, 0.62], [0.45, 0.62], [0.7, 1], [0.8, 1], [1, 0.62]].forEach(([a, b]) => g.addColorStop(a, `rgba(255,255,255,${b})`)); c.fillStyle = g; c.fillRect(0, 0, 64, 4); }); tex.wrapS = T.RepeatWrapping; X.tex = tex;
        X.rays = LIGHT.map((l) => { const mat = (o, map) => new T.MeshBasicMaterial({ color: l.c, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide, toneMapped: false, map: map || null }), add = (g, m, k) => { const q = X.shape(g, '', [0, 0, AX + 0.05 + k], { mat: m, flat: true }); q.renderOrder = 8 + k * 10; q.frustumCulled = false; q.castShadow = q.receiveShadow = false; return q; }; X.glow(l.c, 6, here(l.at[0], l.at[1], AX)).set(0.7); return { l, fill: add(strip(14), mat(0.22), 0), line: [-1, 0, 1].map(() => add(strip(14), mat(1, tex), 0.03)) }; });
        // the picture: on the chip and on a small screen
        X.see = photo(); X.tiny = document.createElement('canvas'); X.tiny.width = 48; X.tiny.height = 64; X.pix = p.h('pixels'); X.kept = X.pix.mats.map((m) => [m, m.map]); X.on = X.pix.screen(256, 192); X.pix.mats.forEach((m) => { m.emissiveMap = m.map; m.emissive.set('#ffffff'); m.emissiveIntensity = 0.75; m.needsUpdate = true; });
        const [sx, sy, sz] = SCREEN; [B.box(27, 35, 2.2, '#23262d', sx, sy, sz - 1.16, { e: 0.8 }), B.box(18, 1.4, 11, '#23262d', sx, 0.7, sz - 2.5, { e: 0.6 }), B.box(6.5, sy - 8, 2.4, '#30343d', sx, (sy - 8) / 2 + 1, sz - 3, { e: 0.6 })].forEach((m) => calm(m, 0.04)); X.pic = C.canvas(480, 640, () => {}); B.put(new T.PlaneGeometry(24, 32), '#fff', sx, sy, sz, { mat: new T.MeshBasicMaterial({ map: X.pic, toneMapped: false }), flat: true });
        // the flat cable from the camera to the screen, and the numbers that run through it
        const way = new T.CatmullRomCurve3([[-3.22, 7.9], [-3.22, 12.6], [-2, 15.7], [0.8, 15.6], [2.8, 12], [3.6, 5], [3, -5], [-1, -14], [-7, -19.4], [SCREEN[0] + 2.5, SCREEN[2] - 3]].map((a) => new T.Vector3(a[0], 0, a[1]))), M = 60, g = new T.PlaneGeometry(1, 1, M, 1), A = g.attributes.position; for (let i = 0; i <= M; i++) { const q = way.getPointAt(i / M); for (const e of [0, 1]) A.setXYZ(i + e * (M + 1), q.x, UP + (e ? -5.25 : 5.25), q.z); } g.computeVertexNormals();
        B.put(g, '#fff', 0, 0, 0, { two: true, map: C.canvas(1024, 256, (c) => { c.fillStyle = '#f1f2f0'; c.fillRect(0, 0, 1024, 256); for (let i = 0; i < 20; i++) { c.fillStyle = '#d7dcde'; c.fillRect(0, 12.2 * i + 8, 1024, 8); } c.fillStyle = '#0f74d8'; c.fillRect(0, 0, 150, 256); c.fillRect(980, 0, 44, 256); }) });
        X.run4 = [-3.6, -1.2, 1.2, 3.6].map((h, i) => X.flow(way.getPoints(24).map((q) => here(q.x + (q.z > -8 ? 0.22 : 0), UP + h, q.z + 0.22)), 17 - (i % 2), '#22c26a', 0.5));
        X.paint = (s, n) => {
          // where the light lands: six rays through the real glasses
          let wide = 0; X.rays.forEach((r) => { const W = [-0.9, 0, 0.9].map((u) => aim(r.l.from, u, s)); if (W.some((w) => !w)) return; const e = W.map((w) => w[w.length - 1][0]); wide += (Math.max(...e) - Math.min(...e)) / 2; r.mid = e[1]; const to = (w) => w.map((q) => [q[0], q[1] + TOP]), w = [0.17, 0.17, 0.1, 0.045][X.cam]; r.W = W; W.forEach((a, i) => band(r.line[i].geometry, to(a), w, 0)); const F = r.fill.geometry, A2 = F.attributes.position.array, a = to(W[0]), b = to(W[2]); a.forEach((q, i) => { A2.set([q[0], q[1], 0, b[i][0], b[i][1], 0], i * 6); }); F.attributes.position.needsUpdate = true; F.computeBoundingSphere(); });
          X.wide = wide; const O = soften(X.see, Math.max(0, wide * 1.1 * (64 / 4.8) - 0.4)), [w, h] = N[n], c = X.pic.image.getContext('2d'), a = 480 / w; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 ${Math.round(a * 0.36)}px Inter, Verdana, sans-serif`;
          squares(O, n, (i, j, r, g2, b) => { c.fillStyle = `rgb(${r | 0},${g2 | 0},${b | 0})`; c.fillRect(i * a, j * a, a + 0.5, a + 0.5); if (n < 2) { const k = Math.round(r * 0.3 + g2 * 0.59 + b * 0.11); c.fillStyle = k > 125 ? 'rgba(0,0,0,.72)' : 'rgba(255,255,255,.85)'; c.fillText(k, (i + 0.5) * a, (j + 0.54) * a); } }); if (n < 3) { c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 2; c.beginPath(); for (let i = 1; i < w; i++) { c.moveTo(i * a, 0); c.lineTo(i * a, 640); } for (let i = 1; i < h; i++) { c.moveTo(0, i * a); c.lineTo(480, i * a); } c.stroke(); } X.pic.needsUpdate = true;
          X.on.draw((x) => { const t = X.tiny, q = t.getContext('2d'), I = q.createImageData(48, 64); for (let i = 0; i < 48 * 64; i++) I.data.set([O[i * 3], O[i * 3 + 1], O[i * 3 + 2], 255], i * 4); q.putImageData(I, 0, 0); x.save(); x.imageSmoothingEnabled = true; x.transform(0, 1, 1, 0, 0, 0); x.drawImage(t, 0, 0, 192, 256); if (n < 3) { x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1; x.beginPath(); for (let i = 1; i < w; i++) { x.moveTo((i * 192) / w, 0); x.lineTo((i * 192) / w, 256); } for (let i = 1; i < h; i++) { x.moveTo(0, (i * 256) / h); x.lineTo(192, (i * 256) / h); } x.stroke(); } x.restore(); });
        };
        X.half = HALF.map(([n, f, c]) => [p.h(n, f), p.h(n, c), n]); X.half.forEach(([, c]) => { c.own(); c.mats.forEach((m) => { m.emissive.copy(m.color); m.emissiveIntensity = 0.32; }); });
      },
      tick(p, X, v, dt) {
        const f = Math.min(1, dt * 7); X.s += (v.s - X.s) * f; if (Math.abs(v.s - X.s) < 0.004) X.s = v.s; const cut = v.c > 0, want = cut ? 1 : 0; if (X.cam !== v.c) { X.cam = v.c; X.key = ''; X.look(...[ALL, ALL, LENS, CHIP][v.c], v.c > 1 ? { mx: 1.7, my: 1.7 } : null); }
        // the front halves go away as if a saw went through the camera
        X.open += Math.max(-dt * 1.4, Math.min(dt * 1.4, want - X.open)); const o = X.open; X.half.forEach(([a, c]) => { a.show(o < 0.995); a.size(1, 1, Math.max(0.004, 1 - o)); c.show(o > 0.98); });
        p.pcs.forEach((q) => { if (HALF.some((h) => h[0] === q.n)) q.mats.forEach((m) => { m.userData.u.uApart.value = 0.8 * o; }); });
        // one turn moves the glasses by half a millimetre; the lock ring stays at the holder
        const s = X.s / 2, a = o > 0 ? 0 : X.s * 2 * PI; for (const h of ['lens', 'front', 'face']) p.h('Lens tube', h).move(0, s, 0).turn('y', a); p.h('Glass lenses').move(0, s, 0); p.h('Front ring').move(0, s, 0).turn('y', a);
        const key = [X.s.toFixed(3), v.n, v.c].join(); if (key !== X.key) { X.key = key; X.paint(s, v.n); } X.tex.offset.x = (X.tex.offset.x - dt * 1.1) % 1; X.run4.forEach((r) => r.set(0.16)); X.dim(0.82);
      },
      stop(p, X) { X.kept.forEach(([m, t]) => { if (m.map !== t) m.map.dispose(); m.map = t; m.emissiveMap = null; m.needsUpdate = true; }); X.half.forEach(([a, c]) => { a.show(true); c.show(true); }); },
      read(v, X) { const [w, h] = N[v.n], sharp = X.wide < 0.075; return `${sharp ? 'The light meets <b>on the chip</b>: the picture is sharp.' : X.s > 1.3 ? 'The light meets <b>before the chip</b>: blurred. Turn the lens in.' : 'The light would meet <b>behind the chip</b>: blurred. Turn the lens out.'} ${w} × ${h} = <b>${w * h}</b> squares.${v.n < 2 ? ' The number in a square says how bright it is.' : v.n > 2 ? ' The real chip has more than a million.' : ''}`; },
    },
    quiz: ['What is a pixel?', 'One tiny square of a picture', 'A kind of lens', 'The cable of the camera'],
    win: 'You built a camera.',
  });
})();
