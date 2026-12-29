/* Light sensor */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, PI = Math.PI;
  // a place on the light cell: u along the end of the board, v up its face, w out of its face (the face looks away from the pins, nose down by 15 degrees)
  const cell = (u, v, w) => [-18.62 - 0.2588 * v - 0.9659 * w, 3.4 + 0.9659 * v - 0.2588 * w, 0.08 + u];
  // the seven strokes of the wavy line, and how the current crosses each of them: from the comb with the left leg to the comb with the right leg
  const S = 0.55, row = (i) => S * (3 - i), CROSS = [0.5, -0.45, 0.3, -0.3, 0.3, -0.45, 0.5];
  const way = (i) => { const e = i % 2 ? -1 : 1, a = row(i) - e * (i === 6 ? 0.2 : S / 2), b = row(i) + e * (i === 0 ? 0.2 : S / 2), side = (v) => (Math.abs(v) > 1.7 ? 1.25 : 1.5), w = 1.98; return [cell(-1.55, 0, 2.1), cell(-1.56, a * 0.5, w), cell(-side(a), a, w), cell(CROSS[i] - 0.12, a, w), cell(CROSS[i], (a + b) / 2, w), cell(CROSS[i] + 0.12, b, w), cell(side(b), b, w), cell(1.56, b * 0.5, w), cell(1.55, 0, 2.1)]; };
  const BULB = [-30, 6.2, -3.6], ALL = [[[-31.5, 0, -8], [19, 9.5, 6]], [-0.9, 0.58, 1]], NEAR = [[[-22.6, 0.6, -2.6], [-18.4, 5.9, 2.8]], [-1, 0.2, 0.62]];
  C.part('light', {
    n: 'Light sensor', tag: 'Sees bright and dark', model: 'light', view: [-1, 0.8, 0.85], size: '32 mm long and 14 mm wide, without the cell and the pins',
    what: 'This is an eye that only knows bright and dark. SoCo turns its signal into a number: a big number for bright, a small number for dark.',
    pieces: [
      P('Blue board', 'It carries all the small parts and joins them with copper lines under the blue lacquer. The rough white edge shows where it was broken off a bigger board.', 'carries all the small parts', { out: [0, 0, 0] }),
      P('Pins', 'Four metal legs for the wires: power, ground and two signals. One signal says how bright it is, the other one says only yes or no.', 'takes the wires to the Controller', { out: [4, 8, 0] }),
      P('Small chip', 'It compares the light with your setting: brighter or darker? Then it says yes or no.', 'compares bright and dark', { out: [2, 8, 4] }),
      P('Two small lights', 'One shines when the sensor has power. The other one shines when it is brighter than your setting.', 'shows with light what is going on', { out: [3, 11, 0] }),
      P('Setting screw', 'Turn the white cross with a small screwdriver to choose how dark is “dark”. The marks round it go from 0 to 10.', 'you can turn with a screwdriver', { out: [6, 18, 0] }),
      P('Light cell', 'A white disc of ceramic with a thin brown layer on its face. Light lets electricity through this layer. In the dark it lets almost nothing through.', 'has a brown layer that feels light', { out: [7, 17, 0], zoom: 2 }),
      P('Metal combs', 'Two combs of thin metal that never touch. The wavy gap between them is the famous wavy line. Electricity has to cross the brown layer there.', 'looks like two combs that never touch', { out: [8, 29, 0], zoom: 2 }),
      P('Clear coat', 'Clear resin, like thick varnish. It keeps water and fingers away and lets the light in.', 'is clear and keeps water out', { out: [7, 41, 0], zoom: 2 }),
    ],
    demo: {
      t: 'More light on the cell: more current crosses the wavy line, and the number goes up. The second small light comes on when it is brighter than your setting. Turn the screw and try it.',
      ui: [{ k: 'l', type: 'range', label: 'Light on the cell', min: 0, max: 100, step: 5, v: 70, unit: '%' }, { k: 's', type: 'range', label: 'Setting screw', min: 0, max: 100, step: 5, v: 40 }, { k: 'c', type: 'pick', label: 'Look at', list: ['The whole sensor', 'The light cell'], v: 0 }],
      hide: ['Clear coat'], box: ALL[0], view: ALL[1],
      start(p, X) {
        // a small bulb in front of the cell
        const [x, y, z] = BULB; X.b.cyl(3.4, 3.7, 1.3, '#24262b', x, 0.65, z); X.b.turn([[0, 0], [1.75, 0], [1.75, 0.25], [1.95, 0.45], [1.75, 0.65], [1.95, 0.85], [1.75, 1.05], [1.95, 1.25], [1.75, 1.45], [1.6, 1.8], [0, 1.8]], '#c9a24e', x, 1.3, z, { m: 'metal' });
        X.b.turn([[0, 0], [1.45, 0], [1.6, 0.6], [2.3, 1.7], [2.75, 3.1], [2.5, 4.5], [1.7, 5.5], [0.7, 6], [0, 6.05]], '#fff6e0', x, 3.05, z, { m: 'glass', op: 0.3 });
        for (const e of [-1, 1]) X.b.wire([[x + e * 0.35, 3, z], [x + e * 0.45, 4.6, z], [x + e * 0.95, 6.2, z]], 0.07, '#8f959c', { m: 'metal' }); X.hot = new T.MeshBasicMaterial({ color: '#3a2a1c', toneMapped: false }); const w = []; for (let i = 0; i <= 60; i++) { const a = (i / 60) * 7 * 2 * PI; w.push(new T.Vector3(x - 0.95 + (1.9 * i) / 60, 6.2 + Math.cos(a) * 0.17, z + Math.sin(a) * 0.17)); } X.shape(new T.TubeGeometry(new T.CatmullRomCurve3(w), 200, 0.045, 6), '', [0, 0, 0], { mat: X.hot, flat: true });
        X.halo = X.glow('#ffdf9a', 24, BULB); X.core = X.glow('#fff3cf', 8, BULB); X.lamp = X.spot('#ffe2ae', [x + 1.5, y + 1, z + 1], 32);
        // its light falls on the face of the cell
        const a = new T.Vector3(x, y, z), b = new T.Vector3(...cell(0, 0, 1.95)), d = b.clone().sub(a), len = d.length(); X.beam = new T.MeshBasicMaterial({ color: '#ffe9b4', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false }); const m = X.shape(new T.CylinderGeometry(2.35, 1.1, len, 48, 1, true), '', a.clone().add(b).multiplyScalar(0.5).toArray(), { mat: X.beam, flat: true }); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); m.receiveShadow = false;
        // the current: from the power pin to the cell, across the wavy line, and back to ground under the board
        X.in = X.flow([[23, 6.7, -3.79], [13.4, 6.7, -3.79], [12.3, 5.9, -3.79], [12.3, 3.6, -3.79], [9, 3.45, -1.6], [2.4, 3.45, 0.85], [-7.6, 3.45, 0.85], [-9, 3.75, 1.55], [-12, 3.75, 1.55], [-14.4, 3.5, -0.6], [-15.45, 4.3, -1.19], [-16.9, 4.25, -1.3], cell(-1.55, 0, -0.3)], 26, '#ffd21f', 0.46);
        X.out = X.flow([cell(1.55, 0, -0.3), [-16.9, 4.25, 1.5], [-15.45, 4.3, 1.35], [-15.4, 1.1, 1.35], [-12, 0.9, 1], [12.3, 0.9, -1.25], [12.3, 5.9, -1.25], [13.4, 6.7, -1.25], [23, 6.7, -1.25]], 26, '#ffd21f', 0.46);
        X.ways = CROSS.map((q, i) => X.flow(way(i), 7, '#ffe02a', 0.17, { round: 0.12 }));
        X.green = X.glow('#36ff74', 9, [6.15, 4, 5.02]); X.red = X.glow('#ff4030', 6, [6.2, 4, -4.9]);
        // what SoCo reads
        X.m = X.meter([12, 0, -12]); X.b.wire([[23.4, 6.7, 3.83], [25.4, 6.4, 3.5], [27.4, 2.6, 0.6], [26, 0.7, -6], [20, 0.7, -11], [13, 1, -13.4]], 0.62, '#eab917'); X.b.box(7, 2.4, 2.4, '#1b1c1f', 20.4, 6.7, 3.83, { e: 0.2 }); X.k = 0; X.cam = 0; X.a = 0;
      },
      tick(p, X, v, dt) {
        const want = v.l / 100, on = v.l > v.s, f = Math.min(1, dt * 6); X.k += (want - X.k) * f; X.a += ((50 - v.s) / 100 - X.a) * f; const k = X.k;
        if (X.cam !== v.c) { X.cam = v.c; X.look(...(v.c ? NEAR : ALL)); }
        X.hot.color.setRGB(0.25 + 1.6 * k, 0.16 + 1.15 * k, 0.1 + 0.6 * k); X.halo.set(k * 0.75); X.core.set(k * 0.9); X.lamp.set(k * (v.c ? 0.22 : 0.6)); X.beam.opacity = k * (v.c ? 0.04 : 0.15); X.dim(0.5 + 0.5 * k);
        const s = k < 0.02 ? 0.004 : 0.012 + 0.1 * k; X.in.set(s); X.out.set(s); X.ways.forEach((w, i) => w.set(k * 7.6 > [3, 1, 5, 0, 6, 2, 4][i] ? 0.03 + 0.24 * k : 0));
        p.h('rotor').turn('y', X.a * 1.5 * PI); p.h('lamp-power').light('#ff2a1c', 1.8); X.red.set(0.5); p.h('lamp-signal').light('#22ff5a', on ? 2.4 : 0); X.green.set(on ? 0.85 : 0); X.m.set(want, v.l + '');
      },
      read: (v) => `SoCo gets <b>${v.l}</b>. ${v.l > v.s ? 'That is brighter than your setting: the second light is <b>on</b>.' : 'That is not brighter than your setting: the second light is <b>off</b>.'}`,
    },
    quiz: ['It gets dark. What does the number do?', 'It gets smaller', 'It gets bigger', 'It turns red'],
  });
})();
