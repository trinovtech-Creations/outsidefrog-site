/* SoCo Studio: the blocks as real code (window.SoCoCode, or require).
   python(program) and c(program) give { text, lines, map, error }; map: block id -> line numbers from 1, the first is the block itself. */
(function () {
  'use strict';
  const node = typeof module === 'object' && module.exports, L = node ? require('./lang.js') : window.SoCoProgram;
  const num = (pin) => +pin.slice(1), LOOP = ['i', 'j', 'k', 'm', 'n', 'p', 'q'];
  const MOTOR_PINS = { M1: [10, 11], M2: [12, 13] }; // an example: the kit itself does not show these numbers

  function look(program) {
    const set = new Set(), read = new Set();
    L.walk(program, (b) => { if (b.type === 'SET') set.add(b.pin); if (b.type === 'IF' || b.type === 'WHILE') [b.a, b.b].forEach((v) => typeof v === 'string' && read.add(v)); });
    const used = (k) => L.PINS[k].filter((p) => set.has(p) || read.has(p)), always = (b) => b.type === 'FOREVER' || (b.type === 'WHILE' && b.a === b.b && b.op === '=' && typeof b.a === 'number');
    let waits = false; L.walk(program, (b) => { waits = waits || b.type === 'WAIT'; });
    return { out: used('digital'), buttons: used('button'), sensors: used('sensor'), motors: used('motor'), off: L.OUTPUTS.filter((p) => set.has(p)), waits, endless: program.blocks.some(always) };
  }
  function sheet() {
    const lines = [], map = {};
    return { add(text, id) { lines.push(text); if (id) (map[id] = map[id] || []).push(lines.length); }, done: () => ({ text: lines.join('\n') + '\n', lines, map, error: null }) };
  }
  // a program with a mistake has no code yet: say what to do instead
  function unfinished(program, mark) {
    const e = L.validate(program)[0]; if (!e) return null;
    const lines = [`${mark} Line ${e.line}: ${e.message}`]; return { text: lines[0] + '\n', lines, map: e.id ? { [e.id]: [1] } : {}, error: e };
  }

  function python(program) {
    const bad = unfinished(program, '#'); if (bad) return bad;
    const p = L.normalise(program), u = look(p), s = sheet(), T = '    ';
    const parts = ['Pin', u.sensors.length && 'ADC', u.motors.length && 'PWM'].filter(Boolean);
    if (u.out.length || u.buttons.length || u.sensors.length || u.motors.length) s.add(`from machine import ${parts.join(', ')}`);
    if (u.waits) s.add('from time import sleep');
    if (s.done().lines.length) s.add('');
    u.out.forEach((q) => s.add(`${q} = Pin(${num(q)}, Pin.OUT)`));
    u.buttons.forEach((q) => s.add(`${q} = Pin(${num(q)}, Pin.IN, Pin.PULL_UP)`));
    u.sensors.forEach((q) => s.add(`${q} = ADC(Pin(${num(q)}))`));
    u.motors.forEach((q) => s.add(`${q} = (PWM(Pin(${MOTOR_PINS[q][0]})), PWM(Pin(${MOTOR_PINS[q][1]})))  # example pin numbers`));
    if (u.out.length + u.buttons.length + u.sensors.length + u.motors.length) s.add('');
    if (u.buttons.length) ['def pressed(button):', T + '# the button pulls its pin down to 0', T + 'return 1 if button.value() == 0 else 0', ''].forEach((t) => s.add(t));
    if (u.sensors.length) ['def level(sensor):', T + '# 0 to 1023', T + 'return sensor.read_u16() >> 6', ''].forEach((t) => s.add(t));
    if (u.motors.length) ['def motor(m, speed):', T + '# -100 is full speed back, 100 is full speed forward', T + 'm[0].duty_u16(max(speed, 0) * 655)', T + 'm[1].duty_u16(max(-speed, 0) * 655)', ''].forEach((t) => s.add(t));
    const val = (v) => (typeof v === 'number' ? String(v) : { button: `pressed(${v})`, sensor: `level(${v})`, digital: `${v}.value()` }[L.kind(v)]);
    const cond = (b) => `${val(b.a)} ${{ '=': '==', '≠': '!=' }[b.op] || b.op} ${val(b.b)}`;
    const set = (pin, v) => (L.kind(pin) === 'motor' ? `motor(${pin}, ${L.motorValue(v)})` : `${pin}.value(${v})`);
    (function go(list, tab, loops) {
      if (!list.length) s.add(tab + 'pass');
      for (const b of list) {
        const t = b.type;
        if (t === 'START') s.add('# START', b.id);
        else if (t === 'END') { s.add(u.endless || !u.off.length ? '# END' : '# END: everything off', b.id); if (!u.endless) u.off.forEach((q) => s.add(set(q, 0), b.id)); }
        else if (t === 'SET') s.add(tab + set(b.pin, b.value), b.id);
        else if (t === 'WAIT') s.add(`${tab}sleep(${b.seconds})`, b.id);
        else if (t === 'IF') { s.add(`${tab}if ${cond(b)}:`, b.id); go(b.body, tab + T, loops); if (b.else.length) { s.add(tab + 'else:', b.id); go(b.else, tab + T, loops); } }
        else { s.add(tab + (t === 'WHILE' ? `while ${cond(b)}:` : t === 'FOREVER' ? 'while True:' : `for ${LOOP[loops]} in range(${b.times}):`), b.id); go(b.body, tab + T, loops + (t === 'REPEAT' ? 1 : 0)); }
      }
    })(p.blocks, '', 0);
    return s.done();
  }

  function c(program) {
    const bad = unfinished(program, '//'); if (bad) return bad;
    const p = L.normalise(program), u = look(p), s = sheet(), T = '  ';
    [...u.out, ...u.buttons, ...u.sensors].forEach((q) => s.add(`const int ${q} = ${num(q)};`));
    u.motors.forEach((q) => s.add(`const int ${q}[2] = {${MOTOR_PINS[q].join(', ')}};  // example pin numbers`));
    if (s.done().lines.length) s.add('');
    if (u.buttons.length) ['int pressed(int button) {', T + '// the button pulls its pin LOW', T + 'return digitalRead(button) == LOW ? 1 : 0;', '}', ''].forEach((t) => s.add(t));
    if (u.motors.length) ['void motor(const int m[2], int speed) {', T + '// -100 is full speed back, 100 is full speed forward', T + 'analogWrite(m[0], max(speed, 0) * 255 / 100);', T + 'analogWrite(m[1], max(-speed, 0) * 255 / 100);', '}', ''].forEach((t) => s.add(t));
    const val = (v) => (typeof v === 'number' ? String(v) : { button: `pressed(${v})`, sensor: `analogRead(${v})`, digital: `digitalRead(${v})` }[L.kind(v)]);
    const cond = (b) => `${val(b.a)} ${{ '=': '==', '≠': '!=' }[b.op] || b.op} ${val(b.b)}`;
    const set = (pin, v) => (L.kind(pin) === 'motor' ? `motor(${pin}, ${L.motorValue(v)});` : `digitalWrite(${pin}, ${v ? 'HIGH' : 'LOW'});`);
    // a FOREVER as the last block is what Arduino calls loop()
    const main = p.blocks[p.blocks.length - 2], loop = main && main.type === 'FOREVER' ? main : null, end = p.blocks[p.blocks.length - 1];
    function go(list, tab, loops) {
      for (const b of list) {
        const t = b.type, close = () => s.add(tab + '}');
        if (t === 'START') s.add(tab + '// START', b.id);
        else if (t === 'END') { s.add(tab + (u.endless || !u.off.length ? '// END' : '// END: everything off'), b.id); if (!u.endless) u.off.forEach((q) => s.add(tab + set(q, 0), b.id)); }
        else if (t === 'SET') s.add(tab + set(b.pin, b.value), b.id);
        else if (t === 'WAIT') s.add(`${tab}delay(${Math.round(b.seconds * 1000)});`, b.id);
        else if (t === 'IF') { s.add(`${tab}if (${cond(b)}) {`, b.id); go(b.body, tab + T, loops); if (b.else.length) { s.add(tab + '} else {', b.id); go(b.else, tab + T, loops); } close(); }
        else { const i = LOOP[loops]; s.add(tab + (t === 'WHILE' ? `while (${cond(b)}) {` : t === 'FOREVER' ? 'while (true) {' : `for (int ${i} = 0; ${i} < ${b.times}; ${i}++) {`), b.id); go(b.body, tab + T, loops + (t === 'REPEAT' ? 1 : 0)); close(); }
      }
    }
    s.add('void setup() {');
    [...u.out].forEach((q) => s.add(`${T}pinMode(${q}, OUTPUT);`)); u.buttons.forEach((q) => s.add(`${T}pinMode(${q}, INPUT_PULLUP);`)); u.motors.forEach((q) => [0, 1].forEach((i) => s.add(`${T}pinMode(${q}[${i}], OUTPUT);`)));
    go(p.blocks.filter((b) => !loop || (b !== loop && b !== end)), T, 0);
    s.add('}'); s.add('');
    if (loop) { s.add('void loop() {', loop.id); go(loop.body, T, 0); s.add('}'); s.add('// END', end.id); }
    else { s.add('void loop() {'); s.add(T + '// nothing more to do'); s.add('}'); }
    return s.done();
  }

  const API = { python, c };
  if (node) module.exports = API; else window.SoCoCode = API;
})();
