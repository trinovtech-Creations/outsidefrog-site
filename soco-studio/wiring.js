/* SoCo Studio, legs and wires.
   Puts every LEG of a part into a real hole of the breadboard, and draws jumper wires between holes, so that the circuit engine can be told exactly what is joined.
   Two halves: the rules (holes, legs, places, netlist) are plain numbers and run in node too; the drawing needs the global THREE and soco-class/models.js.
   All numbers are millimetres in the bench's directions: x right, y up, z towards the viewer, the middle of the breadboard at 0, 0. Only place().position is in scene units (MM each).
   Read wiring.API.md for how to use it. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SoCoWiring = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ============ names that must be the same in the engine (change them here only) ============ */
  const ROWS = { a: -13.97, b: -11.43, c: -8.89, d: -6.35, e: -3.81, f: 3.81, g: 6.35, h: 8.89, i: 11.43, j: 13.97 }; // z of each row
  /* The four long lines. T = beside row j (near the viewer), B = beside row a (at the back), as in engine/board.js. The model prints no + or - on them: + is the inner line, - the outer one.
     Each line has 50 holes in groups of five and is cut in the middle of the board (two metal strips, rail1 to rail8 in the model), so the engine has to run with splitRails: true.
     A hole is called after the printed number at its left: T+7 stands between the columns 7 and 8. There is no T+6, T+12 ... T+60: those are the empty steps between the groups. */
  const LINES = [
    { line: 'B-', z: -26.94, metal: ['rail1', 'rail2'] },
    { line: 'B+', z: -24.4, metal: ['rail3', 'rail4'] },
    { line: 'T+', z: 24.4, metal: ['rail5', 'rail6'] },
    { line: 'T-', z: 26.94, metal: ['rail7', 'rail8'] },
  ];
  const stripOf = { ae: (col) => col + 'a-e', fj: (col) => col + 'f-j', rail: (line, left) => line + (left ? 'L' : 'R') };
  const ALIAS = { light: 'lightsensor', controller: 'soco' };   // names of the model files that the engine calls differently

  /* ============ the board ============ */
  const MM = 0.05, TOP = 9.25, PITCH = 2.54, X10 = -52.07, COLS = 60, DEEP = 8.2; // DEEP: from the top face down to the metal strip's floor
  const holes = [], byName = new Map();
  const addHole = (h) => { holes.push(h); byName.set(h.name, h); };
  for (let col = 1; col <= COLS; col++) for (const row in ROWS) addHole({ name: row + col, x: +(X10 + (col - 10) * PITCH).toFixed(3), y: TOP, z: ROWS[row], row, col, rail: null, strip: stripOf[row < 'f' ? 'ae' : 'fj'](col) });
  for (const L of LINES) for (let n = 1; n < COLS; n++) if (n % 6) addHole({ name: L.line + n, x: +(X10 + (n - 9.5) * PITCH).toFixed(3), y: TOP, z: L.z, row: null, col: n, rail: L.line, strip: stripOf.rail(L.line, n < 30), metal: L.metal[n < 30 ? 0 : 1] });
  const hole = (n) => byName.get(n) || null;
  const at = (h) => (typeof h === 'string' ? byName.get(h) : h);

  /* the hole nearest to a point (mm), or null when none is within maxMm */
  function nearest(xMm, zMm, maxMm) { let best = null, d = (maxMm == null ? 3 : maxMm) ** 2; for (const h of holes) { const e = (h.x - xMm) ** 2 + (h.z - zMm) ** 2; if (e <= d) { d = e; best = h; } } return best; }

  /* ============ the parts ============
     pins: where each leg is in the model file, in model mm [x, y, z], measured from the GLB (wiring.API.md says how).
     grid: where the legs stand on the board, in steps of one hole [right, towards the viewer] from the first leg, when the part is not turned.
     pose: how the model is turned before its legs point down and lie on that grid (Euler x, y, z). up: the height in the turned model that ends up level with the board's top face.
     bend: [from, to] model heights between which a leg leans over to its hole: above 'from' the model is untouched, below 'to' the leg stands exactly in the hole.
     cover: which holes the body lies on, [x, z] in mm from the middle between the legs, part not turned: nothing else can go in there. round: how wide a tall round head is (radius).
     legs: materials of the legs. tip: how deep the legs go (mm below the top face). */
  const P = Math.PI, BUZZ = Math.atan2(4.38, 6.06);
  const PARTS = {
    led: { name: 'LED light', model: 'led', order: ['anode', 'cathode'], grid: { anode: [0, 0], cathode: [1, 0] }, pins: { anode: [-1.35, 7, -0.03], cathode: [1.36, 7, 0.03] }, pose: [0, 0, 0], up: 7, bend: [14, 7.5], legs: ['tin_leg'], tip: { anode: 7, cathode: 5 }, round: 2.9, across: [['anode', 'cathode']] },
    resistor: { name: 'Resistor', model: 'resistor', order: ['a', 'b'], grid: { a: [0, 0], b: [4, 0] }, pins: { a: [-14.41, 1.22, 0], b: [14.41, 1.22, 0] }, pose: [0, 0, 0], up: 0.01, legs: [], hide: ['tin'], lead: { y: 1.21, r: 0.28, from: 3.05, deep: 6.2 }, span: [4, 4, 6], soft: 1.5, tip: { a: 6.2, b: 6.2 }, cover: (x, z) => Math.abs(x) < 3.36 && Math.abs(z) < 1.23, across: [['a', 'b']] },
    button: { name: 'Push button', model: 'button', order: ['a1', 'b1', 'a2', 'b2'], grid: { a1: [0, 0], b1: [2, 0], a2: [0, 3], b2: [2, 3] }, pins: { a1: [-3.42, 1.7, 2.25], a2: [3.42, 1.7, 2.25], b1: [-3.42, 1.7, -2.25], b2: [3.42, 1.7, -2.25] }, pose: [0, -P / 2, 0], up: 3.35, bend: [4.4, 3.3], legs: ['leg_tin'], tip: { a1: 3.35, b1: 3.35, a2: 3.35, b2: 3.35 }, cover: (x, z) => Math.abs(x) < 3 && Math.abs(z) < 3, groove: [['a1', 'a2'], ['b1', 'b2']], reach: 7, across: [['a1', 'b1']] },
    buzzer: { name: 'Buzzer', model: 'buzzer', order: ['plus', 'minus'], grid: { plus: [0, 0], minus: [3, 0] }, pins: { plus: [-3.05, 3, -2.18], minus: [3.08, 3, 2.2] }, pose: [0, BUZZ, 0], up: 5.45, bend: [5.5, 4.6], legs: ['pin_tin'], tip: { plus: 5.45, minus: 3.95 }, cover: (x, z) => Math.hypot(x, z) < 6, across: [['plus', 'minus']] },
    // its four pins lie flat: the little board stands up when they go into the holes, with its parts towards the viewer
    lightsensor: { name: 'Light sensor', model: 'light', order: ['ao', 'do', 'gnd', 'vcc'], grid: { ao: [0, 0], do: [1, 0], gnd: [2, 0], vcc: [3, 0] }, pins: { ao: [18, 6.76, 3.85], do: [18, 6.68, 1.27], gnd: [18, 6.73, -1.2], vcc: [18, 6.65, -3.83] }, pose: 'flat', up: -15.0, bend: [-14.95, -15.3], legs: ['pin_metal'], tip: { ao: 5.75, do: 5.75, gnd: 5.75, vcc: 5.75 }, cover: (x, z) => Math.abs(x) < 7.1 && z > -6.3 && z < -0.8, across: [['vcc', 'gnd']] },
    // the real board has TRIG and ECHO; the engine reads one signal, 'out', which is the ECHO pin. TRIG still takes a hole
    distance: { name: 'Distance sensor', model: 'distance', order: ['vcc', 'trig', 'out', 'gnd'], grid: { vcc: [0, 0], trig: [1, 0], out: [2, 0], gnd: [3, 0] }, pins: { vcc: [-3.85, 3, -8.53], trig: [-1.21, 3, -8.59], out: [1.25, 3, -8.5], gnd: [3.74, 3, -8.57] }, pose: [0, 0, 0], up: 6.7, bend: [7.2, 6.4], legs: ['pin_tin'], tip: { vcc: 6.65, trig: 6.65, out: 6.65, gnd: 6.65 }, cover: (x, z) => Math.abs(x) < 22.5 && z > 1 && z < 17.5, unknown: ['trig'], across: [['vcc', 'gnd']] },
    /* parts that stand on the desk. ends: where a wire goes on: at (model mm), dir (the way the wire leaves), plug: 'socket' goes over a pin, 'clip' onto a metal tab */
    motor: { name: 'Motor with fan', model: 'motor', free: true, order: ['a', 'b'], ends: { a: { at: [12.6, 37.2, -6.7], dir: [0.15, 0.8, -0.6], plug: 'clip' }, b: { at: [12.6, 37.3, 6.7], dir: [0.15, 0.8, 0.6], plug: 'clip' } } },
    soco: { name: 'SoCo Controller', model: 'controller', free: true, ends: {} },
  };
  /* the Controller's pins: [side: 0 near the viewer, 1 middle, 2 far; place -2 to 2; row 0 upper, 1 lower]. The model has 30 pins in three sockets and no names printed on them.
     Only the first five are known (the classroom's builds use them). THE OTHERS ARE A GUESS until the client confirms the order.
     From the client's pinout reply of 9-Dec-2026 (version 1): there is no 3V3 pin, and 5V is on the header of the motors. So 5V is in the right socket, but its place in it is a guess too. */
  const PINS = { P0: [0, 0, 0], P1: [0, -1, 0], GND: [0, 2, 0], 'M1+': [2, 1, 0], 'M1-': [2, 0, 0], '5V': [2, 2, 0], P2: [0, -2, 0], P3: [1, 2, 0], P4: [1, 1, 0], P5: [1, 0, 0], P6: [1, -1, 0], P9: [1, -2, 0], P7: [1, 2, 1], P8: [1, 1, 1], 'M2+': [2, -1, 0], 'M2-': [2, -2, 0] };
  const PINS_KNOWN = ['P0', 'P1', 'GND', 'M1+', 'M1-'];
  for (const n in PINS) { const [s, k, low] = PINS[n]; PARTS.soco.ends[n] = { at: [75.5, low ? 17.93 : 20.47, [21.9, -1.4, -21.4][s] + k * PITCH], dir: [1, 0, 0], plug: 'socket' }; }
  PARTS.soco.order = Object.keys(PINS);

  /* ---------- small sums. One turn = 90 degrees to the left, seen from above (the same as rotation.y = +90 degrees) ---------- */
  const mod4 = (t) => ((Math.round(t || 0) % 4) + 4) % 4;
  const turn = ([x, z], t) => { for (let i = 0; i < mod4(t); i++) [x, z] = [z, -x]; return [x + 0, z + 0]; };
  const yaw = (a) => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });
  const spin = (v, a) => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
  const typeOf = (t) => ALIAS[t] || t;
  const mean = (L) => L.reduce((s, q) => [s[0] + q[0] / L.length, s[1] + q[1] / L.length], [0, 0]);
  const spanOf = (S, n) => (S.span ? Math.max(S.span[1], Math.min(S.span[2], Math.round(n || S.span[0]))) : 0);
  /* the grid of a part, in holes; the resistor's legs can be 4 to 6 holes apart */
  const gridOf = (S, n) => (S.span ? { a: [0, 0], b: [spanOf(S, n), 0] } : S.grid);

  /* ============ one table with its parts and wires ============ */
  function create() {
    const parts = new Map(), wires = new Map(), used = new Map(), count = {};   // used: hole or terminal -> { kind, id }
    const W = {};
    const newId = (k) => { let id; do { count[k] = (count[k] || 0) + 1; id = k + count[k]; } while (parts.has(id) || wires.has(id)); return id; };
    const free = (kind, id) => { for (const [k, v] of used) if (v.kind === kind && v.id === id) used.delete(k); };
    const mine = (u, id) => u && u.kind !== 'wire' && u.id === id, nameOf = (id) => PARTS[parts.get(id).type].name;
    const who = (n) => { const u = used.get(n); return !u ? '' : u.kind === 'wire' ? 'a wire' : 'the ' + nameOf(u.id); };

    /* ---------- may this part stand here? Nothing is changed. o: { id: the part that is being moved (its own holes do not count), span: holes between the resistor's legs } ---------- */
    W.check = (type, holeName, turns, o) => {
      o = o || {}; type = typeOf(type); const S = PARTS[type], t = mod4(turns), h0 = at(holeName), no = (why) => ({ ok: false, type, hole: h0 ? h0.name : null, turns: t, legs: null, position: null, quaternion: null, why });
      if (!S) return no('I do not know this part.');
      if (S.free) return no(`The ${S.name} does not go into the breadboard. Put it on the desk and join it with wires.`);
      if (!h0) return no('Hold the part over a hole of the breadboard.');
      const G = gridOf(S, o.span), legs = {}, H = {}, tol = S.soft || 0.3;
      for (const n of S.order) {
        const [dx, dz] = turn(G[n], t), x = h0.x + dx * PITCH, z = h0.z + dz * PITCH; let h = nearest(x, z, tol);
        if (!h) {
          if (Math.abs(x) > 76.2 || Math.abs(z) > 28.2) return no('One leg would hang over the edge of the board. Move the part a little towards the middle.');
          if (S.groove) return no(mod4(t) % 2 ? 'Turn the button once more: it has to sit across the groove, with two legs on each side.' : 'Put the button over the groove in the middle: two legs in row e and two legs in row f.');
          if (Math.abs(z) < 3.5) return no('One leg would stand in the groove. There is no hole there.');
          return no('There is no hole under one leg. Move the part a little.');
        }
        legs[n] = h.name; H[n] = h;
      }
      if (S.groove && !S.groove.every(([p, q]) => H[p].row && H[q].row && [H[p].row, H[q].row].sort().join('') === 'ef')) return no(t % 2 ? 'Turn the button once more: it has to sit across the groove, with two legs on each side.' : 'Put the button over the groove in the middle: two legs in row e and two legs in row f.');
      for (const n of S.order) { const u = used.get(legs[n]); if (u && !mine(u, o.id)) return no(u.kind === 'body' ? `Hole ${legs[n]} is under ${who(legs[n])}.` : `Hole ${legs[n]} is taken by ${who(legs[n])}. Only one leg fits into a hole.`); }
      const L = S.order.map((n) => H[n]), cx = L.reduce((s, h) => s + h.x, 0) / L.length, cz = L.reduce((s, h) => s + h.z, 0) / L.length;
      // a soft-legged part lies exactly from hole to hole, also when it goes from a rail to a row, where the holes are half a step beside each other
      let a = (t * P) / 2, span = 0; if (S.lead) { const dx = H.b.x - H.a.x, dz = H.b.z - H.a.z; a = Math.atan2(-dz, dx); span = Math.hypot(dx, dz); }
      const body = S.cover ? holes.filter((h) => { if (Math.abs(h.x - cx) > 23 || Math.abs(h.z - cz) > 23 || L.includes(h)) return false; const v = spin([h.x - cx, 0, h.z - cz], -a); return S.cover(v[0], v[2]); }).map((h) => h.name) : [];
      for (const n of body) { const u = used.get(n); if (u && !mine(u, o.id)) return no(`There is no room here: ${who(n)} is in the way in hole ${n}.`); }
      if (S.round) for (const q of parts.values()) if (q.id !== o.id && PARTS[q.type].round && Math.hypot(q.position.x / MM - cx, q.position.z / MM - cz) < S.round + PARTS[q.type].round - 0.8) return no(`There is no room here: it would bump into the other ${S.name}.`);
      const short = S.across.find(([p, q]) => H[p].strip === H[q].strip);
      return { ok: true, type, hole: h0.name, turns: t, legs, body, position: { x: cx * MM, y: TOP * MM, z: cz * MM }, quaternion: yaw(a), span, why: '', hint: short ? `The legs in ${H[short[0]].name} and ${H[short[1]].name} are joined under the board, so the current goes past the ${S.name}. Turn it, or move one leg to another column.` : '' };
    };
    /* the best place for a part whose MIDDLE is held over a point (mm): the nearest holes where all legs fit. Nothing is changed; give the answer to place() */
    W.near = (type, xMm, zMm, turns, o) => {
      o = o || {}; type = typeOf(type); const S = PARTS[type]; if (!S || S.free) return W.check(type, null, turns, o);
      const G = gridOf(S, o.span), m = turn(mean(S.order.map((n) => G[n])), turns), x = xMm - m[0] * PITCH, z = zMm - m[1] * PITCH, max = o.maxMm || S.reach || 3, d = (h) => Math.hypot(h.x - x, h.z - z);
      const L = holes.filter((h) => d(h) <= max).sort((p, q) => d(p) - d(q)); let first = null;
      for (const h of L) { const r = W.check(type, h.name, turns, o); if (r.ok) return r; first = first || r; }
      return first || W.check(type, null, turns, o);
    };
    /* put a part in (or move it: o.id). Its legs take their holes */
    W.place = (type, holeName, turns, o) => {
      o = o || {}; const r = W.check(type, holeName, turns, o); if (!r.ok) return r; const old = o.id && parts.get(o.id); if (old && old.type !== r.type) return Object.assign(r, { ok: false, why: 'This name belongs to another part.' });
      const id = o.id || newId(r.type); free('part', id); free('body', id); parts.set(id, { id, type: r.type, hole: r.hole, turns: r.turns, legs: r.legs, span: o.span || 0, position: r.position, quaternion: r.quaternion }); for (const n of r.body) used.set(n, { kind: 'body', id }); for (const n in r.legs) used.set(r.legs[n], { kind: 'part', id }); r.id = id; return r;
    };
    /* stand a part on the desk. Wires go to its ends. The Controller's are called like its pins (P0, GND), the others id.leg, for example motor1.a */
    const endName = (p, n) => (p.type === 'soco' ? n : p.id + '.' + n), endsOf = (p) => (p.at ? PARTS[p.type].order.map((n) => endName(p, n)) : []), owner = new Map();   // owner: end -> [part, leg]
    const touches = (w, p) => { const E = endsOf(p); return E.includes(w.from) || E.includes(w.to); };
    W.placeFree = (type, xMm, zMm, turns, o) => {
      o = o || {}; type = typeOf(type); const S = PARTS[type]; if (!S || !S.free) return { ok: false, type, why: S ? `The ${S.name} goes into the breadboard.` : 'I do not know this part.' };
      if (type === 'soco' && [...parts.values()].some((p) => p.type === 'soco') && o.id !== 'soco') return { ok: false, type, why: 'One Controller is enough.' };
      const id = type === 'soco' ? 'soco' : o.id || newId(type), t = mod4(turns), p = { id, type, at: [xMm, zMm], turns: t, legs: {}, position: { x: xMm * MM, y: 0, z: zMm * MM }, quaternion: yaw((t * P) / 2) }; for (const n of S.order) { p.legs[n] = endName(p, n); owner.set(p.legs[n], [p, n]); } parts.set(id, p); for (const w of wires.values()) if (w.draw && touches(w, p)) w.draw();
      return { ok: true, id, type, legs: { ...p.legs }, turns: t, position: p.position, quaternion: p.quaternion, why: '' };
    };
    /* take a part away. Wires that were plugged into the part itself (motor, Controller) go too; the answer lists them */
    W.take = (id) => { const p = parts.get(id); if (!p) return []; free('part', id); free('body', id); const gone = [...wires.values()].filter((w) => touches(w, p)).map((w) => w.id); gone.forEach((w) => W.removeWire(w)); endsOf(p).forEach((n) => owner.delete(n)); parts.delete(id); return gone; };
    W.usedBy = (n) => used.get(n) || null;
    W.parts = parts; W.wires = wires;

    /* where a wire ends: a hole ('j10'), a pin of the Controller ('P0'), an end of a part ('motor1.a'), or a free point { x, y, z } in mm while it is being dragged */
    W.end = (e) => {
      if (e && typeof e === 'object') return { name: null, at: [e.x, e.y == null ? TOP + 14 : e.y, e.z], dir: [0, 1, 0], plug: 'pin' };
      const h = hole(e); if (h) return { name: h.name, at: [h.x, TOP, h.z], dir: [0, 1, 0], plug: 'pin' };
      if (!owner.has(e)) return null; const [p, n] = owner.get(e), q = PARTS[p.type].ends[n],
        a = (p.turns * P) / 2, v = spin(q.at, a); return { name: e, at: [v[0] + p.at[0], v[1], v[2] + p.at[1]], dir: spin(q.dir, a), plug: q.plug };
    };
    W.ends = () => [...owner.keys()].map(W.end);
    const lead = (e) => (owner.has(e) && owner.get(e)[0].type !== 'soco' ? owner.get(e) : null);   // an end of the motor: its wire is a leg of the motor for the engine
    W.taken = (e) => (W.usedBy(e).kind === 'body' ? `Hole ${e} is under ${who(e)}. Use another hole of the same strip.` : hole(e) ? `Hole ${e} is taken by ${who(e)}. Use another hole of the same strip.` : `${owner.has(e) ? owner.get(e)[1] : e} already has a wire. Use the breadboard to join more wires to it.`);
    /* may a wire go from here to there? id: the wire that is being changed */
    W.checkWire = (from, to, id) => {
      const no = (why) => ({ ok: false, why }); for (const e of [from, to]) { if (typeof e !== 'string' || !W.end(e)) return no('Put the end of the wire into a hole.'); const u = used.get(e); if (u && !(u.kind === 'wire' && u.id === id)) return no(W.taken(e)); }
      if (from === to) return no('A wire needs two different holes.'); if (lead(from) && lead(to)) return no('Join the motor to the breadboard or to the Controller.'); const a = hole(from), b = hole(to); return { ok: true, why: '', hint: a && b && a.strip === b.strip ? 'These two holes are already joined under the board. This wire changes nothing.' : '' };
    };
    W.setWire = (w) => { free('wire', w.id); wires.set(w.id, w); used.set(w.from, { kind: 'wire', id: w.id }); used.set(w.to, { kind: 'wire', id: w.id }); };
    W.dropWire = (id) => { free('wire', id); wires.delete(id); };
    W.newWireId = () => newId('wire');

    /* everything the engine needs, as plain JSON. The wire of a motor is the motor's own leg for the engine: it gives the motor the hole or pin at its other end and is listed in 'leads', not in 'wires' */
    W.netlist = () => {
      const L = [...wires.values()], own = {}, leads = [], out = []; for (const w of L) { const a = lead(w.from), b = lead(w.to), q = a || b; if (!q) { out.push({ id: w.id, from: w.from, to: w.to, colour: w.colour }); continue; } const to = a ? w.to : w.from; (own[q[0].id] = own[q[0].id] || {})[q[1]] = to; leads.push({ id: w.id, part: q[0].id, leg: q[1], to, colour: w.colour }); }
      return {
        parts: [...parts.values()].filter((p) => p.type !== 'soco').map((p) => { const o = { id: p.id, type: p.type, legs: {}, turns: p.turns }; if (p.at) { o.at = [...p.at]; o.legs = own[p.id] || {}; return o; } o.hole = p.hole; for (const n in p.legs) if ((PARTS[p.type].unknown || []).includes(n)) (o.unused = o.unused || {})[n] = p.legs[n]; else o.legs[n] = p.legs[n]; return o; }),
        wires: out, leads, controller: parts.has('soco') ? { at: [...parts.get('soco').at], turns: parts.get('soco').turns } : null,
      };
    };
    /* bring the engine (SoCoCircuit.create({ splitRails: true })) to the same state. Parts that stay keep their settings and their state; only what changed is told */
    W.tell = (sim) => {
      const N = W.netlist(), want = new Map(N.parts.map((p) => [p.id, [p.type, p.legs]])); N.wires.forEach((w) => want.set(w.id, ['wire', { a: w.from, b: w.to }]));
      const key = (type, legs) => type + Object.keys(legs).sort().map((n) => `|${n}:${legs[n]}`).join(''), has = new Map(sim.list().map((e) => [e.id, key(e.type, e.legs)]));
      for (const id of has.keys()) if (!want.has(id)) sim.remove(id); for (const [id, [type, legs]] of want) if (has.get(id) !== key(type, legs)) sim.place(id, type, { legs }); return sim;
    };
    W.clear = () => { [...wires.keys()].forEach((id) => W.removeWire(id)); parts.clear(); used.clear(); owner.clear(); };
    draw(W); return W;
  }

  /* ============ drawing (needs THREE) ============ */
  const COLOURS = { red: '#d8321f', black: '#26282e', yellow: '#f2c21a', green: '#1f9d57', blue: '#2563c9', orange: '#f07a1a' };
  const WIRE = { r: 0.65, pin: 0.32, deep: 6, plug: 1.12, tall: 9 };   // thickness of a wire, its pin and its plug (mm)

  /* A part ready for the board: a group whose 0, 0, 0 is the middle between its legs, level with the board's top face. The body is the real model; its legs lean to the exact hole distance.
     src: what SoCoModels.load() gave. Gives { g, inner, t } (t: what SoCoModels.take gives, with its pieces and handles) */
  function mesh(type, src) {
    type = typeOf(type); const T = THREE, M = window.SoCoModels, S = PARTS[type], was = new Set(M.all), t = M.take(src, MM * 1000), mats = [...M.all].filter((m) => !was.has(m)), g = new T.Group(), inner = new T.Group(), own = []; inner.add(t.root); g.add(inner);
    if (!S.free) {
      const q = new T.Quaternion(); if (S.pose === 'flat') q.setFromEuler(new T.Euler(0, -P / 2, 0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, -P / 2))); else q.setFromEuler(new T.Euler(...S.pose)); inner.quaternion.copy(q);
      const pin = {}; S.order.forEach((n) => { pin[n] = new T.Vector3(...S.pins[n]).applyQuaternion(q); }); const c = mean(S.order.map((n) => [pin[n].x, pin[n].z])), G = mean(S.order.map((n) => S.grid[n])); inner.position.set(-c[0], -S.up, -c[1]).multiplyScalar(MM);
      const legs = S.order.map((n) => ({ x: pin[n].x - c[0], z: pin[n].z - c[1], dx: 0, dz: 0, n })); legs.forEach((l) => { l.dx = (S.grid[l.n][0] - G[0]) * PITCH - l.x; l.dz = (S.grid[l.n][1] - G[1]) * PITCH - l.z; });
      g.updateMatrixWorld(true); const v = new T.Vector3(), back = new T.Matrix4(), seen = new Map();
      inner.traverse((o) => {
        if (!o.isMesh) return; if (S.hide && S.hide.includes(o.material.name)) { o.visible = false; return; } if (!S.legs.includes(o.material.name)) return;
        const old = o.geometry; if (seen.has(old)) { o.geometry = seen.get(old); return; } const a = old.attributes.position, pos = new Float32Array(a.count * 3); back.copy(o.matrixWorld).invert();
        for (let i = 0; i < a.count; i++) {
          v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).divideScalar(MM); const y = v.y + S.up, k = Math.min(1, Math.max(0, (S.bend[0] - y) / (S.bend[0] - S.bend[1]))), w = k * k * (3 - 2 * k);
          if (w) { let b = legs[0], d = 1e9; for (const l of legs) { const e = (l.x - v.x) ** 2 + (l.z - v.z) ** 2; if (e < d) { d = e; b = l; } } v.x += b.dx * w; v.z += b.dz * w; }
          v.multiplyScalar(MM).applyMatrix4(back).toArray(pos, i * 3);
        }
        const n = old.clone(); n.setAttribute('position', new T.BufferAttribute(pos, 3)); n.computeBoundingBox(); n.computeBoundingSphere(); o.geometry = n; own.push(n); seen.set(old, n);
      });
    }
    g.userData.wiring = { type, own, mats, span: 0, leads: null };   // mats: also those that SoCoModels.take made and then replaced
    if (S.lead) leads(g, spanOf(S) * PITCH);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = !o.material.transparent || o.castShadow; o.receiveShadow = true; } }); return { g, inner, t };
  }
  /* the resistor's two legs: out of the body, round a small bend, down into the holes that are 'span' mm apart */
  function leads(g, span) {
    const T = THREE, u = g.userData.wiring, S = PARTS[u.type].lead; if (u.leads && Math.abs(u.span - span) < 0.01) return; const h = span / 2, R = 1.1, path = new T.CurvePath(), y = S.y; u.span = span; const V = (x, q) => new T.Vector3(x * MM, q * MM, 0);
    path.add(new T.LineCurve3(V(S.from, y), V(h - R, y))); path.add(new T.QuadraticBezierCurve3(V(h - R, y), V(h, y), V(h, y - R))); path.add(new T.LineCurve3(V(h, y - R), V(h, -S.deep)));
    const geo = new T.TubeGeometry(path, 24, S.r * MM, 10, false); if (u.leads) { u.leads[0].geometry.dispose(); u.leads.forEach((m) => { m.geometry = geo; }); return; }
    const mat = new T.MeshStandardMaterial({ color: '#c9ccd0', metalness: 1, roughness: 0.3 }); u.leads = [0, 1].map((i) => { const m = new T.Mesh(geo, mat); m.rotation.y = i * P; m.name = 'lead'; m.castShadow = m.receiveShadow = true; g.add(m); return m; });
  }
  /* move a part's group to the place that check(), near(), place() or placeFree() gave. lift: mm above it, while it is held */
  function pose(g, r, lift) { g.position.set(r.position.x, r.position.y + (lift || 0) * MM, r.position.z); g.quaternion.set(r.quaternion.x, r.quaternion.y, r.quaternion.z, r.quaternion.w); if (r.span && g.userData.wiring.leads) leads(g, r.span); return g; }
  /* lay a part on the desk (the tray): it stands on its lowest point */
  function toDesk(g, xMm, zMm, turns) { const S = PARTS[g.userData.wiring.type]; g.position.set(xMm * MM, S.free ? 0 : Math.max(...Object.values(S.tip)) * MM, zMm * MM); g.quaternion.set(0, 0, 0, 1); const q = yaw((mod4(turns) * P) / 2); g.quaternion.set(q.x, q.y, q.z, q.w); return g; }
  /* take a part's group out of the scene and free what belongs to it alone. The loaded model itself stays in SoCoModels for the next copy */
  function dispose(g) {
    const u = g.userData.wiring, M = window.SoCoModels; if (!u) return; const mats = new Set(u.mats); g.traverse((o) => { if (o.isMesh) mats.add(o.material); }); u.own.forEach((n) => n.dispose()); if (u.leads) u.leads[0].geometry.dispose();
    mats.forEach((m) => { m.dispose(); if (M && M.all) M.all.delete(m); }); u.own = []; u.mats = []; u.leads = null; if (g.parent) g.parent.remove(g);
  }

  function draw(W) {
    /* ---------- the shape of a wire: a pin and a plug at each end, and a bow between them that is higher the longer the wire is ---------- */
    const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
    function bow(a, b) {
      const da = V3(a.dir).normalize(), db = V3(b.dir).normalize(), A = V3(a.at).addScaledVector(da, WIRE.tall - 1), B = V3(b.at).addScaledVector(db, WIRE.tall - 1), L = A.distanceTo(B), k = Math.min(62, 9 + 0.5 * L), u = B.clone().sub(A).setY(0); if (u.lengthSq() < 1e-6) u.set(1, 0, 0); u.normalize();
      const s = Math.max(0, 9 - L) * 0.7;   // a very short wire opens into a small loop, otherwise it would fold onto itself
      const c = new THREE.CubicBezierCurve3(A, A.clone().addScaledVector(da, k).addScaledVector(u, -s), B.clone().addScaledVector(db, k).addScaledVector(u, s), B); c.getPointAt = c.getPoint; c.getTangentAt = c.getTangent; return c;   // steps of equal t, not of equal length: that puts more of them into the bends
    }
    // one plug with its pin, standing on 0 and looking up
    const kit = () => { const T = THREE, body = new T.CylinderGeometry(WIRE.plug * 0.82, WIRE.plug, WIRE.tall, 20), pin = new T.CylinderGeometry(WIRE.pin, WIRE.pin * 0.7, WIRE.deep + 0.6, 8); body.translate(0, WIRE.tall / 2 + 0.05, 0); pin.translate(0, (0.6 - WIRE.deep) / 2, 0); return { body, pin }; };

    /* a jumper. from, to: hole, end of a part, or a free point (then it is a preview and not part of the circuit). Gives the wire, or { ok: false, why } */
    W.createWire = (scene, from, to, colour, o) => {
      o = o || {}; const T = THREE, preview = typeof from !== 'string' || typeof to !== 'string'; let hint = ''; if (!preview) { const c = W.checkWire(from, to); if (!c.ok) return c; hint = c.hint; } else for (const e of [from, to]) if (W.usedBy(e)) return { ok: false, why: W.taken(e) };
      const id = preview ? null : W.newWireId(), name = COLOURS[colour] ? colour : 'red', g = new T.Group(), plastic = new T.MeshStandardMaterial({ color: COLOURS[name], roughness: 0.42 }), metal = new T.MeshStandardMaterial({ color: '#d8c07a', metalness: 1, roughness: 0.3 }), K = kit();
      const tube = new T.Mesh(new T.BufferGeometry(), plastic), plugs = [0, 1].map(() => { const q = new T.Group(), b = new T.Mesh(K.body, plastic), p = new T.Mesh(K.pin, metal); q.add(b, p); q.userData.pin = p; return q; }); g.add(tube, ...plugs); g.scale.setScalar(MM); g.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } });
      const w = { ok: true, why: '', hint, id, from, to, colour: name, preview, g, points: [] }; g.userData.wire = w;
      w.draw = () => { const a = W.end(w.from), b = W.end(w.to); if (!a || !b) return; const c = bow(a, b), L = V3(a.at).distanceTo(V3(b.at)), geo = new T.TubeGeometry(c, Math.round(Math.min(56, 26 + L / 5)), WIRE.r, 10, false); tube.geometry.dispose(); tube.geometry = geo; [a, b].forEach((e, i) => { plugs[i].position.set(...e.at); plugs[i].quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), V3(e.dir).normalize()); plugs[i].userData.pin.visible = e.plug === 'pin'; }); w.points = [V3(a.at), ...c.getPoints(16), V3(b.at)]; };
      w.setColour = (c) => { if (COLOURS[c]) { w.colour = c; plastic.color.set(COLOURS[c]); } return w; };
      w.glow = (on) => { plastic.emissive.set(on ? COLOURS[w.colour] : '#000'); plastic.emissiveIntensity = on ? 0.6 : 0; return w; };
      w.free = () => { if (g.parent) g.parent.remove(g); tube.geometry.dispose(); K.body.dispose(); K.pin.dispose(); plastic.dispose(); metal.dispose(); };
      w.draw(); scene.add(g); if (!preview) W.setWire(w); return w;
    };

    /* change a wire: to = { from, to, colour }, each one may be left out. When it may not go there, it stays as it was and the answer says why */
    W.updateWire = (w, to) => { w = typeof w === 'string' ? W.wires.get(w) : w; if (!w) return { ok: false, why: 'This wire is gone.' }; const a = to.from === undefined ? w.from : to.from, b = to.to === undefined ? w.to : to.to; let c = { ok: true, why: '', hint: '' }; if (!w.preview && (a !== w.from || b !== w.to)) { c = W.checkWire(a, b, w.id); if (!c.ok) return c; w.from = a; w.to = b; W.setWire(w); } w.from = a; w.to = b; if (to.colour) w.setColour(to.colour); w.draw(); return c; };
    W.removeWire = (w) => { w = typeof w === 'string' ? W.wires.get(w) : w; if (!w) return false; if (w.id) W.dropWire(w.id); w.free(); return true; };

    /* drawing a wire with the finger or the hand: begin at a hole, move() while dragging, drop() at the end */
    W.startWire = (scene, from, colour) => {
      const e = W.end(from); if (!e) return { ok: false, why: 'Begin at a hole.' }; const w = W.createWire(scene, from, { x: e.at[0] + 0.01, y: e.at[1] + 12, z: e.at[2] }, colour); if (!w.ok) return w; let over = null;
      return { ok: true, why: '', wire: w,
        /* ray: a THREE.Ray, or { x, z } in mm. The free end jumps to the hole or pin near it. Gives { to, ok, why } */
        move(ray) { const s = ray.origin ? W.socketAt(ray) : nearest(ray.x, ray.z, 3); over = s ? s.name : null; const p = ray.origin ? W.deskPoint(ray) : ray; if (over === from) over = null; const c = over ? W.checkWire(from, over) : { ok: false, why: '' }, q = over ? { x: s.at ? s.at[0] : s.x, z: s.at ? s.at[2] : s.z } : p;
          if (c.ok) W.updateWire(w, { to: over }); else if (q) W.updateWire(w, { to: { x: q.x, y: TOP + 12, z: q.z } }); return { to: over, ok: c.ok, why: c.why }; },
        drop() { W.removeWire(w); if (!over) return { ok: false, why: 'The wire did not reach a hole.' }; return W.createWire(scene, from, over, colour); },
        cancel() { W.removeWire(w); },
      };
    };

    /* ---------- picking with a ray in scene units (THREE.Ray, or a Raycaster) ---------- */
    const rayMm = (r) => { r = r.ray || r; return new THREE.Ray(r.origin.clone().divideScalar(MM), r.direction.clone().normalize()); };
    /* where the ray meets the level of the board's top face, mm */
    W.deskPoint = (r) => { r = rayMm(r); const k = (TOP - r.origin.y) / r.direction.y; return k > 0 && isFinite(k) ? { x: r.origin.x + r.direction.x * k, y: TOP, z: r.origin.z + r.direction.z * k } : null; };
    /* the hole or the pin of a part that the ray points at. margin: mm beside it that still count */
    W.socketAt = (r, margin) => { const q = rayMm(r), m = margin || 4, p = W.deskPoint(r); let best = null, d = m; for (const e of W.ends()) { const k = q.distanceToPoint(V3(e.at).addScaledVector(V3(e.dir), 3)); if (k < d) { d = k; best = e; } } const h = p && nearest(p.x, p.z, Math.min(m, 3)); if (h && Math.hypot(h.x - p.x, h.z - p.z) < d) { const e = W.end(h.name); return e; } return best; };
    /* the wire nearest to the ray, or null. margin (mm) is generous, because a finger covers a lot and a hand shakes */
    W.pickWire = (r, margin) => { const q = rayMm(r), m = (margin || 5) ** 2; let best = null, d = m; for (const w of W.wires.values()) for (let i = 1; i < w.points.length; i++) { const e = q.distanceSqToSegment(w.points[i - 1], w.points[i]); if (e < d) { d = e; best = w; } } return best; };
  }

  const main = create();
  return Object.assign(main, { create, MM, TOP, PITCH, COLS, DEEP, ROWS, LINES, COLOURS, PARTS, PINS, PINS_KNOWN, holes, hole, nearest, typeOf, mesh, pose, toDesk, dispose });
});
