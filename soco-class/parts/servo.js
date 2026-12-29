/* Servo. In the demo the arm is put on the other way round and turns over a clear scale: 0 degrees = to the right, 90 = away from the viewer, 180 = to the left, like on a school protractor.
   The model rests in the middle of its way (90 degrees). All wheels turn with the true numbers of teeth. */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, PI = Math.PI, RAD = PI / 180, AXLE = 5.45, PIN = -0.55, MOTOR = -6.15, ORANGE = '#ff8a1f', GREEN = '#2fd06b';
  // how many times each wheel turns while the arm turns once: 23/7, 32/8, 38/10 and 47/9 teeth, one pair after the other
  const G3 = 23 / 7, G2 = (G3 * 32) / 8, G1 = (G2 * 38) / 10, G0 = (G1 * 47) / 9;
  // handle, its speed, most teeth, axle, and its toothed parts: from, to (height), foot and tip of the teeth (radius)
  const WHEELS = [
    ['pinion', G0, 9, MOTOR, '#e6c37c', [[16.05, 18.4, 0.71, 1.16]]], ['gear1', -G1, 47, PIN, '#e9e8e0', [[16.05, 17.3, 4.39, 4.84], [17.3, 19.12, 1.01, 1.57]]],
    ['gear2', G2, 38, AXLE, '#e9e8e0', [[17.45, 19, 4.36, 4.92], [19, 21.12, 0.92, 1.59]]], ['gear3', -G3, 32, PIN, '#e9e8e0', [[19.3, 21.1, 4.34, 5.01], [21.1, 24.2, 1.02, 1.92]]],
  ];
  // the orange wire from the plug to the board
  const WIRE = [[38.7, 1.2, 19.9], [37.2, 1.3, 16.2], [35.4, 1.3, 12.7], [32.7, 1.4, 9.9], [29.5, 2.1, 7.8], [26.2, 3.1, 5.8], [22.9, 3.6, 3.6], [19.8, 3.6, 1.2], [17.1, 3.1, -1.6], [15.2, 2.3, -4.9], [14.4, 1.3, -8.7], [14.8, 0.6, -12.5], [16.1, 0.5, -16.2], [18.2, 0.6, -19.5], [21.1, 0.6, -22.2], [24.5, 0.6, -24.1], [28.3, 0.6, -25.1], [32.3, 0.6, -25.1], [36, 0.6, -24], [39.2, 0.6, -21.7], [41.6, 0.6, -18.5],
    [43, 0.6, -14.9], [43.5, 0.6, -11], [43.1, 0.6, -7.1], [41.7, 0.6, -3.4], [39.4, 0.6, -0.1], [36.4, 0.6, 2.4], [32.9, 0.6, 4], [29, 0.6, 4.7], [25, 0.6, 4.5], [21.2, 0.6, 3.7], [17.5, 1.4, 2.5], [16.3, 2, 2], [15.1, 2.9, 1.6], [14, 3.8, 1.3], [12.7, 4.6, 1.2], [11.2, 4.8, 1.2], [9.9, 5.4, 1.2], [9, 6.6, 1.2], [8.3, 7.9, 1.3]];
  // how the camera looks, from where, and how many degrees the arm turns in a second: the whole servo, the gears (so slowly that one sees every tooth), the angle sensor
  const VIEWS = [[[[-17.5, 0, -23], [29.5, 32, 7]], [-0.16, 0.62, 1], 45], [[[-12, 14.5, -5], [12, 27.5, 5]], [0.06, 0.5, 1], 2.6], [[[-3, 9, -5], [13.5, 18, 5]], [-0.22, 0.86, 1], 25]];
  C.part('servo', {
    n: 'Servo', tag: 'Turns to an exact angle', model: 'servo', mm: 0.11, view: [-0.42, 0.46, 1], focus: [[-16.5, 0, -7], [18, 32.5, 17]], size: '23 mm long, 12 mm wide and 32 mm high with its arm. It weighs only 9 grams.',
    what: 'A servo is a motor that knows where it is. Tell it “90 degrees” and it turns there and stays, like the arm of a gate.',
    pieces: [
      P('Bottom cover', 'The lid at the bottom. Four long screws go through it from below and hold the whole case together. To open a real servo, you turn them out first.', 'closes the servo at the bottom', { out: [0, 0, 0] }),
      P('Control board', 'It compares the angle you want with the angle it has, and drives the motor until they are the same. The orange wire brings the wanted angle: the longer its pulses, the larger the angle. Red and brown bring power.', 'compares two angles', { out: [0, 14, 0], rest: [-18, 0, 56] }),
      P('Small motor', 'It spins fast, but it is not very strong. The brass gear on its shaft is tiny and has only 9 teeth.', 'spins fast but is not strong', { out: [28.5, 27, 0], rest: [28.2, -1.6, 0] }),
      P('Angle sensor', 'Its brass shaft turns together with the arm. A spring slides over a black ring, and so the board knows where the arm is now.', 'knows where the arm is now', { out: [29.6, 21, 0], rest: [29, -7.5, 0] }),
      P('Middle case', 'It holds the motor and the angle sensor. The gears stand on its roof. The plastic is clear, so you can look inside.', 'holds the motor and the angle sensor', { out: [0, 25, 0], rest: [11.5, -5, 22.5] }),
      P('Gears', 'Small gears turn big gears, four times one after the other. The arm turns slower, but much stronger. The motor turns about 260 times for one turn of the arm.', 'makes the arm slower but stronger', { out: [28, 34, 0], rest: [-26.5, -14.8, 0] }),
      P('Top case', 'It closes the servo and holds the gears in place. With its two ears you screw the servo to the thing you build.', 'has a round tower and two ears', { out: [0, 28.5, 0], rest: [-20.5, -15.9, 22.5] }),
      P('Arm', 'The white arm moves what you fix to it: a gate, a flap or a flag. Fine grooves inside it grip the shaft, so it cannot slip.', 'moves a gate or a flag', { out: [0, 32, 0], rest: [26.5, -26.4, 15] }),
    ],
    demo: {
      t: 'Choose an angle and watch the gears. The board lets the motor run until the arm is there. Now push the arm away: the servo brings it back. This is slow motion. A real servo is more than ten times faster.',
      ui: [{ k: 'a', type: 'range', label: 'Angle', min: 0, max: 180, step: 5, v: 90, unit: '°' }, { k: 'push', type: 'btn', label: 'Push the arm away', val: 1 }, { k: 'look', type: 'pick', label: 'Look closer', list: ['Whole servo', 'Gears', 'Angle sensor'], v: 0 }],
      xray: { 'Top case': 0.32, 'Middle case': 0.3, 'Bottom cover': 0.4, 'Control board': 1, 'Small motor': 1, 'Angle sensor': 1, Gears: 1 }, box: VIEWS[0][0], view: VIEWS[0][1],
      start(p, X) {
        const b = X.b, clear = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false });
        // a clear scale on the tower
        const R = 22.6, s = new T.Shape(); s.moveTo(-R, -2.6); s.lineTo(R, -2.6); s.lineTo(R, 0); s.absarc(0, 0, R, 0, PI, false); s.lineTo(-R, -2.6); const hole = new T.Path(); hole.absarc(0, 0, 3.8, 0, PI * 2, true); s.holes.push(hole);
        const plate = new T.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false, curveSegments: 60 }); plate.rotateX(-PI / 2); X.shape(plate, '#eaf4ff', [AXLE, 27.15, 0], { m: 'glass', op: 0.16 });
        const q = 26, pic = C.canvas(q * 48, q * 27, (c, w, h) => {
          c.translate(w / 2, h - q * 2.7); c.strokeStyle = c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineCap = 'round';
          for (let d = 0; d <= 180; d += 5) { const f = d % 45 ? (d % 10 ? 1.1 : 1.8) : 2.9, x = Math.cos(d * RAD), y = -Math.sin(d * RAD); c.lineWidth = q * (d % 45 ? 0.16 : 0.34); c.beginPath(); c.moveTo(x * q * 22.1, y * q * 22.1); c.lineTo(x * q * (22.1 - f), y * q * (22.1 - f)); c.stroke(); }
          c.font = `700 ${q * 2.7}px Inter, Verdana, sans-serif`; for (let d = 0; d <= 180; d += 45) c.fillText(d + '', Math.cos(d * RAD) * q * 18.2 + (d ? 0 : q * 0.4), -Math.sin(d * RAD) * q * 18.2 - (d % 180 ? 0 : q * 1.5));
        });
        const face = new T.PlaneGeometry(48, 27); face.rotateX(-PI / 2); X.shape(face, '', [AXLE, 27.8, -10.8], { mat: new T.MeshBasicMaterial({ map: pic, transparent: true, depthWrite: false, toneMapped: false }), flat: true });
        // orange: the angle you want. green: the angle it has now
        const tri = (w, l) => { const g = new T.Shape(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.lineTo(0, l); g.closePath(); const e = new T.ExtrudeGeometry(g, { depth: 0.5, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.1, bevelSegments: 2 }); e.rotateX(PI / 2); return e; };
        X.want = b.group(AXLE, 30.6, 0); const m1 = X.shape(tri(3.6, 3.8), '', [0, 0, 26], { in: X.want, mat: clear(ORANGE, 1) }); m1.rotation.y = PI;
        X.now = b.group(AXLE, 31, 0); X.shape(tri(2.6, 2.6), '', [0, 0, 16.2], { in: X.now, mat: clear(GREEN, 1) });
        // the pulses in the orange wire: the longer they are, the larger the angle
        X.dash = C.canvas(128, 4, () => {}); X.dash.wrapS = T.RepeatWrapping; X.dash.repeat.set(9, 1); const mat = clear('#fff6bf', 1); mat.map = X.dash; X.shape(new T.TubeGeometry(new T.CatmullRomCurve3(WIRE.map((a) => C.V(...a))), 260, 0.72, 10), '', [0, 0, 0], { mat, flat: true });
        X.pulse = (deg) => { const c = X.dash.image.getContext('2d'), w = 18 + (deg / 180) * 56; c.clearRect(0, 0, 128, 4); c.fillStyle = '#fff'; c.fillRect(6, 0, w, 4); X.dash.needsUpdate = true; };
        // current from the board through the motor and back, and what the angle sensor tells the board
        const red = (z) => [[-1, 9.6, z * 3.3], [-1, 7.4, z * 3.35], [-1.4, 4.4, z * 3.7], [-2.6, 2.2, z * 3.6], [-4.2, 1.8, z * 3.5], [-5.6, 1.9, z * 3.3]], over = { over: true };
        X.i1 = X.flow(red(1), 7, '#ffe14d', 0.75, over); X.i2 = X.flow(red(-1).reverse(), 7, '#ffe14d', 0.75, over); X.tell = X.flow([[2.7, 12.6, 0], [2.7, 10.4, 0], [3.4, 9.7, 0], [5.8, 10.8, 0]], 5, GREEN, 0.7, over);
        // a wheel that turns faster than the eye can see gets a blurred rim instead of teeth
        X.blur = WHEELS.map(([, , , x, c, L]) => { const g = b.group(x, 0, 0); g.visible = false; L.forEach(([y0, y1, r, R2]) => { const h = y1 - y0, y = (y0 + y1) / 2; b.rod(r, r, h, c, 0, y, 0, { in: g, n: 64 }); b.rod(R2, R2, h - 0.04, c, 0, y, 0, { in: g, n: 64, op: 0.45 }).castShadow = false; }); return g; });
        X.arrow = b.group(AXLE, 31.2, 0); const w = new T.Shape(); [[-6.5, -0.7], [-2.6, -0.7], [-2.6, -1.9], [0, 0], [-2.6, 1.9], [-2.6, 0.7], [-6.5, 0.7]].forEach((a, i) => w[i ? 'lineTo' : 'moveTo'](...a)); const e = new T.ExtrudeGeometry(w, { depth: 0.7, bevelEnabled: false }); e.rotateX(-PI / 2); X.shape(e, '#ff5a4d', [-3.2, 0, 13], { in: X.arrow, em: '#ff5a4d', ei: 0.4 });
        // the angle sensor: where the spring touches the ring, and the way it has gone from 0 degrees
        X.pt = b.group(AXLE, 12.9, 0); X.touch = X.glow(GREEN, 2.6, [3.35, 0.2, 0]); X.pt.add(X.touch.m); const way = new T.RingGeometry(2.8, 3.9, 90, 1, -PI / 2, PI); way.rotateX(-PI / 2); X.way = X.shape(way, '', [AXLE, 12.72, 0], { mat: clear(GREEN, 0.75), flat: true });
        X.cup = p.pcs.find((k) => k.n === 'Angle sensor').mats.filter((k) => /smooth_black/.test(k.name)); p.pcs[0].mats.forEach((k) => { if (/steel/.test(k.name)) SoCoModels.see(k, 1); }); // the screws stay solid
        X.a = 90; X.s = 0; X.turns = 0; X.dt = 0.016; X.hit = -1; X.was = 0; X.old = 90; X.pulse(90);
      },
      tick(p, X, v, dt) {
        const [box, view, max] = VIEWS[v.look || 0]; if (v.look !== X.was) { X.was = v.look; X.look(box, view); X.cup.forEach((m) => SoCoModels.see(m, v.look === 2 ? 0.25 : 1)); }
        if (v.a !== X.old) { X.old = v.a; X.turns = 0; X.pulse(v.a); }
        if (v.push) { v.push = 0; if (X.hit < 0) { X.hit = 0; X.from = X.a; X.dir = X.a > 90 ? -1 : 1; X.turns = 0; } }
        const was = X.a;
        if (X.hit >= 0) { X.hit += dt; const k = Math.min(1, X.hit / 0.6); X.a = X.from + X.dir * 32 * k * k * (3 - 2 * k); X.s = (X.a - was) / dt; if (X.hit > 1) { X.hit = -1; X.s = 0; } } // a push
        else { const e = v.a - X.a, w = Math.sign(e) * Math.min(max, Math.abs(e) * 5 + max * 0.02); X.s += (w - X.s) * Math.min(1, dt * 14); X.a += X.s * dt; if (Math.abs(v.a - X.a) < 0.1 && Math.abs(X.s) < 1.6) { X.a = v.a; X.s = 0; } } // the board: a big difference = full speed, a small one = slowly, none = stop
        X.turns += (Math.abs(X.a - was) / 360) * G0; const a = (X.a - 90) * RAD, run = X.hit < 0 && X.s ? Math.sign(X.s) : 0;
        p.h('Gears', 'horn').turn('y', a); p.h('Arm', 'horn').turn('y', a + PI); p.h('pot').turn('y', a); X.now.rotation.y = X.arrow.rotation.y = a + PI; X.want.rotation.y = (v.a + 90) * RAD;
        X.dt += (dt - X.dt) * 0.1; WHEELS.forEach(([n, k, z], i) => { const f = (Math.abs(X.s * k) * X.dt * z) / 360, g = X.blur[i]; const away = v.look === 2 && i > 0; g.visible = !away && f > (g.visible ? 0.3 : 0.4); p.h(n).show(!g.visible && !away).turn('y', a * k); });
        X.pt.rotation.y = a; X.touch.set(v.look === 2 ? 0.9 : 0); X.way.visible = v.look === 2; X.way.geometry.setDrawRange(0, 6 * Math.round(X.a / 2));
        X.dash.offset.x -= dt * 0.9; X.i1.set(run * 0.9); X.i2.set(run * 0.9); X.tell.set(0.35); X.arrow.visible = X.hit >= 0; X.arrow.scale.set(X.dir || 1, 1, 1);
        X.tone(run ? 70 + Math.abs(X.s) * 3.2 : 0, 0.006);
      },
      read: (v, X) => {
        const dot = (c) => `<span style="color:${c}">●</span>`, o = `${dot(ORANGE)} Wanted: <b>${v.a}°</b> &nbsp; ${dot(GREEN)} Now: <b>${X ? Math.round(X.a) : 90}°</b><br>`; if (X && X.hit >= 0) return o + 'Somebody pushes the arm away.';
        if (v.look === 2) return o + 'Three gears are taken out here, so you can look into the sensor. The spring slides over the black ring.'; return o + (X && X.s ? `Not the same, so the motor runs. It has made <b>${Math.round(X.turns)}</b> turns.` : 'The same, so the motor stops. The arm stays where it is.');
      },
    },
    quiz: ['How is a servo different from a simple motor?', 'It turns to an exact angle and stays there', 'It has no gears', 'It only works at night'],
    win: 'You built a servo.',
  });
})();
