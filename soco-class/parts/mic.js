/* Microphone */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, PI = Math.PI;
  // heights in the model (mm): underside and top of the round board, floor and top of the silicon block
  const LOW = 8.5, TOP = 9.7, FLOOR = 9.98, PLATE = 10.45, GAP = 0.075, RIM = 0.33;
  const FAR = [[[-1.7, 8.3, -1.4], [3.3, 12.5, 1.4]], [-0.3, 0.42, 1]], NEAR = [[[-0.62, 9.72, -0.3], [1.32, 10.78, 0.3]], [-0.16, 0.34, 1]];
  // the sound that the lesson shows: never faster than 3 swings in one second
  const wave = (t) => Math.sin(t * 5.2) * 0.62 + Math.sin(t * 11.3 + 1) * 0.3 + Math.sin(t * 2.1 + 2) * 0.16;
  // how wide a sound ring is on its way up: through the round board, through the tiny hole, in the hollow under the plate
  const wide = (y) => (y < LOW ? 0.34 + (LOW - y) * 0.42 : y < TOP - 0.1 ? 0.33 : y < FLOOR + 0.03 ? 0.1 : 0.27);
  C.part('mic', {
    n: 'Microphone', tag: 'The ear', model: 'mic', view: [-0.24, 0.45, 0.57], focus: [[-6.6, 4.6, -6.6], [6.6, 11.4, 6.6]], size: '14 mm wide. The silver microphone on it is 4.7 mm long',
    what: 'This is the ear. The silver microphone, about as small as a grain of rice, turns sound into numbers for the AI.',
    pieces: [
      P('Pins', 'Six metal pins in two plastic strips. You push them into a breadboard. Power comes in here, and the numbers go out.', 'you push into a breadboard', { out: [0, 0, 0] }),
      P('Round board', 'Its copper lines join everything. The hole in the middle is important: the sound comes in there, from below.', 'is round and joins everything', { out: [0, 4.6, 0] }),
      P('Small board', 'The floor of the microphone itself. Its hole is only a quarter of a millimetre wide and sits right over the hole in the round board.', 'is the floor with a tiny hole', { out: [-14.5, 0.5, 0], zoom: 2.5 }),
      P('Number chip', 'It measures the shaking 16 000 times in one second and makes a number each time. The gold wires are thinner than a hair. A drop of black resin protects the chip.', 'turns the shaking into numbers', { out: [-13, 10.5, 0], zoom: 5 }),
      P('Plate with holes', 'The top of a tiny hollow block. The plate stays still, and air can go through its holes.', 'stays still and lets air through', { out: [-0.5, 12, 0], zoom: 7 }),
      P('Thin skin', 'It hangs on tiny springs, just above the plate. Sound pushes it up and down. It is about 70 times thinner than a hair.', 'is pushed up and down by sound', { out: [9, 10.5, 0], zoom: 14 }),
      P('Metal lid', 'It keeps out dust, light and radio noise. This lid has no hole, because the sound comes in from below.', 'is a closed lid made of metal', { out: [12.6, 0.5, 0], zoom: 3 }),
    ],
    demo: {
      t: 'We cut the microphone open. Sound comes in from below and makes the thin skin swing. The number chip measures it again and again: each yellow bar is one number. The swinging is drawn much larger than it is.',
      ui: [{ k: 's', type: 'pick', label: 'Sound', list: ['Quiet', 'Soft', 'Loud'], v: 2 }, { k: 'n', type: 'range', label: 'Measurements', min: 4, max: 48, step: 2, v: 12 }, { k: 'c', type: 'pick', label: 'Look at', list: ['The microphone', 'The thin skin'], v: 0 }],
      hide: ['Metal lid', 'Pins'], xray: { 'Small board': 1 }, box: FAR[0], view: FAR[1],
      start(p, X) {
        ['Round board', 'Small board', 'Plate with holes'].forEach((n) => p.h(n, 'cut').show(false)); p.h('plate-front').show(false); p.h('membrane-front').show(false); 
        p.h('plate').size(1, 14, 1); p.h('membrane').light('#4aa3ff', 0.22); X.k = 0; X.cam = 0;
        // the rim that carries the skin, as high as the enlarged gap
        const mat = new T.MeshStandardMaterial({ color: '#c9b06a', metalness: 0.8, roughness: 0.35, side: T.DoubleSide }); X.shape(new T.CylinderGeometry(0.335, 0.335, GAP + 0.004, 40, 1, true, PI / 2, PI), '', [0, PLATE + GAP / 2, 0], { mat });
        // the cut edge of the skin as a bright line; it bends with the skin
        X.n = 36; const g = new T.BufferGeometry(), I = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array((X.n + 1) * 6), 3)); for (let i = 0; i < X.n; i++) I.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3); g.setIndex(I);
        X.edge = X.shape(g, '', [0, 0, 0], { mat: new T.MeshBasicMaterial({ color: '#d9ecff', side: T.DoubleSide, toneMapped: false }), flat: true }); X.edge.frustumCulled = false; X.edge.receiveShadow = X.edge.castShadow = false;
        X.rings = []; for (let i = 0; i < 7; i++) { const m = new T.MeshBasicMaterial({ color: '#4aa3ff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); const r = X.shape(new T.TorusGeometry(1, 0.07, 10, 48), '', [0, 0, 0], { mat: m, flat: true }); r.rotation.x = PI / 2; r.receiveShadow = r.castShadow = false; X.rings.push([r, m, i / 7]); }
        X.a = [-0.42, 0.14].map((z, i) => X.flow([[0.46, PLATE + 0.02, z], [0.62, PLATE + 0.1, z * 1.1], [0.95, PLATE + 0.07, z * 1.28], [1.23, FLOOR + 0.31, [-0.6, 0.2][i]]], 6, '#ffe14a', 0.05, { over: true }));
        X.b2 = X.flow([[1.5, FLOOR + 0.32, 0.1], [1.55, 10.9, -0.3], [1.7, 11.3, -0.9]], 6, '#ffc531', 0.07, { over: true });
        const was = X._g.children.length; X.s = X.screen(2.7, 1.28, 1.95, 11.95, -1.2, 740, 350); X.far = X._g.children.slice(was); X.w = 0;
      },
      tick(p, X, v, dt) {
        if (X.cam !== v.c) { X.cam = v.c; X.look(...(v.c ? NEAR : FAR)); X.far.forEach((q) => { q.visible = !v.c; }); }
        const loud = [0, 0.42, 1][v.s], W = 5; X.k += (loud - X.k) * Math.min(1, dt * 5); const at = (t) => wave(t) * X.k, s = at(X.t);
        const bend = 0.3 + s * 2.9; p.h('membrane').move(0, GAP, 0).size(1, bend, 1);
        const E = X.edge.geometry.attributes.position; for (let i = 0; i <= X.n; i++) { const x = (i / X.n - 0.5) * 2 * RIM, y = PLATE + 0.0055 + GAP + 0.02 * bend * (1 - (x / RIM) ** 2) ** 2; E.setXYZ(2 * i, x, y - 0.007, 0.004); E.setXYZ(2 * i + 1, x, y + 0.007, 0.004); } E.needsUpdate = true;
        X.rings.forEach((q) => { q[2] += dt * 0.42; if (q[2] >= 1) { q[2] -= 1; q[3] = X.k; } const y = 7.3 + q[2] * (PLATE - 0.03 - 7.3), r = wide(y); q[0].position.y = y; q[0].scale.set(r, r, r < 0.2 ? 0.6 : 0.34); q[1].opacity = (q[3] || 0) * 0.85 * Math.min(1, q[2] * 6) * Math.min(1, (1 - q[2]) * 12); });
        X.a.forEach((f) => f.set(loud ? 0.55 : 0)); X.b2.set(v.c ? 0 : 0.5);
        // the picture runs from right to left: the blue line is the way of the skin, every yellow bar is one number
        X.w -= dt; if (X.w > 0) return; X.w = 0.04; X.s.draw((c, w, h) => {
          const mid = h / 2, y = (t) => mid - at(t) * h * 0.4, step = W / v.n, first = Math.floor((X.t - W) / step) * step; c.fillStyle = '#0d1b2a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#24405c'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, mid); c.lineTo(w, mid); c.stroke();
          c.fillStyle = '#ffc531'; for (let t = first; t < X.t; t += step) { const x = ((t - X.t + W) / W) * w, q = y(t); c.fillRect(x + 1.5, Math.min(q, mid) - 1, Math.max(2, (step / W) * w - 3), Math.abs(q - mid) + 2); }
          c.strokeStyle = '#5ab0ff'; c.lineWidth = 6; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= 170; i++) c.lineTo((i / 170) * w, y(X.t - W + (i / 170) * W)); c.stroke(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(w - 9, y(X.t), 9, 0, 2 * PI); c.fill();
        });
      },
      read: (v) => (!v.s ? 'No sound: the skin <b>stands still</b>, and every number is 0.' : v.c ? 'The skin <b>swings</b>. The plate with holes below it <b>stands still</b>. The chip measures the gap between them.' : v.n < 14 ? 'Only a few numbers. The yellow bars <b>miss</b> parts of the sound.' : v.n < 30 ? 'Better: the bars follow the blue line.' : 'The bars follow the sound <b>very well</b>. The real chip measures 16 000 times a second.'),
    },
    quiz: ['What does the number chip do?', 'It turns the shaking into numbers', 'It makes the sound louder in the room', 'It closes the lid'],
  });
})();
