/* Distance sensor */
(function () {
  'use strict';
  const C = window.SoCoClass, P = C.P, PI = Math.PI, T = window.THREE;
  const Y = 16.95, CONE = 4.2, FRONT = 8.9, F = -3.12, B = -5.24;                         // middle of the two eyes, rim of the cones, front of the cans, copper on the front and on the back of the board (mm)
  const WALL = (cm) => FRONT + cm * 0.5, SLOW = 0.6, BEAT = 1 / 3, OUT = '#3f8cff', BACK = '#ff8412';   // the wall is drawn 20 times closer; one thousandth of a second takes 0.6 seconds; three pushes a second
  const at = (z, l) => l.map((q) => [q[0], q[1], z]);
  // the ways of the signals: the real copper lines of the board
  const WAYS = {
    trig: [[-1.27, 0.3, -9.05], [-1.27, 8.2, -9.05], [-1.27, 8.75, -8.2], [-1.27, 8.25, -5.3], ...at(F, [[-1.27, 8.25], [-1.3, 10.4], [2.5, 14.2]]), [2.5, 14.2, B], [2.59, 14.5, B]],
    send: [[-2.49, 14.5, B], [-2.5, 14.2, B], ...at(F, [[-2.5, 14.2], [-3.3, 15], [-21.1, 15]]), [-21.1, 15, B], [-21.1, 18.8, B], ...at(F, [[-21.1, 18.8], [-16.1, 18.8], [-13.1, 21.8], [-13, 22]])],
    hear: [...at(F, [[13, 22], [13.1, 18.8], [8.7, 14.4], [8.7, 12.6]]), [8.7, 12.6, B], [7.8, 12.6, -5.9], ...at(B, [[7, 12.6], [7.1, 13], [6.1, 14], [6.1, 15.8], [6.9, 16.6]]), [7.8, 16.85, -6.2], ...at(B, [[8.6, 16.85], [13.1, 16.8], [15.46, 14.4]]), [15.2, 16.5, -6], [14.4, 18.6, -6], ...at(B, [[14.19, 19.65], [12.1, 19.6], [8.7, 23]]),
      [7.8, 23.3, -5.9], ...at(B, [[7, 23.3], [5.5, 23.2], [3.3, 25.4], [-13.3, 25.4], [-15.5, 23.2], [-17.3, 23.2], [-17.3, 20.2], [-15.9, 18.8]]), [-16.8, 17, -6], [-17.3, 15, -6], ...at(B, [[-17.3, 13.6], [-17.3, 10.4]]), ...at(F, [[-17.3, 10.4], [-14.7, 10.4], [-11.5, 10.2], [-8.7, 13.2], [0.5, 13.2], [2.1, 14.8], [3.3, 14.8], [3.9, 14.2]]), [3.9, 14.2, B], [3.86, 14.6, B]],
    echo: [[1.32, 14.5, B], [1.3, 14, B], [1.3, 8.4, B], [1.27, 8.75, -8.2], [1.27, 8.2, -9.05], [1.27, 0.3, -9.05]],
  };

  /* one front of the sound: a piece of a round shell that grows. What has passed the wall is folded back, as on a mirror: that is what a real echo does */
  const ROWS = [[0, 0.2], [3.2, 0.2], [3.5, 0.7], [4.5, 0.7], [4.8, 0.2], [7.4, 0.2], [7.7, 0.7], [8.7, 0.7], [9, 0.2], [11.4, 0.2], [11.7, 1], [13, 1]], N = 56, R0 = 3.5 / Math.sin((13 / 180) * PI);
  function shell(X) {
    const g = new T.BufferGeometry(), I = [], pos = new Float32Array(ROWS.length * N * 3), col = new Float32Array(ROWS.length * N * 4); for (let r = 0; r < ROWS.length - 1; r++) for (let i = 0; i < N; i++) { const a = r * N + i, b = r * N + ((i + 1) % N), c = a + N, d = b + N; I.push(a, b, d, a, d, c); }
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 4)); g.setIndex(I); const m = X.shape(g, '#fff', [0, 0, 0], { flat: true, mat: new T.MeshBasicMaterial({ vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false }) }); m.frustumCulled = false; m.visible = false; m.receiveShadow = false;
    const c1 = new T.Color(OUT), c2 = new T.Color(BACK), ax = new T.Vector3(), sx = new T.Vector3(), up = new T.Vector3(0, 1, 0);
    return (way, all, wall) => {                                                             // way: how far it has flown (mm), all: the whole way to the other eye
      m.visible = way > 0 && way < all; if (!m.visible) return; ax.set(26, 0, 2 * (wall - CONE)).normalize(); sx.crossVectors(up, ax); const o = [-13 - ax.x * R0, Y, CONE - ax.z * R0], r = R0 + way, fade = (1 - 0.45 * (way / all)) * Math.min(1, way / 3) * Math.min(1, (all - way) / 5);
      ROWS.forEach(([t, k], j) => { const c = Math.cos((t / 180) * PI) * r, s = Math.sin((t / 180) * PI) * r; for (let i = 0; i < N; i++) { const a = (i / N) * 2 * PI, u = Math.cos(a) * s, v = Math.sin(a) * s, n = j * N + i; let z = o[2] + ax.z * c + sx.z * u; const back = z > wall; if (back) z = 2 * wall - z; pos[n * 3] = o[0] + ax.x * c + sx.x * u; pos[n * 3 + 1] = o[1] + v; pos[n * 3 + 2] = z; const q = back ? c2 : c1; col[n * 4] = q.r; col[n * 4 + 1] = q.g; col[n * 4 + 2] = q.b; col[n * 4 + 3] = k * fade; } });
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
    };
  }
  /* a sheet one can draw on again and again */
  function sheet(X, w, h, W, H, a, o) { const c = document.createElement('canvas'); c.width = W; c.height = H; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = X.shape(new T.PlaneGeometry(w, h), '#fff', a, Object.assign({ flat: true, mat: new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }) }, o)); m.receiveShadow = false; return { m, draw(f) { const x = c.getContext('2d'); x.clearRect(0, 0, W, H); f(x, W, H); t.needsUpdate = true; } }; }
  const face = (ms, going) => (x, W) => {
    const c = W / 2, ang = (v) => (v / 6) * 2 * PI - PI / 2; x.fillStyle = '#fbfbf7'; x.beginPath(); x.arc(c, c, c - 2, 0, 7); x.fill(); x.lineCap = 'round';
    for (let i = 0; i < 30; i++) { const a = ang(i / 5), big = i % 5 === 0; x.strokeStyle = '#2a3350'; x.lineWidth = big ? 6 : 3; x.beginPath(); x.moveTo(c + Math.cos(a) * c * 0.95, c + Math.sin(a) * c * 0.95); x.lineTo(c + Math.cos(a) * c * (big ? 0.86 : 0.9), c + Math.sin(a) * c * (big ? 0.86 : 0.9)); x.stroke(); if (big) { x.fillStyle = '#2a3350'; x.font = `700 ${W * 0.09}px Inter, Verdana, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i / 5, c + Math.cos(a) * c * 0.73, c + Math.sin(a) * c * 0.73 + 2); } }
    x.strokeStyle = going ? OUT : BACK; x.lineWidth = W * 0.035; x.beginPath(); x.arc(c, c, c * 0.56, ang(0), ang(Math.max(0.02, ms))); x.stroke(); x.strokeStyle = '#d42a2a'; x.lineWidth = 6; x.beginPath(); x.moveTo(c + Math.cos(ang(ms)) * c * 0.45, c + Math.sin(ang(ms)) * c * 0.45); x.lineTo(c + Math.cos(ang(ms)) * c * 0.9, c + Math.sin(ang(ms)) * c * 0.9); x.stroke();
    x.fillStyle = '#16203c'; x.font = `800 ${W * 0.2}px Inter, Verdana, sans-serif`; x.fillText(ms.toFixed(1), c, c - W * 0.045); x.font = `600 ${W * 0.056}px Inter, Verdana, sans-serif`; x.fillText('thousandths', c, c + W * 0.085); x.fillText('of a second', c, c + W * 0.145);
  };

  C.part('distance', {
    n: 'Distance sensor', tag: 'Measures like a bat', model: 'distance', view: [0.45, 0.4, 1], size: '45 mm wide and 20 mm high, without the pins',
    what: 'It sends a sound so high that you cannot hear it, and waits for the echo. The longer the echo takes, the farther away the thing is.',
    pieces: [
      P('Four pins', 'Power, ground, TRIG and ECHO. TRIG says “measure now”. ECHO stays on for as long as the sound is on its way.', 'has four names: power, ground, TRIG and ECHO', { out: [33, 0, 8] }),
      P('Board', 'It holds the two round “eyes”. Three chips sit on its back: one drives the sender, one makes the weak echo stronger, one measures the time.', 'holds the two round eyes and has three chips on its back', { out: [0, 0, 0] }),
      P('Clock crystal', 'It ticks very evenly, millions of times a second, so the time can be measured.', 'ticks like a clock', { out: [0, 7, 4] }),
      P('Sender', 'A thin disc with a small cone. Electricity makes it shake 40 000 times a second, and it sends the sound out.', 'sends the sound out', { out: [-20, 5, 4], sym: 'eye' }),
      P('Receiver', 'It listens for the echo that comes back. The echo shakes its disc, and that makes a tiny bit of electricity.', 'listens for the echo', { out: [20, 5, 4], sym: 'eye' }),
      P('Two cans with mesh', 'Aluminium cans protect the thin discs. The fine mesh lets the sound through and keeps dust and fingers out.', 'protects the thin discs, but lets the sound through', { out: [0, 25, 0] }),
    ],
    demo: {
      t: 'Move the wall. The sender calls, the sound flies to the wall, and the receiver hears the echo. In real life the sound is 600 times faster and the wall is 20 times farther away.',
      ui: [{ k: 'd', type: 'range', label: 'Distance to the wall', min: 10, max: 100, step: 5, v: 60, unit: ' cm' }],
      xray: { 'Two cans with mesh': 0.14 }, box: [[-30, 0, -9], [30, 46, 63]], view: [-1, 0.6, 0.4],
      eyes: [['All'], ['The two eyes', [[-21, 7, -3], [21, 27, 12]], [-1, 0.5, 0.62]], ['The chips behind', [[-23, 0, -10], [23, 27, -4]], [0.52, 0.3, -1]]],
      start(p, X) {
        // the wall, a board on two feet, and an arrow on the desk that shows the distance
        X.wall = X.b.group(0, 0, 40); X.b.box(46, 33, 4, '#e6ddcd', 0, 17.5, 2, { m: 'soft', in: X.wall }); for (const s of [-1, 1]) X.b.box(4, 2.4, 15, '#7d8798', s * 15, 1.2, 2, { in: X.wall });
        X.bar = X.b.box(1, 0.3, 1, '#ffd21f', -27, 0.3, 0, { flat: true, e: 0.02 }); X.tips = [1, -1].map((s) => X.b.rod(0, 1.5, 2.6, '#ffd21f', -27, 0.45, 0, { r: [s * PI / 2, 0, 0], flat: true })); X.sign = sheet(X, 17, 6.4, 340, 128, [-32.5, 0.35, 0]); X.sign.m.rotation.set(-PI / 2, -PI / 2, 0, 'YXZ');
        // the stopwatch on its stand; seen from behind the board it would only be in the way, so there it is hidden
        const st = X.b.group(0, 0, 0), eye = new T.Vector3(), w = X.b.group(31, 42, 25, '', st); X.bar.frustumCulled = false; X.bar.onBeforeRender = (r, sc, cam) => { st.visible = X._g.worldToLocal(eye.copy(cam.position)).z > -15; }; w.rotation.set(-0.42, Math.atan2(-1, 0.3), 0, 'YXZ'); X.b.cyl(12, 12, 4, '#cfd5dd', 0, 0, 0, { m: 'metal', r: [PI / 2, 0, 0], in: w }); X.b.rod(1.1, 1.1, 2.4, '#aeb6c2', 0, 13, 0, { m: 'metal', in: w }); X.b.cyl(2.1, 2.1, 2.2, '#d42a2a', 0, 15, 0, { in: w }); X.dial = sheet(X, 21.6, 21.6, 420, 420, [0, 0, 2.05], { in: w });
        X.b.rod(0.9, 0.9, 32, '#aeb6c2', 32, 16, 24.7, { m: 'metal', in: st }); X.b.cyl(6, 6.4, 1.6, '#3a4152', 32, 0.8, 24.7, { in: st });
        X.fronts = [0, 1, 2].map(() => shell(X)); X.t0 = 0; X.was = -1; X.cm = -1;
        // the signals on the board, and soft lights on the chips and pins that work just now
        const f = (k, n, c) => X.flow(WAYS[k], n, c, 0.62, { round: 0.05 }); X.f = { trig: f('trig', 9, '#ffe23a'), send: f('send', 18, '#7db8ff'), hear: f('hear', 60, '#ffab4a'), echo: f('echo', 8, '#7dffa8') };
        X.g = { count: X.glow('#ffc531', 12.5, [1.5, 17.6, -10.2]), trig: X.glow('#ffe23a', 8, [-1.27, 4, -9.2]), echo: X.glow('#5dff98', 8, [1.27, 4, -9.2]), drive: X.glow('#4f9bff', 12.5, [-16.9, 17.6, -10.2]), amp: X.glow('#ff9a3a', 12.5, [19.5, 17.6, -10.2]) };
      },
      tick(p, X, v, dt) {
        const ms = (v.d * 2) / 34.3, fly = ms * SLOW, wall = WALL(v.d), all = Math.hypot(26, 2 * (wall - CONE)), first = 0.55; if (X.cm !== v.d) {
          X.cm = v.d; X.t0 = 0; X.wall.position.z = wall; const len = wall - FRONT; X.bar.scale.z = Math.max(0.2, len - 3); X.bar.position.z = FRONT + len / 2; X.tips[0].position.z = wall - 1.3; X.tips[1].position.z = FRONT + 1.3; X.sign.m.position.z = FRONT + Math.max(len / 2, 6); X.sign.draw((x, W, H) => { x.fillStyle = '#ffffff'; x.font = '800 92px Inter, Verdana, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${v.d} cm`, W / 2, H / 2 + 4); });
        }
        X.t0 += dt; if (X.t0 > first + fly + 3 * BEAT + 1.5) X.t0 = 0; const t = X.t0, push = (from) => { const q = (t - from) / BEAT + 0.5; return q > 0 && q < 3 ? Math.sin(q * PI) ** 2 : 0; };      // three pushes, the middle of the first one is at "from"
        const s = push(first), r = push(first + fly), go = t >= first && t < first + fly, now = Math.max(0, Math.min(ms, (t - first) / SLOW));
        p.h('sender').move(0, 0, 2.3 * s).light(OUT, 1.3 * s); p.h('receiver').move(0, 0, 1.6 * r).light(BACK, 1.3 * r); X.fronts.forEach((f, i) => f(((t - first - i * BEAT) / fly) * all, all, wall));
        // the chip counts the ticks of the crystal from the call to the echo
        p.h('chip').light('#ffb52e', go ? 0.025 : 0); X.g.count.set(go ? 0.6 : 0); p.h('crystal').light('#ffe08a', go ? 0.18 + 0.18 * Math.sin(t * 2 * PI * 2.5) : 0.04); const f = X.f, g = X.g; f.trig.set(t < 0.4 ? 0.9 : 0); g.trig.set(t < 0.4 ? 0.8 : 0); const sending = t > 0.3 && t < first + 2.5 * BEAT, hearing = t > first + fly - 0.1 && t < first + fly + 3 * BEAT;
        f.send.set(sending ? 0.7 : 0); g.drive.set(sending ? 0.7 : 0); f.hear.set(hearing ? 0.35 : 0); g.amp.set(hearing ? 0.7 : 0); f.echo.set(go ? 0.9 : 0); g.echo.set(go ? 0.8 : 0);
        const key = Math.round(now * 40) + (go ? 0.5 : 0); if (key !== X.was) { X.was = key; X.dial.draw(face(now, now < ms)); }
      },
      read: (v) => `The echo takes <b>${((v.d * 2) / 34.3).toFixed(1)} thousandths</b> of a second → ${v.d} cm`,
    },
    quiz: ['The echo takes longer to come back. What does it mean?', 'The thing is farther away', 'The thing is closer', 'The battery is empty'],
  });
})();
