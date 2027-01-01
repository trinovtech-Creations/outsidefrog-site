/* SoCo Studio circuit engine: the breadboard.
 *
 * Hole names (as printed on the board, see soco-class/parts/breadboard.js):
 *   a1 .. j60   middle block: rows a-j, numbers 1-60. a-e of one number are one metal clip,
 *               f-j of one number are another clip; the groove between e and f keeps them apart.
 *   T+5, T-5    the two long rails along the top edge (next to row j), hole number 5
 *   B+5, B-5    the two long rails along the bottom edge (next to row a)
 *   +5, -5      short for T+5, T-5
 *   P0 .. P9, 5V, 3V3, GND, M1+, M1-, M2+, M2-   the SoCo controller's pins (wire ends may go here)
 *
 * Each rail is one long strip unless the board is made with { splitRails: true }; then each rail
 * ends in the middle (holes 1-30 and 31-60 are apart), as on many real boards.
 *
 * build() turns placed parts and wires into nets (with union-find), and finds the mistakes a child
 * can make on a breadboard: a part with both legs in one strip, a leg alone in a strip, a bad hole.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.SoCoCircuit = root.SoCoCircuit || {}; root.SoCoCircuit.Board = api; }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CONTROLLER_PINS = ['P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', '5V', '3V3', 'GND', 'M1+', 'M1-', 'M2+', 'M2-'];
  const PIN_SET = new Set(CONTROLLER_PINS);

  // Union-find with path halving and union by size.
  class UnionFind {
    constructor() { this.parent = new Map(); this.size = new Map(); }
    add(k) { if (!this.parent.has(k)) { this.parent.set(k, k); this.size.set(k, 1); } return k; }
    find(k) {
      this.add(k); let p = this.parent;
      while (p.get(k) !== k) { p.set(k, p.get(p.get(k))); k = p.get(k); }
      return k;
    }
    union(a, b) {
      a = this.find(a); b = this.find(b); if (a === b) return a;
      if (this.size.get(a) < this.size.get(b)) { const t = a; a = b; b = t; }
      this.parent.set(b, a); this.size.set(a, this.size.get(a) + this.size.get(b)); return a;
    }
  }

  /* parse('j10') -> { kind:'hole', hole:'j10', row:'j', col:10, strip:'10f-j' }
   * parse('+5')  -> { kind:'rail', hole:'T+5', strip:'T+' }      parse('P3') -> { kind:'pin', strip:'P3' }
   * Unknown names give null. */
  function parse(ref, cfg) {
    cfg = cfg || {}; const cols = cfg.columns || 60;
    if (typeof ref !== 'string') return null;
    const s = ref.trim();
    const up = s.toUpperCase();
    if (PIN_SET.has(up)) return { kind: 'pin', hole: up, strip: up };
    let m = /^([a-j])(\d{1,2})$/i.exec(s);
    if (m) {
      const row = m[1].toLowerCase(), col = +m[2];
      if (col < 1 || col > cols) return null;
      return { kind: 'hole', hole: row + col, row, col, strip: col + (row <= 'e' ? 'a-e' : 'f-j') };
    }
    m = /^([TB])?([+-])(\d{1,2})$/i.exec(s);
    if (m) {
      const side = (m[1] || 'T').toUpperCase(), col = +m[3];
      if (col < 1 || col > cols) return null;
      const half = cfg.splitRails ? (col <= Math.ceil(cols / 2) ? 'L' : 'R') : 'L';
      return { kind: 'rail', hole: side + m[2] + col, col, strip: side + m[2] + half };
    }
    return null;
  }

  // A child-friendly name for a strip: "number 10, a–e", "the top + rail", "pin P3"
  function stripWords(strip) {
    let m = /^(\d+)(a-e|f-j)$/.exec(strip);
    if (m) return `number ${m[1]}, rows ${m[2] === 'a-e' ? 'a–e' : 'f–j'}`;
    m = /^([TB])([+-])([LR])$/.exec(strip);
    if (m) return `the ${m[1] === 'T' ? 'top' : 'bottom'} ${m[2]} rail`;
    return `pin ${strip}`;
  }

  // The net's name shown to the UI: a controller pin if it has one, else a rail, else the strip.
  function netName(strips) {
    const pin = CONTROLLER_PINS.find((p) => strips.includes(p)); if (pin) return pin;
    const rail = strips.find((s) => /^[TB][+-][LR]$/.test(s)); if (rail) return rail.replace(/L$/, '').replace(/R$/, '(right)');
    return strips[0];
  }

  /* build(items, cards, cfg)
   *   items: [{ id, type, legs: { pinName: holeRef } }]  (wires are items of type 'wire' with legs a, b)
   * returns {
   *   nets:   [{ key, name, strips: [...], ends: [{ id, pin, hole }] }]
   *   legNet: { partId: { pinName: netIndex or -1 } }
   *   netOf(ref) -> net index or -1
   *   messages: [{ level, part, code, text }]
   * } */
  function build(items, cards, cfg) {
    cfg = cfg || {};
    const uf = new UnionFind(), msgs = [], ends = [], holeUse = new Map();
    const say = (level, part, code, text) => msgs.push({ level, part, code, text });
    // every controller pin is a net of its own, even with nothing on it
    for (const p of CONTROLLER_PINS) uf.add(p);
    // the two halves of a rail are one strip unless the rails are split
    const legNet = {};
    for (const it of items) {
      const card = cards[it.type]; if (!card) continue;
      for (const pin of card.pins) {
        const ref = it.legs && it.legs[pin];
        if (ref === undefined || ref === null || ref === '') {
          if (!card.optional.includes(pin) && !card.isController) say('warning', it.id, 'leg-out', `${label(card, it)}: the ${legWord(card, pin)} is not in a hole yet.`);
          continue;
        }
        const h = parse(ref, cfg);
        if (!h) { say('error', it.id, 'bad-hole', `${label(card, it)}: "${ref}" is not a hole on the breadboard or a pin of the controller.`); continue; }
        uf.add(h.strip);
        ends.push({ id: it.id, pin, hole: h.hole, strip: h.strip, kind: h.kind, wire: !!card.isWire });
        if (h.kind !== 'pin') {
          const used = holeUse.get(h.hole);
          if (used) say('warning', it.id, 'hole-taken', `Hole ${h.hole} already has a leg in it (${used}). Only one leg fits in a hole.`);
          else holeUse.set(h.hole, `${label(cards[it.type], it)}`);
        }
      }
    }
    // nets = groups of strips (today a strip is its own group; the union-find is where a board with
    // joined halves or bridged rails would join them)
    const keyIndex = new Map(), nets = [];
    const netFor = (strip) => {
      const root = uf.find(strip);
      if (!keyIndex.has(root)) { keyIndex.set(root, nets.length); nets.push({ key: root, strips: [], ends: [] }); }
      return keyIndex.get(root);
    };
    for (const p of CONTROLLER_PINS) netFor(p);
    for (const k of uf.parent.keys()) { const i = netFor(k); if (!nets[i].strips.includes(k)) nets[i].strips.push(k); }
    for (const n of nets) n.name = netName(n.strips);
    for (const en of ends) {
      const i = netFor(en.strip); nets[i].ends.push(en);
      (legNet[en.id] = legNet[en.id] || {})[en.pin] = i;
    }
    for (const it of items) { legNet[it.id] = legNet[it.id] || {}; for (const pin of (cards[it.type] || { pins: [] }).pins) if (legNet[it.id][pin] === undefined) legNet[it.id][pin] = -1; }

    // nets joined by wires (for "shorted by a wire" and for finding short-circuit paths)
    const wuf = new UnionFind();
    for (const it of items) if (cards[it.type] && cards[it.type].isWire) {
      const a = legNet[it.id].a, b = legNet[it.id].b; if (a >= 0 && b >= 0) wuf.union(a, b);
    }

    // mistakes
    for (const it of items) {
      const card = cards[it.type]; if (!card || card.isWire || card.isController) continue;
      for (const [p, q] of card.shortPairs) {
        const a = legNet[it.id][p], b = legNet[it.id][q]; if (a < 0 || b < 0) continue;
        if (a === b) {
          const h = ends.find((x) => x.id === it.id && x.pin === p);
          say('warning', it.id, 'same-strip', `${label(card, it)}: the ${legWord(card, p)} and the ${legWord(card, q)} are in the same strip (${stripWords(h.strip)}). The metal clip joins them, so the electricity goes round the part and it does nothing. Move one leg to another number.`);
        } else if (wuf.find(a) === wuf.find(b)) {
          say('warning', it.id, 'wire-short', `${label(card, it)}: a wire joins the strip of the ${legWord(card, p)} to the strip of the ${legWord(card, q)}. The electricity takes the wire and goes round the part.`);
        }
      }
    }
    for (const n of nets) {
      if (n.ends.length !== 1 || n.strips.some((s) => PIN_SET.has(s))) continue;
      const en = n.ends[0], it = items.find((x) => x.id === en.id), card = cards[it.type];
      // a leg that may stay out (AO, DO, the button's second pair) may also be alone; and a button's first leg is fine when its twin, the same piece of metal, is joined
      const twin = card.twins && card.twins[en.pin], t = twin ? legNet[it.id][twin] : -1;
      if (!card.isWire && (card.optional.includes(en.pin) || (t >= 0 && nets[t].ends.length > 1))) continue;
      if (card.isWire) say('info', it.id, 'alone', `The wire end in ${en.hole} is alone in its strip (${stripWords(en.strip)}). Nothing else is joined there.`);
      else say('warning', it.id, 'alone', `${label(card, it)}: the ${legWord(card, en.pin)} in ${en.hole} is alone in its strip (${stripWords(en.strip)}). Nothing else is joined to it, so no current can flow. Put a wire or another leg in the same strip.`);
    }

    return {
      nets, legNet, messages: msgs, wireGroups: wuf,
      netOf(ref) { const h = parse(ref, cfg); if (!h) return -1; const r = uf.parent.has(h.strip) ? uf.find(h.strip) : null; return r !== null && keyIndex.has(r) ? keyIndex.get(r) : -1; },
    };
  }

  const LEG = { anode: 'long leg (+)', cathode: 'short leg (−)', plus: '+ leg', minus: '− leg', a: 'first leg', b: 'second leg', a1: 'first leg', a2: 'first leg (other side)', b1: 'second leg', b2: 'second leg (other side)', vcc: 'VCC pin', gnd: 'GND pin', sig: 'signal wire', ao: 'AO pin', do: 'DO pin', out: 'OUT pin' };
  function legWord(card, pin) { return LEG[pin] || pin; }
  function label(card, it) { return `${card.label} ${it.id}`; }

  return { parse, build, stripWords, UnionFind, CONTROLLER_PINS, legWord };
});
