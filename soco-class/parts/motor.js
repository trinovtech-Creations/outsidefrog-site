/* Motor with fan. The shaft lies along x, 29 mm above the table. Angles round the shaft: 0 = away from the viewer, 90 = up, 180 = towards the viewer */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, PI = Math.PI, RAD = PI / 180, H = 29, RED = '#ff3b2b', BLUE = '#2f72ff', POLES = [100, 220, 340];
  const on = (a, r, x) => [x, r * Math.sin(a * RAD), -r * Math.cos(a * RAD)];                  // a point round the shaft
  C.part('motor', {
    n: 'Motor with fan', tag: 'Makes things move', model: 'motor', view: [-0.62, 0.42, 1], size: 'the motor is 25 mm long, the fan is 50 mm wide',
    what: 'A motor turns electricity into movement. Magnets push and pull coils of wire, so the shaft spins and turns the fan.',
    pieces: [
      P('Stand', 'It holds the motor firmly and high enough, so the blades do not hit the table.', 'lifts the motor above the table', { out: [0, 0, 0] }),
      P('Metal case', 'A steel cup that holds the motor together and keeps the magnets in place. The shaft comes out of its round nose.', 'is the steel cup outside', { out: [0, 14, 0] }),
      P('Two magnets', 'Two curved magnets, dark grey like stone. One pulls, the other one pushes. They do not move. A thin spring presses them against the case.', 'pulls and pushes but does not move', { out: [-20, 28, 0] }),
      P('Spinning coil', 'Three coils of copper wire on an iron core. With electricity they become magnets, so the two outside magnets make them turn.', 'becomes a magnet and turns', { out: [32.5, 15, 0] }),
      P('End cap with brushes', 'Two thin copper springs, called brushes, touch the turning part and bring electricity to the coils.', 'brings electricity to the coils', { out: [18, -9, 4] }),
      P('Fan', 'The blades push the air. This motor is fast but weak. To drive a wheel, it needs gears.', 'pushes the air', { out: [-16, 0, 0] }),
    ],
    demo: {
      t: 'Look inside, in slow motion. Red pulls blue, and the same colours push each other away. After every half turn a coil gets its current the other way round, so it never stops.',
      ui: [{ k: 's', type: 'range', label: 'Power', min: -100, max: 100, step: 10, v: 60, unit: '%' }, { k: 'all', type: 'toggle', on: 'Look inside slowly', off: 'See the fan at work' }],
      xray: { 'Metal case': 0.15, 'End cap with brushes': 0.28, Stand: 0.4, 'Two magnets': 1 }, box: [[-15, 19, -8], [17, 40, 8]], view: [-0.26, 1.02, 1],
      start(p, X) {
        // two wires, soldered to the two terminals
        for (const [s, c] of [[-1, '#c9241d'], [1, '#1d1e21']]) { X.B.wire([[12.6, 37.2, s * 6.3], [12.9, 38.7, s * 7], [15.5, 39.6, s * 9], [23, 31, s * 11.5], [31, 9, s * 11], [44, 0.7, s * 8], [80, 0.65, s * 7]], 0.6, c); X.B.ball(0.95, '#cfd3d7', 12.6, 37.55, s * 6.4, { m: 'metal' }).scale.set(1, 0.7, 1); }
        // the way of the current: wire, terminal, brush. Which way it goes depends on the slider
        const way = (s) => [[80, 1.2, s * 7], [44, 1.2, s * 8], [31, 9.6, s * 11], [23, 31.6, s * 11.5], [15.5, 40.1, s * 9], [12.6, 37.9, s * 6.6], [12.6, 37, s * 4.2], [12.6, 36.8, s * 2.8], [12.6, 34.4, s * 2.4], [12.6, 29.5, s * 1.95]], o = { over: true, round: 0.35 };
        X.a1 = X.flow(way(-1), 34, '#ffd21f', 0.8, o); X.a2 = X.flow(way(1).reverse(), 34, '#ffd21f', 0.8, o); X.dots = X._g.children.slice(-2);
        // on the turning part: a coloured glow on each iron foot, its letter, and the current that runs round its coil
        const G = (X.G = X.b.group(0, H, 0)), flat = (c, k) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: k, depthWrite: false, toneMapped: false });
        X.poles = POLES.map((a) => {
          const g = new T.CylinderGeometry(6.6, 6.6, 9.3, 28, 1, true, (a + 180 - 45.5) * RAD, 91 * RAD); g.rotateZ(-PI / 2);
          const foot = X.shape(g, '', [1.1, 0, 0], { mat: flat(RED, 0), in: G, flat: true }), sign = ['N', 'S'].map((t) => X.b.text(t, 4.6, 4.6, ...on(a, 6.8, 1.1), { r: [(a + 180) * RAD, 0, 0], in: G }));
          const u = on(a, 1, 0), t = on(a + 90, 1, 0), ring = [[-4, 3.7], [0, 3.8], [4, 3.7], [5.9, 2.6], [6.5, 0], [5.9, -2.6], [4, -3.7], [0, -3.8], [-4, -3.7], [-5.9, -2.6], [-6.5, 0], [-5.9, 2.6], [-4, 3.7]].map(([x, w]) => [1.1 + x, u[1] * 3.75 + t[1] * w, u[2] * 3.75 + t[2] * w]);
          const f = X.flow(ring, 13, '#ffe04a', 0.62, { round: 0.3 }); G.add(X._g.children[X._g.children.length - 1]); return { a, foot, sign, f };
        });
        // the fixed magnets: a glow and a letter
        X.sign = [X.b.text('S', 4, 4, 0.7, H + 9.55 * Math.sin(158 * RAD), -9.55 * Math.cos(158 * RAD), { r: [338 * RAD, 0, 0] }), X.b.text('N', 2.3, 2.3, 0.7, H + 5.78, -5.96, { r: [-46.5 * RAD, 0, 0] })];
        X.air = X.waves([-20, H, 0], [-1, 0, 0], '#8fd0ff', 26, 13); X.back = X.waves([-26, H, 0], [1, 0, 0], '#8fd0ff', 20, 13);
        // what gets see-through (the brushes stay solid)
        const mats = (n) => p.pcs.find((q) => q.n === n).mats, brush = [...p.h('brush1').mats, ...p.h('brush2').mats]; brush.forEach((m) => SoCoModels.see(m, 1));
        X.thin = [[mats('Metal case'), 0.15], [mats('End cap with brushes').filter((m) => !brush.includes(m)), 0.28], [mats('Stand'), 0.4]];
        X.s = 0; X.turn = 0; X.k = 1; X.was = 1; X.wait = 0; X.m = -1;
      },
      tick(p, X, v, dt) {
        const go = Math.abs(v.s) > 10 ? v.s / 100 : 0, dir = Math.sign(v.s), inside = v.all ? 0 : 1;
        if (inside !== X.was) { X.was = inside; if (inside) X.look([[-15, 19, -8], [17, 40, 8]], [-0.26, 1.02, 1]); else X.look([[-32, 3, -20], [17, 54, 20]], [-0.75, 0.4, 1]); }
        X.k += (inside - X.k) * Math.min(1, dt * 6); X.s += (go * (inside ? 0.34 : 3.4) - X.s) * Math.min(1, dt * 3); X.turn += X.s * 2 * PI * dt;
        p.h('rotor').turn('x', X.turn); p.h('fan').turn('x', X.turn); X.G.rotation.x = X.turn;
        const k = X.k > 0.97 ? 1 : X.k < 0.03 ? 0 : X.k; if (k !== X.m) { X.m = k; X.thin.forEach(([L, o]) => L.forEach((m) => { const f = 1 - (1 - o) * k; SoCoModels.see(m, f); m.depthWrite = f > 0.55; })); p.h('magnet1').light(BLUE, 0.62 * k); p.h('magnet2').light(RED, 0.5 * k); X.sign.forEach((m) => { m.visible = k > 0.5; }); X.dots.forEach((m) => { m.material.depthTest = k < 0.5; }); }
        // which coil gets how much current: its two ends lie on segments 60 degrees before and behind it, the brushes stand at 0 and 180
        const calm = k * Math.max(0, Math.min(1, (0.6 - Math.abs(X.s)) * 5)), power = v.s ? 0.45 + 0.55 * Math.abs(v.s) / 100 : 0;
        X.poles.forEach((q) => { const d = ((((q.a + X.turn / RAD) % 360) + 360) % 360), full = Math.abs((d % 180) - 90) < 30 ? 1 : 0.5, i = (d < 180 ? 1 : -1) * full * dir; q.foot.material.color.set(i > 0 ? RED : BLUE); q.foot.material.opacity = calm * power * (0.3 + 0.4 * full) * (v.s ? 1 : 0); q.sign[0].visible = calm > 0.4 && i > 0; q.sign[1].visible = calm > 0.4 && i < 0; q.f.set(calm > 0.4 ? -i * (0.08 + 0.12 * Math.abs(v.s) / 100) : 0); });
        const c = v.s ? dir * (0.03 + 0.05 * Math.abs(v.s) / 100) : 0; X.a1.set(c); X.a2.set(c);
        X.wait -= dt; if (!inside && Math.abs(X.s) > 0.7 && X.wait < 0) { X.wait = 1.05 - 0.6 * Math.abs(go); (X.s > 0 ? X.air : X.back).send(0.5 + 0.5 * Math.abs(go)); }
      },
      read: (v) => (!v.s ? 'M1 = 0: no current, no magnets in the coils. The motor <b>stands still</b>.' : Math.abs(v.s) <= 10 ? `M1: <b>${v.s}%</b>. That is too little to start. A real motor only hums now.` : v.s > 0 ? `M1: <b>${v.s}%</b>, forward. The fan blows the air away from the motor.` : `M1: <b>${v.s}%</b>, backward. Now the air comes towards the motor.`),
    },
    quiz: ['What makes the coil turn?', 'Magnets pull and push it', 'The fan blows it round', 'It is wound up like a toy'],
  });
})();
