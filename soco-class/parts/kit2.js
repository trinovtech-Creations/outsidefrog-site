/* Level 2, the big build: the wave lamp. The camera and the screen stand behind the AI module, the LINK cable goes to the Controller */
(function () {
  'use strict';
  const C = window.SoCoClass, P = C.P, K = C.bench, B = [167.6, 0], LAMP = [12, 'g'], up = K.up, rail = (x) => K.near(B, 'front2', x), at = (c, r, dx, dy) => { const a = K.hole(B, c, r); return [a[0] + (dx || 0), a[1] + (dy || 0), a[2]]; };
  const AI = [-176, 26], EYE = [-214, -48], SHOW = [-128, -92], TOP = 3.1; // places of the AI module, the camera stand, the screen
  const socket = { link: [AI[0] + 20, TOP, AI[1] + 19.3], cam: [AI[0] - 5.5, TOP + 1.1, AI[1] - 21], disp: [AI[0] + 15.5, TOP + 1.1, AI[1] - 21] };
  const LINK = { at: [-80, 22.4, -12.8], dir: [-1, 0, 0] };

  /* what the camera sees: a drawn child in a room, and the frame of the AI round it */
  const FONT = (w, s) => `${w} ${s}px Inter, Verdana, sans-serif`;
  const see = (x, W, H, t, up, seen, sure) => {
    const k = H / 318; x.save(); x.scale(k, k); const w = W / k, h = 318, f = h - 46, cx = w / 2, sway = Math.sin(t * 1.6) * 2; let g = x.createLinearGradient(0, 0, 0, f); g.addColorStop(0, '#9cc7d8'); g.addColorStop(1, '#d9ecef'); x.fillStyle = g; x.fillRect(0, 0, w, f); x.fillStyle = '#b98553'; x.fillRect(0, f, w, h - f);
    x.fillStyle = '#fff'; x.fillRect(34, 34, 92, 96); x.fillStyle = '#7ec3ee'; x.fillRect(41, 41, 78, 82); x.fillStyle = '#fff'; x.fillRect(78, 41, 4, 82); x.fillRect(41, 80, 78, 4); x.fillStyle = '#7a4f2c'; const b = w - 118; x.fillRect(b - 4, 74, 84, 8); x.fillRect(b - 4, 128, 84, 8); ['#d9482f', '#2f6bdc', '#ffc531', '#21a883', '#7d5bd6'].forEach((c, i) => { x.fillStyle = c; x.fillRect(b + i * 14, 40 + (i % 2) * 6, 11, 34 - (i % 2) * 6); x.fillRect(b + (4 - i) * 14, 96 + (i % 3) * 5, 11, 32 - (i % 3) * 5); });
    x.lineCap = 'round'; x.lineJoin = 'round'; const s = h - 58, sk = '#b9784c'; x.strokeStyle = '#2f6bdc'; x.lineWidth = 26; x.beginPath(); x.moveTo(cx - 44, s - 82); x.quadraticCurveTo(cx - 72, s - 44, cx - 66, s + 4); x.stroke(); // the arm that hangs down
    x.beginPath(); x.moveTo(cx + 44, s - 82); let hx, hy; if (up) { hx = cx + 98 + Math.sin(t * 8) * 13; hy = s - 176; x.quadraticCurveTo(cx + 92, s - 84, cx + 92 + Math.sin(t * 8) * 5, s - 128); } else { hx = cx + 66; hy = s + 22; x.quadraticCurveTo(cx + 72, s - 44, cx + 66, s + 4); } x.stroke(); x.fillStyle = sk; x.strokeStyle = sk; x.lineWidth = 15; x.beginPath(); x.moveTo(up ? cx + 92 + Math.sin(t * 8) * 5 : cx + 66, up ? s - 132 : s + 6); x.lineTo(hx, hy); x.stroke(); x.beginPath(); x.arc(hx, hy - (up ? 8 : -4), 14, 0, 7); x.fill(); if (up) { x.lineWidth = 7; for (let i = -2; i < 3; i++) { x.beginPath(); x.moveTo(hx + i * 5, hy - 14); x.lineTo(hx + i * 9, hy - 32 + Math.abs(i) * 3); x.stroke(); } } x.beginPath(); x.arc(cx - 66, s + 22, 13, 0, 7); x.fill();
    x.fillStyle = '#2f6bdc'; C.rr(x, cx - 52, s - 100, 104, 168, 34); x.fill(); x.fillStyle = '#ffc531'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 8 : 19; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, s - 44 + Math.sin(a) * r); } x.fill(); x.fillStyle = sk; x.fillRect(cx - 13, s - 116, 26, 26);
    const hd = s - 146; x.save(); x.translate(cx + sway, 0); x.fillStyle = '#20150f'; x.beginPath(); x.arc(0, hd - 8, 47, 0, 7); x.fill(); x.fillStyle = sk; x.beginPath(); x.ellipse(0, hd, 38, 42, 0, 0, 7); x.fill(); x.beginPath(); x.arc(-39, hd + 4, 8, 0, 7); x.arc(39, hd + 4, 8, 0, 7); x.fill(); x.fillStyle = '#20150f'; x.beginPath(); x.moveTo(-41, hd - 2); x.quadraticCurveTo(-36, hd - 40, 4, hd - 42); x.quadraticCurveTo(38, hd - 40, 41, hd - 4); x.quadraticCurveTo(22, hd - 22, -4, hd - 20); x.quadraticCurveTo(-28, hd - 18, -41, hd - 2); x.fill();
    const wink = (t * 0.37) % 1 < 0.04; x.fillStyle = '#17130f'; for (const e of [-14, 14]) { x.beginPath(); x.ellipse(e, hd + 4, 4.6, wink ? 0.8 : 5.6, 0, 0, 7); x.fill(); } x.strokeStyle = '#7a3a22'; x.lineWidth = 3.4; x.beginPath(); x.arc(0, hd + 14, 11, 0.25, Math.PI - 0.25); x.stroke(); x.restore();
    if (sure != null) { const c = seen ? '#46e07a' : '#ffc531', x0 = cx - 92, x1 = up ? cx + 134 : cx + 92, y0 = up ? s - 226 : s - 204; x.strokeStyle = c; x.lineWidth = 4; x.strokeRect(x0, y0, x1 - x0, h - 14 - y0); x.fillStyle = c; x.fillRect(x0 - 2, y0 - 30, 214, 32); x.fillStyle = '#10131a'; x.font = FONT(700, 20); x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(`${seen ? 'HAND UP' : 'NO HAND'}  ${Math.round(sure * 100)}%`, x0 + 10, y0 - 13); } x.restore();
  };

  C.part('kit2', {
    n: 'Build the wave lamp', tag: 'Wave your hand, the light comes on', kit: true, real: true, mm: 0.017, mat: 1, view: [0, 1.0, 1], mid: 40, row: 470, keep: ['screen', 'run', 'lamp', 'work', 'power'],
    props: ['ai2', 'camera', 'camera-stand', 'screen', 'screen-stand', 'controller', 'breadboard', 'led', 'resistor-bent', 'jumper', 'jumper-f', 'usb-cable', 'link-plug'],
    what: 'The camera sees you. The AI module understands “a hand is up”. The Controller switches on the light. Build it, then try it.',
    pieces: [
      P('AI module', 'The brain that sees.', 'is the brain that sees', (h, p) => { h.g.userData.a = p.add(h, 'ai2', [AI[0], 0, AI[1]]); }),
      P('Camera on a stand', 'The eye. It looks at you. Its flat cable goes into the camera socket.', 'is the eye', (h, p) => {
        p.add(h, 'camera-stand', [EYE[0], 0, EYE[1]]); const c = p.add(h, 'camera', [EYE[0], 52, EYE[1] - 2.8], { tilt: 90 }), f = c.r.pieces['Flat cable']; if (f) f.removeFromParent();
        h.g.userData.way = [[EYE[0], 40.6, EYE[1] + 0.5], [EYE[0], 33, EYE[1] + 1.2], [EYE[0] + 3, 17, EYE[1] + 8], [EYE[0] + 12, 5.2, EYE[1] + 26], [socket.cam[0] - 3, 3.4, socket.cam[2] - 14], [socket.cam[0], socket.cam[1], socket.cam[2] - 4], [socket.cam[0], socket.cam[1], socket.cam[2] + 1.5]]; K.ribbon(h, h.g.userData.way, 10.4, [1, 0, 0]);
      }),
      P('Screen', 'It shows what the AI sees.', 'shows what the AI sees', (h, p) => {
        p.add(h, 'screen-stand', [SHOW[0], 0, SHOW[1]]); const c = p.add(h, 'screen', [SHOW[0], 38.5, SHOW[1] - 2], { tilt: 73 }), d = socket.disp; if (c.h.cable) c.h.cable.node.removeFromParent();
        K.ribbon(h, [[SHOW[0], 8.6, SHOW[1] + 8.3], [SHOW[0], 4.6, SHOW[1] + 13], [SHOW[0] - 3, 1.6, SHOW[1] + 26], [(SHOW[0] + d[0]) / 2, 1.2, (SHOW[1] + d[2]) / 2 + 4], [d[0] + 1, 2.6, d[2] - 15], [d[0], d[1], d[2] - 4], [d[0], d[1], d[2] + 1.5]], 11.4, [1, 0, 0]);
        (h.g.userData.s = c.h.screen.screen(960, 544)).draw((x, W, H) => see(x, W, H, 0, 0, 0, null));
      }),
      P('SoCo Controller', 'The brain that acts, with its breadboard. You know it from Level 1.', 'switches things on and off', (h, p) => { const c = (h.g.userData.c = p.add(h, 'controller')); p.add(h, 'breadboard', [B[0], 0, B[1]]); (h.g.userData.s = K.screen(c.h.screen)).show('LINK', 'waiting'); }),
      P('LINK cable', 'It carries short messages from the AI module to the Controller.', 'carries messages between the two brains', (h, p) => { const a = socket.link; p.add(h, 'link-plug', a); h.g.userData.w = K.cable(h, p, { at: [a[0], a[1] + 27, a[2]], dir: [0, 1, 0], bare: 1 }, LINK, [[a[0] + 5, a[1] + 45, a[2] - 5], [a[0] + 22, a[1] + 44, a[2] - 28], [-122, 27, -9]], { d: 3.7, c: '#5b3bd6' }); }),
      P('Red light with wires', 'The light, its resistor and the wires, as in Level 1.', 'shines when you wave', (h, p) => {
        h.g.userData.led = p.add(h, 'led', at(LAMP[0], LAMP[1], 1.27, -6)); p.add(h, 'resistor-bent', at(LAMP[0] + 1, 'h', 6.35)); h.g.userData.w = K.wire(h, p, K.pin(0, 0), up(at(LAMP[0], 'j')), '#1f9d57'); const c = '#1c1d21', a = at(LAMP[0] + 6, 'j'); K.wire(h, p, K.pin(0, 2), up(rail(104)), c, { k: 16 }); K.wire(h, p, up(a), up(rail(a[0] + 9)), c, { k: 22 });
      }),
    ],
    demo: {
      t: 'You built it. Lift your hand and watch the message travel: camera, AI module, LINK cable, Controller, light. This page acts out the answer of the AI.',
      ui: [{ k: 'w', type: 'toggle', on: 'Hand down', off: 'Lift your hand' }],
      eyes: [['All'], ['The AI', [[-242, 0, -96], [-72, 78, 52]], [0.05, 0.62, 1]], ['The light', [[62, 0, -48], [178, 42, 40]], [0.12, 0.85, 1]]],
      start(p, X) {
        X.k = 0; X.d = 0; X.on = null; const lift = (L, y) => L.map((q) => [q[0], q[1] + y, q[2]]); X.f1 = X.flow(lift(p.piece('Camera on a stand').way, 1.4), 6, '#3fd07a', 3); X.f1.set(0.5); X.f2 = X.flow(lift(p.piece('LINK cable').w.pts, 3.4), 7, '#ffd21f', 3); X.f3 = X.flow(lift(p.piece('Red light with wires').w.pts, 0.9), 9, '#ffd21f', 2.1);
        const l = K.hole(B, ...LAMP); X.g = X.glow('#ff2010', 44, [l[0] + 1.3, 27, l[2]]); X.s = X.spot('#ff3a28', [l[0] + 1.3, 27, l[2]], 60); p.h('AI module', 'power').light('#4dff7a', 3);
      },
      tick(p, X, v, dt) {
        X.k = Math.max(0, Math.min(1.5, X.k + (v.w ? dt : -dt * 2))); const seen = X.k > 0.45, on = X.k > 1; X.f2.set(seen && !on ? 0.7 : 0); X.f3.set(on ? 0.35 : 0); p.piece('Red light with wires').led.h.lamp.light('#ff1408', on ? 1.3 : 0); X.g.set(on ? 0.5 : 0); X.s.set(on ? 0.28 : 0); p.h('AI module', 'work').light('#3f8cff', 2 + 2 * Math.sin(X.t * 14));
        if (X.on !== on) { X.on = on; p.piece('SoCo Controller').s.show(on ? 'P0 = 1' : 'P0 = 0', on ? 'message: ON' : 'message: OFF', { run: 1 }); } p.h('SoCo Controller', 'run').light('#ffcb43', 2.5);
        X.d -= dt; if (X.d > 0) return; X.d = 0.07; const sure = v.w ? 0.94 + 0.03 * Math.sin(X.t * 3) : 0.97 + 0.02 * Math.sin(X.t * 2); p.piece('Screen').s.draw((x, W, H) => see(x, W, H, X.t, v.w, seen, sure));
      },
      stop(p) { p.piece('SoCo Controller').s.show('LINK', 'waiting'); p.piece('Screen').s.draw((x, W, H) => see(x, W, H, 0, 0, 0, null)); },
      read: (v) => (v.w ? 'AI module → LINK: “ON” → Controller → <b>light on</b>' : 'No hand: the light stays <b>off</b>.'),
    },
    quiz: ['Who switches the light on?', 'The SoCo Controller, after a message from the AI module', 'The camera', 'The screen'],
  });
})();
