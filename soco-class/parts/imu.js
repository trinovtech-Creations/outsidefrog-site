/* Motion sensor */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, RAD = Math.PI / 180;
  // The board lies a little crooked on its solder (LEVEL). The tilt sensor inside the chip: its middle, and how far the real model may slide (mm); the lesson shows it BIG times larger.
  const LEVEL = 4.57 * RAD, MID = [-0.281, 2.806, 0.46], SLIDE = 0.0148, ARM = 0.082, BIG = 29;
  const LEAN = 0.5, HERE = [-9, 11], GLASS = [8.2, 20.6, 0], R = 10.6;
  C.part('imu', {
    n: 'Motion sensor', tag: 'Feels tilt and movement', model: 'imu', view: [0.24, 0.45, 0.5], size: '15½ mm wide and 20½ mm long. The black chip is only 4 mm wide.',
    what: 'Your phone knows which way is up because of a sensor like this. Inside the black chip is a tiny weight on springs. Tilt it, and the weight moves.',
    pieces: [
      P('Small board', 'It carries the sensor chip and the pins. Copper lines under the blue lacquer join them. The smallest parts keep the electricity steady.', 'carries the sensor chip', { out: [0, 0, 0] }),
      P('Pins', 'Eight metal pins. Two of them bring power. Two others carry the numbers to the Controller.', 'has eight metal pins', { out: [-4.5, 3, 0] }),
      P('Chip base', 'The bottom half of the chip. Its metal feet are soldered to the board. Gold wires, thinner than a hair, lead to a small plate of silicon with six sensors on it.', 'has gold wires, thinner than a hair', { out: [0.4, 9.8, 0], zoom: 2.5 }),
      P('Fixed fingers', 'They do not move. They measure how near the fingers of the weight are.', 'measures how near the weight is', { out: [11, 13, 0], zoom: 15 }),
      P('Weight on springs', 'It wants to stay where it is. When you tilt or shake the sensor, it slides to one side. It is as wide as a grain of sand and thinner than a hair.', 'slides when you tilt the sensor', { out: [1.4, 19.2, 0], zoom: 15 }),
      P('Chip lid', 'A second plate of silicon. It keeps dust and air away from the tiny parts.', 'keeps dust away from the tiny parts', { out: [9.6, 24.5, 0], zoom: 3 }),
      P('Black shell', 'Hard black plastic. It is poured round everything and protects it. The dot shows which corner is pin 1.', 'is black plastic with writing on it', { out: [0.4, 30, 0], zoom: 2.5 }),
    ],
    demo: {
      t: 'Tilt the sensor to the left and to the right, or give it a push. Under the magnifying glass you see the weight slide. We show it much bigger: really it moves less than a thousandth of a hair.',
      ui: [{ k: 'a', type: 'range', label: 'Tilt', min: -45, max: 45, step: 5, v: 20, unit: '°' }, { k: 'go', type: 'btn', label: 'Give it a push', val: 1 }],
      box: [[-17.8, 0.5, -2], [18.6, 31, 2]], view: [0, 0.34, 1],
      start(p, X) {
        // the magnifying glass stays on the table, only the sensor tilts
        const B = X.B, face = -0.33, [x, y, z] = GLASS; B.ring(R, 0.55, '#c9ced6', x, y, z, { m: 'metal', r: [face, 0, 0] }); B.ring(R - 0.35, 0.3, '#5a606b', x, y, z, { r: [face, 0, 0] });
        const h = B.group(x, y, z); h.rotation.set(face, 0, -2.62, 'XYZ'); B.cyl(0.8, 0.8, 1.6, '#c9ced6', 0, R + 1.1, 0, { m: 'metal', in: h }); B.cyl(1.25, 0.95, 8.4, '#23262d', 0, R + 5.9, 0, { in: h });
        B.put(new T.CircleGeometry(R - 0.4, 64), '#dfeefc', x, y - 1.9, z - 5.4, { m: 'glass', op: 0.1, r: [face, 0, 0], flat: true });
        // what the Controller reads
        X.pic = C.canvas(400, 200, () => {}); B.box(10.6, 5.6, 0.9, '#1b1e25', 5.2, 3, 6.6, { r: [-0.25, 0, 0], e: 0.35 }); B.put(new T.PlaneGeometry(9.6, 4.8), '#fff', 5.2, 3.12, 7.08, { mat: new T.MeshBasicMaterial({ map: X.pic, toneMapped: false }), flat: true, r: [-0.25, 0, 0] });
        X.show = (deg) => { const n = Math.round(deg); if (X.n === n) return; X.n = n; const c = X.pic.image.getContext('2d'), W = 400; c.fillStyle = '#0c1a15'; c.fillRect(0, 0, W, 200); c.fillStyle = '#7dffa8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 84px Inter, Verdana, sans-serif'; c.fillText(Math.abs(n) + '°', W / 2, 72); c.fillStyle = '#24382f'; C.rr(c, 30, 140, W - 60, 30, 15); c.fill(); c.fillStyle = '#ffc531'; const e = (n / 45) * (W / 2 - 44); C.rr(c, W / 2 + Math.min(0, e) - 12, 140, Math.abs(e) + 24, 30, 12); c.fill(); c.fillStyle = '#eafff2'; c.fillRect(W / 2 - 2, 132, 4, 46); X.pic.needsUpdate = true; };
        // an arrow on the weight: to which side, and how much
        const a = new T.Shape(); [[0, -0.55], [2.6, -0.55], [2.6, -1.4], [4.6, 0], [2.6, 1.4], [2.6, 0.55], [0, 0.55]].forEach((q, i) => a[i ? 'lineTo' : 'moveTo'](q[0], q[1])); const g = new T.ExtrudeGeometry(a, { depth: 0.25, bevelEnabled: false }); g.rotateX(-Math.PI / 2); X.arrow = X.shape(g, '#ffb21f', [0, 0, 0], { em: '#ff8a00', ei: 0.35 });
        X.a = 0; X.d = 0; X.s = 0; X.v = 0; X.in = p.pcs.filter((q) => q.n === 'Fixed fingers' || q.n === 'Weight on springs');
      },
      tick(p, X, v, dt) {
        if (v.go) { v.go = 0; X.v += 34; }
        // a push: the board swings to the side and back, the weight stays behind
        const w = 10.4, acc = -w * w * X.s - 0.36 * w * X.v; X.v += acc * dt; X.s += X.v * dt; X.a += (v.a * RAD - X.a) * Math.min(1, dt * 6);
        const want = Math.max(-1, Math.min(1, Math.sin(X.a) / 0.7072 - acc / 330)); X.d += (want - X.d) * Math.min(1, dt * 13); const d = X.d * SLIDE, f = LEVEL - X.a, P0 = [HERE[0] + X.s, HERE[1], 0];
        p.root.rotation.set(LEAN, 0, f); p.root.position.set(P0[0] * p.k, P0[1] * p.k, 0);
        // the inside of the chip, large, under the glass: at the same angle as the board, but it stays in its place
        const dx = GLASS[0] - P0[0], dy = GLASS[1] - P0[1], dz = GLASS[2], y1 = dy * Math.cos(LEAN) + dz * Math.sin(LEAN), z1 = -dy * Math.sin(LEAN) + dz * Math.cos(LEAN), at = [dx * Math.cos(f) + y1 * Math.sin(f) - MID[0], -dx * Math.sin(f) + y1 * Math.cos(f) - MID[1], z1 - MID[2]];
        X.in.forEach((q) => { p.h(q.n).size(BIG).move(...at); q.mats.forEach((m) => { m.userData.u.uApart.value = 1; }); }); // light falls on them, as if the chip were open
        X.arrow.position.set(at[0] + MID[0], at[1] + MID[1] + 0.9, at[2] + MID[2]); X.arrow.rotation.z = -LEVEL; X.arrow.scale.set((X.d < 0 ? -1 : 1) * Math.max(0.02, Math.abs(X.d) * 1.25), 1, Math.min(1, Math.abs(X.d) * 3 + 0.02)); X.arrow.visible = Math.abs(X.d) > 0.06;
        p.h('mass').move(d * Math.cos(LEVEL), -d * Math.sin(LEVEL), 0); p.h('spring1').size((ARM + d) / ARM, 1, 1); p.h('spring2').size((ARM - d) / ARM, 1, 1);
        p.h('right').light('#ff9d1c', 1.3 * Math.max(0, X.d) ** 1.5); p.h('left').light('#ff9d1c', 1.3 * Math.max(0, -X.d) ** 1.5); X.show(X.a / RAD);
      },
      read: (v) => (Math.abs(v.a) < 5 ? 'The board is level. The weight rests <b>in the middle</b>.' : `The weight slides to the <b>${v.a > 0 ? 'right' : 'left'}</b>. The sensor says <b>${Math.abs(v.a)}°</b>.`),
    },
    quiz: ['What moves when you tilt the sensor?', 'A tiny weight on springs', 'The board bends', 'The lid opens'],
    win: 'You built a motion sensor.',
  });
})();
