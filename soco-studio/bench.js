/* SoCo Studio: the page. It joins the 3D desk (real kit models), legs and wires (wiring.js), the circuit engine, the block program, the projects and three kinds of input.
   One set of actions (A: point, grab, drag, drop, turn, zoom, next, run, cancel ...) is driven by the hand before the camera (gesture.js), by a mouse, and by fingers on the screen.
   Rule: nothing lights, turns or sounds unless the engine says so. Text that came from a link or from storage is never put in as HTML. */
(function () {
  'use strict';
  const T = THREE, M = window.SoCoModels, W = window.SoCoWiring, D = window.SoCoDesk, PRO = window.SoCoProjects, $ = (s) => document.querySelector(s), V = (x, y, z) => new T.Vector3(x, y, z);
  const MM = W.MM, TOP = W.TOP, query = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), c01 = (v) => clamp(v, 0, 1);
  const KIT = [['led', 'LED'], ['resistor', 'Resistor'], ['button', 'Button'], ['buzzer', 'Buzzer'], ['motor', 'Motor'], ['lightsensor', 'Light'], ['distance', 'Distance']];
  const LESSON = { led: 'led', resistor: 'resistor', button: 'button', buzzer: 'buzzer', motor: 'motor', lightsensor: 'light', distance: 'distance', soco: 'controller', breadboard: 'breadboard' };
  const DYE = { red: '#ff2a18', yellow: '#ffc21a', green: '#18c24a', blue: '#2a62ff', white: '#eef2f6' }, BAND = { black: '#17171a', brown: '#5a2c12', red: '#c41d1a', orange: '#ee6a12', yellow: '#f2c414', green: '#1d7a3a', blue: '#2450b4', violet: '#6a35a0', grey: '#85888c', white: '#f0efe9', gold: '#b88a2e' };
  const el = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const k in attrs || {}) { if (k === 'class') e.className = attrs[k]; else if (k === 'on') e.onclick = attrs[k]; else if (attrs[k] !== undefined && attrs[k] !== null && attrs[k] !== false) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]); } e.append(...kids.filter((k) => k !== null && k !== undefined && k !== false)); return e; };
  const PATH = { close: 'M6 6l12 12M18 6 6 18', turn: 'M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6', bin: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', info: 'M12 11v6M12 7.5v.01M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z', fold: 'M6 15l6-6 6 6', open: 'M6 9l6 6 6-6' };
  const icon = (n) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', PATH[n]); s.append(p); return s; };
  const memo = { get(k, d) { try { const v = JSON.parse(localStorage.getItem('soco-studio-' + k)); return v === null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('soco-studio-' + k, JSON.stringify(v)); return true; } catch (e) { return false; } } };

  /* ================= the stage ================= */
  M.base = '../soco-class/';
  const weak = matchMedia('(max-width: 900px), (pointer: coarse)').matches, small = weak;   // phones and tablets get the light models: 1 MB in place of 7
  let ST, lost = false;
  const noStart = (t) => { const L = $('#load'); L.hidden = false; L.replaceChildren(el('div', {}, el('p', {}, t), el('button', { type: 'button', on: () => location.reload() }, 'Try again'))); };
  try { ST = window.SoCoStage($('#cv'), { base: '../soco-class/', dark: true, level: query.has('q') ? clamp(+query.get('q') || 0, 0, 2) : weak ? 1 : 2 }); }
  catch (e) { $('#load').textContent = 'This browser could not start 3D graphics. Please try another browser or device.'; return; }
  const { R, scene: S, cam } = ST, cv = $('#cv'); ST.scale(MM, true); ST.span(V(-3, 0, -1.5), 12);
  R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true;
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; save.now(); noStart('The 3D picture stopped. Your board is kept.'); });
  const marks = window.SoCoMarks(S, MM, TOP);
  let dirty = true; const draw = () => { dirty = true; }, moved = () => { dirty = true; R.shadowMap.needsUpdate = true; };

  /* ---------- the camera circles a point of the desk. free: the part of the window that no panel covers ---------- */
  const view = { yaw: 0, pitch: 0.95, dist: 15, at: V(0, 0.4, 0) }, goal = { ...view, at: view.at.clone() }, free = { x: 0, y: 0, w: innerWidth, h: innerHeight };
  let vi = 0, mine = false, back = false;   // mine: the child has moved the camera, so a panel that opens leaves it alone   // back: the Controller stands behind the board (upright screens), otherwise at its left
  const FOV = 32, tanV = () => Math.tan((FOV * Math.PI) / 360), pxPerMm = () => ((free.h / 2) / (tanV() * view.dist)) * MM;
  const motors = () => [...W.parts.values()].filter((p) => p.type === 'motor');
  function boxes() {
    const far = back ? [-88, 88, -222, 32] : [-286, 88, -46, 46], near = back ? [-86, 6, -64, 32] : [-134, 86, -36, 34], pins = back ? [-84, 2, -66, -28] : [-130, -84, -36, 36]; motors().forEach((p) => { [far, near].forEach((b) => { b[0] = Math.min(b[0], p.at[0] - 26); b[1] = Math.max(b[1], p.at[0] + 30); b[2] = Math.min(b[2], p.at[1] - 24); b[3] = Math.max(b[3], p.at[1] + 24); }); });
    return { far, near, pins, board: [-86, 86, -32, 32], left: [-84, 0, -32, 32], right: [0, 84, -32, 32] };
  }
  const VIEWS = () => { const b = boxes(), L = [{ name: 'The board and the pins', box: b.near, yaw: 0, pitch: 1.02 }, { name: 'Everything', box: b.far, yaw: 0, pitch: 0.95 }, { name: 'From above', box: back ? b.near : b.near, yaw: 0, pitch: 1.5 }, { name: 'The pins of the Controller', box: b.pins, yaw: 0, pitch: 1.1 }]; if (back) L.push({ name: 'The whole board', box: b.board, yaw: 0, pitch: 1.1 }, { name: 'The right half', box: b.right, yaw: 0, pitch: 1.1 }); L.push({ name: 'From the left', box: b.board, yaw: -0.8, pitch: 0.6 }, { name: 'From the right', box: b.board, yaw: 0.8, pitch: 0.6 }); return L; };
  const clampView = (v) => { v.pitch = clamp(v.pitch, 0.15, 1.52); v.dist = clamp(v.dist, 2, 46); v.at.x = clamp(v.at.x, -15, 11); v.at.z = clamp(v.at.z, -11, 6); };
  /* how far away the camera must be so that this box fits into the free part of the window */
  function fit([x0, x1, z0, z1], yaw, pitch) {
    const at = V(((x0 + x1) / 2) * MM, 0.4, ((z0 + z1) / 2) * MM), to = V(Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw)), rt = V(Math.cos(yaw), 0, -Math.sin(yaw)), up = to.clone().cross(rt), tv = tanV() * 0.96, th = ((tanV() * free.w) / free.h) * 0.96; let d = 2;
    for (const x of [x0, x1]) for (const z of [z0, z1]) for (const y of [0, 22]) { const r = V(x * MM, y * MM, z * MM).sub(at), f = r.dot(to); d = Math.max(d, Math.abs(r.dot(rt)) / th + f, Math.abs(r.dot(up)) / tv + f); } return { at, dist: d };
  }
  function setView(i, quiet, now) { const L = VIEWS(); vi = ((i % L.length) + L.length) % L.length; mine = false; const v = L[vi], f = fit(v.box, v.yaw, v.pitch); goal.yaw = v.yaw; goal.pitch = v.pitch; goal.dist = f.dist; goal.at.copy(f.at); clampView(goal); if (now) { Object.assign(view, { yaw: goal.yaw, pitch: goal.pitch, dist: goal.dist }); view.at.copy(goal.at); } if (!quiet) flash(v.name); draw(); }
  function placeCam(dt) {
    const k = 1 - Math.exp(-dt * 9), e = Math.abs(goal.yaw - view.yaw) + Math.abs(goal.pitch - view.pitch) + Math.abs(goal.dist - view.dist) * 0.1 + goal.at.distanceTo(view.at) * 0.3, go = e > 1e-4;
    if (go) { const q = e < 1e-3 ? 1 : k; view.yaw += (goal.yaw - view.yaw) * q; view.pitch += (goal.pitch - view.pitch) * q; view.dist += (goal.dist - view.dist) * q; view.at.lerp(goal.at, q); }
    const c = Math.cos(view.pitch), d = view.dist; cam.position.set(view.at.x + d * c * Math.sin(view.yaw), view.at.y + d * Math.sin(view.pitch), view.at.z + d * c * Math.cos(view.yaw)); cam.lookAt(view.at); cam.updateMatrixWorld(); return go;
  }
  const lens = (x, y, w, h) => { cam.fov = FOV; cam.aspect = free.w / free.h; cam.setViewOffset(free.w, free.h, x, y, w, h); };
  const wholeLens = () => lens(-free.x, -free.y, innerWidth, innerHeight);

  /* ================= what lies on the desk ================= */
  const props = new Map(), meshes = new Map(), live = D.live(W, props), src = {}, strips = new Map(); W.holes.forEach((h) => { if (!strips.has(h.strip)) strips.set(h.strip, []); strips.get(h.strip).push(h); });
  let program = null, tool = 'move', wireColour = 'red', sel = null, project = null, last = {};   // last: the settings chosen last for a kind of part
  const homes = (i) => (back ? [[46, -72], [46, -128], [46, -184], [-130, -72]] : [[124, -14], [124, 40], [184, -14], [184, 40]])[i % 4];

  function make(type) {
    const m = W.mesh(type, src[type]), H = m.t.handles; m.type = type; m.g.userData.type = type;
    m.g.updateMatrixWorld(true); m.box = new T.Box3().setFromObject(m.g); if (!W.PARTS[type].free) m.box.min.y = 0; m.box.min.y = Math.max(0, m.box.min.y);
    if (type === 'led') { m.lamp = H['Coloured dome'].lamp; m.chip = H['Light chip'].chip; m.halo = marks.halo(m.g, 14); }
    if (type === 'resistor') m.rings = [1, 2, 3, 4].map((i) => H['Coat with stripes']['ring' + i]);
    if (type === 'motor') m.spin = [H.Fan.fan, H['Spinning coil'].rotor];
    if (type === 'button') m.cap = H['Button top'].cap;
    if (type === 'lightsensor') m.lamps = [H['Two small lights']['lamp-power'], H['Two small lights']['lamp-signal']];
    if (type === 'soco') Object.values(H).forEach((q) => Object.keys(q).forEach((n) => { if (/^(lamp-|power$|charge$|run$|error$)/.test(n)) q[n].light('#000', 0); }));   // its lamps say nothing that the engine knows
    return m;
  }
  /* the colours that belong to the settings. The stripes of a resistor are the real code of its value (worked out by the engine) */
  function look(m, p) {
    if (m.type === 'led') { const c = DYE[p.color]; m.lamp.dye(c); m.lamp.mats.forEach((q) => { if (q.attenuationColor) q.attenuationColor.set(c); }); m.chip.light('#000', 0); }
    if (m.type === 'resistor') SoCoCircuit.bands(p.ohms).forEach((b, i) => m.rings[i].dye(BAND[b]));
    m.key = null; draw();
  }
  function char(m) {   // burnt: dark, and it stays so until a new part is put in
    m.burnt = true; if (m.type === 'led') { m.lamp.dye('#2b211e'); m.lamp.light('#000', 0); m.lamp.mats.forEach((q) => { if (q.attenuationColor) q.attenuationColor.set('#241a17'); }); m.chip.light('#000', 0); m.halo.set('#000', 0); }
    else m.t.whole['Coat with stripes'].colour('#1d1917'); draw();
  }
  function heal(id) { const m = meshes.get(id), p = W.parts.get(id); drop3D(id); live.renew(id); if (m && p) add3D(id); }
  function add3D(id) { const p = W.parts.get(id), m = make(p.type); meshes.set(id, m); W.pose(m.g, p); if (p.span || p.type === 'resistor') W.pose(m.g, { ...p, span: spanMm(p) }); S.add(m.g); look(m, props.get(id)); if (live.burnt.has(id)) char(m); moved(); return m; }
  function newOne(id) { heal(id); changed(); item(); cards(); flash('A new one'); }
  const spanMm = (p) => { const a = W.hole(p.legs.a), b = W.hole(p.legs.b); return a && b ? Math.hypot(a.x - b.x, a.z - b.z) : 0; };
  function drop3D(id) { const m = meshes.get(id); if (!m) return; if (m.halo) m.halo.free(); marks.sound(id, null); W.dispose(m.g); meshes.delete(id); moved(); }
  const wireUp = (a, b, c) => (a && b ? W.createWire(S, a, b, c) : { ok: false, why: '' });

  /* the Controller and its signs: the names are those the engine uses for these very pins */
  const signAt = new Map();
  function signs() {
    const list = []; signAt.clear();
    const E = SoCoWiring.PARTS.soco.order.map((n) => W.end(n)), k = back ? 0 : 2; E.sort((a, b) => a.at[k] - b.at[k] || b.at[1] - a.at[1]); const mid = E.reduce((s, e) => s + e.at[k], 0) / E.length;
    E.forEach((e, i) => { const s = mid + (i - (E.length - 1) / 2) * (back ? 4.95 : 3.3), far = i % 2, a = back ? [s, e.at[2] + 17 + far * 6.6] : [e.at[0] + 19 + far * 11, s], out = e.at.map((v, j) => v + e.dir[j] * 7), edge = back ? [s, 1, e.at[2] + 13.4] : [e.at[0] + 13, 1, s]; signAt.set(e.name, a); list.push({ name: e.name, at: a, path: back ? [e.at, out, edge, [s, 1, a[1] - 2.3]] : [e.at, out, edge, [a[0] - 4.6, 1, s]] }); });
    motors().forEach((p) => ['a', 'b'].forEach((n) => { const e = W.end(p.id + '.' + n), d = e.dir, q = [e.at[0] + d[0] * 2 + Math.sign(d[0]) * 12, e.at[2] + Math.sign(d[2] || 1) * 11]; signAt.set(e.name, q); list.push({ name: n.toUpperCase(), at: q, path: [e.at, [q[0], 1, q[1]]] }); }));
    marks.signs(list); draw();
  }
  function arrange() {   // where the Controller and the motors stand, for this shape of window
    const now = innerWidth / innerHeight < 1.15, first = !meshes.has('soco'); if (now === back && !first) return false; back = now;
    const r = back ? W.placeFree('soco', -42, -142, 3, { id: 'soco' }) : W.placeFree('soco', -206, 0, 0, { id: 'soco' }); if (meshes.has('soco')) W.pose(meshes.get('soco').g, r);
    motors().forEach((p, i) => { const q = W.placeFree('motor', ...homes(i), p.turns, { id: p.id }); W.pose(meshes.get(p.id).g, q); }); signs(); moved(); return true;
  }

  /* ---------- changes, undo, keeping ---------- */
  const past = [], readDesk = (ids) => D.read(W, props, program, ids);
  function remember(whole) { past.push({ doc: readDesk(true), whole: !!whole, project: project && project.p.id, done: project && project.done }); if (past.length > 60) past.shift(); $('#bUndo').disabled = false; }
  /* makes the desk like the doc. Parts that are the same stay as they are (a burnt one stays burnt) */
  function setDesk(doc, whole) {
    cancel(true); select(null); [...W.wires.keys()].forEach((id) => W.removeWire(id)); const want = new Map(doc.parts.filter((p) => p.id).map((p) => [p.id, p])), same = (p, q) => p.type === q.type && p.turns === q.turns && (p.hole || null) === (q.hole || null) && (p.type !== 'resistor' || (p.span || 4) === q.span) && String(p.at || '') === String(q.at || p.at || '');
    for (const p of [...W.parts.values()]) { if (p.type === 'soco') continue; const q = want.get(p.id); if (q && same(p, q)) { want.delete(p.id); const o = D.settings(q.type, q); if (JSON.stringify(o) !== JSON.stringify(D.settings(p.type, props.get(p.id)))) { props.set(p.id, o); look(meshes.get(p.id), o); if (live.burnt.has(p.id)) char(meshes.get(p.id)); } } else { W.take(p.id); props.delete(p.id); drop3D(p.id); } }
    const ids = doc.parts.map((p) => p.id), fresh = doc.parts.filter((p) => !p.id || want.has(p.id)); let n = motors().length; const r = D.put(W, props, { parts: fresh, wires: [] }, wireUp, () => homes(n++)); fresh.forEach((p, i) => { ids[doc.parts.indexOf(p)] = r.ids[i]; }); r.ids.forEach((id) => id && add3D(id));
    const end = (e) => { const q = /^#(\d+)\.(\w)$/.exec(e); return q ? ids[+q[1]] && ids[+q[1]] + '.' + q[2] : e; }; doc.wires.forEach(([a, b, c]) => { const w = wireUp(end(a), end(b), c); if (!w.ok && w.why) r.lost.push(w.why); });
    if (whole) setProgram(doc.program); signs(); moved(); changed(); return r;
  }
  function undo() { const u = past.pop(); $('#bUndo').disabled = !past.length; if (!u) return; if (live.on && u.whole) stop(); setDesk(u.doc, u.whole); if (u.whole) { project = u.project ? { p: PRO.get(u.project), done: u.done } : null; coach(); } flash('One step back'); }
  const save = { t: 0, soon() { clearTimeout(save.t); save.t = setTimeout(save.now, 400); }, now() { clearTimeout(save.t); if (ready) memo.set('now', { doc: readDesk(), project: project ? project.p.id : null }); } };
  let ready = false, version = 0, fans = 0;   // fans: how many motors the view was made for
  /* after every change of the circuit */
  function changed() { version++; live.sync(); if (live.on) measureOn(); $('#bMute').hidden = !list('buzzer').length; sensors(); save.soon(); coachSoon(); draw(); if (ready && fans !== motors().length) { fans = motors().length; mine = false; setView(vi, true); } }
  const list = (type) => [...W.parts.values()].filter((p) => p.type === type);
  function setProgram(p) { program = D.cleanProgram(p); if (ed) ed.set(program || EMPTY); save.soon(); }
  const EMPTY = { version: 1, blocks: [{ type: 'START' }, { type: 'END' }] };

  /* ================= pointing at things. x, y: 0..1 of the window ================= */
  const ray = new T.Raycaster(), ndc = new T.Vector2(), tmp = V(), inv = new T.Matrix4(), lray = new T.Ray(), lbox = new T.Box3();
  const aim = (x, y) => { ndc.set(x * 2 - 1, -(y * 2 - 1)); ray.setFromCamera(ndc, cam); };
  const toPx = (x, y, z) => { tmp.set(x * MM, y * MM, z * MM).project(cam); return [((tmp.x + 1) / 2) * innerWidth, ((1 - tmp.y) / 2) * innerHeight]; };
  const desk = (x, y) => { aim(x, y); return W.deskPoint(ray); };
  /* the part under the pointer. more: mm that count round its box, because a finger covers a lot and a hand shakes */
  function partAt(x, y, more) {
    aim(x, y); let best = null, bd = 1e9; for (const [id, m] of meshes) { if (held && held.id === id) continue; inv.copy(m.g.matrixWorld).invert(); lray.copy(ray.ray).applyMatrix4(inv); lbox.copy(m.box); if (more) lbox.expandByScalar(more * MM); if (lray.intersectBox(lbox, tmp)) { const d = more ? lray.distanceSqToPoint(lbox.getCenter(V())) : tmp.distanceTo(lray.origin); if (d < bd) { bd = d; best = id; } } } depth = bd; return best;
  }
  const REACH = { mouse: 12, touch: 24, hand: 24 };
  /* the free hole, pin or motor tab near the pointer. A taken hole gives the nearest free one of the same strip: for the current that is the same place */
  function socketAt(x, y, how, any) {
    const X = x * innerWidth, Y = y * innerHeight, max = REACH[how] || 14; let best = null, d = max;
    for (const e of W.ends()) { const a = toPx(e.at[0] + e.dir[0] * 4, e.at[1] + e.dir[1] * 4, e.at[2] + e.dir[2] * 4), s = signAt.get(e.name); let k = Math.hypot(a[0] - X, a[1] - Y); if (s) { const b = toPx(s[0], 1, s[1]), w = (marks.sign.w / 2) * pxPerMm(), h = (marks.sign.h / 2) * pxPerMm(); k = Math.min(k, Math.hypot(Math.max(0, Math.abs(b[0] - X) - w), Math.max(0, Math.abs(b[1] - Y) - h))); } if (k < d) { d = k; best = e.name; } }
    const p = desk(x, y), h = p && W.nearest(p.x, p.z, Math.max(3, max / pxPerMm())); if (h) { const a = toPx(h.x, TOP, h.z), k = Math.hypot(a[0] - X, a[1] - Y); if (k < d + 0.5) best = any ? h.name : freeHole(h); } return best;
  }
  function freeHole(h) { if (!W.usedBy(h.name)) return h.name; const L = strips.get(h.strip).filter((q) => !W.usedBy(q.name)).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z)); return L.length ? L[0].name : h.name; }
  /* the wire nearest to the pointer within px, and how far from the camera it is there */
  function wireAt(x, y, px) { aim(x, y); const m = ((px / pxPerMm()) * MM) ** 2, a = V(), b = V(), on = V(); let best = null, d = m; for (const w of W.wires.values()) { if (draft && w === draft.w) continue; for (let i = 1; i < w.points.length; i++) { const e = ray.ray.distanceSqToSegment(a.copy(w.points[i - 1]).multiplyScalar(MM), b.copy(w.points[i]).multiplyScalar(MM), on); if (e < d) { d = e; best = { id: w.id, far: on.distanceTo(ray.ray.origin) }; } } } return best; }
  let depth = 0;   // how far away the part is that partAt found
  function what(x, y, how) {
    const mouse = how === 'mouse', id = partAt(x, y), at = depth, w = wireAt(x, y, mouse ? 6 : 9), thin = wireAt(x, y, 4);
    if (id && id !== 'soco' && !(thin && thin.far < at)) return { kind: 'part', id, exact: true }; if (w) return { kind: 'wire', id: w.id }; const wide = id || partAt(x, y, (mouse ? 4 : 11) / pxPerMm()); return wide ? { kind: 'part', id: wide, exact: !!id } : null;
  }

  /* while the power is on, a button near the pointer is what the child wants to press, also when a taller part stands in front of it */
  function capAt(x, y, how) { let best = null, d = how === 'mouse' ? 14 : 26; for (const p of list('button')) { const g = meshes.get(p.id).g.position, a = toPx(g.x / MM, g.y / MM + 5, g.z / MM), k = Math.hypot(a[0] - x * innerWidth, a[1] - y * innerHeight); if (k < Math.max(d, 4 * pxPerMm())) { d = k; best = p.id; } } return best; }

  /* ---------- the warm rim round the thing that is pointed at or chosen ---------- */
  const rims = new Map();
  function rim() { const want = new Map(); if (sel && sel.kind === 'part') want.set(sel.id, 0.9); if (hover) want.set(hover, 0.7); if (held && held.id) want.set(held.id, 1); for (const [id, m] of meshes) { const k = want.get(id) || 0; if ((rims.get(m) || 0) === k) continue; if (k) rims.set(m, k); else rims.delete(m); m.g.traverse((o) => { if (o.isMesh && o.material.userData.u) o.material.userData.u.uHot.value = k; }); draw(); } for (const w of W.wires.values()) w.glow(!!(sel && sel.kind === 'wire' && sel.id === w.id)); }

  /* ================= the actions, the same for every kind of input ================= */
  let held = null, hover = null, press = null, draft = null, pressed = null, loupe = null;
  const tell = (why) => { if (why) flash(D.words(W, why), 3600); };
  /* a part in the hand: { id (null: a new one), type, m, turns, span, spot (where it would go), off } */
  function lift(id, x, y) { const p = W.parts.get(id), q = desk(x, y); held = { id, type: p.type, m: meshes.get(id), turns: p.turns, span: p.span || 0, off: q ? [p.position.x / MM - q.x, p.position.z / MM - q.z] : [0, 0] }; remember(); select(null); live.lift(id); rim(); }
  function carry(x, y) {
    const q = desk(x, y); if (!q) return; const h = held, X = clamp(q.x + h.off[0], -300, 220), Z = clamp(q.z + h.off[1], -230, 110), on = Math.abs(X) < 82 && Math.abs(Z) < 34; h.over = on;
    if (h.type === 'motor') { h.spot = { ok: true, at: [X, Z] }; if (h.id) { W.pose(h.m.g, W.placeFree('motor', X, Z, h.turns, { id: h.id }), 6); signs(); } else h.m.g.position.set(X * MM, 6 * MM, Z * MM); moved(); return; }
    const r = on ? W.near(h.type, X, Z, h.turns, { id: h.id, span: h.span, maxMm: h.type === 'button' ? 9 : 4 }) : null; h.spot = r;
    if (r && r.ok) { W.pose(h.m.g, r, 8); marks.rings(Object.values(r.legs).map(W.hole)); const s = new Set(Object.values(r.legs).map((n) => W.hole(n).strip)), L = []; s.forEach((n) => L.push(...strips.get(n))); marks.dots(L.length > 60 ? [] : L); h.why = ''; }
    else { h.m.g.position.set(X * MM, (on ? TOP + 14 : 16) * MM, Z * MM); marks.dots([]); const n = on && W.nearest(X, Z, 4); marks.rings(n ? [n] : [], true); if (on && r.why !== h.why) { h.why = r.why; tell(r.why); } }
    $('#tray').classList.toggle('back', !on); moved();
  }
  function motorSpot(x, z, id) {   // a free place on the desk near this one: not on the board, the Controller or another motor
    const L = [back ? [-90, 6, -224, -32] : [-290, -90, -48, 48], [-88, 88, -33, 33]]; motors().forEach((p) => { if (p.id !== id) L.push([p.at[0] - 26, p.at[0] + 34, p.at[1] - 24, p.at[1] + 24]); }); const ok = (X, Z) => !L.some((b) => X + 26 > b[0] && X - 24 < b[1] && Z + 22 > b[2] && Z - 22 < b[3]);
    for (let r = 0; r < 260; r += 6) for (let a = 0; a < 6.28; a += r ? Math.min(1.5, 9 / r) : 7) { const X = x + r * Math.cos(a), Z = z + r * Math.sin(a); if (ok(X, Z) && Math.abs(X) < 290 && Z < 105 && Z > -226) return [X, Z]; } return homes(motors().length);
  }
  function putDown(overTray) {
    const h = held; held = null; loupe = null; marks.rings([]); marks.dots([]); $('#tray').classList.remove('back'); const name = W.PARTS[h.type].name; let id = h.id;
    const gone = () => { if (id) { W.take(id); props.delete(id); drop3D(id); flash(`${name}: back in the tray`); } else { W.dispose(h.m.g); if (h.m.halo) h.m.halo.free(); past.pop(); $('#bUndo').disabled = !past.length; } };
    if (h.type === 'motor') { if (overTray || !h.spot) gone(); else { const r = W.placeFree('motor', ...motorSpot(...h.spot.at, id), h.turns, id ? { id } : {}); id = r.id; } }
    else if (!h.spot || overTray) gone();
    else if (!h.spot.ok) { if (id) { const p = W.parts.get(id); W.pose(h.m.g, { ...p, span: h.type === 'resistor' ? spanMm(p) : 0 }); past.pop(); $('#bUndo').disabled = !past.length; } else gone(); tell(h.spot.why); }
    else { const r = W.place(h.type, h.spot.hole, h.spot.turns, { id: id || undefined, span: h.span }); if (r.ok) { id = r.id; if (r.hint) tell(r.hint); } else tell(r.why); }
    if (id && W.parts.has(id)) { if (!props.has(id)) { props.set(id, D.settings(h.type, { ...last[h.type] })); meshes.set(id, h.m); look(h.m, props.get(id)); } const p = W.parts.get(id); W.pose(h.m.g, h.type === 'resistor' ? { ...p, span: spanMm(p) } : p); }
    if (h.type === 'motor') signs(); rim(); moved(); changed(); return id;
  }
  /* a new part out of the tray: there is always another one */
  function room(type) { if (W.parts.size > D.LIMITS.parts) { flash('The desk is full. Take something away first.', 3000); return false; } if (type === 'motor' && motors().length >= D.LIMITS.motors) { flash('Four motors are enough for one desk.', 3000); return false; } return true; }
  function takeNew(type, x, y) { if (!src[type]) return false; if (held) putDown(); if (!room(type)) return false; cancelDraft(); remember(); select(null); const m = make(type); S.add(m.g); look(m, D.settings(type, last[type])); held = { id: null, type, m, turns: 0, span: type === 'resistor' ? 4 : 0, off: [0, 0], spot: null }; if (type === 'resistor') W.pose(m.g, W.check('resistor', 'd10', 0, { span: 4 }).ok ? W.check('resistor', 'd10', 0) : { position: m.g.position, quaternion: { x: 0, y: 0, z: 0, w: 1 }, span: 10.16 }); setTool('move'); press = { x, y, how: 'mouse', moved: true, fresh: true }; carry(x, y); return true; }
  /* tapped in the tray: the part goes to a good free place near the middle of the picture, where it joins nothing by accident */
  function autoPlace(type) {
    if (!room(type)) return; cancelDraft(); const used = new Set(); W.parts.forEach((p) => Object.values(p.legs).forEach((n) => { const h = W.hole(n); if (h) used.add(h.strip); })); W.wires.forEach((w) => [w.from, w.to].forEach((n) => { const h = W.hole(n); if (h) used.add(h.strip); }));
    let r; if (type === 'motor') { remember(); r = W.placeFree('motor', ...motorSpot(...homes(0), null), 0); }
    else { const row = { led: 'h', resistor: 'h', button: 'e', buzzer: 'h', lightsensor: 'c', distance: 'i' }[type], X = clamp(goal.at.x / MM, -60, 60), L = W.holes.filter((h) => h.row === row).map((h) => W.check(type, h.name, 0, {})).filter((q) => q.ok), mid = (q) => Math.abs(q.position.x / MM - X), clear = L.filter((q) => Object.values(q.legs).every((n) => !used.has(W.hole(n).strip))); const best = (clear.length ? clear : L).sort((a, b) => mid(a) - mid(b))[0]; if (!best) { flash('There is no room for it on the board.', 3000); return; } remember(); r = W.place(type, best.hole, 0, {}); }
    props.set(r.id, D.settings(type, last[type])); add3D(r.id); if (type === 'motor') signs(); changed(); select({ kind: 'part', id: r.id }); flash(type === 'motor' ? 'The motor stands on the desk' : `${W.PARTS[type].name} put on the board`);
  }

  /* ---------- a wire in the hand ---------- */
  const show = (n) => (n.includes('.') ? 'motor wire ' + n.slice(-1).toUpperCase() : D.holeWords(n).replace('-', '−'));
  function beginWire(from, colour, keep) { const e = W.end(from), w = e && W.createWire(S, from, { x: e.at[0] + 0.01, y: e.at[1] + 12, z: e.at[2] }, colour || wireColour); if (!w || !w.ok) { tell(w ? w.why : 'Begin at a hole.'); return false; } draft = { from, w, to: null, keep: keep || null }; marks.rings([ringOf(from)]); moved(); return true; }
  const ringOf = (n) => { const h = W.hole(n), e = h ? null : W.end(n); return h || { at: e.at.map((v, i) => v + e.dir[i] * 1.5), dir: e.dir }; };
  const sameStrip = (n) => { const h = W.hole(n); return h ? strips.get(h.strip) : []; };
  function moveWire(x, y, how) { const to = socketAt(x, y, how), p = desk(x, y), ok = to && to !== draft.from && W.checkWire(draft.from, to).ok; draft.to = to && to !== draft.from ? to : null; if (ok) W.updateWire(draft.w, { to }); else if (p) W.updateWire(draft.w, { to: { x: clamp(p.x, -320, 220), y: TOP + 14, z: clamp(p.z, -240, 120) } }); marks.rings([ringOf(draft.from), ...(draft.to ? [ringOf(draft.to)] : [])], draft.to && !ok); marks.dots(draft.to ? sameStrip(draft.to) : []); if (draft.to && draft.said !== draft.to) { draft.said = draft.to; flash(`${show(draft.from)} → ${show(draft.to)}`, 1500); } moved(); }
  function endWire(to) {
    const d = draft; if (!d) return; cancelDraft(); if (handy() && !d.keep) { const n = [d.from, to].map(String); d.w.colour = n.includes('GND') ? 'black' : n.some((q) => q === '5V' || q === '3V3') ? 'red' : ['yellow', 'blue', 'green'][W.wires.size % 3]; }   // the hand has no colour buttons if (!to || to === d.from) { if (d.keep) { remember(); past.pop(); changed(); flash('Wire taken off'); } return; }
    if (!d.keep) { if (W.wires.size >= D.LIMITS.wires) { flash('These are enough wires for one board.'); return; } remember(); } const w = W.createWire(S, d.from, to, d.w.colour); if (!w.ok) { if (d.keep) W.createWire(S, d.from, d.keep, d.w.colour); past.pop(); $('#bUndo').disabled = !past.length; tell(w.why); changed(); return; }
    if (w.hint) tell(w.hint); else flash(`${show(d.from)} and ${show(to)} are joined`); moved(); changed();
  }
  function cancelDraft() { if (!draft) return; W.removeWire(draft.w); draft = null; loupe = null; marks.rings([]); marks.dots([]); moved(); }
  /* take hold of one end of a wire that is there */
  function grabEnd(id, x, y) { const w = W.wires.get(id), X = x * innerWidth, Y = y * innerHeight, d = (n) => { const e = W.end(n), p = toPx(...e.at.map((v, i) => v + e.dir[i] * 5)); return Math.hypot(p[0] - X, p[1] - Y); }, a = d(w.from), b = d(w.to), stay = a < b ? w.to : w.from, off = a < b ? w.from : w.to, c = w.colour; remember(); select(null); W.removeWire(w); live.sync(); beginWire(stay, c, off); }

  const fingerUp = (p, y) => (p.how === 'touch' && p.moved ? y - Math.min(52, p.far || 0) / innerHeight : y);   // the finger must not hide the place: the part hangs a little above it
  const A = {
    point(x, y, how) { how = how || 'hand'; if (press) return; if (tool === 'wire' || tool === 'meter') { if (draft) { moveWire(x, y, how); return; } const n = socketAt(x, y, how, tool === 'meter'); marks.rings(n ? [ringOf(n)] : []); marks.dots(n ? sameStrip(n) : []); draw(); return; } const w = what(x, y, how), id = w && w.kind === 'part' ? w.id : null; if (id !== hover) { hover = id; rim(); cv.style.cursor = id && id !== 'soco' ? 'grab' : ''; } },
    /* true: something is in the hand now (a part, a wire, the cap of a button) */
    grab(x, y, how) {
      how = how || 'hand'; press = { x, y, how, moved: false, what: null }; if (held) putDown();
      if (tool === 'wire') { const n = socketAt(x, y, how); if (n || draft) { press.what = n ? { kind: 'socket', id: n } : null; if (n) { marks.rings([ringOf(n), ...(draft ? [ringOf(draft.from)] : [])]); marks.dots(sameStrip(n)); loupe = [x, y]; draw(); } return !!n; } }
      const w = tool === 'meter' ? null : what(x, y, how); press.what = w; const cap = live.on && tool === 'move' && capAt(x, y, how); if (cap) { press.what = { kind: 'part', id: cap }; pushCap(cap, true); return true; } if (!w) return false; if (w.id === 'soco' || (tool === 'wire' && w.kind === 'part')) return false; if (w.kind === 'part') { hover = w.id; rim(); } return true;
    },
    drag(x, y) {
      const p = press; if (!p || pressed) return; const far = Math.hypot((x - p.x) * innerWidth, (y - p.y) * innerHeight); p.far = Math.max(p.far || 0, far);
      if (!p.moved) { if (far < { mouse: 4, touch: 9, hand: 20 }[p.how]) return; p.moved = true; const w = p.what; if (!w) return; if (w.kind === 'part') lift(w.id, p.x, p.y); else if (w.kind === 'wire') grabEnd(w.id, p.x, p.y); else if (!draft && !beginWire(w.id)) { press.what = null; return; } }
      const Y = fingerUp(p, y); if (held) carry(x, Y); else if (draft) moveWire(x, Y, p.how); loupe = (held && held.type !== 'motor' && held.over) || draft ? [x, Y] : null;
    },
    /* let go. tray: over the tray, so the part goes back */
    drop(tray) {
      const p = press; press = null; loupe = null; if (pressed) { pushCap(pressed, false); return; } if (held) { putDown(tray); return; } if (!p) return;
      if (draft && (p.moved || !p.what)) { endWire(draft.to); return; } if (!p.moved) A.tap(p.x, p.y, p.how, p.what); draw();
    },
    /* a short touch without moving */
    tap(x, y, how, w) {
      how = how || 'hand'; w = w || what(x, y, how);
      if (tool === 'meter') { const q = what(x, y, how), n = socketAt(x, y, how, true), on = q && q.id !== 'soco' ? q : null; if (on && on.exact && !(n && !W.hole(n))) probe({ part: on.id }); else if (n) probe({ hole: n }); else if (on) probe({ part: on.id }); return; }
      if (tool === 'wire') { if (w && w.kind === 'socket') { if (draft) endWire(w.id); else if (beginWire(w.id)) flash(`From ${show(w.id)}. Now tap the other end.`, 4000); return; } if (draft) { cancelDraft(); flash('No wire'); return; } }
      select(w && (w.kind === 'part' || w.kind === 'wire') ? w : null);
    },
    turn(dx, dy) { mine = true; goal.yaw -= dx * 5; goal.pitch += dy * 4; clampView(goal); draw(); },
    /* nearer or further; the place under x, y stays where it is */
    zoom(f, x, y) { if (!(f > 0) || !isFinite(f)) return; mine = true; const d = goal.dist; goal.dist /= f; clampView(goal); const p = x === undefined ? null : desk(x, y), k = 1 - goal.dist / d; if (p && k > -2) { goal.at.x += (clamp(p.x, -260, 200) * MM - goal.at.x) * k; goal.at.z += (clamp(p.z, -220, 90) * MM - goal.at.z) * k; clampView(goal); } draw(); },
    pan(x0, y0, x1, y1) { const a = desk(x0, y0), b = desk(x1, y1); if (!a || !b) return; mine = true; goal.at.x += clamp(a.x - b.x, -80, 80) * MM; goal.at.z += clamp(a.z - b.z, -80, 80) * MM; clampView(goal); draw(); },
    next(d) { setView(vi + d); },
    run() { if (live.on) stop(); else start(); },
    /* the fist: stops what is going on, and never takes the child's work away */
    cancel() { if (!$('#ask').hidden) { closeAsk(); return; } if (held || draft || press) { cancel(); flash('Cancelled'); return; } if (tool !== 'move') { setTool('move'); flash('Tool put away'); return; } if (live.on) { stop(); return; } if (panel) { openPanel(null); return; } if (sel) { select(null); return; } flash('Nothing to stop'); },
    reset() { askClear(); }, undo,
  };
  function cancel(quiet) { if (pressed) pushCap(pressed, false); if (held) { const h = held; if (h.id) { const u = past.pop(); held = null; marks.rings([]); marks.dots([]); $('#tray').classList.remove('back'); const q = u.doc.parts.find((p) => p.id === h.id); if (h.type === 'motor') { W.pose(h.m.g, W.placeFree('motor', ...q.at, q.turns, { id: h.id })); signs(); } else { const p = W.parts.get(h.id); W.pose(h.m.g, h.type === 'resistor' ? { ...p, span: spanMm(p) } : p); } live.sync(); rim(); moved(); } else { h.spot = null; putDown(true); } } if (draft) { const d = draft; cancelDraft(); if (d.keep) { W.createWire(S, d.from, d.keep, d.w.colour); past.pop(); changed(); } } press = null; loupe = null; $('#bUndo').disabled = !past.length; if (!quiet) draw(); }
  function turnPart(id) { const p = W.parts.get(id), n = W.PARTS[p.type].name; if (p.type === 'motor') { remember(); W.pose(meshes.get(id).g, W.placeFree('motor', ...p.at, p.turns + 1, { id })); signs(); moved(); changed(); return; } let first = null; for (let k = 1; k < 4; k++) { const r = W.near(p.type, p.position.x / MM, p.position.z / MM, p.turns + k, { id, span: p.span, maxMm: 9 }); if (!r.ok) { first = first || r; continue; } const st = Object.values(r.legs).map((q) => W.hole(q).strip); if (p.type !== 'button' && new Set(st).size < 2) { first = first || { why: `There is no room to turn the ${n}.` }; continue; }   // both legs in one strip: that is never what a child wants
      remember(); W.place(p.type, r.hole, r.turns, { id, span: p.span }); const q = W.parts.get(id); W.pose(meshes.get(id).g, p.type === 'resistor' ? { ...q, span: spanMm(q) } : q); moved(); changed(); if (r.hint) tell(r.hint); return; } tell(first ? first.why : `There is no room to turn the ${n}.`); }
  function removeSel() { if (!sel) return; remember(); const s = sel; select(null); if (s.kind === 'wire') { W.removeWire(s.id); flash('Wire taken off'); } else { flash(`${W.PARTS[W.parts.get(s.id).type].name} taken off`); W.take(s.id); props.delete(s.id); drop3D(s.id); signs(); } moved(); changed(); }
  function setProp(id, o) { remember(); const p = Object.assign(props.get(id), o), type = W.parts.get(id).type; last[type] = { ...last[type], ...o }; const m = meshes.get(id); look(m, p); if (live.burnt.has(id)) char(m); live.set(id, p); changed(); item(); }
  function setSpan(id, n) { const p = W.parts.get(id), r = W.near('resistor', p.position.x / MM, p.position.z / MM, p.turns, { id, span: n, maxMm: 7 }); if (!r.ok) { tell(r.why); return; } remember(); W.place('resistor', r.hole, r.turns, { id, span: n }); const q = W.parts.get(id); W.pose(meshes.get(id).g, { ...q, span: spanMm(q) }); moved(); changed(); item(); }
  function pushCap(id, on) { pressed = on ? id : null; const p = props.get(id); if (!p) return; p.pressed = on; live.set(id, p); const m = meshes.get(id); if (m) m.cap.move(0, on ? -0.28 : 0, 0); moved(); if (on) sound.unlock(); }

  /* ================= Run ================= */
  let acc = 0, cardT = 0, prevPins = '';
  function start() {
    if (held) putDown(); sound.unlock(); if (W.parts.size < 2 && !W.wires.size) { flash('Put a part on the board first', 2600); return; } for (const p of props.values()) delete p.pressed;
    live.start(program); acc = 0; cardT = 0; measureOn(); $('#bRun').classList.add('on'); $('#bRun span').textContent = 'Stop'; paint(live.result); cards(); sensors(); item(); coachSoon(); flash('Power on');
  }
  function stop() { if (pressed) pushCap(pressed, false); live.stop(); $('#bRun').classList.remove('on'); $('#bRun span').textContent = 'Run'; if (ed) ed.highlight(null); paint(null); cards(); sensors(); item(); meterText(); ST.dim(1); dimmed = 1; flash('Power off'); coachSoon(); draw(); }
  let dimmed = 1;
  /* the picture of what the engine worked out. Nothing else may light, turn or sound */
  function paint(r) {
    let beep = false; const lit = [];
    for (const [id, m] of meshes) {
      const s = r && r.parts[id];
      if (s && s.burnt && !m.burnt) { char(m); marks.puff(m.g.position.clone().add(V(0, 15 * MM, 0))); if (sel && sel.id === id) item(); }
      if (m.type === 'led' && !m.burnt) { const k = s ? Math.round(s.glow * 50) / 50 : 0, css = s ? s.css : '#000'; if (m.key !== k) { m.key = k; m.lamp.light(css, k * 2.2); m.chip.light(css, k * 5); m.halo.set(css, k); draw(); } if (k > 0) lit.push([k, m, css]); }
      if (m.type === 'motor') m.speed = s ? s.speed * (s.dir === 'backward' ? -1 : 1) : 0;
      if (m.type === 'buzzer') { const on = !!(s && s.on); if (on !== !!m.key) { m.key = on; marks.sound(id, on ? m.g.position : null); draw(); } beep = beep || on; }
      if (m.type === 'lightsensor') { const k = s ? (s.power ? 1 : 0) + (s.power && s.bright ? 2 : 0) : 0; if (k !== m.key) { m.key = k; m.lamps[0].light('#ff2a1c', k & 1 ? 1.8 : 0); m.lamps[1].light('#22ff5a', k & 2 ? 2.4 : 0); draw(); } }
    }
    lit.sort((a, b) => b[0] - a[0]); ST.spots.forEach((l, i) => { const q = lit[i], k = q ? q[0] * 3.2 : 0; if (Math.abs(l.intensity - k) > 0.02 || q) { if (q) { l.position.copy(q[1].g.position); l.position.y += 1; l.color.set(q[2]); } if (Math.abs(l.intensity - k) > 0.02) draw(); l.intensity = k; } });
    sound.set(beep); const ls = r ? list('lightsensor')[0] : null, dim = ls ? 0.35 + 0.65 * Math.min(1, props.get(ls.id).light / 0.8) : 1; if (Math.abs(dim - dimmed) > 0.01) { dimmed = dim; ST.dim(dim); draw(); }
  }
  function tickSim(dt) {
    acc += Math.min(dt, 0.1); if (acc < 1 / 30) return; const r = live.step(acc); acc = 0; paint(r); const run = live.run; if (ed && panel === 'program') ed.highlight(run && !run.finished ? run.blockId : null);
    if (run && run.finished && !live.told) { live.told = true; flash('The program is over. Press Stop, then Run to start again.', 3500); } if (!run || !run.finished) live.told = false;
    cardT -= dt; if (cardT <= 0) { cardT = 0.22; cards(); meterText(); itemNow(); sensorNow(); if (project && !project.done) coach(); }
  }
  /* what the engine has to say, in the child's words: the two most important ones */
  let cardKey = '', say = null;   // say: the most important one, for the hand's layout
  function cards() {
    const box = $('#cards'), L = []; if (live.on) {
      const e = live.error; if (e) L.push({ level: 'error', text: `The program does not run. Line ${e.line}: ${e.message}`, go: () => { openPanel('program'); ed.highlight(e.id); } });
      const burnt = [...live.burnt].map(([id, why]) => ({ level: 'error', part: id, text: why })), R0 = live.result ? live.result.messages : []; L.push(...burnt, ...R0.filter((m) => m.code !== 'burnt' && !(held && m.part === held.id)));
      const quiet = e ? [] : [...new Set([...W.wires.values()].flatMap((w) => [w.from, w.to]).filter((n) => /^(P[0-4]|M[12]\+)$/.test(n)).map((n) => n.replace('+', '')))].filter((pin) => !D.ask(W, props, program).sets(pin)); if (quiet.length) L.push({ level: 'info', text: `${quiet.join(' and ')} ${quiet.length > 1 ? 'are' : 'is'} off: no program switches ${quiet.length > 1 ? 'them' : 'it'} on yet. Tap here to open Program.`, go: () => openPanel('program') });
    }
    const rank = { error: 0, warning: 1, info: 2 }; L.sort((a, b) => rank[a.level] - rank[b.level]); say = L[0] ? { level: L[0].level, text: D.words(W, L[0].text) } : null; const top = L.slice(0, innerHeight < 480 ? 1 : 2).map((m) => ({ ...m, text: D.words(W, m.text) })), key = JSON.stringify([top.map((m) => m.text), L.length]); if (key === cardKey) return; cardKey = key;
    box.replaceChildren(...top.map((m) => el('button', { type: 'button', class: 'card ' + m.level, on: m.go || (() => { if (m.part && W.parts.has(m.part)) { setTool('move'); select({ kind: 'part', id: m.part }); } else if (m.part && W.wires.has(m.part)) { setTool('move'); select({ kind: 'wire', id: m.part }); } }) }, m.text)), ...(L.length > top.length ? [el('div', { class: 'card more' }, `and ${L.length - top.length} more`)] : []));
  }

  /* ---------- sound: only after the child has touched the page, and only when the engine says that the buzzer beeps ---------- */
  const sound = { ctx: null, gain: null, on: false, mute: !!memo.get('mute', false),
    unlock() { try { if (!sound.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = (sound.ctx = new C()), o = c.createOscillator(), f = c.createBiquadFilter(), g = (sound.gain = c.createGain()); o.type = 'square'; o.frequency.value = SoCoCircuit.cards.buzzer.limits.freq; f.type = 'lowpass'; f.frequency.value = 5200; g.gain.value = 0; o.connect(f).connect(g).connect(c.destination); o.start(); } if (sound.ctx.state === 'suspended') sound.ctx.resume().catch(() => {}); sound.set(sound.on); } catch (e) { /* no sound on this device */ } },
    set(on) { sound.on = on; if (sound.gain) sound.gain.gain.setTargetAtTime(on && !sound.mute && !document.hidden ? 0.05 : 0, sound.ctx.currentTime, 0.008); } };
  const muteLook = () => { $('#bMute').classList.toggle('mute', sound.mute); $('#bMute').setAttribute('aria-label', sound.mute ? 'Sound is off. Switch it on' : 'Sound is on. Switch it off'); };
  $('#bMute').onclick = () => { sound.mute = !sound.mute; memo.set('mute', sound.mute); sound.unlock(); sound.set(sound.on); muteLook(); flash(sound.mute ? 'Sound off' : 'Sound on'); }; muteLook();

  /* ================= tools ================= */
  function setTool(t) { if (t === tool) return; cancelDraft(); tool = t; select(null); hover = null; rim(); marks.rings([]); marks.dots([]); document.querySelectorAll('#tools [data-tool]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === t))); $('#hWire').setAttribute('aria-pressed', String(t === 'wire')); $('#colours').hidden = t !== 'wire'; document.body.classList.toggle('wiring', t === 'wire'); if (t !== 'meter') { meter.a = meter.b = meter.part = null; live.meterOff(); marks.tip(0); marks.tip(1); } meterText(); area(); if (t === 'wire') { flash('Drag from a hole or a pin to another one. Or tap one, then the other.', 3600); if (pxPerMm() * W.PITCH < 7 && !live.on) { setView(0, true); } } draw(); }
  const COL = { ...SoCoWiring.COLOURS };
  for (const c in COL) { const i = el('i'); i.style.background = COL[c]; $('#colours').append(el('button', { type: 'button', 'data-c': c, 'aria-label': c, 'aria-pressed': String(c === wireColour), on: () => { wireColour = c; document.querySelectorAll('#colours button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === c))); if (draft) draft.w.setColour(c); draw(); } }, i)); }
  document.querySelectorAll('#tools [data-tool]').forEach((b) => { b.onclick = () => setTool(b.dataset.tool); }); $('#bView').onclick = () => A.next(1);

  /* ---------- the multimeter: two places for volts, one part for the current ---------- */
  const meter = { a: null, b: null, part: null, old: '' };
  function probe(o) { if (o.part) { meter.part = o.part; meter.a = meter.b = null; } else { meter.part = null; if (!meter.a || meter.b) { meter.a = o.hole; meter.b = null; } else if (o.hole !== meter.a) meter.b = o.hole; } measureOn(); meterText(); marks.tip(0, meter.a && W.end(meter.a)); marks.tip(1, meter.b && W.end(meter.b)); if (meter.part) { hover = W.parts.has(meter.part) ? meter.part : null; rim(); } draw(); }
  function measureOn() { if (live.on && meter.a && meter.b) live.meter(meter.a, meter.b); else live.meterOff(); }
  const ampsText = (I) => { const a = Math.abs(I) * 1000; return a >= 1000 ? (a / 1000).toFixed(2) + ' A' : (a >= 100 ? a.toFixed(0) : a >= 10 ? a.toFixed(1) : a.toFixed(2)) + ' mA'; };
  function meterText() {
    const box = $('#meter'); if (tool !== 'meter') { if (!box.hidden) { box.hidden = true; } return; } if (meter.part && !W.parts.has(meter.part) && !W.wires.has(meter.part)) meter.part = null; for (const k of ['a', 'b']) if (meter[k] && !W.end(meter[k])) { meter[k] = null; marks.tip(k === 'a' ? 0 : 1); }
    const tip = (c) => { const i = el('i', { class: 'tip' }); i.style.background = c; return i; }, off = 'No power. Press Run to measure.'; let big = '– –', L;
    if (meter.part) { const I = live.amps(meter.part), n = D.nameOf(W, meter.part); big = live.on && I !== null ? ampsText(I) : '0 mA'; L = [live.on ? `goes through the ${n}` : off]; }
    else if (meter.a && meter.b) { const v = live.volts(meter.a, meter.b); big = live.on ? (v === null ? '– –' : v.toFixed(2).replace('-0.00', '0.00').replace('-', '−') + ' V') : '0.00 V'; L = [tip('#d8321f'), show(meter.a) + '  ', tip('#26282e'), show(meter.b), ...(live.on ? [] : [el('br'), off])]; }
    else if (meter.a) L = [tip('#d8321f'), show(meter.a) + '. Now tap the second place, for example GND.']; else L = ['Tap two holes or pins to read the volts between them. Tap a part to read the current through it.'];
    const key = big + L.map((x) => x.textContent || x).join() + live.on; if (!box.hidden && key === meter.old) return; meter.old = key; const h = box.offsetHeight; box.hidden = false; box.replaceChildren(el('b', {}, big), el('p', {}, ...L)); if (Math.abs(box.offsetHeight - h) > 30) area();
  }

  /* ---------- the chosen part ---------- */
  function select(s) { sel = s && (s.kind === 'wire' ? W.wires.has(s.id) : W.parts.has(s.id)) ? { kind: s.kind, id: s.id } : null; rim(); item(); if (sel) $('#flash').classList.remove('on'); if (sel && sel.id !== 'soco') reveal(); draw(); }
  /* the card must not lie on the part it speaks about: then the desk moves up a little */
  function reveal() { const b = $('#item').getBoundingClientRect(), g = sel.kind === 'part' ? meshes.get(sel.id).g.position : null; if (!g) return; const p = toPx(g.x / MM, TOP + 4, g.z / MM); if (p[0] < b.left - 20 || p[0] > b.right + 20 || p[1] < b.top - 26) return; const top = free.y + 44, to = Math.max(Math.min(b.top - 40, innerHeight), Math.min(top, b.top - 24)); const was = mine; A.pan(0.5, p[1] / innerHeight, 0.5, to / innerHeight); mine = was || true; }
  const learn = (id) => el('a', { href: `../soco-class/index.html#level1/${LESSON[id]}/meet`, target: '_blank', rel: 'noopener', 'aria-label': 'Learn about this part' }, icon('info'), 'Learn');
  function item() {
    const box = $('#item'); box.hidden = !sel; document.body.classList.toggle('item', !!sel); if (!sel) return; const chips = (label, L) => el('div', { class: 'chips', role: 'group', 'aria-label': label }, ...L), chip = (on, fn, label, ...kids) => el('button', { type: 'button', 'aria-pressed': String(on), 'aria-label': label, on: fn }, ...kids), close = el('button', { type: 'button', class: 'bare', 'aria-label': 'Close', on: () => select(null) }, icon('close')), dot = (c) => { const i = el('i'); i.style.background = c; return i; };
    if (sel.kind === 'wire') { const w = W.wires.get(sel.id); box.replaceChildren(el('div', { class: 'row' }, el('h3', {}, 'Wire', el('small', {}, `${show(w.from)} to ${show(w.to)}`)), el('button', { type: 'button', on: removeSel }, icon('bin'), 'Take off'), close), chips('Colour', Object.keys(COL).map((c) => chip(c === w.colour, () => { remember(); w.setColour(c); save.soon(); draw(); item(); }, c, dot(COL[c]))))); return; }
    const p = W.parts.get(sel.id), q = props.get(sel.id) || {}, S0 = W.PARTS[p.type], burnt = live.burnt.get(p.id), name = el('h3', {}, S0.name, el('small', { id: 'now' }, ''));
    if (p.type === 'soco') { box.replaceChildren(el('div', { class: 'row' }, name, learn('soco'), close)); $('#now').textContent = 'Its pins have names. Wires go there.'; return; }
    box.replaceChildren(el('div', { class: 'row' }, name, learn(p.type), close), ...(burnt ? [el('p', { class: 'why' }, D.words(W, burnt))] : []),
      ...(p.type === 'led' ? [chips('Colour', D.COLOURS.map((c) => chip(c === q.color, () => setProp(p.id, { color: c }), c, dot(DYE[c]))))] : []), ...(p.type === 'resistor' ? [chips('Value', D.OHMS.map((o) => chip(o === q.ohms, () => setProp(p.id, { ohms: o }), D.ohmWords(o), D.ohmWords(o))))] : []),
      el('div', { class: 'acts' }, ...(burnt ? [el('button', { type: 'button', class: 'go', on: () => newOne(p.id) }, 'Put in a new one')] : []), el('button', { type: 'button', on: () => { turnPart(p.id); item(); } }, icon('turn'), 'Turn'), ...(p.type === 'resistor' && !burnt ? [el('button', { type: 'button', on: () => setSpan(p.id, (p.span || 4) >= 6 ? 4 : (p.span || 4) + 1) }, 'Longer legs')] : []), el('button', { type: 'button', on: removeSel }, icon('bin'), 'Take off'))); itemNow();
  }
  function itemNow() { const n = $('#now'); if (!n || !sel || sel.kind !== 'part') return; const p = W.parts.get(sel.id); if (!p || p.type === 'soco') return; const s = live.on && live.result && live.result.parts[p.id], legs = p.at ? 'Use the Wire tool to join A and B' : p.type === 'led' ? `long leg + in ${show(p.legs.anode)}, short leg − in ${show(p.legs.cathode)}` : p.type === 'buzzer' ? `+ leg in ${show(p.legs.plus)}, − leg in ${show(p.legs.minus)}` : p.type === 'lightsensor' ? `AO ${show(p.legs.ao)}, DO ${show(p.legs.do)}, GND ${show(p.legs.gnd)}, VCC ${show(p.legs.vcc)}` : p.type === 'distance' ? `VCC ${show(p.legs.vcc)}, TRIG ${show(p.legs.trig)}, ECHO ${show(p.legs.out)}, GND ${show(p.legs.gnd)}` : p.type === 'button' ? `across the groove, columns ${p.legs.a1.slice(1)} and ${p.legs.b1.slice(1)}` : `from ${show(p.legs.a)} to ${show(p.legs.b)}`; const t = s && s.mA !== undefined && !s.burnt ? `${ampsText(s.mA / 1000)} goes through it` : legs; if (n.textContent !== t) n.textContent = t; }

  /* ---------- the world round the sensors ---------- */
  let sensorKey = '';
  function sensors() {
    const L = [...list('lightsensor'), ...list('distance')].slice(0, 2), key = L.map((p) => p.id).join() + live.on, box = $('#sensors'); if (key === sensorKey) { sensorNow(); return; } sensorKey = key; box.hidden = !L.length || !live.on; if (box.hidden) { box.replaceChildren(); area(); return; }
    box.replaceChildren(...L.map(slider)); sensorNow(); area();
  }
  function slider(p) {
    const light = p.type === 'lightsensor', q = props.get(p.id), i = el('input', { type: 'range', min: light ? 0 : 2, max: light ? 100 : 400, step: 1, value: light ? Math.round(q.light * 100) : q.cm, 'data-id': p.id }); i.oninput = () => { const q = props.get(p.id); if (!q) return; if (light) q.light = +i.value / 100; else q.cm = +i.value; live.set(p.id, q); sensorNow(); save.soon(); }; return el('label', {}, el('span', {}, light ? 'Light' : 'Distance', el('output', { 'data-out': p.id })), i);
  }
  function sensorNow() { document.querySelectorAll('[data-out]').forEach((o) => { const q = props.get(o.dataset.out); if (!q) return; const t = q.light !== undefined ? (q.light < 0.3 ? 'dark' : q.light < 0.65 ? 'not so bright' : 'bright') : q.cm + ' cm'; if (o.textContent !== t) o.textContent = t; }); }

  /* ================= panels ================= */
  let panel = null, ed = null, opener = null; const TITLE = { projects: 'Projects', program: 'Program', more: 'More' }, FROM = { projects: 'bProjects', program: 'bProg', more: 'bMore' };
  function openPanel(n) {
    if (n && n === panel) n = null; panel = n; $('#panel').hidden = !n; for (const k in FROM) { const b = $('#' + FROM[k]); b.classList.toggle('on', k === n); b.setAttribute('aria-expanded', String(k === n)); } if (!n) { document.body.classList.remove('prog'); if (project) coach(); area(); if (opener) opener.focus({ preventScroll: true }); opener = null; return; }
    select(null); $('#pTitle').textContent = TITLE[n]; $('#ed').hidden = n !== 'program'; $('#pBody').hidden = n === 'program'; $('#pBody').scrollTop = 0;
    if (n === 'program') { if (!ed) ed = SoCoEditor.mount($('#ed'), { program: program || EMPTY, onChange(p) { program = D.cleanProgram(p); ed.keep = true; if (live.on) { stop(); flash('The program changed. Press Run to start it again.', 3000); } save.soon(); coachSoon(); } }); } else if (n === 'projects') projectsPanel(); else morePanel(); document.body.classList.toggle('prog', n === 'program'); if (project) coach(); area();
  }
  for (const k in FROM) { $('#' + FROM[k]).onclick = (e) => { opener = e.currentTarget; openPanel(k); }; } $('#pClose').onclick = () => openPanel(null); $('#bUndo').onclick = undo; $('#bRun').onclick = () => A.run();
  const REAL = 'Here you practise. On a real Controller the pins can be in another order, so follow the guide of your kit. Never join 5V straight to GND.', kitNote = () => el('p', { class: 'kit' }, el('b', {}, 'Building with your real kit? '), REAL);
  function projectsPanel() { const done = memo.get('done', []); $('#pBody').replaceChildren(el('p', {}, 'Build one step by step. Your own way is fine too: the circuit counts, not the place.'), el('div', { class: 'list' }, ...PRO.list.map((p) => el('button', { type: 'button', class: 'job' + (project && project.p === p ? ' now' : ''), on: () => beginProject(p) }, p.title + (Array.isArray(done) && done.includes(p.id) ? ' ✓' : ''), el('small', {}, p.about)))), el('h3', {}, 'Build what you like'), el('div', { class: 'list' }, el('button', { type: 'button', on: () => { project = null; coach(); openPanel(null); flash('Free building'); save.soon(); } }, 'Free building')), kitNote()); }
  function startProject(p, empty) { remember(true); setTool('move'); if (live.on) stop(); if (empty) setDesk({ v: 1, parts: [], wires: [], program: null }, true); project = { p, done: false }; openPanel(null); coach(); setView(0, true); save.soon(); }
  function beginProject(p) { const go = (empty) => startProject(p, empty); if (W.parts.size > 1 || W.wires.size) ask(`“${p.title}”: shall I empty the board first?`, [['Yes, empty it', () => go(true), true], ['Keep my parts', () => go(false)]]); else go(true); }
  function saved() { const L = memo.get('saved', []); return (Array.isArray(L) ? L : []).filter((s) => s && typeof s.name === 'string').slice(0, 30); }
  function keepBoard(name) { const L = saved().filter((s) => s.name !== name); L.unshift({ name, doc: readDesk() }); return memo.set('saved', L.slice(0, 30)); }
  const openDoc = (doc) => { const d = D.clean(doc); if (!d) { flash('This board cannot be opened.', 3000); return false; } remember(true); if (live.on) stop(); project = null; setTool('move'); const r = setDesk(d, true); coach(); setView(0, true); if (r.lost.length) flash('Some parts did not fit and were left out.', 3000); return true; };
  function morePanel() {
    const n = el('input', { type: 'text', maxlength: 30, 'aria-label': 'Name of the board', placeholder: 'Name of the board' }), L = saved(); let k = 1; while (L.some((s) => s.name === 'My board ' + k)) k++; n.value = 'My board ' + k;
    const keep = () => { const t = n.value.trim().slice(0, 30) || 'My board ' + k, go = () => { flash(keepBoard(t) ? 'Saved on this device' : 'This browser does not let me save. Use the link.', 3000); morePanel(); }; if (L.some((s) => s.name === t)) ask(`There is already a board called “${t}”. Replace it?`, [['Replace', go, true], ['No', () => {}]]); else go(); };
    $('#pBody').replaceChildren(el('h3', {}, 'Your boards on this device'), el('div', { class: 'save' }, n, el('button', { type: 'button', on: keep }, 'Save')), ...L.map((s) => el('div', { class: 'save' }, el('button', { type: 'button', on: () => { if (openDoc(s.doc)) openPanel(null); } }, s.name), el('button', { type: 'button', 'aria-label': 'Delete ' + s.name, on: () => ask(`Delete “${s.name}”?`, [['Delete', () => { memo.set('saved', saved().filter((q) => q.name !== s.name)); morePanel(); }, true], ['Keep it', () => {}]]) }, icon('bin')))),
      el('h3', {}, 'Show it to a friend'), el('div', { class: 'list' }, el('button', { type: 'button', on: share }, 'Get a link')), el('p', {}, 'The link holds the circuit and the program. No name and no picture.'),
      el('h3', {}, 'Learn about the parts'), el('div', { class: 'list' }, ...['breadboard', 'soco', ...D.TYPES].map((t) => { const a = learn(t); a.removeAttribute('aria-label'); a.replaceChildren(t === 'breadboard' ? 'Breadboard' : W.PARTS[t].name); return a; })),
      el('h3', {}, 'With your hand'), el('dl', {}, ...[['👉 Point', 'move the dot'], ['🤏 Pinch', 'take a part, move it, let go. Short pinch: tap'], ['🖐 Open hand, sideways', 'turn the desk'], ['🖐 Nearer, further', 'zoom'], ['🖐 Swipe', 'next view'], ['👍 Thumbs up', 'Run or Stop'], ['✊ Fist, 1 second', 'put the tool away, or stop']].flatMap(([a, b]) => [el('dt', {}, a), el('dd', {}, b)])), el('p', {}, 'While the camera is on, the hand reaches only the desk and the large buttons. Panels are for a finger or the mouse. The camera picture stays on this device. Nothing is sent.'),
      el('h3', {}, 'With a finger or a mouse'), el('p', {}, 'Drag a part. Drag the empty desk to turn it. Two fingers move and zoom; with a mouse, use the wheel and the right button.'),
      el('h3', {}, 'Start again'), el('div', { class: 'list' }, el('button', { type: 'button', class: 'bad', on: askClear }, 'Clear the board')), el('h3', {}, 'Outside Frog'), el('div', { class: 'list' }, el('a', { href: '../soco.html' }, 'Back to the SoCo page')));
  }
  function askClear() { if (W.parts.size < 2 && !W.wires.size && !D.does(program)) { flash('The board is empty already'); return; } ask('Take everything off the board? The program goes too.', [['Clear the board', () => { remember(true); if (live.on) stop(); setDesk({ v: 1, parts: [], wires: [], program: null }, true); openPanel(null); flash('Empty. Undo brings it back.', 3000); }, true], ['Keep it', () => {}]]); }
  async function share() { const url = location.origin + location.pathname + '#c=' + D.pack(readDesk()); if (weak && navigator.share) { try { await navigator.share({ title: 'SoCo Studio', url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } } let ok = false; try { await navigator.clipboard.writeText(url); ok = true; } catch (e) { /* shown below */ } const i = el('input', { type: 'text', readonly: true, 'aria-label': 'Link' }); i.value = url; ask(ok ? 'The link is copied. Paste it into a message.' : 'Copy this link:', [['Done', () => {}]], i); if (!ok) i.select(); }

  /* ---------- a question ---------- */
  let askFrom = null; function ask(t, L, extra) { askFrom = document.activeElement; $('#askT').textContent = t; $('#askB').replaceChildren(...(extra ? [extra] : []), ...L.map(([n, fn, go]) => el('button', { type: 'button', class: go === 'yes' ? 'yes' : go ? 'go' : '', on: () => { closeAsk(); fn(); } }, n))); $('#ask').hidden = false; $('#askB button:last-child').focus(); }
  function closeAsk() { $('#ask').hidden = true; if (askFrom && askFrom.isConnected) askFrom.focus({ preventScroll: true }); askFrom = null; }
  $('#ask').addEventListener('click', (e) => { if (e.target === $('#ask')) closeAsk(); }); $('#ask').addEventListener('keydown', (e) => { if (e.key !== 'Tab') return; const L = [...$('#ask').querySelectorAll('button, input')], i = L.indexOf(document.activeElement); e.preventDefault(); L[(i + (e.shiftKey ? L.length - 1 : 1)) % L.length].focus(); });

  /* ---------- the steps of a project ---------- */
  let coachT = 0, coachKey = '', folded = false; const coachSoon = () => { clearTimeout(coachT); coachT = setTimeout(coach, 120); };
  function stepNow() { const q = D.ask(W, props, program, live), L = project.p.steps, i = L.findIndex((s) => { try { return !s.ok(q); } catch (e) { console.error(e); return true; } }); return i < 0 ? L.length : i; }
  let askV = -1, askN = 0;
  function coach() {
    const box = $('#coach'); if (!project) { if (!box.hidden) { box.hidden = true; coachKey = ''; area(); } return; } const p = project.p, n = p.steps.length, v = version + '|' + JSON.stringify(program);
    // the steps before Run ask the engine for a second copy of the circuit: only after a change. The last one looks at the running circuit
    let at = project.done ? n : askN; if (!project.done) { if (v + p.id !== askV || askN >= n - 1) { askV = v + p.id; at = askN = stepNow(); } if (at >= n) { project.done = true; const d = memo.get('done', []), L = Array.isArray(d) ? d : []; if (!L.includes(p.id)) memo.set('done', [...L, p.id]); } }
    const tight = !!(panel === 'program' && innerWidth < 700) || (innerHeight <= 480 && !!panel), key = [p.id, at, folded, tight].join(); if (key === coachKey) return; coachKey = key; const end = at >= n, next = PRO.list[PRO.list.indexOf(p) + 1];
    box.replaceChildren(el('div', { class: 'row' }, el('h3', {}, end ? 'It works!' : p.title, el('small', {}, end ? p.title : `Step ${at + 1} of ${n}`)), el('button', { type: 'button', class: 'bare fold', 'aria-label': folded ? 'Show the step' : 'Make it small', on: () => { folded = !folded; coach(); } }, icon(folded ? 'open' : 'fold')), el('button', { type: 'button', class: 'bare', 'aria-label': 'Close the project', on: () => { project = null; coach(); save.soon(); } }, icon('close'))),
      el('div', { class: 'dots', 'aria-hidden': 'true' }, ...p.steps.map((s, i) => el('i', { class: i < at ? 'done' : i === at ? 'now' : '' }))), el('p', {}, end ? p.learn : p.steps[at].t), el('div', { class: 'acts' }, ...(end ? [next ? el('button', { type: 'button', class: 'go', on: () => beginProject(next) }, 'Next: ' + next.title) : null] : [el('button', { type: 'button', on: () => showMe(at) }, 'Show me'), /Program/.test(p.steps[at].t) && !p.steps[at].live ? el('button', { type: 'button', on: () => openPanel('program') }, 'Open Program') : null])));
    box.classList.toggle('small', folded && innerHeight > 480); box.classList.toggle('mini', tight); box.hidden = false; area();
  }
  /* builds the project up to this step. The child's own board comes back with Undo */
  function showMe(at) { const p = project.p; remember(true); if (p.steps[at].live) { setDesk(PRO.desk(p), true); if (!live.on) start(); return; } if (live.on) stop(); setDesk(PRO.desk(p, at), true); if (at >= p.build.prog) { if (panel !== 'program') openPanel('program'); } flash('Look, like this. Undo brings your own board back.', 3600); }

  /* ================= the hand before the camera: the events of gesture.js ================= */
  const dot = $('#dot'); let handOn = false, badWord = false, pinching = false, off = [0, 0], dotAt = [0.5, 0.5], ui = null, hot = null;
  /* the middle of the camera picture reaches the whole window, so that the hand never has to leave the picture to get to an edge */
  const REACH_X = 0.68, REACH_Y = 0.6, MID_Y = 0.45, toScreen = (e) => [(e.x - 0.5) / REACH_X + 0.5, (e.y - MID_Y) / REACH_Y + 0.5];
  const moveDot = (x, y) => { dotAt = [c01(x), c01(y)]; dot.style.left = dotAt[0] * innerWidth + 'px'; dot.style.top = dotAt[1] * innerHeight + 'px'; };
  /* ---- what the hand may reach: the 3D desk and a few large buttons, nothing else. Everything else on the page is for fingers and the mouse only ----
     A hand is not as exact as a finger: a button within 12 px also counts, but no more. undefined: something the hand may not touch */
  const ALLOWED = '#tray button:not(:disabled), #hUndo:not(:disabled), #hRun, #hCtl button, #hCtl input, #sensors input', NEAR = [[0, 0], [0, -12], [0, 12], [-12, 0], [12, 0]];
  const under = () => { const X = Math.min(innerWidth - 1, dotAt[0] * innerWidth), Y = Math.min(innerHeight - 1, dotAt[1] * innerHeight); let first; for (const [x, y] of NEAR) { const e = document.elementFromPoint(X + x, Y + y); if (!x && !y) first = e; const u = e && e !== cv && e.closest(ALLOWED); if (u) return u; } return first === cv || !first ? null : undefined; };
  const warm = (e) => { if (e === hot) return; if (hot) hot.classList.remove('hot'); hot = e; if (e) e.classList.add('hot'); };
  let swung = -1e9;   // when the open hand last turned or zoomed. A hand that closes after that is not pressing a button
  const hand = {
    down() {
      const e = under(); if (e === undefined || (e && performance.now() - swung < 300)) { ui = { kind: 'none' }; return; }
      if (!e) { press = null; if (!A.grab(...dotAt, 'hand')) ui = { kind: 'desk', at: [...dotAt], from: [...dotAt] }; return; } if (e.type === 'range') { ui = { kind: 'range', e }; hand.move(); return; } ui = { kind: e.dataset.type ? 'tray' : 'ui', e, type: e.dataset.type, at: [...dotAt] };
    },
    move() { const u = ui; if (!u) { A.drag(...dotAt); return; } const far = u.at ? Math.hypot((dotAt[0] - u.at[0]) * innerWidth, (dotAt[1] - u.at[1]) * innerHeight) : 0; if (u.kind === 'desk') { if (u.go || far > 20) { u.go = true; A.pan(...u.from, ...dotAt); u.from = [...dotAt]; } } else if (u.kind === 'tray') { if (far > 24 && under() !== u.e && takeNew(u.type, ...dotAt)) { press.how = 'hand'; ui = null; } } else if (u.kind === 'range' && u.e.isConnected) { const b = u.e.getBoundingClientRect(), k = c01((dotAt[0] * innerWidth - b.left - 14) / (b.width - 28)), v = Math.round(+u.e.min + k * (u.e.max - u.e.min)); if (+u.e.value !== v) { u.e.value = v; u.e.dispatchEvent(new Event('input', { bubbles: true })); } } },
    /* lost: the hand went out of the picture, or a second one came in. Then nothing is pressed */
    up(lost) { const u = ui; ui = null; if (!u) { const e = document.elementFromPoint(dotAt[0] * innerWidth, dotAt[1] * innerHeight); A.drop(!!(e && e.closest('#dock'))); return; } if (u.kind === 'desk') { press = null; if (!u.go && !lost) A.tap(...u.at, 'hand'); return; } if (lost || !u.e || !u.e.isConnected || under() !== u.e) return; if (u.kind === 'tray') autoPlace(u.type); else if (u.kind === 'ui') u.e.click(); },
  };

  /* ---- the layout for the hand: the 3D picture fills the page, and only what this step needs is there, large and far apart ---- */
  let wantFull = true, full = false, hKey = '', testing = false; const handy = () => (handOn || testing) && wantFull, big = (t, fn, go) => el('button', { type: 'button', class: 'big' + (go ? ' go' : ''), on: fn }, t);
  function handLayout() {
    const f = handy(); $('#hFull').hidden = f || !(handOn || testing); if (f === full) return; full = f; if (f) { openPanel(null); select(null); } setTool('move'); document.body.classList.toggle('handy', f); $('#hand').hidden = !f; hKey = ''; if (f) handUi(); else document.querySelectorAll('#tray button').forEach((b) => { b.classList.remove('rest', 'want'); }); coachKey = ''; coach(); mine = false; area(); setView(0, true);
  }
  function handUi() {
    if (!full) return; const on = live.on, sensor = on && [...list('lightsensor'), ...list('distance')][0], p = project && project.p, at = p ? (project.done ? p.steps.length : Math.min(askN, p.steps.length)) : -1, burnt = [...live.burnt.keys()].find((id) => W.parts.has(id)), s = sel && sel.kind === 'part' && sel.id !== 'soco' ? W.parts.get(sel.id) : null, prog = !on && p && p.build.prog === at, bad = say && on && say.level !== 'info' ? say : null;
    const text = bad ? bad.text : p ? (project.done ? 'It works! ' + p.learn : prog ? 'This step is a program. Press Add program. With a finger you can also build it yourself: Show panels.' : p.steps[at].t) : say && on ? say.text.replace(/ Tap here.*/, '') : on ? '' : 'Pinch a part and carry it onto the board.', key = [text, on, tool, at, p && p.id, sensor && sensor.id, burnt, s && s.id, past.length > 0].join('|'); if (key === hKey) return; hKey = key;
    const q = $('#hStep'); q.textContent = text; q.hidden = !text; q.className = bad ? bad.level : ''; $('#hUndo').disabled = !past.length; $('#hRun').classList.toggle('on', on); $('#hRun span').textContent = on ? 'Stop' : 'Run';
    const kinds = p ? new Set(p.build.parts.map((x) => x.type)) : null, wants = p && !project.done && !on ? new Set([...p.build.parts.filter((x) => x.s === at).map((x) => x.type), ...(p.build.wires.some((w) => w[3] === at) ? ['wire'] : [])]) : new Set();
    document.body.classList.toggle('running', on); document.querySelectorAll('#tray button').forEach((b) => { const t = b.dataset.type || 'wire'; b.classList.toggle('rest', !!kinds && t !== 'wire' && !kinds.has(t)); b.classList.toggle('want', wants.has(t)); });
    const c = []; if (burnt) c.push(big('New ' + (W.parts.get(burnt).type === 'led' ? 'LED' : 'resistor'), () => newOne(burnt), true)); else if (sensor) c.push(slider(sensor)); else if (s) { c.push(big('Turn', () => turnPart(s.id))); if (s.type === 'led') c.push(big('Colour', () => { const L = D.COLOURS; setProp(s.id, { color: L[(L.indexOf(props.get(s.id).color) + 1) % L.length] }); })); } else if (prog) c.push(big('Add program', () => { remember(true); setProgram(p.build.program); changed(); flash('The program is in'); }, true)); else if (p && project.done) { const n = PRO.list[PRO.list.indexOf(p) + 1]; if (n) c.push(big('Next: ' + n.title, () => { startProject(n, true); flash('A new board. Undo brings the old one back.', 3000); }, true)); }
    $('#hCtl').replaceChildren(...c); sensorNow(); area();
  }
  $('#hPanels').onclick = () => { wantFull = false; handLayout(); }; $('#hFull').onclick = () => { wantFull = true; handLayout(); }; $('#hOff').onclick = () => stopHand(); $('#hUndo').onclick = undo; $('#hRun').onclick = () => A.run();
  function onHand(e) {
    switch (e.type) {
      case 'hand': dot.style.display = e.count ? 'block' : 'none'; if (!e.count) { warm(null); if (held || draft || pressed) A.drop(); ui = null; pinching = false; dot.classList.remove('pinch'); } break;
      case 'point': if (!pinching) { moveDot(...toScreen(e)); const u = under(); warm(u || null); if (u === null) A.point(...dotAt, 'hand'); else { if (hover) { hover = null; rim(); } if (u) edgeScroll(u); } } break;
      case 'pinchstart': { /* the pinch is measured between two fingers, the dot is on one: keep the difference, so that nothing jumps */
        const p = toScreen(e); off = [dotAt[0] - p[0], dotAt[1] - p[1]]; pinching = true; dot.classList.add('pinch'); hand.down(); break; }
      case 'pinchmove': { const p = toScreen(e); moveDot(p[0] + off[0], p[1] + off[1]); hand.move(); break; }
      case 'pinchend': pinching = false; dot.classList.remove('pinch'); hand.up(e.cancelled); break;
      case 'rotate': if (Math.hypot(e.dx, e.dy) > 0.002) swung = performance.now(); if (!held && !draft) A.turn(e.dx, e.dy); break;
      case 'zoom': swung = performance.now(); A.zoom(e.factor, ...dotAt); break;
      case 'swipe': if (!held) A.next(e.dir === 'left' ? 1 : -1); break;
      case 'thumbsup': A.run(); break;
      case 'fist': A.cancel(); break;
      case 'error': badWord = true; stopHand(); flash(e.message, 7000); break;
    }
  }
  /* the dot at the edge of a list that is longer than the window moves the list on */
  function edgeScroll(u) { const b = u.closest('#tray'); if (!b) return; const r = b.getBoundingClientRect(), x = (dotAt[0] * innerWidth - r.left) / r.width, y = (dotAt[1] * innerHeight - r.top) / r.height; if (b.scrollWidth > b.clientWidth + 2 && (x < 0.16 || x > 0.84)) b.scrollLeft += x < 0.5 ? -5 : 5; if (b.scrollHeight > b.clientHeight + 2 && (y < 0.16 || y > 0.84)) b.scrollTop += y < 0.5 ? -5 : 5; }
  const camButton = (t, on) => { $('#bCam span').textContent = t; $('#bCam').classList.toggle('on', on); $('#bCam').setAttribute('aria-pressed', String(on)); };
  let told = false;
  function wantHand() { if (told) { startHand(); return; } ask('Use your hand in front of the camera? The picture stays on this device. It is not recorded and not sent to anyone.', [['Start the camera', () => { told = true; startHand(); }, 'yes'], ['Not now', () => {}]]); }
  async function startHand() {
    if (!window.SoCoGesture) { flash('Hand control is not there. Please reload the page.', 4000); return; } sound.unlock(); $('#bCam').disabled = true; flash('Getting the hand finder ready. The first time this loads about 10 MB and can take up to a minute.', 60000);
    try { badWord = false; await SoCoGesture.start({ video: $('#vid'), onEvent: onHand, base: 'vendor/mediapipe/' }); if (document.hidden) { stopHand(); } else { handOn = true; $('#cam').classList.add('on'); camButton('Hand on', true); handLayout(); flash('Show your hand to the camera', 3000); pixels(); } } catch (e) { if (!badWord) flash('Hand control could not start. Please reload the page.', 5000); }
    $('#bCam').disabled = false;
  }
  function stopHand() { if (window.SoCoGesture) SoCoGesture.stop(); handOn = false; dot.style.display = 'none'; warm(null); ui = null; pinching = false; $('#cam').classList.remove('on'); camButton('My hand', false); handLayout(); pixels(); }
  $('#bCam').onclick = () => (handOn ? stopHand() : wantHand());

  // what the camera sees: the 21 points of each hand over the small picture, and a word for it
  const see = $('#see'), mk = $('#marks'), mx = mk.getContext('2d'); let drawn = -1;
  function drawMarks() {
    if (!handOn) return; const st = SoCoGesture.state; if (st.frames === drawn) return; drawn = st.frames; const h0 = st.hands[0], word = !st.count || !h0 ? 'No hand seen' : st.mode === 'zoom' ? 'Zooming' : h0.pinching ? 'Pinch' : { open: 'Open hand', fist: 'Fist', thumbsup: 'Thumbs up' }[h0.pose] || 'Pointing';
    if (see.textContent !== word) { see.textContent = word; see.classList.toggle('yes', !!st.count); } if (mk.width !== 320) { mk.width = 320; mk.height = 240; }
    mx.clearRect(0, 0, 320, 240); mx.fillStyle = '#ff8a08'; (st.hands || []).forEach((h) => (h.landmarks || []).forEach((p) => { mx.beginPath(); mx.arc(p.x * 320, p.y * 240, 3, 0, 7); mx.fill(); }));
  }

  /* ================= mouse and fingers ================= */
  const touches = new Map(), rel = (e) => [e.clientX / innerWidth, e.clientY / innerHeight]; let mode = null, lastP = null, two = null;
  const pair = () => { const [a, b] = [...touches.values()]; return { d: Math.hypot((a[0] - b[0]) * innerWidth, (a[1] - b[1]) * innerHeight), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; }, how = (e) => (e.pointerType === 'mouse' ? 'mouse' : 'touch');
  cv.addEventListener('pointerdown', (e) => {
    if (e.target.setPointerCapture) try { cv.setPointerCapture(e.pointerId); } catch (x) { /* a made-up pointer */ } if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); sound.unlock(); touches.set(e.pointerId, rel(e)); const [x, y] = rel(e); lastP = [x, y];
    if (touches.size === 2) { if (mode === 'act' && press && !press.moved) { if (pressed) pushCap(pressed, false); press = null; marks.rings(draft ? [ringOf(draft.from)] : []); loupe = null; } else if (mode === 'act') cancel(); mode = 'two'; two = pair(); return; } if (touches.size > 2) return;
    if (e.pointerType === 'mouse' && (e.button === 2 || e.button === 1)) { mode = 'pan'; return; } mode = A.grab(x, y, how(e)) ? 'act' : 'turn';
  });
  cv.addEventListener('pointermove', (e) => {
    const [x, y] = rel(e), on = touches.has(e.pointerId); if (on) touches.set(e.pointerId, [x, y]);
    if (mode === 'two' && touches.size === 2) { const q = pair(); if (two.d > 10) A.zoom(q.d / two.d, q.x, q.y); A.pan(two.x, two.y, q.x, q.y); two = q; return; }
    if (on && mode === 'pan') { A.pan(...lastP, x, y); lastP = [x, y]; } else if (on && mode === 'act') A.drag(x, y); else if (on && mode === 'turn' && press) { if (!press.moved && Math.hypot((x - press.x) * innerWidth, (y - press.y) * innerHeight) < (how(e) === 'mouse' ? 4 : 9)) return; press.moved = true; A.turn(x - lastP[0], y - lastP[1]); lastP = [x, y]; } else if (!on && e.pointerType === 'mouse' && !handOn) A.point(x, y, 'mouse');
  });
  const up = (e) => {
    if (!touches.delete(e.pointerId)) return; const was = mode; if (touches.size) { if (was === 'two') mode = 'rest'; return; } mode = null; two = null; if (e.type === 'pointercancel') { if (was === 'act') cancel(); press = null; loupe = null; draw(); return; }
    if (was === 'act') { const t = document.elementFromPoint(e.clientX, e.clientY); A.drop(!!(t && t.closest && t.closest('#dock'))); } else if (was === 'turn' && press) { const p = press; press = null; if (!p.moved) A.tap(p.x, p.y, p.how); }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', (e) => e.preventDefault()); cv.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !press && hover && tool === 'move') { hover = null; rim(); } });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); A.zoom(Math.exp(-clamp(e.deltaY, -240, 240) * 0.0015), ...rel(e)); }, { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if ($('#ask').hidden && e.target.closest && e.target.closest('.soco-ed')) return; A.cancel(); return; } if (!$('#ask').hidden || (e.target.closest && e.target.closest('input, .soco-ed'))) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return; const onDesk = !e.target.closest || !e.target.closest('button, a');
    if (e.key === 'ArrowRight') A.next(1); else if (e.key === 'ArrowLeft') A.next(-1); else if (e.key === 'Enter' && onDesk) A.run(); else if ((e.key === 'Delete' || e.key === 'Backspace') && sel && sel.id !== 'soco') removeSel(); else if (e.key.toLowerCase() === 'r' && sel && sel.kind === 'part' && sel.id !== 'soco') { turnPart(sel.id); item(); }
  });

  /* ---------- the tray ---------- */
  function trayButton(type, name) {
    const b = el('button', { type: 'button', 'data-type': type, 'aria-label': `${W.PARTS[type].name}. Drag it onto the board, or tap` }, el('canvas', { width: 104, height: 104 }), name); let at = null, quiet = 0;
    b.addEventListener('pointerdown', (e) => { if (e.button > 0 || e.pointerId === 77) return; at = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    b.addEventListener('pointermove', (e) => { if (!at || e.pointerId !== at.id) return; if (at.roll) { const t = $('#tray'); t.scrollLeft = at.sx - (e.clientX - at.x); t.scrollTop = at.sy - (e.clientY - at.y); return; }
      if (!at.on) { const dx = Math.abs(e.clientX - at.x), dy = Math.abs(e.clientY - at.y), t = $('#tray'); if (Math.hypot(dx, dy) < 8) return;
        // along the tray: the tray moves. Any other way: the part comes along
        if (e.pointerType !== 'mouse' && ((t.scrollWidth > t.clientWidth + 2 && dx > 2.2 * dy) || (t.scrollHeight > t.clientHeight + 2 && dy > 2.2 * dx))) { at.roll = true; at.sx = t.scrollLeft; at.sy = t.scrollTop; quiet = Infinity; return; } try { b.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } if (!takeNew(type, ...rel(e))) { at = null; return; } at.on = true; press.how = how(e); press.far = 52; } press.moved = true; A.drag(...rel(e)); });
    const end = (e) => { if (!at || e.pointerId !== at.id) return; const on = at.on, roll = at.roll; at = null; if (roll) { quiet = Date.now() + 350; return; } if (!on) return; quiet = Date.now() + 350; if (e.type === 'pointercancel') { cancel(); return; } const t = document.elementFromPoint(e.clientX, e.clientY); A.drop(!!(t && t.closest('#dock'))); };
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); b.addEventListener('dragstart', (e) => e.preventDefault()); b.onclick = () => { if (Date.now() > quiet) autoPlace(type); }; return b;
  }
  KIT.forEach(([t, n]) => $('#tray').append(trayButton(t, n)));
  $('#tray').prepend(el('button', { type: 'button', id: 'hWire', 'aria-pressed': 'false', on: () => setTool(tool === 'wire' ? 'move' : 'wire') }, $('[data-tool=wire] svg').cloneNode(true), 'Wire'));   // only there for the hand
  /* small pictures of the real models, drawn once */
  function pictures() {
    const s = new T.Scene(), c = new T.PerspectiveCamera(24, 1, 0.01, 100), l = new T.DirectionalLight('#fff', 2.2); l.position.set(-3, 6, 5); s.add(l); s.background = new T.Color('#24304a'); s.environment = S.environment; s.environmentIntensity = 0.9; R.setPixelRatio(1); R.setSize(104, 104, false); R.setScissorTest(false);
    KIT.forEach(([type]) => { const m = make(type); if (type === 'resistor') W.pose(m.g, { position: V(), quaternion: { x: 0, y: 0, z: 0, w: 1 }, span: 12 }); look(m, D.settings(type, {})); s.add(m.g); m.g.updateMatrixWorld(true); const b = new T.Box3(); m.g.traverse((o) => { if (o.isMesh && o.visible) b.expandByObject(o); }); const q = b.getBoundingSphere(new T.Sphere()), d = (q.radius * 0.94) / Math.sin((12 * Math.PI) / 180), v = { led: [0.5, 0.35, 1], motor: [0.9, 0.5, 1], distance: [0.25, 0.3, 1], lightsensor: [0.3, 0.3, 1] }[type] || [0.4, 0.75, 1]; c.position.copy(q.center).add(V(...v).normalize().multiplyScalar(d)); c.lookAt(q.center); R.render(s, c); const k = $(`#tray [data-type=${type}] canvas`); k.getContext('2d').drawImage(cv, 0, 0, 104, 104); if (m.halo) m.halo.free(); W.dispose(m.g); });
  }

  /* ---------- words on the picture ---------- */
  let ft = 0; function flash(t, ms) { if (full && ready) handUi(); const f = $('#flash'); let y = Infinity; document.querySelectorAll('#low > *, #dock > *, #panel, #hand .big, #hCtl > *').forEach((e) => { const r = e.getBoundingClientRect(); if (r.height && r.left < free.x + free.w / 2 + 60 && r.right > free.x + free.w / 2 - 60) y = Math.min(y, r.top); }); document.documentElement.style.setProperty('--flashB', Math.max(full ? 90 : 0, y === Infinity ? 0 : Math.min(innerHeight * 0.75, innerHeight - y)) + 'px'); f.textContent = t; f.classList.add('on'); clearTimeout(ft); ft = setTimeout(() => f.classList.remove('on'), ms || 1700); }

  /* ================= window and drawing ================= */
  let slow = 0;   // 0 to 3: how much sharpness this device had to give up
  function pixels() { const w = innerWidth, h = innerHeight, max = [2, 1.5, 1.1, 0.8][Math.min(3, slow + (weak || handOn ? 1 : 0))]; R.setPixelRatio(Math.min(devicePixelRatio || 1, max, Math.sqrt(2.6e6 / (w * h)))); R.setSize(w, h, false); draw(); }
  function area() {
    if (full) { handArea(); return; }
    const W0 = innerWidth, H = innerHeight, low = H <= 480 && W0 >= 560, side = panel && (W0 >= 700 || low), r = (s) => $(s).getBoundingClientRect(), root = document.documentElement.style, pw = side ? $('#panel').offsetWidth : 0; document.body.classList.toggle('side', !!side); root.setProperty('--panel', pw + 'px'); const sheet = panel && !side ? $('#panel').offsetHeight : 0, dock = low ? 0 : Math.max($('#dock').offsetHeight, sheet); root.setProperty('--dock', dock + 'px'); document.body.classList.toggle('sheet', !!sheet);
    const narrow = W0 < 700 || low || (W0 <= 1100 && W0 / H < 1.15), c = $('#coach'), cb = !c.hidden && narrow ? r('#coach').bottom : 0; root.setProperty('--cardsTop', (cb ? cb + 6 : r('#top').bottom + 6) + 'px'); free.x = low ? 84 : 0; const was = [free.w, free.h, free.y].join(); free.w = Math.max(120, W0 - free.x - Math.max(pw, low ? 64 : 0)); free.y = Math.max(r('#top').bottom, cb) + (!cb && !c.hidden && !c.classList.contains('small') ? 80 : 0);   // wide: the card of the steps lies over the corner of the desk, so the board and the pins move down a little
    const stay = W0 < 1100 ? ['#meter', '#sensors'].reduce((n, q) => n + ($(q).offsetHeight ? $(q).offsetHeight + 6 : 0), 0) : 0;   // these two stay as long as they are used, so the board moves up for them
    free.h = Math.max(120, H - dock - stay - free.y); wholeLens(); draw(); if (ready && !mine && !held && !draft && was !== [free.w, free.h, free.y].join()) setView(vi, true);
  }
  /* the free part in the hand's layout: between the words at the top and the row of large buttons */
  function handArea() {
    const H = innerHeight, low = H <= 480 && innerWidth >= 560, root = document.documentElement.style, b = (q) => $(q).getBoundingClientRect(), old = [free.x, free.y, free.w, free.h].join(); document.body.classList.remove('side', 'sheet'); root.setProperty('--panel', '0px'); root.setProperty('--dock', '0px');
    free.x = low && !live.on ? 92 : 0; free.w = innerWidth - free.x - (low ? 92 : 0); free.y = Math.max(low ? 4 : b('#hTop').bottom, $('#hStep').hidden ? 0 : b('#hStep').bottom, low ? 0 : $('#cam').offsetHeight ? b('#cam').bottom : 0) + 4; const end = low ? ($('#hCtl').childElementCount ? b('#hCtl').top : H - 50) : Math.min(b('#hRun').top, live.on ? H : b('#tray').top); free.h = Math.max(120, end - 4 - free.y); wholeLens(); draw(); if (ready && !mine && !held && !draft && old !== [free.x, free.y, free.w, free.h].join()) setView(vi, true);
  }
  function size() { pixels(); area(); const turned = ready && arrange(); if (!ready || turned || size.w !== innerWidth) setView(turned ? 0 : vi, true, !ready); size.w = innerWidth; }
  addEventListener('resize', () => { if (ready) size(); });
  const lp = $('#loupe'), lx = lp.getContext('2d');
  function drawLoupe() {   // a round magnifier above the finger, when the holes are small on this screen
    const need = loupe && press && press.how !== 'mouse' && pxPerMm() * W.PITCH < 15; lp.style.display = need ? 'block' : 'none'; if (!need) return; const s = 132, k = s / 3.2, X = loupe[0] * innerWidth, Y = loupe[1] * innerHeight, pr = R.getPixelRatio(); lens(X - free.x - k / 2, Y - free.y - k / 2, k, k); R.setViewport(0, 0, s, s); R.setScissor(0, 0, s, s); R.setScissorTest(true); R.render(S, cam); R.setScissorTest(false); R.setViewport(0, 0, innerWidth, innerHeight); lx.drawImage(cv, 0, cv.height - s * pr, s * pr, s * pr, 0, 0, 264, 264); wholeLens(); lx.strokeStyle = 'rgba(255,255,255,.9)'; lx.lineWidth = 2; lx.beginPath(); lx.arc(132, 132, 9, 0, 7); lx.stroke();
    const y = Y - 156 < 4 ? Y + 70 : Y - 156; lp.style.left = clamp(X - s / 2, 4, innerWidth - s - 4) + 'px'; lp.style.top = clamp(y, 4, innerHeight - s - 4) + 'px';
  }
  let t0 = 0, busy = 0, count = 0; const stats = { frames: 0, draws: 0 };
  function render() { drawLoupe(); R.render(S, cam); dirty = false; stats.draws++; }
  function frame(t) {
    requestAnimationFrame(frame); if (lost || document.hidden) { t0 = t; return; } const dt = (t - t0) / 1000; if (dt < (handOn ? 0.024 : 0.012)) return; t0 = t; stats.frames++; if (live.on) tickSim(dt);
    const d = Math.min(dt, 0.05); let go = placeCam(d); if (marks.tick(d)) go = true; for (const m of meshes.values()) if (m.speed && Math.abs(m.speed) > 0.004) { m.a = (m.a || 0) + m.speed * d * 24; m.spin.forEach((h) => h.turn('x', m.a)); go = true; }
    if (full) handUi(); drawMarks(); if (!go && !dirty && !(loupe && press)) { busy = count = 0; return; } render();
    // is this device too slow for so many dots? Then a little less sharp, and at the end without shadows
    if (go && dt < 0.5 && !query.has('q')) { busy += dt; if (++count >= 25) { if (busy / count > 0.05 && slow < 3) { slow++; if (slow === 2) ST.quality(Math.min(ST.level, 1)); if (slow === 3) ST.quality(0); pixels(); moved(); } busy = count = 0; } }
  }
  document.addEventListener('visibilitychange', () => { acc = 0; if (document.hidden) { sound.set(sound.on); save.now(); if (pressed) pushCap(pressed, false); if (handOn) { stopHand(); badWord = true; } } else { if (badWord) { badWord = false; flash('Hand control is off now. Tap My hand to use it again.', 4000); } draw(); } }); addEventListener('pagehide', () => save.now());

  /* ================= loading ================= */
  async function load() {
    const ids = ['breadboard', ...['soco', ...D.TYPES].map((t) => W.PARTS[t].model)], S0 = await Promise.all(ids.map((id) => M.load(id, small))); ['soco', ...D.TYPES].forEach((t, i) => { src[t] = S0[i + 1]; });
    const bb = M.take(S0[0], MM * 1000); bb.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); S.add(bb.root); pictures();
    arrange(); { const m = make('soco'); meshes.set('soco', m); W.pose(m.g, W.parts.get('soco')); S.add(m.g); } ready = true; size(); setView(0, true, true); fromLink() || again(); placeCam(1);
    try { await Promise.race([R.compileAsync(S, cam), new Promise((ok) => setTimeout(ok, 6000))]); } catch (e) { /* done at the first picture instead */ }
    ST.photo.then(moved); ST.wood.then(moved); moved(); $('#load').hidden = true; if (!memo.get('kit', 0) && !query.has('q')) ask(REAL, [['I understand', () => memo.set('kit', 1), 'yes']]); t0 = performance.now(); requestAnimationFrame(frame);
  }
  /* a circuit that somebody sent. What was on the board before is kept among the saved ones */
  function fromLink() {
    const m = /^#c=([\w-]+)$/.exec(location.hash), p = /^#p=(\w{1,20})$/.exec(location.hash); if (!m && !p) return false; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* stays in the address */ }
    if (p) { const q = PRO.get(p[1]); if (!q) return false; again(); if (!project || project.p !== q) beginProject(q); return true; } const doc = D.unpack(m[1]); if (!doc) { setTimeout(() => flash('This link does not hold a circuit I can read.', 4500), 600); return false; }
    const old = meshes.size > 1 ? { doc: readDesk() } : memo.get('now', null), o = old && D.clean(old.doc); if (o && (o.parts.length || o.wires.length)) { const L = saved().filter((s) => s.name !== 'Before the link'); L.unshift({ name: 'Before the link', doc: o }); memo.set('saved', L.slice(0, 30)); }
    project = null; if (live.on) stop(); past.length = 0; const r = setDesk(doc, true); coach(); setView(0, true); setTimeout(() => flash(r.lost.length ? 'The circuit from the link is here. Some parts did not fit.' : 'The circuit from the link is here. Press Run.', 4500), 600); return true;
  }
  addEventListener('hashchange', () => { if (ready) fromLink(); });
  function again() { const k = memo.get('now', null), d = k && D.clean(k.doc); if (d) { const p = typeof k.project === 'string' ? PRO.get(k.project) : null; if (p) project = { p, done: false }; setDesk(d, true); past.length = 0; $('#bUndo').disabled = true; } else project = { p: PRO.list[0], done: false }; coach(); setView(0, true, true); return true; }
  load().catch((e) => { console.error(e); noStart('The kit did not load. Please check the internet connection.'); });

  // for tests: the actions and the state
  window.__studio = { hand(b) { testing = b; $('#cam').classList.toggle('on', b); handLayout(); }, get handy() { return full; }, get dot() { return dotAt; }, under, R, S, cam, W, D, A, live, props, meshes, view, goal, onHand, stats, strips, signAt, free, snap: () => { placeCam(0.016); render(); return cv.toDataURL('image/png'); }, settle: () => { placeCam(10); render(); }, toPx, openDoc, setView, setTool, readDesk, showMe, beginProject, openPanel, select, memo, get parts() { return [...meshes.keys()]; }, get held() { return held; }, get draft() { return draft; }, get project() { return project; }, get program() { return program; }, get tool() { return tool; }, get slow() { return slow; }, get past() { return past.length; } };
})();
