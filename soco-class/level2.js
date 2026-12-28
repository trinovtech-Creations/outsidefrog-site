/* SoCo classroom, Level 2: the kit learns to see and hear. The hardware of this level is a plan. */
(function () {
  'use strict';
  const C = window.SoCoClass, P = C.P, PI = Math.PI, V = C.V, STEEL = '#cfd4dc';
  const FONT = (w, s) => `${w} ${s}px Inter, Verdana, sans-serif`;

  // small pictures, drawn by hand: x = canvas, everything inside a 100 x 100 field
  const PIC = (C.PIC = {
    pencil(x) { x.save(); x.translate(50, 50); x.rotate(-0.7); x.fillStyle = '#ffc531'; x.fillRect(-32, -8, 52, 16); x.fillStyle = '#ff8f7d'; x.fillRect(-42, -8, 10, 16); x.fillStyle = '#f0d9b0'; x.beginPath(); x.moveTo(20, -8); x.lineTo(40, 0); x.lineTo(20, 8); x.fill(); x.fillStyle = '#222'; x.beginPath(); x.moveTo(33, -3); x.lineTo(40, 0); x.lineTo(33, 3); x.fill(); x.restore(); },
    bottle(x) { x.fillStyle = '#3f8cff'; C.rr(x, 33, 34, 34, 56, 8); x.fill(); x.fillRect(42, 20, 16, 16); x.fillStyle = '#1d4da8'; x.fillRect(40, 10, 20, 12); x.fillStyle = '#ffffff'; x.fillRect(33, 52, 34, 16); },
    eraser(x) { x.save(); x.translate(50, 54); x.rotate(0.25); x.fillStyle = '#ffffff'; C.rr(x, -32, -17, 64, 34, 6); x.fill(); x.fillStyle = '#e5383b'; x.fillRect(-32, -17, 36, 34); x.restore(); },
    face(x) { x.fillStyle = '#9ad4ff'; x.fillRect(0, 0, 100, 100); x.fillStyle = '#241c18'; x.beginPath(); x.arc(50, 44, 33, 0, 7); x.fill(); x.fillStyle = '#c98d5f'; x.beginPath(); x.arc(50, 51, 28, 0, 7); x.fill(); x.fillStyle = '#ff6f59'; x.beginPath(); x.ellipse(50, 104, 40, 24, 0, 0, 7); x.fill(); x.fillStyle = '#ffffff'; for (const e of [-11, 11]) { x.beginPath(); x.arc(50 + e, 47, 6, 0, 7); x.fill(); } x.fillStyle = '#16181d'; for (const e of [-11, 11]) { x.beginPath(); x.arc(50 + e, 47, 3.4, 0, 7); x.fill(); } x.strokeStyle = '#7a1f26'; x.lineWidth = 3; x.beginPath(); x.arc(50, 57, 11, 0.3, PI - 0.3); x.stroke(); },
  });

  C.part('ai2', {
    n: 'AI module', tag: 'A brain that learns', gap: 0.5,
    what: 'This board has its own small computer, made for AI. It looks at pictures and listens to sounds, and tells the SoCo Controller what it found.',
    pieces: [
      P('Blue board', 'It joins all the chips with copper lines, much thinner than a hair.', 'joins all the chips', (h) => { h.pcb(3.3, 2.1, '#2456c9', 0, 0.12, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) h.cyl(0.07, 0.07, 0.1, '#f0c040', x * 1.52, 0.12, z * 0.92, { m: 'metal' }); }, { out: [0, 0, 0] }),
      P('Main chip', 'The computer. One corner of it is the NPU, a part that does only AI maths and does it very fast.', 'is the computer with the NPU inside', (h) => { h.chip(0.95, 0.95, '#1d1f24', -0.45, 0.24, 0.05, 'AI CHIP'); h.box(0.34, 0.03, 0.34, '#7c5cff', -0.2, 0.312, 0.3, { em: '#7c5cff', ei: 0.3, k: 'npu' }); }, { out: [0, 1.5, 0] }),
      P('Memory', 'It holds the picture and the AI model while the chip is working. It forgets everything when the power goes off.', 'forgets when the power goes off', (h) => { h.chip(0.42, 0.62, '#2a2d35', 0.58, 0.24, -0.35, 'RAM'); h.chip(0.42, 0.62, '#2a2d35', 1.16, 0.24, -0.35, 'RAM'); }, { out: [0.5, 1.0, 0] }),
      P('Storage', 'It keeps the programs and the AI model, also without power.', 'remembers without power', (h) => { h.chip(0.5, 0.5, '#3b3f4a', 0.86, 0.24, 0.48, 'DISK'); }, { out: [0.9, 0.6, 0.5] }),
      P('Wi-Fi part', 'It sends and receives data through the air, with a small antenna.', 'talks through the air', (h) => { h.box(0.5, 0.14, 0.62, STEEL, -1.32, 0.23, -0.45, { m: 'metal' }); h.text('Wi-Fi', 0.42, 0.24, -1.32, 0.302, -0.4, { fg: '#3a4050' }); h.wire([[-1.5, 0.21, 0.02], [-1.5, 0.21, 0.24], [-1.15, 0.21, 0.24], [-1.15, 0.21, 0.36], [-1.5, 0.21, 0.36]], 0.02, '#f0c040', { m: 'metal', tension: 0.05 }); }, { out: [-0.8, 0.8, 0] }),
      P('Sockets', 'The camera, the screen, the USB-C cable and the LINK cable go in here.', 'has places for the cables', (h) => { h.box(0.62, 0.15, 0.22, '#f3f1ea', -0.5, 0.235, -0.9); h.box(0.62, 0.15, 0.22, '#f3f1ea', 0.4, 0.235, -0.9); h.box(0.42, 0.18, 0.3, STEEL, -0.5, 0.25, 0.92, { m: 'metal' }); h.box(0.34, 0.2, 0.22, '#7c5cff', 1.42, 0.26, 0.86); }, { out: [0, 0.7, 0.9] }),
    ],
    demo: {
      t: 'Show the AI a thing. The NPU compares it with what it has learned and gives points to every answer. This page acts out the answers of a small AI model.', view: [0.2, 0.75, 1],
      ui: [{ k: 'o', type: 'pick', label: 'Show the AI', list: ['Pencil', 'Bottle', 'Eraser', 'A shoe'], v: 0 }],
      start(p, X) { X.s = X.screen(3.1, 1.7, 0, 1.75, -1.0, 620, 340); X.was = -1; X.k = 0; X.f = X.flow([[-0.5, 0.35, -0.9], [-0.35, 0.36, -0.3], [-0.2, 0.36, 0.3], [0.1, 0.36, -0.3], [0.4, 0.35, -0.9]], 10, '#c9b8ff'); },
      tick(p, X, v, dt) {
        if (v.o !== X.was) { X.was = v.o; X.k = 0; X.end = 0; } if (X.end) { X.f.set(0); p.piece('Main chip').npu.material.emissiveIntensity = 0.3; return; } X.k = Math.min(1, X.k + dt / 1.1); if (X.k === 1) X.end = 1; X.f.set(0.6); p.piece('Main chip').npu.material.emissiveIntensity = 0.8 + 0.6 * Math.sin(X.t * 16);
        const A = [[94, 3, 3], [2, 96, 2], [4, 3, 93], [31, 28, 41]][v.o], N = ['pencil', 'bottle', 'eraser'];
        X.s.draw((c, W, H) => { c.fillStyle = '#0d1b2a'; c.fillRect(0, 0, W, H); c.save(); c.translate(24, 50); c.scale(2.4, 2.4); c.fillStyle = '#dfeaf7'; c.fillRect(0, 0, 100, 100); if (v.o < 3) PIC[N[v.o]](c); else { c.fillStyle = '#6b4a2f'; c.beginPath(); c.moveTo(16, 70); c.lineTo(16, 36); c.lineTo(38, 34); c.quadraticCurveTo(48, 52, 80, 56); c.quadraticCurveTo(90, 60, 88, 72); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.fillRect(14, 70, 76, 7); } c.restore(); c.textBaseline = 'middle'; N.forEach((n, i) => { const y = 74 + i * 92, k = (A[i] / 100) * X.k; c.fillStyle = '#eef2fa'; c.font = FONT(700, 30); c.textAlign = 'left'; c.fillText(n, 292, y); c.textAlign = 'right'; c.fillText(Math.round(k * 100) + '%', W - 20, y); c.fillStyle = '#26384f'; C.rr(c, 292, y + 20, W - 312, 24, 12); c.fill(); c.fillStyle = A[i] > 80 ? '#5df08c' : '#ffc531'; C.rr(c, 292, y + 20, Math.max(24, (W - 312) * k), 24, 12); c.fill(); }); });
      },
      read: (v) => (v.o < 3 ? `The AI is sure: <b>${['pencil', 'bottle', 'eraser'][v.o]}</b>.` : 'No answer has many points: the AI <b>does not know</b> a shoe. It has never seen one.'),
    },
    quiz: ['What is the NPU good at?', 'AI maths, very fast', 'Keeping the board cool', 'Charging the battery'],
  });

  C.part('camera', {
    n: 'Camera', tag: 'The eye', gap: 0.62,
    what: 'A camera catches light and turns it into numbers. A picture is a big table of numbers, one for every tiny square.',
    pieces: [
      P('Camera board', 'It holds the camera and sends the picture through a flat cable.', 'sends the picture through a flat cable', (h) => { h.pcb(2.2, 2.2, '#1c8a4e', 0, 0.12, 0); h.box(1.2, 0.03, 1.0, '#e9dfc8', 0, 0.12, 1.5); for (let i = 0; i < 9; i++) h.box(0.04, 0.035, 0.98, '#b9a677', -0.48 + i * 0.12, 0.122, 1.5); }, { out: [0, 0, 0] }),
      P('Image sensor', 'Millions of tiny light sensors in rows. Each one measures the light for one small square, a pixel.', 'has millions of tiny light sensors', (h) => { h.box(1.15, 0.1, 1.15, '#23262d', 0, 0.21, 0); h.put(new THREE.PlaneGeometry(0.9, 0.9), '#fff', 0, 0.265, 0, { r: [-PI / 2, 0, 0], flat: true, mat: new THREE.MeshStandardMaterial({ roughness: 0.25, map: C.canvas(256, 256, (x) => { const c = ['#d14b42', '#3fae62', '#3fae62', '#3f6fd8']; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = c[(i % 2) + (j % 2) * 2]; x.fillRect(i * 16, j * 16, 15, 15); } }) }) }); }),
      P('Lens holder', 'A black box that keeps out all light, except the light that comes through the lens.', 'keeps other light out', (h) => { h.plate(1.55, 1.55, 0.42, '#23262d', 0, 0.38, 0, [{ x: 0, z: 0, w: 1.2, d: 1.2 }], { cr: 0.08 }); h.tube(0.72, 0.6, 0.3, '#23262d', 0, 0.72, 0); }),
      P('Colour filter glass', 'It stops heat light (infrared) that we cannot see. Without it the colours would look wrong.', 'stops light that we cannot see', (h) => { h.cyl(0.56, 0.56, 0.05, '#7fe0d0', 0, 0.8, 0, { m: 'gloss', op: 0.6 }); }),
      P('Glass lenses', 'They bend the light, so that it meets in one sharp picture on the sensor.', 'bends the light', (h) => { h.put(new THREE.SphereGeometry(0.54, 32, 16), '#bfe3ff', 0, 1.0, 0, { m: 'gloss', op: 0.55 }).scale.y = 0.26; h.put(new THREE.SphereGeometry(0.44, 32, 16), '#bfe3ff', 0, 1.28, 0, { m: 'gloss', op: 0.55 }).scale.y = 0.3; }),
      P('Lens tube', 'It holds the lenses. Turn it a little and the picture gets sharp.', 'you turn to make the picture sharp', (h) => { h.tube(0.6, 0.56, 0.72, '#30343d', 0, 1.12, 0); h.tube(0.66, 0.4, 0.16, '#16181d', 0, 1.53, 0); for (let i = 0; i < 18; i++) h.box(0.05, 0.3, 0.05, '#454b57', Math.cos((i / 18) * PI * 2) * 0.61, 1.2, Math.sin((i / 18) * PI * 2) * 0.61); }),
    ],
    demo: {
      t: 'Choose how many small squares the picture has. When can you see who it is?', view: [0.35, 0.7, 1], xray: { 'Lens tube': 0.3, 'Lens holder': 0.35 },
      ui: [{ k: 'n', type: 'pick', label: 'Squares', list: ['4 × 4', '8 × 8', '16 × 16', '64 × 64'], v: 1 }],
      start(p, X) { X.s = X.screen(1.9, 1.9, 2.5, 1.15, -0.4, 384, 384); X.was = -1; X.f = X.flow([[-0.6, 3, 0.4], [-0.1, 1.5, 0], [0, 0.95, 0], [0, 0.3, 0]], 9, '#ffe28a'); X.f.set(0.5); X.g2 = X.flow([[0.6, 0.25, 0], [1.3, 0.3, -0.2], [1.6, 0.8, -0.35]], 6, '#5df08c'); X.g2.set(0.7); const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d'); x.scale(2, 2); PIC.face(x); X.pic = c; },
      tick(p, X, v) { if (v.n === X.was) return; X.was = v.n; const n = [4, 8, 16, 64][v.n]; let c = X.pic; for (let w = 100; w > n; w /= 2) { const q = document.createElement('canvas'); q.width = q.height = Math.max(n, Math.round(w)); q.getContext('2d').drawImage(c, 0, 0, q.width, q.width); c = q; } const f = document.createElement('canvas'); f.width = f.height = n; f.getContext('2d').drawImage(c, 0, 0, n, n); X.s.draw((x, W, H) => { x.imageSmoothingEnabled = false; x.drawImage(f, 0, 0, W, H); if (n < 20) { x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1; for (let i = 1; i < n; i++) { x.beginPath(); x.moveTo((i * W) / n, 0); x.lineTo((i * W) / n, H); x.moveTo(0, (i * H) / n); x.lineTo(W, (i * H) / n); x.stroke(); } } }); },
      read: (v) => { const n = [4, 8, 16, 64][v.n]; return `<b>${n * n}</b> squares (pixels). A phone camera has millions.`; },
    },
    quiz: ['What is a pixel?', 'One tiny square of a picture', 'A kind of lens', 'The cable of the camera'],
  });

  C.part('mic', {
    n: 'Microphone', tag: 'The ear', gap: 0.62,
    what: 'This microphone is smaller than a grain of rice. It measures the sound thousands of times a second and sends numbers to the AI.',
    pieces: [
      P('Small board', 'The bottom of the microphone. The signals leave through gold pads.', 'is the bottom with gold pads', (h) => { h.box(2.8, 0.14, 1.9, '#1c8a4e', 0, 0.09, 0); for (let i = 0; i < 4; i++) h.box(0.3, 0.05, 0.3, '#f0c040', -1.05 + i * 0.7, 0.03, 0.72, { m: 'metal' }); }, { out: [0, 0, 0] }),
      P('Number chip', 'It turns the shaking into numbers: 0s and 1s.', 'turns sound into numbers', (h) => { h.box(0.85, 0.16, 0.85, '#2a2d35', 0.72, 0.24, 0); h.text('0101', 0.7, 0.3, 0.72, 0.325, 0, { fg: '#5df08c' }); for (let i = 0; i < 3; i++) h.wire([[0.3, 0.3, -0.25 + i * 0.25], [0.12, 0.42, -0.25 + i * 0.25], [-0.05, 0.3, -0.25 + i * 0.25]], 0.014, '#f0c040', { m: 'metal' }); }, { out: [0.5, 0.75, 0] }),
      P('Plate with holes', 'It stays still. Air can go through its holes.', 'stays still and lets air through', (h) => { h.plate(0, 0, 0.08, '#d9a441', -0.68, 0.24, 0, [[0, 0], [0.26, 0], [-0.26, 0], [0, 0.26], [0, -0.26], [0.2, 0.2], [-0.2, 0.2], [0.2, -0.2], [-0.2, -0.2]].map((a) => ({ x: a[0], z: a[1], R: 0.06 })), { R: 0.52, m: 'metal' }); }, { out: [0, 0.75, 0] }),
      P('Thin skin', 'Sound pushes it up and down. It is much thinner than a hair.', 'is pushed up and down by sound', (h) => { h.cyl(0.5, 0.5, 0.025, '#bfe3ff', -0.68, 0.42, 0, { op: 0.85, k: 'skin' }); h.ring(0.51, 0.035, '#8f96a3', -0.68, 0.42, 0, { r: [PI / 2, 0, 0], m: 'metal' }); }, { out: [0, 1.4, 0] }),
      P('Metal lid', 'It protects the inside. Sound comes in through one small hole.', 'has one small hole for the sound', (h) => { h.plate(2.8, 1.9, 0.62, STEEL, 0, 0.48, 0, [{ x: 0, z: 0, w: 2.64, d: 1.74 }], { m: 'metal', cr: 0.1 }); h.plate(2.8, 1.9, 0.07, STEEL, 0, 0.825, 0, [{ x: -0.68, z: 0, R: 0.12 }], { m: 'metal', cr: 0.1 }); }, { out: [0, 2.1, 0] }),
    ],
    demo: {
      t: 'The sound is the blue line. The chip measures it again and again. More measurements copy the sound better.', xray: { 'Metal lid': 0.2 }, view: [0.2, 0.75, 1],
      ui: [{ k: 'n', type: 'range', label: 'Measurements', min: 4, max: 48, step: 2, v: 10 }],
      start(p, X) { X.s = X.screen(3.3, 1.6, 0, 1.95, -0.9, 660, 320); X.w2 = 0; },
      tick(p, X, v, dt) { p.piece('Thin skin').skin.position.y = 0.42 + Math.sin(X.t * 14) * 0.035; X.w2 -= dt; if (X.w2 > 0) return; X.w2 = 0.05; X.s.draw((c, W, H) => { const f = (u) => H / 2 - (Math.sin(u * 13 - X.t * 1.4) * 0.6 + Math.sin(u * 29 - X.t * 2.1) * 0.28) * H * 0.4; c.fillStyle = '#0d1b2a'; c.fillRect(0, 0, W, H); const w = W / v.n; c.fillStyle = '#ffc531'; for (let i = 0; i < v.n; i++) { const y = f((i + 0.5) / v.n); c.fillRect(i * w + 1, Math.min(y, H / 2), Math.max(2, w - 2), Math.abs(y - H / 2) + 1); } c.strokeStyle = '#5aa9ff'; c.lineWidth = 5; c.beginPath(); for (let i = 0; i <= 160; i++) c.lineTo((i / 160) * W, f(i / 160)); c.stroke(); }); },
      read: (v) => (v.n < 14 ? 'The yellow bars <b>miss</b> parts of the sound.' : v.n < 30 ? 'Better: the bars follow the line.' : 'The bars follow the sound <b>very well</b>. Real ones measure 16 000 times a second.'),
    },
    quiz: ['What does the number chip do?', 'It turns the shaking into numbers', 'It makes the sound louder in the room', 'It closes the lid'],
  });

  C.part('speaker', {
    n: 'Speaker', tag: 'The voice', gap: 0.7,
    what: 'A speaker is a microphone the other way round. Electricity moves a paper cone, and the cone pushes the air. That is sound.',
    pieces: [
      P('Magnet', 'A strong round magnet at the back. It never moves.', 'is strong and round and never moves', (h) => { h.cyl(0.8, 0.8, 0.36, '#4a4f5c', 0, 0.2, 0, { m: 'metal' }); h.tube(0.8, 0.4, 0.08, STEEL, 0, 0.42, 0, { m: 'metal' }); h.cyl(0.27, 0.27, 0.32, STEEL, 0, 0.52, 0, { m: 'metal' }); }, { out: [0, 0, 0] }),
      P('Metal frame', 'It holds the magnet and the cone in the right place.', 'holds the magnet and the cone', (h) => { h.tube(0.62, 0.42, 0.05, '#23262d', 0, 0.49, 0); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; h.wire([[Math.cos(a) * 0.56, 0.5, Math.sin(a) * 0.56], [Math.cos(a) * 0.95, 0.8, Math.sin(a) * 0.95], [Math.cos(a) * 1.4, 1.3, Math.sin(a) * 1.4]], 0.07, '#23262d'); } h.tube(1.55, 1.34, 0.1, '#23262d', 0, 1.35, 0); }),
      P('Voice coil', 'A light coil of copper wire. Electricity makes it a magnet, and it jumps up and down.', 'jumps up and down with electricity', (h) => { h.tube(0.36, 0.32, 0.42, '#e8dcb8', 0, 0.72, 0, { k: 'tube' }); h.coil(0.38, 0.24, 6, 0.03, '#d07a3c', 0, 0.64, 0, { k: 'coil' }); }),
      P('Paper cone', 'It is light and wide. It moves with the coil and pushes the air.', 'pushes the air', (h) => { h.turn([[0.34, 0.86], [0.7, 1.02], [1.15, 1.3], [1.25, 1.4], [1.33, 1.42], [1.4, 1.38], [1.4, 1.35], [1.32, 1.38], [1.24, 1.36], [1.12, 1.25], [0.7, 0.98], [0.34, 0.82]], '#5b6476', 0, 0, 0, { two: true, m: 'soft', k: 'cone' }); }),
      P('Dust cap', 'The small dome in the middle keeps dust away from the coil.', 'keeps the dust out', (h) => { h.put(new THREE.SphereGeometry(0.4, 30, 12, 0, PI * 2, 0, PI / 2), '#ffc531', 0, 0.87, 0, { two: true, k: 'cap' }).scale.y = 0.5; }),
    ],
    demo: {
      t: 'Play a low, a middle and a high sound. A high sound moves the cone faster. It is slowed down here so you can see it.', xray: { 'Metal frame': 0.35 }, view: [0.55, 0.65, 1],
      ui: [{ k: 'f', type: 'pick', label: 'Sound', list: ['Off', 'Low', 'Middle', 'High'], v: 0 }],
      start(p, X) { X.wv = X.waves([0, 1.45, 0], [0, 1, 0], '#3f8cff', 1.9); X.n = 0; },
      tick(p, X, v, dt) { const w = [0, 9, 17, 32][v.f], y = v.f ? Math.sin(X.t * w) * 0.07 : 0, c = p.piece('Voice coil'); c.tube.position.y = 0.72 + y; c.coil.position.y = 0.64 + y; p.piece('Paper cone').cone.position.y = y; p.piece('Dust cap').cap.position.y = 0.87 + y; X.n -= dt; if (v.f && X.n <= 0) { X.n = (PI * 2) / w; X.wv.send(1.6); } X.tone([0, 220, 523, 1175][v.f], 0.025); },
      read: (v) => ['Silence: the cone <b>stands still</b>.', '<b>220</b> pushes in one second', '<b>523</b> pushes in one second', '<b>1175</b> pushes in one second'][v.f],
    },
    quiz: ['What pushes the air?', 'The paper cone', 'The magnet', 'The metal frame'],
  });

  C.part('screen', {
    n: 'Screen', tag: 'Shows what the AI sees', gap: 0.62,
    what: 'A screen is a sandwich of thin sheets. A lamp at the back shines through tiny red, green and blue windows, and the windows mix to make every colour.',
    pieces: [
      P('Back with lamp', 'White LEDs light up the whole screen from behind.', 'makes the light at the back', (h) => { h.tray(3.2, 0.3, 2.1, 0.08, '#23262d', 0, 0, 0, { cr: 0.1 }); for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) h.box(0.12, 0.04, 0.12, '#fffbe0', -1.32 + i * 0.24, 0.1, -0.72 + j * 0.29, { em: '#fff3b0', ei: 0.7 }); }, { out: [0, 0, 0] }),
      P('Spreading sheet', 'It spreads the light, so you do not see single lamps.', 'spreads the light', (h) => { h.box(2.98, 0.04, 1.88, '#ffffff', 0, 0.2, 0, { op: 0.8 }); }),
      P('Liquid crystal sheet', 'Tiny shutters. Electricity opens and closes each one to let more or less light through.', 'has shutters that open and close', (h) => { h.box(2.98, 0.05, 1.88, '#8d9bb5', 0, 0.27, 0, { op: 0.7 }); h.text('▤ ▥ ▤ ▥ ▤ ▥', 2.6, 0.5, 0, 0.3, 0, { fg: '#26384f' }); }),
      P('Red, green and blue windows', 'Every pixel has three small windows: red, green and blue.', 'gives the colours', (h) => { h.put(new THREE.BoxGeometry(2.98, 0.04, 1.88), '#fff', 0, 0.34, 0, { mat: new THREE.MeshStandardMaterial({ roughness: 0.4, map: C.canvas(576, 360, (x, W, H) => { const c = ['#e5383b', '#21b45c', '#2f6bdc']; x.fillStyle = '#16181d'; x.fillRect(0, 0, W, H); for (let i = 0; i < 48; i++) for (let j = 0; j < 10; j++) { x.fillStyle = c[i % 3]; x.fillRect(i * 12 + 1, j * 36 + 2, 10, 32); } }) }) }); }),
      P('Front glass', 'Clear and hard. It protects the thin sheets below it.', 'is clear and hard', (h) => { h.plate(3.2, 2.1, 0.12, '#23262d', 0, 0.42, 0, [{ x: 0, z: 0, w: 2.8, d: 1.7 }], { cr: 0.1 }); h.box(2.82, 0.03, 1.72, '#cfe6ff', 0, 0.44, 0, { m: 'glass' }); }),
    ],
    demo: {
      t: 'Here is one pixel, very large. Open the red, green and blue windows and mix a colour. Can you make yellow? And white?', view: [0.15, 0.75, 1],
      ui: [{ k: 'r', type: 'range', label: 'Red', min: 0, max: 100, step: 5, v: 100, unit: '%' }, { k: 'g', type: 'range', label: 'Green', min: 0, max: 100, step: 5, v: 40, unit: '%' }, { k: 'b', type: 'range', label: 'Blue', min: 0, max: 100, step: 5, v: 0, unit: '%' }],
      start(p, X) { X.s = X.screen(3.2, 1.6, 0, 1.7, -0.9, 640, 320); X.was = ''; },
      tick(p, X, v) { const k = [v.r, v.g, v.b].join(); if (k === X.was) return; X.was = k; const c255 = (a) => Math.round(a * 2.55); X.s.draw((c, W, H) => { c.fillStyle = '#0a0c10'; c.fillRect(0, 0, W, H); [[v.r, 0], [v.g, 1], [v.b, 2]].forEach(([a, i]) => { const q = [0, 0, 0]; q[i] = c255(a); c.fillStyle = `rgb(${q})`; c.fillRect(26 + i * 92, 26, 82, H - 52); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.strokeRect(26 + i * 92, 26, 82, H - 52); }); c.fillStyle = '#ffffff'; c.font = FONT(700, 56); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('=', 334, H / 2); c.fillStyle = `rgb(${c255(v.r)},${c255(v.g)},${c255(v.b)})`; c.fillRect(372, 26, 242, H - 52); c.strokeStyle = 'rgba(255,255,255,.6)'; c.strokeRect(372, 26, 242, H - 52); }); },
      read(v) { const { r, g, b } = v, hi = 70, lo = 30, n = r > hi && g > hi && b > hi ? 'white' : r > hi && g > hi && b < lo ? 'yellow' : r < lo && g < lo && b < lo ? 'black' : r > hi && b > hi && g < lo ? 'pink (magenta)' : g > hi && b > hi && r < lo ? 'light blue (cyan)' : r > hi && g < lo && b < lo ? 'red' : g > hi && r < lo && b < lo ? 'green' : b > hi && r < lo && g < lo ? 'blue' : r > hi && g >= lo && b < lo ? 'orange' : ''; return n ? `You made <b>${n}</b>.` : 'A mix of your own. What would you call it?'; },
    },
    quiz: ['Which three colours make all the others on a screen?', 'Red, green and blue', 'Red, yellow and black', 'Pink, grey and brown'],
  });

  C.part('servo', {
    n: 'Servo', tag: 'Turns to an exact angle', gap: 0.66,
    what: 'A servo is a motor that knows where it is. Tell it “90 degrees” and it turns there and stays, like the arm of a gate.',
    pieces: [
      P('Bottom case', 'It holds the motor and the board, and has two ears for screws.', 'has two ears for screws', (h) => { h.tray(2.3, 0.95, 1.1, 0.08, '#2f6bdc', 0, 0, 0, { cr: 0.08 }); for (const e of [-1, 1]) h.plate(0.5, 1.1, 0.12, '#2f6bdc', e * 1.36, 0.85, 0, [{ x: 0, z: 0.25, R: 0.09 }, { x: 0, z: -0.25, R: 0.09 }], { cr: 0.06 }); }, { out: [0, 0, 0] }),
      P('Small motor', 'It spins fast, but it is not very strong.', 'spins fast but is not strong', (h) => { h.cyl(0.38, 0.38, 0.8, STEEL, -0.62, 0.5, 0, { m: 'metal' }); h.gear(0.16, 10, 0.18, '#f0c040', -0.62, 1.02, 0, { k: 'g0' }); }),
      P('Control board', 'It compares the angle you want with the angle it has, and drives the motor until they are the same.', 'compares two angles', (h) => { h.pcb(1.0, 0.8, '#1c8a4e', 0.52, 0.2, 0); h.box(0.3, 0.1, 0.24, '#1d1f24', 0.4, 0.29, 0.12); for (let i = 0; i < 3; i++) h.wire([[0.98, 0.26, -0.15 + i * 0.12], [1.4, 0.3, -0.1 + i * 0.09], [1.9, 0.08, -0.06 + i * 0.07]], 0.03, ['#8a5a2b', '#e5383b', '#f08a24'][i]); }, { out: [0.9, 1.0, 0] }),
      P('Angle sensor', 'It turns together with the arm and tells the board where the arm is now.', 'knows where the arm is now', (h) => { h.cyl(0.3, 0.3, 0.3, '#3a3d46', 0.5, 0.48, 0); h.cyl(0.07, 0.07, 0.75, STEEL, 0.5, 0.95, 0, { m: 'metal' }); }, { out: [0, 1.7, 0] }),
      P('Gears', 'Small gears turn big gears. The arm turns slower, but much stronger.', 'makes the arm slower but stronger', (h) => { h.gear(0.46, 22, 0.1, '#ffffff', -0.08, 1.02, 0, { k: 'g1' }); h.gear(0.17, 10, 0.14, '#ffc531', -0.08, 1.14, 0, { k: 'g2' }); h.gear(0.44, 22, 0.12, '#ffffff', 0.5, 1.15, 0, { k: 'g3' }); }),
      P('Top case', 'It closes the servo and holds the gears in place.', 'closes the servo', (h) => { h.plate(2.3, 1.1, 0.38, '#2f6bdc', 0, 1.13, 0, [{ x: 0, z: 0, w: 2.14, d: 0.94 }], { cr: 0.08 }); h.plate(2.3, 1.1, 0.08, '#2f6bdc', 0, 1.36, 0, [{ x: 0.5, z: 0, R: 0.14 }], { cr: 0.08 }); h.tube(0.24, 0.13, 0.12, '#2f6bdc', 0.5, 1.45, 0); }),
      P('Arm', 'The white arm moves what you fix to it: a gate, a flap or a flag.', 'moves a gate or a flag', (h) => { const a = h.group(0.5, 1.6, 0, 'arm'); h.cyl(0.24, 0.24, 0.16, '#ffffff', 0, 0, 0, { in: a }); h.box(0.22, 0.09, 1.25, '#ffffff', 0, 0.04, 0.58, { in: a }); h.cyl(0.12, 0.12, 0.1, '#ff6f59', 0, 0.06, 1.12, { in: a }); }),
    ],
    demo: {
      t: 'Choose an angle. The gears turn and the arm goes exactly there.', xray: { 'Top case': 0.25, 'Bottom case': 0.4 }, view: [0.35, 1.0, 1],
      ui: [{ k: 'a', type: 'range', label: 'Angle', min: 0, max: 180, step: 10, v: 60, unit: '°' }],
      start(p, X) { X.a = 0; for (let i = 0; i <= 6; i++) { const r = (i / 6) * PI; X.b.box(0.05, 0.05, 0.2, '#ff8f7d', 0.5 + Math.cos(r) * 1.5, 1.6, Math.sin(r) * 1.5, { r: [0, PI / 2 - r, 0] }); } },
      tick(p, X, v, dt) { const d = v.a - X.a; X.a += Math.sign(d) * Math.min(Math.abs(d), dt * 170); const r = (X.a / 180) * PI, g = p.piece('Gears'); p.piece('Arm').arm.rotation.y = PI / 2 - r; g.g3.rotation.y = -r; g.g1.rotation.y = g.g2.rotation.y = r * 2.6; p.piece('Small motor').g0.rotation.y = -r * 7.5; },
      read: (v, X) => `Wanted: <b>${v.a}°</b> · now: <b>${X ? Math.round(X.a) : 0}°</b>`,
    },
    quiz: ['How is a servo different from a simple motor?', 'It turns to an exact angle and stays there', 'It has no gears', 'It only works at night'],
  });

  C.part('imu', {
    n: 'Motion sensor', tag: 'Feels tilt and movement', gap: 0.66,
    what: 'Your phone knows which way is up because of a sensor like this. Inside is a tiny weight on springs. Tilt it, and the weight moves.',
    pieces: [
      P('Small board', 'It carries the sensor chip and the pins.', 'carries the sensor chip', (h) => { h.pcb(3.2, 2.3, '#7c3fb8', 0, 0.12, 0); for (let i = 0; i < 6; i++) h.cyl(0.07, 0.07, 0.1, '#f0c040', -1.1 + i * 0.44, 0.12, 0.98, { m: 'metal' }); }, { out: [0, 0, 0] }),
      P('Chip base', 'The bottom half of the chip. Everything inside is far smaller than a grain of sand.', 'is the bottom half of the chip', (h) => { h.tray(2.2, 0.36, 1.45, 0.07, '#2a2d35', 0, 0.17, -0.1, { cr: 0.07 }); }),
      P('Fixed fingers', 'They do not move. They measure how near the weight is.', 'measures how near the weight is', (h) => { for (const e of [-1, 1]) for (let i = 0; i < 5; i++) h.box(0.05, 0.14, 0.34, '#d9a441', -0.56 + i * 0.28 + 0.07, 0.4, -0.1 + e * 0.46, { m: 'metal' }); }),
      P('Weight on springs', 'It wants to stay where it is. When you tilt or shake the sensor, it slides to one side.', 'slides when you tilt the sensor', (h) => { const w = h.group(0, 0.4, -0.1, 'w'); h.box(1.3, 0.14, 0.42, '#dfe3ea', 0, 0, 0, { m: 'metal', in: w }); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) h.box(0.05, 0.14, 0.34, '#dfe3ea', -0.56 + i * 0.28 - 0.07, 0, e * 0.36, { m: 'metal', in: w }); for (const e of [-1, 1]) h.wire([[e * 0.65, 0.4, -0.1], [e * 0.72, 0.4, 0.02], [e * 0.79, 0.4, -0.22], [e * 0.86, 0.4, 0.02], [e * 0.93, 0.4, -0.22], [e * 1.0, 0.4, -0.1]], 0.025, '#ff6f59', { k: e < 0 ? 's1' : 's2' }); }),
      P('Chip lid', 'It keeps dust and air away from the tiny parts.', 'keeps dust away from the tiny parts', (h) => { h.box(2.2, 0.1, 1.45, '#2a2d35', 0, 0.58, -0.1); h.text('MOTION', 1.5, 0.4, 0, 0.635, -0.1); }),
    ],
    demo: {
      t: 'Tilt the sensor to the left and to the right. The weight slides, and the number tells how much.', hide: ['Chip lid'], view: [0, 0.75, 1], box: [[-2.2, 0, -1.4], [2.2, 3.6, 1.4]],
      ui: [{ k: 'a', type: 'range', label: 'Tilt', min: -45, max: 45, step: 5, v: 20, unit: '°' }],
      start(p, X) { X.a = 0; const s = X.screen; X.m = null; X.f = X.fix; X.sc = (() => { const c = document.createElement('canvas'); c.width = 420; c.height = 210; const t = new THREE.CanvasTexture(c); X.B.box(2.36, 1.26, 0.08, '#20242d', 0, 2.95, -1.45); X.B.put(new THREE.PlaneGeometry(2.2, 1.1), '#fff', 0, 2.95, -1.4, { mat: new THREE.MeshBasicMaterial({ map: t }), flat: true }); return { c, t }; })(); X.was = null; },
      tick(p, X, v, dt) { X.a += (v.a - X.a) * Math.min(1, dt * 6); const r = (X.a / 180) * PI, q = p.piece('Weight on springs'); p.root.rotation.z = -r; p.root.position.y = 0.95 + Math.abs(Math.sin(r)) * 0.55; q.w.position.x = Math.sin(r) * 0.09; const k = Math.round(X.a); if (k === X.was) return; X.was = k; const c = X.sc.c.getContext('2d'); c.fillStyle = '#0d1b2a'; c.fillRect(0, 0, 420, 210); c.fillStyle = '#5df08c'; c.font = FONT(700, 96); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k + '°', 210, 110); X.sc.t.needsUpdate = true; },
      read: (v) => (Math.abs(v.a) < 5 ? 'Flat: the weight sits <b>in the middle</b>.' : `The weight slides to the <b>${v.a > 0 ? 'right' : 'left'}</b>.`),
    },
    quiz: ['What moves when you tilt the sensor?', 'A tiny weight on springs', 'The board bends', 'The lid opens'],
  });

  /* ---------- the whole kit ---------- */
  C.mini = {
    ai(h, col, name, x, z, y) { y = y || 0; h.pcb(1.9, 1.25, col, x, y + 0.08, z); h.box(0.55, 0.1, 0.55, '#1d1f24', x - 0.25, y + 0.17, z); h.text(name, 0.5, 0.3, x - 0.25, y + 0.225, z); h.box(0.24, 0.09, 0.36, '#2a2d35', x + 0.4, y + 0.165, z - 0.12); h.box(0.28, 0.09, 0.28, '#7c5cff', x + 0.4, y + 0.165, z + 0.32, { em: '#7c5cff', ei: 0.2, k: 'npu' }); },
    led(h, q) { const l = OFM.plugPart('led', { color: 'red' }), r = OFM.plugPart('resistor'); l.group.position.copy(q.hole(14, 2)); r.group.position.copy(q.hole(16, 3)); h.g.add(l.group, r.group); h.g.userData.led = l; const w = OFM.jumper(q.pin('P0'), q.at(14, 0), { color: '#ff6f59' }); h.g.userData.w = w; h.g.add(w.group, OFM.jumper(q.at(22, 0), q.at(22, 'R1'), { color: '#2a2d35', slack: 0.6 }).group, OFM.jumper(q.pin('GND'), q.at(3, 'R1'), { color: '#2a2d35' }).group); },
  };
  C.part('kit2', {
    n: 'Build the wave lamp', tag: 'Wave your hand, the light comes on', kit: true, mid: 0.4, view: [0, 0.95, 1],
    what: 'The camera sees you. The AI module understands “a hand is up”. The Controller switches on the light. Build it, then try it.',
    pieces: [
      P('AI module', 'The brain that sees.', 'is the brain that sees', (h) => { C.mini.ai(h, '#2456c9', 'AI', -2.4, 0); }),
      P('Camera on a stand', 'The eye. It looks at you and goes into the camera socket.', 'is the eye', (h) => { h.cyl(0.26, 0.3, 0.06, '#30343d', -3.9, 0.03, 0.5); h.rod(0.035, 0.035, 0.8, STEEL, -3.9, 0.42, 0.5, { m: 'metal' }); h.box(0.5, 0.36, 0.22, '#23262d', -3.9, 0.95, 0.5); h.rod(0.12, 0.12, 0.12, '#16181d', -3.9, 0.95, 0.66, { r: [PI / 2, 0, 0] }); h.ball(0.09, '#5aa9ff', -3.9, 0.95, 0.7, { m: 'gloss' }); h.wire([[-3.9, 0.85, 0.38], [-3.75, 0.3, 0.1], [-3.4, 0.14, -0.1], [-3.3, 0.13, -0.1]], 0.035, '#e9dfc8'); }),
      P('Screen', 'It shows what the AI sees.', 'shows what the AI sees', (h) => { h.box(2.0, 1.3, 0.1, '#20242d', -2.4, 0.95, -1.3); h.box(0.9, 0.08, 0.5, '#30343d', -2.4, 0.04, -1.3); h.box(0.14, 0.4, 0.08, '#30343d', -2.4, 0.2, -1.34); const c = document.createElement('canvas'); c.width = 460; c.height = 290; const t = new THREE.CanvasTexture(c); h.put(new THREE.PlaneGeometry(1.84, 1.16), '#fff', -2.4, 0.95, -1.245, { mat: new THREE.MeshBasicMaterial({ map: t }), flat: true }); h.g.userData.draw = (f) => { f(c.getContext('2d'), 460, 290); t.needsUpdate = true; }; h.g.userData.draw((x, W, H) => { x.fillStyle = '#0d1b2a'; x.fillRect(0, 0, W, H); }); }),
      P('SoCo Controller', 'The brain that acts. You know it from Level 1.', 'switches things on and off', (h) => { const c = OFM.socoController({ breadboard: true, pins: false }); c.group.position.set(1.2, 0, 0); c.show('LINK', 'waiting'); h.g.add(c.group); h.g.userData.c = c; }),
      P('LINK cable', 'It carries short messages from the AI module to the Controller.', 'carries messages between the two brains', (h) => { const g = OFM.cable([[-1.46, 0.14, 0.2], [-1.1, 0.14, 0.24], [-0.6, 0.3, 0.1], [-0.12, 0.24, -0.2]], { r: 0.035, color: '#7c5cff', plug: '#7c5cff' }); h.g.add(g); }),
      P('Red light with wires', 'The light, its resistor and the wires, as in Level 1.', 'shines when you wave', (h, q) => C.mini.led(h, q)),
    ],
    demo: {
      t: 'You built it. Lift your hand and watch the message travel: camera, AI module, LINK cable, Controller, light. This page acts out the answer of the AI.', box: [[-4.4, 0, -1.4], [3.8, 1.7, 2.9]], view: [0, 0.95, 1],
      ui: [{ k: 'w', type: 'toggle', on: 'Hand down', off: 'Lift your hand' }],
      start(p, X) { X.kid = OFM.person({ style: 'curly', shirt: '#21c79a' }); X.kid.scale.setScalar(1.05); X.kid.position.set(-3.7, 0.02, 2.5); X.kid.rotation.y = PI - 0.05; X.fix.add(X.kid); X.k = 0; X.d = 0; X.f1 = X.flow([[-3.9, 0.95, 0.5], [-3.8, 0.4, 0.2], [-3.3, 0.2, -0.1], [-2.65, 0.3, 0]], 6, '#5df08c'); X.f1.set(0.7); X.f2 = X.flow([[-1.46, 0.2, 0.2], [-1.1, 0.2, 0.24], [-0.6, 0.38, 0.1], [-0.12, 0.3, -0.2]], 5, '#ffd21f'); },
      tick(p, X, v, dt) {
        OFM.pose(X.kid, v.w ? 'wave' : 'idle', X.t); X.k = Math.max(0, Math.min(1.5, X.k + (v.w ? dt : -dt * 2))); const seen = X.k > 0.45, on = X.k > 1.0, L = p.piece('Red light with wires'), c = p.piece('SoCo Controller').c; X.f2.set(seen && !on ? 0.9 : 0); L.led.light(on ? 1 : 0); L.w.flow(on ? 0.9 : 0); L.w.tick(dt); p.piece('AI module').npu.material.emissiveIntensity = 0.5 + 0.4 * Math.sin(X.t * 14); if (X.on !== on) { X.on = on; c.show(on ? 'P0 = 1' : 'P0 = 0', on ? 'message: ON' : 'message: OFF'); }
        X.d -= dt; if (X.d > 0) return; X.d = 0.07; const s = v.w ? 0.94 + 0.03 * Math.sin(X.t * 3) : 0.97 + 0.02 * Math.sin(X.t * 2);
        p.piece('Screen').draw((x, W, H) => { x.fillStyle = '#24507a'; x.fillRect(0, 0, W, H); x.fillStyle = '#c98f52'; x.fillRect(0, H - 40, W, 40); const cx = W / 2; x.fillStyle = '#21c79a'; C.rr(x, cx - 42, 150, 84, 110, 26); x.fill(); x.strokeStyle = '#c98d5f'; x.lineWidth = 18; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - 44, 172); x.lineTo(cx - 74, 228); x.moveTo(cx + 44, 172); if (v.w) x.lineTo(cx + 92 + Math.sin(X.t * 9) * 12, 92); else x.lineTo(cx + 74, 228); x.stroke(); x.fillStyle = '#241c18'; x.beginPath(); x.arc(cx, 98, 47, 0, 7); x.fill(); x.fillStyle = '#c98d5f'; x.beginPath(); x.arc(cx, 106, 40, 0, 7); x.fill(); x.fillStyle = '#16181d'; for (const e of [-14, 14]) { x.beginPath(); x.arc(cx + e, 102, 5, 0, 7); x.fill(); } x.strokeStyle = seen ? '#5df08c' : '#ffc531'; x.lineWidth = 5; x.strokeRect(cx - 118, 40, 236, 228); x.fillStyle = seen ? '#5df08c' : '#ffc531'; x.fillRect(cx - 120, 4, 240, 38); x.fillStyle = '#10131a'; x.font = FONT(700, 26); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${seen ? 'HAND UP' : 'NO HAND'} ${Math.round(s * 100)}%`, cx, 24); });
      },
      stop(p) { const L = p.piece('Red light with wires'); L.led.light(0); L.w.flow(0); p.piece('SoCo Controller').c.show('LINK', 'waiting'); p.piece('Screen').draw((x, W, H) => { x.fillStyle = '#0d1b2a'; x.fillRect(0, 0, W, H); }); },
      read: (v) => (v.w ? 'AI module → LINK: “ON” → Controller → <b>light on</b>' : 'No hand: the light stays <b>off</b>.'),
    },
    quiz: ['Who switches the light on?', 'The SoCo Controller, after a message from the AI module', 'The camera', 'The screen'],
  });

  C.level({ id: 2, n: 'Level 2', t: 'SoCo learns to see and hear', d: 'Add the AI module, a camera and a microphone. Find out how a machine recognises things.', c: '#3f8cff', plan: true, parts: ['ai2', 'camera', 'mic', 'speaker', 'screen', 'servo', 'imu', 'kit2'] });
})();
