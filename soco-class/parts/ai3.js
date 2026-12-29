/* AI computer of Level 3: a computer on one board with heatsink and fan. The hardware of this level is a plan */
(function () {
  'use strict';
  const C = window.SoCoClass, P = C.P, F = (w, s) => `${w} ${s}px Inter, Verdana, sans-serif`, COOLER = ['Soft heat pad', 'Heatsink', 'Fan'];
  const LIMIT = 85, AIR = 26, MORE = [35, 72, 165]; // degrees: where the chip slows down, the room, and how much hotter full work makes the chip (with the fan, without it, without the cooler)
  const JOB = [{ n: 'Wait', load: 0.1, cores: 1, npu: 0 }, { n: 'Show a film', load: 0.35, cores: 3, npu: 0 }, { n: 'Talk', load: 0.7, cores: 5, npu: 0.8 }, { n: 'Drive a robot', load: 1, cores: 8, npu: 1 }];
  const mix = (a, b, k) => a + (b - a) * k, hot = (t) => Math.max(0, Math.min(1, (t - 32) / (LIMIT - 32))), tone = (k) => (k < 0.5 ? `rgb(${Math.round(mix(120, 255, k * 2))},${Math.round(mix(225, 197, k * 2))},${Math.round(mix(150, 49, k * 2))})` : `rgb(255,${Math.round(mix(197, 74, k * 2 - 1))},${Math.round(mix(49, 40, k * 2 - 1))})`);

  /* ---------- the screen of the computer: left its job, right how the chip feels. t: how much of the job is done (it runs slower when the chip slows down) */
  const TALK = [['What is the biggest animal?', 'The blue whale. It is about as long as three buses.'], ['Why is the sky blue?', 'The air spreads blue light more than red light.'], ['How many legs does a spider have?', 'Eight. An insect has only six.']];
  const lines = (x, s, w) => { const L = ['']; s.split(' ').forEach((q) => { const l = L[L.length - 1], n = l ? l + ' ' + q : q; if (x.measureText(n).width > w && l) L.push(q); else L[L.length - 1] = n; }); return L; };
  const bubble = (x, s, X, Y, w, bg, fg) => { x.font = F(600, 30); const L = lines(x, s, w - 44), h = L.length * 40 + 30; x.fillStyle = bg; C.rr(x, X, Y, w, h, 22); x.fill(); x.fillStyle = fg; L.forEach((l, i) => x.fillText(l, X + 22, Y + 36 + i * 40)); return h; };
  const land = (x, W, H, t) => {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5fb4ea'); g.addColorStop(0.7, '#d9f0fb'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = '#ffd95e'; x.beginPath(); x.arc(W * 0.78, H * 0.24, 34, 0, 7); x.fill();
    [['#8fbf8a', 0.62, 40, 0.012, 12], ['#5f9f5f', 0.74, 30, 0.017, 30], ['#3c7d46', 0.86, 18, 0.024, 62]].forEach(([c, y, a, f, v]) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= W; i += 10) x.lineTo(i, H * y + Math.sin((i + t * v) * f) * a); x.lineTo(W, H); x.fill(); });
    const f = Math.sin(t * 9) * 16; x.strokeStyle = '#26323d'; x.lineWidth = 6; x.lineCap = 'round'; for (const [a, b, k] of [[0.34, 0.3, 1], [0.48, 0.22, 0.7]]) { const X = W * a, Y = H * b + Math.sin(t * 2 + k) * 8; x.beginPath(); x.moveTo(X - 34 * k, Y - f * k); x.quadraticCurveTo(X - 14 * k, Y - 12 * k, X, Y); x.quadraticCurveTo(X + 14 * k, Y - 12 * k, X + 34 * k, Y - f * k); x.stroke(); }
  };
  const hall = (x, W, H, t, eye) => {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#dfe6ec'); g.addColorStop(0.46, '#b9c4ce'); g.addColorStop(0.47, '#b98f63'); g.addColorStop(1, '#d9b285'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(90,60,30,.35)'; x.lineWidth = 2; for (let i = -6; i <= 6; i++) { x.beginPath(); x.moveTo(W / 2 + i * 14, H * 0.47); x.lineTo(W / 2 + i * 120, H); x.stroke(); }
    const u = (t * 0.32) % 1, z = 1 / (1.25 - u), s = 26 * z, X = W / 2 + 20 * z - eye * 9 * z, Y = H * 0.47 + 26 * z; x.fillStyle = 'rgba(60,35,10,.3)'; x.beginPath(); x.ellipse(X, Y + s, s * 1.1, s * 0.22, 0, 0, 7); x.fill(); const b = x.createRadialGradient(X - s * 0.35, Y - s * 0.35, s * 0.1, X, Y, s); b.addColorStop(0, '#ff9a86'); b.addColorStop(1, '#c62f22'); x.fillStyle = b; x.beginPath(); x.arc(X, Y, s, 0, 7); x.fill();
    x.strokeStyle = '#7dffa8'; x.lineWidth = 4; C.rr(x, X - s - 8, Y - s - 8, s * 2 + 16, s * 2 + 16, 8); x.stroke(); x.fillStyle = '#7dffa8'; C.rr(x, X - s - 10, Y - s - 40, 62, 32, 7); x.fill(); x.fillStyle = '#0d2a18'; x.font = F(700, 25); x.fillText('ball', X - s - 1, Y - s - 23);
  };
  const WORK = [
    (x, t) => { x.fillStyle = '#101c3a'; x.fillRect(0, 0, 520, 484); x.fillStyle = '#f4e7b0'; x.beginPath(); x.arc(330, 150, 74, 0, 7); x.fill(); x.fillStyle = '#101c3a'; x.beginPath(); x.arc(366, 126, 66, 0, 7); x.fill(); x.fillStyle = '#dfe7ff'; [[70, 80], [150, 150], [96, 236], [440, 260], [230, 60]].forEach(([a, b], i) => { x.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(t * 3 + i)); x.beginPath(); x.arc(a, b, 4, 0, 7); x.fill(); }); x.globalAlpha = 1; x.font = F(700, 42); x.fillText('Waiting for a job', 74, 400); },
    (x, t) => { land(x, 520, 484, t * 1.4); x.fillStyle = 'rgba(10,18,30,.6)'; x.fillRect(0, 430, 520, 54); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(26, 442); x.lineTo(48, 457); x.lineTo(26, 472); x.fill(); C.rr(x, 72, 452, 420, 10, 5); x.fill(); x.fillStyle = '#ffc531'; C.rr(x, 72, 452, 20 + 400 * ((t * 0.05) % 1), 10, 5); x.fill(); },
    (x, t) => { x.fillStyle = '#e9eef6'; x.fillRect(0, 0, 520, 484); const n = Math.floor(t / 7), u = (t % 7) - 1, [q, a] = TALK[n % TALK.length], h = bubble(x, q, 110, 40, 384, '#2f74dc', '#ffffff'), W = a.split(' '), k = Math.min(W.length, Math.floor(Math.max(0, u) * 4)); if (k) bubble(x, W.slice(0, k).join(' '), 26, 70 + h, 400, '#ffffff', '#17263a'); },
    (x, t) => { x.fillStyle = '#17263a'; x.fillRect(0, 0, 520, 484); [-1, 1].forEach((e, i) => { x.save(); x.translate(14 + i * 252, 60); C.rr(x, 0, 0, 240, 250, 12); x.clip(); hall(x, 240, 250, t, e); x.restore(); x.fillStyle = '#9db0c8'; x.font = F(600, 24); x.fillText(i ? 'right camera' : 'left camera', 16 + i * 252, 34); }); x.fillStyle = '#8dffb0'; x.font = F(700, 40); x.fillText('A ball. Go left.', 100, 400); x.strokeStyle = '#8dffb0'; x.lineWidth = 9; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(74, 400); x.lineTo(28, 400); x.moveTo(44, 382); x.lineTo(26, 400); x.lineTo(44, 418); x.stroke(); },
  ];
  const paint = (x, W, H, j, t, T, s) => {
    x.fillStyle = '#0d1b2a'; x.fillRect(0, 0, W, H); x.textBaseline = 'middle'; x.textAlign = 'left'; x.save(); x.translate(28, 28); C.rr(x, 0, 0, 520, 484, 18); x.clip(); WORK[j](x, t); x.restore(); const k = hot(T), c = tone(k), J = JOB[j];
    x.fillStyle = '#9db0c8'; x.font = F(600, 30); x.fillText('Main chip', 584, 50); x.fillStyle = c; x.font = F(700, 96); x.fillText(`${Math.round(T)} °C`, 580, 126); x.fillStyle = '#26384f'; C.rr(x, 584, 192, 344, 30, 15); x.fill(); x.fillStyle = c; C.rr(x, 584, 192, Math.max(30, 344 * Math.min(1, T / 100)), 30, 15); x.fill(); x.fillStyle = '#ff6a4a'; x.fillRect(584 + 344 * (LIMIT / 100), 184, 5, 46);
    x.fillStyle = '#9db0c8'; x.font = F(600, 30); x.fillText('Cores', 584, 282); x.textAlign = 'right'; x.fillText('NPU', 928, 282); x.textAlign = 'left';
    for (let i = 0; i < 9; i++) { const on = i < 8 ? (i < J.cores ? s : 0) : J.npu * s, X = 584 + i * 36 + (i > 7 ? 26 : 0), w = i > 7 ? 30 : 26; x.fillStyle = '#1b2b40'; C.rr(x, X, 310, w, 160, 8); x.fill(); if (on > 0) { const h = Math.max(16, 160 * on); x.fillStyle = i > 7 ? '#a58bff' : c; C.rr(x, X, 470 - h, w, h, 8); x.fill(); } }
  };
  const WIDE = [[[-45, 4, -46], [46, 60, 32]], [-0.3, 0.72, 1]], NEAR = [[[-22, 6, -47], [32, 60, 5]], [-0.2, 1.2, 1]]; // what fills the picture

  C.part('ai3', {
    n: 'AI computer', tag: 'A much stronger brain', model: 'ai3', view: [-0.52, 0.5, 1], focus: [[-46, 1, -30], [44, 28, 33]], size: '9 cm long, 6 cm wide',
    what: 'This computer is strong enough to talk with you, look through two cameras and drive a robot, all at the same time.',
    pieces: [
      P('Black board', 'It joins everything with copper lines. It has more copper layers than the blue board of the AI module, because more data has to travel. The slot for a memory card is below.', 'joins everything with copper lines', { out: [0, 0, 0] }),
      P('Helper parts', 'Three helpers. The power chip with its coils makes the right voltage for every part. The storage keeps the programs and the AI models. The part with the metal lid does Wi-Fi.', 'brings power, storage and Wi-Fi', { out: [0, 5, 0], rest: [-48, -7.6, 160] }),
      P('Main chip', 'It has eight cores: eight small computers that work at the same time. Its NPU does only AI maths, twice as fast as the one in the AI module. When it works hard, it gets hot.', 'has eight cores and gets hot when it works hard', { out: [2, 10, 0], rest: [39, -7.6, 56] }),
      P('Memory', 'It holds the AI model while the chip works. There is room for big models, such as one that writes sentences. It forgets everything when the power goes off.', 'holds the AI model while the chip works', { out: [-5, 10, 0], rest: [90, -7.8, 57] }),
      P('Ports', 'Places for the big cables. From left to right: the network, HDMI for a screen, two for USB, and the small USB-C socket for the power.', 'has places for the big cables', { out: [0, 2, 20], rest: [-46, -3.9, 95] }),
      P('Small sockets', 'Two flat ones for two cameras, a violet one for the LINK cable to the SoCo Controller, two black ones for sensors, and small ones for the speaker and the fan.', 'has places for two cameras and the speaker', { out: [0, 16, 0], rest: [38, -4.6, 140] }),
      P('Soft heat pad', 'It is soft like chewing gum and fills the thin gap between the chip and the metal. Air in this gap would hold the heat back.', 'is soft and lets the heat through', { out: [0, 20, 0], rest: [57, -8.5, 90] }),
      P('Heatsink', 'One block of aluminium with 17 fins. All the fins together touch a lot of air, so the heat can leave quickly. Two white pins with springs press the block onto the chip.', 'gives the heat to the air', { out: [0, 31, 0], rest: [0, -3.3, 72] }),
      P('Fan', 'Seven blades blow fresh air down between the fins and push the warm air out. The red and the black wire bring the power.', 'blows fresh air between the fins', { out: [0, 46, 0], rest: [-64, -14, 68] }),
    ],
    demo: {
      t: 'Give the computer a harder job. Then stop the fan or take the cooler off, and watch the screen. Red means hot. Here everything happens faster than in real life.',
      ui: [{ k: 'j', type: 'pick', label: 'Job', list: JOB.map((q) => q.n), v: 2 }, { k: 'f', type: 'toggle', on: 'Start the fan', off: 'Stop the fan' }, { k: 'c', type: 'toggle', on: 'Put the cooler back', off: 'Take the cooler off' }],
      props: ['usb-cable'], box: WIDE[0], view: WIDE[1],
      start(p, X) {
        const T = THREE, x0 = 4, z0 = -7, mat = (c) => ({ mat: new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }), flat: true });
        X.s = X.screen(76, 42.8, 16, 37, -50, 960, 540, { r: [-0.14, 0, 0] }); X.b.box(34, 1.8, 20, '#1b1e25', 16, 0.9, -56); X.b.box(9, 24, 3, '#1b1e25', 16, 12, -57.5, { r: [-0.14, 0, 0] });
        // the cables: power comes in at the USB-C socket, the picture leaves at HDMI and runs round the board to the screen
        const dark = '#202227'; X.prop('usb-cable', [33.2, 9.2, 32.2], 180); X.wire([[33.2, 9.2, 57], [33.2, 9.2, 63], [35.5, 7, 73], [46, 2.4, 84], [74, 1.7, 90], [130, 1.7, 86], [230, 1.7, 50]], '#eceae4', 3.4);
        X.b.box(18.6, 10.4, 19, dark, -12, 10.9, 43.9, { e: 2.4 }); X.b.box(14.4, 4.8, 3, '#c9ccd0', -12, 10.9, 33.4, { m: 'metal', e: 0.3 }); X.b.cyl(2.3, 3.8, 8, dark, -12, 10.9, 56.5, { r: [Math.PI / 2, 0, 0] });
        X.wire([[-12, 10.9, 57], [-12, 10.7, 62], [-14.5, 8.4, 69], [-25, 3, 75], [-42, 2, 72], [-55, 2, 56], [-60, 2, 20], [-59, 2, -30], [-46, 2.4, -66], [-20, 7, -78], [0, 18, -70], [4, 25, -57]], dark, 4);
        X.cores = Array.from({ length: 8 }, (_, i) => X.b.put(new T.BoxGeometry(1.86, 0.05, 0.76), '#fff', x0 - 2.86 + 2.05 * (i % 2), 8.38, z0 - 0.77 - 0.89 * Math.floor(i / 2), mat('#ffb52e')));
        const o = { round: 0.5 }; X.in = [[-11, -14], [10, -16], [-9, 3], [12, 1]].map(([x, z]) => X.flow([[x * 1.5, 58, z - 4], [x * 1.1, 42, z - 1], [x, 27, z], [x, 18, z]], 5, '#8fd8ff', 1.7, o));
        X.out = [[-12, 1], [14.8, 1], [-8, -1], [8, -1]].map(([x, d]) => X.flow([[x, 14, z0 + d * 12], [x, 14.4, z0 + d * 22], [x * 1.05, 16.5, z0 + d * 32], [x * 1.12, 22, z0 + d * 44]], 5, '#ffa04a', 1.7, o));
        X.up = [[-6, -9], [2, -4], [9, -10]].map(([x, z]) => X.flow([[x, 10, z], [x + 1.5, 24, z], [x - 1, 38, z - 1], [x + 1, 54, z - 2]], 4, '#ff7a3a', 1.7, o)); const halo = C.canvas(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 6, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
        X.g = X.b.put(new T.PlaneGeometry(44, 44), '#fff', x0, 9.8, z0, { r: [-Math.PI / 2, 0, 0], flat: true, mat: new T.MeshBasicMaterial({ map: halo, color: '#ff4a1c', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }) });
        X.T = AIR + MORE[0] * 0.3; X.v = 1; X.full = 50; X.job = 1.6; X.off = 0; X.w = 5; X.a = 0; X.was = null; X.board = p.pcs.filter((q) => !COOLER.includes(q.n)); X.top = p.pcs.filter((q) => COOLER.includes(q.n)); p.h('power').light('#4dff7a', 3);
      },
      tick(p, X, v, dt) {
        const J = JOB[v.j], R = MORE[v.c ? 2 : v.f ? 1 : 0] * J.load, full = (X.full = AIR + R); X.T += (Math.min(full, LIMIT) - X.T) * (1 - Math.exp(-dt / (v.c ? 1.2 : 2)));
        X.v += ((full > LIMIT + 1 && X.T > LIMIT - 1.5 ? (LIMIT - AIR) / R : 1) - X.v) * Math.min(1, dt * 2.5); X.job += dt * X.v; const h = hot(X.T), c = tone(h);
        if (X.was !== v.c) { if (X.was !== null) X.look(...(v.c ? NEAR : WIDE), { mx: 1.55, my: 1.6 }); X.was = v.c; }
        const to = v.c ? 1 : 0; X.off += (to - X.off) * Math.min(1, dt * 4); if (Math.abs(to - X.off) < 0.01) X.off = to; const k = X.off, gone = Math.max(0, Math.min(1, k * 1.6 - 0.5));
        X.top.forEach((q, i) => { q.g.visible = gone < 1; const w = p.h(q.n).move(0, k * (24 + 7 * i), 0); if (gone !== X.gone) w.see(1 - gone); }); X.gone = gone; X.board.forEach((q) => q.mats.forEach((m) => { const u = m.userData.u; if (u) u.uApart.value = Math.max(q.ap, k * 0.85); }));
        X.w += ((v.f || v.c ? 0 : 4 + 7 * h) - X.w) * Math.min(1, dt * 1.6); X.a += X.w * dt; p.h('fan').turn('y', X.a); const blow = X.w < 0.6 || k > 0.05 ? 0 : X.w / 14;
        X.in.forEach((f) => f.set(blow)); X.out.forEach((f) => f.set(blow).colour(tone(0.25 + 0.75 * h))); X.up.forEach((f) => f.set(blow || h < 0.12 || (k > 0.02 && k < 0.98) ? 0 : 0.1 + 0.16 * h).colour(c));
        p.h('Heatsink').light('#ff2606', v.c ? 0 : 0.3 * h * h); p.h('cap').see(1 - 0.94 * k); X.cores.forEach((m, i) => { m.material.color.set(c); m.material.opacity = k * (i < J.cores ? (0.7 + 0.28 * Math.sin(X.t * 7 + i * 2)) * (0.5 + 0.5 * X.v) : 0); m.visible = m.material.opacity > 0.01; });
        p.h('npu').light('#7b5cff', J.npu * X.v * (0.8 + 0.4 * Math.sin(X.t * 9))); X.g.material.opacity = 0.7 * k * h * h; X.g.visible = X.g.material.opacity > 0.01; p.h('work').light('#3f8cff', 0.3 + 3 * J.load * (0.5 + 0.5 * Math.sin(X.t * 11)));
        const n = Math.floor(X.t * 15); if (n !== X.n) { X.n = n; X.s.draw((x, W, H) => paint(x, W, H, v.j, X.job, X.T, X.v)); }
      },
      read: (v, X) => (X.v < 0.96 ? `Too hot! The chip <b>slows itself down</b> to about ${Math.round(X.v * 20) * 5} % of its speed. Now the job takes longer.` : v.c ? (v.j ? 'Without the cooler, the heat leaves too slowly. The chip gets hot very quickly.' : 'The chip is only waiting. That makes little heat.') : v.f ? (v.j ? 'Without the fan, the warm air stays between the fins. The chip gets hotter.' : 'The chip is only waiting. For so little heat the fins alone are enough.') : X.full > 44 ? 'The heat goes from the chip into the fins, and the fan <b>blows it away</b>.' : 'The chip stays cool, and the fan turns slowly.'),
    },
    quiz: ['What is the heatsink for?', 'It carries heat away from the chip', 'It makes the chip heavier', 'It catches the Wi-Fi'],
    win: 'You built the AI computer.',
  });
})();
