/* SoCo Studio: ready-made projects, as data (window.SoCoProjects, or require).
   A step: t the words, ok(q) is it done? (q: the questions of core.js ask(); the answer comes from the engine, so every place on the board and every order that works is right).
   build: the finished desk; the last number of a part or wire says with which step it comes. "Show me" builds it up to the step the child is at. program comes with step prog. */
(function () {
  'use strict';
  const SET = (pin, value) => ({ type: 'SET', pin, value }), WAIT = (seconds) => ({ type: 'WAIT', seconds }), FOREVER = (...body) => ({ type: 'FOREVER', body }), IF = (a, op, b, body, other) => ({ type: 'IF', a, op, b, body, else: other });
  const program = (...blocks) => ({ version: 1, blocks: [{ type: 'START' }, ...blocks, { type: 'END' }] });
  const led = (hole, s, color) => ({ type: 'led', hole, turns: 0, color: color || 'red', s }), res = (hole, s, ohms) => ({ type: 'resistor', hole, turns: 0, span: 4, ohms: ohms || 220, s });

  const volts = (q, r, type, leg) => Math.max(0, ...q.all(type).map((p) => r.volts(p.id + '.' + leg) || 0));   // the highest voltage a leg of these parts has
  const on = (f, id, k) => !!(f.parts[id] && f.parts[id][k] && f.parts[id][k] !== 0), some = (q, f, type, k) => q.all(type).some((p) => on(f, p.id, k));
  const liveLit = (q) => q.live.on && q.live.result && q.lit(q.live.result).length > 0;
  const both = (q, type) => [...q.live.seen].some(([id, s]) => s.on && s.off && q.all(type).some((p) => p.id === id));   // it was on and it was off since Run
  const safe = (r) => !r.last.messages.some((m) => m.code === 'burnt' || m.code === 'trip');

  const LIST = [
    {
      id: 'light', title: 'My first light', about: 'An LED, a resistor and the 5V pin.', learn: 'The current goes in a circle: from 5V through the LED and the resistor to GND. The resistor keeps the current small, so the LED does not burn out.',
      steps: [
        { t: 'Drag an LED onto the breadboard. Any free holes are fine.', ok: (q) => q.n('led') > 0 },
        { t: 'Drag a resistor onto the board. One of its legs goes into the same column as the short leg of the LED. The column joins them.', ok: (q) => q.meet('led', 'resistor') },
        { t: 'Take the Wire tool. Join the pin 5V of the Controller to the column of the long leg of the LED.', ok: (q) => volts(q, q.test(), 'led', 'anode') > 1.5 },
        { t: 'Now a wire from the free end of the resistor to GND. That closes the circle.', ok: (q) => { const r = q.test(); return q.lit(r.last).length > 0 && safe(r); } },
        { t: 'Press Run. The LED shines!', ok: liveLit, live: true },
      ],
      build: { parts: [led('h12', 0), res('g13', 1)], wires: [['5V', 'f12', 'red', 2], ['GND', 'f17', 'black', 3]] },
    },
    {
      id: 'button', title: 'Light with a button', about: 'The LED shines only while you press.', learn: 'A button is a gap in the circle. When you press it, a little metal dome closes the gap and the current can flow.',
      steps: [
        { t: 'Put a button over the groove in the middle of the board.', ok: (q) => q.n('button') > 0 },
        { t: 'Put a resistor on the board with one leg in a column of the button. Then an LED: its long leg goes into the column of the other end of the resistor.', ok: (q) => (q.meet('button', 'resistor') || q.meet('button', 'led')) && q.meet('led', 'resistor') },
        { t: 'Join 5V to the other side of the button.', ok: (q) => volts(q, q.test({ press: true }), 'led', 'anode') > 1.5 && volts(q, q.test(), 'led', 'anode') < 0.5 },
        { t: 'Join the short leg of the LED to GND.', ok: (q) => { const r = q.test({ press: true }); return q.lit(r.last).length > 0 && safe(r) && !q.lit(q.test().last).length; } },
        { t: 'Press Run. Then press the button on the board and hold it.', ok: (q) => liveLit(q) && q.all('button').some((p) => q.props.get(p.id).pressed), live: true },
      ],
      build: { parts: [{ type: 'button', hole: 'e10', turns: 0, s: 0 }, res('g12', 1), led('h16', 1)], wires: [['5V', 'a10', 'red', 2], ['GND', 'f17', 'black', 3]] },
    },
    {
      id: 'blink', title: 'Blink', about: 'Your first program: on, wait, off, wait.', learn: 'FOREVER does the blocks inside it again and again. Without WAIT the light would change so fast that you could not see it.',
      steps: [
        { t: 'Put an LED and a resistor on the board. They share a column.', ok: (q) => q.meet('led', 'resistor') },
        { t: 'Join the pin P0 to the long leg of the LED, and the free end of the resistor to GND. P0 is a pin that a program can switch.', ok: (q) => { const r = q.test({ pins: { P0: 1 } }); return q.lit(r.last).length > 0 && safe(r) && !q.lit(q.test().last).length; } },
        { t: 'Open Program. Build: FOREVER, and in it SET P0 = 1, WAIT 1 s, SET P0 = 0, WAIT 1 s.', ok: (q) => { if (!q.right() || !q.sets('P0')) return false; const L = q.test({ program: true, seconds: 8 }).frames.map((f) => q.lit(f).length > 0); let n = 0; L.forEach((v, i) => { if (i && v !== L[i - 1]) n++; }); return n >= 3; } },
        { t: 'Press Run and watch the light and the blocks.', ok: (q) => q.live.on && both(q, 'led'), live: true },
      ],
      build: { parts: [led('h12', 0), res('g13', 0)], wires: [['P0', 'f12', 'yellow', 1], ['GND', 'f17', 'black', 1]], prog: 2, program: program(FOREVER(SET('P0', 1), WAIT(1), SET('P0', 0), WAIT(1))) },
    },
    {
      id: 'traffic', title: 'Traffic light', about: 'Two LEDs take turns: red and green.', learn: 'Both lights share one GND through the long line at the edge of the board. The program switches one off before the other goes on.',
      steps: [
        { t: 'Put two LEDs of different colours on the board. Tap an LED to change its colour. Each one gets a resistor of its own.', ok: (q) => q.n('resistor') > 1 && new Set(q.all('led').map((p) => q.props.get(p.id).color)).size > 1 && q.meet('led', 'resistor') },
        { t: 'Join P0 to the long leg of one LED and P1 to the other.', ok: (q) => { const a = q.test({ pins: { P0: 1 } }), b = q.test({ pins: { P1: 1 } }), up = (r) => q.all('led').filter((p) => r.volts(p.id + '.anode') > 1.5).map((p) => p.id); const x = up(a), y = up(b); return x.length > 0 && y.length > 0 && !x.some((i) => y.includes(i)); } },
        { t: 'Join GND to the front − line, and the free end of each resistor to the same line.', ok: (q) => { const a = q.test({ pins: { P0: 1 } }), b = q.test({ pins: { P1: 1 } }), x = q.lit(a.last), y = q.lit(b.last); return x.length > 0 && y.length > 0 && !x.some((i) => y.includes(i)) && safe(a) && safe(b); } },
        { t: 'Program: FOREVER P0 on and P1 off, WAIT 2 s, then P0 off and P1 on, WAIT 2 s.', ok: (q) => { if (!q.right()) return false; const F = q.test({ program: true, seconds: 12 }).frames.map((f) => q.lit(f)), ids = new Set(F.flat()); return ids.size > 1 && [...ids].every((i) => F.some((f) => f.length === 1 && f[0] === i)) && F.filter((f) => f.length > 1).length < F.length / 10; } },
        { t: 'Press Run. Red, green, red, green …', ok: (q) => q.live.on && [...q.live.seen].filter(([id, s]) => s.on && s.off && q.all('led').some((p) => p.id === id)).length > 1, live: true },
      ],
      build: { parts: [led('h8', 0), res('g9', 0), led('h20', 0, 'green'), res('g21', 0)], wires: [['P0', 'f8', 'red', 1], ['P1', 'f20', 'green', 1], ['GND', 'T-1', 'black', 2], ['j13', 'T-13', 'black', 2], ['j25', 'T-25', 'black', 2]], prog: 3, program: program(FOREVER(SET('P0', 1), SET('P1', 0), WAIT(2), SET('P0', 0), SET('P1', 1), WAIT(2))) },
    },
    {
      id: 'night', title: 'Night light', about: 'It gets dark, and the light goes on by itself.', learn: 'The light sensor tells the Controller a number from 0 (dark) to 1023 (bright) on pin P7. IF compares it with 300.',
      steps: [
        { t: 'Put a light sensor on the board. Its pins: AO, DO, GND and VCC.', ok: (q) => q.n('lightsensor') > 0 },
        { t: 'Give it power: VCC to 5V. GND goes to the front − line, and that line to the pin GND.', ok: (q) => q.all('lightsensor').some((p) => q.test().last.parts[p.id].power) },
        { t: 'Join AO to the pin P7. There the Controller can read how bright it is.', ok: (q) => q.test({ light: 1 }).last.pins.P7 > 600 && q.test({ light: 0 }).last.pins.P7 < 200 },
        { t: 'Now the lamp: P0 to the long leg of an LED, its short leg to a resistor, and the resistor to the front − line.', ok: (q) => { const r = q.test({ pins: { P0: 1 } }); return q.lit(r.last).length > 0 && safe(r); } },
        { t: 'Program: FOREVER, IF P7 < 300 then SET P0 = 1, ELSE SET P0 = 0.', ok: (q) => q.right() && q.looks('P7') && q.lit(q.test({ program: true, light: 0, seconds: 1.5 }).last).length > 0 && !q.lit(q.test({ program: true, light: 1, seconds: 1.5 }).last).length },
        { t: 'Press Run. Move the Light slider to dark.', ok: (q) => q.live.on && both(q, 'led'), live: true },
      ],
      build: { parts: [{ type: 'lightsensor', hole: 'c20', turns: 0, s: 0 }, led('h12', 3), res('g13', 3)], wires: [['5V', 'e23', 'red', 1], ['e22', 'T-22', 'black', 1], ['GND', 'T-1', 'black', 1], ['P7', 'e20', 'blue', 2], ['P0', 'f12', 'yellow', 3], ['j17', 'T-17', 'black', 3]], prog: 4, program: program(FOREVER(IF('P7', '<', 300, [SET('P0', 1)], [SET('P0', 0)]), WAIT(0.2))) },
    },
    {
      id: 'alarm', title: 'Too close!', about: 'The buzzer beeps when something comes near.', learn: 'The distance sensor gives about 2½ for every centimetre on pin P8. So 80 means: something is about 30 cm away. This is made simple: a real sensor of this kind answers with the length of a short pulse.',
      steps: [
        { t: 'Put a distance sensor on the board. Its pins: VCC, TRIG, ECHO and GND.', ok: (q) => q.n('distance') > 0 },
        { t: 'Give it power: VCC to 5V. GND goes to the front − line, and that line to the pin GND.', ok: (q) => q.all('distance').some((p) => q.test().last.parts[p.id].powered) },
        { t: 'Join ECHO to the pin P8.', ok: (q) => q.test({ cm: 300 }).last.pins.P8 > 600 && q.test({ cm: 10 }).last.pins.P8 < 60 },
        { t: 'Put a buzzer on the board: its + leg to P0, its − leg to the front − line.', ok: (q) => { const r = q.test({ pins: { P0: 1 } }); return some(q, r.last, 'buzzer', 'on') && safe(r) && !some(q, q.test().last, 'buzzer', 'on'); } },
        { t: 'Program: FOREVER, IF P8 < 80 then SET P0 = 1, ELSE SET P0 = 0.', ok: (q) => q.right() && q.looks('P8') && some(q, q.test({ program: true, cm: 10, seconds: 1.5 }).last, 'buzzer', 'on') && !some(q, q.test({ program: true, cm: 300, seconds: 1.5 }).last, 'buzzer', 'on') },
        { t: 'Press Run. Move the Distance slider closer.', ok: (q) => q.live.on && both(q, 'buzzer'), live: true },
      ],
      build: { parts: [{ type: 'distance', hole: 'i20', turns: 0, s: 0 }, { type: 'buzzer', hole: 'h4', turns: 0, s: 3 }], wires: [['5V', 'g20', 'red', 1], ['g23', 'T-11', 'black', 1], ['GND', 'T-1', 'black', 1], ['P8', 'g22', 'blue', 2], ['P0', 'f4', 'yellow', 3], ['f7', 'T-7', 'black', 3]], prog: 4, program: program(FOREVER(IF('P8', '<', 80, [SET('P0', 1)], [SET('P0', 0)]), WAIT(0.1))) },
    },
    {
      id: 'fan', title: 'Fan', about: 'The motor turns, rests and turns again.', learn: 'A motor needs much more current than a light. That is why it has its own two pins, M1+ and M1−. Swap its wires and it turns the other way.',
      steps: [
        { t: 'Take a motor and put it on the desk beside the board.', ok: (q) => q.n('motor') > 0 },
        { t: 'Take the Wire tool. Join one tab of the motor to M1+ and the other to M1−.', ok: (q) => some(q, q.test({ pins: { M1: 1 }, seconds: 1 }).last, 'motor', 'speed') },
        { t: 'Program: FOREVER, SET M1 = 100, WAIT 3 s, SET M1 = 0, WAIT 3 s.', ok: (q) => { if (!q.right() || !q.sets('M1')) return false; const L = q.test({ program: true, seconds: 14 }).frames.map((f) => Math.max(...q.all('motor').map((p) => f.parts[p.id].speed))); return Math.max(...L) > 0.5 && L.slice(L.indexOf(Math.max(...L))).some((v) => v < 0.1); } },
        { t: 'Press Run and feel the wind.', ok: (q) => q.live.on && q.live.result && some(q, q.live.result, 'motor', 'speed') && q.all('motor').some((p) => q.live.result.parts[p.id].speed > 0.3), live: true },
      ],
      build: { parts: [{ type: 'motor', turns: 0, s: 0 }], wires: [['M1+', '#0.a', 'red', 1], ['M1-', '#0.b', 'black', 1]], prog: 2, program: program(FOREVER(SET('M1', 100), WAIT(3), SET('M1', 0), WAIT(3))) },
    },
    {
      id: 'bell', title: 'Doorbell', about: 'Press the button and it beeps.', learn: 'The button is joined to pin P5, and the program looks at it again and again. Change the program, and the same wires do something new.',
      steps: [
        { t: 'Put a button over the groove, and a buzzer on the board.', ok: (q) => q.n('button') > 0 && q.n('buzzer') > 0 },
        { t: 'One side of the button goes to the pin P5, the other side to the front − line. Join that line to GND.', ok: (q) => q.test({ press: true }).last.pins.P5 === 1 && q.test().last.pins.P5 === 0 },
        { t: 'The + leg of the buzzer goes to P0, its − leg to the front − line.', ok: (q) => { const r = q.test({ pins: { P0: 1 } }); return some(q, r.last, 'buzzer', 'on') && safe(r) && !some(q, q.test().last, 'buzzer', 'on'); } },
        { t: 'Program: FOREVER, IF P5 = 1 then SET P0 = 1, ELSE SET P0 = 0.', ok: (q) => q.right() && q.looks('P5') && some(q, q.test({ program: true, press: true, seconds: 0.5 }).last, 'buzzer', 'on') && !some(q, q.test({ program: true, seconds: 0.5 }).last, 'buzzer', 'on') },
        { t: 'Press Run, then press the button on the board.', ok: (q) => q.live.on && both(q, 'buzzer'), live: true },
      ],
      build: { parts: [{ type: 'button', hole: 'e20', turns: 0, s: 0 }, { type: 'buzzer', hole: 'h4', turns: 0, s: 0 }], wires: [['P5', 'a20', 'blue', 1], ['j22', 'T-22', 'black', 1], ['GND', 'T-1', 'black', 1], ['P0', 'f4', 'yellow', 2], ['f7', 'T-7', 'black', 2]], prog: 3, program: program(FOREVER(IF('P5', '=', 1, [SET('P0', 1)], [SET('P0', 0)]))) },
    },
  ];

  /* the desk of a project as it is when step n is done (all steps when n is left out) */
  function desk(p, n) {
    const upTo = n === undefined ? 99 : n, parts = [], now = new Map();
    p.build.parts.forEach((q, i) => { if (q.s <= upTo) { now.set(i, parts.length); const { s, ...rest } = q; parts.push(rest); } });
    const end = (e) => (e[0] === '#' ? '#' + now.get(+e.slice(1, e.indexOf('.'))) + e.slice(e.indexOf('.')) : e);
    return { v: 1, parts, wires: p.build.wires.filter((w) => w[3] <= upTo).map(([a, b, c]) => [end(a), end(b), c]), program: p.build.program && p.build.prog <= upTo ? p.build.program : null };
  }
  const API = { list: LIST, desk, get: (id) => LIST.find((p) => p.id === id) || null };
  if (typeof module === 'object' && module.exports) module.exports = API; else window.SoCoProjects = API;
})();
