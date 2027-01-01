/* The classroom (SoCo and fufu): levels, courses, the 3D table and the teacher. The lessons are in parts/*.js, the levels in levels.js.
   A lesson has four steps: look at it, open it up piece by piece, see how it works, build it yourself. Nothing is stored or sent. */
(function () {
  'use strict';
  const T = THREE, M = window.SoCoModels, C = window.SoCoClass, V = C.V, base = C.base || '', PI = Math.PI;
  const B = Object.assign({ name: 'SoCo', home: 'controller', lead: 'Open every part in 3D, see how it works, and put it together with your own hands.', units: (n) => `${n} parts and 1 big build`, board: (n) => `${n} parts to open and build`, won: 'You opened and built every part.', play: 'Play freely in the simulation', foot: 'The parts are drawn like the real ones, only larger. The parts in your kit can look a little different.' }, C.brand);
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const opt = new URLSearchParams(location.search), dark = document.documentElement.dataset.theme === 'dark', calm = matchMedia('(prefers-reduced-motion: reduce)').matches, cv = $('#cv'), stage = $('#stage'), panel = $('#panel');
  const level0 = opt.has('q') ? +opt.get('q') : matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4 ? 1 : 2;
  C.missing = []; C.levels.forEach((l) => { l.parts = l.parts.filter((id) => C.parts[id] || (C.missing.push(id), console.warn('no lesson ' + id), false)); }); C.levels = C.levels.filter((l) => l.parts.length); if (!C.parts[B.home]) B.home = C.levels[0].parts[0];
  M.base = base; let ST; try { ST = window.SoCoStage(cv, { base, dark, level: level0 }); } catch (e) { $('#load').textContent = 'This browser could not start 3D graphics. Please try another browser, or a computer or tablet.'; return; }
  const { R, scene: S3, cam } = ST, ctl = new T.OrbitControls(cam, cv); Object.assign(ctl, { enableDamping: true, dampingFactor: 0.08, maxPolarAngle: 1.52, minDistance: 0.5, maxDistance: 60, enablePan: false, zoomToCursor: true });
  let dimTo = 1, dimNow = 1;
  // the teacher: on a wide picture at the left with a speech bubble, on a small one beside the text
  const TE = window.SoCoTeacher(), guide = $('#guide'), bub = $('#bub'); let pad = 0; const act = (n, sec) => { if (n === 'idle') TE.rest('idle'); else TE.pose(n, sec || 2); };

  /* ---------- sound and voice ---------- */
  let ac = null, snd = true, osc = null, voiceOn = true, voice = null;
  const audio = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } return ac; };
  function blip(f, at, len, type, vol) { if (!snd || !audio()) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (at || 0); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || 0.08, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + 0.02); }
  const pop = () => { blip(520, 0, 0.09); blip(780, 0.07, 0.13); }, nope = () => blip(170, 0, 0.22, 'triangle', 0.1), win = () => [523, 659, 784, 1047].forEach((f, i) => blip(f, i * 0.11, 0.3));
  function tone(f, vol) { if (!f || !snd) { if (osc) { const q = osc; osc = null; q.g.gain.setTargetAtTime(0, ac.currentTime, 0.02); setTimeout(() => { try { q.o.stop(); } catch (e) {} }, 150); } return; } if (!osc) { if (!audio()) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; g.gain.value = 0; o.connect(g).connect(ac.destination); o.start(); osc = { o, g }; } osc.o.frequency.value = f; osc.g.gain.setTargetAtTime(Math.min(0.06, vol || 0.02), ac.currentTime, 0.02); }
  // only voices that live on this device are used, so no text leaves it
  const sy = window.speechSynthesis;
  function pickVoice() { if (!sy) return; const l = sy.getVoices().filter((v) => v.localService && /^en/i.test(v.lang)), by = (r) => l.find((v) => r.test(v.lang)); voice = by(/en[-_]IN/i) || by(/en[-_]GB/i) || by(/en[-_]US/i) || l[0] || null; $('#voice').hidden = !voice; }
  if (sy) { pickVoice(); sy.addEventListener && sy.addEventListener('voiceschanged', pickVoice); } else $('#voice').hidden = true;
  let lastSaid = '';
  function say(t) { lastSaid = t; if (!sy) return; sy.cancel(); if (!voiceOn || !voice || !t) return; const u = new SpeechSynthesisUtterance(t.replace(/Ω/g, 'ohms').replace(/→/g, ', ')); u.voice = voice; u.lang = voice.lang; u.rate = 0.95; sy.speak(u); }
  $('#voice').addEventListener('click', (e) => { voiceOn = !voiceOn; e.currentTarget.setAttribute('aria-pressed', voiceOn); e.currentTarget.lastChild.textContent = voiceOn ? 'Teacher’s voice on' : 'Teacher’s voice off'; if (voiceOn) say(lastSaid); else if (sy) sy.cancel(); });
  $('#snd').addEventListener('click', (e) => { snd = !snd; e.currentTarget.setAttribute('aria-pressed', snd); e.currentTarget.lastChild.textContent = snd ? 'Sound on' : 'Sound off'; if (!snd) tone(0); });
  addEventListener('pagehide', () => { if (sy) sy.cancel(); });

  /* ---------- parts on the table ----------
     p.mm: scene steps for one real millimetre. p.k: scene steps for one step of the lesson's own numbers (millimetres for real parts, scene steps for drawn lessons) */
  const got = new Map(), built = new Map(), jobs = new Map(), home = (id) => C.levels.find((l) => l.parts.includes(id));
  const bounds = (o, skip) => { const b = new T.Box3(), q = new T.Box3(); o.updateMatrixWorld(true); o.traverse((m) => { if (!m.isMesh || !m.visible || m.userData.flat || (skip && skip(m))) return; for (let p = m.parent; p && p !== o; p = p.parent) if (!p.visible) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); q.copy(m.isInstancedMesh && m.boundingBox ? m.boundingBox : m.geometry.boundingBox).applyMatrix4(m.matrixWorld); b.union(q); }); return b; };
  const needs = (id) => { const s = C.parts[id], L = new Map(), add = (f, small) => L.set(f + (small ? '*' : ''), [f, small]); if (s.model) add(s.model, 0); s.pieces.forEach((q) => [].concat(q.models || [], q.model || []).forEach((f) => add(f.model || f, 1))); [].concat((s.demo && s.demo.props) || [], s.props || [], C.needs || []).forEach((f) => add(f, 1)); return [...L]; };
  // signs that are drawn onto things need the page's own letters: wait for them, but not for ever
  const letters = Promise.race([Promise.all(['700 40px Fredoka', '600 40px Inter', '700 40px Inter'].map((f) => (document.fonts && document.fonts.load ? document.fonts.load(f) : 0))), new Promise((r) => setTimeout(r, 2500))]).catch(() => 0);
  function load(id) {
    if (!jobs.has(id)) jobs.set(id, Promise.all(needs(id).map(([k, [f, small]]) => (got.has(k) ? 0 : M.load(f, small).then((s) => got.set(k, s)))).concat(letters)).then(async () => { const p = make(id); try { await R.compileAsync(p.root, cam, S3); } catch (e) { /* it is then done at the first picture */ } p.ok = true; return p; }).catch((e) => { jobs.delete(id); throw e; })); return jobs.get(id);
  }
  C.small = (f) => got.get(f + '*'); // a loaded light model, for lessons that draw with real things
  const ready = (id) => built.has(id) && built.get(id).ok;
  function make(id) {
    if (built.has(id)) { const p = built.get(id); built.delete(id); built.set(id, p); return p; }
    const spec = C.parts[id], src = spec.model && got.get(spec.model), real = !!(src || spec.real), p = { id, spec, real, root: new T.Group(), pcs: [], hs: {}, any: {}, whole: {}, grounds: [] }; p.root.rotation.order = 'YXZ';
    if (src) { src.updateMatrixWorld(true); const s = new T.Box3().setFromObject(src).getSize(V()); p.mm = spec.mm || 4.4 / Math.max(s.x, s.z * 1.1, s.y * 1.25) / 1000; } else p.mm = spec.mm || C.unit || 0.025; p.k = real ? p.mm : 1;
    const t = src && M.take(src, p.mm * 1000), v3 = (p.v3 = (a) => V(a[0], a[1], a[2]).multiplyScalar(p.k)), step = real ? 1 : 1 / p.mm;
    p.piece = (n) => { const q = p.pcs.find((x) => x.n === n); if (!q) throw new Error(id + ': no piece ' + n); return q.data; };
    p.h = (a, b) => { const r = b ? p.hs[a] && p.hs[a][b] : p.any[a] || p.whole[a]; if (!r) throw new Error(`${id}: no handle "${a}${b ? '" / "' + b : ''}". There are: ${Object.keys(p.any).join(', ')}; pieces: ${Object.keys(p.whole).join(', ')}`); return r; };
    const contact = (G, to, q) => { if (G) ST.contact(G).then((m) => { if (!m) return; const w = new T.Group(); w.scale.setScalar(p.mm); m.position.y = 0.05; w.add(m); to.add(w); p.grounds.push({ m, of: q, k: 0 }); }); };
    if (src) contact(src.userData.ground, p.root, {});
    let now = null; // the piece that is being made
    /* a real part inside a piece of a big build. at: millimetres; o: { turn, tilt (degrees) } or { q } */
    p.add = (h, f, at, o) => {
      o = o || {}; const s2 = got.get(f + '*'); if (!s2) throw new Error(`${id}: "${f}" is not in props`); const r = M.take(s2, 1, true, p.mm * 1000), w = new T.Group(); at = at || [0, 0, 0]; w.scale.setScalar(1000); w.position.set(at[0], at[1], at[2]);
      if (o.q) w.quaternion.copy(o.q); else w.rotation.set(((o.tilt || 0) * PI) / 180, ((o.turn || 0) * PI) / 180, 0, 'YXZ'); w.add(r.root); (h.g || h).add(w); w.traverse((m) => { if (m.isMesh) m.userData.kept = 1; }); if (now) now.laid.push(w);
      const all = {}; Object.values(r.handles).forEach((H) => Object.assign(all, H)); if (now) { Object.keys(all).forEach((n) => { if (!now.H[n]) now.H[n] = all[n]; }); if (!at[1] && !o.tilt && !o.q) { const c = new T.Group(); c.position.copy(w.position).multiplyScalar(p.mm); c.rotation.y = w.rotation.y; now.g.add(c); contact(s2.userData.ground, c, now.of); } } return { g: w, h: all, r };
    };
    spec.pieces.forEach((s, i) => {
      const g = new T.Group(), H = (p.hs[s.n] = {}), of = {}; let data = g.userData, spots = [];
      if (s.make || s.model || s.models) { const w = real ? new T.Group() : g; if (real) { w.scale.setScalar(p.k); g.add(w); } now = { g, H, of, laid: [] }; if (s.make) s.make(C.builder(w, step), p); else [].concat(s.models || s).forEach((x) => { const r = p.add(w, x.model, x.at, x); if (x.then) x.then(r, p); }); if (s.les && now.laid.length > 1) { g.updateMatrixWorld(true); spots = now.laid.map((o) => bounds(o)); } now = null; if (spec.keep) M.fuse(w, new Set(spec.keep)); data = w.userData; p.whole[s.n] = new M.Handle(w); }
      else { const c = t && t.pieces[s.n]; if (!c) throw new Error(`${id}: the model has no piece "${s.n}". It has: ${t ? Object.keys(t.pieces).join(', ') : 'nothing'}`); g.add(c); Object.assign(H, t.handles[s.n]); p.whole[s.n] = t.whole[s.n]; }
      Object.keys(H).forEach((n) => { if (!p.any[n]) p.any[n] = H[n]; });
      p.root.add(g); const b = bounds(g), q = { i, n: s.n, d: s.d, clue: s.clue, sym: s.sym, les: C.parts[s.les] && home(s.les) ? s.les : null, g, data, box: b, spots: spots.length ? spots : [b], spot: spots[0] || b, mid: b.getCenter(V()), size: b.getSize(V()), out: s.out ? v3(s.out) : null, zoom: s.zoom || 1, pos: V(), to: V(), tip: V(), tp: V(), on: true, sz: 1, ap: 0, put: s.rest && v3(s.rest).toArray(), mats: [] }, m = new Set(), wide = Math.max(q.size.x, q.size.y, q.size.z);
      q.big = spec.kit ? Math.max(1, Math.min(2.3, 1.15 / Math.max(q.size.x, q.size.z, 0.3))) : real ? Math.max(q.zoom, Math.min(14, 0.5 / wide), 1) : 1; g.traverse((o) => { if (o.isMesh && !o.userData.flat) { o.userData.piece = q; m.add(o.material); } }); q.mats = [...m]; p.pcs.push(q); of.q = q;
    });
    if (t) Object.keys(t.pieces).forEach((n) => { if (!p.whole[n]) console.error(`${id}: the piece "${n}" of the model is missing in the lesson`); });
    p.box = new T.Box3(); p.pcs.forEach((q) => p.box.union(q.box)); p.focus = spec.focus ? new T.Box3(v3(spec.focus[0]), v3(spec.focus[1])) : p.box;
    // where the pieces go when the part is opened: as the lesson says, or one above the other
    const gap = p.box.getSize(V()).length() * 0.07; let top = null; p.pcs.forEach((q, i) => { const h = (q.size.y * q.zoom) / 2; if (!q.out) { if (!real) q.out = V(0, (spec.gap || 0.62) * i, 0); else q.out = V(0, i ? Math.max(gap, (top == null ? q.mid.y - h : top) + gap - (q.mid.y - h)) : 0, 0); } if (Math.abs(q.out.x) + Math.abs(q.out.z) < 0.4) top = Math.max(top == null ? -1e9 : top, q.mid.y + h + q.out.y); });
    p.picks = p.pcs.some((q) => q.les); p.root.visible = false; S3.add(p.root); built.set(id, p); return p;
  }
  /* only the last few parts stay in the graphics memory */
  function trim(keep) { for (const [id, p] of built) { if (built.size <= 5) return; if (keep.includes(id) || p === S.p || !p.ok) continue; built.delete(id); jobs.delete(id); S3.remove(p.root); const m = new Set(); p.root.traverse((o) => { if (o.isMesh) { m.add(o.material); if (o.userData.flat || o.geometry.userData.mine || (o.geometry.userData.drawn && !o.userData.kept && !o.geometry.userData.kept)) o.geometry.dispose(); } }); m.forEach((x) => { M.all.delete(x); x.dispose(); }); if (p.spec.model) { M.forget(p.spec.model); got.delete(p.spec.model); } } }
  const small0 = (n) => n.replace(/^[A-Z](?=[a-z]+\b)/, (c) => c.toLowerCase());      // Breadboard -> breadboard, but SoCo, LED and AI stay
  const plain = (q) => q.mats.forEach(M.plain), xray = (q, o) => q.mats.forEach((k) => M.see(k, o));

  /* ---------- camera ---------- */
  let moved = false, fly = null, lastFit = null;
  function fit(box, dir, o) { lastFit = [box.clone(), dir.clone(), o]; const w = (o && o.whole) || box, s = w.getSize(V()); ST.span(w.getCenter(V()).setY(s.y * 0.35), Math.max(1, (s.length() / 2) * ((o && o.span) || 1))); if (moved && !(o && o.force)) return; moved = false; place(false); }
  function place(now) {
    if (!lastFit) return; const W = stage.clientWidth, H = stage.clientHeight, free = (W - pad) / W; cam.clearViewOffset(); const [box, d0, o] = lastFit, dir = d0.clone().normalize(), tgt = box.getCenter(V()), P0 = cam.position.clone(), q = V(), up = V(), right = V(), tan = Math.tan((cam.fov * PI) / 360), wide = cam.aspect > 1.15, mx = ((o && o.mx) || (S.p && S.p.spec.kit ? 1.84 : wide ? 1.62 : 1.8)) * free, my = (o && o.my) || 1.6; let dist = 6;
    for (let n = 0; n < 14; n++) { cam.position.copy(tgt).addScaledVector(dir, dist); cam.lookAt(tgt); cam.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let k = 0; k < 8; k++) { q.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).project(cam); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); } right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1); tgt.addScaledVector(right, ((x0 + x1) / 2) * dist * tan * cam.aspect).addScaledVector(up, ((y0 + y1) / 2) * dist * tan); dist = Math.min(ctl.maxDistance, Math.max(0.6, dist * Math.max((x1 - x0) / mx, (y1 - y0) / my))); }
    if (pad) cam.setViewOffset(W, H, -pad / 2, 0, W, H); const P1 = tgt.clone().addScaledVector(dir, dist); if (now || calm) { cam.position.copy(P1); ctl.target.copy(tgt); fly = null; } else { cam.position.copy(P0); fly = { a: P0, b: P1, c: ctl.target.clone(), d: tgt, t: 0 }; }
  }
  ctl.addEventListener('start', () => { moved = true; fly = null; stage.classList.add('used'); });
  $('#reset').addEventListener('click', () => { moved = false; S.flip = 0; place(false); });
  $('#flip') && $('#flip').addEventListener('click', () => { S.flip = S.flip ? 0 : 1; moved = false; place(false); });
  function size() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); const was = pad; pad = w >= 700 && h >= 400 && !opt.has('bare') && !document.body.classList.contains('handfull') ? Math.round(Math.max(225, Math.min(330, w * 0.27))) : 0; document.body.classList.toggle('side', !!pad); stage.style.setProperty('--pad', pad + 'px'); if (pad) cam.setViewOffset(w, h, -pad / 2, 0, w, h); else cam.clearViewOffset(); if (!!was !== !!pad) seat(); if (S.p && S.phase === 'build' && !S.finished) spread(); if (!moved) place(true); }

  /* ---------- lesson state ---------- */
  const S = { view: 'home', lv: null, id: null, p: null, phase: '', k: 0, done: {}, vals: {}, finished: false, wrong: 0, flip: 0, fl: 0, since: 0 };
  const PH = { meet: 'Look', open: 'Open it', work: 'How it works', build: 'Build it' }, PF = { meet: 'Look', open: 'Step by step', work: 'Try it', build: 'Build it' }, step = (s, x) => (s.fwd ? PF[x] : s.kit && x === 'work' ? 'Run it' : PH[x]), order = (s) => (s.kit ? ['meet', 'build', 'work'] : s.shut ? ['meet', 'work'] /* this part is not opened, in no step */ : ['meet', 'open', 'work', 'build']);
  const level = (n) => C.levels.find((l) => l.id === n), viewDir = (p, y) => { const v = p.spec.view || [0.55, 0.5, 1]; return V(v[0], y || v[1], v[2]); };
  let X = null;

  function leave() {
    tone(0); if (S.p && X) { const d = S.p.spec.demo; if (d && d.stop) d.stop(S.p, X); [X._g, X.fix].forEach((G) => { G.parent && G.parent.remove(G); G.traverse((m) => { if (m.geometry && !m.userData.kept && !m.geometry.userData.kept) m.geometry.dispose(); if (m.material) { M.all.delete(m.material); if (m.material.map && m.material.map !== glowT && !m.userData.kept) m.material.map.dispose(); m.material.dispose(); } }); }); ST.spots.forEach((l) => { l.intensity = 0; }); } X = null; dimTo = 1; drag = null; S.lift = 0; S.flip = 0;
    if (S.p) { const p = S.p; p.root.rotation.set(0, 0, 0); p.yaw = p.fl = 0; p.root.position.set(0, 0, 0); Object.values(p.hs).forEach((H) => Object.values(H).forEach((h) => h.reset())); Object.values(p.whole).forEach((h) => h.reset()); p.pcs.forEach((q) => { plain(q); q.g.visible = true; q.on = true; q.g.rotation.set(0, 0, 0); }); }
  }
  function show(id) { if (S.p) S.p.root.visible = false; S.p = id ? make(id) : null; if (S.p) { ST.scale(S.p.mm, S.p.spec.mat);  S.p.root.visible = true; S.p.pcs.forEach((q) => { q.to.set(0, 0, 0); q.pos.set(0, 0, 0); q.sz = 1; }); } }
  /* the models of a part are fetched when it is needed; until then the old picture stays, with a note */
  let turn = 0; const lab = $('#busy'), showOf = (l) => (C.parts[l.show] ? l.show : l.parts[0]);
  function go(view, o) {
    o = o || {}; const id = view === 'home' || view === 'page' ? B.home : view === 'level' ? showOf(level(o.lv)) : o.id, n = ++turn; if (ready(id)) { lab.hidden = true; return enter(view, o, id); }
    lab.hidden = false; lab.textContent = 'Getting the part…'; lab.className = '';
    load(id).then(() => { if (n === turn) { lab.hidden = true; enter(view, o, id); } }, (e) => { console.error(e); if (n === turn) { lab.textContent = 'The part could not be loaded. Tap here to try again.'; lab.className = 'bad'; lab.onclick = () => go(view, o); const l = $('#load'); if (l) l.remove(); } });
  }
  function enter(view, o, id) {
    leave(); S.view = view; S.hot = null; S.note = null; S.finished = false; S.wrong = 0; moved = false; stage.dataset.view = view; slow.wait = 1.2;
    if (view !== 'lesson') { S.phase = ''; act('wave', 3); show(id); fit(S.p.focus, viewDir(S.p, S.p.picks ? 0 : 0.6), S.p.picks ? { mx: 1.9, my: 1.8 } : null); S.page = view === 'page' ? o.id : null; if (view === 'level') S.lv = level(o.lv); else S.lv = null; S.first = null; if (S.p.picks) for (const x of (S.lv ? S.lv.parts : C.levels.flatMap((l) => l.parts))) if (!S.done[x] && (S.first = S.p.pcs.find((q) => q.les === x))) break; S.over = null; trim([id, B.home]); render(); hash(); return; }
    S.lv = level(o.lv); S.id = id; show(id); trim([id]); phase(o.phase || 'meet', 0, true);
    const nx = S.lv.parts[S.lv.parts.indexOf(id) + 1]; if (nx) setTimeout(() => { if (S.id === id) load(nx).catch(() => {}); }, 1500); // the next part is fetched in advance
  }
  const hash = () => { const h = S.view === 'home' ? '' : S.view === 'page' ? '#' + S.page : S.view === 'level' ? '#level' + S.lv.id : `#level${S.lv.id}/${S.id}/${S.phase}`; try { history.replaceState(null, '', location.pathname + location.search + h); } catch (e) {} };
  const revealed = () => (S.p.spec.fwd ? S.p.pcs.slice() : S.p.pcs.slice().reverse()); // outside first, or step by step from the first piece
  function phase(ph, k, fresh) {
    if (!fresh) leave(); moved = false; S.up = false; S.phase = ph; S.k = k || 0; S.finished = false; S.wrong = 0; S.hot = null; S.quiz = null; const p = S.p, s = p.spec;
    if (ph === 'meet') { p.pcs.forEach((q) => q.to.set(0, 0, 0)); fit(p.focus, viewDir(p)); say(`${s.n}. ${s.what}`); act('wave', 2); }
    if (ph === 'open') openTo(S.k);
    if (ph === 'work') startDemo();
    if (ph === 'build') startBuild();
    render(); hash();
  }

  /* ---------- open it up ---------- */
  function openTo(k) {
    const p = S.p, L = revealed(); S.k = Math.max(0, Math.min(L.length - 1, k)); if (p.spec.fwd) L.forEach((q, i) => { const was = q.g.visible && S.up; q.g.visible = i <= S.k; q.to.set(0, 0, 0); if (i === S.k && !was && i) q.pos.copy(q.out); }); else L.forEach((q, i) => { q.to.copy(i <= S.k ? q.out : V()); }); S.up = true; S.hot = L[S.k]; S.since = clock;
    aim(); say(`${S.hot.n}. ${S.hot.d}`); act('point', 2.2);
  }
  const at = (q, b) => { const z = q.to.lengthSq() > 1e-6 ? q.zoom : 1; return b.copy(q.box).translate(V().copy(q.mid).negate()).applyMatrix4(new T.Matrix4().makeScale(z, z, z)).translate(q.mid).translate(q.to); };
  function aim() {
    const p = S.p, wide = cam.aspect > 1.15; if (p.spec.fwd) return fit(p.focus, viewDir(p), wide ? { mx: 1.5, my: 1.5 } : { mx: 1.7, my: 1.5 });
    // the piece that comes off and what is left of the part; at the end everything
    const b = new T.Box3(), t = new T.Box3(), L = revealed(), end = S.k === L.length - 1; L.forEach((q, i) => { if (end || i >= S.k) b.union(at(q, t)); }); if (p.spec.focus && !end) { const f = p.focus.clone(); f.expandByPoint(b.min.clone().max(p.focus.min)).expandByPoint(b.max.clone().min(p.focus.max.clone().add(S.hot.to))); f.union(at(S.hot, t).intersect(p.focus.clone().translate(S.hot.to))); b.copy(f); }
    fit(b, viewDir(p, Math.min(p.spec.view ? p.spec.view[1] : 0.5, 0.45)), wide ? { mx: 1.35, my: 1.66 } : { mx: 1.6, my: 1.5 });
  }

  /* ---------- how it works ---------- */
  const glowT = C.canvas(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 'rgba(255,255,255,1)'], [0.2, 'rgba(255,255,255,.6)'], [0.5, 'rgba(255,255,255,.18)'], [1, 'rgba(255,255,255,0)']].forEach((s) => g.addColorStop(s[0], s[1])); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const P3 = (a, y, z) => (Array.isArray(a) ? a : [a, y, z]);
  function tools(p) {
    const g = new T.Group(), fix = new T.Group(), mm = p.real ? 1 : 1 / p.mm, run = [], size = p.box.getSize(V()).length() / p.k; g.scale.setScalar(p.k); fix.scale.setScalar(p.k); p.root.add(g); S3.add(fix); // fix: things that stay on the table when the model moves
    const b = C.builder(g, mm); let spots = 0;
    const q = { _g: g, fix, b, B: C.builder(fix, mm), t: 0, run, tone, say, pop, mm: p.mm, size, dim: (k) => { dimTo = k; }, look: (box, view, o) => { moved = false; fit(new T.Box3(p.v3(box[0]), p.v3(box[1])), view ? V(...view) : viewDir(p, 0.6), o); },
      glow(c, s, x, y, z) { const m = new T.Sprite(new T.SpriteMaterial({ map: glowT, color: c, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); m.scale.set(s, s, 1); m.position.set(...P3(x, y, z)); m.userData.flat = 1; g.add(m); return { m, material: m.material, set(k) { m.material.opacity = Math.max(0, Math.min(1, k)); return this; }, colour(c2) { m.material.color.set(c2); return this; }, at(...a) { m.position.set(...P3(...a)); return this; } }; },
      spot(c, a, reach) { const l = ST.spots[spots++ % 2], r = (reach || size) * p.k; l.color.set(c); l.distance = r * 2.2; const v = V(...a); run.push(() => { l.position.copy(v); g.localToWorld(l.position); }); return { set(k) { l.intensity = k * 5 * (r / 3) * (r / 3); return this; }, colour(c2) { l.color.set(c2); return this; } }; },
      flow(pts, n, c, s, o) {
        const cu = new T.CatmullRomCurve3(pts.map((a) => V(a[0], a[1], a[2])), false, 'catmullrom', o && o.round != null ? o.round : 0.2), m = new T.InstancedMesh(new T.SphereGeometry((s || (p.real ? size * 0.02 : 0.11)) / 2, 14, 10), new T.MeshBasicMaterial({ color: c || '#ffd21f', toneMapped: false, depthTest: !(o && o.over) }), n), x = new T.Object3D(); cu.arcLengthDivisions = Math.max(200, pts.length * 12); m.frustumCulled = false; m.visible = false; m.userData.flat = 1; if (o && o.over) m.renderOrder = 9; g.add(m); let sp = 0, u = 0;
        run.push((dt) => { m.visible = sp !== 0; if (!sp) return; u = (((u + sp * dt) % 1) + 1) % 1; for (let i = 0; i < n; i++) { cu.getPointAt((u + i / n) % 1, x.position); x.updateMatrix(); m.setMatrixAt(i, x.matrix); } m.instanceMatrix.needsUpdate = true; }); return { set(s2) { sp = s2 || 0; return this; }, colour(c2) { m.material.color.set(c2); return this; } };
      },
      waves(o, dir, c, len, s) { const L = [], D = V(...dir).normalize(), r = s || (p.real ? size * 0.09 : 0.3); len = len || (p.real ? size * 0.6 : 1.7); run.push((dt) => { for (let i = L.length - 1; i >= 0; i--) { const w = L[i]; w[1] += dt / 0.9; if (w[1] >= 1) { g.remove(w[0]); w[0].geometry.dispose(); w[0].material.dispose(); L.splice(i, 1); continue; } w[0].position.set(...o).addScaledVector(D, w[1] * len); w[0].scale.setScalar((0.7 + w[1] * 0.9) * (0.5 + w[2] * 0.6)); w[0].material.opacity = 0.75 * (1 - w[1]); } }); return { send(k) { const m = new T.Mesh(new T.TorusGeometry(r, r * 0.07, 10, 56), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.75, depthWrite: false })); m.position.set(...o); m.quaternion.setFromUnitVectors(V(0, 0, 1), D); m.userData.flat = 1; g.add(m); L.push([m, 0, k == null ? 1 : k]); } }; },
      wire: (pts, c, d, o) => b.wire(pts, (d || (p.real ? 1.3 : 0.06)) / 2, c || '#c8201d', Object.assign({ m: 'plastic' }, o)),
      shape: (geo, c, a, o) => b.put(geo, c, a[0], a[1], a[2], o),
      prop(f, a, deg, k) { const s = got.get(f + '*'); if (!s) throw new Error(`${p.id}: "${f}" is not in props`); const w = new T.Group(), r = M.take(s, 1, true, p.mm * 1000 * (k || 1)); w.scale.setScalar((p.real ? 1000 : p.mm * 1000) * (k || 1)); w.position.set(...(a || [0, 0, 0])); w.rotation.y = ((deg || 0) * PI) / 180; w.add(r.root); g.add(w); w.traverse((m) => { if (m.isMesh) m.userData.kept = 1; }); const all = {}; Object.values(r.handles).forEach((H) => Object.assign(all, H)); return { g: w, r, h: (n) => { if (!all[n] && !r.whole[n]) throw new Error(`${f}: no handle ${n}`); return all[n] || r.whole[n]; } }; },
      screen(w, h, x, y, z, W, H, o) { const c = document.createElement('canvas'); c.width = W; c.height = H; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const e = Math.min(w, h); b.box(w + e * 0.16, h + e * 0.16, e * 0.12, '#1b1e25', x, y, z - e * 0.063, o && o.r ? { r: o.r } : null); const m = b.put(new T.PlaneGeometry(w, h), '#fff', x, y, z, Object.assign({ mat: new T.MeshBasicMaterial({ map: t, toneMapped: false }), flat: true }, o)); return { m, draw(f) { f(c.getContext('2d'), W, H); t.needsUpdate = true; } }; },
      meter(x, y, z, s) { const a = P3(x, y, z), w = (Array.isArray(x) ? y : s) || (p.real ? size * 0.3 : 1.9), h = w * 0.6; const sc = q.screen(w, h, a[0], a[1] + h * 0.66, a[2], 380, 230); b.box(w * 0.7, h * 0.12, w * 0.3, '#1b1e25', a[0], a[1] + h * 0.06, a[2] - w * 0.06); let was = ''; return { set(k, t) { const key = Math.round(k * 60) + t; if (key === was) return; was = key; sc.draw((c, W, H) => { c.fillStyle = '#0c1a15'; c.fillRect(0, 0, W, H); c.fillStyle = '#7dffa8'; let f = 92; do { c.font = `700 ${f}px Inter, Verdana, sans-serif`; f -= 4; } while (c.measureText(t).width > W - 40 && f > 20); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, W / 2, 84); c.fillStyle = '#24382f'; C.rr(c, 26, 158, W - 52, 40, 20); c.fill(); c.fillStyle = '#ffc531'; C.rr(c, 26, 158, Math.max(40, (W - 52) * Math.max(0, Math.min(1, k))), 40, 20); c.fill(); }); } }; },
      lamp(c, x, y, z) { b.cyl(0.24, 0.26, 0.09, '#23262d', x, y + 0.05, z); for (const e of [-1, 1]) b.rod(0.02, 0.02, 0.3, '#cfd4dc', x + e * 0.07, y + 0.22, z, { m: 'metal' }); const m = b.turn([[0, 0], [0.2, 0], [0.2, 0.06], [0.17, 0.07], [0.17, 0.26], [0.11, 0.38], [0, 0.42]], c, x, y + 0.36, z, { op: 0.9, em: c, ei: 0.05 }), h = q.glow(c, 1.9, x, y + 0.56, z); return { set(k) { m.material.emissiveIntensity = 0.05 + k * 1.3; h.set(k); } }; },
    }; return q;
  }
  function eye(j) {
    const p = S.p, e = (p.spec.demo.eyes || [])[j]; if (!e || !X) return; S.eye = j; S.fol = null; moved = false; if (!e[1]) return fit(...X.all); let b; if (e[1] === 'follow') { b = p.focus.clone().translate(p.root.position); S.fol = p.root.position.clone(); } else b = new T.Box3(p.v3(e[1][0]), p.v3(e[1][1]));
    fit(b, e[2] ? V(...e[2]) : viewDir(p), { mx: 1.7, my: 1.6, span: e[1] === 'follow' ? 1 : 2.2, whole: e[1] === 'follow' ? X.all[0] : null });
  }
  function startDemo() {
    const p = S.p, d = p.spec.demo; p.pcs.forEach((q) => q.to.set(0, 0, 0)); X = tools(p); S.vals = {}; (d.ui || []).forEach((u) => { if (S.vals[u.k] == null) S.vals[u.k] = u.type === 'btn' ? 0 : u.v || 0; });
    p.pcs.forEach((q) => { if ((d.hide || []).includes(q.n)) q.g.visible = false; const o = d.xray && d.xray[q.n]; if (o != null) xray(q, o); }); [].concat(d.hide || [], Object.keys(d.xray || {})).forEach((n) => { if (!p.pcs.some((q) => q.n === n)) console.error(`${p.id}: hide or xray names a piece "${n}" that is not there`); });
    d.start && d.start(p, X); S.lift = d.lift || 0; if (d.lift) p.root.position.y = d.lift * p.k; d.tick && d.tick(p, X, S.vals, 0.016); X.run.forEach((f) => f(0));
    const b = d.box ? new T.Box3(p.v3(d.box[0]), p.v3(d.box[1])) : p.spec.focus ? p.focus : bounds(p.root); S.eye = 0; S.fol = null; X.all = [b, d.view ? V(...d.view) : viewDir(p, p.spec.kit ? 0 : 0.5), cam.aspect > 1.15 && !p.spec.kit ? { mx: 1.55, my: 1.6 } : null]; fit(...X.all); say(d.t); act('point', 2.5);
  }

  /* ---------- build it ---------- */
  function startBuild() { const p = S.p; p.pcs.forEach((q, i) => { q.on = i === 0; q.to.set(0, 0, 0); }); S.k = 1; spread(); ask(); }
  const next = () => S.p.pcs.find((q) => !q.on);
  function ask() { const q = next(); S.wrong = 0; S.hot = null; if (!q) return finish(); say(`Find the piece that ${q.clue}.`); }
  // the loose pieces lie in rows in front of the thing that is being built
  function spread() {
    const p = S.p, L = p.pcs.filter((q, i) => i), n = L.length, tall = (r) => Math.max(...r.map((q) => q.size.y * q.big)) * 0.5, mix0 = L.map((q, i) => L[(i * 5 + 2) % n]), mix = mix0.filter((q) => !q.put), use = new Set(mix0).size === n ? mix : L.filter((q) => !q.put).reverse(), wide = cam.aspect > 1.15, gap = p.real && !p.spec.kit ? 0.32 : 0.45, base = p.pcs[0].box.clone(), all = p.box, max = p.spec.row && wide ? p.spec.row * p.k : Math.max(wide ? 7 : 3.4, (all.max.x - all.min.x) * (wide ? 1.35 : 1), ...use.map((q) => q.size.x)), sx = (q) => q.size.x * q.big;
    let rows = [[]], w = 0; use.forEach((q) => { if (w + sx(q) > max && rows[rows.length - 1].length) { rows.push([]); w = 0; } rows[rows.length - 1].push(q); w += sx(q) + gap; });
    let z = Math.min(all.max.z, base.max.z + 0.9) + 0.55; rows.forEach((r, ri) => { if (ri) z += tall(r); const W = r.reduce((s, q) => s + sx(q) + gap, -gap), D = Math.max(...r.map((q) => q.size.z * q.big)); let x = (p.spec.kit ? (p.spec.mid || 0) * p.k : (p.focus.min.x + p.focus.max.x) / 2) - W / 2; r.forEach((q) => { q.rest = V(x + sx(q) / 2 - q.mid.x, 0.005 + (q.size.y * q.big) / 2 - q.mid.y, z + D / 2 - q.mid.z); x += sx(q) + gap; }); z += D + 0.4; });
    L.forEach((q) => { if (q.put) q.rest = V(...q.put); }); const b = p.focus.clone(), t = new T.Box3(); L.forEach((q) => { q.to.copy(q.on ? V() : q.rest); t.copy(q.box).translate(q.rest); if (p.spec.focus) { t.min.x = Math.max(t.min.x, q.rest.x + p.focus.min.x - 1); t.max.x = Math.min(t.max.x, q.rest.x + p.focus.max.x + 1); } b.union(t); }); fit(b, V(0, p.spec.kit ? 1.25 : 1.05, 1), { mx: 1.86, my: 1.72 });
  }
  function attempt(q) {
    if (S.phase !== 'build' || q.on || S.finished) return; const want = next(); audio(); if (q !== want && q.sym && q.sym === want.sym) { const a = q.mid.clone().add(q.rest), b = want.mid.clone().add(want.rest), c = q.mid.clone().add(q.pos), d = want.mid.clone().add(want.pos); want.rest.copy(a).sub(want.mid); q.rest.copy(b).sub(q.mid); want.pos.copy(c).sub(want.mid); q.pos.copy(d).sub(q.mid); q.to.copy(q.rest); q = want; }
    if (q === want) { q.on = true; q.to.set(0, 0, 0); pop(); act('cheer', 1); S.note = ['ok', `Yes! ${q.n}.`]; S.k++; ask(); } else { S.wrong++; nope(); act('think', 2); q.shake = 0.5; q.to.copy(q.rest); if (S.wrong >= 3) S.hot = want; S.note = ['no', `That is the ${q.n.toLowerCase()}: ${low(q.d)} We need the piece that ${want.clue}.`]; say(`Not yet. That is the ${q.n}.`); }
    render();
  }
  const low = (t) => { const s = t.split('. ')[0].replace(/\.$/, ''); return s.charAt(0).toLowerCase() + s.slice(1) + '.'; };
  function finish() { S.finished = true; S.hot = null; S.done[S.id] = 1; win(); act('cheer', 3); const s = S.p.spec; say(s.kit ? 'Well done! Everything is in its place. Now let us run it.' : `Well done! ${s.win || `You built the ${small0(s.n)}.`}`); moved = false; fit(S.p.focus, viewDir(S.p)); }
  // drag a piece onto the table model, or tap it
  const ray = new T.Raycaster(), ndc = new T.Vector2(); let drag = null;
  const point = (e) => { const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(ndc, cam); };
  function pieceAt(e) {
    if (S.view !== 'lesson' || S.phase !== 'build' || S.finished) return null; point(e); const r = cv.getBoundingClientRect(), b = new T.Box3(), m = new T.Matrix4(), hit = V(); let best = null, bd = 1e9;
    S.p.pcs.forEach((q) => { if (q.on) return; b.copy(q.box).translate(V().copy(q.mid).negate()).applyMatrix4(m.makeScale(q.sz, q.sz, q.sz)).translate(q.mid).translate(q.pos).expandByScalar(0.02); if (ray.ray.intersectBox(b, hit)) { const d = hit.distanceTo(cam.position) + b.getSize(V()).length() * 0.5; if (d < bd) { bd = d; best = q; } } }); if (best) return best;
    bd = 30; S.p.pcs.forEach((q) => { if (q.on) return; const c = q.mid.clone().add(q.pos).project(cam), d = Math.hypot(((c.x + 1) / 2) * r.width - (e.clientX - r.left), ((1 - c.y) / 2) * r.height - (e.clientY - r.top)); if (d < bd) { bd = d; best = q; } }); return best; // small pieces: near is good enough
  }
  /* on the first pages the things in the box (or on the desk) open their lesson */
  const picks = () => S.view !== 'lesson' && S.view !== 'page' && S.p && S.p.picks; let tap = null;
  function pickAt(e) {
    if (!picks()) return null; point(e); const r = cv.getBoundingClientRect(), b = new T.Box3(), hit = V(); let best = null, bd = 1e9;
    S.p.pcs.forEach((q) => { if (q.les) q.spots.forEach((o) => { b.copy(o).expandByScalar(0.03); if (ray.ray.intersectBox(b, hit)) { const d = hit.distanceTo(cam.position); if (d < bd) { bd = d; best = q; q.spot = o; } } }); }); if (best) return best;
    bd = 26; S.p.pcs.forEach((q) => { if (q.les) q.spots.forEach((o) => { const c = o.getCenter(V()).project(cam), d = Math.hypot(((c.x + 1) / 2) * r.width - (e.clientX - r.left), ((1 - c.y) / 2) * r.height - (e.clientY - r.top)); if (d < bd) { bd = d; best = q; q.spot = o; } }); }); return best;
  }
  stage.addEventListener('pointerdown', (e) => { if (e.target !== cv || e.button) return; const q = pickAt(e); tap = q ? { q, id: e.pointerId, x: e.clientX, y: e.clientY } : null; if (q) S.over = q; }, true);
  addEventListener('pointerup', (e) => { const t = tap; if (!t || e.pointerId !== t.id) return; tap = null; if (picks() && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 9) { audio(); pop(); go('lesson', { lv: home(t.q.les).id, id: t.q.les }); } else if (e.pointerType !== 'mouse') S.over = null; });
  cv.addEventListener('pointerleave', () => { if (!tap) S.over = null; });
  stage.addEventListener('pointerdown', (e) => { if (e.target !== cv || e.button || drag) return; const q = pieceAt(e); if (!q) return; e.stopPropagation(); e.preventDefault(); audio(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} const c = q.mid.clone().add(q.pos), n = cam.getWorldDirection(V()); drag = { q, id: e.pointerId, x: e.clientX, y: e.clientY, pl: new T.Plane().setFromNormalAndCoplanarPoint(n, c), far: false }; }, true);
  stage.addEventListener('touchstart', (e) => { if (drag) e.stopPropagation(); }, { capture: true, passive: true });
  addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) { if (e.target === cv && e.pointerType === 'mouse' && !e.buttons) { if (picks()) { S.over = pickAt(e); cv.style.cursor = S.over ? 'pointer' : ''; } else cv.style.cursor = pieceAt(e) ? 'grab' : ''; } return; } if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) drag.far = true; if (!drag.far) return; point(e); const h = V(); if (ray.ray.intersectPlane(drag.pl, h)) { const q = drag.q; q.to.copy(h.sub(q.mid)); q.to.y = Math.max(q.to.y, (q.size.y * q.big) / 2 - q.mid.y); q.pos.copy(q.to); } });
  addEventListener('pointerup', (e) => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (S.phase !== 'build') return; if (!d.far) { attempt(d.q); return; }
    const r = cv.getBoundingClientRect(), b = S.p.focus, v = V(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let k = 0; k < 8; k++) { v.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).project(cam); const X1 = r.left + ((v.x + 1) / 2) * r.width, Y1 = r.top + ((1 - v.y) / 2) * r.height; x0 = Math.min(x0, X1); x1 = Math.max(x1, X1); y0 = Math.min(y0, Y1); y1 = Math.max(y1, Y1); }
    if (e.clientX > x0 - 30 && e.clientX < x1 + 30 && e.clientY > y0 - 30 && e.clientY < y1 + 30) attempt(d.q); else d.q.to.copy(d.q.rest);
  });
  addEventListener('pointercancel', () => { if (drag) { drag.q.to.copy(drag.q.rest); drag = null; } });

  /* ---------- the panel ---------- */
  const n1 = (x) => (x >= 20 ? Math.round(x) : x >= 1 ? Math.round(x * 2) / 2 : Math.round(x * 100) / 100), real = (p) => { if (!p.real || p.spec.kit) return ''; if (p.spec.size) return p.spec.size; const s = p.box.getSize(V()).divideScalar(p.mm), a = [s.x, s.z, s.y].map(n1); return `${a[0]} × ${a[1]} × ${a[2]} mm`; };
  let words = ''; const T_ = (t) => { words = t; return `<div class="say"><i class="seat" aria-hidden="true"></i><p>${t}</p></div>`; };
  function seat() { const s = !pad && $('#body .seat'); if (s) { if (TE.el.parentNode !== s) s.appendChild(TE.el); } else if (TE.el.parentNode !== guide) guide.appendChild(TE.el); }
  function speak() { const n = S.phase === 'build' && S.view === 'lesson' && !S.finished && S.note, t = (n ? `<b class="${n[0]}">${esc(n[1])}</b>` : '') + `<span>${words}</span>`; if (bub.innerHTML !== t) { bub.innerHTML = t; bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); } seat(); }
  function render() {
    let h = '', nav = ''; if (TE.el.parentNode && TE.el.parentNode !== guide) guide.appendChild(TE.el); const fl = $('#flip'); if (fl) fl.hidden = !(S.view === 'lesson' && S.phase === 'meet' && S.p.real && !S.p.spec.kit);
    if (S.view === 'home') h = `<h2>Welcome to the ${B.name} classroom</h2>${T_(`Hello! I am your teacher. ${B.lead} ${B.ask && picks() ? B.ask : picks() ? 'Tap a part in the picture, or choose a level.' : C.levels.length > 1 ? 'Choose a level.' : 'Press Level 1 to begin.'}`)}` + C.levels.map((l) => { const n = l.parts.filter((i) => S.done[i]).length; return `<button class="lv" style="--c:${l.c}" data-lv="${l.id}"><b>${l.n}</b><strong>${esc(l.t)}</strong><span>${esc(l.d)}</span><small>${(l.units || B.units)(l.parts.length - 1)}${n ? ` · ${n} done` : ''}${l.plan ? ' · planned kit' : ''}</small></button>`; }).join('') + (B.links || []).map((l) => { const t = `<b>${esc(l.n)}</b><span>${esc(l.d)}</span>`; return l.href ? `<a class="lv" style="--c:${l.c}" href="${l.href}">${t}</a>` : `<button class="lv" style="--c:${l.c}" data-page="${l.page}">${t}</button>`; }).join('');
    if (S.view === 'page') { const g = B.pages[S.page]; h = `<button class="back" data-act="home">← ${B.back || 'All levels'}</button><h2>${esc(g.n)}</h2>${T_(esc(g.t))}${g.list.map(([n, L]) => `<h3>${esc(n)}</h3><ul class="soon">${L.map((x) => `<li>${esc(x)}<small>${esc(g.soon)}</small></li>`).join('')}</ul>`).join('')}`; }
    if (S.view === 'level') {
      const l = S.lv, first = l.parts.find((i) => !S.done[i]) || l.parts[0], any = l.parts.some((i) => S.done[i]), all = l.parts.every((i) => S.done[i]), up = level(l.id + 1);
      h = `<button class="back" data-act="home">← ${B.back || 'All levels'}</button><h2>${l.n}: ${esc(l.t)}</h2>${T_(all ? `Well done! ${l.n} is complete. ${B.won}` : `${esc(l.d)} ${any ? 'Shall we go on?' : 'Shall we start?'}${picks() ? ' Tap a part in the picture, or press the button.' : ''}`)}${l.note ? `<p class="plan">${esc(l.note)}</p>` : ''}${l.plan ? '<p class="plan">This kit is still being planned. The final parts can look different.</p>' : ''}${all ? `<div class="won"><b>★ ${l.n} is complete!</b><p>${B.won}</p></div>` : ''}${all && up ? `<button class="btn go" data-lv="${up.id}">Go to ${up.n} ›</button>` : ''}<button class="btn ${all ? 'ghost' : 'go'}" data-les="${first}">${all ? 'Take the course again' : any ? 'Go on with the course' : 'Take the course'}</button>${l.play ? `<a class="btn ghost" href="${l.play}">${B.play}</a>` : ''}<h3>In this course</h3><ol class="les">${l.parts.map((i, k) => { const s = C.parts[i]; return `<li><button data-les="${i}" class="${S.done[i] ? 'ok' : ''} ${s.kit || s.star ? 'big' : ''}"><i>${S.done[i] ? '✓' : s.kit || s.star ? '★' : k + 1}</i><b>${esc(s.n)}</b><span>${esc(s.tag)}</span></button></li>`; }).join('')}</ol><p class="foot">${l.foot || B.foot}</p>`;
    }
    if (S.view === 'lesson') {
      const p = S.p, s = p.spec, O = order(s), oi = O.indexOf(S.phase), ids = S.lv.parts, me = ids.indexOf(S.id), after = ids[me + 1], big = real(p);
      h = `<button class="back" data-act="level">← ${S.lv.n}: ${S.lv.all || 'all parts'}</button><h2>${esc(s.n)}</h2><ol class="steps">${O.map((x, i) => `<li><button data-ph="${x}" ${x === S.phase ? 'aria-current="step"' : ''} class="${i < oi ? 'ok' : ''}"><i>${i < oi ? '✓' : i + 1}</i>${step(s, x)}</button></li>`).join('')}</ol>`;
      if (S.phase === 'meet') { h += T_(esc(s.what)) + (big ? `<p class="real"><b>Real size</b> ${esc(big)}</p>` : '') + (s.fwd ? `<p class="lead">${esc(s.lead || 'Look at the table. Then we go through it step by step.')}</p>` : s.kit ? `<p class="lead">You need ${p.pcs.length} things. Look at how they fit, then build it yourself.</p>` : s.shut ? '<p class="lead">Turn it round with your finger or the mouse, and go close to it.</p>' : `<p class="lead">There are ${p.pcs.length} pieces inside. Turn it round with your finger or the mouse, go close to it, then open it.</p>`); nav = [me ? ['‹ Back', 'prevpart'] : null, [s.kit ? 'Build it ›' : s.fwd ? 'Step by step ›' : s.shut ? 'How it works ›' : 'Open it up ›', 'nextph']]; }
      if (S.phase === 'open') { const L = revealed(), q = L[S.k], end = S.k === L.length - 1; h += `<p class="count">${s.fwd ? 'Step' : 'Piece'} ${S.k + 1} of ${L.length}</p><h3 class="pn">${esc(q.n)}</h3>${T_(esc(q.d) + (q.zoom > 1 ? ` <i class="z">Shown ${q.zoom} times larger.</i>` : ''))}<div class="chips">${L.map((x, i) => `<button data-pc="${i}" class="${i <= S.k ? 'seen' : ''}" ${i === S.k ? 'aria-current="true"' : ''}>${esc(x.n)}</button>`).join('')}</div>${end ? `<label class="rng">Pull it apart and push it together<input type="range" id="pull" min="0" max="100" value="${s.fwd ? 0 : 100}"></label>` : ''}`; nav = [['‹ Back', 'prevpc'], [end ? (s.fwd ? 'Try it ›' : 'How it works ›') : s.fwd ? 'Next step ›' : 'Next piece ›', end ? 'nextph' : 'nextpc']]; }
      if (S.phase === 'work') {
        const d = s.demo; h += T_(esc(d.t)) + `<div class="ctl">${(d.ui || []).map((u, i) => { const v = S.vals[u.k]; if (u.type === 'range') return `<label class="rng">${esc(u.label)} <output>${v}${u.unit || ''}</output><input type="range" data-u="${i}" min="${u.min}" max="${u.max}" step="${u.step}" value="${v}"></label>`; if (u.type === 'toggle') return `<button class="btn2" data-u="${i}" aria-pressed="${!!v}">${esc(v ? u.on : u.off)}</button>`; if (u.type === 'pick') return `<div class="pick" role="group" aria-label="${esc(u.label)}">${u.list.map((t, j) => `<button data-u="${i}" data-j="${j}" aria-pressed="${v === j}">${esc(t)}</button>`).join('')}</div>`; return `<button class="btn2" data-u="${i}">${esc(u.label)}</button>`; }).join('')}</div>${d.eyes ? `<div class="pick eyes" role="group" aria-label="Look closer">${d.eyes.map((e, j) => `<button data-eye="${j}" aria-pressed="${S.eye === j}">${esc(e[0])}</button>`).join('')}</div>` : ''}<p class="read" id="read" aria-live="polite">${d.read(S.vals, X)}</p>`;
        const z = s.quiz; if (z) { const r = (S.id.length + z[0].length) % 3, A = [1, 2, 3].map((x) => z[((x + r) % 3) + 1]); h += `<section class="quiz"><h3>Quick question</h3><p>${esc(z[0])}</p>${A.map((a) => `<button data-a="${z.indexOf(a)}" class="${S.quiz && S.quiz.includes(z.indexOf(a)) ? (z.indexOf(a) === 1 ? 'good' : 'bad') : ''}">${esc(a)}</button>`).join('')}<p class="note" role="status">${S.quiz ? (S.quiz.includes(1) ? 'Right!' : 'Not this one. Look at the model and try again.') : ''}</p></section>`; }
        nav = s.kit ? [['‹ Build again', 'prevph'], ['Finish the level ›', 'level']] : s.shut ? [['‹ Back', 'prevph'], [after ? `Next: ${C.parts[after].n} ›` : 'Finish ›', 'seen']] : [['‹ Back', 'prevph'], ['Now you build it ›', 'nextph']];
      }
      if (S.phase === 'build') {
        if (S.finished) { h += T_(`Well done! ${s.kit ? 'Everything is in its place. Now let us run it.' : esc(s.win || `You built the ${small0(s.n)}.`)}`) + `<div class="won"><b>★ Well done!</b><p>${s.kit ? 'Everything is in its place. Now run it.' : s.win ? esc(s.win) : `You built the ${esc(s.n)} from ${p.pcs.length} pieces.`}</p></div>`; nav = [['Build again', 'again'], s.kit ? ['Run it ›', 'nextph'] : after ? [`Next: ${C.parts[after].n} ›`, 'nextpart'] : ['Finish ›', 'level']]; }
        else { const q = next(), L = p.pcs.filter((x) => !x.on); h += `<p class="count">${p.pcs.length - L.length} of ${p.pcs.length} in place</p>${T_(`Your turn! Find the piece that <b>${esc(q.clue)}</b>. Drag it to the model, or tap it.`)}<div class="chips pick2">${L.slice().sort((a, b) => a.n.localeCompare(b.n)).map((x) => `<button data-put="${x.i}" class="${S.hot === x ? 'hot' : ''}">${esc(x.n)}</button>`).join('')}</div><p class="note ${S.note ? S.note[0] : ''}" role="status">${S.note ? esc(S.note[1]) : ''}</p>`; nav = [['‹ Back', 'prevph'], ['Give me a hint', 'hint', 'soft']]; }
      }
    }
    const keep = document.activeElement && panel.contains(document.activeElement) ? document.activeElement : null, key = keep && ['data-u', 'data-put', 'data-pc', 'data-ph', 'data-a', 'data-act', 'data-eye'].map((a) => (keep.hasAttribute(a) ? `[${a}="${keep.getAttribute(a)}"]${keep.dataset.j != null ? `[data-j="${keep.dataset.j}"]` : ''}` : '')).join('');
    $('#body').innerHTML = h; speak(); const nv = $('#nav'); nv.hidden = !nav; nv.innerHTML = nav ? nav.filter(Boolean).map((n, i, a) => `<button class="btn ${i === a.length - 1 && n[2] !== 'soft' ? 'go' : 'ghost'}" data-act="${n[1]}">${esc(n[0])}</button>`).join('') : '';
    if (key) { const f = panel.querySelector(key) || nv.querySelector('.btn:last-child'); if (f) f.focus({ preventScroll: true }); } const w = S.view + S.id + S.phase + (S.phase === 'open' ? '' : S.finished); if (w !== lastView) { lastView = w; $('#body').scrollTop = 0; }
  }
  let lastView = '';
  const ACT = {
    seen: () => { S.done[S.id] = 1; const L = S.lv.parts; if (L[L.indexOf(S.id) + 1]) ACT.nextpart(); else ACT.level(); },   // a part that is not opened counts as done here
    home: () => go('home'), level: () => go('level', { lv: S.lv.id }), nextph: () => { const O = order(S.p.spec); S.note = null; phase(O[O.indexOf(S.phase) + 1]); }, prevph: () => { const O = order(S.p.spec); S.note = null; phase(O[O.indexOf(S.phase) - 1]); },
    nextpc: () => { openTo(S.k + 1); render(); }, prevpc: () => { if (S.k) { openTo(S.k - 1); render(); } else phase('meet'); }, again: () => { S.note = null; phase('build'); },
    nextpart: () => go('lesson', { lv: S.lv.id, id: S.lv.parts[S.lv.parts.indexOf(S.id) + 1] }), prevpart: () => go('lesson', { lv: S.lv.id, id: S.lv.parts[S.lv.parts.indexOf(S.id) - 1] }),
    hint: () => { const q = next(); if (!q) return; S.hot = q; S.note = ['ok', `It is the ${q.n.toLowerCase()}. It is glowing on the table.`]; say(`It is the ${q.n}.`); render(); },
  };
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; audio(); const D = b.dataset;
    if (D.act) ACT[D.act](); else if (D.page) go('page', { id: D.page }); else if (D.lv) go('level', { lv: +D.lv }); else if (D.les) go('lesson', { lv: S.lv.id, id: D.les }); else if (D.ph) { S.note = null; phase(D.ph); } else if (D.eye) { eye(+D.eye); render(); } else if (D.pc) { openTo(+D.pc); render(); } else if (D.put) { attempt(S.p.pcs[+D.put]); }
    else if (D.a) { S.quiz = S.quiz || []; if (!S.quiz.includes(+D.a)) S.quiz.push(+D.a); if (+D.a === 1) { pop(); act('cheer', 1.5); say('Right!'); } else { nope(); act('think', 1.5); } render(); }
    else if (D.u) { const u = S.p.spec.demo.ui[+D.u]; if (u.type === 'toggle') { S.vals[u.k] = S.vals[u.k] ? 0 : 1; render(); } else if (u.type === 'pick') { S.vals[u.k] = +D.j; render(); } else if (u.type === 'btn') S.vals[u.k] = u.val; }
  });
  const hold = (e, on) => { const b = e.target.closest && e.target.closest('[data-u]'), u = b && S.p.spec.demo.ui[+b.dataset.u]; if (u && u.type === 'hold') { S.vals[u.k] = on; b.classList.toggle('down', !!on); reads(); } };
  panel.addEventListener('pointerdown', (e) => hold(e, 1)); panel.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-u]')) e.preventDefault(); });
  const release = () => { if (S.phase !== 'work' || !S.p) return; (S.p.spec.demo.ui || []).forEach((u) => { if (u.type === 'hold' && S.vals[u.k]) { S.vals[u.k] = 0; $$('.down').forEach((b) => b.classList.remove('down')); reads(); } }); }; addEventListener('pointerup', release); addEventListener('pointercancel', release);
  panel.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) hold(e, 1); }); panel.addEventListener('keyup', release);
  panel.addEventListener('input', (e) => {
    if (e.target.id === 'pull') { const k = e.target.value / 100; S.p.pcs.forEach((q) => { q.g.visible = true; }); S.p.pcs.forEach((q) => q.to.copy(q.out).multiplyScalar(k)); S.hot = null; return; }
    if (e.target.dataset.u) { const u = S.p.spec.demo.ui[+e.target.dataset.u]; S.vals[u.k] = +e.target.value; e.target.closest('label').querySelector('output').textContent = e.target.value + (u.unit || ''); reads(); }
  });
  const reads = () => { const r = $('#read'); if (r && X) { const t = S.p.spec.demo.read(S.vals, X); if (r._t !== t) { r._t = t; r.innerHTML = t; } } };

  /* ---------- names in the picture, and the ruler ---------- */
  const tags = $('#tags'), svg = $('#lines'), pool = [], rule = $('#rule');
  /* The line of a name ends on the piece itself, also when the piece is a ring, a cable or half hidden. As soon as the picture stands still, a small hidden picture in which every piece has one flat colour of its own tells where each piece can be seen. */
  const tipT = new T.WebGLRenderTarget(240, 160), tipM = [], was = V(), v4 = V(), bgc = new T.Color(); let quiet = 0, tipP = null, tipN = -1;
  function tips(p, w, h) {
    const W = 240, H = Math.max(60, Math.min(360, Math.round((W * h) / w))), off = [], bg = S3.background, sh = R.shadowMap.autoUpdate, mask = cam.layers.mask, a = R.getClearAlpha(); R.getClearColor(bgc); if (tipT.height !== H) tipT.setSize(W, H);
    S3.traverse((o) => { if (o.isLight) o.layers.enable(7); }); // the same lamps as in the big picture, so that no material has to be made again
    p.pcs.forEach((q) => { const m = (tipM[q.i] = tipM[q.i] || new T.MeshBasicMaterial({ color: new T.Color().setRGB((q.i + 1) / 255, 0, 0), side: T.DoubleSide, toneMapped: false, fog: false })); q.g.traverse((o) => { if (!o.isMesh || o.userData.flat) return; o.layers.enable(7); off.push([o, o.material]); o.material = m; }); });
    const VP = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), IV = VP.clone().invert(), at = p.pcs.map((q) => { const c = q.mid.clone().add(q.pos), n = c.clone().applyMatrix4(VP); return { q, c, z: n.z, x: ((n.x + 1) / 2) * W, y: ((n.y + 1) / 2) * H, s: q.sz, d: 1e9, b: null }; });
    try { S3.background = null; R.shadowMap.autoUpdate = false; cam.layers.set(7); R.setRenderTarget(tipT); R.setClearColor(0, 0); R.render(S3, cam); } finally { off.forEach(([o, m]) => { o.material = m; }); S3.background = bg; R.shadowMap.autoUpdate = sh; cam.layers.mask = mask; R.setRenderTarget(null); R.setClearColor(bgc, a); }
    R.readRenderTargetPixelsAsync(tipT, 0, 0, W, H, new Uint8Array(W * H * 4)).then((B) => {
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = (y * W + x) * 4, k = B[i], o = at[k - 1]; if (!o) continue; const inner = (B[i - 4] === k) + (B[i + 4] === k) + (B[i - W * 4] === k) + (B[i + W * 4] === k), d = Math.hypot(x + 0.5 - o.x, y + 0.5 - o.y) + (4 - inner) * 4; if (d < o.d) { o.d = d; o.b = [x + 0.5, y + 0.5]; } }
      at.forEach((o) => { if (!o.b || o.d < 1) o.q.tip.set(0, 0, 0); else o.q.tip.set((o.b[0] / W) * 2 - 1, (o.b[1] / H) * 2 - 1, o.z).applyMatrix4(IV).sub(o.c).divideScalar(o.s); });
    }, () => {});
  }
  function names() {
    const p = S.p, w = stage.clientWidth, h = stage.clientHeight, small = w < 560, build = S.phase === 'build' && !S.finished, open = S.phase === 'open', L = [];
    if (S.view === 'lesson' && p && (open || build)) p.pcs.forEach((q) => { if (build ? q.on : small ? q !== S.hot : false) return; if (open && !small && q.to.lengthSq() < 0.01 && q !== S.hot && q.i) return; if (build && small && (p.spec.kit || (p.spec.fwd && p.pcs.length > 6))) return; const c = q.mid.clone().add(q.pos).project(cam), e = q.mid.clone().add(q.pos); if (open && q !== S.hot && (Math.abs(c.x) > 1.02 || Math.abs(c.y) > 1)) return; if (open) v4.copy(q.tp.lerp(q.tip, 0.25)).multiplyScalar(q.sz).add(e).project(cam); if (build) { e.y -= (q.size.y * q.sz) / 2; e.z += (q.size.z * q.sz) / 2; e.project(cam); } L.push({ q, x: ((c.x + 1) / 2) * w, y: ((1 - c.y) / 2) * h, by: build ? ((1 - e.y) / 2) * h : 0, ex: ((v4.x + 1) / 2) * w, ey: ((1 - v4.y) / 2) * h }); });
    // the picture has stood still for a moment: look where the pieces can be seen
    if (S.view === 'lesson' && open && !small && p) { const d = cam.position.distanceToSquared(was); if (tipP !== p || tipN !== S.k || fly || d > 4e-6 * was.distanceToSquared(ctl.target) || p.pcs.some((q) => q.pos.distanceToSquared(q.to) > 2e-5)) { tipP = p; tipN = S.k; was.copy(cam.position); quiet = 0; } else if (++quiet === 3) tips(p, w, h); } else quiet = 0;
    if (picks() && !(p.spec.lid && p.lid < 0.85)) p.pcs.forEach((q) => { if (q !== S.over && q !== S.first) return; const o = q.spot, c = o.getCenter(V()), e = c.clone(); e.y = o.min.y; e.z = o.max.z; c.project(cam); e.project(cam); L.push({ q, x: ((c.x + 1) / 2) * w, y: ((1 - c.y) / 2) * h, by: ((1 - e.y) / 2) * h }); });
    while (pool.length < L.length) { const t = document.createElement('span'), N = (n, c) => { const x = document.createElementNS('http://www.w3.org/2000/svg', n); if (c) x.setAttribute('class', c); svg.appendChild(x); return x; }; tags.appendChild(t); pool.push({ t, k: N('line', 'under'), l: N('line'), o: N('circle') }); }
    pool.forEach((o, i) => { const on = i < L.length; o.t.hidden = !on; o.k.style.display = o.l.style.display = o.o.style.display = on && open && !small ? '' : 'none'; });
    L.forEach((o, i) => { const e = pool[i], z = open && o.q.zoom > 1 && o.q.to.lengthSq() > 1e-6 ? ` (${o.q.zoom}× larger)` : '', n = (picks() && o.q === S.first && o.q !== S.over ? (Object.keys(S.done).length ? 'Next: ' : 'Start here: ') : '') + o.q.n + z; if (e.n !== n) { e.n = n; e.t.textContent = n; e.w = 0; } const c = o.q === S.hot || (o.q === S.over && picks()) ? 'hot' : ''; if (e.c !== c) { e.c = c; e.t.className = c; e.w = 0; } if (!e.w) { e.w = e.t.offsetWidth; e.h = e.t.offsetHeight; } o.w = e.w; o.h = e.h; o.e = e; });
    if (open) { const side = [[], []], mid = (w + pad) / 2; L.forEach((o, i) => { o.i = i; side[Math.abs(o.x - mid) > w * 0.05 ? (o.x < mid ? 0 : 1) : o.q.i % 2].push(o); }); side.forEach((A, s) => { A.sort((a, b) => a.y - b.y); let y = 60; A.forEach((o) => { o.ty = Math.max(y, Math.min(h - 24, o.y)); y = o.ty + o.h + 6; }); let over = y + 4 - h; for (let i = A.length - 1; i >= 0 && over > 0; i--) A[i].ty -= over; A.forEach((o) => { o.tx = small ? w / 2 : s ? Math.min(w - o.w / 2 - 10, Math.max(w * 0.8, o.x + 70 + o.w / 2)) : Math.max(pad + o.w / 2 + 10, Math.min(pad + (w - pad) * 0.2, o.x - 70 - o.w / 2)); if (small) o.ty = h - 26; }); }); }
    else { L.sort((a, b) => a.by - b.by); L.forEach((o) => { o.tx = Math.max(pad + o.w / 2 + 4, Math.min(w - o.w / 2 - 4, o.x)); o.ty = Math.min(h - 16, o.by + 14); }); for (let n = 0; n < 5; n++) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = Math.abs(a.tx - b.tx) - (a.w + b.w) / 2, dy = Math.abs(a.ty - b.ty) - (a.h + 2); if (dx < 3 && dy < 0) { (a.ty <= b.ty ? b : a).ty += -dy; } } }
    L.forEach((o) => { const e = o.e; e.t.style.transform = `translate(${Math.round(o.tx - o.w / 2)}px,${Math.round(o.ty - o.h / 2)}px)`; if (open && !small) { const s = o.tx > o.x ? -1 : 1, c = o.q === S.hot ? 'hot' : ''; [e.k, e.l].forEach((l) => { l.setAttribute('x1', o.ex); l.setAttribute('y1', o.ey); l.setAttribute('x2', o.tx + (s * o.w) / 2); l.setAttribute('y2', o.ty); }); e.o.setAttribute('cx', o.ex); e.o.setAttribute('cy', o.ey); e.o.setAttribute('r', c ? 4.5 : 3.5); if (e.lc !== c) { e.lc = c; e.l.setAttribute('class', c); e.o.setAttribute('class', c); } } });
    if (rule) { const on = S.view === 'lesson' && p && p.real; rule.hidden = !on; if (on) { const px = (h / 2 / Math.tan((cam.fov * PI) / 360) / cam.position.distanceTo(ctl.target)) * p.mm; let n = 1; for (const x of [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200]) { n = x; if (x * px > 56) break; } const W = Math.round(n * px); if (rule._w !== W || rule._n !== n) { rule._w = W; rule._n = n; rule.style.width = W + 'px'; rule.lastChild.textContent = n >= 10 ? n / 10 + ' cm' : n + ' mm'; } } }
  }

  /* ---------- loop ---------- */
  new ResizeObserver(size).observe(stage);
  let last = performance.now(), clock = 0, shown = false; const slow = { n: 0, t: 0, wait: 3 };
  function frame(now) {
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; clock += dt; const p = S.p;
    if (fly) { fly.t = Math.min(1, fly.t + dt / 0.85); const k = fly.t < 0.5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2; cam.position.lerpVectors(fly.a, fly.b, k); ctl.target.lerpVectors(fly.c, fly.d, k); if (fly.t >= 1) fly = null; }
    if (p) {
      const e = calm ? 1 : 1 - Math.pow(0.0015, dt), e2 = 1 - Math.pow(0.01, dt), build = S.phase === 'build' && !S.finished, open = S.phase === 'open', les = S.view === 'lesson', gone = les ? ((open ? p.pcs.filter((q) => q.to.lengthSq() > 1e-6).length : build ? p.pcs.filter((q) => !q.on).length : S.phase === 'work' ? p.pcs.filter((q) => !q.g.visible || (p.spec.demo.xray && p.spec.demo.xray[q.n] != null)).length * 1.5 : 0) / Math.max(1, p.pcs.length - 1)) ** (open || build ? 0.4 : 1) : 0;   // with the lid off, most of the light already comes in
      p.pcs.forEach((q) => {
        const off = open ? q.to.lengthSq() > 1e-6 : build && !q.on; q.pos.lerp(q.to, e); q.sz += ((off ? (build ? q.big : q.zoom) : 1) - q.sz) * e; q.g.scale.setScalar(q.sz); q.g.position.copy(q.mid).multiplyScalar(1 - q.sz).add(q.pos); if (q.shake > 0) { q.shake -= dt; q.g.position.x += Math.sin(q.shake * 50) * 0.06; } if (S.hot === q && build) q.g.position.y += 0.1 + Math.sin(clock * 5) * 0.08;
        q.ap += ((off ? 1 : Math.min(1, gone)) - q.ap) * e2; const s = clock - S.since, hot = S.hot === q && les ? (build ? 0.55 + 0.35 * Math.sin(clock * 5) : open && p.pcs.length > 1 ? 0.8 * Math.max(0, 1 - Math.abs(s - 0.55) / 0.55) + 0.5 * Math.max(0, 1 - Math.abs(s - 1.7) / 0.55) : 0) : picks() ? (q === S.over ? 0.7 : q === S.first ? 0.2 + 0.18 * Math.sin(clock * 3) : 0) : 0; q.mats.forEach((m) => { const u = m.userData.u; if (u) { u.uApart.value = q.ap; u.uHot.value = hot; } });
      });
      p.grounds.forEach((c) => { const on = c.of.q ? Math.max(0, 1 - c.of.q.pos.length() / 0.5) : (open || build || S.lift || S.flip ? 0 : 1); c.k += (on - c.k) * Math.min(1, dt * 7); c.m.material.opacity = c.k; c.m.visible = c.k > 0.01; });
      S.fl += (S.flip - S.fl) * (calm ? 1 : 1 - Math.pow(0.01, dt)); if (S.fl < 0.001) S.fl = 0; const sway = (S.view !== 'lesson' || (les && S.phase === 'meet' && !p.spec.kit)) && !p.picks && !moved && !calm ? Math.sin(clock * 0.45) * 0.3 : null;
      if (p.spec.lid) { p.lid = calm ? 1 : Math.min(1, (p.lid == null ? -0.35 : p.lid) + dt / 1.3); const k = Math.max(0, p.lid); p.any.lid.turn(p.spec.lid.axis || 'x', (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2) * (p.spec.lid.open * PI) / 180); }
      if (sway != null) p.yaw = sway; const round = C.stands && C.stands.includes(p.id) && !p.spec.kit; if (sway != null || (round && (S.fl || p.fl))) p.root.rotation.y = (p.yaw || 0) + (round ? S.fl * PI : 0);
      if (!round && (S.fl || p.fl)) { const c = p.box.getCenter(V()), s = p.box.getSize(V()); p.root.rotation.x = S.fl * PI; const y = -c.y * Math.cos(S.fl * PI) + c.y; p.root.position.y = y + Math.sin(S.fl * PI) * s.length() * 0.3; } p.fl = S.fl;
      if (X) { X.t += dt; if (!X.bad) try { if (p.spec.demo.tick) p.spec.demo.tick(p, X, S.vals, dt); X.run.forEach((f) => f(dt)); reads(); } catch (err) { X.bad = 1; console.error(`${p.id}: ${err.stack || err}`); } /* one bad demo must not freeze the page */ if (S.fol) { const d = p.root.position.clone().sub(S.fol); S.fol.copy(p.root.position); [cam.position, ctl.target, ...(fly ? [fly.a, fly.b, fly.c, fly.d] : [])].forEach((v) => v.add(d)); } }
    }
    dimNow += (dimTo - dimNow) * Math.min(1, dt * 6); if (dimNow !== ST.dimmed) { ST.dimmed = dimNow; ST.dim(Math.abs(dimNow - 1) < 0.002 ? 1 : dimNow); }
    TE.tick(now); TE.talk(sy && sy.speaking && voiceOn); ctl.update(); const d = cam.position.distanceTo(ctl.target); cam.near = d * 0.03; cam.far = d * 3 + 150; cam.updateProjectionMatrix(); R.render(S3, cam); names(); if (!shown) { shown = true; const l = $('#load'); if (l) l.remove(); }
    // a weak device gets a simpler picture by itself
    if (slow.wait > 0) slow.wait -= dt; else if (!document.hidden && raw < 0.5) { slow.t += raw; if (++slow.n >= 50) { const ms = (slow.t / slow.n) * 1000; slow.n = slow.t = 0; if (ST.level && ms > (ST.level > 1 ? 30 : 42) && !opt.has('q')) { ST.quality(ST.level - 1); size(); slow.wait = 2; } } }
    requestAnimationFrame(frame);
  }
  // an address typed or pasted while the page is open; an address that is no longer there leads to the first page
  if (B.pages) addEventListener('hashchange', () => location.reload());
  function start() { const m = /^#level(\d)(?:\/(\w+)(?:\/(\w+))?)?$/.exec(location.hash), l = m && level(+m[1]), id = l && m[2] && l.parts.includes(m[2]) && m[2]; size(); load(id || (l ? showOf(l) : B.home)).then(() => { if (id) go('lesson', { lv: l.id, id, phase: order(C.parts[id]).includes(m[3]) ? m[3] : 'meet' }); else if (l) go('level', { lv: l.id }); else if (B.pages && B.pages[location.hash.slice(1)]) go('page', { id: location.hash.slice(1) }); else go('home'); size(); place(true); requestAnimationFrame((t) => { last = t; frame(t); }); }, (e) => { console.error(e); const x = $('#load'); x.innerHTML = 'The parts could not be loaded.<br><button class="btn go" onclick="location.reload()">Try again</button>'; }); }
  start();
  /* for the hand control (../hand/hand.js): turn and zoom the picture as a drag and a wheel do */
  const swing = (dx, dy, k) => { const o = cam.position.clone().sub(ctl.target), q = new T.Spherical().setFromVector3(o); q.theta -= dx; q.phi = Math.min(ctl.maxPolarAngle, Math.max(0.05, q.phi - dy)); q.radius = Math.min(ctl.maxDistance, Math.max(ctl.minDistance, q.radius / k)); cam.position.setFromSpherical(q).add(ctl.target); moved = true; fly = null; stage.classList.add('used'); };
  window.socoClass = { turn: (dx, dy) => swing(dx, dy, 1), zoom: (k) => swing(0, 0, k), S, cam, go, phase, eye: (j) => { eye(j); render(); }, C, make, load, ready, bounds, ST, R, act: (n) => ACT[n](), put: (i) => attempt(S.p.pcs[i]), next, at: (i) => { const q = S.p.pcs[i], r = cv.getBoundingClientRect(), v = q.mid.clone().add(q.pos).project(cam); return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]; }, settle() { moved = false; fly = null; place(true); if (S.p) S.p.pcs.forEach((q) => { q.pos.copy(q.to); q.sz = S.phase === 'open' ? (q.to.lengthSq() > 1e-6 ? q.zoom : 1) : S.phase === 'build' && !q.on ? q.big : 1; q.ap = q.sz > 1 || q.to.lengthSq() > 1e-6 ? 1 : q.ap; }); if (S.p && S.p.spec.lid) S.p.lid = 1; S.since = -9; }, set: (k, v) => { S.vals[k] = v; reads(); }, look(b, v) { moved = false; fit(new T.Box3(S.p.v3(b[0]), S.p.v3(b[1])), V(...v), { mx: 1.9, my: 1.9 }); fly = null; place(true); }, info: () => R.info.render, still: (on) => { S.still = on; } };
})();
