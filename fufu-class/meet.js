/* fufu classroom, first level: the parts of fufu itself. The insides are drawn simply, to show what each piece does. */
(function () {
  'use strict';
  const C = window.SoCoClass, F = window.FufuClass, P = C.P, V = C.V, PI = Math.PI, CREAM = '#f7f0df', LC = OFM.learnerColors, K = F.COL;
  const lie = [-PI / 2, 0, 0];
  const scr = (draw) => { const c = document.createElement('canvas'); c.width = 840; c.height = 525; const t = new THREE.CanvasTexture(c); t.anisotropy = 8; const s = { t, draw(f) { const x = c.getContext('2d'); x.fillStyle = '#f8f5ec'; x.fillRect(0, 0, 840, 525); x.textAlign = 'center'; x.textBaseline = 'middle'; f(x); t.needsUpdate = true; } }; s.draw(draw); return s; };
  const big = (x, t, y, s, c) => { x.fillStyle = c || '#1d2433'; x.font = `700 ${s}px Fredoka, "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji", Arial, sans-serif`; x.fillText(t, 420, y); };
  const hello = (x) => { big(x, 'fufu', 190, 170, '#2f6bf5'); big(x, 'Choose your language', 340, 50); big(x, 'ಕನ್ನಡ   हिन्दी   English', 430, 46, '#5b6476'); };

  C.part('console', {
    n: 'The console', tag: 'Screen and brain', gap: 0.75, view: [0.35, 0.9, 1],
    what: 'This is the big part of fufu. It shows the lesson, asks the questions and checks the answers.',
    pieces: [
      P('Back case', 'A strong case that holds everything from below.', 'holds everything from below', (h) => h.tray(4.4, 0.34, 3.2, 0.09, '#efe6d0', 0, 0, 0, { cr: 0.3 })),
      P('Main board', 'The brain. It runs the lesson and checks if an answer is right.', 'runs the lesson and checks answers', (h) => { h.pcb(3.4, 2.3, '#1c8a4e', 0, 0.2, 0); h.chip(0.7, 0.7, '#1d1f24', -0.6, 0.31, -0.2, 'BRAIN', { k: 'chip' }); for (let i = 0; i < 4; i++) h.box(0.3, 0.1, 0.16, '#3a3f4a', 0.5 + (i % 2) * 0.5, 0.29, 0.5 + Math.floor(i / 2) * 0.4); }),
      P('Lesson memory', 'All lessons, voices and pictures are stored here. That is why fufu works without internet.', 'keeps the lessons, voices and pictures', (h) => { h.box(0.9, 0.1, 0.62, '#3f8cff', 0.85, 0.31, -0.4); h.text('LESSONS', 0.8, 0.3, 0.85, 0.366, -0.4); }),
      P('Screen', 'It shows the pictures, the question and the empty slots.', 'shows pictures and questions', (h) => { h.box(3.9, 0.08, 2.5, '#10131a', 0, 0.44, -0.12, { m: 'gloss' }); const s = scr(hello); h.g.userData.s = s; h.put(new THREE.PlaneGeometry(3.7, 2.31), '#fff', 0, 0.484, -0.12, { mat: new THREE.MeshBasicMaterial({ map: s.t }), r: lie, flat: true }); }),
      P('Four learner lights', 'One light for each learner. The light that is on shows whose turn it is.', 'shows whose turn it is', (h) => { h.g.userData.l = LC.map((c, i) => h.cyl(0.09, 0.1, 0.12, c, -0.6 + i * 0.4, 0.5, 1.36, { em: c, ei: 0.05 })); }),
      P('Front frame', 'It closes the case and has a window for the screen.', 'closes the case and has a window', (h) => { h.plate(4.4, 3.2, 0.2, CREAM, 0, 0.5, 0, [{ x: 0, z: -0.12, w: 3.74, d: 2.36, r: 0.06 }, ...[0, 1, 2, 3].map((i) => ({ x: -0.6 + i * 0.4, z: 1.36, R: 0.12 }))], { cr: 0.3 }); h.text('fufu', 0.7, 0.24, 1.5, 0.604, 1.36, { fg: '#2f6bf5' }); }),
    ],
    demo: { t: 'Up to four learners sit around fufu. Give the turn to the next learner and watch the lights.', ui: [{ k: 'n', type: 'pick', label: 'Whose turn', list: ['Learner 1', 'Learner 2', 'Learner 3', 'Learner 4'], v: 0 }], view: [0.15, 1, 1],
      tick(p, X, v) { p.piece('Four learner lights').l.forEach((m, i) => { m.material.emissiveIntensity = i === v.n ? 0.9 + 0.3 * Math.sin(X.t * 5) : 0.05; }); if (X.was !== v.n) { X.was = v.n; p.piece('Screen').s.draw((x) => { big(x, 'Learner ' + (v.n + 1), 190, 120, ['#c9402c', '#2f6bdc', '#a87500', '#12805f'][v.n]); big(x, 'Now it is your turn!', 330, 60); }); } },
      stop(p) { p.piece('Screen').s.draw(hello); }, read: (v) => `The light of <b>learner ${v.n + 1}</b> is on. Everyone gets a turn.` },
    quiz: ['Why does fufu work without internet?', 'The lessons are stored inside', 'It has four lights', 'It has a big screen'],
  });

  const KEYS = { ok: [-0.62, -0.18], up: [-0.62, -0.66], down: [-0.62, 0.3], left: [-1.1, -0.18], right: [-0.14, -0.18], back: [0.7, -0.35], listen: [0.7, 0.25], power: [0.95, -0.95] }, y = 0.52;
  C.part('keypad', {
    n: 'The keypad', tag: 'Arrows, OK and four answers', gap: 0.7, view: [0.4, 0.95, 1],
    what: 'With the keypad you choose and answer. You can feel every key, so you do not need a touch screen.',
    pieces: [
      P('Bottom case', 'It holds the keypad from below.', 'holds the keypad from below', (h) => h.tray(3.2, 0.36, 2.9, 0.09, '#efe6d0', 0, 0, 0, { cr: 0.3 })),
      P('Key board', 'A small switch sits under every key. It clicks when you press.', 'has a switch under every key', (h) => { h.pcb(2.8, 2.5, '#1c8a4e', 0, 0.24, 0); Object.values(KEYS).concat([0, 1, 2, 3].map((i) => [-1.05 + i * 0.7, 1.02])).forEach(([a, b]) => { h.box(0.2, 0.08, 0.2, '#2b2f38', a, 0.32, b); h.cyl(0.05, 0.05, 0.05, '#e0b13c', a, 0.38, b); }); }),
      P('Earphone sockets', 'Four sockets, one colour for each learner. All of you can listen at the same time.', 'is where the earphones go in', (h) => LC.forEach((c, i) => { h.box(0.3, 0.24, 0.26, c, -1.47, 0.36, -0.9 + i * 0.5); h.rod(0.06, 0.06, 0.03, '#17191f', -1.63, 0.36, -0.9 + i * 0.5, { r: [0, 0, PI / 2] }); })),
      P('Arrow keys', 'They move the choice on the screen: up, down, left and right.', 'moves the choice on the screen', (h) => ['up', 'down', 'left', 'right'].forEach((n, i) => { const [a, b] = KEYS[n]; h.box(0.36, 0.22, 0.36, '#fffaf0', a, y, b, { k: n }); h.text('▲', 0.26, 0.26, a, y + 0.113, b, { fg: '#5d5647', r: [-PI / 2, 0, [0, PI, PI / 2, -PI / 2][i]] }); })),
      P('OK key', 'Press it when you are sure. Then fufu checks your answer.', 'says: I am sure', (h) => { h.cyl(0.2, 0.2, 0.22, '#2f6bf5', ...[KEYS.ok[0], y, KEYS.ok[1]], { k: 'ok' }); h.text('OK', 0.3, 0.2, KEYS.ok[0], y + 0.113, KEYS.ok[1]); }),
      P('Back, listen and power', 'Go back one step, hear the question again, or switch fufu on and off.', 'can play the question again', (h) => { [['back', '#fffaf0', '↩', '#5d5647'], ['listen', '#fffaf0', '♪', '#2f6bf5'], ['power', '#e0402f', 'I', '#ffffff']].forEach(([n, c, t, f]) => { const [a, b] = KEYS[n], r = n === 'power' ? 0.15 : 0.2; h.cyl(r, r, 0.22, c, a, y, b, { k: n }); h.text(t, 0.24, 0.24, a, y + 0.113, b, { fg: f }); }); }),
      P('Four answer keys', 'One dot, two dots, three dots, four dots. Every answer on the screen has its own key.', 'has one, two, three and four dots', (h) => { h.g.userData.a = [0, 1, 2, 3].map((i) => { const a = -1.05 + i * 0.7, m = h.box(0.56, 0.22, 0.4, '#fffaf0', a, y, 1.02); for (let d = 0; d <= i; d++) h.ball(0.04, '#1d2433', a + (d - i / 2) * 0.12, y + 0.11, 1.02); return m; }); }),
      P('Top cover', 'It closes the keypad and has a hole for every key.', 'has a hole for every key', (h) => { const H = [0, 1, 2, 3].map((i) => ({ x: -1.05 + i * 0.7, z: 1.02, w: 0.62, d: 0.46 })); for (const n in KEYS) { const [a, b] = KEYS[n]; H.push(['up', 'down', 'left', 'right'].includes(n) ? { x: a, z: b, w: 0.42, d: 0.42 } : { x: a, z: b, R: n === 'power' ? 0.18 : 0.23 }); } h.plate(3.2, 2.9, 0.16, CREAM, 0, 0.5, 0, H, { cr: 0.3 }); }),
    ],
    demo: { t: 'The screen asks: how many apples? 1 dot is 3, 2 dots is 5, 3 dots is 7, 4 dots is 9. Press the right key.', ui: [{ k: 'a', type: 'pick', label: 'Answer key', list: ['•', '••', '•••', '••••'], v: 0 }], view: [0, 1, 1],
      start(p, X) { X.s = X.screen(3.0, 1.5, 0, 1.45, -1.9, 600, 300); const im = (x) => { x.fillStyle = '#f8f5ec'; x.fillRect(0, 0, 600, 300); x.fillStyle = '#1d2433'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 44px Fredoka, Arial'; x.fillText('How many apples?', 300, 48); for (let i = 0; i < 5; i++) { x.fillStyle = '#e5484d'; x.beginPath(); x.arc(140 + i * 80, 135, 30, 0, 7); x.fill(); } x.fillStyle = '#5b6476'; x.font = '600 34px Inter, Arial'; ['• 3', '•• 5', '••• 7', '•••• 9'].forEach((t, i) => x.fillText(t, 85 + i * 144, 245)); }; X.s.draw(im); },
      tick(p, X, v) { p.piece('Four answer keys').a.forEach((m, i) => { const on = i === v.a; m.position.y = y - (on ? 0.07 : 0); m.material.emissive.set(on ? (i === 1 ? '#21c79a' : '#ff9f2e') : '#000000'); m.material.emissiveIntensity = on ? 0.55 : 0; }); },
      stop(p) { p.piece('Four answer keys').a.forEach((m) => { m.position.y = y; }); },
      read: (v) => (v.a === 1 ? '<b>Right!</b> There are five apples.' : `That key says ${[3, 5, 7, 9][v.a]}. Count the apples and <b>try again</b>.`) },
    quiz: ['Which key do you press to hear the question again?', 'The listen key', 'The power key', 'The up arrow'],
  });

  /* ---------- one cube: six sides, six letters ---------- */
  const S6 = [['t', 'top', [0, 1, 0], lie, 'is on the top'], ['h', 'front', [0, 0, 1], [0, 0, 0], 'looks at you from the front'], ['g', 'right side', [1, 0, 0], [0, PI / 2, 0], 'is on the right side'], ['w', 'left side', [-1, 0, 0], [0, -PI / 2, 0], 'is on the left side'], ['s', 'back', [0, 0, -1], [0, PI, 0], 'hides at the back'], ['f', 'bottom', [0, -1, 0], [PI / 2, 0, 0], 'hides at the bottom']], CY = 1.5, sticker = (h, s, D, R) => { const c = '#2f6bf5'; h.put(OFM.softBox(1.26, 1.26, 0.05), c, D[0] * 0.79, CY + D[1] * 0.79, D[2] * 0.79, { r: R }); h.put(new THREE.PlaneGeometry(1.16, 1.16), '#fff', D[0] * 0.818, CY + D[1] * 0.818, D[2] * 0.818, { mat: new THREE.MeshBasicMaterial({ map: F.face(s, c) }), r: R, flat: true }); };
  C.part('cube', {
    n: 'A learning cube', tag: 'Six sides, six letters', gap: 0.9, view: [0.6, 0.55, 1],
    what: 'fufu has 12 cubes that you can hold. This cube has a different letter on each side. The letter on top is the one that counts.',
    pieces: [P('Cube body', 'A light block that fits into a small hand and into every slot.', 'is the block in the middle', (h) => h.box(1.56, 1.56, 1.56, '#fdfaf3', 0, CY, 0), { out: [0, 0, 0] })].concat(S6.map(([s, n, D, R, clue]) => P('Letter ' + s, `The letter ${s} is on the ${n}.`, `${clue}`, (h) => sticker(h, s, D, R), { out: [D[0] * 1.5, D[1] * 1.15, D[2] * 1.5] }))),
    demo: { t: 'Turn the cube until the letter you need is on top.', ui: [{ k: 's', type: 'pick', label: 'Letter on top', list: S6.map((s) => s[0]), v: 0 }], hide: S6.map((s) => 'Letter ' + s[0]).concat('Cube body'),
      start(p, X) { X.c = X.b.group(0, CY, 0); const h = C.builder(X.c); h.box(1.56, 1.56, 1.56, '#fdfaf3', 0, 0, 0); S6.forEach(([s, , D, R]) => { h.put(OFM.softBox(1.26, 1.26, 0.05), '#2f6bf5', D[0] * 0.79, D[1] * 0.79, D[2] * 0.79, { r: R }); h.put(new THREE.PlaneGeometry(1.16, 1.16), '#fff', D[0] * 0.818, D[1] * 0.818, D[2] * 0.818, { mat: new THREE.MeshBasicMaterial({ map: F.face(s, '#2f6bf5') }), r: R, flat: true }); }); X.b.rod(1.6, 1.6, 0.05, '#ffc531', 0, 0.03, 0); },
      tick(p, X, v, dt) { const q = [[0, 0, 0], [-PI / 2, 0, 0], [0, 0, PI / 2], [0, 0, -PI / 2], [PI / 2, 0, 0], [PI, 0, 0]][v.s], T = new THREE.Quaternion().setFromEuler(new THREE.Euler(...q)); X.c.quaternion.slerp(T, Math.min(1, dt * 7)); },
      box: [[-1.6, 0, -1.6], [1.6, 2.7, 1.6]], read: (v) => `The letter on top is <b>${S6[v.s][0]}</b>. fufu reads this side.` },
    quiz: ['Which side of the cube counts?', 'The side on top', 'The side at the bottom', 'The side at the back'],
  });

  /* ---------- one slot ---------- */
  C.part('slot', {
    n: 'A slot', tag: 'It feels which cube is in it', gap: 0.75, view: [0.45, 0.7, 1],
    what: 'You answer by putting a cube into a slot. The slot tells fufu which side is on top.',
    pieces: [
      P('Base', 'It stands on the table. Slots join side by side to make a chain.', 'stands on the table', (h) => { h.plate(2.2, 2.2, 0.14, '#efe6d0', 0, 0.07, 0, [], { cr: 0.25 }); for (const z of [-0.2, 0.2]) { h.rod(0.06, 0.06, 0.16, '#e0b13c', 1.16, 0.09, z, { r: [0, 0, PI / 2], m: 'metal' }); } }),
      P('Small board', 'It takes the message from the sensor to the console.', 'takes the message to the console', (h) => { h.pcb(1.8, 1.8, '#1c8a4e', 0, 0.2, 0); h.chip(0.3, 0.3, '#1d1f24', -0.6, 0.3, 0.6); }),
      P('Sensor', 'It finds out which cube is in the slot and which side is on top.', 'finds out which side is on top', (h) => { h.cyl(0.42, 0.42, 0.1, '#3a4252', 0, 0.3, 0); h.g.userData.r = [0.16, 0.28].map((r) => h.ring(r, 0.025, '#e0b13c', 0, 0.36, 0, { r: lie, m: 'metal' })); }),
      P('Slot light', 'Yellow: your turn. Green: right. Orange: try again.', 'glows yellow, green or orange', (h) => { h.g.userData.l = h.box(0.9, 0.12, 0.08, '#d8d0bd', 0, 0.42, 1.1, { em: '#ffc531', ei: 0.05 }); }),
      P('Cup', 'The walls guide the cube, so it always sits straight.', 'guides the cube with its walls', (h) => { h.plate(2.2, 2.2, 0.75, CREAM, 0, 0.56, 0, [{ x: 0, z: 0, w: 1.7, d: 1.7, r: 0.15 }], { cr: 0.25 }); }),
    ],
    demo: { t: 'fufu asks: which letter comes first in bat? Try a cube.', ui: [{ k: 'c', type: 'pick', label: 'Cube', list: ['no cube', 'p', 'b', 't'], v: 0 }], view: [0.3, 0.9, 1], box: [[-1.2, 0, -1.2], [1.2, 2.3, 1.2]],
      tick(p, X, v, dt) { const L = p.piece('Slot light').l.material; if (X.was !== v.c) { X.was = v.c; if (X.q) X._g.remove(X.q); X.q = null; if (v.c) { const g = (X.q = X.b.group(0, 2.4, 0)), h = C.builder(g), s = ' pbt'[v.c]; h.box(1.5, 1.5, 1.5, '#fdfaf3', 0, 0, 0); h.put(new THREE.PlaneGeometry(1.2, 1.2), '#fff', 0, 0.756, 0, { mat: new THREE.MeshBasicMaterial({ map: F.face(s, F.TONE.c) }), r: lie, flat: true }); h.put(new THREE.PlaneGeometry(1.2, 1.2), F.TONE.c, 0, 0, 0.756, { flat: true }); } } if (X.q) X.q.position.y += (1.15 - X.q.position.y) * Math.min(1, dt * 6); const c = v.c === 0 ? '#ffc531' : v.c === 2 ? '#21c79a' : '#ff7a1a'; L.emissive.set(c); L.color.set(c); L.emissiveIntensity = v.c ? 0.9 : 0.5 + 0.4 * Math.sin(X.t * 4); },
      stop(p) { p.piece('Slot light').l.material.color.set('#d8d0bd'); },
      read: (v) => ['Yellow light: the slot waits for a cube.', 'Orange: p is not the first letter of bat. <b>Try again.</b>', 'Green: <b>right!</b> bat starts with b.', 'Orange: t is the last letter of bat. <b>Try again.</b>'][v.c] },
    quiz: ['The slot light is green. What does it mean?', 'The answer is right', 'The slot is empty', 'fufu is switched off'],
  });

  /* ---------- earphones ---------- */
  const AX = { r: [0, 0, 0] };
  C.part('ear', {
    n: 'Earphones', tag: 'How sound gets to your ear', gap: 0.62, view: [0.7, 0.75, 1],
    what: 'Every learner has earphones. This is one side of them, opened up. It turns electricity into sound.',
    pieces: [
      P('Shell', 'The hard outside. It keeps the small parts safe.', 'is the hard outside', (h) => { h.turn([[0, 0], [0.7, 0], [0.95, 0.12], [1.05, 0.36], [0.98, 0.36], [0.88, 0.16], [0.66, 0.07], [0, 0.07]], '#3f8cff', 0, 0, 0, { two: true }); h.wire([[0.95, 0.15, 0], [1.4, 0.1, 0.1], [1.8, 0.08, 0.5], [2.3, 0.08, 0.6]], 0.05, '#3f8cff'); h.rod(0.08, 0.08, 0.35, '#2b2f38', 2.45, 0.08, 0.62, { r: [0, 0, PI / 2] }); h.rod(0.045, 0.03, 0.35, '#e0b13c', 2.78, 0.08, 0.62, { r: [0, 0, PI / 2], m: 'metal' }); }),
      P('Magnet', 'It pulls and pushes the coil.', 'pulls and pushes the coil', (h) => { h.cyl(0.42, 0.42, 0.2, '#8a93a5', 0, 0.18, 0, { m: 'metal' }); h.text('N', 0.3, 0.3, 0, 0.285, 0, { fg: '#e5383b' }); }),
      P('Coil', 'A thin wire wound round and round. The sound comes through it as electricity.', 'is a thin wire wound round and round', (h) => { h.coil(0.5, 0.2, 5, 0.022, '#c8743a', 0, 0.36, 0); }),
      P('Thin skin', 'It shakes with the coil and pushes the air. That is the sound you hear.', 'shakes and pushes the air', (h) => { h.turn([[0, 0.12], [0.3, 0.1], [0.5, 0], [0.7, 0.07], [0.92, 0], [0.92, -0.02], [0.7, 0.05], [0.5, -0.02], [0, 0.1]], '#f2d9a0', 0, 0.5, 0, { two: true, k: 'skin' }); }),
      P('Soft cushion', 'It feels soft and keeps the noise of the room out.', 'feels soft on your ear', (h) => { h.ring(0.86, 0.19, '#2b2f38', 0, 0.72, 0, { r: lie, m: 'soft' }); }),
    ],
    demo: { t: 'Play a sound. The skin shakes and sends waves to your ear.', ui: [{ k: 'on', type: 'toggle', on: 'Stop the sound', off: 'Play a sound' }, { k: 'f', type: 'range', label: 'High or low', min: 1, max: 5, step: 1, v: 3 }], box: [[-1.2, 0, -1.1], [2.6, 2.4, 1.1]], xray: { 'Soft cushion': 0.35 },
      start(p, X) { X.w = X.waves([0, 0.85, 0], [0, 1, 0], '#3f8cff', 1.5); X.n = 0; },
      tick(p, X, v, dt) { const s = p.piece('Thin skin').skin; s.position.y = 0.5 + (v.on ? Math.sin(X.t * (14 + v.f * 9)) * 0.045 : 0); X.tone(v.on ? 220 * Math.pow(1.35, v.f - 1) : 0, 0.02); X.n += dt; if (v.on && X.n > 0.62 - v.f * 0.09) { X.n = 0; X.w.send(0.6); } },
      stop(p) { p.piece('Thin skin').skin.position.y = 0.5; }, read: (v) => (v.on ? `${['Very low', 'Low', 'Middle', 'High', 'Very high'][v.f - 1]} sound: the skin shakes <b>${['slowly', 'a bit faster', 'fast', 'faster', 'very fast'][v.f - 1]}</b>.` : 'No sound: the skin is still.') },
    quiz: ['Which part pushes the air?', 'The thin skin', 'The soft cushion', 'The shell'],
  });

  /* ---------- the whole fufu ---------- */
  const TILT = 0.95, CON = [0, 1.62, -1.6], KP = [-3.6, 0, 0.9], WORD = 'bat', o3 = (h, x) => { h.g.add(x.group || x); return x; };
  const ask = (x) => { big(x, '🦇', 130, 150); big(x, '_ a t', 290, 110); big(x, 'Which letter is missing?', 390, 48); x.font = '600 44px Inter, Arial'; x.fillStyle = '#5b6476'; ['•  p', '••  b', '•••  t', '••••  s'].forEach((t, i) => x.fillText(t, 110 + i * 205, 468)); };
  C.part('set', {
    n: 'Set up fufu', tag: 'Put everything together', kit: true, mid: 0, row: 8, view: [0, 0.7, 1],
    what: 'Now you know every part. Set up fufu for four learners, then answer the first question.',
    pieces: [
      P('Console', 'The screen stands in the middle, so everyone can see it.', 'is the big screen', (h) => { const s = scr(hello), c = OFM.fufuConsole({ screenTexture: s.t }), g = h.group(...CON, 'con'); F.own(c.group); g.add(c.group); g.rotation.x = TILT; h.box(1.2, 0.12, 1.5, '#c98f52', 0, 0.06, -2.1); h.box(0.5, 1.5, 0.12, '#c98f52', 0, 0.75, -2.35, { r: [0.25, 0, 0] }); Object.assign(h.g.userData, { s, lights: c.lights }); }),
      P('Keypad', 'It lies on the left. Its cable goes to the console.', 'has arrows, OK and answer keys', (h) => { const k = OFM.keypad(); F.own(k.group); k.group.position.set(...KP); o3(h, k); h.g.userData.k = k; h.g.add(OFM.cable([[-4.2, 0.17, -0.2], [-4.2, 0.08, -0.8], [-3.6, 0.05, -1.3], [-2.9, 0.4, -1.5], [-2.45, 1.3, -1.6]], { r: 0.035 })); }),
      P('Chain of slots', 'Three slots joined side by side.', 'has three places for cubes', (h) => { h.g.userData.l = [0, 1, 2].map((i) => { const c = OFM.slotCup(0.95); F.own(c.group); c.group.position.set(-0.95 + i * 0.95, 0, 1.3); h.g.add(c.group); return c.led; }); }),
      P('Cube a', 'The vowel of the word bat. It goes in the middle slot.', 'goes in the middle slot', (h) => F.cube(h, 'a', 0, null, 1.3)),
      P('Cube t', 'The last letter of the word bat.', 'goes in the last slot', (h) => F.cube(h, 't', 0.95, null, 1.3)),
      P('More cubes', 'The other cubes wait on the right.', 'is waiting to be used', (h) => { [...'bpsdmo'].forEach((s, i) => F.cube(h, s, 2.9 + (i % 3) * 0.85, 0.33, 0.8 + Math.floor(i / 3) * 0.9)); }),
      P('Earphones', 'One pair for each learner, in four colours.', 'lets every learner listen', (h) => { for (let i = 0; i < 4; i++) { const g = new THREE.Group(); h.g.add(g); g.add(OFM.earphones({ x: -5.9, z: 0.0 + i * 0.75, jack: V(KP[0] - 1.17, 0.187, KP[2] - 0.55 + i * 0.36), color: LC[i], n: i + 1 })); } }),
    ],
    demo: { t: 'fufu asks: which letter is missing in bat? Press the answer key with the right number of dots.', ui: [{ k: 'a', type: 'pick', label: 'Answer key', list: ['no key', '•', '••', '•••', '••••'], v: 0 }],
      start(p, X) { p.piece('Console').s.draw(ask); const g = (X.c = X.b.group(0, 0, 0)); F.cube(C.builder(g), 'b', -0.95, null, 1.3); g.visible = false; },
      tick(p, X, v, dt) {
        const k = p.piece('Keypad').k, L = p.piece('Chain of slots').l, C0 = p.piece('Console'), ok = v.a === 2; if (X.was !== v.a) { X.was = v.a; X.h = 1.2; for (let i = 0; i < 4; i++) { k.press('opt' + i, i === v.a - 1 ? 1 : 0); k.light('opt' + i, i === v.a - 1 ? (ok ? '#21c79a' : '#ff9f2e') : null); } C0.s.draw(!v.a ? ask : ok ? (x) => { big(x, '🦇', 150, 180); big(x, 'bat', 340, 150, '#12805f'); big(x, 'Right!', 460, 60); } : (x) => { ask(x); x.fillStyle = 'rgba(248,245,236,.9)'; x.fillRect(0, 225, 840, 300); big(x, 'Try again', 350, 90, '#c9402c'); }); if (v.a) X.pop(); }
        X.c.visible = ok; X.h = Math.max(0, X.h - dt * 3); X.c.position.y = X.h * X.h; L.forEach((m, i) => { const on = i || ok; m.material.emissive.set(on ? '#21c79a' : v.a ? '#ff9f2e' : '#ffc531'); m.material.emissiveIntensity = on ? 0.9 : 0.6 + 0.4 * Math.sin(X.t * 5); }); C0.lights.forEach((m, i) => { m.material.emissive.set(LC[i]); m.material.emissiveIntensity = i ? 0 : 0.9; });
      },
      stop(p) { const k = p.piece('Keypad').k; for (let i = 0; i < 4; i++) { k.press('opt' + i, 0); k.light('opt' + i, null); } p.piece('Console').s.draw(hello); p.piece('Chain of slots').l.concat(p.piece('Console').lights).forEach((m) => { m.material.emissiveIntensity = 0; }); },
      read: (v) => ['Learner 1, it is your turn. Look at the screen.', 'p makes pat. <b>Try again.</b>', '<b>Right!</b> b, a, t makes bat.', 't makes tat. <b>Try again.</b>', 's makes sat. <b>Try again.</b>'][v.a] },
    quiz: ['How many learners can use one fufu together?', 'Up to 4', 'Only 1', '20'],
  });

  C.level({ id: 1, n: 'Start here', t: 'Meet fufu', d: 'Open up the console, the keypad, a cube, a slot and the earphones. Then set up your own fufu.', c: '#2f6bdc', units: (n) => `${n} parts and 1 big build`, foot: 'The insides are drawn large and simple, to show how they work. The real ones look different.', parts: ['console', 'keypad', 'cube', 'slot', 'ear', 'set'], play: '../fufu-sim/index.html' });
})();
