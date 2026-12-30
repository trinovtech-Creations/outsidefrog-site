/* fufu classroom: the cubes, slots, pictures and counting things the lessons are made of. Cubes and slots are the real models (../soco-class/models), everything else is drawn here.
   Numbers in these lessons are scene steps: one cube is 0.66 wide, that is 29 mm in real life. */
(function () {
  'use strict';
  const T = THREE, M = window.SoCoModels, C = window.SoCoClass, V = C.V, PI = Math.PI, F = (window.FufuClass = {}), U = (C.unit = 0.66 / 29), P = (F.P = 45 * U), Z = 1.5;
  C.base = '../soco-class/'; C.needs = ['fufu-cube', 'fufu-slot'];
  C.brand = { name: 'fufu', home: 'set', lead: 'Open the parts of fufu in 3D, see how each one works, then set up your own fufu.', ask: 'Tap a part in the picture, or press a button.', back: 'First page', units: (n) => `${n} parts and 1 big build`, won: 'You opened and built every part.',
    links: [{ n: 'Sample day', d: 'Try a lesson on fufu, in English, Kannada or Hindi. A guide helps you the first time.', c: '#d9482f', href: '../fufu-sim/index.html' }, { n: 'Teacher section', d: 'Using fufu, Phonics and Maths, for teachers.', c: '#12805f', page: 'teacher' }],
    // the client's list of 30-Dec-2026: nothing opens yet, videos come later
    pages: { teacher: { n: 'Teacher section', t: 'These videos for teachers are coming soon.', soon: 'Coming soon', list: [['Using fufu', ['Know the parts', 'How lessons are arranged', 'The teacher laptop', 'How to help learners']], ['Phonics', [1, 2, 3, 4, 5].map((i) => 'Phonics Spiral ' + i)], ['Maths', [1, 2, 3, 4, 5].map((i) => 'Maths Spiral ' + i)]] } } };
  F.COL = { red: '#d3222a', green: '#4c9a2a', blue: '#2f6bdc', sun: '#ffc21f', mint: '#21a883', grape: '#7d5bd6', grey: '#c9ccd3' };
  /* the ground of the stickers: vowels, consonants, letter teams, word parts, signs, numbers */
  const TONE = { v: '#ffd3a1', c: '#cfe1fb', two: '#c4ecd2', part: '#e3d4fa', op: '#fbcbd3', n: '#fdeea6' }; F.TONE = TONE;

  /* ---------- the stickers of the cubes: a coloured field with a thin line round it and a bold black sign, as on the real cubes ---------- */
  const faces = new Map(), W = 512, H = 512;
  function paint(t, s, tone) {
    const x = t.image.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#fbfbf7'; x.fillRect(0, 0, W, H); C.rr(x, 26, 26, W - 52, H - 52, 34); x.fillStyle = tone; x.fill(); x.lineWidth = 5; x.strokeStyle = '#3b3d42'; x.stroke();
    x.fillStyle = '#121317'; x.font = '700 380px Fredoka, Arial, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; const m = x.measureText(s), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = Math.min(1.12, 380 / w, 380 / h); x.translate(W / 2, H / 2); x.scale(k, k); x.fillText(s, m.actualBoundingBoxLeft - w / 2, m.actualBoundingBoxAscent - h / 2);
    if (/^[bdpqnuwm69]$/.test(s)) { x.setTransform(1, 0, 0, 1, 0, 0); x.fillRect(W / 2 - 62, H - 66, 124, 12); } t.needsUpdate = true; // a line below: this way up
  }
  const face = (F.face = (s, tone) => { const id = s + tone; if (!faces.has(id)) { const c = document.createElement('canvas'); c.width = W; c.height = H; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; t.f = [s, tone]; paint(t, s, tone); faces.set(id, t); } return faces.get(id); });
  if (document.fonts && document.fonts.load) document.fonts.load('700 380px Fredoka').then(() => faces.forEach((t) => paint(t, ...t.f)));
  F.tone = (s) => (/[a-z]/.test(s) ? (/[aeiou]/.test(s) ? TONE.v : TONE.c) : /[0-9]/.test(s) ? TONE.n : TONE.op);

  /* a real model as one thing among others. y: height of its underside */
  const real = (F.real = (h, id, x, y, z) => { const r = M.take(C.small(id), 1, true, U * 1000), g = new T.Group(); g.scale.setScalar(U * 1000); g.position.set(x, y, z); g.add(r.root); g.traverse((m) => { if (m.isMesh) m.userData.kept = 1; }); h.g.add(g); const all = {}; Object.values(r.handles).forEach((o) => Object.assign(all, o)); return { g, h: all, r }; });
  const SEAT = (F.SEAT = 17.5 * U);
  F.cube = (h, s, x, y, z, tone) => { const c = real(h, 'fufu-cube', x, y == null ? SEAT : y - 14.5 * U, z == null ? Z : z), t = face(s, tone || F.tone(s)); c.h.face.mats.forEach((m) => { if (m.map) { m.map = t; m.needsUpdate = true; } }); return c.g; };
  F.X = (i, n) => (i - (n - 1) / 2) * P;
  F.chain = (h, n) => { h.g.userData.leds = []; for (let i = 0; i < n; i++) { const c = real(h, 'fufu-slot', F.X(i, n), 0, Z); if (c.h.lamp) h.g.userData.leds.push(c.h.lamp); } };
  // cubes from place a on, for a chain of n slots
  F.row = (h, str, a, n, tone) => [...str].forEach((s, i) => F.cube(h, s, F.X(a + i, n), null, null, tone));

  /* ---------- picture card: thick paper in a wooden stand ---------- */
  F.card = (h, pic, x, z, s) => {
    s = s || 1.75; const t = C.canvas(512, 512, (q) => { q.fillStyle = '#fffdf6'; q.fillRect(0, 0, 512, 512); C.rr(q, 16, 16, 480, 480, 30); q.lineWidth = 10; q.strokeStyle = '#e4583f'; q.stroke(); q.textAlign = 'center'; q.textBaseline = 'middle'; let f = 330; do { q.font = `${f}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",Fredoka,sans-serif`; f -= 10; } while (q.measureText(pic).width > 420); q.fillStyle = '#1d2433'; q.fillText(pic, 256, 276); });
    const g = h.group(x || 0, 0.1, z), k = { in: g }; g.rotation.x = -0.12; h.box(s, s, 0.03, '#fbf8ef', 0, s / 2, 0, Object.assign({ m: 'paper', e: 0.006 }, k)); h.put(new T.PlaneGeometry(s - 0.02, s - 0.02), '#fff', 0, s / 2, 0.0165, { mat: M.dress(Object.assign(new T.MeshStandardMaterial({ map: t, roughness: 0.9 }), { userData: {} }), 1), flat: true, in: g });
    h.box(s * 0.62, 0.17, 0.42, '#e2b479', x || 0, 0.085, z + 0.02, { m: 'wood', e: 0.03 });
  };

  /* ---------- things to count ---------- */
  let skin = {}; const peel = (c) => skin[c] || (skin[c] = C.canvas(512, 256, (q) => { q.fillStyle = c; q.fillRect(0, 0, 512, 256); const d = new T.Color(c), l = d.clone().lerp(new T.Color('#ffe08a'), 0.55), k = d.clone().multiplyScalar(0.62); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 420; i++) { q.strokeStyle = (r() < 0.45 ? l : k).getStyle(); q.globalAlpha = 0.05 + r() * 0.13; q.lineWidth = 1 + r() * 4; const x = r() * 512, y = r() * 90; q.beginPath(); q.moveTo(x, y); q.lineTo(x + r() * 10 - 5, y + 50 + r() * 150); q.stroke(); } q.fillStyle = '#fff2c4'; for (let i = 0; i < 260; i++) { q.globalAlpha = 0.25 + r() * 0.3; q.beginPath(); q.arc(r() * 512, 20 + r() * 230, 0.8 + r() * 0.9, 0, 7); q.fill(); } const g = q.createLinearGradient(0, 0, 0, 60); g.addColorStop(0, 'rgba(196,190,70,.85)'); g.addColorStop(1, 'rgba(196,190,70,0)'); q.globalAlpha = 1; q.fillStyle = g; q.fillRect(0, 0, 512, 60); }));
  let body = null, leaf = null, stem = null; const flesh = new Map();
  F.apple = (h, x, y, z, c, r) => {
    r = r || 0.21; if (!body) { const L = []; for (let i = 0; i <= 26; i++) { const a = (i / 26) * PI, q = Math.sin(a), up = Math.cos(a); L.push(new T.Vector2(Math.max(0, q * (1 + 0.06 * up)), -(-up * 0.88 + 0.3 * Math.exp(-q * q * 14) * (up > 0 ? 1 : -0.72)))); } body = new T.LatheGeometry(L.reverse(), 40); stem = new T.TubeGeometry(new T.CatmullRomCurve3([V(0, 0.5, 0), V(0.02, 0.85, 0), V(0.14, 1.18, 0.04)]), 12, 0.045, 7); const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.3, 0.34, 0.74, 0); s.quadraticCurveTo(0.3, -0.2, 0, 0); leaf = new T.ShapeGeometry(s, 8); [body, leaf, stem].forEach((g) => { g.userData.kept = 1; }); }
    if (!flesh.has(c)) flesh.set(c, 1); const g = h.group(x, y + r * 0.87, z), k = r; g.scale.setScalar(k); g.rotation.set(0.05 * Math.sin(x * 9), (x * 7 + z * 5) % 6, 0.07 * Math.cos(z * 8)); h.put(body, '#ffffff', 0, 0, 0, { map: peel(c), m: 'gloss', in: g }).material.roughness = 0.24; h.put(stem, '#5b3d22', 0, 0, 0, { m: 'soft', in: g }); if ((Math.round(x * 100) + Math.round(z * 100)) % 3 === 0) h.put(leaf, '#4d8a2c', 0.05, 0.86, 0, { m: 'soft', two: true, in: g, r: [-0.7, 0.4, 0.3] });
  };
  F.apples = (h, n, x, z, c, per) => { per = per || 3; for (let i = 0; i < n; i++) F.apple(h, x + (i % per) * 0.52, 0, z + Math.floor(i / per) * 0.52, c); };
  // a box made of small cubes: nx, ny, nz of them, each u wide, with a groove between them like real counting blocks. x, y, z = left, bottom, back corner
  let cellT = null, cellN = null;
  F.blocks = (h, nx, ny, nz, u, c, x, y, z, o) => {
    if (!cellT) { cellT = C.canvas(128, 128, (q) => { q.fillStyle = '#b9b9b9'; q.fillRect(0, 0, 128, 128); C.rr(q, 5, 5, 118, 118, 12); q.fillStyle = '#fff'; q.fill(); }); cellT.wrapS = cellT.wrapT = T.RepeatWrapping; cellN = C.canvas(128, 128, (q) => { const d = q.createImageData(128, 128), e = (i) => { const a = Math.min(i, 127 - i); return a < 9 ? Math.cos((a / 9) * (PI / 2)) : 0; }; for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const a = e(i) * (i < 64 ? -1 : 1) * 0.8, b = e(j) * (j < 64 ? 1 : -1) * 0.8, l = Math.hypot(a, b, 1), p = (j * 128 + i) * 4; d.data[p] = 127.5 + (127.5 * a) / l; d.data[p + 1] = 127.5 + (127.5 * b) / l; d.data[p + 2] = 127.5 + 127.5 / l; d.data[p + 3] = 255; } q.putImageData(d, 0, 0); }); cellN.colorSpace = T.NoColorSpace; cellN.wrapS = cellN.wrapT = T.RepeatWrapping; }
    const g = new T.BoxGeometry(nx * u, ny * u, nz * u), a = g.attributes.uv, S = [[nz, ny], [nz, ny], [nx, nz], [nx, nz], [nx, ny], [nx, ny]]; for (let i = 0; i < 24; i++) { const s = S[Math.floor(i / 4)]; a.setXY(i, a.getX(i) * s[0], a.getY(i) * s[1]); }
    const m = h.put(g, c, x + (nx * u) / 2, (y || 0) + (ny * u) / 2, z + (nz * u) / 2, Object.assign({ map: cellT }, o)); m.material.normalMap = cellN; m.material.roughness = 0.5; return m;
  };
  F.ones = (h, n, u, c, x, z, per) => { for (let i = 0; i < n; i++) F.blocks(h, 1, 1, 1, u, c, x + (i % per) * u * 1.35, 0, z + Math.floor(i / per) * u * 1.35); };
  F.rods = (h, n, u, c, x, z) => { for (let i = 0; i < n; i++) F.blocks(h, 10, 1, 1, u, c, x, 0, z + i * u * 1.45); };
  F.slice = (h, r, a, b, t, c, x, y, z, o) => { const s = new T.Shape(); s.moveTo(0, 0); s.absarc(0, 0, r, a, b, false); s.lineTo(0, 0); const g = new T.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 40 }); g.rotateX(-PI / 2); return h.put(g, c, x, y, z, o); };

  /* ---------- lessons ---------- */
  const drop = (g) => { g.parent && g.parent.remove(g); g.traverse((m) => { if (m.isMesh) { if (m.geometry && !m.userData.kept && !m.geometry.userData.kept) m.geometry.dispose(); M.all.delete(m.material); m.material.dispose(); } }); };
  // a demo that draws itself again when a control changes: draw(h, v) and eq(v) = what the cubes say
  F.demo = (d) => {
    const draw = (X, v, first) => {
      if (X.cur) drop(X.cur); const g = (X.cur = new T.Group()), h = C.builder(g, 1 / U); X.b.g.add(g); d.draw(h, v);
      if (d.eq) { const e = d.eq(v), n = [...e].length; F.chain(h, n); F.row(h, e, 0, n, d.tone); } X.hop = first || d.ui.some((u) => u.type === 'range') ? 0 : 1;
    };
    return Object.assign({ view: [0, 1, 1] }, d, {
      start(p, X) {
        p.pcs.forEach((q) => { q.g.visible = false; }); const v0 = {}; d.ui.forEach((u) => { v0[u.k] = u.v || 0; });
        // the picture has to hold the smallest and the biggest setting
        const all = [v0], box = new T.Box3(); d.ui.forEach((u) => { const vals = u.type === 'range' ? [u.min, u.max] : u.type === 'pick' ? u.list.map((_, i) => i) : [0, 1]; all.slice().forEach((v) => vals.forEach((x) => { if (all.length < 40) all.push(Object.assign({}, v, { [u.k]: x })); })); });
        all.concat(v0).forEach((v) => { draw(X, v, true); X.cur.updateMatrixWorld(true); box.union(new T.Box3().setFromObject(X.cur)); }); this.box = [box.min.toArray(), box.max.toArray()]; X.key = JSON.stringify(v0);
      },
      tick(p, X, v, dt) { const k = JSON.stringify(v); if (k !== X.key) { X.key = k; draw(X, v); if (X.hop) { X.pop(); if (d.speak) X.say(d.speak(v)); } } X.hop = Math.max(0, X.hop - dt * 3.2); X.cur.position.y = X.hop * X.hop * 0.7; },
    });
  };
  const part = (id, o) => C.part(id, Object.assign({ fwd: true, view: [0, 1, 1] }, o)), many = (s) => ([...s].length > 1 ? 'Cubes ' : 'Cube ') + s;
  const wide = (n) => Math.max(1.75, Math.min(2.7, n * P * 0.4)); // a long word gets a larger picture
  // a word: cubes = [letters, what they do, clue]
  F.word = (id, o) => {
    const n = o.word.length; let at = 0; if (o.cubes.map((c) => c[0]).join('') !== o.word) throw new Error('cubes do not spell ' + o.word);
    const pieces = [C.P('Picture and slots', `This is the word ${o.word}. It needs ${n} cubes, so there are ${n} slots.`, 'holds the cubes', (h) => { F.card(h, o.pic, 0, -0.55, wide(n)); F.chain(h, n); })];
    o.cubes.forEach(([s, d, clue, tone]) => { const a = at; at += s.length; pieces.push(C.P(many(s), d, clue, (h) => F.row(h, s, a, n, tone || (s.length > 1 ? TONE.two : null)), { out: [F.X(a + (s.length - 1) / 2, n) * 0.35, 1.25, 0.5], sym: s })); });
    const L = o.swaps, tones = {}, big = Math.max(...L.map((x) => x[0].length)); o.cubes.forEach((c) => { tones[c[0]] = c[3] || (c[0].length > 1 ? TONE.two : null); });
    part(id, { n: o.n, tag: o.tag, star: o.star, what: o.what, win: `You built the word ${o.word}.`, pieces, quiz: o.quiz,
      demo: F.demo({ t: o.t, ui: [{ k: 'w', type: 'pick', label: 'Choose a word', list: L.map((x) => x[0]), v: 0 }], speak: (v) => L[v.w][0], draw: (h, v) => { const [w, pic, , marks] = L[v.w], m = [...w].length; F.card(h, pic, 0, -0.55, wide(big)); F.chain(h, m); let a = 0, was = 0; (marks || [...w]).forEach((s) => { const t = s in tones ? tones[s] : s.length > 2 && was < 3 ? TONE.c : s.length > 1 ? TONE.two : null; F.row(h, s, a, m, t); a += s.length; was = s.length; }); }, read: (v) => `<b>${L[v.w][0]}</b>: ${L[v.w][2]}` }) });
  };
  // a sum: eq = the whole line, steps = [name, what, clue, make(h)] or [cubes, what, clue]
  F.sum = (id, o) => {
    const n = [...o.eq].length, up = o.up || Math.max(1, Math.min(1.6, (n * P) / 4.7)), things = (h, make) => { const g = h.group(0, 0, -0.22); g.scale.setScalar(up); make(C.builder(g, 1 / U / up)); }; let at = 0; const pieces = [C.P('Slots', o.slots || `${n} empty slots, one for each cube of the sum.`, 'holds the cubes', (h) => { F.chain(h, n); if (o.base) things(h, o.base); })], SAY = { '+': 'Plus cube', '−': 'Minus cube', '×': 'Times cube', '÷': 'Divide cube', '=': 'Equals cube' };
    o.steps.forEach(([a, d, clue, make]) => { if (make) { pieces.push(C.P(a, d, clue, (h) => things(h, make), { out: [0, 1.1, 0], sym: /^Layer/.test(a) ? 'layer' : null })); return; } const p = at, len = [...a].length; if ([...o.eq].slice(p, p + len).join('') !== a) throw new Error(id + ': ' + a + ' is not next in ' + o.eq); at += len; pieces.push(C.P(SAY[a] || many(a), d, clue, (h) => F.row(h, a, p, n), { out: [F.X(p + (len - 1) / 2, n) * 0.3, 1.25, 0.5], sym: a })); });
    if (at !== n) throw new Error(id + ': the sum is not complete');
    part(id, { n: o.n, tag: o.tag, star: o.star, what: o.what, win: `You built ${o.eq}.`, pieces, quiz: o.quiz, demo: F.demo(Object.assign({}, o.demo, { draw: (h, v) => things(h, (q) => o.demo.draw(q, v)) })) });
  };
})();
