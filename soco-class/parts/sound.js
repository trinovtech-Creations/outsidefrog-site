/* Sound sensor */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, PI = Math.PI;
  // a place on the back of the board as one sees it from behind: mm from its lower left corner, h above it
  const back = (x, y, h) => [7 - x, y + 0.22, -0.8 - h], MIC = 12.92, SKIN = 6.73;
  const FROM = { front: [-0.62, 0.42, 1], back: [-0.7, 0.45, -1] }, BEHIND = ['Pins', 'Setting screw', 'Amplifier chip'];
  // the word one sees, how loud, how many waves, how long the skin shakes, size of the word
  const SOUND = [null, ['psst', 0.25, 3, 1.6, 5], ['clap!', 0.7, 3, 1.2, 7.5], ['HEY!', 1, 5, 2.4, 10]];
  // for every view: what the camera shows, from where; where the display stands, its turn and size
  const LOOK = [
    [[[-7.5, 0, -8], [27, 23, 6]], [-0.62, 0.36, 1], [24, 0, -10], -0.5, 1],
    [[[-5, 6, 0.5], [5, 23, 24]], [-1, 0.3, 0.5], [36, 0, -1], -1.1, 1.4],
    [[[-22, 0, -11], [7, 21, 6]], [-0.62, 0.42, -1], [-16, 0, 6.5], PI + 0.6, 0.88],
  ];
  C.part('sound', {
    n: 'Sound sensor', tag: 'Hears a clap', model: 'sound', view: FROM.front, size: '20 mm high and 14 mm wide, without the pins',
    what: 'This is an ear for SoCo. Sound shakes a thin skin inside the microphone, and the shaking becomes an electric signal.',
    pieces: [
      P('Purple board', 'It carries all the parts and joins them with thin copper lines under the purple lacquer. The gold rings are for the pins.', 'carries all the other parts', { out: [0, 0, 0] }),
      P('Amplifier chip', 'The signal from the microphone is tiny. This chip makes it bigger. It sits on the back and is smaller than a grain of rice.', 'makes a tiny signal bigger', { out: [3, 15, -8], zoom: 3 }),
      P('Setting screw', 'Turn the silver cross with a small screwdriver. It sets how much bigger the chip makes the signal: 25 to 125 times.', 'you can turn with a screwdriver', { out: [-9, -1, -9], zoom: 2 }),
      P('Pins', 'Power, ground and signal for the Controller. The letters VCC, GND and OUT tell you which pin is which.', 'goes to the Controller', { out: [0, 0, -9] }),
      P('White cup', 'It holds everything in its place. In the middle sits a tiny black transistor. It gives the weak signal the strength to travel to the chip.', 'has a tiny transistor inside', { out: [0, 0, 9] }),
      P('Back plate', 'A metal plate with four holes. Its thin coat keeps an electric charge for many years. The plate does not move. The orange ring keeps the skin a hair’s width away from it.', 'has a charge and stays still', { out: [0, 12, 8] }),
      P('Thin skin', 'Much thinner than paper and stretched like the skin of a drum. Sound makes it shake, and its distance to the back plate changes.', 'shakes when a sound comes', { out: [8, 11, 12] }),
      P('Metal can', 'It protects the skin. Sound goes in through the round hole, under the soft black cloth.', 'protects the skin and has one round hole', { out: [5, -1, 18] }),
      P('Black cloth', 'Soft felt. It keeps dust and wind away from the skin and lets the sound through.', 'is soft and lets the sound through', { out: [6, 20, 8] }),
    ],
    demo: {
      t: 'Whisper, clap or shout. The skin shakes, the signal wiggles with it, and the chip makes it bigger. This is slow motion: the real skin shakes hundreds of times in a second, too little and too fast to see.',
      ui: [{ k: 'w', type: 'btn', label: 'Whisper', val: 1 }, { k: 'w', type: 'btn', label: 'Clap', val: 2 }, { k: 'w', type: 'btn', label: 'Shout', val: 3 }, { k: 'c', type: 'pick', label: 'Look at', list: ['The whole sensor', 'Inside the microphone', 'The back'], v: 0 }, { k: 'g', type: 'range', label: 'Setting screw: makes it bigger', min: 25, max: 125, step: 5, v: 75, unit: ' times' }],
      hide: ['Black cloth'], box: LOOK[0][0], view: LOOK[0][1],
      start(p, X) {
        Object.assign(X, { a: 0, ph: 0, pk: 0, hold: 0, last: -1, ev: null, cam: 0, n: 0, h: new Float32Array(110), hn: 0, rot: 0 });
        // three wires to the Controller
        [[-2.5, '#eab917'], [0.05, '#17181a'], [2.6, '#b8201c']].forEach(([x, c], i) => { X.b.box(2.45, 2.45, 8, '#1b1c1f', x, 1.42, -8.2, { e: 0.2 }); X.b.wire([[x, 1.42, -11], [x + 0.2 * (i - 1), 1.3, -15], [x + i - 1, 0.62, -20], [x + 6 + 2 * i, 0.62, -34], [x + 24, 0.62, -56], [x + 60, 0.62, -80]], 0.6, c); });
        // the sound: its word and its rings
        X.words = SOUND.slice(1).map(([s, , , , size]) => { const t = C.canvas(512, 200, (c, w, h) => { c.font = '700 150px Fredoka, Verdana, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 22; c.strokeStyle = '#ffffff'; c.strokeText(s, w / 2, h / 2); c.fillStyle = '#2f6bdf'; c.fillText(s, w / 2, h / 2); }); const m = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); m.userData.flat = 1; m.visible = false; X._g.add(m); return { m, size }; });
        X.rings = X.waves([8, 14.5, 30], [-8, -1.6, -20], '#3f8cff', 21, 3.4);
        // the display: the tiny signal, the big signal and SoCo's number
        X.d = X.b.group(...LOOK[0][2]); X.d.rotation.y = LOOK[0][3]; X.b.box(17.4, 11.4, 1, '#1b1e25', 0, 12.6, -0.56, { in: X.d, e: 0.4 }); X.b.box(9, 0.9, 4, '#1b1e25', 0, 0.45, -0.6, { in: X.d, e: 0.3 }); X.b.box(1.6, 7.4, 0.8, '#1b1e25', 0, 4, -0.6, { in: X.d, e: 0.2 });
        X.cv = document.createElement('canvas'); X.cv.width = 640; X.cv.height = 400; X.tx = new T.CanvasTexture(X.cv); X.tx.colorSpace = T.SRGBColorSpace; X.tx.anisotropy = 8; X.shape(new T.PlaneGeometry(16.4, 10.25), '#fff', [0, 12.6, 0], { mat: new T.MeshBasicMaterial({ map: X.tx, toneMapped: false }), flat: true, in: X.d });
        // the signal: small dots from the microphone to the chip, large ones from the chip to the pin OUT
        const h = 0.5; X.small = X.flow([back(5.65, 14.65, 1.1), back(6.15, 13.9, h), back(6.1, 12.75, h), back(4.6, 12.7, 1.1), back(4.5, 11.8, 1.1), back(4.5, 10, h), back(5.1, 9.35, h), back(6.1, 9.15, h), back(7, 8.6, 1.2)], 16, '#66e08f', 0.32, { round: 0.1 }); X.big = X.flow([back(7, 8.6, 1.2), back(8, 7.9, h), back(8.6, 7.5, h), back(8.9, 6.9, 1.6), back(9, 5.1, 1.7), back(9.45, 3.4, h), back(9.5, 1.9, 1.2), back(9.5, 1.2, 4), back(9.5, 1.2, 8.6)], 16, '#ffc531', 0.75, { round: 0.1 });
        // inside the microphone: the charge on the back plate
        X.charge = []; for (let i = 0; i < 18; i++) { const r = 3.3 * Math.sqrt((i + 0.5) / 18), a = i * 2.4, m = X.b.ball(0.2, '#ffd21f', r * Math.cos(a), MIC + r * Math.sin(a), SKIN - 0.05, { em: '#ffb400', ei: 0.7 }); m.visible = false; X.charge.push(m); }
        X.tiny = X.flow([[0, MIC, SKIN - 0.3], [0, MIC - 1.4, 5.9], [0, MIC - 1.5, 2.8], [0, MIC, 2.6], [1.35, MIC + 1.95, 2.2], [1.35, MIC + 1.95, 0.9]], 12, '#66e08f', 0.3, { round: 0.1 }); X.fill = X.spot('#ffffff', [-14, 26, -26], 40);
      },
      tick(p, X, v, dt) {
        if (v.w) { const s = SOUND[v.w]; X.ev = { t: X.t, s, i: 0 }; X.pk = 0; X.last = Math.min(100, Math.round((s[1] * v.g * 100) / 75)); X.words.forEach((q, i) => { q.t = i === v.w - 1 ? X.t : -9; }); if (v.w === 2) X.pop(); v.w = 0; }
        // the waves fly in, then the skin starts to shake
        const e = X.ev, f = Math.min(1, dt * 6); let to = 0; if (e) { const at = X.t - e.t; while (e.i < e.s[2] && at >= e.i * 0.42) { X.rings.send(e.s[1]); e.i++; } if (at > 0.8 && at < 0.8 + e.s[3]) to = e.s[1]; else if (at > 9) X.ev = null; }
        X.a += (to - X.a) * (1 - Math.exp(-dt * (to > X.a ? 7 : 1.7))); if (X.a < 0.002) X.a = 0; X.ph += dt * 2 * PI * 1.7; const s = X.a * Math.sin(X.ph), loud = Math.min(1, (X.a * v.g) / 75);
        X.words.forEach((q) => { const u = (X.t - (q.t == null ? -9 : q.t)) / 1.8, on = u >= 0 && u < 1; q.m.visible = on; if (!on) return; const k = q.size * Math.min(1, 0.4 + u * 4); q.m.scale.set(k * 1.6, k * 0.62, 1); v.c === 1 ? q.m.position.set(0, 5.2, 23.4 - 3 * u) : q.m.position.set(6 - 2 * u, 15.5 + q.size * 0.1, 29 - 5 * u); q.m.material.opacity = Math.min(1, u * 8) * Math.min(1, (1 - u) * 3); });
        // the view
        const c = v.c; if (X.cam !== c) { X.cam = c; const L = LOOK[c]; X.look(L[0], L[1]); X.d.position.set(...L[2]); X.d.rotation.y = L[3]; X.d.scale.setScalar(L[4]); }
        X.in = (X.in || 0) + ((c === 1 ? 1 : 0) - (X.in || 0)) * Math.min(1, dt * 4); const o = X.in; p.h('Metal can').move(0, 0, 13.5 * o); p.h('Metal can').see(o > 0.5 ? 1 : 0.1); p.h('Thin skin').move(0, 0, 3.6 * o); p.h('White cup', 'cup').see(o > 0.5 ? 0.3 : 1); X.charge.forEach((m) => { m.visible = o > 0.9; }); X.fill.set(c === 2 ? 0.5 : 0);
        // closed, the skin has only room to bend outwards; opened up it swings both ways
        const k = (c === 1 ? 25 * s : 6.5 * (X.a + s)) * 1; p.h('membrane').size(1, 1, Math.abs(k) < 0.05 ? 0.05 : k);
        X.tiny.set(c === 1 ? 0.5 * X.a : 0); X.small.set(c === 2 ? 0.4 * X.a : 0); X.big.set(c === 2 ? 0.4 * X.a : 0); X.rot += ((v.g - 75) / 50 - X.rot) * f; p.h('rotor').turn('z', X.rot * 2.2);
        // the number keeps the loudest moment for a while
        if (loud >= X.pk) { X.pk = loud; X.hold = 1.6; } else if ((X.hold -= dt) < 0) X.pk *= Math.pow(0.12, dt);
        X.hn += dt * 30; for (; X.hn >= 1; X.hn--) { X.h.copyWithin(0, 1); X.h[109] = s; X.dirty = 1; } if (!X.dirty) return; X.dirty = 0;
        const x = X.cv.getContext('2d'), wave = (y, amp, col, w) => { x.beginPath(); for (let i = 0; i < 110; i++) x[i ? 'lineTo' : 'moveTo'](28 + i * 3.36, y - Math.max(-1, Math.min(1, X.h[i] * amp[0])) * amp[1]); x.strokeStyle = col; x.lineWidth = w; x.lineJoin = 'round'; x.stroke(); };
        x.fillStyle = '#0c1a15'; x.fillRect(0, 0, 640, 400); x.fillStyle = '#9fb8ad'; x.font = '600 32px Inter, Verdana, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('from the skin', 28, 36); x.fillText('after the chip', 28, 158); x.fillText('SoCo reads', 432, 100);
        wave(92, [1, 9], '#66e08f', 5); wave(284, [v.g / 75, 92], '#ffc531', 7); const n = Math.round(X.pk * 100); x.fillStyle = n > 50 ? '#ffc531' : '#7dffa8'; x.font = `700 ${n > 99 ? 104 : 128}px Inter, Verdana, sans-serif`; x.textAlign = 'center'; x.fillText(n, 524, 204); X.tx.needsUpdate = true;
      },
      read: (v, X) => (X.last < 0 ? 'Silence: the number stays at <b>0</b>. Make a sound! ' : `The last sound gave <b>${X.last}</b>. `) + (X.last > 50 ? 'That is over 50: a clap fan would start.' : 'A clap fan starts when the number goes <b>over 50</b>.'),
    },
    quiz: ['What shakes when a sound comes in?', 'The thin skin', 'The back plate', 'The pins'],
  });
  // the chip, the screw and the pins are on the back: when one of them comes off, the camera goes round the board
  Object.defineProperty(C.parts.sound, 'view', { get() { const S = window.socoClass && window.socoClass.S; return S && S.phase === 'open' && S.hot && BEHIND.includes(S.hot.n) ? FROM.back : FROM.front; } });
})();
