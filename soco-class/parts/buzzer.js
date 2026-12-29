/* Buzzer */
(function () {
  'use strict';
  const C = window.SoCoClass, P = C.P, PI = Math.PI, A = (55 / 180) * PI;
  // the model is turned by 55 degrees; L gives a place in the buzzer's own directions: plus pin at y = 3.8, minus pin at y = -3.8, z = 0 is the lower rim of the case
  const L = (x, y, z) => [x * Math.cos(A) - y * Math.sin(A), z + 5.5, -(x * Math.sin(A) + y * Math.cos(A))];
  C.part('buzzer', {
    n: 'Buzzer', tag: 'Makes a beep', model: 'buzzer', view: [0.42, 0.42, 1], size: '12 mm wide and 9½ mm high, without the pins',
    what: 'A buzzer turns electricity into sound. A thin metal plate inside shakes very fast, and the shaking air is the beep you hear.',
    pieces: [
      P('Base with two pins', 'Electricity comes in at the plus pin (+) and goes out at the minus pin (−). The plus pin is longer. Shiny black glue closes the bottom.', 'has a plus pin and a minus pin', { out: [0, 0, 0] }),
      P('Driver board', 'A tiny transistor switches the coil on and off all by itself. So the buzzer only needs electricity to beep.', 'switches the coil on and off', { out: [0, 6.9, 0] }),
      P('Iron core on its plate', 'The coil sits round this iron post. Iron makes the coil a much stronger magnet and leads its pull up to the thin metal plate.', 'is an iron post on a round plate', { out: [0, 10.2, 0] }),
      P('Magnet ring', 'A ring-shaped magnet. It always pulls the thin metal plate a little, so the plate stays in its place.', 'is a magnet all the time', { out: [0, 13.6, 0] }),
      P('Wire coil', 'Copper wire with a thin coat of lacquer, wound round the iron core. It becomes a magnet only when electricity flows.', 'is a magnet only when electricity flows', { out: [0, 18, 0] }),
      P('Thin metal plate', 'Steel, as thin as paper. The coil pulls it down and lets it go, about 2400 times in one second. That makes the sound.', 'shakes to make the sound', { out: [0, 20, 0] }),
      P('Black cap', 'A little room for the sound. It gets louder in here and comes out through the hole. The + on the top shows where the plus pin is.', 'has a hole to let the sound out', { out: [-13, 8, 0] }),
      P('Sticker', 'It keeps water out while the finished circuit board is washed in the factory. Pull it off before you use the buzzer: then it is louder.', 'keeps the water out', { out: [-13, 11.5, 0] }),
    ],
    demo: {
      t: 'Switch it on. The coil pulls the plate down, lets it go, and pulls again. Here it is much slower and moves more than in real life, so you can see it. Put the sticker on and listen again.',
      ui: [{ k: 'on', type: 'toggle', on: 'Stop the buzzer', off: 'Start the buzzer' }, { k: 'seal', type: 'toggle', on: 'Pull the sticker off', off: 'Put the sticker on' }],
      xray: { 'Black cap': 0.1 }, box: [[-8, 0, -5], [11, 19, 6]], view: [0.3, 0.36, 1],
      start(p, X) {
        p.h('Base with two pins', 'case').see(0.09); p.h('Magnet ring').see(0.17); p.h('Iron core on its plate').light('#d5dbe2', 0.12); p.h('disc').light('#dfe6ee', 0.22); p.h('weight').light('#e8dccf', 0.18);
        // wires on both pins: red is plus, black is minus
        const plus = L(0, 3.8, 0), minus = L(0, -3.8, 0), red = [[plus[0], 1.5, plus[2]], [-5, 1.5, -2.6], [-7.6, 0.9, -3.4], [-12, 0.45, -4.6], [-24, 0.45, -7]], black = [[minus[0], 2.9, minus[2]], [5, 2.9, 1.5], [8, 1.6, -0.4], [12, 0.5, -3], [26, 0.45, -9]];
        X.b.cyl(0.62, 0.62, 2.4, '#b8201c', plus[0], 1.5, plus[2]); X.b.cyl(0.62, 0.62, 2.4, '#1b1c1f', minus[0], 2.9, minus[2]); X.wire(red, '#b8201c', 0.85); X.wire(black, '#1b1c1f', 0.85);
        // the current: plus pin, coil, transistor, minus pin
        const path = [...red].reverse().map((q) => [q[0], q[1] + 0.1, q[2]]); path.push(L(0, 3.8, -2), L(0, 3.8, 2.6), L(0.8, 3.1, 2.6), L(1.55, 2.5, 2.8), L(1.6, 2.6, 3.9)); const N = 72, a0 = Math.atan2(2.5, 1.55), a1 = Math.atan2(2.5, -1.55) + 4 * PI; for (let i = 0; i <= N; i++) { const a = a0 + ((a1 - a0) * i) / N; path.push(L(Math.cos(a) * 2.98, Math.sin(a) * 2.98, 4.45 + 1.7 * Math.sin((i / N) * PI))); }
        path.push(L(-1.6, 2.6, 3.9), L(-1.55, 2.5, 2.8), L(-2.5, 1.3, 2.6), L(-2.85, 0.6, 3.3), L(-2.85, -0.6, 3.3), L(-1.9, -2, 2.6), L(-0.7, -3.4, 2.6), L(0, -3.8, 2.4), L(0, -3.8, -1.5), ...black.map((q) => [q[0], q[1] + 0.1, q[2]])); X.f = X.flow(path, 74, '#ffe23a', 0.46, { round: 0.4 });
        X.pull = X.glow('#6fb4ff', 7, [0, 12.4, 0]); X.wv = X.waves([0, 15.3, 0], [0, 1, 0], '#3f8cff', 8, 1.7); X.a = 0; X.s = 1; X.k = 0; X.seal = 0; X.up = true;
      },
      tick(p, X, v, dt) {
        const f = Math.min(1, dt * 10); if (v.on) X.a = (X.a + dt * 1.1) % 1; else X.a = 0; const pull = v.on && X.a < 0.5;                 // first half: transistor on, coil pulls; second half: off, the plate springs back
        X.k += ((pull ? 1 : 0) - X.k) * f; const want = v.on ? (pull ? 1.9 : -3) : 1; X.s += (want - X.s) * Math.min(1, dt * 9); const s = Math.abs(X.s) < 0.05 ? 0.05 : X.s;
        p.h('disc').size(1, s, 1); p.h('weight').move(0, (s > 0 ? -0.1 * s : -0.2 * s) + 0.1, 0); p.h('coil').light('#ff6a1c', X.k * 0.9); p.h('chip').light('#ffb02e', X.k * 0.9); X.pull.set(X.k * 0.55); X.f.set(pull ? 0.14 : 0);
        if (v.on && !pull && X.up) X.wv.send(v.seal ? 0.25 : 1); X.up = pull; X.tone(v.on ? 2400 : 0, v.seal ? 0.006 : 0.02);
        X.seal += ((v.seal ? 1 : 0) - X.seal) * Math.min(1, dt * 7); const o = 1 - X.seal; p.h('Sticker').move(10.5 * o, 1.2 * Math.sin(o * PI) - 14.98 * o ** 5, 6 * o);
      },
      read: (v) => (v.on ? `<b>SET P1 = 1</b> → beep. ${v.seal ? 'The sticker makes it quieter.' : 'The sound comes out through the hole.'}` : '<b>SET P1 = 0</b> → quiet. The plate stands still.'),
    },
    quiz: ['What makes the sound in a buzzer?', 'A thin metal plate that shakes', 'A tiny bell', 'Hot air'],
  });
})();
