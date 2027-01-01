/* SoCo Studio circuit engine: the part cards.
 *
 * One card per part. A card is data plus a few small functions; the solver never needs to change
 * when a part is added. Fields of a card:
 *
 *   label        the name a child sees
 *   pins         leg names, in order (the nodes the board connects)
 *   optional     legs that may stay out of the board (e.g. the second pair of button legs)
 *   twins        legs that are one piece of metal inside the part: { leg: the other one }
 *   internalNames extra nodes inside the part (e.g. the point between an LED's resistance and its junction)
 *   branches     number of extra current unknowns (ideal sources, the motor)
 *   nonlinear    true if the stamp depends on the present voltages (diodes)
 *   defaults     the part's settings (value, colour, light level, ...)
 *   limits       what the part can take (used by events() and status())
 *   shortPairs   pairs of legs that must not sit in the same strip (default: every pair of legs)
 *   lowR(e)      pairs of legs joined with almost no resistance (used to explain short circuits)
 *   stamp(S, e)              put the electrical model into the matrix (S is the solver's stamp context)
 *   current(S, e)            the main current through the part, in amps, at the present solution
 *   events(S, e, dt, first)  after a solve: burn out, trip... Return true if the model changed
 *   update(S, e, dt)         after an accepted time step: store charge, speed, angle...
 *   status(S, e, I)          what the child sees, in plain words
 *
 * e (one placed part) = { id, type, card, p: settings, st: state, n: nodes, br: branch rows, nr }.
 * Units: V, A, ohm, F, s.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.SoCoCircuit = root.SoCoCircuit || {}; root.SoCoCircuit.Parts = api; }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const VT = 0.025852;
  const cards = {};
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const r3 = (x) => Math.round(x * 1000) / 1000;

  // "14 mA", "0.4 mA", "1.2 A": currents the way a child reads them
  function amps(I) {
    const a = Math.abs(I);
    if (a >= 1) return (Math.round(a * 100) / 100) + ' A';
    if (a >= 0.01) return Math.round(a * 1000) + ' mA';
    return (Math.round(a * 10000) / 10) + ' mA';
  }
  function volts(V) { return (Math.round(V * 100) / 100) + ' V'; }

  function define(type, card) {
    card.type = type;
    card.optional = card.optional || [];
    card.internalNames = card.internalNames || [];
    card.internal = card.internalNames.length;
    card.idx = {};
    card.pins.concat(card.internalNames).forEach((n, i) => { card.idx[n] = i; });
    if (!card.shortPairs) {
      const req = card.pins.filter((p) => !card.optional.includes(p)); card.shortPairs = [];
      for (let i = 0; i < req.length; i++) for (let j = i + 1; j < req.length; j++) card.shortPairs.push([req[i], req[j]]);
    }
    card.defaults = card.defaults || {};
    card.limits = card.limits || {};
    if (!card.current) card.current = () => 0;
    if (!card.status) card.status = () => ({});
    cards[type] = card;
    return card;
  }

  // A heat counter: it fills while a part gets more than it can take and empties when it cools.
  // It burns when the counter reaches 1. k = how much too much (1 = at the limit).
  function heat(st, k, dt, tFull) {
    if (k > 1) st.heat = (st.heat || 0) + (dt / tFull) * (k * k - 1) / 3; // 2x too much: burns in tFull
    else st.heat = Math.max(0, (st.heat || 0) - dt / tFull);
    return st.heat >= 1;
  }

  /* ---------- resistor and colour bands ---------- */
  const BAND = ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'];
  function bands(ohms, tolerance) {
    if (!(ohms > 0)) return null;
    let exp = Math.floor(Math.log10(ohms)) - 1, sig = Math.round(ohms / Math.pow(10, exp));
    if (sig >= 100) { sig = Math.round(sig / 10); exp += 1; }
    const mult = exp === -1 ? 'gold' : exp === -2 ? 'silver' : BAND[exp];
    if (!mult) return null;
    return [BAND[Math.floor(sig / 10)], BAND[sig % 10], mult, tolerance || 'gold'];
  }
  function bandsToOhms(list) {
    const d1 = BAND.indexOf(list[0]), d2 = BAND.indexOf(list[1]);
    const m = list[2] === 'gold' ? -1 : list[2] === 'silver' ? -2 : BAND.indexOf(list[2]);
    if (d1 < 0 || d2 < 0 || m < -2) return null;
    return +((d1 * 10 + d2) * Math.pow(10, m)).toPrecision(3);
  }

  define('resistor', {
    label: 'Resistor', pins: ['a', 'b'], defaults: { value: 330 },
    limits: { watts: 0.25, burnTime: 1 },           // 1/4 W carbon film; twice the power burns it in about 1 s
    lowR: (e) => (e.p.value < 1 && !e.st.burnt ? [['a', 'b']] : []),
    stamp(S, e) { if (!e.st.burnt) S.g(e, 'a', 'b', 1 / Math.max(1e-3, e.p.value)); },
    current(S, e) { return e.st.burnt ? 0 : (S.v(e, 'a') - S.v(e, 'b')) / Math.max(1e-3, e.p.value); },
    events(S, e, dt, first) {
      if (e.st.burnt || !first) return false;
      const I = this.current(S, e), P = I * I * e.p.value;
      if (heat(e.st, P / this.limits.watts, dt, this.limits.burnTime)) {
        e.st.burnt = true;
        e.st.why = `The resistor got far too hot (${Math.round(P * 100) / 100} W, but it can take only 0.25 W) and burnt. Use a bigger resistor, then replace this one.`;
        return true;
      }
      return false;
    },
    status(S, e, I) {
      const out = { ohms: e.p.value, bands: bands(e.p.value), mA: r3(I * 1000) };
      if (e.st.burnt) return Object.assign(out, { burnt: true, why: e.st.why });
      const P = I * I * e.p.value;
      if (P > this.limits.watts) out.warning = `The resistor is getting hot: ${Math.round(P * 100) / 100} W is more than the 0.25 W it can take. Use a bigger value.`;
      return out;
    },
  });

  /* ---------- LED ----------
   * A Shockley diode plus a small series resistance rs. Each colour is set by its forward voltage vf
   * at 10 mA; the saturation current follows from it: Is = 10 mA / exp((vf - 10 mA * rs) / (n VT)).
   * So at any current I:  V(I) = vf + n VT ln(I / 10 mA) + rs (I - 10 mA). */
  const LED = {
    red:    { vf: 1.9, n: 2.0, rs: 6, css: '#ff2a1c' },
    yellow: { vf: 2.0, n: 2.0, rs: 6, css: '#ffd21f' },
    green:  { vf: 2.1, n: 2.0, rs: 6, css: '#22ff5a' },  // classic 5 mm green (GaP type); a bright InGaN green would be ~3.0 V
    blue:   { vf: 3.0, n: 2.5, rs: 10, css: '#2f72ff' },
    white:  { vf: 3.0, n: 2.5, rs: 10, css: '#f4f4ff' },
  };
  for (const c in LED) { const m = LED[c]; m.nvt = m.n * VT; m.is = 0.01 / Math.exp((m.vf - 0.01 * m.rs) / m.nvt); }
  const ledModel = (color) => LED[color] || LED.red;

  define('led', {
    label: 'LED light', pins: ['anode', 'cathode'], internalNames: ['j'], nonlinear: true, defaults: { color: 'red' },
    limits: { iMax: 0.020, iBurn: 0.030, burnTime: 0.05, glowAt: 0.012 },
    stamp(S, e) {
      if (e.st.burnt) return;             // a burnt LED is open: nothing goes through
      const m = ledModel(e.p.color);
      S.g(e, 'anode', 'j', 1 / m.rs);
      S.junction(e, 'j', 'cathode', m.is, m.nvt, 'd');
    },
    current(S, e) { return e.st.burnt ? 0 : (S.v(e, 'anode') - S.v(e, 'j')) / ledModel(e.p.color).rs; },
    events(S, e, dt, first) {
      if (e.st.burnt || !first) return false;
      const I = this.current(S, e), L = this.limits;
      // about 30 mA burns it: at 30 mA in ~50 ms of overload, at 0.5 A at once
      if (I > L.iBurn) e.st.heat = (e.st.heat || 0) + dt * (I / L.iBurn) * (I / L.iBurn);
      else e.st.heat = Math.max(0, (e.st.heat || 0) - dt);
      if (e.st.heat >= L.burnTime) {
        e.st.burnt = true;
        e.st.why = `Too much current went through the light (${amps(I)}; an LED can take about 20 mA). It burnt out. Always put a resistor in the path of an LED. Replace the LED to try again.`;
        return true;
      }
      return false;
    },
    status(S, e, I) {
      const m = ledModel(e.p.color), out = { glow: 0, color: e.p.color || 'red', css: m.css, mA: r3(I * 1000) };
      if (e.st.burnt) return Object.assign(out, { burnt: true, why: e.st.why });
      out.glow = I > 5e-5 ? r3(Math.tanh(I / this.limits.glowAt)) : 0;   // brightness grows with current, then saturates
      const vrev = S.v(e, 'cathode') - S.v(e, 'anode');
      if (vrev > 1) out.warning = 'The LED is the wrong way round, so it stays dark. Turn it around: the long leg (+) goes towards the pin or 5V, the short leg (−) towards GND.';
      else if (I > this.limits.iMax) out.warning = `The LED gets ${amps(I)}, more than the 20 mA it likes. It is very bright and gets hot. Use a bigger resistor.`;
      return out;
    },
  });

  /* ---------- diode (1N4148 small signal diode) ---------- */
  define('diode', {
    label: 'Diode', pins: ['anode', 'cathode'], internalNames: ['j'], nonlinear: true,
    defaults: {}, model: { is: 2.52e-9, n: 1.752, rs: 0.568 }, limits: { iMax: 0.2, burnTime: 0.2 },
    stamp(S, e) {
      if (e.st.burnt) return; const m = this.model;
      S.g(e, 'anode', 'j', 1 / m.rs); S.junction(e, 'j', 'cathode', m.is, m.n * VT, 'd');
    },
    current(S, e) { return e.st.burnt ? 0 : (S.v(e, 'anode') - S.v(e, 'j')) / this.model.rs; },
    events(S, e, dt, first) {
      if (e.st.burnt || !first) return false;
      const I = this.current(S, e);
      if (heat(e.st, I / this.limits.iMax, dt, this.limits.burnTime)) { e.st.burnt = true; e.st.why = `Too much current (${amps(I)}) went through the diode and it burnt. Replace it.`; return true; }
      return false;
    },
    status(S, e, I) {
      const out = { mA: r3(I * 1000), conducting: I > 1e-4 };
      if (e.st.burnt) return Object.assign(out, { burnt: true, why: e.st.why });
      if (I > this.limits.iMax) out.warning = `The diode gets ${amps(I)}, more than it can take. It gets hot.`;
      return out;
    },
  });

  /* ---------- push button (4 legs: a1-a2 are one piece of metal, b1-b2 are the other) ---------- */
  define('button', {
    label: 'Push button', pins: ['a1', 'b1', 'a2', 'b2'], optional: ['a2', 'b2'], twins: { a1: 'a2', b1: 'b2' },
    shortPairs: [['a1', 'b1'], ['a1', 'b2'], ['a2', 'b1'], ['a2', 'b2']],
    defaults: { pressed: false }, limits: { rOn: 0.1, gOff: 1e-9, iMax: 0.05 },
    lowR: (e) => [['a1', 'a2'], ['b1', 'b2']].concat(e.p.pressed ? [['a1', 'b1']] : []),
    stamp(S, e) {
      S.g(e, 'a1', 'a2', 100); S.g(e, 'b1', 'b2', 100);                 // the two metal pieces
      S.g(e, 'a1', 'b1', e.p.pressed ? 1 / this.limits.rOn : this.limits.gOff); // the dome: closed or open
    },
    current(S, e) { return (S.v(e, 'a1') - S.v(e, 'b1')) * (e.p.pressed ? 1 / this.limits.rOn : this.limits.gOff); },
    status(S, e, I) {
      const out = { pressed: !!e.p.pressed, mA: r3(I * 1000) };
      if (Math.abs(I) > this.limits.iMax) out.warning = `${amps(I)} goes through the little button. That is more than the 50 mA it can take, so it may get damaged.`;
      return out;
    },
  });

  /* ---------- active buzzer ----------
   * It has its own driver inside, so it only needs a steady voltage. Model: 200 ohm and a junction
   * (about 0.9 V) in series, so it is polarised; it sounds once the voltage is above 2 V. */
  define('buzzer', {
    label: 'Buzzer', pins: ['plus', 'minus'], internalNames: ['j'], nonlinear: true, defaults: {},
    model: { r: 200, is: 1e-12, n: 1.5 }, limits: { vOn: 2.0, vMax: 6.0, freq: 2400 },
    stamp(S, e) { const m = this.model; S.g(e, 'plus', 'j', 1 / m.r); S.junction(e, 'j', 'minus', m.is, m.n * VT, 'd'); },
    current(S, e) { return (S.v(e, 'plus') - S.v(e, 'j')) / this.model.r; },
    status(S, e, I) {
      const V = S.v(e, 'plus') - S.v(e, 'minus'), L = this.limits, on = V >= L.vOn;
      const out = { sound: on ? L.freq : 0, on, mA: r3(I * 1000) };
      if (-V > 1) out.warning = 'The buzzer is the wrong way round, so it stays quiet. Turn it around: the long leg (+) goes towards the pin.';
      else if (V > L.vMax) out.warning = `The buzzer gets ${volts(V)}. That is more than the 5 V it is made for.`;
      else if (V > 0.5 && !on) out.warning = `The buzzer gets only ${volts(V)}. It needs more than 2 V to beep.`;
      return out;
    },
  });

  /* ---------- DC motor (small 130-size motor with a fan) ----------
   * Electrical:  v(a) - v(b) = R i + L di/dt + Ke w
   * Mechanical:  J dw/dt = Kt i - b w - friction
   * Both solved together with backward Euler, so spin-up takes time and the motor slows down with
   * back-EMF. The branch unknown is the current i from leg a through the motor to leg b.
   * Numbers: at 5 V through the M1 driver (2 x 0.5 ohm) it turns ~15 900 rpm with no load and
   * takes ~0.17 A; blocked it takes 5 V / 4 ohm = 1.25 A; spin-up time constant ~0.26 s. */
  const MOTOR = { R: 3, L: 1e-3, ke: 0.0026, kt: 0.0026, J: 5e-7, b: 2e-7, tf: 1e-4, wFree: 1666 };
  define('motor', {
    label: 'Motor with fan', pins: ['a', 'b'], branches: 1, defaults: { stalled: false }, model: MOTOR,
    limits: { iStuck: 0.5, tStuck: 0.3 },
    stamp(S, e) {
      const m = MOTOR, st = e.st, r = e.br[0], a = S.node(e, 'a'), b = S.node(e, 'b');
      S.addNR(a, r, 1); S.addNR(b, r, -1);                                  // the current leaves a, comes back at b
      let c = 0, w0 = st.w || 0, f = 0, Lt = 0;
      if (e.p.stalled) w0 = 0;
      else if (S.mode === 'tran') {
        const D = 1 + S.dt * m.b / m.J;                                     // w_new = w0 + c i - f
        c = S.dt * m.kt / (m.J * D); w0 = (st.w || 0) / D; f = Math.sign(st.w || 0) * S.dt * m.tf / (m.J * D);
        Lt = m.L / S.dt;
      }
      // v(a) - v(b) - (R + L/dt + Ke c) i = -L/dt i_old + Ke (w0 - f)
      S.addRN(r, a, 1); S.addRN(r, b, -1); S.addRR(r, r, -(m.R + Lt + m.ke * c));
      S.rhsR(r, -Lt * (st.i || 0) + m.ke * (w0 - f));
    },
    current(S, e) { return S.ib(e, 0); },
    update(S, e, dt) {
      const m = MOTOR, st = e.st, i = S.ib(e, 0); st.i = i;
      if (e.p.stalled) { st.w = 0; }
      else {
        const D = 1 + dt * m.b / m.J, fr = dt * m.tf / (m.J * D), w0 = st.w || 0;
        let w = (w0 + dt * m.kt * i / m.J) / D;
        if (w0 === 0) w = Math.abs(m.kt * i) <= m.tf ? 0 : w - Math.sign(w) * fr; // it must beat friction to start
        else { const s = Math.sign(w0), wn = w - s * fr; w = Math.sign(wn) !== s ? 0 : wn; } // friction never turns it back
        st.w = w;
      }
      st.stuck = Math.abs(i) > this.limits.iStuck && Math.abs(st.w) < 0.05 * m.wFree ? (st.stuck || 0) + dt : 0;
    },
    status(S, e, I) {
      const w = e.st.w || 0, rpm = Math.round(Math.abs(w) * 60 / (2 * Math.PI)), V = S.v(e, 'a') - S.v(e, 'b');
      const out = { spin: rpm, dir: rpm < 30 ? 'stopped' : w > 0 ? 'forward' : 'backward', speed: r3(Math.min(1, Math.abs(w) / MOTOR.wFree)), mA: r3(I * 1000) };
      if (e.p.stalled) out.warning = `The motor is blocked, so it cannot turn. It takes ${amps(I)} and gets hot. Let it go!`;
      else if ((e.st.stuck || 0) > this.limits.tStuck) out.warning = `The motor is stuck and takes ${amps(I)}. It gets hot.`;
      else if (rpm < 30 && Math.abs(V) > 0.05 && Math.abs(V) < 1) out.warning = 'The motor gets too little power to turn. Plug it into M1 or M2.';
      return out;
    },
  });

  /* ---------- servo (9 g hobby servo) ----------
   * Red = vcc, brown = gnd, orange = sig. The wanted angle comes from the controller pin that drives
   * the orange wire (setPin(pin, { servo: angle })). It takes ~10 mA standing and ~200 mA moving,
   * and turns ~500 degrees per second at 5 V (0.12 s for 60 degrees). */
  define('servo', {
    label: 'Servo', pins: ['vcc', 'gnd', 'sig'], defaults: { start: 90 },
    limits: { vMin: 3.5, rate: 500, rIdle: 500, rMove: 25 },
    shortPairs: [['vcc', 'gnd'], ['vcc', 'sig'], ['gnd', 'sig']],
    stamp(S, e) {
      S.g(e, 'vcc', 'gnd', 1 / (e.st.moving ? this.limits.rMove : this.limits.rIdle));
      S.g(e, 'sig', 'gnd', 1e-5);
    },
    current(S, e) { return (S.v(e, 'vcc') - S.v(e, 'gnd')) / (e.st.moving ? this.limits.rMove : this.limits.rIdle); },
    update(S, e, dt) {
      const st = e.st, L = this.limits, V = S.v(e, 'vcc') - S.v(e, 'gnd');
      if (st.angle === undefined) st.angle = clamp(e.p.start, 0, 180);
      const t = S.world ? S.world.servoTarget(S.node(e, 'sig')) : null;
      st.target = t; st.power = V;
      if (V < L.vMin || t === null) { st.moving = false; return; }
      const step = L.rate * Math.min(1.2, V / 5) * dt, d = t - st.angle;
      st.angle = Math.abs(d) <= step ? t : st.angle + Math.sign(d) * step;
      st.moving = Math.abs(t - st.angle) > 0.5;
    },
    status(S, e, I) {
      const st = e.st, a = st.angle === undefined ? e.p.start : st.angle;
      const out = { angle: Math.round(a * 10) / 10, target: st.target === undefined ? null : st.target, moving: !!st.moving, mA: r3(I * 1000) };
      const V = S.v(e, 'vcc') - S.v(e, 'gnd');
      if (V < this.limits.vMin) out.warning = 'The servo needs power: the red wire to 5V and the brown wire to GND.';
      else if (out.target === null) out.warning = 'The orange wire of the servo is not joined to a pin that sends an angle (P0 to P4).';
      return out;
    },
  });

  /* ---------- light: bare light cell (LDR) and the light sensor board ----------
   * R(light) = rDark * (rBright / rDark) ^ light : 1 Mohm in the dark, 1 kohm in bright light, log scale. */
  const ldrOhms = (p) => p.rDark * Math.pow(p.rBright / p.rDark, clamp(p.light, 0, 1));
  define('ldr', {
    label: 'Light cell', pins: ['a', 'b'], defaults: { light: 0.5, rDark: 1e6, rBright: 1e3 },
    stamp(S, e) { S.g(e, 'a', 'b', 1 / ldrOhms(e.p)); },
    current(S, e) { return (S.v(e, 'a') - S.v(e, 'b')) / ldrOhms(e.p); },
    status(S, e, I) { return { light: e.p.light, ohms: Math.round(ldrOhms(e.p)), mA: r3(I * 1000) }; },
  });

  // The kit's light sensor board: light cell from vcc to ao and 10 kohm from ao to gnd (more light =
  // higher voltage = bigger number); a comparator sets do high when ao is above the setting screw (0..10).
  define('lightsensor', {
    label: 'Light sensor', pins: ['vcc', 'gnd', 'ao', 'do'], optional: ['do', 'ao'],
    shortPairs: [['vcc', 'gnd'], ['vcc', 'ao'], ['gnd', 'ao'], ['vcc', 'do'], ['gnd', 'do']],
    defaults: { light: 0.5, set: 5, rDark: 1e6, rBright: 1e3 }, limits: { rLow: 10e3, rLed: 2200, rDo: 1000, vMin: 2.5 },
    stamp(S, e) {
      const L = this.limits;
      S.g(e, 'vcc', 'ao', 1 / ldrOhms(e.p)); S.g(e, 'ao', 'gnd', 1 / L.rLow);
      S.g(e, 'vcc', 'gnd', 1 / L.rLed);                                    // the power light
      S.g(e, 'do', 'gnd', 1 / L.rDo);
      if (e.st.doHigh) S.vccs(e, 'do', 'gnd', 'vcc', 'gnd', 1 / L.rDo);   // do follows vcc when high
    },
    current(S, e) { return (S.v(e, 'vcc') - S.v(e, 'gnd')) / this.limits.rLed + (S.v(e, 'vcc') - S.v(e, 'ao')) / ldrOhms(e.p); },
    update(S, e) {
      const Vs = S.v(e, 'vcc') - S.v(e, 'gnd'), Va = S.v(e, 'ao') - S.v(e, 'gnd');
      e.st.doHigh = Vs > this.limits.vMin && Va > (clamp(e.p.set, 0, 10) / 10) * Vs;
    },
    status(S, e, I) {
      const Vs = S.v(e, 'vcc') - S.v(e, 'gnd'), out = { light: e.p.light, bright: !!e.st.doHigh, power: Vs > this.limits.vMin, mA: r3(I * 1000) };
      if (!out.power) out.warning = 'The light sensor needs power: VCC to 5V and GND to GND.';
      return out;
    },
  });

  /* ---------- distance sensor (behavioural) ----------
   * The real board measures an echo time. Here it gives a voltage: out = vcc * cm / 400 (2..400 cm),
   * through 1 kohm, so P7/P8 read about 2.56 per cm. It takes ~15 mA and needs at least 4 V. */
  define('distance', {
    label: 'Distance sensor', pins: ['vcc', 'gnd', 'out'], defaults: { cm: 100 }, limits: { vMin: 4, rOut: 1000, rSupply: 330, cmMin: 2, cmMax: 400 },
    stamp(S, e) {
      const L = this.limits;
      S.g(e, 'vcc', 'gnd', 1 / L.rSupply); S.g(e, 'out', 'gnd', 1 / L.rOut);
      if (e.st.powered !== false) S.vccs(e, 'out', 'gnd', 'vcc', 'gnd', (clamp(e.p.cm, L.cmMin, L.cmMax) / L.cmMax) / L.rOut);
    },
    current(S, e) { return (S.v(e, 'vcc') - S.v(e, 'gnd')) / this.limits.rSupply; },
    update(S, e) { e.st.powered = S.v(e, 'vcc') - S.v(e, 'gnd') >= this.limits.vMin; },
    status(S, e, I) {
      const out = { cm: e.p.cm, powered: S.v(e, 'vcc') - S.v(e, 'gnd') >= this.limits.vMin, mA: r3(I * 1000) };
      if (!out.powered) out.warning = 'The distance sensor needs 5 V: VCC to 5V and GND to GND.';
      return out;
    },
  });

  /* ---------- capacitor (electrolytic) ----------
   * Backward Euler: i = C (v - v_old) / dt, i.e. a conductance C/dt with a current source. */
  define('capacitor', {
    label: 'Capacitor', pins: ['plus', 'minus'], defaults: { value: 100e-6, rating: 16 },
    stamp(S, e) {
      if (S.mode !== 'tran') return;
      const G = e.p.value / S.dt; S.g(e, 'plus', 'minus', G); S.isrc(e, 'plus', 'minus', -G * (e.st.v || 0));
    },
    current(S, e) { return S.mode === 'tran' ? (e.p.value / S.dt) * (S.v(e, 'plus') - S.v(e, 'minus') - (e.st.v || 0)) : 0; },
    update(S, e) { e.st.v = S.v(e, 'plus') - S.v(e, 'minus'); },
    status(S, e, I) {
      const V = S.v(e, 'plus') - S.v(e, 'minus'), out = { volts: r3(V), mA: r3(I * 1000) };
      if (-V > 1) out.warning = 'The capacitor is the wrong way round. The side with the stripe (−) goes to GND. The wrong way round it can get hot and break.';
      else if (V > e.p.rating) out.warning = `The capacitor gets ${volts(V)}, more than the ${e.p.rating} V written on it.`;
      return out;
    },
  });

  /* ---------- wire / jumper ---------- */
  define('wire', {
    label: 'Wire', pins: ['a', 'b'], isWire: true, shortPairs: [], defaults: { ohms: 0.05 },
    lowR: () => [['a', 'b']],
    stamp(S, e) { S.g(e, 'a', 'b', 1 / e.p.ohms); },
    current(S, e) { return (S.v(e, 'a') - S.v(e, 'b')) / e.p.ohms; },
    status(S, e, I) { const out = { mA: r3(I * 1000) }; if (Math.abs(I) > 3) out.warning = `${amps(I)} goes through this wire. It gets hot!`; return out; },
  });

  /* ---------- battery (with internal resistance) and ideal supply ---------- */
  define('battery', {
    label: 'Battery', pins: ['plus', 'minus'], defaults: { value: 4.5, r: 0.3 }, isSource: true, limits: { iShort: 2 },
    stamp(S, e) { const G = 1 / e.p.r; S.g(e, 'plus', 'minus', G); S.isrc(e, 'minus', 'plus', e.p.value * G * S.scale); },
    current(S, e) { return (e.p.value - (S.v(e, 'plus') - S.v(e, 'minus'))) / e.p.r; }, // out of the + end
    status(S, e, I) {
      const out = { volts: r3(S.v(e, 'plus') - S.v(e, 'minus')), mA: r3(I * 1000) };
      if (I > this.limits.iShort) out.warning = `Short circuit! The battery gives ${amps(I)} and gets hot. Take out the wire that joins + straight to −.`;
      return out;
    },
  });
  define('supply', {
    label: 'Power supply', pins: ['plus', 'minus'], branches: 1, defaults: { value: 5 }, isSource: true, limits: { iShort: 3 },
    stamp(S, e) { S.vsrc(e, 'plus', 'minus', 0, e.p.value * S.scale); },
    current(S, e) { return -S.ib(e, 0); },
    status(S, e, I) {
      const out = { volts: e.p.value, mA: r3(I * 1000) };
      if (I > this.limits.iShort) out.warning = `Short circuit! ${amps(I)} flows out of the power supply.`;
      return out;
    },
  });

  /* ---------- the SoCo controller ----------
   * P0-P4 outputs: logicV through 25 ohm (warning above 20 mA, switched off above 40 mA).
   * P5, P6, P9 button inputs: 30 kohm pull-up to logicV; pressed (low) reads 1.
   * P7, P8 analog inputs: 100 Mohm, read 0..1023 of logicV.
   * M1+/M1-, M2+/M2- motor outputs: an H-bridge from supplyV with 0.5 ohm per side, 0 = coast; switched off
 *   above 3 A (a motor reversed at full speed takes ~2.3 A for a moment, a wire from M1+ to M1- ~4.8 A).
   * 5V and 3V3 pins: ideal sources, switched off above 0.5 A / 0.3 A (the controller protects itself)
   * and tried again after 1 s. */
  const OUT = ['P0', 'P1', 'P2', 'P3', 'P4'], DIN = ['P5', 'P6', 'P9'], AIN = ['P7', 'P8'];
  const MOT = [['M1', 'M1+', 'M1-'], ['M2', 'M2+', 'M2-']];
  const SUP = [['5V', 0, 'supplyV', 0.5], ['3V3', 1, 'v33', 0.3]];
  const CPINS = OUT.concat(DIN, AIN, ['5V', '3V3', 'GND', 'M1+', 'M1-', 'M2+', 'M2-']);
  const CL = { rOut: 25, iWarn: 0.020, iTrip: 0.040, rPull: 30e3, rAdc: 1e8, rDrv: 0.5, iMotTrip: 3.0, retry: 1.0 };

  // What an output pin puts out, 0..1 of logicV: 0/1, a PWM duty, or a servo pulse (0.5..2.5 ms every 20 ms)
  function outLevel(o) {
    if (!o) return 0;
    if (o.servo !== undefined && o.servo !== null) return (0.5 + 2 * clamp(o.servo, 0, 180) / 180) / 20;
    return clamp(+o.v || 0, 0, 1);
  }

  define('soco', {
    label: 'SoCo Controller', pins: CPINS, branches: 2, isController: true, shortPairs: [],
    defaults: { logicV: 5, supplyV: 5, v33: 3.3 }, limits: CL,
    OUT, DIN, AIN, MOT, outLevel,
    stamp(S, e) {
      const p = e.p, st = e.st, sc = S.scale;
      for (const [pin, j, key] of SUP) {
        if (st.trip[pin]) S.addRR(e.br[j], e.br[j], 1);       // switched off: its current is 0
        else S.vsrc(e, pin, 'GND', j, p[key] * sc);
      }
      for (const pin of OUT) {
        if (st.trip[pin]) continue;                            // switched off: the pin floats
        S.g(e, pin, 'GND', 1 / CL.rOut); S.isrc(e, 'GND', pin, (p.logicV * outLevel(st.out[pin]) * sc) / CL.rOut);
      }
      for (const pin of DIN) {
        S.g(e, pin, 'GND', 1 / CL.rPull); S.isrc(e, 'GND', pin, (p.logicV * sc) / CL.rPull);
        if (st.press[pin]) S.g(e, pin, 'GND', 10);             // a button plugged straight into the pin (setInput)
      }
      for (const pin of AIN) S.g(e, pin, 'GND', 1 / CL.rAdc);
      for (const [m, pa, pb] of MOT) {
        const s = clamp(+(st.out[m] && st.out[m].v) || 0, -1, 1);
        if (st.trip[m] || s === 0) continue;                   // 0 = coast: both sides let go
        for (const [pin, v] of [[pa, p.supplyV * Math.max(0, s)], [pb, p.supplyV * Math.max(0, -s)]]) {
          S.g(e, pin, 'GND', 1 / CL.rDrv); S.isrc(e, 'GND', pin, (v * sc) / CL.rDrv);
        }
      }
    },
    // current out of a controller pin (amps); supplies: out of the pin
    pinCurrent(S, e, pin) {
      const p = e.p, st = e.st;
      for (const [sp, j] of SUP) if (sp === pin) return st.trip[pin] ? 0 : -S.ib(e, j);
      if (OUT.includes(pin)) return st.trip[pin] ? 0 : (p.logicV * outLevel(st.out[pin]) - S.v(e, pin)) / CL.rOut;
      for (const [m, pa, pb] of MOT) if (pin === pa || pin === pb) {
        const s = clamp(+(st.out[m] && st.out[m].v) || 0, -1, 1); if (st.trip[m] || s === 0) return 0;
        const v = p.supplyV * Math.max(0, pin === pa ? s : -s); return (v - S.v(e, pin)) / CL.rDrv;
      }
      if (DIN.includes(pin)) return (p.logicV - S.v(e, pin)) / CL.rPull - (st.press[pin] ? 10 * S.v(e, pin) : 0);
      return 0;
    },
    events(S, e) {
      const st = e.st; let changed = false;
      const trip = (pin, why) => { st.trip[pin] = { age: 0, why }; changed = true; };
      for (const [pin, , , max] of SUP) {
        if (st.trip[pin]) continue; const I = this.pinCurrent(S, e, pin);
        if (I > max) trip(pin, `Short circuit! ${pin} had to give ${amps(I)}. The controller switched ${pin} off to protect itself.${S.world && S.world.shortPath ? S.world.shortPath(pin) : ''}`);
      }
      for (const pin of OUT) {
        if (st.trip[pin]) continue; const I = this.pinCurrent(S, e, pin);
        if (Math.abs(I) > CL.iTrip) trip(pin, `${pin} had to give ${amps(I)}, more than the 40 mA it can. The controller switched ${pin} off to protect itself. Put a resistor (220 Ω or more) in the path.`);
      }
      for (const [m, pa] of MOT) {
        if (st.trip[m]) continue; const I = this.pinCurrent(S, e, pa); // the same current comes back at the other side
        if (Math.abs(I) > CL.iMotTrip) trip(m, `${m} had to give ${amps(I)}. That is too much, so the controller switched ${m} off. Is ${m}+ joined straight to ${m}−?`);
      }
      return changed;
    },
    update(S, e, dt) {
      const st = e.st, p = e.p;
      for (const k in st.trip) { st.trip[k].age += dt; if (st.trip[k].age >= CL.retry) delete st.trip[k]; } // try again
      for (const pin of DIN) {                                 // read the buttons, with hysteresis
        const V = S.v(e, pin);
        if (V < 0.3 * p.logicV) st.din[pin] = 1; else if (V > 0.7 * p.logicV) st.din[pin] = 0;
      }
    },
    // tripped: the pins that are switched off now, with the reason; warnings: pins that give too much
    status(S, e) {
      const out = { tripped: Object.keys(e.st.trip).map((pin) => ({ pin, why: e.st.trip[pin].why })), warnings: [] };
      for (const pin of OUT) {
        const I = this.pinCurrent(S, e, pin);
        if (!e.st.trip[pin] && Math.abs(I) > CL.iWarn) out.warnings.push({ pin, text: `${pin} gives ${amps(I)}. More than 20 mA makes the controller hot. Use a bigger resistor.` });
      }
      return out;
    },
    fresh() { return { out: {}, trip: {}, press: {}, din: {} }; },
  });

  return { cards, define, bands, bandsToOhms, ledModel, LED, MOTOR, amps, controllerPins: CPINS, OUT, DIN, AIN };
});
