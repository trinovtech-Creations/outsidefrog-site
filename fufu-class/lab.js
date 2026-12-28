/* fufu classroom: the cubes, slots, pictures and counting blocks the lessons are made of. Uses the shared shape builder. */
(function () {
  'use strict';
  const C = window.SoCoClass, V = C.V, PI = Math.PI, F = (window.FufuClass = {}), P = (F.P = 0.86), Z = 1.15;
  C.brand = { name: 'fufu', home: 'bat', lead: 'Learn with cubes you can hold. See each lesson step by step in 3D, try it, then build it yourself.', units: (n) => `${n} lessons and 1 star lesson`, board: (n) => `${n} lessons to learn and build`, won: 'You learned and built every lesson.', play: 'Try a sample day on fufu', foot: 'These are sample lessons for this page. The lessons on the real fufu can be different.' };
  F.COL = { red: '#e5484d', green: '#2fae66', blue: '#3f8cff', sun: '#ffc531', mint: '#21c79a', grape: '#9b7bff', grey: '#c9ccd3' };
  const TONE = { v: '#d8662a', c: '#2f6bf5', two: '#12a06e', part: '#8a4fd3', op: '#c93a5b', n: '#2f6bf5' };
  F.TONE = TONE;

  /* ---------- faces of the cubes ---------- */
  const faces = new Map();
  function paint(t, s, tone) { const c = t.image, x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = tone; x.fillRect(0, 0, 256, 256); x.fillStyle = '#fff'; x.font = '700 190px Fredoka, Arial, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; const m = x.measureText(s), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = Math.min(1, 190 / w, 190 / h); x.translate(128, 128); x.scale(k, k); x.fillText(s, m.actualBoundingBoxLeft - w / 2, m.actualBoundingBoxAscent - h / 2); if (s === '−') { /* a minus is thin: nothing to add */ } t.needsUpdate = true; }
  const face = (F.face = (s, tone) => { const id = s + tone; if (!faces.has(id)) { const c = document.createElement('canvas'); c.width = c.height = 256; const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.f = [s, tone]; paint(t, s, tone); faces.set(id, t); } return faces.get(id); });
  if (document.fonts && document.fonts.load) document.fonts.load('700 190px Fredoka').then(() => faces.forEach((t) => paint(t, ...t.f)));
  // some kit materials are shared; a piece that lights up needs its own
  const seen = new WeakSet();
  const own = (F.own = (g) => { g.traverse((m) => { if (!m.isMesh || Array.isArray(m.material)) return; if (seen.has(m.material)) m.material = m.material.clone(); seen.add(m.material); }); return g; });

  F.cube = (h, s, x, y, z, tone) => { const t = tone || (/[a-z]/.test(s) ? (/[aeiou]/.test(s) ? TONE.v : TONE.c) : /[0-9]/.test(s) ? TONE.n : TONE.op), c = own(OFM.cube(face(s, t), 0.66, t)); c.position.set(x, y == null ? OFM.fufu.seat(0.66) : y, z == null ? Z : z); h.g.add(c); return c; };
  F.X = (i, n) => (i - (n - 1) / 2) * P;
  F.chain = (h, n) => { h.g.userData.leds = []; for (let i = 0; i < n; i++) { const c = OFM.slotCup(P); c.group.position.set(F.X(i, n), 0, Z); own(c.group); h.g.add(c.group); h.g.userData.leds.push(c.led); } };
  // cubes from place a on, for a chain of n slots
  F.row = (h, str, a, n, tone) => [...str].forEach((s, i) => F.cube(h, s, F.X(a + i, n), null, null, tone));

  /* ---------- picture card ---------- */
  F.card = (h, pic, x, z, s) => {
    s = s || 1.75; const t = C.canvas(384, 384, (q) => { q.fillStyle = '#fffdf6'; q.fillRect(0, 0, 384, 384); q.textAlign = 'center'; q.textBaseline = 'middle'; let f = 250; do { q.font = `${f}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",Fredoka,sans-serif`; f -= 10; } while (q.measureText(pic).width > 330); q.fillStyle = '#1d2433'; q.fillText(pic, 192, 206); });
    h.box(s + 0.18, s + 0.18, 0.1, '#ff6f59', x || 0, s / 2 + 0.17, z); h.put(new THREE.PlaneGeometry(s, s), '#fff', x || 0, s / 2 + 0.17, z + 0.055, { mat: new THREE.MeshBasicMaterial({ map: t }), flat: true }); h.box(s * 0.7, 0.1, 0.5, '#c98f52', x || 0, 0.05, z);
  };

  /* ---------- things to count ---------- */
  F.apple = (h, x, y, z, c, r) => { r = r || 0.21; h.ball(r, c, x, y + r * 0.95, z, { m: 'plastic' }).scale.y = 0.92; h.rod(0.018, 0.022, r * 0.7, '#6b4a2b', x, y + r * 2.05, z); };
  F.apples = (h, n, x, z, c, per) => { per = per || 3; for (let i = 0; i < n; i++) F.apple(h, x + (i % per) * 0.52, 0, z + Math.floor(i / per) * 0.52, c); };
  // a box made of small cubes: nx, ny, nz of them, each u wide. x, y, z = left, bottom, back corner
  let cellT = null;
  F.blocks = (h, nx, ny, nz, u, c, x, y, z, o) => {
    cellT = cellT || (() => { const t = C.canvas(64, 64, (q) => { q.fillStyle = '#6f7480'; q.fillRect(0, 0, 64, 64); q.fillStyle = '#fff'; q.fillRect(3, 3, 58, 58); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
    const g = new THREE.BoxGeometry(nx * u, ny * u, nz * u), a = g.attributes.uv, S = [[nz, ny], [nz, ny], [nx, nz], [nx, nz], [nx, ny], [nx, ny]]; for (let i = 0; i < 24; i++) { const s = S[Math.floor(i / 4)]; a.setXY(i, a.getX(i) * s[0], a.getY(i) * s[1]); }
    return h.put(g, c, x + (nx * u) / 2, (y || 0) + (ny * u) / 2, z + (nz * u) / 2, Object.assign({ map: cellT }, o));
  };
  F.ones = (h, n, u, c, x, z, per) => { for (let i = 0; i < n; i++) F.blocks(h, 1, 1, 1, u, c, x + (i % per) * u * 1.35, 0, z + Math.floor(i / per) * u * 1.35); };
  F.rods = (h, n, u, c, x, z) => { for (let i = 0; i < n; i++) F.blocks(h, 10, 1, 1, u, c, x, 0, z + i * u * 1.45); };
  F.slice = (h, r, a, b, t, c, x, y, z, o) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(0, 0, r, a, b, false); s.lineTo(0, 0); const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 40 }); g.rotateX(-PI / 2); return h.put(g, c, x, y, z, o); };

  /* ---------- lessons ---------- */
  // a demo that draws itself again when a control changes: draw(h, v) and eq(v) = what the cubes say
  F.demo = (d) => {
    const draw = (X, v, first) => {
      if (X.cur) { X.b.g.remove(X.cur); X.cur.traverse((m) => { if (m.isMesh && m.geometry) m.geometry.dispose(); }); } const g = (X.cur = new THREE.Group()), h = C.builder(g); X.b.g.add(g); d.draw(h, v);
      if (d.eq) { const e = d.eq(v), n = [...e].length; F.chain(h, n); F.row(h, e, 0, n, d.tone); } X.hop = first || d.ui.some((u) => u.type === 'range') ? 0 : 1;
    };
    return Object.assign({ view: [0, 1.05, 1], hideAll: true }, d, {
      start(p, X) {
        p.pcs.forEach((q) => { q.g.visible = false; }); const v0 = {}; d.ui.forEach((u) => { v0[u.k] = u.v || 0; });
        // the picture has to hold the smallest and the biggest setting
        const all = [v0], box = new THREE.Box3(); d.ui.forEach((u) => { const vals = u.type === 'range' ? [u.min, u.max] : u.type === 'pick' ? u.list.map((_, i) => i) : [0, 1]; all.slice().forEach((v) => vals.forEach((x) => { if (all.length < 40) all.push(Object.assign({}, v, { [u.k]: x })); })); });
        all.concat(v0).forEach((v) => { draw(X, v, true); X.cur.updateMatrixWorld(true); box.union(new THREE.Box3().setFromObject(X.cur)); }); this.box = [box.min.toArray(), box.max.toArray()]; X.key = JSON.stringify(v0);
      },
      tick(p, X, v, dt) { const k = JSON.stringify(v); if (k !== X.key) { X.key = k; draw(X, v); if (X.hop) { X.pop(); if (d.speak) X.say(d.speak(v)); } } X.hop = Math.max(0, X.hop - dt * 3.2); X.cur.position.y = X.hop * X.hop * 0.7; },
    });
  };
  const part = (id, o) => C.part(id, Object.assign({ fwd: true, view: [0, 1.0, 1] }, o)), many = (s) => ([...s].length > 1 ? 'Cubes ' : 'Cube ') + s;
  // a word: cubes = [letters, what they do, clue]
  F.word = (id, o) => {
    const n = o.word.length; let at = 0; if (o.cubes.map((c) => c[0]).join('') !== o.word) throw new Error('cubes do not spell ' + o.word);
    const pieces = [C.P('Picture and slots', `This is the word ${o.word}. It needs ${n} cubes, so there are ${n} slots.`, 'holds the cubes', (h) => { F.card(h, o.pic, 0, -0.55); F.chain(h, n); })];
    o.cubes.forEach(([s, d, clue, tone]) => { const a = at; at += s.length; pieces.push(C.P(many(s), d, clue, (h) => F.row(h, s, a, n, tone || (s.length > 1 ? TONE.two : null)), { out: [F.X(a + (s.length - 1) / 2, n) * 0.35, 1.25, 0.5], sym: s })); });
    const L = o.swaps, tones = {}; o.cubes.forEach((c) => { tones[c[0]] = c[3] || (c[0].length > 1 ? TONE.two : null); });
    part(id, { n: o.n, tag: o.tag, star: o.star, what: o.what, win: `You built the word ${o.word}.`, pieces, quiz: o.quiz,
      demo: F.demo({ t: o.t, ui: [{ k: 'w', type: 'pick', label: 'Choose a word', list: L.map((x) => x[0]), v: 0 }], speak: (v) => L[v.w][0], draw: (h, v) => { const [w, pic, , marks] = L[v.w], m = [...w].length; F.card(h, pic, 0, -0.55); F.chain(h, m); let a = 0, was = 0; (marks || [...w]).forEach((s) => { const t = s in tones ? tones[s] : s.length > 2 && was < 3 ? TONE.c : s.length > 1 ? TONE.two : null; F.row(h, s, a, m, t); a += s.length; was = s.length; }); }, read: (v) => `<b>${L[v.w][0]}</b>: ${L[v.w][2]}` }) });
  };
  // a sum: eq = the whole line, steps = [name, what, clue, make(h)] or [cubes, what, clue]
  F.sum = (id, o) => {
    const n = [...o.eq].length; let at = 0; const pieces = [C.P('Slots', o.slots || `${n} empty slots, one for each cube of the sum.`, 'holds the cubes', (h) => { F.chain(h, n); if (o.base) o.base(h); })], SAY = { '+': 'Plus cube', '−': 'Minus cube', '×': 'Times cube', '÷': 'Divide cube', '=': 'Equals cube' };
    o.steps.forEach(([a, d, clue, make]) => { if (make) { pieces.push(C.P(a, d, clue, make, { out: [0, 1.1, 0], sym: /^Layer/.test(a) ? 'layer' : null })); return; } const p = at, len = [...a].length; if ([...o.eq].slice(p, p + len).join('') !== a) throw new Error(id + ': ' + a + ' is not next in ' + o.eq); at += len; pieces.push(C.P(SAY[a] || many(a), d, clue, (h) => F.row(h, a, p, n), { out: [F.X(p + (len - 1) / 2, n) * 0.3, 1.25, 0.5], sym: a })); });
    if (at !== n) throw new Error(id + ': the sum is not complete');
    part(id, { n: o.n, tag: o.tag, star: o.star, what: o.what, win: `You built ${o.eq}.`, pieces, quiz: o.quiz, demo: F.demo(o.demo) });
  };
  F.words = {}; F.eqs = {};
})();
