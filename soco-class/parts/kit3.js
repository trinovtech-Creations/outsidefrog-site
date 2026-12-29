/* Level 3, the big build: the robot. All places in millimetres; it drives to the right (+x). The floor plate is 47 above the desk, the clear deck 96 (see cad/robot.py) */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, K = C.bench, PI = Math.PI, FLOOR = 50, DECK = 99, BRAIN = [8, FLOOR, 0], AX = -34, AI = [-52, DECK, 0], LID = [42, DECK, 3], EYES = [94, DECK, 0];
  const pin = (side, k) => K.pin(side, k, 0, [BRAIN[0], BRAIN[2]]), lift = (e) => { e.at[1] += FLOOR; return e; };
  // the AI computer is turned: its two camera sockets look to the front, so the flat cables run straight to the cameras, under the lidar
  const LINK = { at: [AI[0] - 24, DECK + 7.6, AI[2] + 20], turn: -90 }, SOCK = [AI[0] + 30.2, DECK + 8.5, 31.1];

  C.part('kit3', {
    n: 'Build the robot', tag: 'It sees, thinks and drives', kit: true, real: true, mm: 0.0148, mat: 1, view: [0.55, 0.72, 1], mid: 0, row: 560, keep: ['screen', 'run', 'wheel', 'head', 'work', 'power', 'fan'],
    props: ['robot-floor', 'robot-deck', 'robot-roller', 'robot-battery', 'wheel', 'controller', 'ai3', 'stereo', 'lidar', 'link-plug', 'usb-cable', 'jumper-f'],
    what: 'Two brains in one robot. The AI computer sees and plans the way. The SoCo Controller drives the wheels. Build it, then send it round the table.',
    pieces: [
      P('Robot floor', 'A strong metal plate. Everything is fixed to it.', 'carries the whole robot', (h, p) => { p.add(h, 'robot-floor', [0, 47, 0]); }),
      P('Two wheel motors', 'Left and right. They count their turns.', 'moves the robot and counts', (h, p) => { h.g.userData.w = [[64, 0], [-64, 180]].map(([z, t]) => p.add(h, 'wheel', [AX, 0, z], { turn: t })); }),
      P('Front roller', 'A steel ball that rolls in every direction, so the robot can turn.', 'is a ball that rolls everywhere', (h, p) => { p.add(h, 'robot-roller', [88, 0, 0]); }),
      P('Battery', 'Two round cells. They give power, so no cable holds the robot back.', 'gives power without a cable', (h, p) => { p.add(h, 'robot-battery', [-95, FLOOR, 0], { turn: 90 }); }),
      P('SoCo Controller', 'The brain that acts: it drives the two motors.', 'drives the two motors', (h, p) => {
        const c = (h.g.userData.c = p.add(h, 'controller', BRAIN)); (h.g.userData.s = K.screen(c.h.screen)).show('Ready', 'Level 3');
        [[0, 0, '#d8402c', 26], [0, -1, '#1c1d21', 30], [2, 0, '#d8402c', -26], [2, 1, '#1c1d21', -30]].forEach(([s, k, col, z]) => K.wire(h, p, lift(pin(s, k)), { at: [70 - Math.abs(k) * 5, 44, z], dir: [0.25, 1, 0] }, col, { k: 17, side: [5, 0, 0] })); // to the motors, through the slots of the plate
      }),
      P('Clear deck', 'A clear plate, so you can still see the Controller. It carries the parts that see and think.', 'is as clear as glass', (h, p) => { p.add(h, 'robot-deck', [0, 96, 0]); }),
      P('AI computer', 'The brain that sees and plans.', 'sees and plans the way', (h, p) => { h.g.userData.a = p.add(h, 'ai3', AI, { turn: -90 }); }),
      P('Two cameras', 'The eyes at the front.', 'looks forward with two eyes', (h, p) => { const e = (h.g.userData.e = p.add(h, 'stereo', EYES, { turn: 90 })), y = DECK + 0.5; if (e.h.cable) e.h.cable.node.removeFromParent();
        for (const q of [-1, 1]) { const z = q < 0 ? -32.8 : 31; K.ribbon(h, [[EYES[0] - 10, y + 9.5, q * 30], [EYES[0] - 15, y + 9.2, q * 30.2], [70, y + 4, z], [58, y + 0.4, z], [36, y, z], [14, y, z], [2, y + 0.3, z], [-7, y + 3.6, q * 31.4], [-14, y + 7.6, q * SOCK[2]], [SOCK[0] + 3, SOCK[1], q * SOCK[2]], [SOCK[0], SOCK[1], q * SOCK[2]]], 8, [0, 0, 1], null, { flex: 1, w2: 11.5 }); }
      }),
      P('Lidar', 'It turns and measures all round the robot.', 'turns and measures all round', (h, p) => { const l = (h.g.userData.l = p.add(h, 'lidar', LID, { turn: 90 })); if (l.h.cable) l.h.cable.node.removeFromParent(); }),
      P('LINK cable', 'It joins the two brains.', 'joins the two brains', (h, p) => { const a = LINK.at; p.add(h, 'link-plug', a, { turn: LINK.turn }); K.cable(h, p, { at: [a[0], a[1] + 27, a[2]], dir: [0, 1, 0], bare: 1 }, { at: [BRAIN[0] - 80, FLOOR + 22.4, 12.8], dir: [-1, 0, 0] }, [[a[0] - 5, a[1] + 43, a[2] + 1], [-100, DECK + 46, 24], [-124, DECK + 14, 27], [-128, FLOOR + 30, 19]], { d: 3.7, c: '#5b3bd6' }); }),
    ],
    demo: {
      t: 'You built a robot! Send it round the table. Then put a box in its way and see what the two brains do.', box: [[-330, 0, -210], [330, 120, 330]], view: [0, 1.0, 1],
      ui: [{ k: 'go', type: 'toggle', on: 'Stop the robot', off: 'Start the robot' }, { k: 'box', type: 'toggle', on: 'Take the box away', off: 'Put a box in the way' }],
      eyes: [['All'], ['Go with the robot', 'follow', [0.5, 0.62, 1]]],
      start(p, X) {
        X.u = -PI / 2; X.bump = 0; X.sp = 0; X.was = ''; const N = 72, AT = [0, 62]; X.at = (u) => { const b = X.bump * Math.exp(-(Math.atan2(Math.sin(u - PI / 2), Math.cos(u - PI / 2)) ** 2) / 0.34); return [Math.cos(u) * 238, AT[1] + Math.sin(u) * 172 - b * 168]; };
        // a cardboard box with tape and an arrow
        const g = (X.bx = X.B.group(8, 0, 262)); g.rotation.y = 0.16; X.B.box(86, 78, 74, '#b98a55', 0, 39, 0, { m: 'paper', e: 1.6, in: g }); X.B.box(86.6, 0.5, 15, '#d8b98a', 0, 78, 0, { m: 'plastic', e: 0.1, in: g }); X.B.text('SoCo', 46, 20, 0, 44, 37.2, { fg: '#5f3f1d', r: [0, 0, 0], in: g });
        const m = (X.path = new T.InstancedMesh(new T.CylinderGeometry(3.2, 3.2, 0.5, 20), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 }), N)); m.userData.flat = 1; m.frustumCulled = false; X.fix.add(m); X.pb = -1;
        // the light of the lidar sweeps round
        const f = C.canvas(256, 256, (x) => { const q = x.createConicGradient(0, 128, 128); q.addColorStop(0, 'rgba(255,60,40,0)'); q.addColorStop(0.22, 'rgba(255,60,40,.42)'); q.addColorStop(0.225, 'rgba(255,60,40,0)'); q.addColorStop(1, 'rgba(255,60,40,0)'); x.fillStyle = q; x.beginPath(); x.arc(128, 128, 127, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-in'; const r = x.createRadialGradient(128, 128, 24, 128, 128, 127); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, 256, 256); });
        X.ray = X.shape(new T.PlaneGeometry(560, 560), '#fff', [LID[0], DECK + 40, 0], { mat: new T.MeshBasicMaterial({ map: f, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false }), r: [-PI / 2, 0, 0], flat: true }); X.ray.userData.flat = 1; X.o = new T.Object3D();
      },
      tick(p, X, v, dt) {
        X.bx.visible = !!v.box; X.bump += ((v.box ? 1 : 0) - X.bump) * Math.min(1, dt * 3); X.sp += ((v.go ? 1 : 0) - X.sp) * Math.min(1, dt * 3); const n = X.path.count;
        if (Math.abs(X.bump - X.pb) > 0.004) { X.pb = X.bump; for (let i = 0; i < n; i++) { const q = X.at((i / n) * PI * 2); X.o.position.set(q[0], 0.9, q[1]); X.o.updateMatrix(); X.path.setMatrixAt(i, X.o.matrix); } X.path.instanceMatrix.needsUpdate = true; }
        const e = 0.01, a = X.at(X.u), b = X.at(X.u + e), L = Math.hypot(b[0] - a[0], b[1] - a[1]) / e, v0 = X.sp * 112, c = X.at(X.u + e * 2); X.u += (v0 * dt) / L; const y0 = Math.atan2(b[1] - a[1], b[0] - a[0]), y1 = Math.atan2(c[1] - b[1], c[0] - b[0]), bend = (Math.atan2(Math.sin(y1 - y0), Math.cos(y1 - y0)) / (e * L)) * 64; // the outer wheel turns faster
        p.root.position.set(a[0] * p.mm, 0, a[1] * p.mm); p.root.rotation.y = -y0; X.w = X.w || [0, 0]; p.piece('Two wheel motors').w.forEach((w, i) => { const s = i ? 1 : -1; X.w[i] += ((v0 * dt) / 32.5) * (1 + s * bend); w.h.wheel.turn('z', i ? X.w[i] : -X.w[i]); });
        const l = p.piece('Lidar').l.h.head; X.la = (X.la || 0) + dt * 8; if (l) l.turn('y', X.la); X.ray.rotation.z = X.la; const t = !v.go ? ['Ready', 'waiting'] : v.box ? ['New way', 'left wheel slower'] : ['Drive', 'both wheels']; if (X.was !== t[0]) { X.was = t[0]; p.piece('SoCo Controller').s.show(t[0], v.go ? t[1] : 'Level 3', { run: v.go }); }
      },
      stop(p) { p.piece('SoCo Controller').s.show('Ready', 'Level 3'); },
      read: (v) => (!v.go ? 'The robot waits for you.' : v.box ? 'The lidar sees the box → the AI computer plans a <b>new way</b> → the Controller steers.' : 'The AI computer says where, the Controller turns the wheels.'),
    },
    quiz: ['There is a box in the way. What happens first?', 'The lidar and the cameras see it', 'The wheels fall off', 'The battery charges'],
  });
})();
