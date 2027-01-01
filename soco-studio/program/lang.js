/* SoCo Studio: the program of a child as plain JSON, its checker and its interpreter.
   No DOM and no timers: the page calls run.step(dt) with simulated seconds. See API.md.
   Words and behaviour follow soco-sim/sim.js and soco-sim/controller.js (START first, END last, outputs off at END and on stop). */
(function () {
  'use strict';
  const DIGITAL = ['P0', 'P1', 'P2', 'P3', 'P4'], BUTTONS = ['P5', 'P6', 'P9'], SENSORS = ['P7', 'P8'], MOTORS = ['M1', 'M2'];
  const PINS = { digital: DIGITAL, button: BUTTONS, sensor: SENSORS, motor: MOTORS }, OUTPUTS = [...DIGITAL, ...MOTORS];
  const TYPES = ['START', 'END', 'SET', 'WAIT', 'WHILE', 'IF', 'REPEAT', 'FOREVER'], OPS = ['=', '≠', '<', '>'];
  const LIMITS = { seconds: [0, 600], times: [0, 1000], motor: [-100, 100], sensor: [0, 1023], depth: 6, blocks: 200 };
  const PER_MOMENT = 200; // blocks carried out without any time passing; then the program goes on in the next step
  const PER_STEP = 20000; // and in one step altogether, however long the step is
  const EPS = 1e-9;

  const kind = (pin) => Object.keys(PINS).find((k) => PINS[k].includes(pin)) || null;
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v), within = (v, [a, b]) => isNum(v) && v >= a && v <= b;
  // the lists of blocks inside a block
  const lists = (b) => (b.type === 'IF' ? ['body', 'else'] : ['WHILE', 'REPEAT', 'FOREVER'].includes(b.type) ? ['body'] : []);
  // the lessons write SET M1 = 1 for "motor on", so 1 is full speed, not one percent
  const motorValue = (v) => (v === 1 ? 100 : v === -1 ? -100 : Math.round(v));

  /* Goes through all blocks from top to bottom, also those inside others: fn(block, index, depth).
     index counts as the lines of the program do, from 0; { and } are not counted. */
  function walk(program, fn) {
    let n = 0;
    (function go(list, depth) { for (const b of Array.isArray(list) ? list : []) { if (n > LIMITS.blocks) return; fn(b, n++, depth); if (b && depth < LIMITS.depth) for (const k of lists(b)) go(b[k], depth + 1); } })(program && program.blocks, 0);
    return n;
  }

  /* All mistakes, top to bottom: [{ index, line, id, type, code, message }]. Codes E01, E03 and E06 are those of the Controller. */
  function validate(program) {
    const out = [], top = program && program.blocks;
    const add = (code, index, b, message) => out.push({ index, line: index + 1, id: (b && b.id) || null, type: (b && b.type) || null, code, message });
    if (!Array.isArray(top) || !top.length) { add('E01', 0, null, 'Add a START block first.'); return out; }
    const first = top[0], last = top[top.length - 1]; let many = false, lastTop = 0, tops = 0;
    if (!first || first.type !== 'START') add('E01', 0, first, 'Add a START block first.');

    const condition = (b, i) => {
      if (b.a == null || b.b == null || !b.op) return add('E06', i, b, `This ${b.type} block has an empty slot. Put a tile in it.`);
      if (!OPS.includes(b.op)) add('E07', i, b, `${b.type} can only compare with =, ≠, < or >.`);
      for (const v of [b.a, b.b]) {
        if (isNum(v)) continue;
        const k = kind(v);
        if (!k) add('E07', i, b, `${b.type} does not know "${v}". Use a pin or a number.`);
        else if (k === 'motor') add('E07', i, b, `${v} is a motor, so ${b.type} cannot look at it. Use a button or a sensor.`);
      }
    };
    walk(program, (b, i, depth) => {
      if (depth === 0) { lastTop = i; tops++; }
      if (i >= LIMITS.blocks) { if (!many) add('E09', i, b, `This program is too long. Use at most ${LIMITS.blocks} blocks.`); many = true; return; }
      if (!b || !TYPES.includes(b.type)) return add('E08', i, b, 'The Controller does not know this block.');
      for (const k of lists(b)) {
        if (b[k] != null && !Array.isArray(b[k])) add('E08', i, b, `The inside of this ${b.type} block is broken.`);
        else if (depth >= LIMITS.depth && b[k] && b[k].length) add('E09', i, b, 'Too many blocks inside each other. Take some out.');
      }
      if (b.type === 'START' && i) add('E02', i, b, 'START can only be the first block. Take this one out.');
      if (b.type === 'END' && (depth || tops !== top.length)) add('E02', i, b, 'END can only be the last block. Take this one out.');
      if (b.type === 'SET') {
        const k = kind(b.pin);
        if (b.pin == null || b.value == null) add('E06', i, b, 'This SET block has an empty slot. Put a tile in it.');
        else if (!k) add('E07', i, b, `SET does not know the pin "${b.pin}".`);
        else if (k === 'button' || k === 'sensor') add('E07', i, b, `${b.pin} is a ${k}, so SET cannot change it. Use P0 to P4, M1 or M2.`);
        else if (k === 'digital' && b.value !== 0 && b.value !== 1) add('E07', i, b, `${b.pin} can only be 1 (on) or 0 (off).`);
        else if (k === 'motor' && !within(b.value, LIMITS.motor)) add('E07', i, b, `${b.pin} needs a speed from -100 to 100.`);
      }
      if (b.type === 'WAIT') {
        if (b.seconds == null) add('E06', i, b, 'This WAIT block has an empty slot. Put a tile in it.');
        else if (!within(b.seconds, LIMITS.seconds)) add('E07', i, b, `WAIT needs a time from 0 to ${LIMITS.seconds[1]} seconds.`);
      }
      if (b.type === 'REPEAT') {
        if (b.times == null) add('E06', i, b, 'This REPEAT block has an empty slot. Put a tile in it.');
        else if (!within(b.times, LIMITS.times) || b.times % 1) add('E07', i, b, `REPEAT needs a whole number from 0 to ${LIMITS.times[1]}.`);
      }
      if (b.type === 'WHILE' || b.type === 'IF') condition(b, i);
    });
    if (!top.some((b) => b && b.type === 'END')) add('E03', lastTop, last, 'Add an END block.');
    return out;
  }

  /* A clean copy: known blocks and fields only, every block with an id of its own. Empty slots stay null. */
  function normalise(program) {
    const seen = new Set(), ids = new Set(); let n = 0, count = 0;
    (function collect(list, d) { if (Array.isArray(list) && d <= LIMITS.depth) list.forEach((b) => { if (b && typeof b.id === 'string') ids.add(b.id); if (b) lists(b).forEach((k) => collect(b[k], d + 1)); }); })(program && program.blocks, 0);
    const id = (v) => { if (typeof v === 'string' && v && !seen.has(v)) { seen.add(v); return v; } do v = 'b' + ++n; while (seen.has(v) || ids.has(v)); seen.add(v); return v; };
    const val = (v) => (isNum(v) || kind(v) ? v : null);
    const copy = (list, depth) => (Array.isArray(list) ? list : []).filter((b) => b && TYPES.includes(b.type)).slice(0, LIMITS.blocks).flatMap((b) => {
      if (count++ >= LIMITS.blocks) return [];
      const q = { id: id(b.id), type: b.type };
      if (b.type === 'SET') { q.pin = kind(b.pin) ? b.pin : null; q.value = isNum(b.value) ? b.value : null; }
      if (b.type === 'WAIT') q.seconds = isNum(b.seconds) ? b.seconds : null;
      if (b.type === 'REPEAT') q.times = isNum(b.times) ? b.times : null;
      if (b.type === 'WHILE' || b.type === 'IF') { q.a = val(b.a); q.op = OPS.includes(b.op) ? b.op : null; q.b = val(b.b); }
      for (const k of lists(b)) q[k] = depth < LIMITS.depth ? copy(b[k], depth + 1) : [];
      return [q];
    });
    return { version: 1, blocks: copy(program && program.blocks, 0) };
  }

  /* The tree becomes one list of small orders with jumps. "quiet" orders belong to a } and are not shown as a line. */
  function compile(program) {
    const code = [], put = (o) => code.push(o) - 1; let index = 0;
    (function go(list) {
      for (const b of list) {
        const me = { id: b.id, index: index++ };
        if (b.type === 'WHILE') { const at = put({ ...me, do: 'test', b }); go(b.body); put({ do: 'jump', to: at, quiet: true }); code[at].no = code.length; }
        else if (b.type === 'FOREVER') { const at = put({ ...me, do: 'nothing' }); go(b.body); put({ do: 'jump', to: at, quiet: true }); }
        else if (b.type === 'REPEAT') { const at = put({ ...me, do: 'repeat', n: b.times, left: 0 }); go(b.body); put({ do: 'again', to: at, quiet: true }); code[at].no = code.length; }
        else if (b.type === 'IF') { const at = put({ ...me, do: 'test', b }); go(b.body); const out = put({ do: 'jump', quiet: true }); code[at].no = code.length; go(b.else); code[out].to = code.length; }
        else put({ ...me, do: b.type === 'SET' ? 'set' : b.type === 'WAIT' ? 'wait' : b.type === 'END' ? 'end' : 'nothing', b });
      }
    })(program.blocks);
    return code;
  }

  /* io: { read(pin) -> number, write(pin, value) }. Buttons read 1 while pressed.
     opts: endTime  seconds END takes before the outputs go off (0.5, as in soco-sim)
           blockTime  seconds every other block takes (0; soco-sim uses 0.5), to let a child follow the lines
           offAtEnd  switch all outputs off at END and on stop (true) */
  function start(program, io, opts) {
    const o = Object.assign({ endTime: 0.5, blockTime: 0, offAtEnd: true }, opts);
    const state = { blockId: null, index: -1, finished: false, stopped: false, error: null, time: 0, waitLeft: 0 };
    const out = {}, wrong = validate(program);
    const write = (pin, v) => { if (out[pin] !== v) { out[pin] = v; io.write(pin, v); } };
    const allOff = () => OUTPUTS.forEach((p) => write(p, 0));
    const finish = () => { state.finished = true; state.blockId = null; state.index = -1; state.waitLeft = 0; if (o.offAtEnd) allOff(); };
    if (wrong.length) { state.error = wrong[0]; state.finished = true; state.blockId = wrong[0].id; state.index = wrong[0].index; return { state, step: () => state, stop: () => { state.stopped = true; } }; }

    const code = compile(normalise(program)); let pc = 0, hold = 0, ending = false;
    allOff(); state.blockId = code[0].id; state.index = 0;
    // an output answers with what the program set it to; only buttons and sensors are asked from the page
    const value = (v) => { if (isNum(v)) return v; if (v in out) return out[v]; const r = Number(io.read(v)); return Number.isFinite(r) ? r : 0; };
    const test = (b) => { const x = value(b.a), y = value(b.b); return b.op === '=' ? x === y : b.op === '≠' ? x !== y : b.op === '<' ? x < y : x > y; };

    function one() {
      const c = code[pc++];
      if (!c.quiet) { state.blockId = c.id; state.index = c.index; hold = o.blockTime; }
      if (c.do === 'set') write(c.b.pin, kind(c.b.pin) === 'motor' ? motorValue(c.b.value) : c.b.value);
      else if (c.do === 'wait') hold = c.b.seconds;
      else if (c.do === 'test') { if (!test(c.b)) pc = c.no; }
      else if (c.do === 'repeat') { c.left = c.n; if (!c.left) pc = c.no; }
      else if (c.do === 'again') { if (--code[c.to].left > 0) pc = c.to + 1; }
      else if (c.do === 'jump') pc = c.to;
      else if (c.do === 'end') { hold = Math.max(o.endTime, o.blockTime); ending = true; }
    }
    function step(dt) {
      if (state.finished) return state;
      let left = dt > 0 && Number.isFinite(dt) ? dt : 0, now = 0, all = 0;
      for (;;) {
        if (hold > 0) {
          const use = Math.min(hold, left); hold -= use; left -= use; state.time += use;
          if (hold > EPS) break;
          hold = 0; if (use > 0) now = 0;
        }
        if (ending) { finish(); break; }
        // a loop without WAIT: enough for this step, the rest of its time is used up
        if (now++ >= PER_MOMENT || all++ >= PER_STEP) { state.time += left; break; }
        one();
      }
      state.waitLeft = hold;
      return state;
    }
    return { state, step, stop() { if (state.finished) return; state.stopped = true; finish(); } };
  }

  const API = { start, validate, normalise, walk, kind, lists, motorValue, PINS, OUTPUTS, TYPES, OPS, LIMITS };
  if (typeof module === 'object' && module.exports) module.exports = API; else window.SoCoProgram = API;
})();
