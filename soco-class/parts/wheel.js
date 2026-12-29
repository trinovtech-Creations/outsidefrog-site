/* Wheel motor that counts. The axle runs towards the viewer (z), 32.5 mm above the table: the wheel is in front (z 0 to 27), the counting board at the back (z -48 to -56).
   Angles round the axle: 0 = right (the driving direction), 90 = up. One turn of the motor = 12 counts = 1 cm of way */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, PI = Math.PI, RAD = PI / 180, H = 32.5, GOAL = [60, 120, 245], S1 = 228.75, S2 = 131.25;   // S1, S2: where the two sensors stand
  const RATIO = [-12 / 22, 120 / 484, -1200 / 10648, 12000 / 244904];                                          // how far gear 1, 2, 3 and the shaft with the wheel turn for one turn of the motor
  const LOOK = [                                                                                               // what to look at: box and direction for the camera, place of the counter, its size
    [[[-24, 6, -64], [24, 76, 28]], [1, 0.42, -0.24], [-6, 62, -36], 1],
    [[[-31, 19, -62], [17, 47, -46]], [0.5, 0.3, -1], [-22, 35.5, -56], 0.42],
    [[[-38, 0, -8], [86, 66, 38]], [0.24, 0.3, 1], [61, 33, 4], 1],
  ];
  /* 12 of the 24 poles as one shape: on the back of the disc and round its edge */
  const poles = (first) => {
    const pts = [], idx = [], ring = (r0, z0, r1, z1) => { for (let k = 0; k < 12; k++) for (let i = 0; i < 4; i++) { const n = pts.length / 3; for (const [r, z] of [[r0, z0], [r1, z1]]) for (const j of [i, i + 1]) { const a = (S1 + first + k * 30 + j * 3.75) * RAD; pts.push(r * Math.cos(a), r * Math.sin(a), z); } idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); } };
    ring(4.95, -56.28, 6.42, -56.28); ring(6.47, -56.26, 7.06, -55.66); ring(7.06, -55.6, 7.06, -52.4); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); g.setIndex(idx); return g;
  };
  C.part('wheel', {
    n: 'Wheel motor that counts', tag: 'Knows how far it went', model: 'wheel', view: [0.9, 0.4, -0.52], size: 'the wheel is 65 mm high',
    what: 'A small board counts the turns of this motor. So the robot knows how far each wheel has rolled, and can drive straight.',
    pieces: [
      P('Motor', 'It spins very fast, but it is weak. The tiny gear on its nose drives all the other gears. (The white stand is only for this lesson.)', 'spins fast but is weak', { out: [0, 0, 0] }),
      P('Counting board', 'Two small sensors feel each magnet pole that goes past and send a signal. The brain counts them: 1, 2, 3 … Two sensors also show if it turns forward or backward.', 'feels the magnet and sends signals', { out: [0, 0, -13] }),
      P('Magnet disc', 'It sits on the back of the motor and turns with it. 12 north poles and 12 south poles are hidden in it. You cannot see them.', 'is a magnet that turns with the motor', { out: [0, 0, -27] }),
      P('Gears', 'Small gears drive big gears, four times in a row. The motor turns 20 times, the wheel only once. So the wheel is slower, but much stronger.', 'make it slower but stronger', { out: [0, 0, 21] }),
      P('Gearbox case', 'It holds the ends of the axles, so the gears stay in each other. The shaft turns in the bronze ring.', 'holds the gears in place', { out: [0, 0, 48] }),
      P('Bracket', 'A bent piece of aluminium. Two screws hold the motor, and its wavy edge is screwed to the robot.', 'holds the motor on the robot', { out: [0, 34, 22] }),
      P('Wheel', 'The rubber grips the floor. Inside sits a brass hub with six sides, so the wheel cannot slip on the shaft. One turn moves the robot 20 centimetres.', 'has rubber and rolls', { out: [0, 0, 68] }),
    ],
    demo: {
      t: 'Choose how far, then press Drive. The board sends a signal for every small step: 12 steps are 1 centimetre. At the right number the brain stops the motor. Here it is 80 times slower than real, and every gear has a colour.',
      ui: [{ k: 'n', type: 'pick', label: 'How far', list: ['5 cm', '10 cm', '20 cm'], v: 0 }, { k: 'go', type: 'btn', label: 'Drive', val: 1 }, { k: 'see', type: 'pick', label: 'Look at', list: ['Gears', 'Counting board', 'Wheel'], v: 0 }],
      hide: ['Bracket'], xray: { 'Gearbox case': 0.13, Gears: 1, Motor: 1, 'Counting board': 1 }, box: LOOK[0][0], view: LOOK[0][1], lift: 0.5,
      start(p, X) {
        const flat = (c, k) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: k, depthWrite: false, toneMapped: false, side: T.DoubleSide });
        // the poles that nobody can see: red north, blue south
        X.ring = X.b.group(0, H, 0); X.pole = ['#ff3b2b', '#2f72ff'].map((c, i) => X.shape(poles(i * 15), '', [0, 0, 0], { mat: flat(c, 0.8), in: X.ring, flat: true }));
        // the measuring tape under the wheel, a red line where the wheel stands, a yellow dot on the tyre
        const map = C.canvas(2096, 288, (c) => {
          c.fillStyle = '#ffe58a'; c.fillRect(0, 0, 2096, 288); c.fillStyle = '#20242c'; c.textAlign = 'center'; c.font = '700 74px Inter, Verdana, sans-serif';
          for (let i = -2; i <= 252; i++) { const x = (i + 4) * 8, l = i % 10 ? (i % 5 ? 18 : 26) : 40; c.fillRect(x - 1.5, 186, 3, l); if (!(i % 10)) { c.fillRect(x - 2, 0, 4, 186); c.fillText(i / 10, x + (i ? 0 : 6), 284); } }
        });
        X.tape = X.shape(new T.PlaneGeometry(262, 36), '', [0, -0.08, 21], { mat: new T.MeshStandardMaterial({ map, roughness: 0.75 }), r: [-PI / 2, 0, 0], flat: true }); X.shape(new T.PlaneGeometry(0.9, 11.6), '', [0, -0.03, 33.2], { mat: flat('#e0201b', 1), r: [-PI / 2, 0, 0], flat: true });
        X.mark = X.b.group(0, H, 0); X.shape(new T.CircleGeometry(1.5, 28), '', [0, 29.1, 27.08], { mat: flat('#ffd21f', 1), in: X.mark, flat: true });
        // the counter
        X.disp = X.b.group(0, 0, 0); X.num = X.screen(46, 27, 0, 0, 0, 414, 243); X._g.children.slice(-2).forEach((m) => X.disp.add(m));
        // the two signal wires, yellow and green, from the board to the brain
        X.sig = [[2, '#fff2a8'], [3, '#a8ffc4']].map(([i, c]) => {
          const a = [15.3, H + (i - 2.5) * 2, -52.1], d = [34 + (i - 2.5) * 2.54, 1.27, -22.6], b = [a[0] + 15 + 1.5 * i, a[1] - 1.5, a[2]], e = [d[0], d[1] - 0.35, d[2] - 24 + 0.4 * i], L = [[-6.3, H + (i > 2 ? 6.3 : -6.3), -50.2], [3, H + (i > 2 ? 8.6 : -8.6), -50.2], [10, a[1], -50.4]];
          for (let k = 0; k <= 12; k++) { const t = k / 12, u = 1 - t; L.push([0, 1, 2].map((j) => a[j] * u ** 3 + 3 * b[j] * u * u * t + 3 * e[j] * u * t * t + d[j] * t ** 3)); } return X.flow(L, 9, c, 1.5, { over: true });
        });
        // see-through: the case and the back plate; every gear gets a colour
        const mats = (n) => p.pcs.find((q) => q.n === n).mats; mats('Motor').filter((m) => m.name === 'diecast').forEach((m) => { SoCoModels.see(m, 0.16); m.depthWrite = false; }); mats('Gearbox case').forEach((m) => { m.depthWrite = false; });
        [['gear1', '#5cc4ff'], ['gear2', '#7be07a'], ['gear3', '#ffa14d'], ['gear4', '#ff7a7a']].forEach(([n, c]) => p.h(n).colour(c));
        X.c = 0; X.s = 0; X.n = 0; X.was = -1; X.goal = GOAL[0]; X.wait = 0.9; X.key = '';
      },
      tick(p, X, v, dt) {
        if (v.go) { v.go = 0; X.c = 0; X.goal = GOAL[v.n]; X.wait = 0.01; }
        if (v.see !== X.was) { const [box, view, at, k] = LOOK[v.see]; if (X.was >= 0) { X.look(box, view); if (X.c >= X.goal) { X.c = 0; X.wait = 0.6; } } X.was = v.see; X.disp.position.set(...at); X.disp.rotation.y = Math.atan2(view[0], view[2]); X.disp.scale.setScalar(k); }
        const slow = v.see === 1; if (X.wait > 0) X.wait -= dt; const on = X.wait <= 0 && X.c < X.goal; X.s += ((on ? (slow ? 0.19 : 1.15) : 0) - X.s) * Math.min(1, dt * 6); if (!on) X.s = 0; X.c = Math.min(X.goal, X.c + X.s * dt * 12); X.n = Math.floor(X.c + 1e-6);
        const turn = X.c / 12, a = -turn * 2 * PI, w = a * RATIO[3]; p.h('rotor').turn('z', a); p.h('disc').turn('z', a); X.ring.rotation.z = a; RATIO.forEach((r, i) => p.h('gear' + (i + 1)).turn('z', a * r)); p.h('wheel').turn('z', w); X.mark.rotation.z = w; X.tape.position.x = 127 - turn * 10;
        // the coloured poles are only drawn while they pass slowly, so nothing flickers
        const calm = Math.max(0, Math.min(1, (0.5 - X.s) * 4)), north = (s) => ((((s - a / RAD - S1) % 30) + 30) % 30) < 15 - 1e-3, b1 = north(S1), b2 = north(S2); X.pole.forEach((m) => { m.material.opacity = 0.8 * calm; m.visible = calm > 0.02; });
        p.h('sens1').light('#ff4a2a', slow ? (b1 ? 1.1 : 0) : 0); p.h('sens2').light('#ff4a2a', slow ? (b2 ? 1.1 : 0) : 0); p.h('count').light('#2dff62', slow ? (b1 && on ? 3 : 0) : on ? 1.8 : 0); X.sig.forEach((f) => f.set(on && v.see !== 2 ? (slow ? 0.1 : 0.3) : 0));
        const key = X.n + (on ? 'a' : 'b'); if (key !== X.key) { X.key = key; X.num.draw((c, W, h) => { c.fillStyle = '#0c1a15'; c.fillRect(0, 0, W, h); c.textAlign = 'center'; c.fillStyle = '#7dffa8'; c.font = '700 128px Inter, Verdana, sans-serif'; c.fillText(X.n, W / 2, 132); c.fillStyle = X.c >= X.goal ? '#ffc531' : '#cfe8da'; c.font = '600 50px Inter, Verdana, sans-serif'; c.fillText((X.n / 12).toFixed(1) + ' cm', W / 2, 208); }); }
      },
      read: (v, X) => { const c = X ? X.n : 0, end = X && X.c >= X.goal; return `Count: <b>${c}</b> → the wheel rolled <b>${(c / 12).toFixed(1)} cm</b>.${end ? ` Stop! ${c} counts are enough.` : ''}${v.see === 1 ? ' Red and blue show the hidden poles. Here it is 500 times slower than real.' : ''}`; },
    },
    quiz: ['Why does the motor count its turns?', 'So the robot knows how far it has rolled', 'So the wheel gets warm', 'So it uses more battery'],
    win: 'You built the wheel motor.',
  });
})();
