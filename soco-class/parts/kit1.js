/* Level 1, the big build: the alarm lamp. Everything stands where it stands in the kit photos: the program on the left, the Controller in the middle, the breadboard at its side */
(function () {
  'use strict';
  const C = window.SoCoClass, P = C.P, K = C.bench, B = [167.6, 0], LAMP = [12, 'g'], BUZ = 30, up = K.up, hole = (c, r) => K.hole(B, c, r), rail = (x) => K.near(B, 'front2', x);
  const MOT = [205, -84], PROG = [['START'], ['SET', 'P0', '=', '1', ''], ['WAIT', '1', null, 's', ''], ['SET', 'P1', '=', '1', ''], ['WAIT', '1', null, 's', ''], ['SET', 'M1', '=', '1', ''], ['END']];
  const at = (c, r, dx, dy) => { const a = hole(c, r); return [a[0] + (dx || 0), a[1] + (dy || 0), a[2]]; };

  C.part('kit1', {
    n: 'Build the alarm lamp', tag: 'Put the whole kit together', kit: true, real: true, mm: 0.017, mat: 1, view: [0.06, 1.05, 1], mid: 96, row: 470, keep: ['screen', 'run', 'lamp', 'fan', 'label', 'face'],
    props: ['controller', 'breadboard', 'led', 'resistor-bent', 'buzzer', 'motor', 'jumper', 'jumper-f', 'usb-cable', 'block', 'block-bar', 'tile', 'tile-op'],
    what: 'Now you use everything you know. You will put the kit together, run your code blocks, and make a light, a beep and a fan work one after another.',
    pieces: [
      P('Controller and breadboard', 'The brain, with the breadboard at its side.', 'is the brain of the kit', (h, p) => { h.g.userData.c = p.add(h, 'controller'); p.add(h, 'breadboard', [B[0], 0, B[1]]); const s = (h.g.userData.s = K.screen(h.g.userData.c.h.screen)); s.show('Ready', 'Level 1'); }),
      P('Red light', 'The long leg goes to the wire from P0.', 'glows red', (h, p) => { h.g.userData.led = p.add(h, 'led', at(LAMP[0], LAMP[1], 1.27, -6)); }),
      P('Resistor', 'It sits between the light and ground and keeps the light safe.', 'keeps the light safe', (h, p) => { p.add(h, 'resistor-bent', at(LAMP[0] + 1, 'h', 6.35)); }),
      P('Buzzer', 'Its plus pin gets the wire from P1.', 'beeps', (h, p) => { h.g.userData.buz = p.add(h, 'buzzer', at(BUZ, 'h', 3.81, -5.4)); }),
      P('Fan motor', 'It gets its power from M1.', 'makes wind', (h, p) => { h.g.userData.m = p.add(h, 'motor', [MOT[0], 0, MOT[1]], { turn: 90 }); }),
      P('Wire for the light', 'It goes from P0 to the light.', 'goes from P0 to the light', (h, p) => { h.g.userData.w = K.wire(h, p, K.pin(0, 0), up(at(LAMP[0], 'j')), '#1f9d57'); }),
      P('Wire for the buzzer', 'It goes from P1 to the buzzer.', 'goes from P1 to the buzzer', (h, p) => { h.g.userData.w = K.wire(h, p, K.pin(0, -1), up(at(BUZ, 'j')), '#2563c9'); }),
      P('Wires for the motor', 'Two wires go from M1 to the fan motor. The current needs a way there and a way back.', 'goes from M1 to the fan', (h, p) => { h.g.userData.w = [[1, '#d8402c', 4], [0, '#e98a1e', -4]].map(([k, c, dx]) => K.wire(h, p, K.pin(2, k), { at: [MOT[0] + dx, 37, MOT[1] - 13], dir: [dx > 0 ? 0.2 : -0.5, 0.7, -0.6] }, c, { k: 62, side: [0, 14, -10] })); }),
      P('Black ground wires', 'They bring the current back to GND. Without them nothing works.', 'brings the current back to GND', (h, p) => { const c = '#1c1d21', a = at(LAMP[0] + 6, 'j'), b = at(BUZ + 3, 'j'); K.wire(h, p, K.pin(0, 2), up(rail(104)), c, { k: 16 }); K.wire(h, p, up(a), up(rail(a[0] + 9)), c, { k: 22 }); K.wire(h, p, up(b), up(rail(b[0] + 9)), c, { k: 22 }); }),
      P('Code blocks', 'Your program: light, beep and fan. A cable joins it to the Controller.', 'is your program', (h, p) => { const x = -274, z = -150; h.g.userData.b = K.program(h, p, PROG, [x, z]); K.cable(h, p, { at: [x + 41, 4.7, z], dir: [0, 0, -1] }, { at: [-80, 22.4, -28.6], dir: [-1, 0, 0] }, [[x + 60, 1.8, z - 52], [x + 120, 1.8, z - 46], [-128, 1.8, z + 30], [-126, 3, -60]]); }, { rest: [-26, 0, 46] }),
    ],
    demo: {
      t: 'You built it. Press Run and watch the blocks work from START to END.', ui: [{ k: 'go', type: 'btn', label: 'Run', val: 1 }],
      eyes: [['All'], ['Code blocks', [[-282, 0, -160], [-140, 20, 145]], [0.05, 1.5, 1]], ['The light', [[62, 0, -48], [178, 42, 40]], [0.12, 0.85, 1]], ['The fan', [[165, 0, -125], [250, 62, -45]], [-0.4, 0.45, 1]]],
      start(p, X) { X.i = -1; X.left = 0; X.sp = 0; X.a = 0; X.f = [p.piece('Wire for the light').w, p.piece('Wire for the buzzer').w, p.piece('Wires for the motor').w[0]].map((w) => X.flow(w.pts.map((q) => [q[0], q[1] + 0.9, q[2]]), 9, '#ffd21f', 2.1)); const l = hole(...LAMP); X.g = X.glow('#ff2010', 44, [l[0] + 1.3, 27, l[2]]); X.s = X.spot('#ff3a28', [l[0] + 1.3, 27, l[2]], 60); X.w = X.waves([hole(BUZ, 'h')[0] + 3.8, 20, hole(BUZ, 'h')[2]], [0.1, 1, 0.15], '#2563c9', 34, 6); X.wt = 0; },
      tick(p, X, v, dt) {
        const c = p.piece('Controller and breadboard'), b = p.piece('Code blocks').b;
        if (v.go) { v.go = 0; X.i = 0; X.left = 0.7; X.out = [0, 0, 0]; b.on(0); c.s.show('START', 'line 1', { run: 1 }); }
        if (X.i >= 0) { X.left -= dt; if (X.left <= 0) { X.i++; if (X.i > 7) { X.i = -1; X.out = [0, 0, 0]; b.on(-1); c.s.show('Done', 'Press Run again'); } else if (X.i < 7) { b.on(X.i); X.left = [0.7, 0.5, 1, 0.5, 1, 0.5, 2.2][X.i]; const o = { 1: 0, 3: 1, 5: 2 }[X.i]; if (o != null) X.out[o] = 1; c.s.show(['START', 'P0 = 1', 'WAIT 1 s', 'P1 = 1', 'WAIT 1 s', 'M1 = 1', 'END'][X.i], 'line ' + (X.i + 1), { run: 1 }); } else X.left = 0.1; } }
        const o = X.out || [0, 0, 0]; p.piece('Red light').led.h.lamp.light('#ff1408', o[0] * 1.3); X.g.set(o[0] * 0.5); X.s.set(o[0] * 0.28); X.tone(o[1] ? 1320 : 0, 0.02); if (o[1] && (X.wt -= dt) < 0) { X.wt = 0.4; X.w.send(0.7); }
        X.sp += (o[2] - X.sp) * Math.min(1, dt * 3); X.a += X.sp * dt * 22; const m = p.piece('Fan motor').m; m.h.fan.turn('x', X.a); X.f.forEach((f, i) => f.set(o[i] ? 0.35 : 0)); c.c.h.run && c.c.h.run.light('#ffcb43', X.i >= 0 ? 2.5 : 0);
      },
      stop(p) { p.piece('Code blocks').b.on(-1); p.piece('Controller and breadboard').s.show('Ready', 'Level 1'); },
      read: () => 'Light, then beep, then fan: <b>the blocks run in order</b>.',
    },
    quiz: ['The light stays dark, but the program runs. What do you check first?', 'The wires and which way round the light is', 'The colour of the desk', 'The name of the kit'],
  });
})();
