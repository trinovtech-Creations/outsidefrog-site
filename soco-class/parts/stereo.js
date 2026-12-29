/* Two cameras: the robot's two eyes */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, PI = Math.PI;
  /* In the demo the camera turns its back to us and looks over the mat, so its left is our left. All places in millimetres on the desk. AT: where its foot stands, FRONT: where its lenses end, EYE: how high they are,
     SIDE: half the way from one lens to the other. FAR: how many pixels beside the middle of the picture a thing lies that is as far to the side as it is away (lens 3.56 mm, one pixel 0.00375 mm, as in kit/cad/camera.py) */
  const AT = 172, FRONT = AT - 18.2, EYE = 18, SIDE = 30, FAR = 3.56 / 0.00375, WIDE = 1280, HIGH = 960, BALL = 18, jump = (mm) => (2 * SIDE * FAR) / mm;
  const EYES = [{ n: 'Left eye', s: -1, c: '#4db4ff' }, { n: 'Right eye', s: 1, c: '#ff9a3d' }], SUN = '#ffd23f';
  /* the drawn screen: two pictures side by side, a line of words above them */
  const PW = 138, PH = (PW * HIGH) / WIDE, GAP = 8, EDGE = 6, SW = 2 * PW + GAP + 2 * EDGE, SH = PH + EDGE + 19, K = 4, BACK = -112;
  const ALL = [[[-112, 0, -146], [112, 132, 190]], [0, 0.8, 1]], BIG = 162 / PW, ASIDE = 54; // with one eye closed there is only one picture: this much larger, this far to the right

  /* an open or a closed eye, drawn */
  function lid(c, x, y, open, col) {
    c.strokeStyle = c.fillStyle = open ? col : '#5d6b80'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 17, y); c.quadraticCurveTo(x, y + 17, x + 17, y); if (open) c.quadraticCurveTo(x, y - 17, x - 17, y); c.stroke();
    if (open) { c.beginPath(); c.arc(x, y, 5.6, 0, 2 * PI); c.fill(); c.fillStyle = '#0e1520'; c.beginPath(); c.arc(x, y, 2.6, 0, 2 * PI); c.fill(); } else for (const e of [-1, 0, 1]) { c.beginPath(); c.moveTo(x + e * 8, y + 8.6 - Math.abs(e) * 2.2); c.lineTo(x + e * 10.5, y + 13.4 - Math.abs(e) * 2.6); c.stroke(); }
  }
  /* what is written over the pictures: the frames, where the other eye sees the ball, and the jump between the two places. d: how far away the ball is, one: only this eye is open (0, 1), or null */
  function write(X, d, one) {
    const c = X.over.image.getContext('2d'), two = one == null, z = two ? 1 : BIG, w = PW * z, h = PH * z, k = w / WIDE, off = (jump(d) / 2) * k, r = (BALL / Math.sqrt(d * d - BALL * BALL)) * FAR * k + 1.4, y = two ? SH - EDGE - h / 2 : SH / 2, mid = (i) => (two ? SW / 2 + (EYES[i].s * (PW + GAP)) / 2 : SW / 2 + ASIDE), font = (n) => { c.font = `700 ${n}px Inter, Verdana, sans-serif`; };
    c.setTransform(K, 0, 0, K, 0, 0); c.clearRect(0, 0, SW, SH); c.textAlign = 'center'; c.textBaseline = 'middle';
    const ring = (x, col, dash) => { c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.lineWidth = 1.6; c.setLineDash(dash ? [4, 3] : []); c.strokeStyle = col; c.stroke(); c.setLineDash([]); };
    (two ? [0, 1] : [one]).forEach((i) => { const x = mid(i); c.lineWidth = 1.8; c.strokeStyle = c.fillStyle = EYES[i].c; C.rr(c, x - w / 2, y - h / 2, w, h, 1.5); c.stroke(); if (two) { font(12); c.fillText(EYES[i].n, x, 10.6); } });
    if (!two) { font(20); c.fillStyle = EYES[one].c; c.fillText(EYES[one].n, 60, SH / 2 - 21); lid(c, 34, SH / 2 + 14, one === 0, EYES[0].c); lid(c, 86, SH / 2 + 14, one === 1, EYES[1].c); }
    // the left eye sees the ball on the right, the right eye sees it on the left
    const i = two ? 1 : one, x = mid(i), at = (e) => x - EYES[e].s * off, from = at(1 - i), to = at(i), up = y - r - 6.5, s = Math.sign(to - from); ring(from, EYES[1 - i].c, true); ring(to, EYES[i].c); if (two) ring(mid(0) + off, EYES[0].c);
    c.strokeStyle = c.fillStyle = SUN; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(from, up); c.lineTo(to - s * 4, up); c.stroke(); c.beginPath(); c.moveTo(to, up); c.lineTo(to - s * 5.4, up - 3.6); c.lineTo(to - s * 5.4, up + 3.6); c.fill();
    const t = `${Math.round(jump(d))} pixels`; font(12); const b = c.measureText(t).width + 9, ty = up - 11.5; c.fillStyle = 'rgba(12,18,28,.84)'; C.rr(c, x - b / 2, ty - 7.5, b, 15, 4); c.fill(); c.fillStyle = SUN; c.fillText(t, x, ty + 0.7);
    if (two) { font(14.5); c.fillText(`${Math.round(d / 10)} cm`, SW / 2, 10.8); } X.over.needsUpdate = true;
  }
  /* the far wall of the class room, only for the eyes of the camera: 4.6 m wide, 2.6 m away. Things so far away stay (almost) where they are */
  function wall(c, W, H) {
    const k = W / 4600, X = (x) => (x + 2300) * k, Y = (y) => (1700 - y) * k, box = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(X(x), Y(y + h), w * k, h * k); }; let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#efe6d3'); g.addColorStop(1, '#dccfb6'); c.fillStyle = g; c.fillRect(0, 0, W, H); box('#b9cdc6', -2300, -500, 4600, 610); box('#93aca4', -2300, 104, 4600, 14);
    // a window with a tree behind it
    box('#ffffff', -1560, 300, 960, 1000); g = c.createLinearGradient(0, Y(1250), 0, Y(350)); g.addColorStop(0, '#6fb7ef'); g.addColorStop(1, '#d9eefb'); c.fillStyle = g; c.fillRect(X(-1510), Y(1250), 860 * k, 900 * k); box('#8cc06a', -1510, 350, 860, 190); box('#7a5636', -1010, 420, 44, 260); for (const [x, y, r] of [[-990, 800, 170], [-1100, 720, 120], [-880, 730, 130]]) { c.fillStyle = '#4f9a48'; c.beginPath(); c.arc(X(x), Y(y), r * k, 0, 7); c.fill(); } box('#ffffff', -1105, 300, 50, 1000); box('#ffffff', -1560, 780, 960, 44);
    // the blackboard, a clock, books on a shelf
    box('#9a6a3c', 420, 330, 1260, 860); box('#2b5a46', 465, 375, 1170, 770); c.strokeStyle = '#f4f1e6'; c.lineWidth = 16 * k; c.lineCap = 'round'; c.beginPath(); c.arc(X(760), Y(850), 110 * k, 0, 7); for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; c.moveTo(X(760 + 150 * Math.cos(a)), Y(850 + 150 * Math.sin(a))); c.lineTo(X(760 + 205 * Math.cos(a)), Y(850 + 205 * Math.sin(a))); } c.moveTo(X(1060), Y(540)); c.lineTo(X(1060), Y(800)); c.lineTo(X(1210), Y(960)); c.lineTo(X(1360), Y(800)); c.lineTo(X(1360), Y(540)); c.closePath(); c.moveTo(X(1175), Y(540)); c.lineTo(X(1175), Y(690)); c.lineTo(X(1255), Y(690)); c.lineTo(X(1255), Y(540)); c.stroke();
    c.fillStyle = '#d8453a'; c.beginPath(); c.arc(X(-90), Y(960), 165 * k, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(X(-90), Y(960), 135 * k, 0, 7); c.fill(); c.strokeStyle = '#2b2f38'; c.beginPath(); c.moveTo(X(-90), Y(1055)); c.lineTo(X(-90), Y(960)); c.lineTo(X(-15), Y(930)); c.stroke();
    box('#a8733f', -1650, 88, 1150, 30); box('#a8733f', 380, 88, 1340, 30); const col = ['#d8453a', '#2f6fd8', '#f0b429', '#3a9a5c', '#8a55c7', '#e8833a', '#2aa7a0']; for (const [a, b] of [[-1630, -540], [400, 1690]]) for (let x = a, i = 0; x < b; i++) { const w = 38 + ((i * 29) % 34); if (i % 9 !== 7) box(col[(i * 3 + (a > 0 ? 2 : 0)) % 7], x, 118, w - 5, 120 + ((i * 47) % 60)); x += w; }
  }

  C.part('stereo', {
    n: 'Two cameras', tag: 'Sees how far away', model: 'stereo', view: [-0.36, 0.45, 0.74], focus: [[-44, 0, -11], [44, 29, 18.5]], size: '88 mm wide, 29 mm deep and 29 mm high, without the cables',
    what: 'Hold up a finger. Close one eye, then the other: the finger jumps! Near things jump a lot, far things hardly move. Two cameras use this trick to measure how far away things are.',
    pieces: [
      P('Strong bar', 'Thick metal with a foot for the robot. It keeps the two cameras exactly 60 millimetres apart, about as far as your own eyes. If it bends, the measurement is wrong.', 'keeps the cameras apart and still', { out: [0, 0, 0] }),
      P('Stereo board', 'One stiff board for both eyes. Under each lens sits a small shiny chip that catches the picture.', 'carries both cameras and their chips', { out: [0, 34, 10], rest: [0, -4.6, 47] }),
      P('Together chip', 'It makes both cameras take their picture at the same moment. If one were too late, a moving thing would be measured wrong.', 'makes both take the picture together', { out: [0, 28, 40], zoom: 2, rest: [-62, -1.7, 100] }),
      P('Left camera', 'The left eye of the robot. You see it on the right, because the robot looks at you, like a friend in front of you.', 'sees from the left', { out: [0, 7, 35], sym: 'eye', rest: [32, -10.9, 34] }),
      P('Right camera', 'It sees the same things, but from another place. So everything in its picture is a little shifted.', 'sees from the right', { out: [0, 7, 35], sym: 'eye', rest: [-32, -10.9, 34] }),
      P('Front cover', 'It protects the board. The lenses look out through its two round windows. The green light shows that the power is on.', 'has two round windows', { out: [0, 0, 66], rest: [0, -4.1, 82] }),
      P('Two flat cables', 'One for each camera. They carry both pictures to the AI computer, many times a second.', 'carries both pictures to the AI computer', { out: [0, 47, -10], rest: [0, 0, 150] }),
    ],
    demo: {
      t: 'We look over its shoulder. Move the ball! When it is near, it jumps a lot from one picture to the other. When it is far away, it jumps only a little.',
      ui: [{ k: 'd', type: 'range', label: 'Distance to the ball', min: 8, max: 24, step: 1, v: 14, unit: ' cm' }, { k: 'b', type: 'toggle', on: 'Open both eyes', off: 'Close one eye, then the other' }],
      eyes: [['All'], ['From above', [[-62, 0, -100], [62, 36, 196]], [0, 3, 0.5]], ['The pictures', [[-152, 14, -154], [152, 146, -108]], [0, 0.4, 1]]], box: ALL[0], view: ALL[1],
      start(p, X) {
        const B = X.B, app = window.socoClass, R = app.R, room = app.ST.scene, k = p.mm; p.root.rotation.y = PI; p.root.position.z = AT * k; p.h('Front cover', 'lamp').light('#35ff7a', 1.4);
        const basic = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o === 1, toneMapped: false, side: T.DoubleSide }), off = (m) => { m.userData.flat = 1; m.frustumCulled = false; return m; };
        // the ball, and a ruler that begins at the lenses
        const skin = C.canvas(1024, 512, (c) => { c.fillStyle = '#e2382b'; c.fillRect(0, 0, 1024, 512); c.fillStyle = '#fff8ec'; c.fillRect(0, 196, 1024, 120); c.fillStyle = '#2467d6'; c.fillRect(0, 196, 1024, 12); c.fillRect(0, 304, 1024, 12); for (let i = 0; i < 8; i++) { const x = 64 + i * 128, y = 256; c.beginPath(); for (let j = 0; j < 10; j++) { const a = (j * PI) / 5 - PI / 2, r = j % 2 ? 15 : 36; c[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); } c.fillStyle = '#ffc531'; c.fillRect(0, 0, 1024, 62); c.fillRect(0, 450, 1024, 62); });
        X.ball = B.group(0, BALL, 0); const m = B.ball(BALL, '#ffffff', 0, 0, 0, { m: 'gloss', map: skin, in: X.ball }); m.rotation.set(0.5, 0.3, 0.62); m.material.roughness = 0.32; m.material.clearcoat = 0.5;
        B.box(17, 1, 252, '#f6ecd2', 48.5, 0.5, FRONT - 125, { m: 'soft', e: 0.3 }); B.put(new T.PlaneGeometry(17, 252), '#fff', 48.5, 1.04, FRONT - 125, { r: [-PI / 2, 0, 0], flat: true, mat: new T.MeshStandardMaterial({ transparent: true, roughness: 0.7, map: C.canvas(136, 2016, (c) => { c.fillStyle = '#2b2f38'; c.textAlign = 'right'; c.textBaseline = 'middle'; for (let i = 0; i <= 50; i++) { const y = 2008 - i * 40, w = i % 10 ? (i % 2 ? 22 : 38) : 56; c.fillRect(0, y - 2.5, w, 5); if (i && i % 10 === 0) { c.font = '700 58px Inter, Verdana, sans-serif'; c.fillText(i / 2, 130, y + 2); } } }) }) });
        X.mark = B.box(39, 1.2, 1.4, SUN, 38, 1.5, 0, { e: 0.3 });
        // the light that comes from the ball into both lenses, and the flat triangle between
        X.lines = B.group(0, 0, 0); X.ray = EYES.map((e) => { const l = off(B.put(new T.CylinderGeometry(0.6, 0.6, 1, 12, 1, true), '', 0, 0, 0, { mat: basic(e.c, 1), flat: true, in: X.lines })), n = 5, dots = off(new T.InstancedMesh(new T.SphereGeometry(1.35, 14, 10), basic('#fff6d8', 1), n)); X.lines.add(dots); return { l, dots, n, from: C.V(e.s * SIDE, EYE, FRONT) }; });
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-SIDE, EYE, FRONT, SIDE, EYE, FRONT, 0, EYE, 0]), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); X.fan = off(B.put(g, '', 0, 0, 0, { mat: basic('#fff1b8', 0.2), flat: true, in: X.lines }));
        // the two eyes: real pictures, taken from the places of the two lenses
        const px = app.ST.level > 1 ? 720 : 480; X.eyes = EYES.map((e) => { const c = new T.PerspectiveCamera((2 * Math.atan(HIGH / 2 / FAR) * 180) / PI, WIDE / HIGH, 3 * k, 4000 * k), t = new T.WebGLRenderTarget(px, (px * HIGH) / WIDE, { type: T.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); c.position.set(e.s * SIDE * k, EYE * k, FRONT * k); c.updateMatrixWorld(); return { c, t }; });
        X.wall = off(B.put(new T.PlaneGeometry(4600, 2200), '', 0, 600, FRONT - 2600, { mat: new T.MeshBasicMaterial({ map: C.canvas(1024, 490, wall), color: app.ST.dark ? '#77736c' : '#ffffff' }), flat: true })); X.wall.visible = false;
        X.shoot = () => { const hide = [p.root, X.lines, X.desk, X.mark].map((o) => [o, o.visible]), auto = R.shadowMap.autoUpdate; hide.forEach(([o]) => { o.visible = false; }); X.wall.visible = true; X.eyes.forEach((e, i) => { R.shadowMap.autoUpdate = auto && !i; R.setRenderTarget(e.t); R.render(room, e.c); }); R.setRenderTarget(null); R.shadowMap.autoUpdate = auto; X.wall.visible = false; hide.forEach(([o, v]) => { o.visible = v; }); X.sky = room.background; };
        // the screen
        X.desk = B.group(0, 0, 0); const S = B.group(0, 16, BACK, null, X.desk); S.rotation.x = -0.34; B.box(SW + 9, SH + 9, 6, '#20242c', 0, SH / 2, -3.2, { e: 2, in: S }); for (const s of [-1, 1]) { B.box(12, 34, 5, '#30343d', s * 92, 13.5, BACK - 9, { e: 1, in: X.desk }).rotation.x = -0.34; B.box(20, 2.4, 60, '#30343d', s * 92, -1.4, BACK - 22, { e: 0.8, in: X.desk }); }
        B.put(new T.PlaneGeometry(SW, SH), '', 0, SH / 2, 0.02, { mat: basic('#0e1520', 1), flat: true, in: S }); X.pics = X.eyes.map((e) => B.put(new T.PlaneGeometry(PW, PH), '', 0, EDGE + PH / 2, 0.2, { mat: new T.MeshBasicMaterial({ map: e.t.texture }), flat: true, in: S }));
        X.over = C.canvas(SW * K, SH * K, () => {}); B.put(new T.PlaneGeometry(SW, SH), '', 0, SH / 2, 0.45, { mat: new T.MeshBasicMaterial({ map: X.over, transparent: true, depthWrite: false, toneMapped: false }), flat: true, in: S });
        X.d = 0; X.more = 3; X.key = ''; X.run2 = 0; X.o = new T.Object3D(); X.UP = C.V(0, 1, 0); X.dir = C.V(); X.to = C.V();
      },
      tick(p, X, v, dt) {
        // the ball rolls to its place
        const want = v.d * 10, was = X.d; X.d = X.d ? X.d + (want - X.d) * Math.min(1, dt * 7) : want; if (Math.abs(want - X.d) < 0.06) X.d = want; const z = FRONT - X.d; X.ball.position.z = z; X.ball.rotation.x = z / BALL; X.mark.position.z = z;
        // one eye after the other: a little less than one second each
        const one = v.b ? Math.floor((X.blink = (X.blink || 0) + dt) / 0.9) % 2 : null; if (!v.b) X.blink = 0;
        X.to.set(0, EYE, z); X.run2 = (X.run2 + dt * 0.4) % 1; X.ray.forEach((r, i) => { r.l.visible = r.dots.visible = one == null || one === i; const L = r.from.distanceTo(X.to); X.dir.copy(X.to).sub(r.from).divideScalar(L); r.l.position.copy(r.from).add(X.to).multiplyScalar(0.5); r.l.scale.set(1, L, 1); r.l.quaternion.setFromUnitVectors(X.UP, X.dir); for (let j = 0; j < r.n; j++) { const q = BALL + (L - BALL) * ((j + X.run2) / r.n); X.o.position.copy(X.to).addScaledVector(X.dir, -q); X.o.updateMatrix(); r.dots.setMatrixAt(j, X.o.matrix); } r.dots.instanceMatrix.needsUpdate = true; });
        const a = X.fan.geometry.attributes.position; a.setZ(2, z); a.needsUpdate = true; X.fan.visible = one == null;
        // new pictures only when something has changed
        if (X.d !== was || X.sky !== window.socoClass.ST.scene.background) X.more = 3; if (X.more > 0) { X.more--; X.shoot(); }
        const key = X.d.toFixed(1) + one; if (key !== X.key) { X.key = key; write(X, X.d, one); X.pics.forEach((m, i) => { m.visible = one == null || one === i; m.scale.setScalar(one == null ? 1 : BIG); m.position.x = one == null ? (EYES[i].s * (PW + GAP)) / 2 : ASIDE; m.position.y = one == null ? EDGE + PH / 2 : SH / 2; }); }
      },
      stop(p, X) { X.eyes.forEach((e) => e.t.dispose()); },
      read(v) { const n = Math.round(jump(v.d * 10)); return v.b ? 'The far wall hardly moves. The ball <b>jumps</b>. Try it with your own finger!' : `The ball jumps <b>${n} pixels</b>, so it is <b>${v.d} cm</b> away (5700 ÷ ${n} = ${v.d}). ${v.d < 12 ? 'Near: a big jump.' : v.d > 18 ? 'Far: a small jump.' : 'Twice as far away means half the jump.'}`; },
    },
    quiz: ['The ball jumps a lot between the two pictures. Where is it?', 'Near', 'Far away', 'Behind the camera'],
    win: 'You built the two eyes of the robot.',
  });
})();
