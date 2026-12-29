/* Speaker */
(function () {
  'use strict';
  const C = window.SoCoClass, P = C.P, PI = Math.PI;
  // name, true tone in hertz, how fast it is shown here (turns in one second), how far the cone is shown moving (mm)
  const TONE = [['Off', 0, 0, 0], ['Low', 220, 0.8, 1.5], ['Middle', 523, 1.6, 1], ['High', 1175, 2.7, 0.6]];
  C.part('speaker', {
    n: 'Speaker', tag: 'The voice', model: 'speaker', view: [-0.32, 0.66, 1], size: '4 cm wide and less than 2 cm high',
    what: 'A speaker does the opposite of a microphone: it turns electricity into sound. Electricity moves a paper cone, and the cone pushes the air.',
    focus: [[-20, 0, -18], [30, 17.5, 27]],
    pieces: [
      P('Magnet', 'A small, very strong magnet sits in this steel cup. It never moves. The coil hangs in the narrow round gap.', 'is strong and round and never moves', { out: [0, 0, 0] }),
      P('Metal frame', 'It holds the magnet and the cone in the right place. The wires are soldered to the strip in front: plus and minus.', 'holds the magnet and the cone', { out: [0, 6, 0] }),
      P('Spring cloth', 'A springy cloth with waves, stiff with resin. It keeps the coil in the middle and pulls it back after every jump.', 'is springy and pulls the coil back', { out: [0, 17, 0] }),
      P('Voice coil', 'Thin copper wire on a light tube, 54 turns. When current flows through it, it becomes a magnet too. Then it jumps up or down.', 'jumps up and down with electricity', { out: [0, 26, 0] }),
      P('Paper cone', 'It is glued to the coil and moves with it. So it pushes the air, and that is the sound. The soft rubber edge lets it move.', 'pushes the air', { out: [0, 31, 0] }),
      P('Dust cap', 'The small dome keeps dust out of the narrow gap round the coil.', 'keeps the dust out', { out: [0, 39, 0] }),
      P('Wires with plug', 'The music comes in through these two wires, as electricity. Red is plus, black is minus.', 'bring the electricity in', { out: [7, 0, 10] }),
    ],
    demo: {
      t: 'Play a low, a middle and a high tone. The current changes its direction again and again, so the coil jumps up and down. Here you see it slower and larger than in real life.',
      ui: [{ k: 'f', type: 'pick', label: 'Tone', list: TONE.map((q) => q[0]), v: 0 }, { k: 'in', type: 'toggle', on: 'Close it', off: 'Look inside', v: 1 }],
      box: [[-20, 0, -10], [30, 27, 24]], view: [-0.3, 0.46, 1],
      start(p, X) {
        const R = 8.75, turn = []; for (let i = 0; i <= 96; i++) { const a = (243 / 180) * PI + (i / 96) * 2 * PI * 3.15; turn.push([Math.cos(a) * R, 4 + (i / 96) * 3.2, -Math.sin(a) * R]); }
        X.f = X.flow([[25.5, 2.3, 28.2], [22.5, 1.3, 29.2], [16, 0.9, 30.9], [7, 0.9, 30.6], [-4.5, 1, 28.4], [-11, 3.6, 24.6], [-12.2, 8.7, 20.4], [-10.7, 10.8, 18.4], [-7, 11, 16.6], [-6.4, 10.9, 12.2], [-3.9, 12, 7.6], ...turn, [3.9, 12, 7.6], [6.4, 10.9, 12.2], [7, 11, 16.6], [10.8, 10.8, 18.4], [13, 9.4, 20.6], [16.2, 5, 23.4], [18.6, 1.9, 25.6], [21, 1.3, 26.5], [24.8, 2.3, 26.3]], 46, '#ffd21f', 0.95, { over: true });
        X.wv = X.waves([0, 18.5, 0], [0, 1, 0], '#3f8cff', 15, 12); X.a = 0; X.see = 1; X.was = null;
      },
      tick(p, X, v, dt) {
        const [, hz, rate, far] = TONE[v.f]; X.a += dt * rate * 2 * PI; const s = hz ? Math.sin(X.a) : 0, d = s * far, top = Math.floor((X.a - PI / 2) / (2 * PI));
        ['Paper cone', 'Dust cap'].forEach((n) => p.h(n, 'cone').move(0, d, 0)); p.h('voice').move(0, d, 0); p.h('edge').move(0, d / 2, 0); p.h('spider').size(1, 1 + d / 3, 1); p.h('lead').size(1, 1 + d / 1.05, 1);
        if (hz && top !== X.top && X.top != null) X.wv.send(1); X.top = hz ? top : null; X.f.set(hz ? Math.cos(X.a) * 0.22 : 0); X.tone(hz, 0.02);
        X.see += ((v.in ? 1 : 0) - X.see) * Math.min(1, dt * 6); const k = Math.round(X.see * 40) / 40; if (k !== X.was) { X.was = k; p.h('Metal frame').see(1 - 0.84 * k); p.h('Paper cone').see(1 - 0.72 * k); p.h('Dust cap').see(1 - 0.8 * k); p.h('Spring cloth').see(1 - 0.6 * k); p.h('cup').see(1 - 0.72 * k); }
      },
      read: (v) => (v.f ? `The cone pushes the air <b>${TONE[v.f][1]} times</b> in one second.` : 'No current. The cone <b>stands still</b>.'),
    },
    quiz: ['What pushes the air?', 'The paper cone', 'The magnet', 'The metal frame'],
  });
})();
