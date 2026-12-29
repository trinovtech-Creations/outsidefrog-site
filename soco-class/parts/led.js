/* LED light */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, PI = Math.PI;
  // the way of a ray from the chip through the round front (radius 2.49, its middle 2 mm above the chip) into the air: [where it leaves the plastic], [its direction outside]
  const ray = (deg) => { const a = (deg * PI) / 180, x = Math.sin(a), y = Math.cos(a), t = 2 * y + Math.sqrt(4 * y * y + 2.2), p = [t * x, t * y - 2], n = Math.atan2(p[0], p[1]), out = n - Math.asin(1.53 * Math.sin(n - a)); return [[p[0], p[1] + 25.2], [Math.sin(out), Math.cos(out)]]; };
  C.part('led', {
    n: 'LED light', tag: 'Turns electricity into light', model: 'led', view: [-0.3, 0.42, 1], size: 'about 5 mm thick and 9 mm high, without the legs',
    what: 'LED means light-emitting diode. Electricity can go through it in one direction only, and then it glows.',
    focus: [[-4.4, 13, -3], [4.4, 28, 3]],
    pieces: [
      P('Short leg with a cup', 'The minus side (−). Inside the light it gets wide and holds a tiny cup with mirror walls. The cup throws the light upwards. This leg goes to GND.', 'is minus and has a tiny cup', { out: [0, 0, 0] }),
      P('Long leg', 'The plus side (+). It is longer, so you can tell the two legs apart. This leg goes to the pin, for example P0.', 'is plus and longer', { out: [-3.6, 0, 0] }),
      P('Light chip', 'A tiny crystal, about as small as a grain of sand. This is where the light is made.', 'makes the light', { out: [4.3, 2, 0], zoom: 8 }),
      P('Gold wire', 'Thinner than a hair. It carries electricity from the long leg to the light chip.', 'is thinner than a hair', { out: [-3.2, 2.6, 0], zoom: 3 }),
      P('Coloured dome', 'Hard red plastic that you can see through. It protects the chip and works as a lens, so the light goes forward. In the factory it is poured round everything, so a real LED can not be opened.', 'protects the chip and guides the light', { out: [0, 9.4, 0] }),
    ],
    demo: {
      t: 'Send electricity in at the long leg and it glows. Now turn the LED round and see what happens.',
      ui: [{ k: 'on', type: 'toggle', on: 'Switch off', off: 'Switch on', v: 1 }, { k: 'flip', type: 'toggle', on: 'Turn it back', off: 'Turn the LED round' }],
      box: [[-7, 9.6, -2], [7, 31, 2]], view: [-0.16, 0.3, 1],
      start(p, X) {
        // two contacts that stay where they are: red is plus, black is minus
        for (const [s, c, t] of [[-1, '#b8201c', '+'], [1, '#1b1c1f', '−']]) {
          X.B.box(3.6, 3.8, 3.2, c, s * 4.05, 11.6, 0, { e: 0.35, mm: 6 }); X.B.box(0.8, 1.5, 0.9, '#d8b05a', s * 1.94, 11.6, 0, { m: 'metal', e: 0.08 }); X.B.text(t, 2.6, 2.6, s * 4.05, 11.6, 1.612, { r: [0, 0, 0] });
          X.B.wire([[s * 5.7, 11.6, 0], [s * 7.6, 11.4, 0], [s * 10.4, 7.5, 0.4], [s * 13, 1.6, 1], [s * 17, 0.75, 1.6], [s * 30, 0.7, 2]], 0.65, c, { mm: 9 });
        }
        X.f = X.flow([[-15, 1.4, 2], [-10.4, 7.5, 1.2], [-7.6, 11.4, 0.8], [-5.8, 11.6, 0.6], [-2, 11.6, 0.2], [-1.3, 12, 0.34], [-1.27, 14, 0.44], [-1.27, 19, 0.36], [-1.3, 22, 0.32], [-1.42, 23.35, 0.12], [-0.7, 23.5, 0.03], [0, 23.45, 0.03], [0.05, 22.6, 0.34], [0.7, 21.8, 0.32], [1.24, 20.6, 0.32], [1.27, 14, 0.44], [1.3, 12, 0.34], [2, 11.6, 0.2], [5.8, 11.6, 0.6], [7.6, 11.4, 0.8], [10.4, 7.5, 1.2], [15, 1.4, 2]], 26, '#ffd21f', 0.36);
        const over = (g, n) => { g.material.depthTest = false; g.m.renderOrder = n; return g; };
        X.halo = X.glow('#ff3420', 19, [0, 24, -1]); X.core = over(X.glow('#ffc27a', 3.1, [0, 23.5, 0]), 8); X.top = over(X.glow('#ff9a62', 3.4, [0, 27, 0.8]), 8); X.red = X.spot('#ff2a18', [0, 24, 3], 30);
        // rays: inside the plastic, and outside, where they fade away
        const fade = C.canvas(4, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), mat = (o) => new T.MeshBasicMaterial(Object.assign({ transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false }, o));
        X.rays = [mat({ color: '#ff8a6a', blending: T.AdditiveBlending }), mat({ color: '#ff2f1c', map: fade })]; const line = (a, d, len, m) => { X.shape(new T.CylinderGeometry(0.05, 0.05, len, 8), '', [a[0] + (d[0] * len) / 2, a[1] + (d[1] * len) / 2, 0], { mat: X.rays[m], flat: true, r: [0, 0, -Math.atan2(d[0], d[1])] }).renderOrder = 7; };
        for (const d of [-44, -30, -15, 0, 15, 30, 44]) { const [q, o] = ray(d), v = [q[0], q[1] - 23.2], l = Math.hypot(...v); line([0, 23.2], [v[0] / l, v[1] / l], l, 0); line(q, o, 8, 1); }
        X.k = 0;
      },
      tick(p, X, v, dt) {
        p.root.rotation.y += ((v.flip ? PI : 0) - p.root.rotation.y) * Math.min(1, dt * 5); const on = v.on && Math.abs(p.root.rotation.y) < 0.12 ? 1 : 0, k = (X.k += (on - X.k) * Math.min(1, dt * 7));
        X.f.set(on ? 0.07 : 0); p.h('chip').light('#ffae86', k * 6); p.h('mirror').light('#ff3a1c', k * 1.5); p.h('lamp').light('#ff170a', 0.05 + k * 0.55); X.halo.set(k * 0.8); X.core.set(k * 0.9); X.top.set(k * 0.5); X.red.set(k * 1.4); X.rays[0].opacity = k * 0.4; X.rays[1].opacity = k * 0.8; X.dim(1 - 0.45 * k);
      },
      read: (v) => (v.flip ? 'Wrong way round: <b>no light</b>. The long leg must go to plus.' : v.on ? 'Plus at the long leg: it <b>glows</b>.' : 'No electricity, no light.'),
    },
    quiz: ['Which leg goes to the pin P0?', 'The long leg (+)', 'The short leg (−)', 'It does not matter'],
  });
})();
