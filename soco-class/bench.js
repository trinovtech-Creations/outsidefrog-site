/* What the big builds share: real parts standing together on the desk, wires between them, and programs made of code blocks.
   All numbers are millimetres in the classroom's directions [right, up, towards the viewer]. h: the builder of a piece, p: the lesson's part (both come from class.js) */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, V = C.V, K = (C.bench = {}), PI = Math.PI;

  /* ---------- breadboard: B = [x, z] of its middle ---------- */
  const TOP = (K.TOP = 9.25), ROW = { a: 13.97, b: 11.43, c: 8.89, d: 6.35, e: 3.81, f: -3.81, g: -6.35, h: -8.89, i: -11.43, j: -13.97 }, RAIL = { back2: 26.94, back1: 24.4, front1: -24.4, front2: -26.94 };
  K.hole = (B, col, row) => [B[0] + (col - 32.5) * 2.54, TOP, B[1] - ROW[row]];
  K.rail = (B, line, i) => [B[0] + (-29 + 6 * Math.floor(i / 5) + (i % 5)) * 2.54, TOP, B[1] - RAIL[line]]; // i: 0 to 49, from the left
  /* a socket plug on one of the Controller's pins, the Controller stands at 0, 0: side 0 = near the viewer, 1 = middle, 2 = far; k = -2 to 2; low = the lower row */
  K.pin = (side, k, low, C0) => ({ at: [74 + (C0 ? C0[0] : 0), low ? 17.93 : 20.47, [21.9, -1.4, -21.4][side] + k * 2.54 + (C0 ? C0[1] : 0)], dir: [1, 0, 0], plug: 'jumper-f', fix: 1 });
  /* the hole of a rail that is nearest to x */
  K.near = (B, line, x) => { let best = 0, d = 1e9; for (let i = 0; i < 50; i++) { const e = Math.abs(K.rail(B, line, i)[0] - x); if (e < d) { d = e; best = i; } } return K.rail(B, line, best); };

  /* ---------- wires ----------
     an end is { at, dir, plug }: dir = where the wire leaves to. plug: 'jumper' (a pin, stands in a hole), 'jumper-f' (a socket on a pin), or nothing */
  const lean = (d, k) => V(...d).add(V(Math.sin(k * 7.3) * 0.09, 0, Math.cos(k * 5.1) * 0.09)).normalize(); let nth = 0;
  const tube = (h, pts, r, c, m, n, k) => h.put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((q) => V(...q)), false, 'catmullrom', 0.5), n, r, k, false), c, 0, 0, 0, { m });
  K.up = (at, plug) => ({ at, dir: [0, 1, 0], plug: plug === undefined ? 'jumper' : plug });
  K.wire = (h, p, a, b, c, o) => {
    o = o || {}; const end = (e) => { const d = e.plug && !e.fix ? lean(e.dir, ++nth) : V(...e.dir).normalize(), at = V(...e.at); if (!e.plug) return [at, d]; p.add(h, e.plug, e.at, { q: new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d) }); return [at.addScaledVector(d, 14), d]; };
    const [A, da] = end(a), [B, db] = end(b), L = A.distanceTo(B), k = o.k || Math.max(12, Math.min(60, L * 0.42)), bow = new T.CubicBezierCurve3(A, A.clone().addScaledVector(da, k), B.clone().addScaledVector(db, k), B), side = V(...(o.side || [0, 0, 0])), P = [A.clone().addScaledVector(da, -3)];
    for (let i = 0; i <= 14; i++) { const t = i / 14, q = bow.getPoint(t); q.addScaledVector(side, Math.sin(PI * t)); q.y = Math.max(q.y, 0.8); P.push(q); } P.push(B.clone().addScaledVector(db, -3)); const pts = P.map((q) => q.toArray());
    tube(h, pts, (o.d || 1.3) / 2, c, 'plastic', 44, 8); return { pts };
  };
  /* a cable that lies on the desk: way = points between the two plugs. An end: { at: where it goes into the wall, dir: where the cable leaves to }, with bare: no plug, at = where the cable itself begins */
  K.cable = (h, p, a, b, way, o) => {
    o = o || {}; const end = (e) => { const d = V(...e.dir).normalize(), at = V(...e.at); if (e.bare) return [at, d]; p.add(h, 'usb-cable', e.at, { q: new T.Quaternion().setFromUnitVectors(V(0, 0, -1), d) }); return [at.addScaledVector(d, 28), d]; }, [A, da] = end(a), [B, db] = end(b);
    const pts = [A.clone().addScaledVector(da, -4), A, A.clone().addScaledVector(da, 9), ...way.map((q) => V(...q)), B.clone().addScaledVector(db, 9), B, B.clone().addScaledVector(db, -4)].map((q) => q.toArray()); tube(h, pts, (o.d || 3.4) / 2, o.c || '#eceae4', 'plastic', 80, 10); return { pts };
  };

  /* a flat cable (white, with blue ends) along the points: w wide; side = the direction across it at the start and at the end */
  let ribbon = null, flex = null;
  // o: { flex: 1 = orange film instead of white plastic, w2: its width at the far end }
  K.ribbon = (h, points, w, side, side2, o = {}) => {
    if (o.flex && !flex) { flex = C.canvas(64, 512, (x) => { x.fillStyle = '#c9762c'; x.fillRect(0, 0, 64, 512); x.fillStyle = '#e09a4c'; for (let i = 0; i < 14; i++) x.fillRect(5 + i * 3.95, 0, 1.9, 512); x.fillStyle = '#e9c46a'; for (let i = 0; i < 14; i++) x.fillRect(4.4 + i * 3.95, 492, 2.8, 20); }); flex.userData = { keep: 1 }; }
    if (!o.flex && !ribbon) { ribbon = C.canvas(64, 512, (x) => { x.fillStyle = '#f0efea'; x.fillRect(0, 0, 64, 512); x.fillStyle = '#c3c4c4'; for (let i = 0; i < 20; i++) x.fillRect(4 + i * 2.85, 0, 1.3, 512); x.fillStyle = '#2f62c8'; x.fillRect(0, 0, 64, 34); x.fillRect(0, 478, 64, 34); }); ribbon.userData = { keep: 1 }; }
    const cu = new T.CatmullRomCurve3(points.map((q) => V(...q)), false, 'catmullrom', 0.5), n = 60, a = V(...side), b = V(...(side2 || side)), P = [], N = [], U = [], I = [], s = V(), t = V(), m = V(), c = V();
    for (let i = 0; i <= n; i++) { const k = i / n; cu.getPointAt(k, c); cu.getTangentAt(k, t); s.lerpVectors(a, b, k); s.addScaledVector(t, -s.dot(t)).normalize(); m.crossVectors(s, t).normalize(); const ww = o.w2 ? w + (o.w2 - w) * T.MathUtils.smoothstep(k, 0.84, 0.9) : w; [-1, 1].forEach((e, j) => { P.push(c.x + (s.x * e * ww) / 2, c.y + (s.y * e * ww) / 2, c.z + (s.z * e * ww) / 2); N.push(m.x, m.y, m.z); U.push(j, k); }); if (i < n) { const q = i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return h.put(g, '#ffffff', 0, 0, 0, { map: o.flex ? flex : ribbon, two: true, m: 'plastic' });
  };

  /* ---------- the Controller's own screen ---------- */
  K.screen = (hd) => { const s = hd.screen(480, 360); return { draw: s.draw, show(a, b, o) { s.draw((x, W, H) => { o = o || {}; x.fillStyle = '#101916'; x.fillRect(0, 0, W, H); x.fillStyle = '#223b30'; x.fillRect(0, 0, W, 58); x.fillStyle = '#8ae4bb'; x.font = '700 32px Inter, Verdana, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('SoCo', 22, 31); if (o.run) { x.beginPath(); x.moveTo(W - 46, 14); x.lineTo(W - 18, 30); x.lineTo(W - 46, 46); x.fill(); } x.textAlign = 'center'; x.fillStyle = '#edf6f2'; let f = 88; do { x.font = `700 ${f}px Inter, Verdana, sans-serif`; f -= 4; } while (x.measureText(a).width > W - 40 && f > 24); x.fillText(a, W / 2, 178); if (b) { x.fillStyle = '#8ae4bb'; x.font = '600 38px Inter, Verdana, sans-serif'; x.fillText(b, W / 2, 278); } }); } }; };

  /* ---------- code blocks ---------- */
  const INK = '#33373d', RED = '#741f20', ICON = {
    START(x) { x.fillStyle = RED; x.beginPath(); x.moveTo(-2, -2.7); x.lineTo(2.9, 0); x.lineTo(-2, 2.7); x.fill(); }, END(x) { x.fillStyle = RED; x.fillRect(-2.4, -2.4, 4.8, 4.8); },
    WHILE(x) { x.lineWidth = 0.75; x.beginPath(); x.arc(0, 0, 2.4, -0.9, 3.9); x.stroke(); x.beginPath(); x.moveTo(-2.9, -0.4); x.lineTo(-0.2, -1.6); x.lineTo(-2.6, -3.1); x.fill(); }, SET(x) { x.lineWidth = 0.75; x.beginPath(); x.moveTo(0, 2.9); x.lineTo(0, -2.4); x.moveTo(-1.8, -0.8); x.lineTo(0, -2.7); x.lineTo(1.8, -0.8); x.stroke(); },
    WAIT(x) { x.lineWidth = 0.6; x.beginPath(); x.arc(0, 0.4, 2.5, 0, 7); x.stroke(); x.fillRect(-0.7, -3.3, 1.4, 0.8); x.beginPath(); x.moveTo(0, -1.3); x.lineTo(0, 0.5); x.lineTo(1.2, 1.2); x.stroke(); }, IF(x) { x.lineWidth = 0.7; x.beginPath(); x.moveTo(0, -2.9); x.lineTo(2.9, 0); x.lineTo(0, 2.9); x.lineTo(-2.9, 0); x.closePath(); x.stroke(); x.font = '700 3.6px Verdana, sans-serif'; x.fillText('?', 0, 0.15); },
    '{'(x) { x.fillStyle = '#1f466c'; x.font = '700 7px Verdana, sans-serif'; x.fillText('{', 0, 0); }, '}'(x) { x.fillStyle = '#574219'; x.font = '700 7px Verdana, sans-serif'; x.fillText('}', 0, 0); },
  };
  const label = (hd, w, full) => { const mm = full ? 22.3 : 20.5, H = full ? 223 : 205, s = hd.screen(1024, H), I = full ? [118, 111] : [102, 102], N = full ? [690, 111] : [717, 102]; s.draw((x) => { x.clearRect(0, 0, 1024, H); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineCap = 'round'; x.lineJoin = 'round'; [[I, 9, 9], [N, 28.4, 8.8]].forEach(([q, a, b], i) => { x.save(); x.translate(q[0], q[1]); x.scale(mm, mm); x.strokeStyle = '#70757e'; x.lineWidth = 0.22; x.strokeRect(-a / 2, -b / 2, a, b); x.fillStyle = x.strokeStyle = INK; if (!i) ICON[w](x); else { x.fillStyle = w === 'START' || w === 'END' ? RED : w === '{' ? '#1f466c' : w === '}' ? '#574219' : INK; x.font = `700 ${/[{}]/.test(w) ? 7 : 5.1}px "DejaVu Sans", Verdana, sans-serif`; x.fillText(w, 0, 0.1); } x.restore(); }); }); };
  const seen = new Map(), tile = (s, op) => { const id = s + (op ? '*' : ''); if (!seen.has(id)) { const t = C.canvas(256, 256, (x) => { x.scale(0.5, 0.5); x.translate(256, 256); x.textAlign = 'center'; x.textBaseline = 'middle'; const num = /^[0-9?]/.test(s), sz = op ? 361 : 465; if (op) x.rotate(-PI / 4); if (!s) { x.fillStyle = '#c9cbc5'; x.fillRect(-256, -256, 512, 512); return; } x.fillStyle = op ? '#336d6e' : num ? '#bfb7ae' : /^m?s$/.test(s) ? '#24395a' : '#1a5484'; C.rr(x, -sz / 2, -sz / 2, sz, sz, 42); x.fill(); if (num) { x.lineWidth = 6; x.strokeStyle = '#6f6c69'; x.stroke(); } if (op) x.rotate(PI / 4); x.fillStyle = num ? '#121316' : '#e9ebec'; if (s === '=') { x.fillRect(-63, -36, 127, 22); x.fillRect(-63, 13, 127, 22); } else { x.font = `700 ${(op ? 168 : 230) * (s.length > 2 ? 0.72 : s.length > 1 ? 0.92 : 1)}px "DejaVu Sans", Verdana, sans-serif`; x.fillText(s, 0, 10); } }); t.flipY = false; t.userData = { keep: 1 }; seen.set(id, t); } return seen.get(id); };
  /* one block with its word and its tiles; at: [right, up, front] of its middle on the ground */
  K.block = (h, p, w, t, at) => {
    const k = w === 'START' || w === 'END' ? 'block-bar' : w === '{' || w === '}' ? 'block-brace' : 'block', r = p.add(h, k, at); label(r.h.label, w, k === 'block'); if (k !== 'block' && w !== 'START') r.h.lamp.dye('#b3b7b1');
    if (k === 'block') for (let i = 0; i < 4; i++) { const s = (t || [])[i]; if (s == null) continue; const op = i === 1, q = p.add(h, op ? 'tile-op' : 'tile', [at[0] - 45 + i * 30, at[1] + 12.41, at[2] + 4.7]); q.h.face.own().mats.forEach((m) => { if (m.map) { m.map = tile(s, op); m.needsUpdate = true; } }); } return r;
  };
  /* lines: [word, tile, tile, tile, tile]; an empty place is '' (a blank tile) or null (an open pocket). at: [x, z] of the far left corner. Gives { rows, w, d, on(i) } */
  K.program = (h, p, lines, at) => {
    const kind = (w) => (w === 'START' || w === 'END' ? 'block-bar' : w === '{' || w === '}' ? 'block-brace' : 'block'), rows = []; let z = at[1], deep = 0, wide = 128;
    lines.forEach((L) => {
      const [w, ...t] = L, k = kind(w), d = k === 'block' ? 48 : 24.5; if (w === '}') deep--; const x = at[0] + (k === 'block-brace' ? deep * 40 + 84 : deep * 40 + 64), c = z + d / 2; if (w === '{') deep++; wide = Math.max(wide, x - at[0] + (k === 'block-brace' ? 84 : 64));
      const r = K.block(h, p, w, t, [x, 0, c]);
      rows.push({ w, r, x, z: c, d, wide: k === 'block-brace' ? 168 : 128 }); z += d;
    });
    // a line of light round the block that is working
    const glow = C.canvas(256, 128, (x) => { for (let i = 0; i < 9; i++) { x.strokeStyle = `rgba(255,176,32,${0.07 + i * 0.035})`; x.lineWidth = 20 - i * 2; C.rr(x, 14, 14, 228, 100, 10); x.stroke(); } x.strokeStyle = '#ffd98a'; x.lineWidth = 3; C.rr(x, 14, 14, 228, 100, 10); x.stroke(); }), m = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.userData.flat = 1; m.visible = false; m.renderOrder = 3; h.g.add(m);
    return { rows, w: wide, d: z - at[1], on(i) { rows.forEach((r, j) => r.r.h.lamp.light('#48ff6a', j === i ? 3 : 0)); const r = rows[i]; m.visible = !!r; if (r) { m.position.set(r.x, 15.4, r.z); m.scale.set(r.wide * 1.075, 1, r.d * 1.17); } } };
  };
})();
