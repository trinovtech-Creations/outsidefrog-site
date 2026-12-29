/* Screen */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, PI = Math.PI;
  /* The demo: one point of the picture floats above the screen, 300 times larger. Its layers lie in the true order: white light, a film with lines, a liquid with tiny rods, a second film whose lines
     run across, three colour windows. Only the rods are drawn far too large. Places in mm: right, up, front */
  const S = 60, Z0 = -7, Y = { light: 35, low: 40.4, rod: 44.6, step: 3.1, high: 67, win: 71 }, SPOT = [0, 9.05, -2.4], RODS = 7, ROW = S / 3, KEY = ['r', 'g', 'b'], LIT = ['#ff1a10', '#08d63c', '#1f48ff'], DARK = ['#4a1512', '#123c1d', '#141d52'];
  const NAMES = [['black', 0, 0, 0], ['grey', 50, 50, 50], ['white', 100, 100, 100], ['red', 100, 0, 0], ['orange', 100, 45, 0], ['yellow', 100, 95, 0], ['light green', 55, 100, 0], ['green', 0, 100, 0], ['light blue (cyan)', 0, 95, 100], ['sky blue', 35, 70, 100], ['blue', 0, 0, 100], ['purple', 55, 0, 85], ['pink (magenta)', 100, 0, 95], ['pink', 100, 60, 75], ['brown', 50, 25, 0], ['dark green', 0, 45, 0], ['dark blue', 0, 0, 45], ['dark red', 45, 0, 0]];
  const WHY = { yellow: 'Red and green light together look yellow.', white: 'All three colours together look white.', black: 'No window lets light through, but the lamps are still on.', 'light blue (cyan)': 'Green and blue light together look light blue.', 'pink (magenta)': 'Red and blue light together look pink.', orange: 'A lot of red and a little green light look orange.', brown: 'Brown is dark orange.' };
  const AXIS = new T.Vector3(0, 1, 0), M4 = new T.Matrix4(), Q = new T.Quaternion(), D = new T.Vector3(), O = new T.Vector3(), ONE = new T.Vector3(1, 1, 1);

  C.part('screen', {
    n: 'Screen', tag: 'Shows what the AI sees', model: 'screen', view: [0.2, 0.62, 1], focus: [[-53, 0, -34], [53, 9, 40]], size: '106 mm wide, 68 mm high and only 9 mm thick. The picture is 95 mm by 54 mm.', row: 230,
    what: 'A screen is a sandwich of thin sheets. White light from the back shines through tiny red, green and blue windows. The three colours mix to make every picture.',
    pieces: [
      P('Driver board', 'The picture comes in through the flat cable. The board sends it on to the glass and feeds the lamps. Its chips sit on the back.', 'carries the chips and the flat cable', { out: [0, 0, 0] }),
      P('Metal back', 'A thin steel tray with a white frame. It holds the sheets. The white sheet in it works like a mirror and sends lost light to the front.', 'is a thin steel tray', { out: [0, 17, 0] }),
      P('Light plate with lamps', 'Seven small lamps shine into the edge of a clear plate. Tiny dots in the plate send the light to the front.', 'makes the light', { out: [0, 37, 0] }),
      P('Spreading sheets', 'One sheet spreads the light, so you do not see single dots. Two sheets with very fine ribs turn the light towards your eyes.', 'spreads the light', { out: [0, 57, 0] }),
      P('Liquid crystal sheet', 'Glass with a very thin layer of liquid on it. Tiny rods swim in it, far too small to see. Electricity turns them, so that more or less light gets through.', 'has tiny rods that turn in a liquid', { out: [0, 78, 0] }),
      P('Red, green and blue windows', 'Every point of the picture has three tiny windows: red, green and blue. In a real screen this glass is glued to the one below it.', 'gives the colours', { out: [0, 99, 0] }),
      P('Front glass', 'Hard, clear glass with a black border. It protects the sheets below. Fine lines on its back, almost invisible, feel your finger.', 'is clear and hard', { out: [0, 120, 0] }),
    ],
    demo: {
      t: 'Here is one point of the picture, 300 times larger. We draw the tiny rods even larger. They let more or less of the white light from below through to the three windows. Can you make yellow? And white?',
      ui: [{ k: 'r', type: 'range', label: 'Red', min: 0, max: 100, step: 5, v: 100, unit: '%' }, { k: 'g', type: 'range', label: 'Green', min: 0, max: 100, step: 5, v: 40, unit: '%' }, { k: 'b', type: 'range', label: 'Blue', min: 0, max: 100, step: 5, v: 0, unit: '%' }, { k: 'on', type: 'toggle', on: 'Switch the lamps off', off: 'Switch the lamps on', v: 1 }],
      box: [[-46, 2, -28], [46, 86, 32]], view: [0.16, 0.5, 1],
      eyes: [['All'], ['The windows', [[-31, 65, -38], [31, 81, 24]], [0.12, 1.1, 1]], ['The rods', [[-32, 33, -38], [32, 73, 24]], [0.05, 0.14, 1]]],
      start(p, X) {
        const b = X.b, flat = (o) => new T.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide }, o)); X.o = [1, 0.4, 0]; X.l = 1; X.key = ''; X.dim(0.62);
        // the plate with the white light, and the two films
        X.plate = b.box(S + 4, 3, S + 4, '#c9cdcc', 0, Y.light, Z0, { e: 0.8, em: '#fff9ea', ei: 0.9 });
        const lines = C.canvas(256, 256, (c, w) => { c.fillStyle = 'rgba(34,40,52,.16)'; c.fillRect(0, 0, w, w); c.fillStyle = 'rgba(16,20,30,.34)'; for (let i = 0; i < 30; i++) c.fillRect((i + 0.3) * (w / 30), 0, 3, w); });
        [[Y.low, 0], [Y.high, PI / 2]].forEach(([y, a]) => { const m = b.put(new T.PlaneGeometry(S + 2, S + 2), '', 0, y, Z0, { mat: flat({ map: a ? lines.clone() : lines }), flat: true, r: [-PI / 2, 0, a] }); m.renderOrder = a ? 4 : 1; });
        // the rods: they lie like a winding staircase when light may pass, and stand up when it may not
        X.rods = [0, 1, 2].map((i) => { const at = []; for (let j = 0; j < RODS; j++) { const odd = j % 2; for (let z = odd ? -18 : -24; z <= 24; z += 12) for (let x = odd ? -3.2 : -6.4; x <= 6.5; x += 6.4) at.push([(i - 1) * ROW + x, Y.rod + j * Y.step, Z0 + z, j / (RODS - 1), j && j < RODS - 1 ? 1 : 0.86]); }
          const m = new T.InstancedMesh(new T.CapsuleGeometry(0.82, 4.1, 3, 9), C.mat('#a9bcda', { m: 'plastic', mm: 1 }), at.length); m.userData.at = at; m.frustumCulled = false; m.receiveShadow = true; X._g.add(m); return m; });
        // the light on its way: white through the liquid, then in colour
        const fade = C.canvas(4, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), prism = () => new T.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1, true).rotateY(PI / 4);
        const beam = (x, y0, y1, mat, k) => { const m = b.put(prism(), '', x, (y0 + y1) / 2, Z0, { mat, flat: true }); m.scale.set(ROW - 3, y1 - y0, S - 4); m.renderOrder = k; m.receiveShadow = false; return mat; };
        X.white = [0, 1, 2].map((i) => beam((i - 1) * ROW, Y.light + 1.6, Y.high - 0.1, flat({ color: '#ffffff', opacity: 0.1 }), 2)); X.pass = [0, 1, 2].map((i) => beam((i - 1) * ROW, Y.high + 0.1, Y.win - 1.2, flat({ color: '#ffffff', opacity: 0.4 }), 5)); X.out = [0, 1, 2].map((i) => beam((i - 1) * ROW, Y.win + 0.8, Y.win + 19, flat({ color: LIT[i], map: i ? fade.clone() : fade, opacity: 0.6 }), 6));
        // the black grid with its three windows
        b.plate(S + 4, S + 4, 2.4, '#15161a', 0, Y.win, Z0, [-1, 0, 1].map((k) => ({ x: k * ROW, z: 0, w: ROW - 2.6, d: S - 3, r: 0.8 })), { cr: 1.4 });
        X.win = [0, 1, 2].map((i) => b.put(new T.BoxGeometry(ROW - 2.7, 1.5, S - 3.1), DARK[i], (i - 1) * ROW, Y.win, Z0, { m: 'gloss', em: LIT[i], ei: 0 }));
        // the little square on the screen, and the lines that show: this is the same place, larger
        const a = 1.6, e = S / 2 + 2, y1 = Y.light - 1.5, lo = [[-a, -a], [a, -a], [a, a], [-a, a]].map((q) => [SPOT[0] + q[0], SPOT[1], SPOT[2] + q[1]]), hi = [[-e, -e], [e, -e], [e, e], [-e, e]].map((q) => [q[0], y1, Z0 + q[1]]), g = new T.BufferGeometry(); lo.forEach((q, i) => b.wire([q, hi[i]], 0.16, '#ffc531', { em: '#ffc531', ei: 0.55, flat: true }));
        g.setAttribute('position', new T.Float32BufferAttribute([0, 1, 2, 3].flatMap((i) => { const j = (i + 1) % 4; return [lo[i], lo[j], hi[j], lo[i], hi[j], hi[i]].flat(); }), 3)); b.put(g, '', 0, 0, 0, { mat: flat({ color: '#ffe9a8', opacity: 0.09 }), flat: true }).receiveShadow = false;
        // the real screen shows the mixed colour
        X.was = p.h('screen').mats.map((m) => [m, m.map, m.emissiveMap]); X.s = p.h('screen').screen(480, 272);
      },
      tick(p, X, v, dt) {
        const f = Math.min(1, dt * 7), near = (x, w) => (Math.abs(w - x) < 0.004 ? w : x + (w - x) * f), was = X.o.slice(); X.l = near(X.l, v.on ? 1 : 0); KEY.forEach((k, i) => { X.o[i] = near(X.o[i], v[k] / 100); }); const key = [...X.o, X.l].map((q) => q.toFixed(3)).join(); if (key === X.key) return; const first = !X.key; X.key = key;
        X.rods.forEach((m, i) => { if (!first && was[i] === X.o[i]) return; m.userData.at.forEach(([x, y, z, t, k], n) => { const up = (1 - X.o[i]) * k * (PI / 2), turn = (t * PI) / 2; D.set(Math.cos(up) * Math.sin(turn), Math.sin(up), Math.cos(up) * Math.cos(turn)); M4.compose(O.set(x, y, z), Q.setFromUnitVectors(AXIS, D), ONE); m.setMatrixAt(n, M4); }); m.instanceMatrix.needsUpdate = true; });
        X.plate.material.emissiveIntensity = 0.92 * X.l; X.o.forEach((o, i) => { const k = o * X.l; X.white[i].opacity = 0.13 * X.l; X.pass[i].opacity = 0.42 * k; X.out[i].opacity = 0.62 * k; X.win[i].material.emissiveIntensity = 1.05 * k; });
        const c = X.o.map((o) => Math.round(o * X.l * 255)); X.s.draw((x, w, h) => { x.fillStyle = `rgb(${c})`; x.fillRect(0, 0, w, h); x.lineWidth = 3.4; x.strokeStyle = '#10131a'; x.strokeRect(w / 2 - 8, h / 2 - 8, 16, 16); x.lineWidth = 1.6; x.strokeStyle = '#ffffff'; x.strokeRect(w / 2 - 8, h / 2 - 8, 16, 16); });
      },
      stop(p, X) { X.was.forEach(([m, a, e]) => { const t = m.emissiveMap || m.map; m.map = a; m.emissiveMap = e; m.needsUpdate = true; if (t && t !== a && t !== e) t.dispose(); }); },
      read(v) {
        if (!v.on) return 'The lamps are off. The screen is <b>black</b>, even with open windows.';
        let n = '', best = 27; NAMES.forEach(([t, r, g, b]) => { const d = Math.hypot(v.r - r, v.g - g, v.b - b); if (d < best) { best = d; n = t; } }); return n ? `You made <b>${n}</b>. ${best < 16 && WHY[n] ? WHY[n] : ''}` : 'A mix of your own. What would you call it?';
      },
    },
    quiz: ['Which three colours make all the others on a screen?', 'Red, green and blue', 'Red, yellow and black', 'Pink, grey and brown'],
    win: 'You built a screen.',
  });
})();
