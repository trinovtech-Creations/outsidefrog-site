/* The console of fufu: screen and brain */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, PI = Math.PI, INK = ['#ff6f59', '#3f8cff', '#ffc531', '#21c79a'], DARK = '#22252b', LAMP = [-24.6, -9.5, 5.6, 20.8];
  // the four questions on the screen: word, letter that is there already, a small drawing
  const star = (c, x, y, r, n, k) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / n) * PI - PI / 2, q = i % 2 ? r * k : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }, disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const ASK = [
    ['SUN', (c, x, y) => { c.fillStyle = '#f7b500'; star(c, x, y, 104, 12, 0.72); c.fillStyle = '#ffd23f'; disc(c, x, y, 64); }],
    ['TREE', (c, x, y) => { c.fillStyle = '#8a5a34'; c.fillRect(x - 15, y + 6, 30, 98); c.fillStyle = '#2f9a56'; [[-46, 4, 50], [46, 4, 50], [0, -44, 58], [0, 10, 48]].forEach(([a, b, r]) => disc(c, x + a, y + b, r)); }],
    ['FISH', (c, x, y) => { c.fillStyle = '#ff8a3c'; c.beginPath(); c.ellipse(x - 16, y, 88, 54, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(x + 56, y); c.lineTo(x + 118, y - 52); c.lineTo(x + 118, y + 52); c.closePath(); c.fill(); c.fillStyle = '#fff'; disc(c, x - 58, y - 14, 14); c.fillStyle = DARK; disc(c, x - 60, y - 14, 7); }],
    ['STAR', (c, x, y) => { c.fillStyle = '#ffc531'; star(c, x, y + 6, 108, 5, 0.42); }],
  ];
  const type = (c, s, x, y, size, col, w) => { c.font = `${w || 600} ${size}px Inter, Verdana, sans-serif`; c.fillStyle = col || DARK; c.fillText(s, x, y); };
  // the strip on the left is as on the real fufu: battery, Wi-Fi, whose turn it is
  const strip = (c, n) => { c.fillStyle = '#dcdfe4'; c.fillRect(0, 0, 48, 600); c.strokeStyle = '#9aa1ac'; c.lineWidth = 2; [100, 200, 300, 500].forEach((y) => { c.beginPath(); c.moveTo(0, y); c.lineTo(48, y); c.stroke(); }); c.beginPath(); c.moveTo(48, 0); c.lineTo(48, 600); c.stroke(); c.strokeStyle = DARK; c.lineWidth = 3; c.strokeRect(16, 34, 16, 34); c.fillStyle = DARK; c.fillRect(20, 29, 8, 5); c.fillRect(19, 44, 10, 21); [9, 17].forEach((r) => { c.beginPath(); c.arc(24, 160, r, -2.4, -0.74); c.stroke(); }); disc(c, 24, 160, 3); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(24, 330 + i * 26, 8, 0, 7); c.fillStyle = INK[i]; if (i === n) c.fill(); c.strokeStyle = i === n ? INK[i] : '#8b929d'; c.stroke(); } type(c, n + 1 + '', 24, 456, 34); };
  const ask = (n) => (c, W, H) => {
    c.fillStyle = '#f4f6f8'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle'; strip(c, n); c.fillStyle = INK[n]; c.beginPath(); c.roundRect(236, 34, 600, 78, 39); c.fill(); type(c, `Learner ${n + 1}, it is your turn`, 536, 75, 40, n === 2 ? DARK : n === 3 ? '#07281d' : '#fff', 700); const [w, draw] = ASK[n]; draw(c, 536, 246);
    const s = 104, g = 18, x0 = 536 - (w.length * s + (w.length - 1) * g) / 2; [...w].forEach((l, i) => { const x = x0 + i * (s + g); c.fillStyle = i ? '#fff' : '#e8edf5'; c.strokeStyle = DARK; c.lineWidth = 4; c.beginPath(); c.roundRect(x, 388, s, s, 14); c.fill(); c.stroke(); if (!i) type(c, l, x + s / 2, 444, 68, DARK, 700); }); type(c, 'Put the cubes into the empty slots.', 536, 544, 30, '#59616e', 500);
  };
  const BOX = [[-88, 0, -60], [88, 18, 64]];
  C.part('console', {
    n: 'The console', tag: 'Screen and brain', model: 'fufu-console', view: [0.34, 0.74, 1], size: '198 mm wide, 138 mm deep and 18 mm thick',
    what: 'This is the big part of fufu. It shows the lesson, asks the questions and checks the answers.',
    pieces: [
      P('Back case', 'A strong case that holds everything from below. The thin ribs make it stiff. Push a pencil into the hole at the back, and fufu stands up.', 'holds everything from below', { out: [0, 0, 0] }),
      P('Battery', 'Two flat packs give power for more than 12 hours. So fufu also works where there is no socket.', 'gives power for many hours', { out: [0, 36, -46] }),
      P('Main board', 'The brain is the big black chip in the middle. It runs the lesson and checks if an answer is right.', 'runs the lesson and checks answers', { out: [0, 30, 26] }),
      P('Lesson memory', 'A small memory card. All lessons, voices and pictures are stored on it. That is why fufu works without internet.', 'keeps the lessons, voices and pictures', { out: [44, 24, 60], zoom: 2.5 }),
      P('Screen', 'It shows the pictures, the question and the empty slots. The picture comes through the white ribbon. The screen has no touch: you choose with the keypad.', 'shows pictures and questions', { out: [0, 104, -20] }),
      P('Four learner lights', 'One light for each learner. The light that is on shows whose turn it is.', 'shows whose turn it is', { out: [0, 100, 12] }),
      P('Front frame', 'It closes the case. It has a window for the screen and four small holes for the lights.', 'closes the case and has a window', { out: [0, 142, -32] }),
    ],
    demo: {
      t: 'Up to four learners sit around fufu. Give the turn to the next learner: the small light and the screen change. Then look inside and follow the dots.',
      ui: [{ k: 'n', type: 'pick', label: 'Whose turn', list: ['Learner 1', 'Learner 2', 'Learner 3', 'Learner 4'], v: 0 }, { k: 'i', type: 'toggle', on: 'Close it again', off: 'Look inside', v: false }],
      box: BOX, view: [0.1, 1, 1],
      start(p, X) {
        const h = p.h('screen'); h.own(); X.keep = h.mats.map((m) => [m, m.map, m.emissiveMap]); X.s = h.screen(1024, 600); X.k = 0; X.lit = [0, 0, 0, 0];
        // the light also shines through the thin white plastic round the hole: a soft patch of colour
        const cv = document.createElement('canvas'), g = (cv.width = cv.height = 128) && cv.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.62)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const soft = new T.CanvasTexture(cv);
        X.patch = LAMP.map((x, i) => { const mat = new T.MeshBasicMaterial({ color: INK[i], map: soft, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); X.shape(new T.CircleGeometry(8.5, 48).rotateX(-PI / 2), '', [x, 18.08, 60], { mat, flat: true }); return mat; });
        X.read = X.flow([[16, 9.6, 37], [16, 9.6, 29], [10, 9.6, 24], [2, 9.6, 20], [-6, 10, 20]], 7, '#58dcff', 2.8); // memory card to brain
        X.pic = X.flow([[-9, 10, 22], [-11, 9.4, 32], [-12, 9.6, 41], [-12, 9, 50], [-12, 9.2, 55], [-12, 10.6, 57], [-12, 12.4, 55], [-12, 13, 47], [-12, 15, 41], [-12, 17.6, 36]], 11, '#ffd21f', 2.8); // brain to screen
        X.sig = LAMP.map((x, i) => X.flow([[-11, 10, 24], [-24, 9.4, 33], [-52, 9.4, 36], [-68, 9.6, 41], [-69, 9.8, 48], [-66, 9.4, 53.6], [-45, 9.4, 58.6], [-34, 10.4, 61.2], [-26, 12.6, 61.4], [x - 3, 14.4, 60], [x, 14.8, 60], [x, 18.4, 60]], 15, INK[i], 2.6)); // brain to the light
      },
      tick(p, X, v, dt) {
        const f = Math.min(1, dt * 4); X.k += ((v.i ? 1 : 0) - X.k) * f; if (X.was !== v.n) { X.was = v.n; X.s.draw(ask(v.n)); }
        if (X.in !== v.i) { X.in = v.i; X.look(BOX, v.i ? [0.1, 1.5, 1] : [0.1, 1, 1]); }
        p.h('Front frame').see(1 - 0.9 * X.k); p.h('Screen').see(1 - 0.97 * X.k); p.h('screen').see(1 - 0.8 * X.k); const on = v.i ? 1 : 0; X.read.set(0.16 * on); X.pic.set(0.16 * on); p.h('chip').light('#58dcff', X.k * (0.22 + 0.16 * Math.sin(X.t * 4)));
        X.lit.forEach((q, i) => { X.lit[i] += ((i === v.n ? 1 : 0) - q) * Math.min(1, dt * 7); const k = X.lit[i]; p.h('lamp' + (i + 1)).light(INK[i], k * 1.7); X.patch[i].opacity = k * 0.85 * (1 - 0.75 * X.k); X.sig[i].set(on && i === v.n ? 0.14 : 0); });
      },
      stop(p, X) { X.keep.forEach(([m, a, b]) => { m.map = a; m.emissiveMap = b; m.needsUpdate = true; }); },
      read: (v) => v.i ? `<b>Blue dots:</b> the brain reads the lesson from the memory card. <b>Yellow dots:</b> the picture runs through the ribbon to the screen. The last ones switch on the light of learner ${v.n + 1}.` : `The light of <b>learner ${v.n + 1}</b> is on. Everyone gets a turn.`,
    },
    quiz: ['Why does fufu work without internet?', 'The lessons are stored inside', 'It has four lights', 'It has a big screen'],
    win: 'You built the console of fufu.',
  });
})();
