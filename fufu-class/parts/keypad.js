/* The keypad of fufu: you choose with the keys, the console shows it. The question is the mango question of the client's sample day */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, V = C.V, PI = Math.PI, A = PI / 3, DARK = '#17191f', RED = '#ff2a24', RIGHT = 2; // the console leans 60 degrees, like in the big build
  const CON = [38, 59.6, -118], tilted = (x, y, z) => [CON[0] + x, CON[1] + y * Math.cos(A) - z * Math.sin(A), CON[2] + y * Math.sin(A) + z * Math.cos(A)]; // a place on the lying console, now that it leans
  const KEYX = [-21.8, -7.3, 7.3, 21.8], LAMPX = -16.1, ALL = [[-84, 8, -122], [116, 104, 40]], KEYS = [[-46, 0, -52], [46, 20, 54]], NUM = ['4', '6', '5', '3'], SAY = ['one dot', 'two dots', 'three dots', 'four dots'], MOVES = ['Arrow keys', 'OK key', 'Play and repeat keys', 'Four answer keys'];
  const DOTS = [[[0, 0]], [[-1, 1], [1, -1]], [[-1, 1], [0, 0], [1, -1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]]];

  /* ---------- the picture on the console's screen: light grey with black letters, like the real one ---------- */
  const text = (c, s, x, y, size, col, w) => { c.font = `${w || 600} ${size}px Inter, Verdana, sans-serif`; c.fillStyle = col || DARK; c.fillText(s, x, y); }, disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const mango = (c, x, y, s) => { c.save(); c.translate(x, y); c.scale(s, s); const g = c.createLinearGradient(34, -36, -34, 44); [[0, '#a9c93f'], [0.24, '#ffd23c'], [0.62, '#ffb02a'], [1, '#ee6a35']].forEach((q) => g.addColorStop(...q)); c.fillStyle = g; c.beginPath(); c.moveTo(12, -40); c.bezierCurveTo(38, -44, 54, -18, 47, 7); c.bezierCurveTo(40, 32, 12, 45, -16, 46); c.bezierCurveTo(-32, 47, -43, 46, -44, 36); c.bezierCurveTo(-45, 28, -46, 18, -42, 4); c.bezierCurveTo(-35, -22, -12, -38, 12, -40); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-14, -8, 17, 7, -0.85, 0, 7); c.fill(); c.strokeStyle = '#6b4a2a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(13, -40); c.lineTo(17, -53); c.stroke(); c.fillStyle = '#3f9a4b'; c.beginPath(); c.moveTo(17, -50); c.quadraticCurveTo(38, -70, 62, -48); c.quadraticCurveTo(38, -38, 17, -50); c.fill(); c.restore(); };
  // the strip on the left is as on the real fufu: battery, Wi-Fi, whose turn it is, right or not
  const strip = (c, r) => { c.fillStyle = '#dcdfe4'; c.fillRect(0, 0, 48, 600); c.strokeStyle = '#9aa1ac'; c.lineWidth = 2; [100, 200, 300, 500].forEach((y) => { c.beginPath(); c.moveTo(0, y); c.lineTo(48, y); c.stroke(); }); c.beginPath(); c.moveTo(48, 0); c.lineTo(48, 600); c.stroke(); c.strokeStyle = DARK; c.lineWidth = 3; c.strokeRect(16, 34, 16, 34); c.fillStyle = DARK; c.fillRect(20, 29, 8, 5); c.fillRect(19, 44, 10, 21); [9, 17].forEach((q) => { c.beginPath(); c.arc(24, 160, q, -2.4, -0.74); c.stroke(); }); disc(c, 24, 160, 3); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(24, 330 + i * 26, 7, 0, 7); if (!i) c.fill(); c.stroke(); } text(c, '1', 24, 456, 34); c.lineWidth = 6; c.lineCap = c.lineJoin = 'round'; c.beginPath(); if (r === 1) { c.moveTo(12, 552); c.lineTo(21, 562); c.lineTo(37, 540); c.stroke(); } else if (r === 2) { c.arc(24, 551, 11, -0.6, 4.4); c.stroke(); } };
  const page = (sel, r) => (c, W, H) => {
    c.fillStyle = '#f4f6f8'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle'; strip(c, r); const x0 = 536;
    if (r === 1) { [0, 1, 2, 3, 4].forEach((i) => mango(c, x0 - 260 + i * 130, 150, 1.05)); text(c, 'Right!', x0, 330, 96, '#12805f', 700); text(c, '2 and 3 make 5', x0, 460, 56, '#4a5163', 500); return; }
    text(c, r === 2 ? 'Try again. Count all mangoes.' : 'How many mangoes in all?', x0, 58, 50, r === 2 ? '#c9402c' : DARK, 700);
    [['Monday', 100, 340, 2], ['Tuesday', 470, 460, 3]].forEach(([t, x, w, n]) => { c.lineWidth = 3; c.strokeStyle = '#9aa1ad'; c.fillStyle = '#fff'; C.rr(c, x, 112, w, 244, 20); c.fill(); c.stroke(); text(c, t, x + w / 2, 150, 34, '#4a5163', 600); for (let i = 0; i < n; i++) mango(c, x + w / 2 + (i - (n - 1) / 2) * 138, 268, 1.12); });
    NUM.forEach((t, i) => { const x = 100 + i * 212, on = i === sel; c.fillStyle = on ? '#c3c9d2' : '#fff'; c.strokeStyle = DARK; c.lineWidth = on ? 7 : 3; C.rr(c, x, 404, 194, 150, 18); c.fill(); c.stroke(); c.lineWidth = 3; c.fillStyle = '#fff'; C.rr(c, x + 20, 445, 68, 68, 13); c.fill(); c.stroke(); c.fillStyle = DARK; DOTS[i].forEach(([a, b]) => disc(c, x + 54 + a * 16, 479 + b * 16, 7)); text(c, t, x + 138, 482, 84, DARK, 700); });
  };

  C.part('keypad', {
    n: 'The keypad', tag: 'Arrows, OK and four answers', model: 'fufu-keypad', view: [0.36, 0.86, 1], size: '89 mm wide, 101 mm deep and 18 mm thick',
    what: 'With the keypad you choose and answer. You can feel every key, so you do not need a touch screen.',
    pieces: [
      P('Bottom case', 'The lower half of the case. Screws go through its four posts, and thin ribs make it stiff.', 'is the lower half, with ribs and screw posts', { out: [0, 0, 0] }),
      P('Key board', 'A small switch sits under every key. It clicks when you press. The black chip feels it and tells the console.', 'has a small switch for every key', { out: [0, 28, -10] }),
      P('Earphone sockets', 'Four sockets in the front edge, one for each learner. All of you can listen at the same time.', 'lets four learners listen', { out: [0, 20, 40] }),
      P('Arrow keys', 'They move the choice on the screen: up, down, left and right. The left arrow also takes you one step back.', 'moves the choice on the screen', { out: [-28, 63, -10] }),
      P('OK key', 'Press it when you are sure. Then fufu checks your answer.', 'makes fufu check your answer', { out: [-28, 80, -10] }),
      P('Play and repeat keys', 'One key stops the sound and starts it again. The other key plays the question once more.', 'can play the question again', { out: [6, 50, -8] }),
      P('Four answer keys', 'One dot, two dots, three dots, four dots. Every answer on the screen has its own key. The dots are the same in every language.', 'has one, two, three and four dots', { out: [2, 54, 8] }),
      P('Top cover', 'It closes the case and holds the keys in their places. The four small holes are for red lights.', 'has a hole for every key', { out: [0, 106, -30] }),
    ],
    demo: {
      t: 'Count the mangoes on the screen. Press the key with the right number of dots, then press OK. Look inside to see what a key does.',
      ui: [{ k: 'a', type: 'pick', label: 'Answer key', list: ['•', '••', '•••', '••••'], v: -1 }, { k: 'ok', type: 'btn', label: 'Press OK', val: 1 }, { k: 'i', type: 'toggle', on: 'Close it again', off: 'Look inside', v: false }],
      props: ['fufu-console', 'usb-cable'], box: ALL, view: [-0.04, 0.62, 1], eyes: [['All'], ['The keys', KEYS, [0, 1.05, 1]], ['The screen', [[CON[0] - 92, 14, -140], [CON[0] + 92, 122, -80]], [0, 0.5, 1]]],
      start(p, X) {
        const c = X.prop('fufu-console', CON); c.g.rotation.x = A; X.s = c.h('screen').screen(1024, 600); X.lamp = c.h('lamp1');
        // it leans on a pencil that sits in the slanting hole of its back
        const d = V(0, -0.921, 0.39).applyAxisAngle(V(1, 0, 0), A), a = V(...tilted(0, 0, -30)).addScaledVector(d, -7), L = (a.y - 3) / -d.y, g = X.b.group(0, 0, 0); g.position.copy(a); g.quaternion.setFromUnitVectors(V(0, -1, 0), d); X.b.rod(3.6, 3.6, L - 17, '#f0a818', 0, -(L - 17) / 2, 0, { in: g, n: 6 }); X.b.rod(3.7, 3.7, 11, '#c9ccd0', 0, -(L - 11.5), 0, { in: g, m: 'metal', n: 24 }); X.b.rod(3.3, 3.4, 7, '#e58a86', 0, -(L - 2.6), 0, { in: g, m: 'soft', n: 24 });
        // the cable from the left side of the keypad to the left side of the console
        X.prop('usb-cable', [-44.5, 9, -8], 90); const e = tilted(-99, 9, 2), q = X.prop('usb-cable', e, 90); q.g.rotation.x = A;
        const way = [[-68, 9, -8], [-73, 9, -8], [-84, 7.4, -9], [-101, 1.9, -22], [-113, 1.9, -52], [-114, 12, -86], [-106, 46, -104], [e[0] - 37, e[1] - 1, e[2]], [e[0] - 28, e[1], e[2]], [e[0] - 23, e[1], e[2]]]; X.wire(way, '#e9eaea', 3.6);
        // the message: switch, chip, cable, console
        const chip = [21.5, 10.6, 18.2]; X.sig = [...KEYX.map((x) => [[x, 9.4, 26.4], [x + (x < 21 ? 3 : 0), 9.4, 22.4], [18, 9.4, 20.4], chip]), [[-10.8, 9.4, -6.4], [-3, 9.4, 1], [10, 9.4, 13], chip]].map((w) => X.flow(w, 6, '#ffd21f', 2.6));
        X.bus = X.flow([chip, [12, 9.4, 12.6], [-14, 9.4, 11], [-28, 9.4, 7.6], [-33.4, 10, 3.8], [-35.6, 9.4, -3], [-37, 9.6, -7.4], [-48, 9.4, -8], [-68, 9, -8]], 12, '#ffd21f', 2.6); X.run2 = X.flow(way, 22, '#ffb300', 5, { round: 0.5 }); X.hit = X.glow('#ffd21f', 26);
        // the red light shines through the thin plastic round its hole
        const cv = C.canvas(128, 128, (x) => { const r = x.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.34, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); }); X.patch = new T.MeshBasicMaterial({ color: RED, map: cv, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); X.shape(new T.CircleGeometry(5.6, 40).rotateX(-PI / 2), '', [LAMPX, 17.09, -31.7], { mat: X.patch, flat: true });
        Object.assign(X, { sel: -1, was: -1, res: 0, k: 0, down: {}, last: 9 }); X.press = (k) => { X.down[k] = 0.34; X.last = 0; X.pop(); }; X.s.draw(page(-1, 0));
      },
      tick(p, X, v, dt) {
        if (X.was !== v.a) { X.was = X.sel = v.a; X.res = 0; if (v.a >= 0) { X.press('answer' + (v.a + 1)); X.from = v.a; } X.s.draw(page(X.sel, 0)); }
        if (v.ok) { v.ok = 0; X.press('ok'); X.from = 4; if (X.sel >= 0) { X.res = X.sel === RIGHT ? 1 : 2; X.s.draw(page(X.sel, X.res)); } }
        Object.keys(X.down).forEach((k) => { X.down[k] = Math.max(0, X.down[k] - dt); const t = X.down[k] / 0.34; p.h(k).move(0, -1.2 * Math.min(1, t * 2.6, (1 - t) * 6 + (t > 0.98 ? 0.4 : 0)), 0); }); X.last += dt;
        X.k += ((v.i ? 1 : 0) - X.k) * Math.min(1, dt * 4); if (X.in !== v.i) { if (X.in !== undefined || v.i) X.look(v.i ? KEYS : ALL, v.i ? [-0.12, 1.5, 1] : [-0.04, 0.62, 1]); X.in = v.i; }
        p.h('Top cover').see(1 - 0.9 * X.k); MOVES.forEach((n) => p.h(n).see(1 - 0.72 * X.k)); const on = v.i && X.from != null; X.sig.forEach((q, i) => q.set(on && i === X.from ? 0.42 : 0)); X.bus.set(on ? 0.2 : 0); X.run2.set(on || (X.last < 2.4 && X.from != null) ? 0.24 : 0);
        const at = X.from == null ? null : X.from < 4 ? [KEYX[X.from], 14, 29.9] : [-10.8, 14, -2.4]; if (at) X.hit.at(at); X.hit.set(on ? 0.5 + 0.3 * Math.sin(X.t * 6) : 0); p.h('lamp1').light(RED, 2.4 - 1.2 * X.k); X.patch.opacity = 0.8 * (1 - 0.8 * X.k); X.lamp.light(RED, 2.4);
      },
      read(v, X) { const r = X.res === 1 ? '<b>Right!</b> 2 and 3 make 5.' : X.res === 2 ? '<b>Try again.</b> Count all mangoes and press another key.' : ''; if (v.i) return X.from == null ? 'Press a key and watch the yellow dots.' : `The switch under the key clicks. The black chip feels it and sends a message through the cable to the console. ${r}`; return r || (X.sel >= 0 ? `You pressed the key with <b>${SAY[X.sel]}</b>. Are you sure? Then press <b>OK</b>.` : 'Which answer is right? Press its key.'); },
    },
    quiz: ['Which key do you press to hear the question again?', 'The repeat key', 'The left arrow', 'The key with one dot'],
    win: 'You built the keypad of fufu.',
  });
})();
