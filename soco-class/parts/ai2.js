/* AI module of Level 2: a small computer on one board. The hardware of this level is a plan */
(function () {
  'use strict';
  const C = window.SoCoClass, P = C.P, PI = Math.PI, NAMES = ['pencil', 'bottle', 'eraser'], POINTS = [[94, 3, 3], [2, 96, 2], [4, 3, 93], [31, 28, 41]], LIDS = ['cap', 'mem cap', 'disk cap', 'lid', 'mic lid'];
  const FONT = (w, s) => `${w} ${s}px Inter, Verdana, sans-serif`;

  /* what the camera sees: four things on a table, drawn in a field of 100 x 100 */
  const grad = (x, a, b, stops) => { const g = x.createLinearGradient(a[0], a[1], b[0], b[1]); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  const shade = (x, X, Y, a, b) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(30,20,10,.45)'); g.addColorStop(1, 'rgba(30,20,10,0)'); x.save(); x.translate(X, Y); x.scale(a, b); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); };
  const PIC = [
    (x) => {
      shade(x, 52, 60, 46, 14); x.save(); x.translate(50, 52); x.rotate(-0.42); [['#f7c52f', -7, 4.6], ['#ffd95e', -2.6, 5], ['#d99a12', 2.2, 4.8]].forEach(([c, y, h]) => { x.fillStyle = c; x.fillRect(-28, y, 50, h); });
      x.fillStyle = grad(x, [0, -7], [0, 7], ['#8f969c', '#f2f4f5', '#a7adb2', '#6d7479']); x.fillRect(-36, -7, 9, 14); x.fillStyle = 'rgba(40,45,50,.45)'; for (const k of [-34, -31.6, -29.2]) x.fillRect(k, -7, 0.8, 14); x.fillStyle = grad(x, [0, -6.5], [0, 6.5], ['#ffb3aa', '#f08a80', '#c96a62']); C.rr(x, -45, -6.4, 9.5, 12.8, 3); x.fill();
      x.fillStyle = grad(x, [0, -7], [0, 7], ['#f3d9ab', '#e8c58b', '#c99f62']); x.beginPath(); x.moveTo(22, -7); x.quadraticCurveTo(25, -4.6, 22, -2.4); x.quadraticCurveTo(26, 0, 22, 2.4); x.quadraticCurveTo(25, 4.8, 22, 7); x.lineTo(41, 0.5); x.lineTo(41, -0.5); x.fill(); x.fillStyle = '#2b2c30'; x.beginPath(); x.moveTo(35.5, -2.1); x.lineTo(42.5, 0); x.lineTo(35.5, 2.1); x.fill(); x.restore();
    },
    (x) => {
      shade(x, 56, 90, 30, 6); x.fillStyle = grad(x, [31, 0], [69, 0], ['#8fc3ea', '#e4f4ff', '#9ccdf0', '#5c9fd4']); x.beginPath(); x.moveTo(43, 17); x.lineTo(57, 17); x.lineTo(57, 24); x.bezierCurveTo(58, 33, 69, 32, 69, 43); x.lineTo(69, 84); x.quadraticCurveTo(69, 90, 63, 90); x.lineTo(37, 90); x.quadraticCurveTo(31, 90, 31, 84); x.lineTo(31, 43); x.bezierCurveTo(31, 32, 42, 33, 43, 24); x.fill();
      x.fillStyle = grad(x, [31, 0], [69, 0], ['#1d5fb8', '#3f8cff', '#1d5fb8']); x.fillRect(31, 50, 38, 20); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(50, 53); x.bezierCurveTo(57, 61, 56, 67, 50, 67); x.bezierCurveTo(44, 67, 43, 61, 50, 53); x.fill(); x.strokeStyle = 'rgba(60,110,160,.4)'; x.lineWidth = 0.8; for (const y of [76, 80, 84]) { x.beginPath(); x.moveTo(32, y); x.quadraticCurveTo(50, y + 2.4, 68, y); x.stroke(); }
      x.fillStyle = grad(x, [41, 0], [59, 0], ['#12408a', '#2f74dc', '#12408a']); C.rr(x, 41, 7, 18, 11, 1.8); x.fill(); x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 0.7; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(43 + i * 2, 9); x.lineTo(43 + i * 2, 16); x.stroke(); } x.fillStyle = 'rgba(255,255,255,.55)'; C.rr(x, 36, 42, 3, 42, 1.5); x.fill();
    },
    (x) => {
      shade(x, 54, 68, 40, 12); x.save(); x.translate(50, 54); x.rotate(0.16); x.fillStyle = '#cfcac0'; C.rr(x, -34, -9, 68, 25, 6); x.fill(); x.fillStyle = grad(x, [0, -18], [0, 10], ['#ffffff', '#f1eee7', '#dcd8cf']); C.rr(x, -34, -17, 68, 26, 6); x.fill(); x.fillStyle = grad(x, [0, -18], [0, 16], ['#e84a4d', '#d3272b', '#a4171b']); C.rr(x, -16, -17.6, 50.5, 34, 3); x.fill(); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(-16, 8.6, 50.5, 7.6);
      x.fillStyle = '#fff'; x.font = FONT(700, 9.5); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SOFT', 9, -4); x.restore();
    },
    (x) => {
      shade(x, 52, 78, 44, 9); x.fillStyle = grad(x, [0, 28], [0, 72], ['#4a86c8', '#2f67a8', '#234f85']); x.beginPath(); x.moveTo(14, 70); x.bezierCurveTo(12, 56, 13, 42, 15, 33); x.quadraticCurveTo(26, 38, 37, 30); x.bezierCurveTo(44, 44, 56, 52, 72, 54); x.bezierCurveTo(84, 56, 89, 62, 88, 71); x.fill(); x.fillStyle = '#f3f1ea'; x.beginPath(); x.moveTo(70, 54); x.bezierCurveTo(84, 56, 89, 62, 88, 71); x.lineTo(72, 71); x.quadraticCurveTo(75, 62, 70, 54); x.fill();
      x.fillStyle = grad(x, [0, 69], [0, 79], ['#ffffff', '#dcd8ce']); C.rr(x, 12, 69, 78, 9, 4.4); x.fill(); x.fillStyle = '#c9584c'; x.fillRect(13, 75, 76, 1.6); x.strokeStyle = '#fff'; x.lineWidth = 2; x.lineCap = 'round'; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(40 + i * 5.6, 42 + i * 2.6); x.lineTo(47 + i * 5.6, 36.4 + i * 3.4); x.stroke(); } x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(17, 64); x.quadraticCurveTo(30, 58, 36, 40); x.stroke();
    },
  ];
  /* the screen: left the picture, right the points of the three answers. k: how far the sums are, 0 to 1 */
  const paint = (x, W, H, o, k) => {
    x.fillStyle = '#0d1b2a'; x.fillRect(0, 0, W, H); const s = H - 56; x.save(); C.rr(x, 28, 28, s, s, 18); x.clip(); x.fillStyle = grad(x, [0, 28], [0, 28 + s], ['#d6e6ee', '#eef3f2', '#d8b88c', '#c49a66']); x.fillRect(28, 28, s, s); x.translate(28, 28); x.scale(s / 100, s / 100); PIC[o](x); x.restore();
    if (k > 0 && k < 1) { x.fillStyle = 'rgba(125,255,168,.75)'; x.fillRect(28, 28 + s * ((k * 1.6) % 1), s, 5); } x.textBaseline = 'middle'; const X = s + 66, w = W - X - 34, best = Math.max(...POINTS[o]);
    NAMES.forEach((n, i) => { const y = 74 + i * 124, q = (POINTS[o][i] / 100) * k, top = k === 1 && POINTS[o][i] === best && best > 80; x.fillStyle = top ? '#8dffb0' : '#eef2fa'; x.font = FONT(700, 40); x.textAlign = 'left'; x.fillText(n, X, y); x.textAlign = 'right'; x.fillText(Math.round(q * 100) + '%', W - 34, y); x.fillStyle = '#26384f'; C.rr(x, X, y + 30, w, 32, 16); x.fill(); x.fillStyle = top ? '#5df08c' : '#ffc531'; C.rr(x, X, y + 30, Math.max(32, w * q), 32, 16); x.fill(); });
    x.textAlign = 'left'; x.fillStyle = k < 1 ? '#9db0c8' : best > 80 ? '#8dffb0' : '#ffc531'; x.font = FONT(700, 42); x.fillText(k < 1 ? 'Thinking ...' : best > 80 ? `It is ${NAMES[POINTS[o].indexOf(best)] === 'eraser' ? 'an' : 'a'} ${NAMES[POINTS[o].indexOf(best)]}.` : 'I do not know.', X, H - 66);
  };
  const EYE = [-50, -66], SHOW = [38, -76], WIDE = [[-56, 14, -58], [70, 58, 4]], NEAR = [[-11, 3, -9], [25, 6, 11]]; // places of the camera and of the screen; what fills the picture

  C.part('ai2', {
    n: 'AI module', tag: 'A brain that learns', model: 'ai2', view: [-0.38, 0.8, 1], focus: [[-31, 0, -19], [32, 8, 19]], size: '7 cm long, 4.5 cm wide',
    what: 'This board has its own small computer, made for AI. It looks at pictures and listens to sounds, and tells the SoCo Controller what it found.',
    pieces: [
      P('Blue board', 'It joins all the chips with copper lines. The finest ones are only about as wide as a hair. The gold rings are for screws, and below there is a slot for a memory card.', 'joins all the chips', { out: [0, 0, 0] }),
      P('Power parts', 'They turn the 5 volts from the USB cable into the right voltage for every chip. The dark blocks marked 2R2 are coils.', 'makes the right voltage for every chip', { out: [-10, 5, 6] }),
      P('Main chip', 'This is the computer. Under the black cover lies a thin piece of silicon. One part of it is the NPU. It does only AI maths: up to 3 million million small sums in one second.', 'is the computer with the NPU inside', { out: [0, 9, 0] }),
      P('Memory', 'It holds the picture and the AI model while the chip is working. It forgets everything when the power goes off.', 'forgets when the power goes off', { out: [5, 9, -6] }),
      P('Storage', 'It keeps the programs and the AI model, also without power. Inside lie thin layers of silicon like stairs, joined by gold wires.', 'remembers without power', { out: [11, 6, 4] }),
      P('Wi-Fi part', 'It sends and receives data through the air. The metal lid keeps radio noise away. The copper zigzag at the edge of the board is its antenna.', 'talks through the air', { out: [-9, 6, -3] }),
      P('Microphone', 'A tiny metal box with a hole. Sound goes in through the hole and moves a skin of silicon that is much thinner than a hair.', 'hears through a tiny hole', { out: [4, 1, 12], zoom: 4 }),
      P('Sockets', 'The camera, the screen, the speaker, the USB-C cable and the LINK cable go in here. LINK is the violet one: it takes messages to the SoCo Controller.', 'has places for the cables', { out: [0, 19, -5] }),
    ],
    demo: {
      t: 'Show the AI a thing. The NPU compares the picture with what it has learned and gives points to every answer. This page acts out the answers of a small AI model.',
      ui: [{ k: 'o', type: 'pick', label: 'Show the AI', list: ['Pencil', 'Bottle', 'Eraser', 'A shoe'], v: 0 }, { k: 'in', type: 'toggle', on: 'Close the chips', off: 'Look inside the chips' }],
      props: ['camera', 'camera-stand', 'screen', 'screen-stand'], box: WIDE, view: [-0.12, 0.5, 1],
      start(p, X) {
        const K = C.bench, T = THREE; X.prop('camera-stand', [EYE[0], 0, EYE[1]]); const c = X.prop('camera', [EYE[0], 52, EYE[1] - 2.8]); c.g.rotation.x = PI / 2; c.h('Flat cable').show(false); X.prop('screen-stand', [SHOW[0], 0, SHOW[1]]); const s = X.prop('screen', [SHOW[0], 38.5, SHOW[1] - 2]); s.g.rotation.x = (73 / 180) * PI; s.h('cable').show(false); const hd = s.h('screen').own(); hd.mats.forEach((m) => { if (!m.map) { m.map = m.emissiveMap = C.canvas(4, 4, () => {}); m.color.set('#050505'); m.emissive.set('#ffffff'); m.emissiveIntensity = 1; } }); X.s = hd.screen(960, 544); // the packer drops a picture of one colour
        const a = [[EYE[0], 40.6, EYE[1] + 0.5], [EYE[0], 33, EYE[1] + 1.2], [EYE[0] + 3, 15, EYE[1] + 8], [EYE[0] + 14, 3.6, EYE[1] + 22], [-10, 3.2, -36], [-5.5, 4.2, -25], [-5.5, 4.2, -19.5]], b = [[15.5, 4.2, -19.5], [15.5, 4.2, -25], [17, 2.6, -36], [28, 1.4, -49], [SHOW[0] - 1, 3.6, SHOW[1] + 16], [SHOW[0], 8.6, SHOW[1] + 8.3]];
        K.ribbon(X.b, a, 10.4, [1, 0, 0]); K.ribbon(X.b, b, 11.4, [1, 0, 0]); const up = (L) => L.map((q) => [q[0], q[1] + 1.1, q[2]]), y = 3.45;
        X.f = [X.flow(up(a), 7, '#ffd21f', 2.2), X.flow([[-4, y, -16], [-3.8, y, -9], [-3.5, y, -4.5]], 4, '#ffd21f', 0.9), X.flow([[-0.6, y, -0.6], [4, y, -0.6], [6.4, y, -2.2], [11, y, -2.2]], 6, '#ffd21f', 0.8), X.flow([[11, y, 0.6], [6.4, y, 0.6], [4, y, 1.8], [-0.6, y, 1.8]], 6, '#ffd21f', 0.8), X.flow([[1.6, y, -4.4], [2.2, y, -12], [4.4, y, -14.2], [13, y, -14.2], [15.5, y, -16.4]], 7, '#ffd21f', 0.9), X.flow(up(b), 7, '#ffd21f', 2.2)];
        X.g = X.glow('#8a6bff', 9, [-2.3, 4.4, 0.2]); X.was = -1; X.k = 0; X.see = 0; X.last = null; p.h('power').light('#4dff7a', 3);
      },
      tick(p, X, v, dt) {
        if (v.o !== X.was || (X.last !== null && X.last !== v.in)) { X.was = v.o; X.k = 0; } const busy = X.k < 1; X.k = Math.min(1, X.k + dt / (v.in ? 6 : 2.6)); const wave = 0.5 + 0.5 * Math.sin(X.t * 9);
        X.f.forEach((f, i) => f.set(!busy ? 0 : i === 0 ? 0.35 : i === 5 ? (X.k > 0.35 ? 0.35 : 0) : 0.6)); p.h('npu').light('#7b5cff', busy ? 0.7 + 1.1 * wave : 0.35); p.h('work').light('#3f8cff', busy ? 0.4 + 3 * wave : 0); X.g.set((busy ? 0.25 + 0.3 * wave : 0.12) * X.see);
        if (X.last !== v.in) { const first = X.last === null; X.last = v.in; if (!first || v.in) X.look(v.in ? NEAR : WIDE, v.in ? [-0.12, 0.95, 1] : [-0.12, 0.5, 1], { mx: 1.3, my: 1.4 }); }
        const see = X.see + ((v.in ? 1 : 0) - X.see) * Math.min(1, dt * 5), k = Math.round(see * 50) / 50; X.see = see; if (k !== X.lid) { X.lid = k; LIDS.forEach((n) => p.h(n).see(1 - 0.96 * k)); }
        const step = Math.round(X.k * 60) + v.o * 100; if (step !== X.shown) { X.shown = step; X.s.draw((c, W, H) => paint(c, W, H, v.o, X.k)); }
      },
      read: (v, X) => (v.in ? 'The violet squares are the <b>NPU</b>. In a real chip the pattern is on the lower side. We drew our own one on top.' : X.k < 1 ? 'The NPU is working ...' : v.o < 3 ? `The AI is sure: <b>${NAMES[v.o]}</b>. A real AI can also be very sure and still be wrong.` : 'No answer gets many points: the AI <b>does not know</b> shoes. It has never seen one.'),
    },
    quiz: ['What is the NPU good at?', 'AI maths, very fast', 'Keeping the board cool', 'Charging the battery'],
    win: 'You built the AI module.',
  });
})();
