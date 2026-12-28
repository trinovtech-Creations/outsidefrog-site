/* SoCo classroom, Level 3: a stronger AI computer and a robot. The hardware of this level is a plan. */
(function () {
  'use strict';
  const C = window.SoCoClass, P = C.P, PI = Math.PI, V = C.V, STEEL = '#cfd4dc';
  const FONT = (w, s) => `${w} ${s}px Inter, Verdana, sans-serif`;
  const fins = (h, x, y, z, w, d, hh, n, o) => { h.box(w, 0.1, d, '#b8c0cc', x, y + 0.05, z, Object.assign({ m: 'metal' }, o)); for (let i = 0; i < n; i++) h.box(0.05, hh, d, '#b8c0cc', x - w / 2 + 0.05 + (i * (w - 0.1)) / (n - 1), y + 0.1 + hh / 2, z, Object.assign({ m: 'metal' }, o)); };

  C.part('ai3', {
    n: 'AI computer', tag: 'A much stronger brain', gap: 0.55,
    what: 'This computer is strong enough to talk with you, look through two cameras and drive a robot, all at the same time.',
    pieces: [
      P('Black board', 'A bigger board with more copper layers, because more data has to travel.', 'is big and carries everything', (h) => { h.pcb(3.5, 2.3, '#30343f', 0, 0.12, 0); }, { out: [0, 0, 0] }),
      P('Main chip', 'Eight small computers and a strong NPU in one chip. It gets warm when it works hard.', 'gets warm when it works hard', (h) => { h.chip(1.05, 1.05, '#1d1f24', -0.5, 0.24, 0, 'AI PRO', { k: 'chip' }); }, { out: [0, 0.6, 0] }),
      P('Memory', 'More memory for bigger AI models, such as one that writes sentences.', 'holds the AI model while it works', (h) => { h.chip(0.5, 0.7, '#2a2d35', 0.62, 0.24, -0.45, 'RAM'); h.chip(0.5, 0.7, '#2a2d35', 1.3, 0.24, -0.45, 'RAM'); }, { out: [0.6, 0.7, 0] }),
      P('Ports', 'Network, screen (HDMI) and USB. The cables plug in here.', 'has places for big cables', (h) => { h.box(0.62, 0.5, 0.56, STEEL, -1.25, 0.41, 0.95, { m: 'metal' }); h.box(0.44, 0.32, 0.04, '#16181d', -1.25, 0.42, 1.24); h.box(0.6, 0.24, 0.46, STEEL, -0.35, 0.28, 0.98, { m: 'metal' }); h.box(0.44, 0.1, 0.04, '#16181d', -0.35, 0.28, 1.22); h.box(0.56, 0.5, 0.56, STEEL, 0.55, 0.41, 0.95, { m: 'metal' }); h.box(0.4, 0.09, 0.04, '#2f6bdc', 0.55, 0.52, 1.24); h.box(0.4, 0.09, 0.04, '#2f6bdc', 0.55, 0.3, 1.24); }, { out: [0, 0.4, 1.2] }),
      P('Soft heat pad', 'It fills the tiny gap, so the heat can go from the chip into the metal above.', 'is soft and lets the heat through', (h) => { h.box(1.0, 0.06, 1.0, '#ff9fb2', -0.5, 0.335, 0, { m: 'soft' }); }, { out: [0, 1.3, 0] }),
      P('Heatsink', 'Many metal fins. They give the heat to the air, like the fins of a motorbike engine.', 'gives the heat to the air', (h) => { fins(h, -0.5, 0.365, -0.1, 1.5, 1.4, 0.5, 9); }, { out: [0, 2.0, 0] }),
    ],
    demo: {
      t: 'Give the chip more work. Then take the heatsink off and watch the temperature.', view: [0.3, 0.75, 1],
      ui: [{ k: 'w', type: 'range', label: 'Work', min: 0, max: 100, step: 10, v: 60, unit: '%' }, { k: 'off', type: 'toggle', on: 'Put the heatsink back', off: 'Take the heatsink off' }],
      start(p, X) { X.T = 45; X.m = X.meter(1.35, 1.6, -0.6); X.w = [0, 1, 2].map((i) => X.b.ring(0.18, 0.03, '#ff6a00', -0.8 + i * 0.35, 1, 0, { em: '#ff6a00', ei: 0.6, op: 0.6, r: [PI / 2, 0, 0] })); },
      tick(p, X, v, dt) { const goal = 32 + v.w * (v.off ? 0.75 : 0.32); X.T += (goal - X.T) * Math.min(1, dt * 0.9); const T = X.T, hot = Math.max(0, (T - 40) / 60); p.pcs.forEach((q) => { if (q.n === 'Heatsink' || q.n === 'Soft heat pad') q.g.visible = !v.off; }); const c = p.piece('Main chip').chip.material; c.emissive.set('#ff2a00'); c.emissiveIntensity = hot * 1.1; X.m.set((T - 20) / 90, Math.round(T) + '°C'); X.w.forEach((r, i) => { const u = (X.t * 0.6 + i / 3) % 1; r.position.y = 0.95 + u * 1.1; r.material.opacity = (1 - u) * Math.min(0.9, hot * 1.6); }); },
      read: (v, X) => { const T = X ? X.T : 45; return T > 85 ? '<b>Too hot!</b> A real chip now slows down to protect itself.' : T > 65 ? 'Warm. The fins have a lot to do.' : 'The chip feels <b>fine</b>.'; },
    },
    quiz: ['What is the heatsink for?', 'It carries heat away from the chip', 'It makes the chip heavier', 'It catches the Wi-Fi'],
  });

  const camera = (h, x) => { h.box(0.95, 0.85, 0.3, '#23262d', x, 0.85, 0); h.rod(0.3, 0.32, 0.2, '#30343d', x, 0.85, 0.24, { r: [PI / 2, 0, 0] }); h.put(new THREE.SphereGeometry(0.24, 30, 16), '#5aa9ff', x, 0.85, 0.3, { m: 'gloss' }).scale.z = 0.5; };
  C.part('stereo', {
    n: 'Two cameras', tag: 'Sees how far away', gap: 0.7, view: [0.35, 0.45, 1],
    what: 'Close one eye, then the other. Near things jump, far things hardly move. Two cameras use this trick to measure distance.',
    pieces: [
      P('Strong bar', 'It keeps the two cameras at exactly the same distance from each other. If it bends, the measurement is wrong.', 'keeps the cameras apart and still', (h) => { h.box(3.6, 0.16, 0.7, '#8f96a3', 0, 0.3, 0, { m: 'metal' }); h.box(3.6, 1.0, 0.1, '#8f96a3', 0, 0.8, -0.3, { m: 'metal' }); h.box(1.0, 0.24, 1.2, '#5b6476', 0, 0.12, 0); }, { out: [0, 0, 0] }),
      P('Left camera', 'It sees the world from the left.', 'sees from the left', (h) => camera(h, -1.15), { out: [-0.5, 0, 1.4] }),
      P('Right camera', 'It sees the same thing from the right, a little shifted.', 'sees from the right', (h) => camera(h, 1.15), { out: [0.5, 0, 1.4] }),
      P('Together chip', 'It makes both cameras take their picture at the same moment.', 'makes both take the picture together', (h) => { h.pcb(0.7, 0.56, '#1c8a4e', 0, 0.42, 0.02); h.chip(0.3, 0.26, '#1d1f24', 0, 0.52, 0.02, null, { two: true }); }, { out: [0, 1.3, 0.3] }),
      P('Front cover', 'It protects the cameras and has two round windows.', 'has two round windows', (h) => { const m = h.plate(3.6, 1.05, 0.08, '#f3f1ea', 0, 0.86, 0.4, [{ x: -1.15, z: 0, R: 0.33 }, { x: 1.15, z: 0, R: 0.33 }], { cr: 0.2 }); m.rotation.x = PI / 2; }, { out: [0, 0, 2.7] }),
    ],
    demo: {
      t: 'Move the ball. Look at the two pictures: when the ball is near, it jumps a lot from one picture to the other.', view: [0.75, 0.85, 0.7],
      ui: [{ k: 'd', type: 'range', label: 'Distance to the ball', min: 40, max: 200, step: 10, v: 80, unit: ' cm' }],
      start(p, X) { X.s = X.screen(3.4, 1.35, 0, 2.35, -0.5, 680, 270); X.ball = X.b.ball(0.34, '#ff6f59', 0, 0.85, 3); X.l = [-1.15, 1.15].map(() => { const g = new THREE.BufferGeometry().setFromPoints([V(), V()]), l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#ffd21f' })); X._g.add(l); return l; }); X.was = -1; },
      tick(p, X, v) { if (v.d === X.was) return; X.was = v.d; const z = 0.6 + v.d * 0.021; X.ball.position.z = z; X.l.forEach((l, i) => { l.geometry.setFromPoints([V(i ? 1.15 : -1.15, 0.85, 0.35), V(0, 0.85, z)]); }); const s = 4800 / v.d, r = 2100 / v.d + 5; X.s.draw((c, W, H) => { c.fillStyle = '#0d1b2a'; c.fillRect(0, 0, W, H); [0, 1].forEach((i) => { const x0 = 12 + i * 334; c.save(); c.beginPath(); c.rect(x0, 46, 322, H - 58); c.clip(); c.fillStyle = '#8fc7f5'; c.fillRect(x0, 46, 322, H); c.fillStyle = '#c98f52'; c.fillRect(x0, 200, 322, 80); c.fillStyle = '#ff5a3d'; c.beginPath(); c.arc(x0 + 161 + (i ? -s : s), 150, r, 0, 7); c.fill(); c.strokeStyle = '#1d2433'; c.setLineDash([8, 8]); c.lineWidth = 2; c.beginPath(); c.moveTo(x0 + 161, 46); c.lineTo(x0 + 161, H); c.stroke(); c.restore(); c.fillStyle = '#fff'; c.font = FONT(700, 24); c.textAlign = 'center'; c.fillText(i ? 'right camera' : 'left camera', x0 + 161, 32); }); }); },
      read: (v) => `The ball jumps <b>${Math.round(9600 / v.d)}</b> pixels → about <b>${v.d} cm</b> away`,
    },
    quiz: ['The ball jumps a lot between the two pictures. Where is it?', 'Near', 'Far away', 'Behind the camera'],
  });

  C.part('micarray', {
    n: 'Ring of microphones', tag: 'Hears where you are', gap: 0.66,
    what: 'Four microphones in a ring. The one nearest to you hears you a tiny moment earlier. That is how it knows where you stand.',
    pieces: [
      P('Round board', 'It holds everything in a circle.', 'holds everything in a circle', (h) => { h.cyl(1.5, 1.5, 0.1, '#1d3b73', 0, 0.1, 0); h.ring(1.42, 0.02, '#e8c660', 0, 0.155, 0, { r: [PI / 2, 0, 0], m: 'metal' }); h.ring(0.62, 0.015, '#5f86cf', 0, 0.155, 0, { r: [PI / 2, 0, 0] }); }, { out: [0, 0, 0] }),
      P('Four microphones', 'Four small ears, all the same distance apart.', 'is four small ears', (h) => { h.g.userData.m = [0, 1, 2, 3].map((i) => { const a = (i / 4) * PI * 2, m = h.box(0.3, 0.14, 0.3, STEEL, Math.cos(a) * 0.92, 0.22, Math.sin(a) * 0.92, { m: 'metal' }); h.cyl(0.05, 0.05, 0.02, '#16181d', Math.cos(a) * 0.92, 0.295, Math.sin(a) * 0.92); return m; }); }),
      P('Clock chip', 'It compares the four sounds and finds the tiny time differences.', 'compares the four sounds', (h) => { h.chip(0.55, 0.55, '#1d1f24', 0, 0.24, 0, 'TIME'); }, { out: [0, 1.3, 0] }),
      P('Ring of lights', 'The light nearest to your voice comes on, so you know it heard you.', 'shows where the voice comes from', (h) => { h.g.userData.l = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * PI * 2; return h.box(0.15, 0.08, 0.15, '#33496b', Math.cos(a) * 1.28, 0.2, Math.sin(a) * 1.28, { em: '#3f8cff', ei: 0 }); }); }, { out: [0, 1.9, 0] }),
      P('Cover with holes', 'It protects the ring. The holes let the sound in.', 'protects the ring and has holes', (h) => { const H = [0, 1, 2, 3].map((i) => ({ x: Math.cos((i / 4) * PI * 2) * 0.92, z: Math.sin((i / 4) * PI * 2) * 0.92, R: 0.09 })); h.plate(0, 0, 0.07, '#23262d', 0, 0.4, 0, H, { R: 1.12 }); h.tube(1.55, 1.42, 0.38, '#23262d', 0, 0.22, 0); }, { out: [0, 2.6, 0] }),
    ],
    demo: {
      t: 'Move the voice round the ring. Watch which light comes on.', hide: ['Cover with holes'], view: [0, 1.3, 1],
      ui: [{ k: 'a', type: 'range', label: 'Direction of the voice', min: 0, max: 355, step: 5, v: 40, unit: '°' }],
      start(p, X) { X.who = X.b.group(0, 0, 0); X.b.ball(0.24, '#ffc531', 0, 0.45, 0, { in: X.who }); X.b.box(0.1, 0.4, 0.1, '#ffc531', 0, 0.15, 0, { in: X.who }); X.r = [0, 1, 2].map(() => X.b.ring(1, 0.022, '#ff6f59', 0, 0.45, 0, { r: [PI / 2, 0, 0], op: 0.7, em: '#ff6f59' })); X.r.forEach((m) => { m.castShadow = m.receiveShadow = false; }); },
      tick(p, X, v) { const a = (v.a / 180) * PI, x = Math.cos(a) * 2.7, z = Math.sin(a) * 2.7; X.who.position.set(x, 0, z); X.r.forEach((r, i) => { const u = (X.t * 0.5 + i / 3) % 1; r.position.set(x, 0.45, z); r.scale.setScalar(0.3 + u * 2.6); r.material.opacity = 0.75 * (1 - u); }); p.piece('Ring of lights').l.forEach((m, i) => { const d = Math.abs(Math.atan2(Math.sin((i / 16) * PI * 2 - a), Math.cos((i / 16) * PI * 2 - a))); m.material.emissiveIntensity = d < 0.22 ? 2 : d < 0.62 ? 0.7 : 0; }); },
      read: (v) => { const n = Math.round(v.a / 90) % 4, far = (n + 2) % 4, dt = Math.abs(Math.cos(((v.a - n * 90) / 180) * PI)) * 0.06 / 343 * 1e6; return `Ear ${n + 1} hears it first. Ear ${far + 1} hears it about <b>${Math.round(dt)} millionths</b> of a second later.`; },
    },
    quiz: ['How does it know where the voice comes from?', 'One microphone hears it a tiny bit earlier', 'It sees your face', 'It asks you'],
  });

  C.part('lidar', {
    n: 'Lidar', tag: 'Draws a map with light', gap: 0.62,
    what: 'A lidar turns round and round and measures the distance in every direction with laser light. From all these points the robot draws a map of the room.',
    pieces: [
      P('Base with motor', 'It stands still. The motor inside turns the top.', 'stands still and has a motor', (h) => { h.cyl(1.25, 1.32, 0.42, '#23262d', 0, 0.22, 0); h.cyl(0.24, 0.24, 0.2, STEEL, 0, 0.5, 0, { m: 'metal' }); h.box(0.6, 0.26, 0.3, '#30343d', 0, 0.16, -1.3); }, { out: [0, 0, 0] }),
      P('Turning plate', 'It carries the laser and the light sensor round and round.', 'goes round and round', (h) => { h.cyl(1.05, 1.05, 0.12, '#5b6476', 0, 0.64, 0, { k: 'a' }); h.g.userData.s = h.pcb(1.1, 0.8, '#1c8a4e', 0, 0.73, 0.1, { t: 0.05 }); }),
      P('Laser', 'It sends out very short flashes of invisible light.', 'sends out flashes of light', (h) => { h.box(0.44, 0.44, 0.7, '#e5383b', -0.4, 0.98, 0.15); h.rod(0.13, 0.13, 0.12, '#16181d', -0.4, 0.98, 0.55, { r: [PI / 2, 0, 0] }); }, { out: [-0.8, 1.2, 0] }),
      P('Light catcher', 'It sees the flash come back from the wall and measures the distance.', 'sees the flash come back', (h) => { h.box(0.56, 0.56, 0.6, '#30343d', 0.35, 1.02, 0.12); h.put(new THREE.SphereGeometry(0.22, 24, 14), '#7fd0ff', 0.35, 1.02, 0.42, { m: 'gloss' }).scale.z = 0.5; }, { out: [0.8, 1.2, 0] }),
      P('Cap', 'It protects the turning parts. The laser looks out through the opening.', 'covers the turning parts', (h) => { h.cyl(1.05, 1.05, 0.2, '#23262d', 0, 1.46, 0); h.put(new THREE.CylinderGeometry(1.05, 1.05, 0.7, 40, 1, true, PI * 0.3, PI * 1.4), '#23262d', 0, 1.02, 0, { two: true }); }, { out: [0, 2.3, 0] }),
    ],
    demo: {
      t: 'Start it. Every red dot is one measurement. After one turn you can see the walls and the box in the room.', box: [[-3.4, 0, -2.4], [3.4, 1.7, 2.9]], view: [0, 1.35, 1],
      ui: [{ k: 'on', type: 'toggle', on: 'Stop', off: 'Start the lidar', v: 1 }, { k: 'box', type: 'toggle', on: 'Take the box away', off: 'Put a box in the room' }],
      start(p, X) { X.a = 0; X.N = 180; X.wall = [[0, -2.3, 6.4, 0.1], [0, 2.8, 6.4, 0.1], [-3.2, 0.25, 0.1, 5.1], [3.2, 0.25, 0.1, 5.1]].map((w) => X.B.box(w[2], 0.35, w[3], '#cdb892', w[0], 0.18, w[1])); X.bx = X.B.box(0.9, 0.7, 0.8, '#ff8f7d', 2.1, 0.36, 1.3); const g = new THREE.SphereGeometry(0.055, 8, 6), m = new THREE.MeshBasicMaterial({ color: '#ff2d2d' }); X.dots = Array.from({ length: X.N }, () => { const o = new THREE.Mesh(g, m); o.visible = false; X.fix.add(o); return o; }); X.ray = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(), V()]), new THREE.LineBasicMaterial({ color: '#ff2d2d' })); X.fix.add(X.ray); X.i = -1; },
      tick(p, X, v, dt) {
        X.bx.visible = !!v.box; X.ray.visible = !!v.on; if (!v.on) return; X.a += dt * 3.2;
        const hit = (a) => { const dx = Math.sin(a), dz = Math.cos(a); let t = Math.min(dx > 0 ? 3.15 / dx : dx < 0 ? -3.15 / dx : 99, dz > 0 ? 2.75 / dz : dz < 0 ? -2.25 / dz : 99); if (v.box) { const x0 = 1.65, x1 = 2.55, z0 = 0.9, z1 = 1.7, tx = [x0 / dx, x1 / dx].sort((q, w) => q - w), tz = [z0 / dz, z1 / dz].sort((q, w) => q - w), n = Math.max(tx[0], tz[0]), f = Math.min(tx[1], tz[1]); if (n > 0 && n < f) t = Math.min(t, n); } return [dx * t, dz * t]; };
        const i = Math.floor(((X.a % (PI * 2)) / (PI * 2)) * X.N); while (X.i !== i) { X.i = (X.i + 1) % X.N; const q = hit((X.i / X.N) * PI * 2), d = X.dots[X.i]; d.visible = true; d.position.set(q[0], 0.42, q[1]); } const q = hit(X.a); X.ray.geometry.setFromPoints([V(0, 0.98, 0), V(q[0], 0.42, q[1])]); ['Turning plate', 'Laser', 'Light catcher', 'Cap'].forEach((n) => { p.pcs.find((z) => z.n === n).g.rotation.y = X.a; });
      },
      read: (v) => (v.box ? 'The dots show a <b>box</b>. The robot will drive round it.' : 'The dots show the <b>four walls</b> of the room.'),
    },
    quiz: ['How does a robot get a map from the lidar?', 'It measures the distance in every direction', 'It downloads the map', 'It hears the walls'],
  });

  C.part('wheel', {
    n: 'Wheel motor that counts', tag: 'Knows how far it went', axis: 'x', gap: 0.8,
    what: 'This motor counts its own turns. So the robot knows how far each wheel has rolled, and can drive straight.',
    pieces: [
      P('Motor', 'It spins very fast, but it is weak.', 'spins fast but is weak', (h) => { h.cyl(0.5, 0.5, 1.1, STEEL, -0.7, 0.85, 0, { r: [0, 0, PI / 2], m: 'metal' }); h.box(1.0, 0.36, 0.7, '#5b6476', -0.7, 0.18, 0); h.rod(0.06, 0.06, 2.1, '#dfe3ea', -0.9, 0.85, 0, { r: [0, 0, PI / 2], m: 'metal' }); }, { out: [0, 0, 0] }),
      P('Magnet disc', 'It sits on the back of the motor and turns with it.', 'is a magnet that turns with the motor', (h) => { const d = h.group(-1.5, 0.85, 0, 'd'); for (let i = 0; i < 8; i++) h.put(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 6, 1, false, (i * PI) / 4, PI / 4), i % 2 ? '#e5383b' : '#3f6fd8', 0, 0, 0, { r: [0, 0, PI / 2], in: d, two: true }); }, { out: [-0.8, 0, 0] }),
      P('Counting board', 'A sensor on it feels each magnet that goes past, and counts: 1, 2, 3 …', 'counts the magnets that go past', (h) => { h.box(0.08, 1.0, 1.0, '#1c8a4e', -1.75, 0.85, 0); h.box(0.1, 0.2, 0.2, '#1d1f24', -1.68, 1.2, 0, { em: '#5df08c', ei: 0, k: 's' }); h.box(0.2, 0.18, 0.4, '#f3f1ea', -1.88, 0.55, 0); }, { out: [-1.7, 0, 0] }),
      P('Gearbox', 'Its gears make the wheel slower, but much stronger.', 'makes it slower but stronger', (h) => { h.cyl(0.56, 0.56, 0.5, '#d9a441', 0.12, 0.85, 0, { r: [0, 0, PI / 2], m: 'metal' }); h.rod(0.09, 0.09, 0.7, '#dfe3ea', 0.6, 0.85, 0, { r: [0, 0, PI / 2], m: 'metal' }); }, { out: [0.9, 0, 0] }),
      P('Wheel', 'Rubber outside, so it does not slip.', 'has rubber and rolls', (h) => { const w = h.group(0.85, 0.85, 0, 'w'); h.tube(0.84, 0.6, 0.42, '#23262d', 0, 0, 0, { r: [0, 0, PI / 2], in: w }); h.cyl(0.62, 0.62, 0.3, '#ffc531', 0, 0, 0, { r: [0, 0, PI / 2], in: w }); for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; h.rod(0.12, 0.12, 0.32, '#23262d', 0, Math.cos(a) * 0.36, Math.sin(a) * 0.36, { r: [0, 0, PI / 2], in: w }); } h.box(0.44, 0.24, 0.07, '#ff6f59', 0, 0.72, 0, { in: w }); }, { out: [1.7, 0, 0] }),
    ],
    demo: {
      t: 'Choose how many turns the wheel should make. The board counts the magnets and stops the motor at the right moment.', view: [0.6, 0.6, 1],
      ui: [{ k: 'n', type: 'pick', label: 'Turns of the wheel', list: ['1 turn', '2 turns', '3 turns'], v: 0 }, { k: 'go', type: 'btn', label: 'Start', val: 1 }],
      start(p, X) { X.a = 0; X.goal = 0; X.c = 0; X.m = X.meter(-0.6, 2.35, -0.5); },
      tick(p, X, v, dt) { if (v.go) { v.go = 0; X.a = 0; X.goal = (v.n + 1) * PI * 2; } if (X.a < X.goal) X.a = Math.min(X.goal, X.a + dt * 3); X.c = Math.floor((X.a / (PI * 2)) * 160 + 1e-6); X.max = X.goal ? (X.goal / (PI * 2)) * 160 : 160; p.piece('Wheel').w.rotation.x = X.a; p.piece('Magnet disc').d.rotation.x = X.a * 6; p.piece('Counting board').s.material.emissiveIntensity = X.a < X.goal && Math.sin(X.a * 24) > 0 ? 1.6 : 0; X.m.set(X.c / X.max, X.c + ''); },
      read: (v, X) => { const c = X ? X.c : 0; return `Count: <b>${c}</b> → the wheel rolled <b>${Math.round((c / 160) * 20)} cm</b>`; },
    },
    quiz: ['Why does the motor count its turns?', 'So the robot knows how far it has rolled', 'So the wheel gets warm', 'So it uses more battery'],
  });

  /* ---------- the robot ---------- */
  C.part('kit3', {
    n: 'Build the robot', tag: 'It sees, thinks and drives', kit: true, mid: 0, view: [0.5, 0.75, 1],
    what: 'Two brains in one robot. The AI computer sees and plans the way. The SoCo Controller drives the wheels. Build it, then send it round the table.',
    pieces: [
      P('Robot floor', 'A strong plate. Everything is fixed to it.', 'carries the whole robot', (h) => { h.plate(2.5, 1.7, 0.1, '#ffc531', 0, 0.42, 0, [{ x: -0.3, z: 0.76, w: 0.95, d: 0.2 }, { x: -0.3, z: -0.76, w: 0.95, d: 0.2 }], { cr: 0.25 }); for (const x of [-0.95, 0.95]) for (const z of [-0.55, 0.55]) h.rod(0.05, 0.05, 0.78, STEEL, x, 0.85, z, { m: 'metal' }); h.plate(2.3, 1.4, 0.08, '#f3f1ea', 0, 1.26, 0, [], { cr: 0.2 }); }),
      P('Two wheel motors', 'Left and right. They count their turns.', 'moves the robot and counts', (h) => { h.g.userData.w = [-1, 1].map((e) => { h.cyl(0.14, 0.14, 0.5, STEEL, -0.3, 0.3, e * 0.5, { r: [PI / 2, 0, 0], m: 'metal' }); const w = h.group(-0.3, 0.36, e * 0.86); h.tube(0.36, 0.24, 0.18, '#23262d', 0, 0, 0, { r: [PI / 2, 0, 0], in: w }); h.cyl(0.25, 0.25, 0.14, '#ff6f59', 0, 0, 0, { r: [PI / 2, 0, 0], in: w }); h.box(0.42, 0.08, 0.16, '#ffffff', 0, 0, e * 0.02, { in: w }); return w; }); }),
      P('Front roller', 'A small ball that rolls in every direction, so the robot can turn.', 'is a ball that rolls everywhere', (h) => { h.cyl(0.2, 0.2, 0.14, STEEL, 0.9, 0.31, 0, { m: 'metal' }); h.ball(0.17, '#8f96a3', 0.9, 0.18, 0, { m: 'metal' }); }),
      P('Battery', 'It gives power, so no cable holds the robot back.', 'gives power without a cable', (h) => { h.box(0.9, 0.34, 0.66, '#3f8cff', -0.62, 0.65, 0); h.text('BATTERY', 0.76, 0.24, -0.62, 0.825, 0); }),
      P('SoCo Controller', 'The brain that acts: it drives the two motors.', 'drives the two motors', (h) => { h.box(0.95, 0.2, 0.62, '#f8f6f0', 0.45, 0.58, 0); h.box(0.4, 0.02, 0.34, '#10131a', 0.28, 0.685, 0); h.text('SoCo', 0.34, 0.2, 0.28, 0.7, 0, { fg: '#5df08c' }); h.cyl(0.09, 0.09, 0.05, '#262a33', 0.72, 0.69, 0); }),
      P('AI computer', 'The brain that sees and plans.', 'sees and plans the way', (h) => { h.pcb(1.2, 0.95, '#30343f', -0.42, 1.35, 0); fins(h, -0.42, 1.39, 0, 0.56, 0.6, 0.2, 6); }),
      P('Two cameras', 'The eyes at the front.', 'looks forward with two eyes', (h) => { h.box(0.2, 0.34, 1.05, '#23262d', 1.0, 1.52, 0); for (const e of [-1, 1]) { h.rod(0.12, 0.12, 0.1, '#30343d', 1.13, 1.54, e * 0.33, { r: [0, 0, PI / 2] }); h.ball(0.09, '#5aa9ff', 1.16, 1.54, e * 0.33, { m: 'gloss' }); } }),
      P('Lidar', 'It turns and measures all round the robot.', 'turns and measures all round', (h) => { h.cyl(0.32, 0.34, 0.14, '#23262d', 0.42, 1.38, 0); const t = h.group(0.42, 1.58, 0, 't'); h.cyl(0.28, 0.28, 0.24, '#30343d', 0, 0, 0, { in: t }); h.box(0.06, 0.12, 0.3, '#e5383b', 0.26, 0, 0, { in: t }); }),
      P('LINK cable', 'It joins the two brains.', 'joins the two brains', (h) => { h.wire([[-0.85, 1.4, 0.44], [-0.9, 1.36, 0.8], [-0.3, 0.98, 0.82], [0.3, 0.72, 0.6], [0.45, 0.62, 0.34]], 0.04, '#7c5cff'); h.box(0.16, 0.1, 0.12, '#7c5cff', -0.85, 1.42, 0.44); h.box(0.14, 0.12, 0.1, '#7c5cff', 0.45, 0.6, 0.33); }),
    ],
    demo: {
      t: 'You built a robot! Send it round the table. Then put a box in its way and see what the two brains do.', box: [[-4.1, 0, -2.2], [4.1, 1.8, 4.2]], view: [0, 1.0, 1],
      ui: [{ k: 'go', type: 'toggle', on: 'Stop the robot', off: 'Start the robot' }, { k: 'box', type: 'toggle', on: 'Take the box away', off: 'Put a box in the way' }],
      start(p, X) { X.u = -PI / 2; X.bump = 0; X.sp = 0; X.bx = X.B.box(0.8, 0.8, 0.8, '#ff8f7d', 0, 0.42, 3.05); X.at = (u) => { const b = X.bump * Math.exp(-(Math.atan2(Math.sin(u - PI / 2), Math.cos(u - PI / 2)) ** 2) / 0.32); return [Math.cos(u) * (2.7 - 0), 1.05 + Math.sin(u) * 2.0 - b * 1.75]; }; X.arc = null; X.path = Array.from({ length: 70 }, () => { const m = X.B.cyl(0.04, 0.04, 0.02, '#ffffff', 0, 0.03, 0); m.castShadow = false; return m; }); X.pb = -1; },
      tick(p, X, v, dt) {
        X.bx.visible = !!v.box; X.bump += ((v.box ? 1 : 0) - X.bump) * Math.min(1, dt * 3); X.sp += ((v.go ? 1 : 0) - X.sp) * Math.min(1, dt * 3);
        if (Math.abs(X.bump - X.pb) > 0.004) { X.pb = X.bump; X.path.forEach((m, i) => { const q = X.at((i / 70) * PI * 2); m.position.set(q[0], 0.03, q[1]); }); }
        const e = 0.01, a = X.at(X.u), b = X.at(X.u + e), L = Math.hypot(b[0] - a[0], b[1] - a[1]) / e, v0 = X.sp * 1.25; X.u += (v0 * dt) / L; const yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]); p.root.position.set(a[0], 0, a[1]); p.root.rotation.y = yaw; p.piece('Two wheel motors').w.forEach((w) => (w.rotation.z -= (v0 * dt) / 0.36)); p.piece('Lidar').t.rotation.y += dt * 7;
      },
      read: (v) => (!v.go ? 'The robot waits for you.' : v.box ? 'The lidar sees the box → the AI computer plans a <b>new way</b> → the Controller steers.' : 'The AI computer says where, the Controller turns the wheels.'),
    },
    quiz: ['There is a box in the way. What happens first?', 'The lidar and the cameras see it', 'The wheels fall off', 'The battery charges'],
  });

  C.level({ id: 3, n: 'Level 3', t: 'A robot that thinks', d: 'Two eyes, a ring of ears, a laser that draws maps, and a computer strong enough to put it all together.', c: '#21a883', plan: true, parts: ['ai3', 'stereo', 'micarray', 'lidar', 'wheel', 'kit3'] });
})();
