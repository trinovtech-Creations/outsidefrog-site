/* SoCo classroom: levels, courses, the 3D table and the teacher. The parts are in level1.js, level2.js and level3.js.
   A lesson has four steps: look at it, open it up piece by piece, see how it works, build it yourself. Nothing is stored or sent. */
(function () {
  'use strict';
  const C = window.SoCoClass, B = Object.assign({ name: 'SoCo', home: 'controller', lead: 'Open every part in 3D, see how it works, and put it together with your own hands.', units: (n) => `${n} parts and 1 big build`, board: (n) => `${n} parts to open and build`, won: 'You opened and built every part.', play: 'Play freely in the simulation', foot: 'The parts are drawn large and simple, to show how they work. The real ones look a little different.' }, C.brand), V = C.V, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const dark = document.documentElement.dataset.theme === 'dark', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = $('#cv'), stage = $('#stage'), panel = $('#panel');
  let R; try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); if (!R.getContext()) throw 0; } catch (e) { $('#load').textContent = 'This browser could not start 3D graphics. Please try another browser, or a computer or tablet.'; return; }
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S3 = new THREE.Scene(); S3.background = new THREE.Color(dark ? '#0c1424' : '#cfe6ff');
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 200), ctl = new THREE.OrbitControls(cam, cv); Object.assign(ctl, { enableDamping: true, maxPolarAngle: 1.5, minDistance: 1.5, maxDistance: 34, enablePan: false });
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a96a8, 0.8), sun = new THREE.DirectionalLight(0xffffff, 0.75); sun.position.set(4, 11, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); S3.add(hemi, sun);
  OFM.studio(R, S3, { hemi, sun, mood: 'bench' });
  const lum = { h: hemi.intensity, s: sun.intensity, e: null }; let dimTo = 1, dimNow = 1;

  /* ---------- the classroom ---------- */
  const desk = OFM.desk(22, 11); desk.position.set(0, 0, 2.4); desk.receiveShadow = true; S3.add(desk);
  const room = OFM.room({ style: 'class', width: 22, wall: '#cfe8ff', wallDark: '#2b4272', props: false, glow: 0.45 }); room.position.set(0, 0, -3.1); room.userData.setDark(dark); S3.add(room);
  const mat = OFM.deskMat(12.5, 8.2, '#3f7f78'); mat.position.set(0, 0, 2.1); S3.add(mat);
  const board = document.createElement('canvas'); board.width = 1240; board.height = 520; const boardTex = new THREE.CanvasTexture(board); boardTex.anisotropy = 8;
  const boardG = new THREE.Group(); { const g = boardG; g.position.set(-1.4, 1.9, -3.66); S3.add(g); const f = new THREE.Mesh(OFM.softBox(6.5, 2.84, 0.12), C.mat('#c98f52')); f.receiveShadow = true; const m = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 2.6), new THREE.MeshBasicMaterial({ map: boardTex })); m.position.z = 0.07; const t = new THREE.Mesh(OFM.softBox(6.5, 0.08, 0.26), C.mat('#b57c42')); t.position.set(0, -1.44, 0.14); g.add(f, m, t); }
  const teacher = OFM.person({ style: 'bun', glasses: true, shirt: '#ff6f59', pants: '#34405a', hair: '#241c18' }); teacher.scale.setScalar(2.5); teacher.position.set(3.3, -1.15, -3.15); teacher.rotation.y = -0.22; S3.add(teacher);
  let pose = 'wave', poseEnd = 3; const act = (n, sec) => { pose = n; poseEnd = T + (sec || 2); };
  function writeBoard(title, lines, col) {
    const x = board.getContext('2d'), W = board.width, H = board.height; x.fillStyle = '#23594c'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(255,255,255,.035)'; for (let i = 0; i < 9; i++) x.fillRect((i * 173) % W, 0, 60, H);
    x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = col || '#ffd76a'; let f = 88; do { x.font = `700 ${f}px Fredoka, Arial, sans-serif`; f -= 4; } while (x.measureText(title).width > W - 110); x.fillText(title, 55, 90); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(55, 146, W - 110, 4);
    lines.slice(0, 4).forEach((l, i) => { x.fillStyle = l.on ? '#ffffff' : 'rgba(255,255,255,.66)'; let q = 54; do { x.font = `${l.on ? 700 : 500} ${q}px Fredoka, Arial, sans-serif`; q -= 3; } while (x.measureText(l.t).width > W - 190 && q > 20); x.fillText((l.ok ? '✓ ' : l.on ? '➜ ' : '•  ') + l.t, 60, 205 + i * 80); }); boardTex.needsUpdate = true;
  }

  /* ---------- sound and voice ---------- */
  let ac = null, snd = true, osc = null, voiceOn = true, voice = null;
  const audio = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } return ac; };
  function blip(f, at, len, type, vol) { if (!snd || !audio()) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (at || 0); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || 0.08, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + 0.02); }
  const pop = () => { blip(520, 0, 0.09); blip(780, 0.07, 0.13); }, nope = () => blip(170, 0, 0.22, 'triangle', 0.1), win = () => [523, 659, 784, 1047].forEach((f, i) => blip(f, i * 0.11, 0.3));
  function tone(f, vol) { if (!f || !snd) { if (osc) { const q = osc; osc = null; q.g.gain.setTargetAtTime(0, ac.currentTime, 0.02); setTimeout(() => { try { q.o.stop(); } catch (e) {} }, 150); } return; } if (!osc) { if (!audio()) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; g.gain.value = 0; o.connect(g).connect(ac.destination); o.start(); osc = { o, g }; } osc.o.frequency.value = f; osc.g.gain.setTargetAtTime(vol, ac.currentTime, 0.02); }
  // only voices that live on this device are used, so no text leaves it
  const sy = window.speechSynthesis;
  function pickVoice() { if (!sy) return; const l = sy.getVoices().filter((v) => v.localService && /^en/i.test(v.lang)), by = (r) => l.find((v) => r.test(v.lang)); voice = by(/en[-_]IN/i) || by(/en[-_]GB/i) || by(/en[-_]US/i) || l[0] || null; $('#voice').hidden = !voice; }
  if (sy) { pickVoice(); sy.addEventListener && sy.addEventListener('voiceschanged', pickVoice); } else $('#voice').hidden = true;
  let lastSaid = '';
  function say(t) { lastSaid = t; if (!sy) return; sy.cancel(); if (!voiceOn || !voice || !t) return; const u = new SpeechSynthesisUtterance(t.replace(/Ω/g, 'ohms').replace(/→/g, ', ')); u.voice = voice; u.lang = voice.lang; u.rate = 0.95; sy.speak(u); }
  $('#voice').addEventListener('click', (e) => { voiceOn = !voiceOn; e.currentTarget.setAttribute('aria-pressed', voiceOn); e.currentTarget.lastChild.textContent = voiceOn ? 'Teacher’s voice on' : 'Teacher’s voice off'; if (voiceOn) say(lastSaid); else if (sy) sy.cancel(); });
  $('#snd').addEventListener('click', (e) => { snd = !snd; e.currentTarget.setAttribute('aria-pressed', snd); e.currentTarget.lastChild.textContent = snd ? 'Sound on' : 'Sound off'; if (!snd) tone(0); });
  addEventListener('pagehide', () => { if (sy) sy.cancel(); });

  /* ---------- parts on the table ---------- */
  const built = {};
  const bounds = (o, skip) => { const b = new THREE.Box3(), q = new THREE.Box3(); o.updateMatrixWorld(true); o.traverse((m) => { if (!m.isMesh || !m.visible || (skip && skip(m))) return; for (let p = m.parent; p && p !== o; p = p.parent) if (!p.visible) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); q.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); b.union(q); }); return b; };
  function make(id) {
    if (built[id]) return built[id]; const spec = C.parts[id], p = { id, spec, root: new THREE.Group(), pcs: [] };
    p.piece = (n) => { const q = p.pcs.find((x) => x.n === n); if (!q) throw new Error(id + ': no piece ' + n); return q.g.userData; };
    const co = () => p.pcs.find((q) => q.g.userData.c).g.userData.c, ctx = { hole: (c, r) => co().breadboard.userData.hole(c, r).add(co().group.position), pin: (n) => ({ p: co().pins[n].plug.clone().add(co().group.position), out: V(1, 0, 0) }), at: (c, r) => ({ p: ctx.hole(c, r), out: V(0, 1, 0) }) };
    spec.pieces.forEach((s, i) => { const g = new THREE.Group(); s.make(C.builder(g), ctx); p.root.add(g); const b = bounds(g), q = { i, n: s.n, d: s.d, clue: s.clue, sym: s.sym, g, box: b, mid: b.getCenter(V()), size: b.getSize(V()), out: s.out ? V(...s.out) : V(0, spec.gap * i, 0), pos: V(), to: V(), on: true, sc: 1, sz: 1, put: s.rest, mats: [] }; if (spec.kit) q.big = Math.max(1, Math.min(2.3, 1.15 / Math.max(q.size.x, q.size.z, 0.3))); else q.big = 1; g.traverse((m) => { if (m.isMesh) { m.userData.piece = q; [].concat(m.material).forEach((k) => { if (!q.mats.includes(k)) q.mats.push(k); }); } }); q.base = q.mats.map((k) => ({ t: k.transparent, o: k.opacity, d: k.depthWrite, e: k.emissive ? k.emissive.clone() : null, i: k.emissiveIntensity })); p.pcs.push(q); });
    p.box = new THREE.Box3(); p.pcs.forEach((q) => p.box.union(q.box)); p.root.visible = false; S3.add(p.root); return (built[id] = p);
  }
  const plain = (q) => q.mats.forEach((k, i) => { const b = q.base[i]; k.transparent = b.t; k.opacity = b.o; k.depthWrite = b.d; if (b.e) { k.emissive.copy(b.e); k.emissiveIntensity = b.i; } });
  const xray = (q, o) => q.mats.forEach((k) => { k.transparent = true; k.opacity = Math.min(k.opacity, o); k.depthWrite = false; });

  /* ---------- camera ---------- */
  let moved = false, fly = null, lastFit = null;
  const scenery = (on) => { room.visible = boardG.visible = teacher.visible = on; };
  function fit(box, dir, o) { lastFit = [box.clone(), dir.clone(), o]; if (moved && !(o && o.force)) return; moved = false; place(false); }
  function place(now) {
    if (!lastFit) return; const [box, d0, o] = lastFit, dir = d0.clone().normalize(), tgt = box.getCenter(V()), P0 = cam.position.clone(), q = V(), up = V(), right = V(), tan = Math.tan((cam.fov * Math.PI) / 360), wide = cam.aspect > 1.15, mx = (o && o.mx) || (S.p && S.p.spec.kit ? 1.84 : wide ? 1.62 : 1.8), my = (o && o.my) || 1.6; let dist = 4;
    for (let n = 0; n < 12; n++) { cam.position.copy(tgt).addScaledVector(dir, dist); cam.lookAt(tgt); cam.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let k = 0; k < 8; k++) { q.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).project(cam); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); } right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1); tgt.addScaledVector(right, ((x0 + x1) / 2) * dist * tan * cam.aspect).addScaledVector(up, ((y0 + y1) / 2) * dist * tan); dist = Math.min(ctl.maxDistance, Math.max(2.2, dist * Math.max((x1 - x0) / mx, (y1 - y0) / my))); }
    const P1 = tgt.clone().addScaledVector(dir, dist); if (now || calm) { cam.position.copy(P1); ctl.target.copy(tgt); fly = null; } else { cam.position.copy(P0); fly = { a: P0, b: P1, c: ctl.target.clone(), d: tgt, t: 0 }; }
  }
  ctl.addEventListener('start', () => { moved = true; fly = null; stage.classList.add('used'); });
  $('#reset').addEventListener('click', () => { moved = false; place(false); });
  function size() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (S.p && S.phase === 'build' && !S.finished) spread(); if (!moved) place(true); }

  /* ---------- lesson state ---------- */
  const S = { view: 'home', lv: null, id: null, p: null, phase: '', k: 0, done: {}, vals: {}, finished: false, wrong: 0 };
  const PH = { meet: 'Look', open: 'Open it', work: 'How it works', build: 'Build it' }, PF = { meet: 'Look', open: 'Step by step', work: 'Try it', build: 'Build it' }, step = (s, x) => (s.fwd ? PF[x] : s.kit && x === 'work' ? 'Run it' : PH[x]), order = (s) => (s.kit ? ['meet', 'build', 'work'] : ['meet', 'open', 'work', 'build']);
  const level = (n) => C.levels.find((l) => l.id === n), viewDir = (p, y) => { const v = p.spec.view || [0.55, 0.8, 1]; return V(v[0], y || v[1], v[2]); };
  let X = null;

  function leave() {
    tone(0); if (S.p && X) { const d = S.p.spec.demo; if (d && d.stop) d.stop(S.p, X); [X._g, X.fix].forEach((G) => { G.parent && G.parent.remove(G); G.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map && m.material.map !== glowT) m.material.map.dispose(); m.material.dispose(); } }); }); } X = null; dimTo = 1; drag = null;
    if (S.p) { S.p.root.rotation.set(0, 0, 0); S.p.root.position.set(0, 0, 0); S.p.pcs.forEach((q) => { plain(q); q.g.visible = true; q.on = true; q.g.rotation.set(0, 0, 0); q.g.scale.setScalar(1); }); }
  }
  function show(id) { if (S.p) S.p.root.visible = false; S.p = id ? make(id) : null; if (S.p) { S.p.root.visible = true; S.p.pcs.forEach((q) => { q.to.set(0, 0, 0); q.pos.set(0, 0, 0); q.g.position.set(0, 0, 0); }); } }
  function go(view, o) {
    leave(); o = o || {}; S.view = view; S.hot = null; S.finished = false; S.wrong = 0; moved = false; stage.dataset.view = view; scenery(true);
    if (view === 'home') { S.lv = null; show(B.home); fit(new THREE.Box3(V(-4.7, 0, -3.4), V(4.1, 3.0, 0.6)), V(0, 0.2, 1), { mx: 1.94, my: 1.9 }); writeBoard(B.name + ' classroom', C.levels.map((l) => ({ t: `${l.n}: ${l.t}` }))); }
    if (view === 'level') { S.lv = level(o.lv); const last = S.lv.parts[S.lv.parts.length - 1]; show(last); fit(S.p.box, viewDir(S.p, 0.75)); const n = S.lv.parts.filter((i) => S.done[i]).length; writeBoard(S.lv.n + ': ' + S.lv.t, [{ t: B.board(S.lv.parts.length - 1), ok: n >= S.lv.parts.length - 1 }, { t: C.parts[last].n, ok: S.done[last] }]); }
    if (view === 'lesson') { S.lv = level(o.lv); S.id = o.id; show(o.id); phase(o.phase || 'meet', 0, true); return; }
    render(); hash();
  }
  const hash = () => { const h = S.view === 'home' ? '' : S.view === 'level' ? '#level' + S.lv.id : `#level${S.lv.id}/${S.id}/${S.phase}`; try { history.replaceState(null, '', location.pathname + location.search + h); } catch (e) {} };
  const revealed = () => (S.p.spec.fwd ? S.p.pcs.slice() : S.p.pcs.slice().reverse()); // outside first, or step by step from the first piece
  function phase(ph, k, fresh) {
    if (!fresh) leave(); moved = false; S.up = false; S.phase = ph; S.k = k || 0; S.finished = false; S.wrong = 0; S.hot = null; S.quiz = null; const p = S.p, s = p.spec;
    writeBoard(s.n, order(s).map((x, i) => ({ t: step(s, x), on: x === ph, ok: i < order(s).indexOf(ph) })), S.lv.c === '#ff6f59' ? '#ffd76a' : null);
    if (ph === 'meet') { p.pcs.forEach((q) => q.to.set(0, 0, 0)); fit(p.box, viewDir(p)); say(`${s.n}. ${s.what}`); act('wave', 2); }
    scenery(ph !== 'open');
    if (ph === 'open') openTo(S.k);
    if (ph === 'work') startDemo();
    if (ph === 'build') startBuild();
    render(); hash();
  }

  /* ---------- open it up ---------- */
  function openTo(k) {
    const p = S.p, L = revealed(); S.k = Math.max(0, Math.min(L.length - 1, k)); S.pull = null; if (p.spec.fwd) L.forEach((q, i) => { const was = q.g.visible && S.up; q.g.visible = i <= S.k; q.to.set(0, 0, 0); if (i === S.k && !was && i) q.pos.copy(q.out); }); else L.forEach((q, i) => { q.to.copy(i <= S.k ? q.out : V()); }); S.up = true; S.hot = L[S.k];
    // pieces that are still inside keep their place under the ones above
    aim(); say(`${S.hot.n}. ${S.hot.d}`); act('idle', 1);
  }
  function aim() { const p = S.p; if (p.spec.fwd) return fit(p.box, viewDir(p), cam.aspect > 1.15 ? { mx: 1.5, my: 1.5 } : { mx: 1.7, my: 1.5 }); aim2(p); }
  function aim2(p) { const b = new THREE.Box3(), t = new THREE.Box3(); p.pcs.forEach((q) => b.union(t.copy(q.box).translate(q.to))); fit(b, viewDir(p, p.spec.axis === 'x' ? 0.75 : 0.62), cam.aspect > 1.15 ? { mx: p.spec.axis === 'x' ? 1.5 : 1.15, my: p.spec.axis === 'x' ? 1.45 : 1.62 } : { mx: 1.6, my: 1.5 }); }

  /* ---------- how it works ---------- */
  const glowT = C.canvas(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 'rgba(255,255,255,1)'], [0.2, 'rgba(255,255,255,.6)'], [0.5, 'rgba(255,255,255,.18)'], [1, 'rgba(255,255,255,0)']].forEach((s) => g.addColorStop(s[0], s[1])); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  function tools(p) {
    const g = new THREE.Group(), fix = new THREE.Group(), b = C.builder(g), run = []; p.root.add(g); S3.add(fix); // fix: things that stay on the table when the model moves
    const q = { _g: g, fix, b, B: C.builder(fix), t: 0, run, tone, say, pop, dim: (k) => { dimTo = k; },
      glow(c, s, x, y, z) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.scale.set(s, s, 1); m.position.set(x, y, z); g.add(m); return m; },
      lamp(c, x, y, z) { b.cyl(0.24, 0.26, 0.09, '#2b2f38', x, y + 0.05, z); for (const e of [-1, 1]) b.rod(0.02, 0.02, 0.3, '#cfd4dc', x + e * 0.07, y + 0.22, z, { m: 'metal' }); const m = b.turn([[0, 0], [0.2, 0], [0.2, 0.06], [0.17, 0.07], [0.17, 0.26], [0.11, 0.38], [0, 0.42]], c, x, y + 0.36, z, { op: 0.9, em: c, ei: 0.05 }), h = q.glow(c, 1.9, x, y + 0.56, z); return { set(k) { m.material.emissiveIntensity = 0.05 + k * 1.3; h.material.opacity = Math.min(1, k); } }; },
      flow(pts, n, c) { const cu = new THREE.CatmullRomCurve3(pts.map((a) => V(a[0], a[1], a[2])), false, 'catmullrom', 0.2), d = [], m = new THREE.MeshBasicMaterial({ color: c || '#ffd21f' }), geo = new THREE.SphereGeometry(0.055, 12, 8); let sp = 0, u = 0; for (let i = 0; i < n; i++) { const o = new THREE.Mesh(geo, m); o.visible = false; g.add(o); d.push(o); } run.push((dt) => { u = (u + sp * dt) % 1; d.forEach((o, i) => { o.visible = sp > 0; if (sp > 0) cu.getPointAt((u + i / n) % 1, o.position); }); }); return { set(s) { sp = s; } }; },
      waves(o, dir, c, len) { const L = []; len = len || 1.7; const D = V(...dir); return { send(k) { const m = b.ring(0.3, 0.03, c, o[0], o[1], o[2], { em: c, ei: 0.7, op: 0.9 }); m.quaternion.setFromUnitVectors(V(0, 0, 1), D); m.castShadow = false; L.push([m, 0, k == null ? 1 : k]); if (L.length === 1 && !q._w) { q._w = 1; run.push((dt) => { for (let i = L.length - 1; i >= 0; i--) { const w = L[i]; w[1] += dt / 0.75; if (w[1] >= 1) { g.remove(w[0]); w[0].geometry.dispose(); w[0].material.dispose(); L.splice(i, 1); continue; } w[0].position.set(o[0], o[1], o[2]).addScaledVector(D, w[1] * len); w[0].scale.setScalar((0.7 + w[1] * 0.9) * (0.5 + w[2] * 0.6)); w[0].material.opacity = 0.9 * (1 - w[1] * 0.8); } }); } } }; },
      screen(w, h, x, y, z, W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); t.anisotropy = 4; b.box(w + 0.16, h + 0.16, 0.08, '#20242d', x, y, z - 0.05); const m = b.put(new THREE.PlaneGeometry(w, h), '#fff', x, y, z, { mat: new THREE.MeshBasicMaterial({ map: t }), flat: true }); return { m, draw(f) { f(c.getContext('2d'), W, H); t.needsUpdate = true; } }; },
      meter(x, y, z) { const s = q.screen(1.9, 1.15, x, y, z, 380, 230); let was = ''; return { set(k, t) { const key = Math.round(k * 60) + t; if (key === was) return; was = key; s.draw((c, W, H) => { c.fillStyle = '#0d1b2a'; c.fillRect(0, 0, W, H); c.fillStyle = '#5df08c'; c.font = '700 92px Inter, Verdana, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, W / 2, 84); c.fillStyle = '#26384f'; C.rr(c, 26, 158, W - 52, 40, 20); c.fill(); c.fillStyle = '#ffc531'; C.rr(c, 26, 158, Math.max(40, (W - 52) * Math.min(1, k)), 40, 20); c.fill(); }); } }; },
    }; return q;
  }
  function startDemo() {
    const p = S.p, d = p.spec.demo; p.pcs.forEach((q) => q.to.set(0, 0, 0)); X = tools(p); S.vals = {}; (d.ui || []).forEach((u) => { if (S.vals[u.k] == null) S.vals[u.k] = u.type === 'btn' ? 0 : u.v || 0; });
    p.pcs.forEach((q) => { if ((d.hide || []).includes(q.n)) q.g.visible = false; const o = d.xray && d.xray[q.n]; if (o != null) xray(q, o); });
    d.start && d.start(p, X); if (d.lift) p.root.position.y = d.lift; d.tick(p, X, S.vals, 0.016); X.run.forEach((f) => f(0));
    const b = d.box ? new THREE.Box3(V(...d.box[0]), V(...d.box[1])) : bounds(p.root, (m) => m.geometry.type === 'SphereGeometry' && m.material.isMeshBasicMaterial); fit(b, d.view ? V(...d.view) : viewDir(p, 0.6), cam.aspect > 1.15 ? { mx: 1.55, my: 1.6 } : null); say(d.t); act('idle', 1);
  }

  /* ---------- build it ---------- */
  function startBuild() { const p = S.p; p.pcs.forEach((q, i) => { q.on = i === 0; q.to.set(0, 0, 0); }); S.k = 1; spread(); ask(); }
  const next = () => S.p.pcs.find((q) => !q.on);
  function ask() { const q = next(); S.wrong = 0; S.hot = null; if (!q) return finish(); say(`Find the piece that ${q.clue}.`); }
  // the loose pieces lie in rows in front of the thing that is being built
  function spread() {
    const p = S.p, L = p.pcs.filter((q, i) => i), n = L.length, tall = (r) => Math.max(...r.map((q) => q.size.y * q.big)) * 0.5, mix0 = L.map((q, i) => L[(i * 5 + 2) % n]), mix = mix0.filter((q) => !q.put), use = new Set(mix0).size === n ? mix : L.filter((q) => !q.put).reverse(), wide = cam.aspect > 1.15, gap = 0.45, base = p.pcs[0].box.clone(), all = p.box, max = p.spec.row && wide ? p.spec.row : Math.max(wide ? 7 : 3.4, (all.max.x - all.min.x) * (wide ? 1.35 : 1), ...use.map((q) => q.size.x)), sx = (q) => q.size.x * q.big;
    let rows = [[]], w = 0; use.forEach((q) => { if (w + sx(q) > max && rows[rows.length - 1].length) { rows.push([]); w = 0; } rows[rows.length - 1].push(q); w += sx(q) + gap; });
    let z = Math.min(all.max.z, base.max.z + 0.9) + 0.55; rows.forEach((r, ri) => { if (ri) z += tall(r); const W = r.reduce((s, q) => s + sx(q) + gap, -gap), D = Math.max(...r.map((q) => q.size.z * q.big)); let x = (p.spec.kit ? p.spec.mid || 0 : (all.min.x + all.max.x) / 2) - W / 2; r.forEach((q) => { q.rest = V(x + sx(q) / 2 - q.mid.x, 0.02 + (q.size.y * q.big) / 2 - q.mid.y, z + D / 2 - q.mid.z); x += sx(q) + gap; }); z += D + 0.4; });
    L.forEach((q) => { if (q.put) q.rest = V(...q.put); }); const b = p.box.clone(), t = new THREE.Box3(); L.forEach((q) => { q.to.copy(q.on ? V() : q.rest); b.union(t.copy(q.box).translate(q.rest)); }); fit(b, V(0, p.spec.kit ? 1.25 : 1.05, 1), { mx: 1.86, my: 1.72 });
  }
  function attempt(q) {
    if (S.phase !== 'build' || q.on || S.finished) return; const want = next(); audio(); if (q !== want && q.sym && q.sym === want.sym) { const a = q.mid.clone().add(q.rest), b = want.mid.clone().add(want.rest), c = q.mid.clone().add(q.pos), d = want.mid.clone().add(want.pos); want.rest.copy(a).sub(want.mid); q.rest.copy(b).sub(q.mid); want.pos.copy(c).sub(want.mid); q.pos.copy(d).sub(q.mid); q.to.copy(q.rest); q = want; }
    if (q === want) { q.on = true; q.to.set(0, 0, 0); pop(); act('cheer', 1); S.note = ['ok', `Yes! ${q.n}.`]; S.k++; ask(); } else { S.wrong++; nope(); act('think', 2); q.shake = 0.5; q.to.copy(q.rest); if (S.wrong >= 3) S.hot = want; S.note = ['no', `That is the ${q.n.toLowerCase()}: ${low(q.d)} We need the piece that ${want.clue}.`]; say(`Not yet. That is the ${q.n}.`); }
    render();
  }
  const low = (t) => { const s = t.split('. ')[0].replace(/\.$/, ''); return s.charAt(0).toLowerCase() + s.slice(1) + '.'; };
  function finish() { S.finished = true; S.hot = null; S.done[S.id] = 1; win(); act('cheer', 3); const s = S.p.spec; say(s.kit ? 'Well done! Everything is in its place. Now let us run it.' : `Well done! ${s.win || `You built the ${s.n}.`}`); moved = false; fit(S.p.box, viewDir(S.p)); writeBoard('Well done!', [{ t: s.n + ' is ready', ok: 1 }]); }
  // drag a piece onto the table model, or tap it
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let drag = null;
  const point = (e) => { const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(ndc, cam); };
  function pieceAt(e) {
    if (S.view !== 'lesson' || S.phase !== 'build' || S.finished) return null; point(e); const h = ray.intersectObjects(S.p.pcs.filter((q) => !q.on).map((q) => q.g), true).find((x) => x.object.userData.piece); if (h) return h.object.userData.piece;
    const r = cv.getBoundingClientRect(); let best = null, bd = 30; S.p.pcs.forEach((q) => { if (q.on) return; const c = q.mid.clone().add(q.pos).project(cam), d = Math.hypot(((c.x + 1) / 2) * r.width - (e.clientX - r.left), ((1 - c.y) / 2) * r.height - (e.clientY - r.top)); if (d < bd) { bd = d; best = q; } }); return best; // small pieces: near is good enough
  }
  stage.addEventListener('pointerdown', (e) => { if (e.target !== cv || e.button || drag) return; const q = pieceAt(e); if (!q) return; e.stopPropagation(); e.preventDefault(); audio(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} const c = q.mid.clone().add(q.pos), n = cam.getWorldDirection(V()); drag = { q, id: e.pointerId, x: e.clientX, y: e.clientY, pl: new THREE.Plane().setFromNormalAndCoplanarPoint(n, c), far: false }; }, true);
  stage.addEventListener('touchstart', (e) => { if (drag) e.stopPropagation(); }, { capture: true, passive: true });
  addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) { if (e.target === cv && e.pointerType === 'mouse' && !e.buttons) cv.style.cursor = pieceAt(e) ? 'grab' : ''; return; } if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) drag.far = true; if (!drag.far) return; point(e); const h = V(); if (ray.ray.intersectPlane(drag.pl, h)) { drag.q.to.copy(h.sub(drag.q.mid)); drag.q.to.y = Math.max(drag.q.to.y, -drag.q.box.min.y); drag.q.pos.copy(drag.q.to); } });
  addEventListener('pointerup', (e) => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (S.phase !== 'build') return; if (!d.far) { attempt(d.q); return; }
    const r = cv.getBoundingClientRect(), b = S.p.box, v = V(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let k = 0; k < 8; k++) { v.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).project(cam); const X1 = r.left + ((v.x + 1) / 2) * r.width, Y1 = r.top + ((1 - v.y) / 2) * r.height; x0 = Math.min(x0, X1); x1 = Math.max(x1, X1); y0 = Math.min(y0, Y1); y1 = Math.max(y1, Y1); }
    if (e.clientX > x0 - 30 && e.clientX < x1 + 30 && e.clientY > y0 - 30 && e.clientY < y1 + 30) attempt(d.q); else d.q.to.copy(d.q.rest);
  });
  addEventListener('pointercancel', () => { if (drag) { drag.q.to.copy(drag.q.rest); drag = null; } });

  /* ---------- the panel ---------- */
  const T_ = (t) => `<div class="say"><i aria-hidden="true"></i><p>${t}</p></div>`;
  function render() {
    let h = '', nav = '';
    if (S.view === 'home') h = `<h2>Welcome to the ${B.name} classroom</h2><p class="lead">${B.lead} ${C.levels.length > 1 ? 'Choose a level.' : 'Press Level 1 to begin.'}</p>` + C.levels.map((l) => { const n = l.parts.filter((i) => S.done[i]).length; return `<button class="lv" style="--c:${l.c}" data-lv="${l.id}"><b>${l.n}</b><strong>${esc(l.t)}</strong><span>${esc(l.d)}</span><small>${(l.units || B.units)(l.parts.length - 1)}${n ? ` · ${n} done` : ''}${l.plan ? ' · planned kit' : ''}</small></button>`; }).join('');
    if (S.view === 'level') {
      const l = S.lv, first = l.parts.find((i) => !S.done[i]) || l.parts[0], any = l.parts.some((i) => S.done[i]), all = l.parts.every((i) => S.done[i]), up = level(l.id + 1);
      h = `<button class="back" data-act="home">← All levels</button><h2>${l.n}: ${esc(l.t)}</h2><p class="lead">${esc(l.d)}</p>${l.note ? `<p class="plan">${esc(l.note)}</p>` : ''}${l.plan ? '<p class="plan">This kit is still being planned. The final parts can look different.</p>' : ''}${all ? `<div class="won"><b>★ ${l.n} is complete!</b><p>${B.won}</p></div>` : ''}${all && up ? `<button class="btn go" data-lv="${up.id}">Go to ${up.n} ›</button>` : ''}<button class="btn ${all ? 'ghost' : 'go'}" data-les="${first}">${all ? 'Take the course again' : any ? 'Go on with the course' : 'Take the course'}</button>${l.play ? `<a class="btn ghost" href="${l.play}">${B.play}</a>` : ''}<h3>In this course</h3><ol class="les">${l.parts.map((i, k) => { const s = C.parts[i]; return `<li><button data-les="${i}" class="${S.done[i] ? 'ok' : ''} ${s.kit || s.star ? 'big' : ''}"><i>${S.done[i] ? '✓' : s.kit || s.star ? '★' : k + 1}</i><b>${esc(s.n)}</b><span>${esc(s.tag)}</span></button></li>`; }).join('')}</ol><p class="foot">${l.foot || B.foot}</p>`;
    }
    if (S.view === 'lesson') {
      const p = S.p, s = p.spec, O = order(s), oi = O.indexOf(S.phase), ids = S.lv.parts, me = ids.indexOf(S.id), after = ids[me + 1];
      h = `<button class="back" data-act="level">← ${S.lv.n}: ${S.lv.all || 'all parts'}</button><h2>${esc(s.n)}</h2><ol class="steps">${O.map((x, i) => `<li><button data-ph="${x}" ${x === S.phase ? 'aria-current="step"' : ''} class="${i < oi ? 'ok' : ''}"><i>${i < oi ? '✓' : i + 1}</i>${step(s, x)}</button></li>`).join('')}</ol>`;
      if (S.phase === 'meet') { h += T_(esc(s.what)) + (s.fwd ? `<p class="lead">${esc(s.lead || 'Look at the table. Then we go through it step by step.')}</p>` : s.kit ? `<p class="lead">You need ${p.pcs.length} things. Look at how they fit, then build it yourself.</p>` : `<p class="lead">There are ${p.pcs.length} pieces inside. Turn it round with your finger or the mouse, then open it.</p>`); nav = [me ? ['‹ Back', 'prevpart'] : null, [s.kit ? 'Build it ›' : s.fwd ? 'Step by step ›' : 'Open it up ›', 'nextph']]; }
      if (S.phase === 'open') { const L = revealed(), q = L[S.k], end = S.k === L.length - 1; h += `<p class="count">${s.fwd ? 'Step' : 'Piece'} ${S.k + 1} of ${L.length}</p><h3 class="pn">${esc(q.n)}</h3>${T_(esc(q.d))}<div class="chips">${L.map((x, i) => `<button data-pc="${i}" class="${i <= S.k ? 'seen' : ''}" ${i === S.k ? 'aria-current="true"' : ''}>${esc(x.n)}</button>`).join('')}</div>${end ? `<label class="rng">Pull it apart and push it together<input type="range" id="pull" min="0" max="100" value="${s.fwd ? 0 : 100}"></label>` : ''}`; nav = [['‹ Back', 'prevpc'], [end ? (s.fwd ? 'Try it ›' : 'How it works ›') : s.fwd ? 'Next step ›' : 'Next piece ›', end ? 'nextph' : 'nextpc']]; }
      if (S.phase === 'work') {
        const d = s.demo; h += T_(esc(d.t)) + `<div class="ctl">${d.ui.map((u, i) => { const v = S.vals[u.k]; if (u.type === 'range') return `<label class="rng">${esc(u.label)} <output>${v}${u.unit || ''}</output><input type="range" data-u="${i}" min="${u.min}" max="${u.max}" step="${u.step}" value="${v}"></label>`; if (u.type === 'toggle') return `<button class="btn2" data-u="${i}" aria-pressed="${!!v}">${esc(v ? u.on : u.off)}</button>`; if (u.type === 'pick') return `<div class="pick" role="group" aria-label="${esc(u.label)}">${u.list.map((t, j) => `<button data-u="${i}" data-j="${j}" aria-pressed="${v === j}">${esc(t)}</button>`).join('')}</div>`; return `<button class="btn2" data-u="${i}">${esc(u.label)}</button>`; }).join('')}</div><p class="read" id="read" aria-live="polite">${d.read(S.vals, X)}</p>`;
        const z = s.quiz; if (z) { const r = (S.id.length + z[0].length) % 3, A = [1, 2, 3].map((x) => z[((x + r) % 3) + 1]); h += `<section class="quiz"><h3>Quick question</h3><p>${esc(z[0])}</p>${A.map((a) => `<button data-a="${z.indexOf(a)}" class="${S.quiz && S.quiz.includes(z.indexOf(a)) ? (z.indexOf(a) === 1 ? 'good' : 'bad') : ''}">${esc(a)}</button>`).join('')}<p class="note" role="status">${S.quiz ? (S.quiz.includes(1) ? 'Right!' : 'Not this one. Look at the model and try again.') : ''}</p></section>`; }
        nav = s.kit ? [['‹ Build again', 'prevph'], ['Finish the level ›', 'level']] : [['‹ Back', 'prevph'], ['Now you build it ›', 'nextph']];
      }
      if (S.phase === 'build') {
        if (S.finished) { h += `<div class="won"><b>★ Well done!</b><p>${s.kit ? 'Everything is in its place. Now run it.' : s.win ? esc(s.win) : `You built the ${esc(s.n)} from ${p.pcs.length} pieces.`}</p></div>`; nav = [['Build again', 'again'], s.kit ? ['Run it ›', 'nextph'] : after ? [`Next: ${C.parts[after].n} ›`, 'nextpart'] : ['Finish ›', 'level']]; }
        else { const q = next(), L = p.pcs.filter((x) => !x.on); h += `<p class="count">${p.pcs.length - L.length} of ${p.pcs.length} in place</p>${T_(`Your turn! Find the piece that <b>${esc(q.clue)}</b>. Drag it to the model, or tap it.`)}<div class="chips pick2">${L.slice().sort((a, b) => a.n.localeCompare(b.n)).map((x) => `<button data-put="${x.i}" class="${S.hot === x ? 'hot' : ''}">${esc(x.n)}</button>`).join('')}</div><p class="note ${S.note ? S.note[0] : ''}" role="status">${S.note ? esc(S.note[1]) : ''}</p>`; nav = [['‹ Back', 'prevph'], ['Give me a hint', 'hint', 'soft']]; }
      }
    }
    const keep = document.activeElement && panel.contains(document.activeElement) ? document.activeElement : null, key = keep && ['data-u', 'data-put', 'data-pc', 'data-ph', 'data-a', 'data-act'].map((a) => (keep.hasAttribute(a) ? `[${a}="${keep.getAttribute(a)}"]${keep.dataset.j != null ? `[data-j="${keep.dataset.j}"]` : ''}` : '')).join('');
    $('#body').innerHTML = h; const nv = $('#nav'); nv.hidden = !nav; nv.innerHTML = nav ? nav.filter(Boolean).map((n, i, a) => `<button class="btn ${i === a.length - 1 && n[2] !== 'soft' ? 'go' : 'ghost'}" data-act="${n[1]}">${esc(n[0])}</button>`).join('') : '';
    if (key) { const f = panel.querySelector(key) || nv.querySelector('.btn:last-child'); if (f) f.focus({ preventScroll: true }); } const w = S.view + S.id + S.phase + (S.phase === 'open' ? '' : S.finished); if (w !== lastView) { lastView = w; $('#body').scrollTop = 0; }
  }
  let lastView = '';
  const ACT = {
    home: () => go('home'), level: () => go('level', { lv: S.lv.id }), nextph: () => { const O = order(S.p.spec); S.note = null; phase(O[O.indexOf(S.phase) + 1]); }, prevph: () => { const O = order(S.p.spec); S.note = null; phase(O[O.indexOf(S.phase) - 1]); },
    nextpc: () => { openTo(S.k + 1); render(); }, prevpc: () => { if (S.k) { openTo(S.k - 1); render(); } else phase('meet'); }, again: () => { S.note = null; phase('build'); },
    nextpart: () => go('lesson', { lv: S.lv.id, id: S.lv.parts[S.lv.parts.indexOf(S.id) + 1] }), prevpart: () => go('lesson', { lv: S.lv.id, id: S.lv.parts[S.lv.parts.indexOf(S.id) - 1] }),
    hint: () => { const q = next(); if (!q) return; S.hot = q; S.note = ['ok', `It is the ${q.n.toLowerCase()}. It is glowing on the table.`]; say(`It is the ${q.n}.`); render(); },
  };
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; audio(); const D = b.dataset;
    if (D.act) ACT[D.act](); else if (D.lv) go('level', { lv: +D.lv }); else if (D.les) go('lesson', { lv: S.lv.id, id: D.les }); else if (D.ph) { S.note = null; phase(D.ph); } else if (D.pc) { openTo(+D.pc); render(); } else if (D.put) { attempt(S.p.pcs[+D.put]); }
    else if (D.a) { S.quiz = S.quiz || []; if (!S.quiz.includes(+D.a)) S.quiz.push(+D.a); if (+D.a === 1) { pop(); act('cheer', 1.5); say('Right!'); } else { nope(); act('think', 1.5); } render(); }
    else if (D.u) { const u = S.p.spec.demo.ui[+D.u]; if (u.type === 'toggle') { S.vals[u.k] = S.vals[u.k] ? 0 : 1; render(); } else if (u.type === 'pick') { S.vals[u.k] = +D.j; render(); } else if (u.type === 'btn') S.vals[u.k] = u.val; }
  });
  const hold = (e, on) => { const b = e.target.closest && e.target.closest('[data-u]'), u = b && S.p.spec.demo.ui[+b.dataset.u]; if (u && u.type === 'hold') { S.vals[u.k] = on; b.classList.toggle('down', !!on); reads(); } };
  panel.addEventListener('pointerdown', (e) => hold(e, 1)); panel.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-u]')) e.preventDefault(); });
  const release = () => { if (S.phase !== 'work' || !S.p) return; S.p.spec.demo.ui.forEach((u) => { if (u.type === 'hold' && S.vals[u.k]) { S.vals[u.k] = 0; $$('.down').forEach((b) => b.classList.remove('down')); reads(); } }); }; addEventListener('pointerup', release); addEventListener('pointercancel', release);
  panel.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) hold(e, 1); }); panel.addEventListener('keyup', release);
  panel.addEventListener('input', (e) => {
    if (e.target.id === 'pull') { const k = e.target.value / 100; S.p.pcs.forEach((q) => { q.g.visible = true; }); S.p.pcs.forEach((q) => q.to.copy(q.out).multiplyScalar(k)); S.hot = null; return; }
    if (e.target.dataset.u) { const u = S.p.spec.demo.ui[+e.target.dataset.u]; S.vals[u.k] = +e.target.value; e.target.closest('label').querySelector('output').textContent = e.target.value + (u.unit || ''); reads(); }
  });
  const reads = () => { const r = $('#read'); if (r && X) { const t = S.p.spec.demo.read(S.vals, X); if (r._t !== t) { r._t = t; r.innerHTML = t; } } };

  /* ---------- names in the picture ---------- */
  const tags = $('#tags'), svg = $('#lines'), pool = [];
  function names() {
    const p = S.p, w = stage.clientWidth, h = stage.clientHeight, small = w < 560, build = S.phase === 'build' && !S.finished, open = S.phase === 'open', L = [];
    if (S.view === 'lesson' && p && (open || build)) p.pcs.forEach((q) => { if (build ? q.on : small ? q !== S.hot : false) return; if (open && !small && q.to.lengthSq() < 0.01 && q !== S.hot && q.i) return; if (build && small && (p.spec.kit || (p.spec.fwd && p.pcs.length > 6))) return; const c = q.mid.clone().add(q.pos).project(cam), e = q.mid.clone().add(q.pos); if (build) { e.y -= (q.size.y * q.sz) / 2; e.z += (q.size.z * q.sz) / 2; e.project(cam); } L.push({ q, x: ((c.x + 1) / 2) * w, y: ((1 - c.y) / 2) * h, by: build ? ((1 - e.y) / 2) * h : 0 }); });
    while (pool.length < L.length) { const t = document.createElement('span'), l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); tags.appendChild(t); svg.appendChild(l); pool.push({ t, l }); }
    pool.forEach((o, i) => { const on = i < L.length; o.t.hidden = !on; o.l.style.display = on && open && !small ? '' : 'none'; });
    L.forEach((o, i) => { const e = pool[i]; if (e.n !== o.q.n) { e.n = o.q.n; e.t.textContent = o.q.n; e.w = 0; } const c = o.q === S.hot ? 'hot' : ''; if (e.c !== c) { e.c = c; e.t.className = c; e.w = 0; } if (!e.w) { e.w = e.t.offsetWidth; e.h = e.t.offsetHeight; } o.w = e.w; o.h = e.h; o.e = e; });
    if (open) { const side = [[], []]; L.map((o, i) => ({ o, i })).forEach(({ o, i }) => { o.i = i; side[S.p.spec.axis === 'x' ? (o.x < w / 2 ? 0 : 1) : o.q.i % 2].push(o); }); side.forEach((A, s) => { A.sort((a, b) => a.y - b.y); let y = 54; A.forEach((o) => { o.ty = Math.max(y, Math.min(h - 24, o.y)); y = o.ty + o.h + 6; }); let over = y + 4 - h; for (let i = A.length - 1; i >= 0 && over > 0; i--) A[i].ty -= over; A.forEach((o) => { o.tx = small ? w / 2 : s ? Math.min(w - o.w / 2 - 10, Math.max(w * 0.8, o.x + 70 + o.w / 2)) : Math.max(o.w / 2 + 10, Math.min(w * 0.2, o.x - 70 - o.w / 2)); if (small) o.ty = h - 26; }); }); }
    else { L.sort((a, b) => a.by - b.by); L.forEach((o, i) => { o.tx = Math.max(o.w / 2 + 4, Math.min(w - o.w / 2 - 4, o.x)); o.ty = Math.min(h - 16, o.by + 14); }); for (let n = 0; n < 5; n++) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = Math.abs(a.tx - b.tx) - (a.w + b.w) / 2, dy = Math.abs(a.ty - b.ty) - (a.h + 2); if (dx < 3 && dy < 0) { (a.ty <= b.ty ? b : a).ty += -dy; } } }
    L.forEach((o, k) => { const e = o.e; e.t.style.transform = `translate(${Math.round(o.tx - o.w / 2)}px,${Math.round(o.ty - o.h / 2)}px)`; if (open) { const s = o.tx > o.x ? -1 : 1; e.l.setAttribute('x1', o.x); e.l.setAttribute('y1', o.y); e.l.setAttribute('x2', small ? o.tx : o.tx + (s * o.w) / 2); e.l.setAttribute('y2', small ? o.ty - o.h / 2 : o.ty); e.l.setAttribute('class', o.q === S.hot ? 'hot' : ''); } });
  }

  /* ---------- loop ---------- */
  new ResizeObserver(size).observe(stage);
  let last = performance.now(), T = 0, shown = false; const glowC = new THREE.Color('#ffb400');
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt; const p = S.p;
    if (fly) { fly.t = Math.min(1, fly.t + dt / 0.85); const k = fly.t < 0.5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2; cam.position.lerpVectors(fly.a, fly.b, k); ctl.target.lerpVectors(fly.c, fly.d, k); if (fly.t >= 1) fly = null; }
    if (p) {
      const e = calm ? 1 : 1 - Math.pow(0.0015, dt); p.pcs.forEach((q) => { q.pos.lerp(q.to, e); q.sz += ((S.phase === 'build' && !q.on ? q.big : 1) - q.sz) * e; q.g.scale.setScalar(q.sz); q.g.position.copy(q.mid).multiplyScalar(1 - q.sz).add(q.pos); if (q.shake > 0) { q.shake -= dt; q.g.position.x += Math.sin(q.shake * 50) * 0.06; } if (S.hot === q && S.phase === 'build') q.g.position.y += 0.12 + Math.sin(T * 5) * 0.1; });
      if (S.phase !== 'work' && S.view === 'lesson' && !p.spec.kit) p.pcs.forEach((q) => { const k = S.hot === q ? 0.16 + 0.14 * Math.sin(T * 4.5) : 0; q.mats.forEach((m, i) => { const b = q.base[i]; if (!b.e) return; if (k > 0) { m.emissive.copy(glowC); m.emissiveIntensity = k; } else if (m.emissiveIntensity !== b.i) { m.emissive.copy(b.e); m.emissiveIntensity = b.i; } }); });
      if (S.view === 'home' || (S.view === 'lesson' && S.phase === 'meet' && !p.spec.kit)) { if (!moved && !calm) p.root.rotation.y = Math.sin(T * 0.5) * 0.35; }
      if (X) { X.t += dt; p.spec.demo.tick(p, X, S.vals, dt); X.run.forEach((f) => f(dt)); reads(); }
    }
    dimNow += (dimTo - dimNow) * Math.min(1, dt * 6); if (Math.abs(dimNow - 1) > 0.002 || dimNow !== lum.k) { lum.k = dimNow; hemi.intensity = lum.h * dimNow; sun.intensity = lum.s * dimNow; }
    if (T > poseEnd) pose = 'idle'; OFM.pose(teacher, pose, T);
    ctl.update(); R.render(S3, cam); names(); if (!shown) { shown = true; $('#load').remove(); } requestAnimationFrame(frame);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (S.view === 'home') go('home'); });
  function start() { size(); const m = /^#level(\d)(?:\/(\w+)(?:\/(\w+))?)?$/.exec(location.hash), l = m && level(+m[1]); if (l && m[2] && l.parts.includes(m[2])) go('lesson', { lv: l.id, id: m[2], phase: order(C.parts[m[2]]).includes(m[3]) ? m[3] : 'meet' }); else if (l) go('level', { lv: l.id }); else go('home'); place(true); requestAnimationFrame(frame); }
  start();
  window.socoClass = { S, go, phase, C, make, bounds, act: (n) => ACT[n](), put: (i) => attempt(S.p.pcs[i]), next, at: (i) => { const q = S.p.pcs[i], r = cv.getBoundingClientRect(), v = q.mid.clone().add(q.pos).project(cam); return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]; }, settle() { moved = false; place(true); S.p && S.p.pcs.forEach((q) => q.pos.copy(q.to)); }, set: (k, v) => { S.vals[k] = v; reads(); }, info: () => R.info.render };
})();
