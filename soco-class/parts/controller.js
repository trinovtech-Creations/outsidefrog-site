/* SoCo Controller, the brain of the kit, the public edition: it stays shut (client, 1-Jan-2027). All places in millimetres: [right, up, towards the viewer] */
(function () {
  'use strict';
  const C = window.SoCoClass, P = C.P, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // the programs of the demo: what the line says, for how many seconds we show it, what it does to P0
  const PROG = [
    [['START', 0.9], ['SET P0 = 1', 1.3, 1], ['WAIT 60 s', 60], ['END', 1, 0]],
    [['START', 0.9], ['SET P0 = 0', 1.3, 0], ['WAIT 60 s', 60], ['END', 1, 0]],
    [['START', 0.9], ['WHILE 1 = 1', 0.35], ['{', 0.35], ['SET P0 = 1', 0.6, 1], ['WAIT 1 s', 1], ['SET P0 = 0', 0.6, 0], ['WAIT 1 s', 1], ['}', 0.35], ['END', 1, 0]],
  ];
  const TELL = { START: () => 'The program begins.', END: () => 'The program is over.', WHILE: () => 'Always true, so { to } runs again and again.', '{': () => 'The lines from here to } belong together.', '}': () => 'Back to the line with WHILE.', SET: (on) => `The Controller switches P0 <b>${on ? 'on' : 'off'}</b>.`, WAIT: (on) => `The light stays <b>${on ? 'on' : 'off'}</b>.` };

  // the scene: the breadboard stands at the right side as in the kit photos, the light in columns 8 and 9
  const BOARD = [167.6, 0], COL = 8, FAR = [[[-77, 0, -42], [124, 30, 42]], [0.08, 0.95, 1]];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), long = (L) => L.reduce((s, a, i) => s + (i ? dist(a, L[i - 1]) : 0), 0), dense = (L) => L.flatMap((a, i) => { if (!i) return [a]; const b = L[i - 1], n = Math.max(1, Math.round(dist(a, b) / 9)); return Array.from({ length: n }, (_, k) => b.map((q, j) => q + ((a[j] - q) * (k + 1)) / n)); });

  /* the Controller's own screen while a program runs, in its 320 x 240 dots; the words of the line are larger than on the real one */
  const paint = (s, no, all, words) => s.draw((x, W) => {
    const MINT = '#8ae4bb', box = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); }, put = (t, a, b, z, c, w, al) => { x.font = `${w} ${z}px Inter, Verdana, sans-serif`; x.fillStyle = c; x.textAlign = al || 'left'; x.fillText(t, a, b); };
    x.setTransform(W / 320, 0, 0, W / 320, 0, 0); x.textBaseline = 'middle'; box(0, 0, 320, 240, '#101916'); box(0, 0, 320, 38, '#223b30'); box(0, 0, 4, 38, MINT); put('Running', 13, 20, 21, '#edf6f2', 700); box(276, 13, 30, 13, '#a6bdb4'); box(278, 15, 26, 9, '#223b30'); box(278, 15, 21, 9, MINT); box(307, 16, 2.5, 7, '#a6bdb4');
    box(8, 47, 304, 36, '#192923'); put(`Line ${no} / ${all}`, 17, 66, 23, MINT, 700); x.beginPath(); x.moveTo(283, 55); x.lineTo(301, 65); x.lineTo(283, 75); x.fill(); box(8, 88, 304, 5, '#29463a'); box(8, 88, (304 * no) / all, 5, MINT);
    let z = 58; do { x.font = `700 ${z}px Inter, Verdana, sans-serif`; z -= 2; } while (x.measureText(words).width > 296 && z > 20); put(words, 160, 153, z + 2, '#edf6f2', 700, 'center'); box(0, 209, 320, 31, '#223b30'); put('OK Pause', 11, 225, 16, '#a6bdb4', 500); put('B4 Stop', 309, 225, 16, '#edf6f2', 600, 'right');
  });
  const soft = (k) => k * k * (3 - 2 * k);

  C.part('controller', {
    n: 'SoCo Controller', tag: 'The brain', model: 'controller', view: [-0.32, 0.88, 1], size: '16 cm long, 8½ cm wide and 3 cm high',
    what: 'This is the brain of the kit. It reads your code blocks one by one, and switches the lights, the buzzer and the motor on and off.',
    shut: true,
    pieces: ['Bottom case', 'Sockets', 'Screen', 'Buttons', 'Top cover'].map((n) => P(n, '', '', { out: [0, 0, 0] })),
    demo: {
      t: 'Choose a program. The Controller reads it line by line and switches the pin P0 on or off. The real Controller is much faster, we slow it down.',
      ui: [{ k: 'prog', type: 'pick', label: 'Program', list: ['Light on', 'Light off', 'Blink'], v: 0 }, { k: 'usb', type: 'toggle', on: 'Pull out the cable', off: 'Plug in the cable to charge it' }],
      props: ['breadboard', 'led', 'resistor-bent', 'jumper', 'jumper-f', 'usb-cable'], box: FAR[0], view: FAR[1],
      start(p, X) {
        const K = C.bench, at = (c, r) => K.hole(BOARD, c, r), x0 = at(COL, 'g')[0], x1 = x0 + 2.54, x2 = x1 + 12.7, zg = at(COL, 'g')[2], zh = at(COL, 'h')[2], zj = at(COL, 'j')[2], T0 = K.TOP;
        // the light and its resistor on the breadboard, two wires to the pins
        X.prop('breadboard', [BOARD[0], 0, BOARD[1]]); X.led = X.prop('led', [x0 + 1.27, T0 - 6, zg]); X.prop('resistor-bent', [x1 + 6.35, T0, zh]);
        const w1 = K.wire(X.b, p, K.pin(0, 0), K.up([x0, T0, zj]), '#1f9d57', { k: 17 }).pts, w2 = K.wire(X.b, p, K.pin(0, 2), K.up([x2, T0, zj]), '#1c1d21', { k: 24, side: [2, -5, 13] }).pts, top = (L) => L.map((q) => [q[0], q[1] + 0.75, q[2]]);
        X.halo = X.glow('#ff2010', 42, [x0 + 1.3, 27, zg]); X.red = X.spot('#ff3a28', [x0 + 1.3, 27, zg + 4], 60);
        // the current: from P0 through the light and the resistor to GND
        const OUT = [[80, 21.6, 21.9], ...top(w1), [x0, 12, zj], [x0, 6, zj], [x0, 6, zg], [x0, 10, zg], [x0, 25, zg], [x0 + 1.27, 26.9, zg], [x1, 25, zg], [x1, 10, zg], [x1, 6, zg], [x1, 6, zh], [x1, 10.6, zh], [x1 + 1.4, 12.1, zh], [x2 - 1.4, 12.1, zh], [x2, 10.6, zh], [x2, 6, zh], [x2, 6, zj], [x2, 12, zj], ...top(w2).reverse(), [80, 21.6, 26.98]];
        const flow = (L, c, mm) => { const d = dense(L), n = long(d); return { f: X.flow(d, Math.round(n / mm), c, 1.9, { round: 0 }), v: 34 / n }; };
        X.way = flow(OUT, '#ffd21f', 8);
        // the charging cable comes from the left
        const c = (X.cab = X.b.group()); c.add(X.prop('usb-cable', [-80, 21.7, -12.8], 90).g); X.wire([[-106, 21.7, -12.8], [-116, 21.2, -12.8], [-134, 12, -11], [-152, 2.6, -6], [-184, 1.8, 6], [-250, 1.8, 10], [-340, 1.8, -20], [-460, 1.8, -90]], '#eceae4', 3.4, { in: c }); X.c = 0;
        X.lit = [['run', 43.7, '#ffcb43', '255,190,40'], ['charge', 31.5, '#ff9638', '255,128,24']].map(([n, x, c, rgb]) => { // a lit lamp: the thin white plastic shines round it
          const map = C.canvas(64, 64, (q) => { const g = q.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, 0.85], [0.35, 0.45], [0.7, 0.12], [1, 0]].forEach(([k, a]) => g.addColorStop(k, `rgba(${rgb},${a})`)); q.fillStyle = g; q.fillRect(0, 0, 64, 64); });
          return { n, c, shine: X.b.put(new THREE.PlaneGeometry(13, 13), '', x, 28.86, -21.6, { mat: new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }), r: [-Math.PI / 2, 0, 0], flat: true }) };
        });
        // the screen shows the program; its own picture comes back when the page changes
        const s = p.h('screen'); X.maps = s.mats.map((m) => [m, m.map, m.emissiveMap]); X.scr = s.screen(960, 720);
        X.b.g.traverse((m) => { if (m.isMesh && m.material.userData.trans0) m.castShadow = false; }); X.prog = -1; X.first = 1; X.push = 0;
      },
      tick(p, X, v, dt) {
        // ---------- the program
        const L = PROG[v.prog], show = () => paint(X.scr, X.i + 1, L.length, L[X.i][0]);
        if (X.prog !== v.prog) { X.prog = v.prog; X.i = 0; X.left = L[0][1]; X.on = 0; X.push = X.first ? 0 : 1; if (!X.first) X.pop(); X.first = 0; show(); }
        if ((X.left -= dt) <= 0) { X.i = v.prog === 2 && X.i === 7 ? 1 : (X.i + 1) % L.length; const q = L[X.i]; X.left = q[1]; if (q[2] != null) X.on = q[2]; show(); }
        X.push = Math.max(0, X.push - dt * 3.2); p.h('key-ok').move(0, -0.8 * Math.sin(Math.PI * X.push), 0);
        // ---------- lights and current
        const on = X.on, run = 0.5 - 0.5 * Math.cos(X.t * 5); X.led.h('lamp').light('#ff1408', on * 1.35); X.halo.set(on * 0.5); X.red.set(on * 0.28);
        X.way.f.set(on ? X.way.v : 0);
        X.c = calm ? (v.usb ? 1 : 0) : Math.max(0, Math.min(1, X.c + (v.usb ? dt : -dt) * 1.8)); X.cab.position.x = -58 * (1 - soft(X.c)); X.cab.visible = X.c > 0;
        X.lit.forEach((l) => { const k = l.n === 'run' ? run : X.c === 1 ? 1 : 0; p.h(l.n).light(l.c, 2.4 * k); l.shine.material.opacity = k; });
      },
      stop(p, X) { X.maps.forEach(([m, a, b]) => { const t = m.emissiveMap || m.map; m.map = a; m.emissiveMap = b; m.needsUpdate = true; if (t && t !== a && t !== b) t.dispose(); }); },
      // the first line changes with the program, so it keeps room for two lines and nothing below it jumps
      read(v, X) { const i = (X && X.i) || 0, q = PROG[v.prog][i][0]; return `<span style="display:block;min-height:3em">Line <b>${i + 1}</b>: ${q}. ${TELL[q.split(' ')[0]](X && X.on)}</span>${v.usb ? ' CHARGE is on: the Controller is charging.' : ''}`; },
    },
    quiz: ['What does the Controller do with your blocks?', 'It reads them one by one', 'It reads them all at once', 'It changes their order'],
  });
})();
