/* Breadboard. The holes are named as on the board: j10 = row j, number 10. Places in millimetres: [right, up, towards the viewer], the same as in cad/breadboard.py */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, V = C.V, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TOP = 9.25, X10 = -52.07, X11 = -49.53, J = 13.97, F = 3.81, E = -3.81, LINE = 24.4, AMBER = '#ff8a08', BLUE = '#2a7dff', FAR = [[[-73, 0, -45], [-13, 24, 27]], [0.45, 0.8, 1]];
  // where the wires go: red, black, are they joined?, the springs that they push apart; what one reads from far and from near; the camera for the near look
  const WAY = [
    { red: [X10, J, 'hot-j'], black: [X10, F, 'hot-f'], ok: 1, read: 'Red in <b>j10</b>, black in <b>f10</b>. One strip lies under both, so they are <b>joined</b>.', near: 'Two springs press on each pin. Both pins touch the <b>same strip</b>, so the current gets through.', box: [[-56.5, 0.5, 1], [-47.6, 12.5, 16.5]], view: [0.5, 0.42, 1] },
    { red: [X10, J, 'hot-j'], black: [X11, F, 'next-f'], ok: 0, read: 'Red in <b>j10</b>, black in <b>f11</b>. These strips lie side by side and do not touch: <b>not joined</b>.', near: 'Each pin sits in a strip of its own. There is a <b>gap</b> between them, so no current gets through.', box: [[-55.5, 0.5, 1], [-46, 12.5, 16.5]], view: [0.4, 0.5, 1] },
    { red: [X10, J, 'hot-j'], black: [X10, E, 'across-e'], ok: 0, read: 'Red in <b>j10</b>, black in <b>e10</b>. The groove is between the two strips: <b>not joined</b>.', near: 'Each pin sits in a strip of its own. The strips end at the <b>groove</b>, so no current gets through.', box: [[-58, 0.5, -16], [-46, 12.5, 16.5]], view: [1, 0.55, 0.85] },
    { red: [-55.88, LINE, 'rail5-7'], black: [-38.1, LINE, 'rail5-13'], ok: 1, read: 'Both wires are in the same long line, so they are <b>joined</b>. Use such a line for power or for GND.', near: 'A long strip has springs for many holes. Both pins touch the <b>same strip</b>, so the current gets through.', box: [[-59, 0.5, 20], [-35, 12.5, 28.5]], view: [0.75, 0.5, 1] },
  ];
  const SPRING = ['hot-j', 'hot-f', 'next-f', 'across-e', 'rail5-7', 'rail5-13'], STRIP = { hot: [], next: [], across: [], rail5: [] }, OTHERS = ['a', 'b', 'rail1', 'rail2', 'rail3', 'rail4', 'rail6', 'rail7', 'rail8']; Object.keys(STRIP).forEach((n) => { STRIP[n] = [n, ...SPRING.filter((q) => q.startsWith(n)).flatMap((q) => [q + '-1', q + '-2'])]; });
  // how far the pin (0.64 mm thick, 6.2 mm long, with a slim tip) pushes a spring aside when the plug is still 'up' mm above the board; the springs meet 2.16 mm below the top
  const push = (up) => { const t = (4.04 - up) / 0.7; return t <= 0 ? 0 : Math.asin((0.1325 + 0.17 * Math.min(1, t)) / 4.85); };
  const M = window.SoCoModels, mats = (p, n) => p.pcs.find((q) => q.n === n).mats, PLASTIC = ['Middle block', 'Front rail block', 'Back rail block'], METAL = ['Short metal clips', 'Long metal rails'], tint = new T.Color();
  // a strip that carries the light: q = 0 plain metal, 1 = coloured metal that glows. 'front': it is drawn after the see-through plastic, so that its colour stays strong
  const paint = (h, c, q, k) => h.mats.forEach((m) => { const u = m.userData; if (!u.col) u.col = m.color.clone(); tint.set(c); m.color.copy(u.col).lerp(tint, q); m.emissive.copy(u.base.e).lerp(tint, q); m.emissiveIntensity = u.base.i + (k - u.base.i) * q; });
  const front = (h, on) => { h.node.traverse((o) => { if (o.isMesh) o.renderOrder = on ? 3 : 0; }); h.mats.forEach((m) => { M.see(m, on ? 0.999 : 1); m.depthWrite = true; }); };

  C.part('breadboard', {
    n: 'Breadboard', tag: 'Join parts without glue', model: 'breadboard', view: [0.3, 0.72, 1], focus: [[-76, 0, -30], [76, 9.3, 30]], size: 'about 17 cm long and 6 cm wide',
    what: 'Here you put electronic parts together without glue or solder. Push their legs into the holes, and metal strips inside join them.',
    pieces: [
      P('Paper cover', 'Peel it off if you want to stick the board down for good.', 'covers the sticky side', { out: [0, 0, 0] }),
      P('Sticky foam', 'Soft sticky foam, less than 1 mm thick. It closes the board from below and holds the metal inside.', 'holds the metal inside', { out: [0, 25, 0] }),
      P('Short metal clips', 'There are 128 of them. Each one hides under five holes and has two springs for every hole. Everything you push into these five holes is joined.', 'joins five holes in a column', { out: [0, 50, 0] }),
      P('Long metal rails', 'They run along the edges and join a long line of holes. Use one line for power and one for ground (GND). On many boards a line ends in the middle.', 'joins a long line of holes', { out: [0, 50, 0] }),
      P('Middle block', 'It has the rows a to j and the numbers 1 to 60. Every hole is a small funnel that guides the wire down between two springs. The groove in the middle keeps the two halves apart.', 'has the groove and the rows a to j', { out: [0, 80, 0] }),
      P('Front rail block', 'Two long lines of holes for power and GND. It hooks onto the middle block.', 'has two long lines of holes', { out: [0, 80, 12], sym: 'rail' }),
      P('Back rail block', 'The same again for the other side. Its round knobs fit into the next breadboard, so you can make a bigger one.', 'has two long lines of holes', { out: [0, 80, -12], sym: 'rail' }),
    ],
    demo: {
      t: 'The meter beeps when the two wires are joined. Put the black wire into different holes and find out which ones are joined inside.',
      ui: [{ k: 'w', type: 'pick', label: 'Black wire', list: ['Same strip', 'Next column', 'Over the groove', 'Long line'], v: 0 }, { k: 'near', type: 'toggle', on: 'Look from further away', off: 'Look closely' }, { k: 'out', type: 'toggle', on: 'Push the black wire in', off: 'Pull the black wire out' }],
      xray: { 'Middle block': 0.4, 'Front rail block': 0.4, 'Back rail block': 0.4 }, props: ['jumper'], box: FAR[0], view: FAR[1],
      start(p, X) {
        const at = [-29, 0, -44], W = 32; X.m = X.meter(at, W); const tube = (c) => X.shape(new T.BufferGeometry(), c, [0, 0, 0], { m: 'plastic' });
        // a wire from its plug, in a bow, to the meter's foot
        const bow = (a, side) => { const e = V(at[0] + side * 6, 1.7, at[2] + W * 0.09), b = V(a.x, TOP + a.up + 11.5, a.z); return new T.CubicBezierCurve3(b, b.clone().add(V(0, 30, 0)), e.clone().add(V(0, 16, 20)), e); };
        X.plug = ['red', 'black'].map((k, i) => { const w = WAY[0][k], s = { k, x: w[0], z: w[1], up: 0, was: '', side: i ? 1 : -1, g: X.prop('jumper', [w[0], TOP, w[1]]), tube: tube(i ? '#1c1d21' : '#c9211d') }; s.lay = () => { const key = [s.x, s.z, s.up].map((q) => q.toFixed(2)).join(); if (key === s.was) return; s.was = key; s.g.g.position.set(s.x, TOP + s.up, s.z); s.tube.geometry.dispose(); s.tube.geometry = new T.TubeGeometry(bow(s, s.side), 46, 0.65, 10); s.tube.geometry.userData.drawn = 1; }; return s; });
        // the way of the current: down the red wire, through a spring into the strip, up through the other spring
        const wire = (w, side) => bow({ x: w[0], z: w[1], up: 0 }, side).getPoints(16).map((q) => q.toArray());
        const inside = (w, s) => { const [x, z] = w, a = z === LINE ? [0, 1] : [1, 0], at = (u, y) => [x + a[0] * u * s, y, z + a[1] * u * s]; return [at(0, TOP + 8), at(0, 7.6), at(0.34, 7), at(0.8, 4.9), at(0.85, 2), at(0.4, 1.1)]; };
        const dots = (...a) => { const f = X.flow(...a); X._g.children[X._g.children.length - 1].material.transparent = true; return f; };   // drawn after the lit strips
        X.f = [0, 3].map((n) => { const w = WAY[n], path = [...wire(w.red, -1).reverse(), ...inside(w.red, 1), ...inside(w.black, -1).reverse(), ...wire(w.black, 1)], near = [...inside(w.red, 1), ...inside(w.black, -1).reverse()]; return [n, dots(path, 44, '#ffd21f', 1, { over: 1 }), dots(near, n ? 24 : 18, '#ffe14a', 0.34, { over: 1, round: 0.4 })]; });
        X.beep = 0; X.joined = 0; X.cam = ''; X.k = {}; X.c = {}; X.over = {};
      },
      tick(p, X, v, dt) {
        const w = WAY[v.w], quick = calm ? 1e3 : 1; let still = true;
        // a plug that has to change its hole goes up, over and down again
        X.plug.forEach((s) => { const [x, z] = w[s.k], d = Math.hypot(x - s.x, z - s.z), low = s.k === 'black' && v.out ? 9 : 0; if (d > 0.01) { still = false; s.up = Math.min(12, s.up + dt * 90 * quick); if (s.up > 8) { const k = Math.min(1, (dt * 130 * quick) / d); s.x += (x - s.x) * k; s.z += (z - s.z) * k; } } else { s.x = x; s.z = z; const e = low - s.up, m = dt * (d > 0.01 || low ? 40 : 34) * quick; s.up += Math.max(-m, Math.min(m, e)); if (Math.abs(low - s.up) > 0.05) still = false; } s.lay(); });
        // the springs of the holes where a pin is
        SPRING.forEach((n) => { const s = X.plug.find((q) => w[q.k][2] === n && Math.hypot(w[q.k][0] - q.x, w[q.k][1] - q.z) < 0.02), a = s ? push(s.up) : 0, rail = n[0] === 'r'; p.h(n + '-1').turn(rail ? 'x' : 'z', rail ? -a : a); p.h(n + '-2').turn(rail ? 'x' : 'z', rail ? a : -a); });
        const touch = X.plug.map((s) => (Math.hypot(w[s.k][0] - s.x, w[s.k][1] - s.z) < 0.02 && s.up < 3.6 ? w[s.k][2].split('-')[0] : '')), on = w.ok && touch[0] && touch[0] === touch[1] ? 1 : 0;
        // light: amber = the strip that the red wire touches, blue = another strip. From near only the strips in use are there
        METAL.forEach((n) => mats(p, n).forEach((m) => { m.userData.u.uApart.value = 1.5; }));
        Object.keys(STRIP).forEach((n) => {
          const c = touch[0] === n ? AMBER : touch[1] === n ? BLUE : '', q = (X.k[n] = (X.k[n] || 0) + ((c ? 1 : 0) - (X.k[n] || 0)) * Math.min(1, dt * 10)), on = q > 0.03, here = !v.near || w.red[2].startsWith(n) || w.black[2].startsWith(n); if (c) X.c[n] = c;
          STRIP[n].forEach((k) => { const h = p.h(k); paint(h, X.c[n] || AMBER, q, v.near ? 0.28 : 0.42); if (X.over[n] !== on) front(h, on); h.show(here); }); X.over[n] = on;
        });
        X.f.forEach(([n, far, near]) => { const go = on && n === v.w && still; far.set(go && !v.near ? 0.09 : 0); near.set(go && v.near ? 0.13 : 0); });
        X.m.set(on, on ? 'joined' : 'not joined'); if (on && !X.joined) X.beep = 0.35; X.joined = on; X.beep -= dt; X.tone(X.beep > 0 ? 1180 : 0, 0.012);
        const cam = v.near ? 'near' + v.w : 'far'; if (cam !== X.cam) { const was = X.cam; X.cam = cam; PLASTIC.forEach((n) => mats(p, n).forEach((m) => M.see(m, v.near ? 0.06 : 0.4))); OTHERS.forEach((h) => p.h(h).show(!v.near)); if (was) X.look(v.near ? w.box : FAR[0], v.near ? w.view : FAR[1]); }
      },
      stop(p) { Object.values(STRIP).flat().forEach((k) => front(p.h(k), false)); },
      read: (v) => (v.out ? 'The black pin is out of its hole. The springs have closed, and the meter is quiet.' : v.near ? WAY[v.w].near : WAY[v.w].read),
    },
    quiz: ['Two wires are in the same column, on the same side of the groove. Are they joined?', 'Yes, the metal strip joins them', 'No, never', 'Only when it is dark'],
  });
})();
