/* SoCo Studio circuit engine: the solver.
 *
 * Modified Nodal Analysis (MNA). Every net is a node with an unknown voltage; node 0 is GND (0 V).
 * Ideal voltage sources (and the motor) add one extra unknown each: the current in that branch.
 * The solver does not know any part. Each part card (parts.js) "stamps" itself into the matrix
 * through the small stamp context below, so new parts never need solver changes.
 *
 *   - Dense Gaussian elimination with partial pivoting (circuits are small: under ~100 unknowns).
 *   - Newton-Raphson for non-linear parts, with SPICE-style junction voltage limiting (pnjlim).
 *   - gmin (1e-12 S) from every node to GND, so a floating node never makes the matrix singular.
 *   - If plain Newton does not converge, source stepping: ramp all sources up from 10 % to 100 %.
 *   - Transient: backward Euler. Parts with memory (capacitor, motor) use S.dt and their own state.
 *   - No solution (e.g. two ideal sources in parallel) comes back as { ok:false, singular:true } and
 *     the previous solution is kept, so the caller never sees NaN.
 *
 * Units inside: volts, amps, ohms, siemens, seconds.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.SoCoCircuit = root.SoCoCircuit || {}; root.SoCoCircuit.Solver = api; }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const VT = 0.025852;        // thermal voltage kT/q at 300 K
  const GMIN = 1e-12;         // leak from every node to GND (siemens)
  const PIVOT_MIN = 1e-14;    // a pivot smaller than this means "no unique solution"
  const VNTOL = 1e-9, RELTOL = 1e-9, ABSTOL = 1e-12; // Newton convergence: volts, relative, amps

  /* ---------- linear algebra ---------- */

  // Solve A x = b in place (A is an array of Float64Array rows). Returns x, or { singular, row } if
  // the matrix has no usable pivot in some column. Partial pivoting: the largest entry becomes the pivot.
  function gauss(A, b, n) {
    const perm = new Int32Array(n); for (let i = 0; i < n; i++) perm[i] = i; // original row of each position
    for (let k = 0; k < n; k++) {
      let p = k, best = Math.abs(A[k][k]);
      for (let i = k + 1; i < n; i++) { const a = Math.abs(A[i][k]); if (a > best) { best = a; p = i; } }
      if (!(best > PIVOT_MIN)) return { singular: true, col: k };
      if (p !== k) { const t = A[p]; A[p] = A[k]; A[k] = t; const tb = b[p]; b[p] = b[k]; b[k] = tb; const tp = perm[p]; perm[p] = perm[k]; perm[k] = tp; }
      const rk = A[k], piv = rk[k];
      for (let i = k + 1; i < n; i++) {
        const ri = A[i], f = ri[k] / piv;
        if (f === 0) continue;
        ri[k] = 0;
        for (let j = k + 1; j < n; j++) ri[j] -= f * rk[j];
        b[i] -= f * b[k];
      }
    }
    const x = new Float64Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let s = b[i]; const r = A[i];
      for (let j = i + 1; j < n; j++) s -= r[j] * x[j];
      x[i] = s / r[i];
    }
    return { x };
  }

  /* ---------- junction voltage limiting (as in SPICE's pnjlim) ----------
   * An exponential diode can make Newton jump to absurd voltages (e^100). Above the critical voltage
   * we only let the junction voltage grow logarithmically per iteration. */
  function pnjlim(vnew, vold, vt, vcrit) {
    if (vnew > vcrit && Math.abs(vnew - vold) > vt + vt) {
      if (vold > 0) {
        const arg = 1 + (vnew - vold) / vt;
        return { v: arg > 0 ? vold + vt * Math.log(arg) : vcrit, limited: true };
      }
      return { v: vt * Math.log(vnew / vt), limited: true };
    }
    return { v: vnew, limited: false };
  }

  /* ---------- system ----------
   * elements: [{ card, n: [global node per card node], ... }]. Global node 0 = GND, 1..nodeCount = nets.
   * build() appends the internal nodes and the branch unknowns each card asks for.
   * Row/column of node k (k >= 1) is k-1; branch j of the system is row N + j. */
  function build(elements, nodeCount, opts) {
    opts = opts || {};
    let next = nodeCount + 1, nb = 0;
    for (const e of elements) {
      const c = e.card, nInt = typeof c.internal === 'function' ? c.internal(e) : (c.internal || 0);
      e.n = e.nodes.slice(0, c.pins.length);
      for (let k = 0; k < nInt; k++) e.n.push(next++);
      e.nr = e.nr || {};  // Newton scratch (last junction voltages); kept between steps for a warm start
    }
    const N = next - 1;
    for (const e of elements) {
      const c = e.card, nBr = typeof c.branches === 'function' ? c.branches(e) : (c.branches || 0);
      e.br = []; for (let j = 0; j < nBr; j++) e.br.push(N + nb++);
    }
    const size = N + nb;
    const A = []; for (let i = 0; i < size; i++) A.push(new Float64Array(size));
    return {
      elements, N, size, A, b: new Float64Array(size), x: new Float64Array(size),
      anchors: opts.anchors || [], // nodes tied to GND with 1 S because their island has no GND (no current flows)
      nonlinear: elements.some((e) => e.card.nonlinear),
      gmin: opts.gmin || GMIN,
    };
  }

  // The stamp context handed to every card. Cards refer to their nodes by name ('anode') or index.
  function context(sys) {
    const S = {
      sys, dt: 1e-3, mode: 'tran', scale: 1, limited: false, world: null, gmin: sys.gmin, VT,
      idx(e, k) { return typeof k === 'number' ? k : e.card.idx[k]; },
      node(e, k) { return e.n[S.idx(e, k)]; },                    // global node number (0 = GND)
      v(e, k) { const g = e.n[S.idx(e, k)]; return g ? sys.x[g - 1] : 0; },
      vn(g) { return g ? sys.x[g - 1] : 0; },                     // voltage of a global node
      ib(e, j) { return sys.x[e.br[j || 0]]; },                   // value of a branch unknown
      // raw access with global node numbers / rows; ground rows are skipped
      addNN(g1, g2, val) { if (g1 && g2) sys.A[g1 - 1][g2 - 1] += val; },
      addNR(g, r, val) { if (g) { sys.A[g - 1][r] += val; } },
      addRN(r, g, val) { if (g) sys.A[r][g - 1] += val; },
      addRR(r1, r2, val) { sys.A[r1][r2] += val; },
      rhsN(g, val) { if (g) sys.b[g - 1] += val; },
      rhsR(r, val) { sys.b[r] += val; },
      // conductance g between two card nodes
      g(e, k1, k2, g) {
        const a = S.node(e, k1), c = S.node(e, k2);
        S.addNN(a, a, g); S.addNN(c, c, g); S.addNN(a, c, -g); S.addNN(c, a, -g);
      },
      // a current I that flows out of node k1, through the part, into node k2
      isrc(e, k1, k2, I) { S.rhsN(S.node(e, k1), -I); S.rhsN(S.node(e, k2), I); },
      // ideal voltage source v(k1) - v(k2) = V using branch j; the branch current flows from k1 through the source to k2
      vsrc(e, k1, k2, j, V) {
        const a = S.node(e, k1), c = S.node(e, k2), r = e.br[j || 0];
        S.addNR(a, r, 1); S.addNR(c, r, -1); S.addRN(r, a, 1); S.addRN(r, c, -1); S.rhsR(r, V);
      },
      // voltage-controlled current source: gm * (v(cp) - v(cn)) is pushed into node op and taken from node on
      vccs(e, op, on, cp, cn, gm) {
        const o1 = S.node(e, op), o2 = S.node(e, on), c1 = S.node(e, cp), c2 = S.node(e, cn);
        S.addNN(o1, c1, -gm); S.addNN(o1, c2, gm); S.addNN(o2, c1, gm); S.addNN(o2, c2, -gm);
      },
      // a p-n junction between card nodes a (p side) and k (n side). Saturation current Is, nVt = n * VT.
      // key names the slot in e.nr that remembers the last junction voltage. Returns the diode current.
      junction(e, a, k, Is, nVt, key) {
        const vnew = S.v(e, a) - S.v(e, k);
        const vold = e.nr[key] === undefined ? 0 : e.nr[key];
        const vcrit = nVt * Math.log(nVt / (Math.SQRT2 * Is));
        const lim = pnjlim(vnew, vold, nVt, vcrit);
        if (lim.limited) S.limited = true;
        const vd = lim.v; e.nr[key] = vd;
        const { i, g } = diode(vd, Is, nVt);
        const gd = g + S.gmin, id = i + S.gmin * vd;
        S.g(e, a, k, gd); S.isrc(e, a, k, id - gd * vd);
        return id;
      },
    };
    return S;
  }

  // Shockley diode current and its slope. Past 100 nVt (far above any real working point) the exponential is continued as a straight line
  // so that a wild Newton guess cannot overflow.
  function diode(vd, Is, nVt) {
    const XMAX = 100, u = vd / nVt;
    if (u > XMAX) { const ex = Math.exp(XMAX); return { i: Is * (ex * (1 + u - XMAX) - 1), g: Is * ex / nVt }; }
    const ex = Math.exp(u); return { i: Is * (ex - 1), g: Is * ex / nVt };
  }

  // Fill A and b for the present guess sys.x.
  function assemble(sys, S) {
    const { A, b, size, N } = sys;
    for (let i = 0; i < size; i++) { A[i].fill(0); } b.fill(0);
    S.limited = false;
    for (const e of sys.elements) e.card.stamp(S, e);
    for (let i = 0; i < N; i++) A[i][i] += sys.gmin;          // gmin on every node
    for (const g of sys.anchors) if (g) A[g - 1][g - 1] += 1;   // reference for islands without GND
  }

  function converged(sys, xn) {
    const { x, N, size } = sys;
    for (let i = 0; i < size; i++) {
      const d = Math.abs(xn[i] - x[i]), m = Math.max(Math.abs(xn[i]), Math.abs(x[i]));
      if (!(d <= (i < N ? VNTOL : ABSTOL) + RELTOL * m)) return false;
    }
    return true;
  }

  // One Newton-Raphson solve at a given source scale. Updates sys.x on success.
  function newton(sys, S, maxIter) {
    const start = Float64Array.from(sys.x);
    for (let it = 0; it < maxIter; it++) {
      assemble(sys, S);
      const r = gauss(sys.A, sys.b, sys.size);
      if (r.singular) { sys.x.set(start); return { ok: false, singular: true, col: r.col, iterations: it + 1 }; }
      const xn = r.x;
      for (let i = 0; i < xn.length; i++) if (!Number.isFinite(xn[i])) { sys.x.set(start); return { ok: false, nan: true, iterations: it + 1 }; }
      const done = !sys.nonlinear || (!S.limited && it > 0 && converged(sys, xn));
      sys.x.set(xn);
      if (done) return { ok: true, iterations: it + 1 };
    }
    sys.x.set(start);
    return { ok: false, noConvergence: true, iterations: maxIter };
  }

  /* solve(sys, { dt, mode, world }) -> { ok, iterations, singular?, noConvergence?, what? }
   * mode 'tran' (default): capacitors and motors use dt and their stored state. mode 'dc': operating point. */
  function solve(sys, opts) {
    opts = opts || {};
    const S = sys.S || (sys.S = context(sys));
    S.dt = opts.dt || 1e-3; S.mode = opts.mode || 'tran'; S.world = opts.world || null; S.scale = 1;
    const maxIter = opts.maxIter || 150;
    let r = newton(sys, S, maxIter);
    if (r.ok || r.singular) return finish(sys, r);
    // Source stepping: start from zero and raise all sources slowly. Each answer is the guess for the next.
    const keep = Float64Array.from(sys.x), keepNr = sys.elements.map((e) => Object.assign({}, e.nr));
    sys.x.fill(0); sys.elements.forEach((e) => { e.nr = {}; });
    let total = r.iterations;
    for (let k = 1; k <= 20; k++) {
      S.scale = k / 20;
      r = newton(sys, S, maxIter); total += r.iterations;
      if (!r.ok) break;
    }
    S.scale = 1;
    if (!r.ok) { sys.x.set(keep); sys.elements.forEach((e, i) => { e.nr = keepNr[i]; }); }
    r.iterations = total; r.sourceStepping = true;
    return finish(sys, r);
  }

  function finish(sys, r) {
    if (r.singular) {
      // Say which unknown had no pivot: a branch (a voltage source) or a node.
      const col = r.col;
      if (col >= sys.N) {
        const e = sys.elements.find((q) => q.br.includes(col));
        r.what = e ? e.id : null;
      }
    }
    return r;
  }

  // Kirchhoff check at the present solution: the largest current error at any node (amps).
  // Only meaningful right after a converged solve, before the parts commit their new state.
  function residual(sys) {
    const S = sys.S || (sys.S = context(sys));
    const keepNr = sys.elements.map((e) => Object.assign({}, e.nr));
    assemble(sys, S);
    sys.elements.forEach((e, i) => { e.nr = keepNr[i]; });
    let worst = 0;
    for (let i = 0; i < sys.N; i++) {
      let s = -sys.b[i]; const row = sys.A[i];
      for (let j = 0; j < sys.size; j++) s += row[j] * sys.x[j];
      worst = Math.max(worst, Math.abs(s));
    }
    return worst;
  }

  return { build, solve, residual, gauss, pnjlim, diode, context, VT, GMIN };
});
