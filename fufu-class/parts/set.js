/* Level 1, the big build: the whole fufu on the desk, like in the client's films. Millimetres, the middle of the keypad is 0, 0. The console leans on an ordinary pencil. */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, F = window.FufuClass, K = C.bench, P = C.P, PI = Math.PI, A = PI / 3; // the console leans 60 degrees
  const CON = [66, 59.6, -118], RED = '#ff2a24', GREEN = '#25c46a', X = (n) => 22 + 45 * n, Z = 4.5, SEAT = 17.5;
  const tilted = (x, y, z) => [CON[0] + x, CON[1] + y * Math.cos(A) - z * Math.sin(A), CON[2] + y * Math.sin(A) + z * Math.cos(A)]; // a place on the lying console, now that it leans

  /* ---------- what the screen shows: white with black letters, like the real one ---------- */
  const W = 1024, H = 600, page = (f) => (x) => { x.fillStyle = '#f4f6f8'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle'; f(x); }, FONT = (w, s) => `${w} ${s}px Fredoka, "Noto Sans Kannada", "Noto Sans Devanagari", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", Inter, Arial, sans-serif`;
  const put = (x, t, X0, Y0, s, c, w) => { x.fillStyle = c || '#17191f'; x.font = FONT(w || 600, s); x.fillText(t, X0, Y0); };
  const DOTS = [[[0, 0]], [[-1, 1], [1, -1]], [[-1, 1], [0, 0], [1, -1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]]];
  const key = (x, n, X0, Y0) => { x.lineWidth = 3; x.strokeStyle = '#17191f'; x.fillStyle = '#fff'; C.rr(x, X0 - 32, Y0 - 32, 64, 64, 12); x.fill(); x.stroke(); x.fillStyle = '#17191f'; DOTS[n].forEach(([a, b]) => { x.beginPath(); x.arc(X0 + a * 15, Y0 + b * 15, 6.5, 0, 7); x.fill(); }); };
  const hello = page((x) => { put(x, 'fufu', W / 2, 190, 170); put(x, 'Which language?', W / 2, 340, 50, '#4a5163', 500); ['ಕನ್ನಡ', 'हिन्दी', 'English'].forEach((t, i) => { x.lineWidth = 3; x.strokeStyle = '#9aa1ad'; C.rr(x, 92 + i * 290, 420, 260, 92, 14); x.stroke(); put(x, t, 222 + i * 290, 468, 46, null, 500); }); });
  const word = (x, w, c) => { put(x, '🦇', 230, 170, 190); [...w].forEach((s, i) => { const X0 = 500 + i * 160; x.lineWidth = 5; x.strokeStyle = s === '_' ? '#d8402c' : '#17191f'; x.setLineDash(s === '_' ? [16, 12] : []); C.rr(x, X0 - 68, 92, 136, 150, 18); x.stroke(); x.setLineDash([]); if (s !== '_') put(x, s, X0, 170, 120, i ? null : c, 700); }); };
  const ask = page((x) => { word(x, '_at'); put(x, 'Which letter is missing?', W / 2, 340, 54, null, 500); ['p', 'b', 't', 's'].forEach((t, i) => { key(x, i, 150 + i * 220, 478); put(x, t, 226 + i * 220, 474, 72, null, 700); }); });
  const right = page((x) => { word(x, 'bat', '#12805f'); put(x, 'Right!', W / 2, 360, 92, '#12805f', 700); put(x, 'b, a, t makes bat', W / 2, 480, 54, '#4a5163', 500); }), again = page((x) => { word(x, '_at'); put(x, 'Try again', W / 2, 360, 92, '#c9402c', 700); put(x, 'Say bat slowly. What is the first sound?', W / 2, 480, 48, '#4a5163', 500); });

  const cube = (h, p, s, x, y, z, turn) => { const c = p.add(h, 'fufu-cube', [x, y, z], { turn }), t = F.face(s, F.tone(s)); c.h.face.mats.forEach((m) => { if (m.map) { m.map = t; m.needsUpdate = true; } }); return c; };
  const lamps = (r) => Object.values(r.r.handles).map((q) => q.lamp).filter(Boolean), glow = (L, c, k) => L.forEach((q) => q.light(c, k));

  C.part('set', {
    n: 'Set up fufu', tag: 'Put everything together', kit: true, real: true, mm: 0.0138, mat: 1, view: [0.02, 0.95, 1], mid: 40, row: 470, keep: ['screen', 'face', 'lamp', 'lamp1', 'lamp2', 'lamp3', 'lamp4', 'answer1', 'answer2', 'answer3', 'answer4'],
    props: ['fufu-console', 'fufu-keypad', 'fufu-slot', 'fufu-cube', 'fufu-jack', 'fufu-bud', 'usb-cable'],
    what: 'Now you know every part. Set up fufu for four learners, then answer the first question.',
    pieces: [
      P('Console', 'It leans on a pencil, so everyone can see the screen.', 'is the big screen', (h, p) => {
        const c = p.add(h, 'fufu-console', CON, { tilt: 60 }), s = c.h.screen.screen(W, H); s.draw(hello); Object.assign(h.g.userData, { s, lamp: [1, 2, 3, 4].map((i) => c.h['lamp' + i]) });
        // the pencil goes into the slanting hole in the back and stands on the desk with its rubber end
        const d = C.V(0, -0.921, 0.39).applyAxisAngle(C.V(1, 0, 0), A), a = C.V(...tilted(0, 0, -30)).addScaledVector(d, -7), L = (a.y - 3) / -d.y, g = h.group(0, 0, 0); g.position.copy(a); g.quaternion.setFromUnitVectors(C.V(0, -1, 0), d); const k = { in: g };
        h.rod(3.6, 3.6, L - 17, '#f0a818', 0, -(L - 17) / 2, 0, Object.assign({ n: 6 }, k)); h.rod(3.7, 3.7, 11, '#c9ccd0', 0, -(L - 11.5), 0, Object.assign({ m: 'metal', n: 24 }, k)); h.rod(3.3, 3.4, 7, '#e58a86', 0, -(L - 2.6), 0, Object.assign({ m: 'soft', n: 24 }, k));
      }, { les: 'console' }),
      P('Keypad', 'It lies in front of the console. A cable joins the two.', 'has arrows, OK and answer keys', (h, p) => {
        const c = p.add(h, 'fufu-keypad'); h.g.userData.k = c.h; const e = tilted(-99, 9, 2);
        K.cable(h, p, { at: [-44.5, 9, -8], dir: [-1, 0, 0] }, { at: e, dir: [-1, 0, 0] }, [[-100, 1.9, 6], [-128, 1.9, -46], [-104, 1.9, -104], [-88, 24, -124]], { d: 3.6, c: '#e9eaea' });
      }, { les: 'keypad' }),
      P('Chain of slots', 'Three slots, plugged together. The first one goes into the side of the keypad.', 'has three places for cubes', (h, p) => { h.g.userData.l = [1, 2, 3].map((n) => lamps(p.add(h, 'fufu-slot', [X(n), 0, Z]))); }, { les: 'slot' }),
      P('Cube a', 'The vowel of the word bat. It goes in the middle slot.', 'goes in the middle slot', (h, p) => { cube(h, p, 'a', X(2), SEAT, Z); }, { les: 'cube' }),
      P('Cube t', 'The last letter of the word bat.', 'goes in the last slot', (h, p) => { cube(h, p, 't', X(3), SEAT, Z); }, { les: 'cube' }),
      P('More cubes', 'The other cubes wait at the side.', 'is waiting to be used', (h, p) => { [...'bpsdmo'].forEach((s, i) => cube(h, p, s, 222 + (i % 3) * 40, 0, -14 + Math.floor(i / 3) * 42, [6, -9, 3, -5, 12, -4][i])); }, { les: 'cube' }),
      P('Earphones', 'One pair for each learner. They go into the front of the keypad.', 'lets every learner listen', (h, p) => {
        // measures of the plug, the bud and the box with the three buttons: cad/fufu-ear.py
        // a cable that leaves a (direction u) and ends in b (direction v points out of b); low: how high its middle lies
        const lay = (r, a, u, b, v, low, k) => { const L = Math.hypot(a[0] - b[0], a[2] - b[2]) * (k || 0.4), N = 9, q = []; for (let i = 0; i <= N; i++) { const t = i / N, m = 1 - t, f = [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t], e = Math.max(0, 1 - Math.min(t, m) * 3.4); q.push([f[0] * a[0] + f[1] * (a[0] + u[0] * L) + f[2] * (b[0] + v[0] * L) + f[3] * b[0], low + (m * a[1] + t * b[1] - low) * e * e, f[0] * a[2] + f[1] * (a[2] + u[1] * L) + f[2] * (b[2] + v[1] * L) + f[3] * b[2]]); } h.wire(q, r, c, o); };
        const c = '#cf2436', dk = '#17181b', o = { m: 'soft' }; [-21.8, -7.3, 7.3, 21.8].forEach((x, i) => {
          const s = [-1.55, -0.55, 0.55, 1.55][i], a = Math.atan(s * 0.3), S = Math.sin(a), Cx = Math.cos(a), bx = x + s * 19, bz = 118 + (i % 2) * 7, on = (r, f) => [bx + Cx * r + S * f, bz - S * r + Cx * f]; // on(right, front) of the box, which lies along the cable
          p.add(h, 'fufu-jack', [x, 6.8, 50.5]); const q = on(0, -15.5); lay(1.3, [x, 6.8, 64], [0, 1], [q[0], 2.6, q[1]], [-S, -Cx], 1.5);
          h.box(7, 5.2, 31, dk, bx, 2.6, bz, { r: [0, a, 0] }); [-5, 0, 5].forEach((f) => { const w = on(0, f); h.cyl(2, 2, 0.5, '#2a2c31', w[0], 5.35, w[1]); });
          [-1, 1].forEach((e) => {
            const t = ((s * 9 + (e > 0 ? 26 : -20)) * Math.PI) / 180, at = [x + s * 44 + e * 13, 0, 178 + (i % 2) * 8 + e * 4], c0 = [at[0] - 4.2 * Math.cos(t) - 17.4 * Math.sin(t), 1.7, at[2] + 4.2 * Math.sin(t) - 17.4 * Math.cos(t)], d = [0.2 * Math.cos(t) - 0.92 * Math.sin(t), -0.2 * Math.sin(t) - 0.92 * Math.cos(t)], w = on(e * 0.95, 15.5);
            p.add(h, 'fufu-bud', at, { turn: (t * 180) / Math.PI }); lay(0.8, [w[0], 2.2, w[1]], [S, Cx], c0, d, 0.9, 0.45);
          });
        });
      }, { les: 'ear' }),
    ],
    demo: {
      t: 'fufu asks: which letter is missing in bat? Press the answer key with the right number of dots.', ui: [{ k: 'a', type: 'pick', label: 'Answer key', list: ['no key', '•', '••', '•••', '••••'], v: 0 }],
      eyes: [['All'], ['The screen', [[-35, 4, -125], [167, 126, -50]], [0, 0.42, 1]], ['The cubes', [[-46, 0, -50], [184, 48, 56]], [0.06, 0.95, 1]]],
      start(p, X0) { p.piece('Console').s.draw(ask); X0.c = X0.prop('fufu-cube', [X(1), SEAT, Z]); X0.c.g.visible = false; const t = F.face('b', F.tone('b')); X0.c.h('face').mats.forEach((m) => { if (m.map) { m.map = t; m.needsUpdate = true; } }); X0.h = 0; X0.was = 0; },
      tick(p, X0, v, dt) {
        const k = p.piece('Keypad').k, L = p.piece('Chain of slots').l, S = p.piece('Console'), ok = v.a === 2;
        if (X0.was !== v.a) { X0.was = v.a; X0.h = 1; S.s.draw(!v.a ? ask : ok ? right : again); if (v.a) X0.pop(); }
        for (let i = 1; i < 5; i++) k['answer' + i].move(0, i === v.a ? -1.1 : 0, 0); X0.h = Math.max(0, X0.h - dt * 2.6); X0.c.g.visible = ok; X0.c.g.position.y = SEAT + X0.h * X0.h * 60;
        L.forEach((q, i) => { const on = i || ok; glow(q, on ? GREEN : RED, on ? 1 : 0.7 + 0.5 * Math.sin(X0.t * 5)); }); S.lamp.forEach((q, i) => q && q.light(RED, i ? 0 : 3));
      },
      stop(p) { p.piece('Console').s.draw(hello); },
      read: (v) => ['Learner 1, it is your turn. Look at the screen.', 'p makes pat. <b>Try again.</b>', '<b>Right!</b> b, a, t makes bat.', 't makes tat. <b>Try again.</b>', 's makes sat. <b>Try again.</b>'][v.a],
    },
    quiz: ['How many learners can use one fufu together?', 'Up to 4', 'Only 1', '20'],
  });
})();
