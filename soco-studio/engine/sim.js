/* SoCo Studio circuit engine: the top-level API the UI uses. See API.md.
 *
 *   const sim = SoCoCircuit.create();
 *   sim.place('L1', 'led', { legs: { anode: 'j10', cathode: 'j12' }, color: 'red' });
 *   sim.wire('w1', 'P0', 'f10');
 *   sim.setPin('P0', 1);
 *   const r = sim.step(1 / 60);      // r.parts.L1.glow, r.nets, r.pins, r.messages
 *
 * Browser: load solver.js, parts.js, board.js, sim.js (in this order) -> window.SoCoCircuit.
 * Node:    const SoCoCircuit = require('./sim.js').
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./solver.js'), require('./parts.js'), require('./board.js'));
  else { const ns = (root.SoCoCircuit = root.SoCoCircuit || {}); Object.assign(ns, factory(ns.Solver, ns.Parts, ns.Board)); }
})(typeof self !== 'undefined' ? self : this, function (Solver, Parts, Board) {
  'use strict';

  const cards = Parts.cards, CTRL = cards.soco;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const clean = (v) => (Number.isFinite(v) ? (Math.abs(v) < 1e-9 ? 0 : v) : 0);

  function create(options) {
    const cfg = Object.assign({ logicV: 5, supplyV: 5, columns: 60, splitRails: false, maxStep: 1e-3, checkKCL: false }, options || {});
    const parts = new Map();   // id -> { id, type, card, legs, p, st, nr }
    const ctrl = { id: 'soco', type: 'soco', card: CTRL, legs: {}, p: { logicV: cfg.logicV, supplyV: cfg.supplyV, v33: 3.3 }, st: CTRL.fresh(), nr: {} };
    for (const pin of CTRL.pins) ctrl.legs[pin] = pin;

    let net = null, dirty = true, solved = false, time = 0, residual = null, lastError = null;

    /* ---------- building the netlist ---------- */
    function compile() {
      const items = [ctrl].concat(Array.from(parts.values()));
      const b = Board.build(items, cards, cfg);
      const gnd = b.netOf('GND'), netNode = new Int32Array(b.nets.length);
      let k = 0; b.nets.forEach((n, i) => { netNode[i] = i === gnd ? 0 : ++k; });
      let next = k;
      for (const e of items) e.nodes = e.card.pins.map((pin) => { const ni = b.legNet[e.id][pin]; return ni >= 0 ? netNode[ni] : ++next; });
      // islands: groups of nodes joined through parts. An island without GND gets a reference node
      // (no current can flow through it, the island touches nothing else).
      const uf = new Board.UnionFind(); for (let i = 0; i <= next; i++) uf.add(i);
      for (const e of items) for (const nd of e.nodes) uf.union(e.nodes[0], nd);
      const anchors = [], islandMsgs = [], groups = new Map();
      for (let i = 1; i <= next; i++) { const r = uf.find(i); if (r === uf.find(0)) continue; if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); }
      for (const nodes of groups.values()) {
        const inIsland = items.filter((e) => e.nodes.some((nd) => nodes.includes(nd)));
        const src = inIsland.find((e) => e.card.isSource);
        anchors.push(src ? src.nodes[src.card.idx.minus] : nodes[0]);
        if (!src) for (const e of inIsland) if (!e.card.isWire) islandMsgs.push({ level: 'info', part: e.id, code: 'no-power', text: `${e.card.label} ${e.id} is not joined to the controller or a battery yet.` });
      }
      const sys = Solver.build(items, next, { anchors });
      const nodeOfPin = {}; for (const pin of CTRL.pins) nodeOfPin[pin] = ctrl.nodes[CTRL.idx[pin]];
      net = { b, items, sys, netNode, nodeOfPin, islandMsgs };
      net.world = {
        // the angle a servo's orange wire gets: from an output pin in servo mode on the same node
        servoTarget(node) {
          if (!node) return null;
          for (const pin of CTRL.OUT) {
            const o = ctrl.st.out[pin];
            if (nodeOfPin[pin] === node && o && o.servo !== undefined && o.servo !== null && !ctrl.st.trip[pin]) return clamp(o.servo, 0, 180);
          }
          return null;
        },
        // which parts with almost no resistance join this pin to GND (to explain a short circuit)
        shortPath(pin) { const path = lowPath(nodeOfPin[pin], 0); return path.length ? ` The short goes through: ${path.join(', ')}. Take it out.` : ''; },
      };
      for (const k2 in ctrl.st.trip) delete ctrl.st.trip[k2];   // a changed circuit: the controller tries again
      dirty = false; solved = false;
    }

    // breadth-first search over wires, pressed buttons and tiny resistors from node a to node b
    function lowPath(a, b) {
      const adj = new Map(), add = (x, y, e) => { if (!adj.has(x)) adj.set(x, []); adj.get(x).push([y, e]); };
      for (const e of net.items) if (e.card.lowR) for (const [p, q] of e.card.lowR(e)) { const x = e.n[e.card.idx[p]], y = e.n[e.card.idx[q]]; add(x, y, e); add(y, x, e); }
      const prev = new Map([[a, null]]), queue = [a];
      while (queue.length) {
        const x = queue.shift(); if (x === b) break;
        for (const [y, e] of adj.get(x) || []) if (!prev.has(y)) { prev.set(y, [x, e]); queue.push(y); }
      }
      if (!prev.has(b)) return [];
      const names = []; for (let x = b; prev.get(x); x = prev.get(x)[0]) { const e = prev.get(x)[1]; const nm = `${e.card.label.toLowerCase()} ${e.id}`; if (!names.includes(nm)) names.unshift(nm); }
      return names;
    }

    /* ---------- time steps ---------- */
    function substep(h) {
      const sys = net.sys; let r;
      for (let pass = 0; pass < 5; pass++) {
        r = Solver.solve(sys, { dt: h, mode: 'tran', world: net.world });
        if (!r.ok) return r;
        let changed = false;
        for (const e of net.items) if (e.card.events && e.card.events(sys.S, e, h, pass === 0)) changed = true;
        if (!changed) break;             // something burnt or tripped: solve this moment again
      }
      if (cfg.checkKCL) residual = Solver.residual(sys);
      for (const e of net.items) e.lastI = clean(e.card.current(sys.S, e));
      for (const e of net.items) if (e.card.update) e.card.update(sys.S, e, h);
      time += h; solved = true;
      return r;
    }

    function step(dt) {
      if (dirty) compile();
      if (!(dt > 0)) dt = cfg.maxStep;
      const n = Math.max(1, Math.ceil(dt / cfg.maxStep - 1e-9)), h = dt / n;
      lastError = null;
      for (let i = 0; i < n; i++) { const r = substep(h); if (!r.ok) { lastError = r; break; } }
      return result();
    }

    function errorText(r) {
      if (r.singular) {
        const e = r.what && (parts.get(r.what) || (r.what === 'soco' ? ctrl : null));
        return e ? `This circuit has no answer: ${e.card.label.toLowerCase()} ${e.id} is joined straight to another power source. Take one of them out.` : 'This circuit has no answer: two power sources are joined straight to each other. Take one of them out.';
      }
      return 'The simulator could not work out this circuit. Check for parts joined in a strange way.';
    }

    /* ---------- what the UI gets back ---------- */
    function result() {
      const S = net.sys.S, messages = [], seen = new Set();
      const say = (m) => { const k = m.part + '|' + m.text; if (!seen.has(k)) { seen.add(k); messages.push(m); } };
      if (lastError) say({ level: 'error', part: null, code: 'no-solution', text: errorText(lastError) });
      net.b.messages.forEach(say); net.islandMsgs.forEach(say);
      const out = {};
      for (const e of parts.values()) {
        const s = S ? e.card.status(S, e, e.lastI || 0) : {};
        out[e.id] = s;
        if (s.burnt) say({ level: 'error', part: e.id, code: 'burnt', text: s.why });
        else if (s.warning) say({ level: 'warning', part: e.id, code: 'part', text: s.warning });
      }
      const cs = S ? CTRL.status(S, ctrl) : { tripped: [], warnings: [] };
      out.soco = cs;
      for (const t of cs.tripped) say({ level: 'error', part: 'soco', pin: t.pin, code: 'trip', text: t.why });
      for (const w of cs.warnings) say({ level: 'warning', part: 'soco', pin: w.pin, code: 'pin-current', text: w.text });
      const nets = {};
      net.b.nets.forEach((n, i) => { nets[n.name] = clean(S ? S.vn(net.netNode[i]) : 0); });
      const pins = {}, pinVolts = {};
      for (const pin of CTRL.pins) pinVolts[pin] = clean(S ? S.vn(net.nodeOfPin[pin]) : 0);
      for (const pin of CTRL.OUT.concat(CTRL.DIN, CTRL.AIN, ['M1', 'M2'])) pins[pin] = read(pin);
      const r = { t: time, ok: !lastError, parts: out, nets, pins, pinVolts, messages };
      if (cfg.checkKCL) r.kcl = residual;
      return r;
    }

    /* ---------- the block language's view of the pins ---------- */
    function read(pin) {
      pin = String(pin).toUpperCase();
      const st = ctrl.st, V = () => (net && net.sys.S ? net.sys.S.vn(net.nodeOfPin[pin]) : 0);
      if (CTRL.DIN.includes(pin)) return st.din[pin] !== undefined ? st.din[pin] : (V() < 0.3 * cfg.logicV && solved ? 1 : 0);
      if (CTRL.AIN.includes(pin)) return Math.round(clamp(V() / cfg.logicV, 0, 1) * 1023);
      if (CTRL.OUT.includes(pin)) { const o = st.out[pin]; return !o ? 0 : o.servo !== undefined ? o.servo : o.v; }
      if (pin === 'M1' || pin === 'M2') return st.out[pin] ? st.out[pin].v : 0;
      return null;
    }

    function setPin(pin, value) {
      pin = String(pin).toUpperCase();
      if (CTRL.OUT.includes(pin)) {
        if (value && typeof value === 'object') ctrl.st.out[pin] = value.servo !== undefined ? { servo: clamp(+value.servo, 0, 180) } : { v: clamp(+value.pwm || 0, 0, 1) };
        else ctrl.st.out[pin] = { v: value === true ? 1 : clamp(+value || 0, 0, 1) };
        return true;
      }
      if (pin === 'M1' || pin === 'M2') { let v = +value || 0; if (Math.abs(v) > 1) v /= 100; ctrl.st.out[pin] = { v: clamp(v, -1, 1) }; return true; }
      return false;   // not an output pin
    }

    function nodeOf(ref) {
      if (dirty || !net) return null;
      const s = String(ref), dot = s.indexOf('.');
      if (dot > 0) { const e = s.slice(0, dot) === 'soco' ? ctrl : parts.get(s.slice(0, dot)); const k = e && e.card.idx[s.slice(dot + 1)]; return e && k !== undefined && e.n ? e.n[k] : null; }
      const i = net.b.netOf(s); return i >= 0 ? net.netNode[i] : null;
    }

    function place(id, type, opts) {
      const card = cards[type]; if (!card || card.isController) throw new Error(`Unknown part type "${type}"`);
      if (id === 'soco') throw new Error('"soco" is the controller\'s id');
      opts = Object.assign({}, opts); const legs = Object.assign({}, opts.legs); delete opts.legs;
      const old = parts.get(id), keep = old && old.type === type;   // moving a part keeps its state (a burnt LED stays burnt)
      parts.set(id, { id, type, card, legs, p: Object.assign({}, card.defaults, keep ? old.p : {}, opts), st: keep ? old.st : {}, nr: {} });
      dirty = true; return api;
    }

    const api = {
      config: cfg,
      place,
      wire(id, from, to, opts) { return place(id, 'wire', Object.assign({}, opts, { legs: { a: from, b: to } })); },
      move(id, legs) { const e = parts.get(id); if (!e) return api; e.legs = Object.assign({}, e.legs, legs); dirty = true; return api; },
      remove(id) { if (parts.delete(id)) dirty = true; return api; },
      clear() { parts.clear(); ctrl.st = CTRL.fresh(); time = 0; dirty = true; return api; },
      // a fresh part in the same holes (e.g. a new LED for a burnt one)
      replace(id) { const e = parts.get(id); if (e) { e.st = {}; e.nr = {}; } return api; },
      set(id, props) {
        const e = parts.get(id); if (!e) return api; props = Object.assign({}, props);
        if (props.legs) { e.legs = Object.assign({}, e.legs, props.legs); delete props.legs; dirty = true; }
        Object.assign(e.p, props); return api;
      },
      press(id, pressed) { return api.set(id, { pressed: !!pressed }); },
      setLight(id, level) { return api.set(id, { light: clamp(+level, 0, 1) }); },
      setDistance(id, cm) { return api.set(id, { cm: +cm }); },
      setPin,
      // a button plugged straight into P5, P6 or P9 (no breadboard): pressed joins the pin to GND
      setInput(pin, pressed) { pin = String(pin).toUpperCase(); if (!CTRL.DIN.includes(pin)) return false; ctrl.st.press[pin] = !!pressed; return true; },
      read,
      step,
      // volts between two points: holes ('j10'), rails ('+3'), pins ('P0'), part legs ('L1.anode'); b defaults to GND
      measure(a, b) {
        const na = nodeOf(a), nb = b === undefined ? 0 : nodeOf(b);
        if (na === null || nb === null || !solved) return null;
        const S = net.sys.S; return clean(S.vn(na) - S.vn(nb));
      },
      // amps through a part (into its first leg), or out of a controller pin ('P0', '5V')
      current(id) {
        if (parts.has(id)) return parts.get(id).lastI || 0;
        const pin = String(id).toUpperCase();
        if (net && solved && CTRL.pins.includes(pin)) return clean(CTRL.pinCurrent(net.sys.S, ctrl, pin));
        return null;
      },
      // board mistakes and parts without power, without running a step
      check() { if (dirty) compile(); return net.b.messages.concat(net.islandMsgs); },
      netOf(ref) { if (dirty) compile(); const i = net.b.netOf(ref); return i >= 0 ? net.b.nets[i].name : null; },
      list() { return Array.from(parts.values()).map((e) => ({ id: e.id, type: e.type, legs: Object.assign({}, e.legs), props: Object.assign({}, e.p), burnt: !!e.st.burnt })); },
      get time() { return time; },
      toJSON() {
        return {
          format: 'soco-circuit', version: 1,
          config: { logicV: cfg.logicV, supplyV: cfg.supplyV, columns: cfg.columns, splitRails: cfg.splitRails, maxStep: cfg.maxStep },
          parts: Array.from(parts.values()).map((e) => {
            const q = { id: e.id, type: e.type, legs: Object.assign({}, e.legs), props: Object.assign({}, e.p) };
            if (e.st.burnt) q.state = { burnt: true, why: e.st.why };
            return q;
          }),
          pins: JSON.parse(JSON.stringify(ctrl.st.out)), inputs: Object.assign({}, ctrl.st.press),
        };
      },
      load(json) {
        if (typeof json === 'string') json = JSON.parse(json);
        api.clear();
        for (const q of json.parts || []) { place(q.id, q.type, Object.assign({}, q.props, { legs: q.legs })); if (q.state) Object.assign(parts.get(q.id).st, q.state); }
        ctrl.st.out = JSON.parse(JSON.stringify(json.pins || {})); ctrl.st.press = Object.assign({}, json.inputs);
        return api;
      },
      // for tests and debugging
      _debug: () => ({ net, ctrl, parts }),
    };
    return api;
  }

  function fromJSON(json) {
    if (typeof json === 'string') json = JSON.parse(json);
    return create(json.config).load(json);
  }

  return {
    create, fromJSON, Solver, Parts, Board, cards,
    define: Parts.define, bands: Parts.bands, bandsToOhms: Parts.bandsToOhms,
    pins: Board.CONTROLLER_PINS,
  };
});
