/* Lidar */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, PI = Math.PI;
  /* The head, in millimetres, as in kit/cad/lidar.py: x to the right, z to the viewer when the head stands at 0. The beam is UP above the desk. The laser is turned by 10 degrees towards the lens, so the spot of a near wall
     falls on one end of the chip and the spot of a far wall on the other end. That place is what a small lidar measures, not the time */
  const UP = 46, LASER = [-22.2, 19.5], LENS = [17.2, 19.8], CHIP = 5.2, HALF = 5.3, LEAN = (10 * PI) / 180, K = 200, TURNS = ['Turning plate', 'Light catcher', 'Chip board', 'Laser', 'Cap', 'Ball bearing'];
  const ROUND = 'The head turns and measures. Every red dot is one measurement, and all the dots together make the map on the screen. Can you find the door? Real laser light is invisible. Here we paint it red.';
  const INSIDE = 'The laser makes a small spot of light. The lens throws a picture of this spot onto the chip. When the thing is nearer or farther away, the spot falls on another place of the chip. That place tells the distance.';
  const rot = (a, x, z) => [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)];
  /* the room: walls from corner to corner. The back wall has a door, the front is open */
  const X0 = -108, X1 = 212, Z0 = -98, Z1 = 88, DOOR = [-74, -26], WALLS = [[X0, Z1, X0, Z0], [X0, Z0, DOOR[0], Z0], [DOOR[1], Z0, X1, Z0], [X1, Z0, X1, Z1]], THING = [36, 40, 62], ROOM = [[[-108, 0, -104], [208, 128, 56]], [-0.12, 0.9, 1]], CLOSE = [[[-54, 0, -80], [182, 96, 44]], [-0.42, 1.12, 1]];
  /* how far the light flies from o in the direction d until it meets something */
  function meet(o, d, kind, at) {
    let t = 1e9, on = ''; const wall = (a, b, c, e, n) => { const x = c - a, z = e - b, q = d[0] * z - d[1] * x; if (Math.abs(q) < 1e-9) return; const u = ((a - o[0]) * z - (b - o[1]) * x) / q, s = ((a - o[0]) * d[1] - (b - o[1]) * d[0]) / q; if (u > 0 && u < t && s >= 0 && s <= 1) { t = u; on = n; } };
    WALLS.forEach((w) => wall(...w, 'wall'));
    if (kind === 0) { const a = at, b = at + THING[0]; [[a, -24, a, 24], [a, 24, b, 24], [b, 24, b, -24], [b, -24, a, -24]].forEach((w) => wall(...w, 'thing')); }
    if (kind === 1) { const r = 20.6, x = o[0] - at - r, z = o[1], b = x * d[0] + z * d[1], q = b * b - (x * x + z * z - r * r); if (q > 0 && -b - Math.sqrt(q) > 0 && -b - Math.sqrt(q) < t) { t = -b - Math.sqrt(q); on = 'thing'; } }
    return on ? [o[0] + d[0] * t, o[1] + d[1] * t, on] : null;
  }
  const fire = (a, kind, at) => meet(rot(a, ...LASER), rot(a, Math.sin(LEAN), Math.cos(LEAN)), kind, at);
  const font = (c, n, w) => { c.font = `${w || 700} ${n}px Inter, Verdana, sans-serif`; };

  /* the map on the screen: the room from above, as the lidar knows it */
  function map(X, v) {
    const c = X.map.image.getContext('2d'), k = 2.12, x = (a) => 400 + (a - 52) * k, y = (a) => 286 + (a + 5) * k; c.fillStyle = '#0d1624'; c.fillRect(0, 0, 800, 512); c.lineWidth = 1.5; c.strokeStyle = 'rgba(140,170,210,.2)'; for (let r = 50; r <= 250; r += 50) { c.beginPath(); c.arc(x(0), y(0), r * k, 0, 7); c.stroke(); }
    if (v.c === 0 && X.hit) { c.strokeStyle = 'rgba(255,80,60,.85)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x(0), y(0)); c.lineTo(x(X.hit[0]), y(X.hit[1])); c.stroke(); }
    c.fillStyle = '#e8590c'; c.beginPath(); c.arc(x(0), y(0), 35 * k * 0.55, 0, 7); c.fill(); c.fillStyle = '#ff5a48'; X.dots.forEach((q) => { if (!q) return; c.beginPath(); c.arc(x(q[0]), y(q[1]), 5, 0, 7); c.fill(); });
    font(c, 30); c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#ffffff'; c.fillText('Map', 24, 34); font(c, 24, 600); c.textAlign = 'right'; c.fillStyle = '#9fb4d0'; c.fillText(`${X.n} dots`, 776, 34); X.map.needsUpdate = true;
  }
  /* the row of light cells, large: the spot and the distance that follows from its place */
  function cells(X) {
    const c = X.map.image.getContext('2d'), N = 32, w = 23, x0 = (800 - N * w) / 2, at = X.hit ? (HALF - X.off) / (2 * HALF) * N : -9; c.fillStyle = '#0d1624'; c.fillRect(0, 0, 800, 512); c.textBaseline = 'middle'; c.textAlign = 'left'; font(c, 32); c.fillStyle = '#ffffff'; c.fillText('What the chip sees', 24, 40);
    for (let i = 0; i < N; i++) { const l = Math.exp(-(((i + 0.5 - at) / 1.25) ** 2)); c.fillStyle = `rgb(${Math.round(38 + 217 * l)},${Math.round(52 + 110 * l * l)},${Math.round(78 + 20 * l)})`; C.rr(c, x0 + i * w + 1.5, 250 - 120 * l, w - 3, 70 + 120 * l, 5); c.fill(); }
    font(c, 28, 600); c.fillStyle = '#9fb4d0'; c.fillText('near', x0, 356); c.textAlign = 'right'; c.fillText('far', 800 - x0, 356); c.textAlign = 'center'; font(c, 64); c.fillStyle = '#ffd166'; c.fillText(X.hit ? `${(Math.hypot(X.hit[0], X.hit[1]) / 10).toFixed(1)} cm` : 'no light', 400, 436); X.map.needsUpdate = true;
  }

  C.part('lidar', {
    n: 'Lidar', tag: 'Draws a map with light', model: 'lidar', view: [-0.45, 0.55, 1], focus: [[-62, 0, -36], [46, 55, 40]], size: '10 cm long, 7 cm wide and less than 6 cm high',
    what: 'A lidar turns round and round and measures the distance in every direction with laser light. From all these points the robot draws a map of the room.',
    pieces: [
      P('Lower board', 'It feeds the motor and talks to the robot. The coil in the middle sends power up to the turning head, without any wire.', 'sends power to the head without a wire', { out: [0, 0, 0] }),
      P('Base with motor', 'It stands still. The motor turns the head with a rubber belt. The ring of small teeth is a ruler: it tells the head how far it has turned.', 'holds the motor', { out: [0, 30, 0] }),
      P('Ball bearing', 'Two steel rings with balls between them. One ring stands still, the other one turns, almost without rubbing.', 'has balls inside, so that the head turns easily', { out: [0, 49, 0] }),
      P('Turning plate', 'It carries everything that turns. A second coil on its lower side catches the power for the head.', 'carries everything that turns', { out: [0, 70, 0] }),
      P('Rubber belt', 'It joins the small wheel of the motor with the big wheel of the head. The motor turns four times, the head turns once.', 'goes round both wheels', { out: [0, 90, 0] }),
      P('Light catcher', 'Its lens makes a small picture of the light spot on the chip behind it.', 'has the big dark lens', { out: [68, 14, 0] }),
      P('Chip board', 'It has one single row of light cells. The place of the light spot in this row tells how far away the wall is.', 'has one row of light cells', { out: [70, 40, 0] }),
      P('Laser', 'It sends out very short flashes of light that we cannot see. The light is weak, so it is safe for your eyes.', 'sends out the light', { out: [-62, 4, 8] }),
      P('Cap', 'It keeps out dust and other light. One window lets the laser light out, the other one lets it back in.', 'has two windows for the light', { out: [-74, 40, 0] }),
    ],
    demo: {
      get t() { const q = window.socoClass && window.socoClass.S; return q && q.phase === 'work' && q.vals && q.vals.c === 2 ? INSIDE : ROUND; }, // the text in the speech bubble goes with the view
      ui: [{ k: 'd', type: 'range', label: 'How far away is it?', min: 9.5, max: 17, step: 0.5, v: 12, unit: ' cm' }, { k: 'th', type: 'pick', label: 'In the room', list: ['A box', 'A plant', 'A toy car'], v: 0 }, { k: 'c', type: 'pick', label: 'Show', list: ['Slowly', 'Real speed', 'Inside'], v: 0 }],
      box: ROOM[0], view: ROOM[1], lift: 0.01, // lift: the baked shadow, which has the loose cable in it, stays away
      start(p, X) {
        const B = X.B, wall = (x0, z0, x1, z1, g) => B.box(Math.abs(x1 - x0) + 4, 54, Math.abs(z1 - z0) + 4, '#f1e4cd', (x0 + x1) / 2, 27, (z0 + z1) / 2, { m: 'soft', e: 0.8, in: g }); X.a = 0; X.d = 120; X.c = -1; X.pic = 0;
        p.h('Lower board', 'cable').show(false); p.h('Lower board', 'power').light('#4dff7a', 1.6);
        // the room
        X.room = B.group(0, 0, 0); X.right = B.group(0, 0, 0); wall(X0 - 2, Z0 - 2, X0 - 2, Z1, X.room); wall(X0 - 2, Z0 - 2, DOOR[0], Z0 - 2, X.room); wall(DOOR[1], Z0 - 2, X1, Z0 - 2, X.room); wall(X1 + 2, Z0 - 2, X1 + 2, Z1, X.right);
        DOOR.forEach((x, i) => B.box(5, 58, 7, '#b5793f', x + (i ? -1 : 1), 29, Z0 - 2, { m: 'wood', e: 0.6, in: X.room })); B.box(DOOR[1] - DOOR[0] + 8, 5, 7, '#b5793f', (DOOR[0] + DOOR[1]) / 2, 58, Z0 - 2, { m: 'wood', e: 0.6, in: X.room });
        // the things
        const G = (X.things = [0, 1, 2].map(() => B.group(0, 0, 0)));
        B.box(THING[0], THING[2], 48, '#b98a55', THING[0] / 2, THING[2] / 2, 0, { m: 'paper', e: 1.2, in: G[0] }); B.box(THING[0] + 0.5, 0.5, 11, '#d8b98a', THING[0] / 2, THING[2], 0, { e: 0.1, in: G[0] }); B.text('SoCo', 30, 13, THING[0] / 2, 34, 24.2, { fg: '#5f3f1d', r: [0, 0, 0], in: G[0] });
        B.turn([[0, 0], [15, 0], [15.6, 0.8], [20.4, 42], [22, 42.4], [22, 50], [20.6, 50.6], [19, 50], [18.6, 46], [0, 46]], '#c8693c', 20.6, 0, 0, { m: 'soft', in: G[1] }); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 3 + (i % 5) * 3.6, h = 52 + ((i * 7) % 11) * 1.7 - r * 0.35, m = B.ball(6.5, ['#3f9b46', '#57b350', '#2f8340'][i % 3], 20.6 + Math.cos(a) * r, h, Math.sin(a) * r, { m: 'soft', in: G[1] }); m.scale.set(1, 0.5, 0.62); m.rotation.set(0.5 * Math.sin(a), -a, 0.55); }
        B.box(58, 11, 30, '#2f6fe0', 29, 10.5, 0, { m: 'gloss', e: 3.5, in: G[2] }); B.box(30, 11, 26, '#cfe6f5', 31, 20, 0, { m: 'gloss', e: 4, in: G[2] }); B.box(24, 1.6, 23, '#2f6fe0', 31, 26, 0, { m: 'gloss', e: 0.7, in: G[2] }); for (const x of [12, 46]) for (const s of [-1, 1]) { B.cyl(6.4, 6.4, 5, '#1d1e22', x, 6.4, s * 15, { r: [PI / 2, 0, 0], m: 'soft', in: G[2] }); B.cyl(3.2, 3.2, 5.4, '#d9dde2', x, 6.4, s * 15.1, { r: [PI / 2, 0, 0], m: 'metal', in: G[2] }); } for (const s of [-1, 1]) B.ball(2.1, '#fff3c0', 0.6, 11.5, s * 10, { m: 'gloss', in: G[2] });
        // the cable to the screen
        B.box(5.6, 3.4, 10.6, '#ece9de', 36.4, 15.7, 0, { e: 0.4 }); B.wire([[38, 15.6, 0], [45, 15.2, 1], [54, 9, 5], [64, 2.4, 8], [73, 1.6, -2], [72, 1.6, -24], [64, 1.6, -52], [66, 1.6, -78], [72, 1.6, -99]], 1.6, '#23262d'); X.hole = B.put(new T.CircleGeometry(5.5, 24, 0, PI), '#2b2019', 72, 0, Z0 + 0.15, { m: 'soft', flat: true });
        B.put(new T.PlaneGeometry(150, 118), '', -9, 0.15, 0, { r: [-PI / 2, 0, 0], flat: true, mat: new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: C.canvas(150, 118, (c) => { c.filter = 'blur(9px)'; c.fillStyle = 'rgba(0,0,0,.62)'; c.beginPath(); c.ellipse(82, 59, 34, 30, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(42, 59, 20, 18, 0, 0, 7); c.fill(); }) }) });
        // the screen
        const S = (X.scr = B.group(52, 50, -122)); S.rotation.x = -0.3; B.box(206, 134, 5, '#1b1e25', 0, 67, 0, { e: 1.6, in: S }); X.map = C.canvas(800, 512, () => {}); B.put(new T.PlaneGeometry(196, 125.4), '#fff', 0, 67, 2.6, { mat: new T.MeshBasicMaterial({ map: X.map, toneMapped: false }), flat: true, in: S }); X.legs = [-1, 1].map((s) => B.box(7, 64, 5, '#30343d', 52 + s * 74, 31, -127, { e: 1 }));
        // the light: beam, way back, the swept area, the dots
        const basic = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false, side: T.DoubleSide }), stick = (c, w, o) => { const m = X.shape(new T.CylinderGeometry(w, w, 1, 10, 1, true), '', [0, 0, 0], { mat: basic(c, o), flat: true }), Y = C.V(0, 1, 0), d = C.V(); m.userData.flat = 1; m.castShadow = m.receiveShadow = false; m.renderOrder = 6; m.frustumCulled = false; return { m, set(a, b) { d.set(b[0] - a[0], 0, b[1] - a[1]); const l = d.length() || 1e-3; m.position.set((a[0] + b[0]) / 2, UP, (a[1] + b[1]) / 2); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(Y, d.divideScalar(l)); } }; };
        X.beam = stick('#ff2a1c', 0.62, 0.95); X.back = stick('#ff9a4d', 0.5, 0.9); X.into = stick('#ff9a4d', 0.4, 0.9); X.into.m.material.depthTest = false; X.spot = X.glow('#ff4a34', 15, 0, UP, 0); X.lit = X.glow('#ff7a4a', 9, 0, UP, 0); X.lit.material.depthTest = false; X.lit.m.renderOrder = 9;
        X.puls = [0, 1, 2, 3, 4, 5].map(() => X.shape(new T.SphereGeometry(1.25, 14, 10), '', [0, UP, 0], { mat: new T.MeshBasicMaterial({ color: '#ffd9a8', toneMapped: false }), flat: true })); X.puls.forEach((m) => { m.userData.flat = 1; m.castShadow = false; });
        const N = (X.N = 90), g = new T.BufferGeometry(), I = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array((N + 1) * 6), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array((N + 1) * 8), 4)); for (let i = 0; i < N; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(I); const fm = basic('#ffffff', 1); fm.vertexColors = true; X.fan = X.shape(g, '', [0, 0, 0], { mat: fm, flat: true }); X.fan.userData.flat = 1; X.fan.frustumCulled = false; X.fan.castShadow = X.fan.receiveShadow = false; X.fan.renderOrder = 5;
        X.dots = Array(K).fill(null); const D = (X.dm = new T.InstancedMesh(new T.SphereGeometry(1.35, 12, 8), new T.MeshBasicMaterial({ color: '#ff2417', toneMapped: false }), K)); D.userData.flat = 1; D.frustumCulled = false; X._g.add(D); X.o = new T.Object3D(); X.full = true;
        X.head = TURNS.flatMap((n) => Object.entries(p.hs[n]).filter(([k]) => k !== 'balls').map(([, h]) => h));
      },
      tick(p, X, v, dt) {
        const inside = v.c === 2, f = Math.min(1, dt * 6), kind = v.th; X.d += (v.d * 10 - X.d) * f; if (Math.abs(X.d - v.d * 10) < 0.05) X.d = v.d * 10; X.things.forEach((g, i) => { g.visible = i === kind; g.position.x = X.d; });
        if (X.c !== v.c) { const first = X.c < 0; X.c = v.c; X.room.visible = X.hole.visible = !inside; X.legs.forEach((m) => { m.visible = !inside; }); p.h('Cap').see(inside ? 0.13 : 1); p.h('Light catcher', 'head').see(inside ? 0.3 : 1); if (inside) X.look(...CLOSE); else if (!first) X.look(...ROOM); if (!first) X.say(inside ? INSIDE : ROUND); }
        // the head turns with the clock, seen from above; the motor turns 3.9 times as fast, the balls of the bearing half as fast
        const from = X.a; if (inside) { const to = PI / 2 - 2 * PI * Math.ceil((PI / 2 - X.a) / (2 * PI) - 1e-6); X.a += (to - X.a) * Math.min(1, dt * 5); if (Math.abs(to - X.a) < 1e-3) X.a = to; } else X.a -= dt * 2 * PI * (v.c === 1 ? 7 : 1 / 7);
        X.head.forEach((h) => h.turn('y', X.a)); p.h('Ball bearing', 'balls').turn('y', X.a / 2); p.h('motor').turn('y', X.a * 3.9);
        // new measurements between the last angle and this one
        const step = (2 * PI) / K; if (X.full) { for (let i = 0; i < K; i++) X.dots[i] = fire(i * step, kind, X.d); X.full = false; } for (let i = Math.ceil(X.a / step), e = Math.min(Math.floor(from / step), i + K); i <= e; i++) X.dots[((i % K) + K) % K] = fire(i * step, kind, X.d);
        let n = 0; X.dots.forEach((q) => { if (!q) return; X.o.position.set(q[0], UP, q[1]); X.o.updateMatrix(); X.dm.setMatrixAt(n++, X.o.matrix); }); X.dm.count = n; X.dm.instanceMatrix.needsUpdate = true; X.dm.visible = !inside; X.n = n;
        // the beam and the way of the light back into the chip
        const one = v.c !== 1, hit = fire(X.a, kind, X.d), A = rot(X.a, ...LASER), L = rot(X.a, ...LENS), far = hit || [A[0] + Math.sin(X.a + LEAN) * 190, A[1] + Math.cos(X.a + LEAN) * 190]; X.hit = hit; X.beam.m.visible = one; X.beam.set(A, far); X.spot.set(one && hit ? 1 : 0).at(far[0], UP, far[1]);
        const way = inside && hit; X.back.m.visible = X.into.m.visible = !!way; X.lit.set(way ? 1 : 0); X.puls.forEach((m) => { m.visible = !!way; });
        if (way) {
          const h = rot(-X.a, hit[0], hit[1]), off = Math.max(-HALF, Math.min(HALF, ((LENS[0] - h[0]) / (LENS[1] - h[1])) * (CHIP - LENS[1]))), E = rot(X.a, LENS[0] + off, CHIP); X.off = off; X.back.set(hit, L); X.into.set(L, E); X.lit.at(E[0], UP, E[1]); const W = [A, hit, L, E], l = [0, 1, 2].map((i) => Math.hypot(W[i + 1][0] - W[i][0], W[i + 1][1] - W[i][1])), sum = l[0] + l[1] + l[2];
          X.puls.forEach((m, i) => { let s = ((X.t * 0.42 + i / X.puls.length) % 1) * sum, j = 0; while (j < 2 && s > l[j]) s -= l[j++]; const u = s / l[j]; m.position.set(W[j][0] + (W[j + 1][0] - W[j][0]) * u, UP, W[j][1] + (W[j + 1][1] - W[j][1]) * u); });
        }
        // the area that the light has swept
        X.fan.visible = !inside; if (!inside) { const S = v.c === 1 ? 2 * PI : 0.75, Q = X.fan.geometry.attributes, a = Q.position.array, c = Q.color.array; for (let i = 0; i <= X.N; i++) { const b = X.a + (S * i) / X.N, o = rot(b, ...LASER), q = fire(b, kind, X.d) || [o[0] + Math.sin(b + LEAN) * 150, o[1] + Math.cos(b + LEAN) * 150, 'open'], k = v.c === 1 ? 0.2 : 0.34 * (1 - i / X.N); a.set([0, UP, 0, q[0], UP, q[1]], i * 6); c.set([1, 0.16, 0.1, k, 1, 0.16, 0.1, q[2] === 'open' ? 0 : k], i * 8); } Q.position.needsUpdate = Q.color.needsUpdate = true; }
        X.scr.position.z += ((inside ? -70 : -122) - X.scr.position.z) * f; X.scr.position.y += ((inside ? 16 : 50) - X.scr.position.y) * f; X.dim(0.86);
        X.pic -= dt; if (X.pic <= 0) { X.pic = 0.045; if (inside) cells(X); else map(X, v); }
      },
      stop(p) { p.h('Cap').see(1); p.h('Light catcher', 'head').see(1); p.h('Lower board', 'cable').show(true); },
      read(v, X) {
        const it = ['box', 'plant'][v.th]; if (v.c === 2) return !X.hit ? 'No light comes back.' : `The light hits the ${X.hit[2] === 'wall' ? 'wall' : it}: <b>${(Math.hypot(X.hit[0], X.hit[1]) / 10).toFixed(1)} cm</b>. ${v.th === 2 ? 'The car is too low, so the light goes over it.' : 'Move it, and the spot moves on the chip.'} The place of the spot tells the distance.`;
        const s = v.c === 1 ? '7 turns and about <b>8000 dots</b> in one second. ' : 'Here one turn takes 7 seconds. The real lidar makes 5 to 12 turns every second. '; return s + (v.th === 2 ? 'The car is lower than the light: the lidar <b>does not see it</b>.' : `On the map you see only the <b>near side</b> of the ${it}. Behind it is a shadow without dots.`);
      },
    },
    quiz: ['How does a robot get a map from the lidar?', 'It measures the distance in every direction', 'It downloads the map', 'It hears the walls'],
  });
})();
