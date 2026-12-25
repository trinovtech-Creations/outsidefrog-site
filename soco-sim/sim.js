/* SoCo 3D simulation: the kit and what it does. Join the code blocks, press Start, and the light, the buzzer
   and the motor respond. Needs three.js r128, OrbitControls and kit-models.js (global OFM). */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0);
  const dark = document.documentElement.dataset.theme === 'dark';
  OFM.blockWords.kn = { START: 'ಆರಂಭ', WHILE: 'ಇರುವವರೆಗೆ', SET: 'ಇಡು', WAIT: 'ಕಾಯಿ', END: 'ಅಂತ್ಯ' };

  /* ---------- the program ---------- */
  const MAXB = 8, PINS = ['P0', 'P1', 'M1'], SECS = ['1', '2', '3', '4', '5'];
  const NAME = { P0: 'the red light', P1: 'the buzzer', M1: 'the motor' };
  const first = () => [{ w: 'SET', t: ['P0', '=', '1'] }, { w: 'SET', t: ['M1', '=', '1'] }, { w: 'WAIT', t: ['2', '', 's'] }, { w: 'SET', t: ['P0', '=', '0'] }, { w: 'SET', t: ['P1', '=', '1'] }, { w: 'WAIT', t: ['1', '', 's'] }, { w: 'SET', t: ['P1', '=', '0'] }];
  let prog = first(), loop = true, lang = 'en';
  const full = () => [{ w: 'START' }, ...(loop ? [{ w: 'WHILE', t: ['1', '=', '1'] }, { w: '{' }] : []), ...prog.map((b, i) => Object.assign({ i }, b)), ...(loop ? [{ w: '}' }] : []), { w: 'END' }];
  const word = (w, l) => ((OFM.blockWords[l || lang] || {})[w] || w);

  /* ---------- 3D ---------- */
  const cv = $('#cv'), stage = $('#stage');
  let R;
  try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); if (!R.getContext()) throw new Error('no WebGL'); }
  catch (e) { $('#load').textContent = 'This browser could not start 3D graphics. Please try another browser, or a computer or tablet.'; return; }
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene(); S.background = new THREE.Color(dark ? '#0c1424' : '#cfe6ff');
  const C = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  const ctl = new THREE.OrbitControls(C, cv); ctl.enableDamping = true; ctl.maxPolarAngle = 1.42; ctl.minDistance = 2.5; ctl.maxDistance = 26; ctl.screenSpacePanning = true;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a96a8, 0.8); S.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 0.75); sun.position.set(5, 11, 7); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11 }); S.add(sun);
  OFM.studio(R, S, { hemi, sun, mood: 'bench' });

  const desk = OFM.desk(26, 17); desk.position.set(-0.6, 0, 2.6); desk.receiveShadow = true; S.add(desk);
  const room = OFM.room({ style: 'maker', width: 26, wall: '#bfe0ff', wallDark: '#2b4272' }); room.position.set(-0.6, 0, 2.6 - 8.5); room.userData.setDark(dark); S.add(room);
  const mat = OFM.deskMat(11.6, 8.4); mat.position.set(-0.9, 0, 2.2); S.add(mat);

  const kit = new THREE.Group(); kit.position.y = 0.02; S.add(kit);
  const c = OFM.socoController({ breadboard: true, pins: false }); kit.add(c.group);
  const hole = (col, row) => c.breadboard.userData.hole(col, row);
  const add = (o) => { c.group.add(o.group || o); return o; };
  const led = add(OFM.plugPart('led', { color: 'red' })); led.group.position.copy(hole(14, 2));
  const res = add(OFM.plugPart('resistor')); res.group.position.copy(hole(16, 3));
  const buz = add(OFM.plugPart('buzzer')); buz.group.position.copy(hole(32, 2));

  // the motor with a fan, behind the breadboard
  const motor = new THREE.Group(); motor.position.set(2.25, 0, -1.45); c.group.add(motor);
  const M = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.5, metalness: 0.05 }, o || {}));
  const part = (geo, m, x, y, z, p) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; (p || motor).add(q); return q; };
  part(OFM.softBox(0.62, 0.14, 0.52), M('#ffc928'), 0, 0.07, 0); part(OFM.softBox(0.2, 0.46, 0.2), M('#ffc928'), 0, 0.37, 0);
  part(new THREE.CylinderGeometry(0.17, 0.17, 0.42, 28), M('#d5d9e0', { roughness: 0.35, metalness: 0.6 }), 0, 0.68, 0).rotation.x = Math.PI / 2;
  part(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 10), M('#9aa3b2', { metalness: 0.6 }), 0, 0.68, 0.3).rotation.x = Math.PI / 2;
  const fan = new THREE.Group(); fan.position.set(0, 0.68, 0.42); motor.add(fan);
  part(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 20), M('#ffffff'), 0, 0, 0, fan).rotation.x = Math.PI / 2;
  ['#3f8cff', '#ff6f59', '#21c79a'].forEach((col, j) => { const a = new THREE.Group(); a.rotation.z = (j * Math.PI * 2) / 3; fan.add(a); const b = part(OFM.softBox(0.13, 0.4, 0.025), M(col), 0, 0.24, 0, a); b.rotation.y = 0.35; });

  // wires: controller pin -> breadboard hole (or the motor)
  const pinEnd = (n) => ({ p: c.pins[n].plug.clone(), out: V(1, 0, 0) }), holeEnd = (col, row) => ({ p: hole(col, row), out: V(0, 1, 0) });
  const jumper = (a, b, color, o) => add(OFM.jumper(a, b, Object.assign({ color }, o || {})));
  const wires = {
    P0: jumper(pinEnd('P0'), holeEnd(14, 0), '#ff6f59'),
    P1: jumper(pinEnd('P1'), holeEnd(32, 0), '#3f8cff'),
    M1: jumper(pinEnd('M1'), { p: V(motor.position.x - 0.17, 0.68, motor.position.z), out: V(-1, 0, 0) }, '#ff8a3d'),
  };
  jumper(pinEnd('GND'), holeEnd(3, 'R1'), '#2a2d35'); jumper(holeEnd(22, 0), holeEnd(22, 'R1'), '#2a2d35', { slack: 0.6 }); jumper(holeEnd(35, 0), holeEnd(35, 'R1'), '#2a2d35', { slack: 0.6 });

  // small name tags over the parts
  function tag(text, x, y, z) {
    const cw = 320, ch = 96, cnv = document.createElement('canvas'); cnv.width = cw; cnv.height = ch; const g = cnv.getContext('2d');
    g.fillStyle = 'rgba(255,255,255,.94)'; g.beginPath(); g.moveTo(20, 4); g.arcTo(cw - 4, 4, cw - 4, ch - 4, 22); g.arcTo(cw - 4, ch - 4, 4, ch - 4, 22); g.arcTo(4, ch - 4, 4, 4, 22); g.arcTo(4, 4, cw - 4, 4, 22); g.fill();
    g.fillStyle = '#1d2433'; g.font = '700 46px system-ui, -apple-system, "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, cw / 2, ch / 2 + 2);
    const t = new THREE.CanvasTexture(cnv); t.anisotropy = 4; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false })); s.scale.set(0.6, 0.18, 1); s.position.set(x, y, z); s.renderOrder = 5; c.group.add(s); return s;
  }
  { const a = hole(15, 2), b = hole(33, 2); tag('P0 light', a.x, 0.95, a.z - 0.32); tag('P1 buzzer', b.x, 0.82, b.z - 0.32); tag('M1 motor', motor.position.x, 1.42, motor.position.z); }

  // the code blocks, joined to the controller by a cable
  let blocks = null, cable = null; const STACK = V(-5.35, 0, -0.85);
  function build3D() {
    if (blocks) { kit.remove(blocks.group); blocks.blocks.forEach((b) => b.dispose()); }
    const list = full(); blocks = OFM.slotProgram(list.map((b) => ({ word: b.w, tiles: b.t ? [...b.t, ''] : undefined })), lang); blocks.group.position.copy(STACK); kit.add(blocks.group);
    if (!cable) { const e = STACK.x + OFM.soco.bar[0], z = STACK.z + OFM.soco.bar[1] / 2; cable = OFM.cable([[c.usb.x - 0.04, c.usb.y, c.usb.z], [c.usb.x - 0.45, 0.12, c.usb.z - 0.15], [e + 0.5, 0.1, z - 0.25], [e + 0.04, 0.19, z]], { r: 0.03 }); kit.add(cable); }
    if (run.on) blocks.highlight(run.pc);
  }

  /* ---------- camera ---------- */
  let moved = false, view = 'board';
  function fit(which) {
    view = which || view; const box = new THREE.Box3();
    if (view === 'board') { box.setFromObject(c.group); } else box.setFromObject(kit);
    const ctr = box.getCenter(V()), r = box.getSize(V()).length() / 2, vf = (C.fov * Math.PI) / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * C.aspect);
    const dist = (r / Math.sin(Math.min(vf, hf) / 2)) * (view === 'board' ? 0.9 : 0.86) * (C.aspect < 1 ? 1.12 : 1), dir = V(0.08, 1.1, 1).normalize();
    ctl.target.copy(ctr); C.position.copy(ctr).addScaledVector(dir, Math.min(ctl.maxDistance, Math.max(ctl.minDistance, dist))); ctl.update();
  }
  function size() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; R.setSize(w, h, false); C.aspect = w / h; C.updateProjectionMatrix(); if (!moved) fit(); }
  new ResizeObserver(size).observe(stage);
  ctl.addEventListener('start', () => { moved = true; stage.classList.add('used'); });
  $$('#views [data-view]').forEach((b) => b.addEventListener('click', () => { moved = false; fit(b.dataset.view); }));

  /* ---------- sound ---------- */
  let ac = null, tone = null, soundOn = true;
  function buzz(on) {
    if (on && soundOn) {
      try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { return; }
      if (tone) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = 1320; g.gain.value = 0; g.gain.setTargetAtTime(0.035, ac.currentTime, 0.01); o.connect(g).connect(ac.destination); o.start(); tone = { o, g };
    } else if (tone) { const t = tone; tone = null; t.g.gain.setTargetAtTime(0, ac.currentTime, 0.015); setTimeout(() => { try { t.o.stop(); } catch (e) {} }, 120); }
  }
  $('#snd').addEventListener('click', (e) => { soundOn = !soundOn; e.currentTarget.setAttribute('aria-pressed', String(soundOn)); e.currentTarget.textContent = soundOn ? 'Sound on' : 'Sound off'; if (!soundOn) buzz(false); else if (out.P1) buzz(true); });

  /* ---------- running the blocks ---------- */
  const out = { P0: 0, P1: 0, M1: 0 }, run = { on: false, list: [], pc: 0, left: 0, wait: 0 };
  let fanSpeed = 0, screenText = '';
  const live = (t) => { $('#live').textContent = t; };
  function screen(big, small) { c.show(big, small); const t = small ? big + ' · ' + small : big; if (t !== screenText) { screenText = t; $('#screen').textContent = t; } }
  function set(pin, v) {
    const was = out[pin]; out[pin] = v; c.probe(pin, v ? 'high' : 'low'); wires[pin].flow(v ? 0.9 : 0); $('#o-' + pin).classList.toggle('on', !!v);
    if (pin === 'P0') led.light(v ? 1 : 0); if (pin === 'P1') buzz(!!v);
    if (was !== v) live(NAME[pin][0].toUpperCase() + NAME[pin].slice(1) + (v ? ' is on.' : ' is off.'));
  }
  function allOff() { PINS.forEach((p) => { if (out[p]) set(p, 0); c.probe(p, null); }); }
  function step() {
    const b = run.list[run.pc]; if (!b) return finish();
    blocks.highlight(run.pc); mark(run.pc);
    if (b.w === 'START') { screen('START'); run.left += 0.45; run.pc++; }
    else if (b.w === 'WHILE') { screen('WHILE', '1 = 1'); run.left += 0.35; run.pc++; }
    else if (b.w === '{') { run.left += 0.15; run.pc++; }
    else if (b.w === 'SET') { set(b.t[0], +b.t[2]); screen(b.t[0] + ' = ' + b.t[2], 'SET'); run.left += 0.4; run.pc++; }
    else if (b.w === 'WAIT') { run.wait = +b.t[0]; run.left += run.wait; screen('WAIT', run.wait + ' s'); run.pc++; }
    else if (b.w === '}') { run.left += 0.15; run.pc = run.list.findIndex((q) => q.w === '{') + 1; }
    else if (b.w === 'END') { screen('END', 'finished'); run.left += 1.2; run.pc++; run.ending = true; }
  }
  function finish() { stop(); screen('END', 'finished'); live('The program reached END.'); }
  function start() {
    ac && ac.state === 'suspended' && ac.resume();
    run.on = true; run.list = full(); run.pc = 0; run.left = 0; run.ending = false; PINS.forEach((p) => c.probe(p, 'low')); c.led(0, true);
    c.press('power', 1); setTimeout(() => c.press('power', 0), 160); goBtn(); live('Started.');
  }
  function stop() { run.on = false; allOff(); blocks.highlight(-1); mark(-1); c.led(0, false); screen('READY', 'press Start'); goBtn(); }
  const goBtn = () => { const b = $('#go'); b.setAttribute('aria-pressed', String(run.on)); b.textContent = run.on ? '■ Stop' : '▶ Start'; };
  $('#go').addEventListener('click', () => (run.on ? (stop(), live('Stopped.')) : start()));
  $('#reset').addEventListener('click', () => { if (run.on) stop(); prog = first(); loop = true; $('#loop').checked = true; changed(); live('The first blocks are back.'); });

  /* ---------- the blocks in the panel ---------- */
  const kind = (t) => (/^(P|M)\d/.test(t) ? 'pin' : /^[=]$/.test(t) ? 'op' : /^\d/.test(t) ? 'num' : 'unit');
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  function render() {
    const list = full(), inLoop = (k) => loop && k > 2 && k < list.length - 2;
    $('#prog').innerHTML = list.map((b, k) => {
      if (b.w === '{' || b.w === '}') return `<li class="blk brace" data-k="${k}" aria-label="${b.w === '{' ? 'Repeat from here' : 'Back to the top of the loop'}">${b.w}</li>`;
      const own = b.i != null, w = word(b.w), sub = lang === 'en' ? '' : `<small>${esc(b.w)}</small>`;
      const tiles = (b.t || []).map((t, j) => {
        if (!t) return '';
        const tap = own && ((b.w === 'SET' && (j === 0 || j === 2)) || (b.w === 'WAIT' && j === 0));
        const lab = b.w === 'SET' && j === 0 ? `Pin ${t}, tap to change` : b.w === 'SET' ? `Value ${t}, tap to change` : `${t} seconds, tap to change`;
        return tap ? `<button type="button" class="tile t-${kind(t)}" data-i="${b.i}" data-j="${j}" aria-label="${lab}">${esc(t)}</button>` : `<span class="tile t-${kind(t)}">${esc(t)}</span>`;
      }).join('');
      const ed = own ? `<span class="ed"><button type="button" data-up="${b.i}" aria-label="Move up" ${b.i === 0 ? 'disabled' : ''}>↑</button><button type="button" data-del="${b.i}" aria-label="Take this block out">✕</button></span>` : '';
      return `<li class="blk${inLoop(k) ? ' in' : ''}${b.w === 'START' || b.w === 'END' ? ' endpoint' : ''}" data-k="${k}"><span class="w" lang="${lang === 'en' ? 'en' : lang}">${esc(w)}${sub}</span><span class="tiles">${tiles}</span>${ed}</li>`;
    }).join('');
    $$('[data-add]').forEach((b) => (b.disabled = prog.length >= MAXB));
    if (run.on) mark(run.pc);
  }
  function mark(k) { $$('#prog .blk').forEach((li) => li.classList.toggle('now', +li.dataset.k === k)); }
  function changed() { if (run.on) { stop(); live('The blocks changed, so the controller stopped. Press Start again.'); } render(); build3D(); }
  $('#prog').addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.j != null) {
      const b = prog[+t.dataset.i], j = +t.dataset.j, cyc = (arr, v) => arr[(arr.indexOf(v) + 1) % arr.length];
      if (b.w === 'SET') b.t[j] = j === 0 ? cyc(PINS, b.t[0]) : b.t[2] === '1' ? '0' : '1'; else b.t[0] = cyc(SECS, b.t[0]);
      const keep = `[data-i="${t.dataset.i}"][data-j="${j}"]`; changed(); const n = $('#prog ' + keep); if (n) n.focus();
    } else if (t.dataset.del != null) { prog.splice(+t.dataset.del, 1); changed(); live('Block taken out.'); }
    else if (t.dataset.up != null) { const i = +t.dataset.up; [prog[i - 1], prog[i]] = [prog[i], prog[i - 1]]; changed(); const n = $(`#prog [data-up="${i - 1}"]`); if (n && !n.disabled) n.focus(); }
  });
  $$('[data-add]').forEach((b) => b.addEventListener('click', () => { if (prog.length >= MAXB) return; prog.push(b.dataset.add === 'SET' ? { w: 'SET', t: ['P0', '=', '1'] } : { w: 'WAIT', t: ['1', '', 's'] }); changed(); live(b.dataset.add + ' block added.'); }));
  $('#loop').addEventListener('change', (e) => { loop = e.target.checked; changed(); });
  $('#lang').addEventListener('change', (e) => { lang = e.target.value; render(); if (blocks) blocks.blocks.forEach((b) => b.setLang(lang)); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => blocks && blocks.blocks.forEach((b) => b.paint()));

  /* ---------- loop ---------- */
  render(); build3D(); screen('READY', 'press Start'); size(); fit('board');
  let last = performance.now(), t = 0, shown = false;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    if (run.on) { run.left -= dt; for (let k = 0; k < 12 && run.on && run.left <= 1e-9; k++) { if (run.ending) { finish(); break; } step(); } if (run.on && run.list[run.pc - 1] && run.list[run.pc - 1].w === 'WAIT' && run.left > 0) screen('WAIT', (Math.ceil(run.left * 10) / 10).toFixed(1) + ' s'); }
    fanSpeed += ((out.M1 ? 1 : 0) - fanSpeed) * Math.min(1, dt * 2.5); fan.rotation.z -= fanSpeed * dt * 24;
    if (buz.pulse) buz.pulse(out.P1 ? 0.5 + 0.5 * Math.sin(t * 60) : 0);
    Object.values(wires).forEach((w) => w.tick(dt));
    ctl.update(); R.render(S, C);
    if (!shown) { shown = true; $('#load').remove(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__soco = { start, stop, state: () => ({ on: run.on, pc: run.pc, out: Object.assign({}, out), fan: fanSpeed, blocks: full().length }) };
})();
