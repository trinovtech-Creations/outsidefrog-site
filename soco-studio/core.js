/* SoCo Studio, the part without pictures: what is on the desk as plain data, the engine and the program together, and the engine's words in the child's picture.
   Runs in the browser (window.SoCoDesk; load engine/, program/lang.js and wiring.js first) and in node (require), so that the projects can be tested without a page.

   A desk as data ("doc"): { v: 1, parts: [{ type, hole, turns, span, color, ohms, light, cm, at }], wires: [[from, to, colour]], program }
   A wire's end is a hole ('j10', 'T+7'), a pin of the Controller ('P0'), or an end of a part that stands on the desk: '#2.a' is leg a of parts[2]. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine/sim.js'), require('./program/lang.js'), require('./wiring.js'));
  else root.SoCoDesk = factory(root.SoCoCircuit, root.SoCoProgram, root.SoCoWiring);
})(typeof self !== 'undefined' ? self : this, function (Circuit, Program, Wiring) {
  'use strict';
  const TYPES = ['led', 'resistor', 'button', 'buzzer', 'motor', 'lightsensor', 'distance'];
  const COLOURS = ['red', 'yellow', 'green', 'blue', 'white'], OHMS = [100, 220, 330, 1000, 10000], WIRES = Object.keys(Wiring.COLOURS);
  const LIMITS = { parts: 30, motors: 4, wires: 80, link: 24000 };
  const SPLIT = { splitRails: true, maxStep: 2e-3 };   // 2 ms steps: half the work, and the burning and the spinning come out the same
  const START = { light: 0.8, cm: 100, color: 'red', ohms: 220 };
  const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x), num = (v, a, b, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
  const ohmWords = (r) => (r >= 1000 ? r / 1000 + ' kΩ' : r + ' Ω');

  /* the settings a part of this type has, filled in */
  function settings(type, p) {
    p = p || {}; const o = {};
    if (type === 'led') o.color = COLOURS.includes(p.color) ? p.color : START.color;
    if (type === 'resistor') o.ohms = OHMS.includes(p.ohms) ? p.ohms : START.ohms;
    if (type === 'lightsensor') o.light = num(p.light, 0, 1, START.light);
    if (type === 'distance') o.cm = Math.round(num(p.cm, 2, 400, START.cm));
    return o;
  }
  /* only known blocks and fields, and new ids: nothing that came from outside is kept as text */
  function cleanProgram(p) {
    if (!isObj(p) || !Array.isArray(p.blocks) || !p.blocks.length) return null;
    const q = Program.normalise(p); let n = 0; Program.walk(q, (b) => { b.id = 'b' + ++n; });
    return Program.normalise(q);
  }
  /* A desk that may come from a link or from storage: everything is checked and written anew. Gives a doc, or null when it is no desk at all. What cannot be right is left out */
  function clean(x) {
    if (!isObj(x) || !Array.isArray(x.parts) || !Array.isArray(x.wires)) return null;
    const parts = [], now = new Map(); let motors = 0;
    x.parts.slice(0, LIMITS.parts * 2).forEach((p, i) => {
      if (!isObj(p) || !TYPES.includes(p.type) || parts.length >= LIMITS.parts) return;
      const q = { type: p.type, turns: [0, 1, 2, 3].includes(p.turns) ? p.turns : 0 };
      if (p.type === 'motor') { if (++motors > LIMITS.motors) return; if (Array.isArray(p.at) && p.at.length === 2) { const a = num(p.at[0], -320, 320, null), b = num(p.at[1], -320, 320, null); if (a !== null && b !== null) q.at = [a, b]; } }
      else { const h = typeof p.hole === 'string' && Wiring.hole(p.hole); if (!h) return; q.hole = h.name; if (p.type === 'resistor') q.span = [4, 5, 6].includes(p.span) ? p.span : 4; }
      now.set(i, parts.length); parts.push(Object.assign(q, settings(p.type, p)));
    });
    const end = (e) => { if (typeof e !== 'string' || e.length > 8) return null; if (Wiring.hole(e) || Object.prototype.hasOwnProperty.call(Wiring.PINS, e)) return e; const m = /^#(\d{1,2})\.([ab])$/.exec(e), i = m && now.get(+m[1]); return i !== undefined && i !== null && parts[i].type === 'motor' ? `#${i}.${m[2]}` : null; };
    const wires = x.wires.slice(0, LIMITS.wires).flatMap((w) => { if (!Array.isArray(w)) return []; const a = end(w[0]), b = end(w[1]); return a && b && a !== b ? [[a, b, WIRES.includes(w[2]) ? w[2] : 'red']] : []; });
    return { v: 1, parts, wires, program: cleanProgram(x.program) };
  }

  /* ---------- a desk in a link: JSON, as base64 that an address can hold ---------- */
  const B64 = { to: (s) => { const b = new TextEncoder().encode(s); let t = ''; b.forEach((c) => { t += String.fromCharCode(c); }); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, from: (s) => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))) };
  function pack(doc) { const d = clean(doc); d.parts.forEach((p) => { delete p.at; }); return B64.to(JSON.stringify(d)); }
  function unpack(text) { try { if (typeof text !== 'string' || !text || text.length > LIMITS.link || !/^[\w-]+$/.test(text)) return null; return clean(JSON.parse(B64.from(text))); } catch (e) { return null; } }

  /* ---------- between the table of wiring.js and a doc. props: Map id -> settings. wire(from, to, colour): makes a wire (with its picture in the page) and answers { ok } ---------- */
  const homes = (i) => [[118, -34], [118, 44], [176, -34], [176, 44]][i % 4];
  function put(W, props, doc, wire, home) {
    const ids = [], lost = []; let m = 0; home = home || homes;
    doc.parts.forEach((p, i) => {
      const r = p.type === 'motor' ? W.placeFree('motor', ...(p.at || home(m++)), p.turns, p.id ? { id: p.id } : {}) : W.place(p.type, p.hole, p.turns, { span: p.span, id: p.id });
      if (!r.ok) { lost.push(r.why); return; } ids[i] = r.id; props.set(r.id, settings(p.type, p));
    });
    const end = (e) => { const q = /^#(\d+)\.(\w)$/.exec(e); return q ? (ids[+q[1]] ? ids[+q[1]] + '.' + q[2] : null) : e; };
    doc.wires.forEach(([a, b, c]) => { const r = wire(end(a), end(b), c); if (!r.ok) lost.push(r.why); });
    return { ids, lost };
  }
  /* what is on the table now. withIds: for undo, so that a part is known again */
  function read(W, props, program, withIds) {
    const L = [...W.parts.values()].filter((p) => p.type !== 'soco'), at = new Map(L.map((p, i) => [p.id, i]));
    const end = (e) => { const k = e.indexOf('.'); return k > 0 ? '#' + at.get(e.slice(0, k)) + e.slice(k) : e; };
    const parts = L.map((p) => { const o = { type: p.type, turns: p.turns }; if (withIds) o.id = p.id; if (p.at) { if (withIds) o.at = [...p.at]; } else { o.hole = p.hole; if (p.type === 'resistor') o.span = p.span || 4; } return Object.assign(o, settings(p.type, props.get(p.id))); });
    return { v: 1, parts, wires: [...W.wires.values()].map((w) => [end(w.from), end(w.to), w.colour]), program: program || null };
  }

  /* ---------- the engine with the table and a program. Nothing has power before start() ---------- */
  const real = (p) => ({ ...(p.color ? { color: p.color } : {}), ...(p.ohms ? { value: p.ohms } : {}), ...(p.light !== undefined ? { light: p.light } : {}), ...(p.cm !== undefined ? { cm: p.cm } : {}), ...(p.pressed !== undefined ? { pressed: !!p.pressed } : {}) });
  const does = (program) => !!program && program.blocks.some((b) => b.type !== 'START' && b.type !== 'END');
  function live(W, props) {
    let sim = Circuit.create(SPLIT), run = null, result = null; const burnt = new Map(), seen = new Map(), me = { on: false, error: null };
    const same = () => { const M = sim.list().find((e) => e.id === 'meter'); W.tell(sim); if (M) sim.place('meter', 'resistor', { legs: M.legs, value: 1e7 }); for (const [id, p] of props) sim.set(id, real(p)); if (me.on) for (const id of [...burnt.keys()]) if (!W.parts.has(id)) burnt.delete(id); };
    me.start = (program) => {
      // new power: the motor stands still and every pin is well again, but a burnt part stays burnt
      const old = burnt; sim = Circuit.create(SPLIT); W.tell(sim); const j = sim.toJSON(); j.parts.forEach((q) => { if (old.has(q.id)) q.state = { burnt: true, why: old.get(q.id) }; }); sim.load(j); same(); seen.clear(); me.on = true; me.error = null; run = null;
      if (does(program)) { const r = Program.start(program, { read: (pin) => sim.read(pin), write: (pin, v) => { sim.setPin(pin, v); } }); if (r.state.error) me.error = r.state.error; else run = r; }
      result = sim.step(SPLIT.maxStep); return result;
    };
    /* dt: simulated seconds. The program reads what the last step gave, then the circuit is worked out once for what it wrote */
    me.step = (dt) => {
      if (!me.on) return null; if (run) run.step(dt); result = sim.step(dt); if (result.parts.meter) { delete result.parts.meter; result.messages = result.messages.filter((m) => m.part !== 'meter'); }
      for (const id in result.parts) { const s = result.parts[id]; if (s.burnt && W.parts.has(id)) burnt.set(id, s.why); if (id === 'soco') continue; const q = seen.get(id) || {}; seen.set(id, q); const on = s.glow > 0.05 || s.on || s.speed > 0.05; q[on ? 'on' : 'off'] = true; }
      return result;
    };
    me.stop = () => { if (run) run.stop(); run = null; me.on = false; result = null; };
    me.sync = same;                                         // after every change on the table
    me.set = (id, p) => { sim.set(id, real(p)); };
    me.lift = (id) => { const p = W.parts.get(id); if (p) { const L = {}; for (const n in p.legs) L[n] = null; sim.move(id, L); } };   // a part in the hand touches nothing
    me.renew = (id) => { burnt.delete(id); sim.replace(id); };
    /* the multimeter. A real one lets a tiny current through itself (10 MΩ), so a strip that hangs in the air reads 0 and not what leaks through an open button. ref: a hole, a pin, or the leg of a part */
    const place = (ref) => { const k = String(ref).indexOf('.'), p = k > 0 && W.parts.get(ref.slice(0, k)); if (!p) return ref; const n = ref.slice(k + 1); if (!p.at) return p.legs[n] || null; const q = sim.list().find((e) => e.id === p.id); return (q && q.legs[n]) || null; };
    me.meter = (a, b) => { sim.remove('meter'); a = place(a); b = place(b === undefined ? 'GND' : b); if (!a || !b) return false; sim.place('meter', 'resistor', { legs: { a, b }, value: 1e7 }); return true; };
    me.meterOff = () => { sim.remove('meter'); };
    me.volts = (a, b) => { if (!me.on) return null; a = place(a); b = place(b === undefined ? 'GND' : b); return a && b ? sim.measure(a, b) : null; }; me.amps = (id) => (me.on ? sim.current(id) : null);
    Object.defineProperties(me, { result: { get: () => result }, run: { get: () => (run ? run.state : null) }, sim: { get: () => sim } });
    me.burnt = burnt; me.seen = seen; return me;
  }

  /* ---------- questions a project asks. Every answer comes from the engine or from what is joined to what, never from a fixed place on the board ---------- */
  function ask(W, props, program, me) {
    const kept = new Map(), q = { program, props, live: me || { on: false, seen: new Map(), result: null } };
    q.all = (type) => [...W.parts.values()].filter((p) => p.type === type);
    q.n = (type) => q.all(type).length;
    /* builds the same circuit once more with new parts and lets it run: { pins, program, press, light, cm, seconds }. Gives the picture every 50 ms and at the end */
    q.test = (o) => {
      const key = JSON.stringify(o || {}); if (kept.has(key)) return kept.get(key); o = o || {};
      const p2 = new Map(); for (const [id, p] of props) { const c = { ...p }; if (W.parts.has(id) && W.parts.get(id).type === 'button') c.pressed = !!o.press; if (c.light !== undefined && o.light !== undefined) c.light = o.light; if (c.cm !== undefined && o.cm !== undefined) c.cm = o.cm; p2.set(id, c); }
      const l = live(W, p2); l.start(o.program ? program : null); for (const p in o.pins || {}) l.sim.setPin(p, o.pins[p]); const frames = []; for (let t = 0; t < (o.seconds || 0.2); t += 0.05) frames.push(l.step(0.05));
      const r = { frames, last: frames[frames.length - 1], error: l.error, volts: (a) => { l.on = true; if (!l.meter(a)) return 0; l.sim.step(0.004); const v = l.volts(a); l.meterOff(); l.on = false; return v || 0; }, bad: frames[frames.length - 1].messages.filter((m) => m.level === 'error' || (m.level === 'warning' && m.code !== 'alone')) }; l.stop(); kept.set(key, r); return r;
    };
    /* the lights that shine and are not burnt: their ids */
    q.lit = (r) => q.all('led').map((p) => p.id).filter((id) => r.parts[id] && r.parts[id].glow > 0.1 && !r.parts[id].burnt);
    /* do a leg of this kind of part and a leg of that kind meet (in one strip, or through wires)? */
    q.meet = (a, b) => {
      const uf = new Circuit.Board.UnionFind(), N = W.netlist(), strip = (h) => { const s = Circuit.Board.parse(h, SPLIT); return s ? s.strip : h; }; N.wires.forEach((w) => uf.union(strip(w.from), strip(w.to)));
      const legs = (t) => (W.PINS && t in W.PINS) || t in Wiring.PINS ? [[[t, uf.find(t)]]] : N.parts.filter((p) => p.type === t).map((p) => Object.keys(p.legs).filter((n) => p.legs[n]).map((n) => [p.id + n, uf.find(strip(p.legs[n]))]));
      return legs(a).some((A) => legs(b).some((B) => A !== B && A.some((x) => B.some((y) => x[0] !== y[0] && x[1] === y[1]))));
    };
    /* does the program set this pin (somewhere), or look at it? */
    q.sets = (pin) => { let yes = false; if (program) Program.walk(program, (b) => { if (b.type === 'SET' && (pin === '*' || b.pin === pin)) yes = true; }); return yes; };
    q.looks = (pin) => { let yes = false; if (program) Program.walk(program, (b) => { if ((b.type === 'IF' || b.type === 'WHILE') && (b.a === pin || b.b === pin)) yes = true; }); return yes; };
    q.right = () => does(program) && !Program.validate(program).length;
    return q;
  }

  /* ---------- words. The engine calls the line beside row j "top", but in the picture it is the one in front; and it says "led1", which a child never sees ---------- */
  const SIDE = { T: 'front', B: 'back' };
  const holeWords = (h) => { const m = /^([TB])([+-])(\d+)$/.exec(h || ''); return m ? `the ${SIDE[m[1]]} ${m[2] === '-' ? '−' : '+'} line, hole ${m[3]}` : h; };
  function nameOf(W, id) {
    const p = W.parts.get(id), w = W.wires.get(id); if (w) return `${w.colour} wire`; if (!p) return 'part'; const S = Wiring.PARTS[p.type], n = [...W.parts.values()].filter((x) => x.type === p.type);
    return n.length < 2 ? S.name : p.hole ? `${S.name} at ${holeWords(p.hole)}` : `${S.name} ${n.indexOf(p) + 1}`;
  }
  const NAMES = 'LED light|Resistor|Push button|Buzzer|Motor with fan|Light sensor|Distance sensor|SoCo Controller|Wire', CALLED = new RegExp(`\\b(${NAMES}) ((?:${TYPES.join('|')}|soco|wire)\\d*)\\b`, 'gi');
  function words(W, text) {
    return String(text).replace(CALLED, (all, label, id) => { const n = nameOf(W, id), low = /^[a-z]/.test(label) && !/^(LED|SoCo)/.test(n); return low ? n[0].toLowerCase() + n.slice(1) : n[0].toUpperCase() + n.slice(1); })
      .replace(/\bthe (top|bottom) ([+−-]) rail/g, (a, s, k) => `the ${s === 'top' ? 'front' : 'back'} ${k === '-' ? '−' : k} line`).replace(/(hole )?\b([TB])([+-])(\d{1,2})\b/gi, (a, w, s, k, n) => holeWords(s.toUpperCase() + k + n))
      .replace(/\b(\d+)[a-j]-[a-j]\b/g, 'number $1');
  }

  return { TYPES, COLOURS, OHMS, WIRES, LIMITS, SPLIT, START, settings, clean, cleanProgram, pack, unpack, put, read, live, ask, does, words, nameOf, holeWords, ohmWords, homes };
});
