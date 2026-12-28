/* SoCo 3D simulation: the kit and what it does. Join the code blocks, run them from the Controller, and the light,
   the buzzer and the motor respond. Needs three.js r128, OrbitControls, kit-models.js (global OFM) and controller.js. */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0);
  const dark = document.documentElement.dataset.theme === 'dark';
  OFM.blockWords.kn = { START: 'ಆರಂಭ', WHILE: 'ಇರುವವರೆಗೆ', SET: 'ಇಡು', WAIT: 'ಕಾಯಿ', END: 'ಅಂತ್ಯ' };

  /* ---------- the program ---------- */
  // Every block is a line of its own. START, END and the brackets can be taken out too: the Controller then says what is missing.
  const MAXB = 12, PINS = ['P0', 'P1', 'M1'], SECS = ['1', '2', '3', '4', '5'], SAY = ['Hello', '1', '2', '3', 'P0', 'P1', 'M1'];
  const NAME = { P0: 'the red light', P1: 'the buzzer', M1: 'the motor' };
  const SET = (p, v) => ({ w: 'SET', t: [p, '=', v] }), WAIT = (n) => ({ w: 'WAIT', t: [n, '', 's'] }), PRINT = (v) => ({ w: 'PRINT', t: [v] });
  const NEED = { SET: [0, 2], WAIT: [0], PRINT: [0] }; // the slots that take a tile
  const first = () => [{ w: 'START' }, PRINT('Hello'), SET('P0', '1'), SET('M1', '1'), WAIT('2'), PRINT('P0'), SET('P0', '0'), SET('P1', '1'), WAIT('1'), SET('P1', '0'), SET('M1', '0'), { w: 'END' }];
  let prog = first(), lang = 'en';
  const at = (w) => prog.findIndex((b) => b.w === w), own = (b) => !!NEED[b.w];
  // the first mistake in the chain, or null; line counts from 1, as on the Controller
  function check() {
    const bad = (code, i, w) => ({ code, line: Math.max(1, i + 1), word: w || prog[i].w });
    if (!prog.length || prog[0].w !== 'START') return bad('E01', 0, 'START');
    let open = -1;
    for (let i = 0; i < prog.length; i++) {
      const b = prog[i]; if (own(b) && NEED[b.w].some((j) => !b.t[j])) return bad('E06', i);
      if (b.w === '{') open = i; if (b.w === '}') { if (open < 0) return bad('E05', i); open = -1; }
    }
    if (open >= 0) return bad('E04', open);
    return at('END') < 0 ? bad('E03', prog.length - 1, 'END') : null;
  }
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

  // one screen, drawn once: on the 3D Controller and in the close-up under the picture
  const lcd = $('#lcd'), lcdTex = new THREE.CanvasTexture(lcd); lcdTex.anisotropy = 8;
  const kit = new THREE.Group(); kit.position.y = 0.02; S.add(kit);
  const c = OFM.socoController({ breadboard: true, pins: false, screenTexture: lcdTex }); kit.add(c.group);
  // the four lights in their own colours
  const LAMP = { power: '72,205,120', charge: '255,150,56', run: '255,203,67', error: '255,72,60' };
  Object.keys(LAMP).forEach((k, i) => {
    const q = document.createElement('canvas'); q.width = q.height = 128; const g = q.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64), rgb = LAMP[k];
    [[0, '#ffffff'], [0.1, `rgb(${rgb})`], [0.24, `rgb(${rgb})`], [0.32, `rgba(${rgb},.55)`], [0.6, `rgba(${rgb},.2)`], [1, `rgba(${rgb},0)`]].forEach((z) => r.addColorStop(z[0], z[1])); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    c.leds[i].light.material.map = new THREE.CanvasTexture(q); c.leds[i].light.material.needsUpdate = true;
  });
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
    blocks = OFM.slotProgram(prog.map((b) => ({ word: b.w, tiles: b.t ? [0, 1, 2, 3].map((i) => b.t[i] || '') : undefined })), lang); blocks.group.position.copy(STACK); kit.add(blocks.group);
    if (!cable) { const e = STACK.x + OFM.soco.bar[0], z = STACK.z + OFM.soco.bar[1] / 2; cable = OFM.cable([[c.usb.x - 0.04, c.usb.y, c.usb.z], [c.usb.x - 0.45, 0.12, c.usb.z - 0.15], [e + 0.5, 0.1, z - 0.25], [e + 0.04, 0.19, z]], { r: 0.03 }); kit.add(cable); }
    cable.visible = prog.length > 0;
    if (!moved && C.aspect) fit();
  }

  /* ---------- camera ---------- */
  let moved = false, view = 'all';
  function fit(which) {
    view = which || view; const box = new THREE.Box3();
    if (view === 'board') { box.setFromObject(c.group); } else box.setFromObject(kit);
    // move back until every corner of the kit is inside the picture, then centre what is seen
    const dir = (view === 'board' ? V(0.08, 1.1, 1) : V(0, 1.5, 1)).normalize(), tgt = box.getCenter(V()), q = V(), up = V(), right = V(), tan = Math.tan((C.fov * Math.PI) / 360);
    let dist = ctl.minDistance;
    for (let n = 0; n < 12; n++) {
      C.position.copy(tgt).addScaledVector(dir, dist); C.lookAt(tgt); C.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (let k = 0; k < 8; k++) { q.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).project(C); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
      right.setFromMatrixColumn(C.matrixWorld, 0); up.setFromMatrixColumn(C.matrixWorld, 1);
      tgt.addScaledVector(right, ((x0 + x1) / 2) * dist * tan * C.aspect).addScaledVector(up, ((y0 + y1) / 2) * dist * tan);
      dist = Math.min(ctl.maxDistance, Math.max(ctl.minDistance, dist * Math.max((x1 - x0) / 1.84, (y1 - y0) / 1.7)));
    }
    ctl.target.copy(tgt); C.position.copy(tgt).addScaledVector(dir, dist); ctl.update();
  }
  function size() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; R.setSize(w, h, false); C.aspect = w / h; C.updateProjectionMatrix(); if (!moved) fit(); }
  new ResizeObserver(size).observe(stage);
  ctl.addEventListener('start', () => { moved = true; stage.classList.add('used'); });
  $$('#views [data-view]').forEach((b) => b.addEventListener('click', () => { moved = false; fit(b.dataset.view); }));

  /* ---------- sound ---------- */
  let ac = null, tone = null, soundOn = true, level = 'low';
  function buzz(on) {
    if (on && soundOn && level !== 'off') {
      try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { return; }
      if (tone) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = 1320; g.gain.value = 0; g.gain.setTargetAtTime(level === 'high' ? 0.06 : 0.025, ac.currentTime, 0.01); o.connect(g).connect(ac.destination); o.start(); tone = { o, g };
    } else if (tone) { const t = tone; tone = null; t.g.gain.setTargetAtTime(0, ac.currentTime, 0.015); setTimeout(() => { try { t.o.stop(); } catch (e) {} }, 120); }
  }
  $('#snd').addEventListener('click', (e) => { soundOn = !soundOn; e.currentTarget.setAttribute('aria-pressed', String(soundOn)); e.currentTarget.textContent = soundOn ? 'Sound on' : 'Sound off'; if (!soundOn) buzz(false); else if (sounding()) buzz(true); });
  const sounding = () => out.P1 && run.on !== 'paused';

  /* ---------- running the blocks ---------- */
  // run.on: false, 'running' or 'paused'
  const out = { P0: 0, P1: 0, M1: 0 }, run = { on: false, pc: 0, left: 0 };
  let fanSpeed = 0, ui = { id: 'off', lights: {} }, said = '';
  const live = (t) => { if (t && t !== said) { said = t; $('#live').textContent = t; } };
  function set(pin, v) {
    out[pin] = v; wires[pin].flow(v ? 0.9 : 0); $('#o-' + pin).classList.toggle('on', !!v);
    if (pin === 'P0') led.light(v ? 1 : 0); if (pin === 'P1') buzz(!!v);
  }
  const allOff = () => PINS.forEach((p) => set(p, 0));
  function at3D(k, how) { if (blocks) blocks.blocks.forEach((b, i) => b.state(i === k ? how : null)); }
  function step() {
    const i = run.pc, b = prog[i]; if (!b || run.ending) { run.on = false; allOff(); at3D(-1); mark(-1); pad.done(); return; }
    at3D(i, 'run'); mark(i); run.left += 0.5; run.pc++;
    if (b.w === 'SET') set(b.t[0], +b.t[2]);
    else if (b.w === 'WAIT') run.left += +b.t[0] - 0.5;
    else if (b.w === '}') run.pc = at('WHILE');
    else if (b.w === 'END') run.ending = true;
    pad.line(i + 1);
    if (b.w === 'PRINT') { const v = b.t[0]; pad.print(v === 'Hello' ? (t) => t('hello') : v in out ? out[v] : v); }
  }
  const pad = window.SocoController({
    canvas: lcd, count: () => prog.length, check,
    run() { if (ac && ac.state === 'suspended') ac.resume(); allOff(); Object.assign(run, { on: 'running', pc: 0, left: 0, ending: false }); },
    // pause holds everything as it is: the light keeps its state, the buzzer is silent, the motor stands still
    pause() { run.on = 'paused'; buzz(false); PINS.forEach((p) => wires[p].flow(0)); },
    resume() { run.on = 'running'; PINS.forEach((p) => wires[p].flow(out[p] ? 0.9 : 0)); if (out.P1) buzz(true); },
    halt() { run.on = false; allOff(); at3D(-1); mark(-1); },
    test(n) { PINS.forEach((p, i) => set(p, i === n ? 1 : 0)); },
    sound(v) { level = v; },
    update(u) {
      const was = ui; ui = u; lcdTex.needsUpdate = true; lcd.setAttribute('aria-label', 'Controller screen: ' + (u.all || 'off'));
      Object.keys(LAMP).forEach((k) => { $('#l-' + k).className = 'lamp ' + (u.lights[k] || ''); });
      document.documentElement.dataset.pad = u.powered ? 'on' : 'off'; live(u.powered ? u.say : 'The Controller is off.');
      if (u.busy !== was.busy) render(); bad(); buttons();
    },
  });
  // the block with the mistake blinks red, in the list and on the table
  function bad() { const k = ui.fault ? Math.min(ui.fault.line, prog.length) - 1 : -1; $$('#prog .blk').forEach((li) => li.classList.toggle('bad', +li.dataset.k === k)); if (ui.fault) at3D(k, 'error'); badAt = k; }
  let badAt = -1;
  function buttons() {
    const b = $('#go'), label = !ui.powered ? '⏻ Switch on' : ui.id === 'running' ? 'Pause' : ui.id === 'paused' ? '▶ Go on' : '▶ Run';
    if (b.textContent !== label) b.textContent = label; b.disabled = ui.id === 'boot'; $('#stop').disabled = !ui.busy;
  }
  $('#go').addEventListener('click', () => { if (!ui.powered) pad.powerOn(); else if (ui.busy) pad.pause(); else pad.runNow(); });
  $('#stop').addEventListener('click', () => { pad.stop(); $('#go').focus(); });
  $('#reset').addEventListener('click', () => { if (ui.busy) pad.stop(); prog = first(); changed(); live('The first blocks are back.'); });

  /* ---------- the Controller's buttons: in the close-up, on the 3D Controller, on the keyboard ---------- */
  const KEY3D = { up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', ok: 'OK', b1: 'BACK', b2: 'B2', b3: 'B3', b4: 'STOP' }, NAME3D = Object.fromEntries(Object.entries(KEY3D).map(([a, b]) => [b, a]));
  const wake = () => { if (ac && ac.state === 'suspended') ac.resume(); };
  const tap = (k) => { wake(); c.press(NAME3D[k], 1); setTimeout(() => c.press(NAME3D[k], 0), 140); pad.key(k); };
  const powerDown = () => { c.press('power', 1); pad.powerDown(); }, powerUp = (cancel) => { c.press('power', 0); pad.powerUp(cancel); };
  $$('#pad [data-key]').forEach((b) => b.addEventListener('click', () => tap(b.dataset.key)));
  {
    const p = $('#power'); let viaPointer = false;
    p.addEventListener('pointerdown', (e) => { viaPointer = true; p.setPointerCapture(e.pointerId); powerDown(); });
    p.addEventListener('pointerup', () => powerUp()); p.addEventListener('pointercancel', () => powerUp(true)); p.addEventListener('contextmenu', (e) => e.preventDefault());
    p.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); if (!e.repeat) powerDown(); });
    p.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); powerUp(); } }); p.addEventListener('blur', () => powerUp(true));
    p.addEventListener('click', () => { if (!viaPointer) pad.powerOn(); viaPointer = false; }); // a screen reader's click has no hold: it switches on
  }
  const KEYS = { ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', Enter: 'OK', 1: 'BACK', 2: 'B2', 3: 'B3', 4: 'STOP' };
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('select,input,a')) return;
    if (e.key.toLowerCase() === 'p') { e.preventDefault(); if (!e.repeat) powerDown(); return; }
    const k = KEYS[e.key]; if (!k || (k === 'OK' && e.target.closest('button'))) return;
    e.preventDefault(); if (!e.repeat || e.key.startsWith('Arrow')) tap(k);
  });
  document.addEventListener('keyup', (e) => { if (e.key.toLowerCase() === 'p') powerUp(); });
  // on the 3D Controller: this runs before the camera controls see the press
  const ray = new THREE.Raycaster(), keyMeshes = Object.values(c.keys);
  function keyAt(e) {
    const r = cv.getBoundingClientRect(), m = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(m, C);
    const h = ray.intersectObjects([c.group], true)[0]; return h && keyMeshes.includes(h.object) ? h.object.userData.key : null;
  }
  let holding = null;
  stage.addEventListener('pointerdown', (e) => { if (e.target !== cv || e.button) return; const k = keyAt(e); if (!k) return; e.stopPropagation(); e.preventDefault(); holding = k; wake(); if (k === 'power') powerDown(); else tap(KEY3D[k]); }, true);
  stage.addEventListener('touchstart', (e) => { if (holding) e.stopPropagation(); }, true);
  addEventListener('pointerup', () => { if (holding === 'power') powerUp(); holding = null; }); addEventListener('pointercancel', () => { if (holding === 'power') powerUp(true); holding = null; });
  cv.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !e.buttons) cv.style.cursor = keyAt(e) ? 'pointer' : ''; });

  /* ---------- the blocks in the panel ---------- */
  const kind = (t) => (/^(P|M)\d/.test(t) ? 'pin' : /^[=]$/.test(t) ? 'op' : /^\d/.test(t) ? 'num' : 'unit');
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const TAPS = { SET: ['Pin', '', 'Value'], WAIT: ['Seconds'], PRINT: ['Print'] };
  function render() {
    const busy = ui.busy; let deep = false;
    $('#prog').innerHTML = prog.map((b, k) => {
      if (b.w === '}') deep = false;
      const cls = 'blk' + (deep ? ' in' : '') + (b.w === 'START' || b.w === 'END' ? ' endpoint' : '') + (b.w === '{' || b.w === '}' ? ' brace' : ''); if (b.w === '{') deep = true;
      const w = word(b.w), sub = w === b.w ? '' : `<small>${esc(b.w)}</small>`, n = `line ${k + 1}, ${b.w}`;
      const tiles = (b.t || []).map((t, j) => {
        if (!own(b) || !NEED[b.w].includes(j)) return t ? `<span class="tile t-${kind(t)}">${esc(t)}</span>` : '';
        return `<button type="button" class="tile ${t ? 't-' + kind(t) : 't-empty'}" data-i="${k}" data-j="${j}" ${busy ? 'disabled' : ''} aria-label="${TAPS[b.w][j]}: ${t || 'empty'}, ${n}, tap to change">${esc(t)}</button>`;
      }).join('');
      const up = own(b) ? `<button type="button" data-up="${k}" aria-label="Move up, ${n}" ${busy || upTo(k) < 0 ? 'disabled' : ''}>↑</button>` : '';
      const del = b.w === '{' ? '' : `<button type="button" data-del="${k}" aria-label="Pull this block out, ${n}">✕</button>`;
      return `<li class="${cls}" data-k="${k}"><i class="n" aria-hidden="true">${k + 1}</i><span class="w" lang="${sub ? lang : 'en'}">${esc(w)}${sub}</span>${tiles ? `<span class="tiles">${tiles}</span>` : ''}<span class="ed">${up}${del}</span></li>`;
    }).join('');
    const full = prog.filter(own).length >= MAXB; $$('[data-add]').forEach((b) => { const w = b.dataset.add, part = !(w in NEED); b.hidden = part && (at(w) >= 0 || (w === '}' && at('{') < 0)); b.disabled = busy || (!part && full); });
    $('#loop').checked = at('WHILE') >= 0; $('#loop').disabled = $('#lang').disabled = !!busy;
    if (run.on) mark(run.pc - 1);
  }
  // where a block goes when it moves up one place; WHILE and its bracket are passed together
  function upTo(k) { const p = prog[k - 1]; return !p || p.w === 'START' ? -1 : p.w === '{' ? k - 2 : k - 1; }
  function mark(k) { $$('#prog .blk').forEach((li) => { const on = +li.dataset.k === k; li.classList.toggle('now', on); if (on) { const a = $('aside'), p = $('#prog'); if (a.scrollHeight > a.clientHeight && getComputedStyle(a).overflowY === 'auto') { const y = li.offsetTop, h = li.offsetHeight; if (y < a.scrollTop + 8 || y + h > a.scrollTop + a.clientHeight - 8) a.scrollTop = y - a.clientHeight / 2; } } }); }
  function changed() { build3D(); render(); pad.changed(); }
  const keep = (sel) => { const n = $(sel); if (n && !n.disabled) n.focus({ preventScroll: true }); };
  $('#prog').addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.j != null) {
      const b = prog[+t.dataset.i], j = +t.dataset.j, list = b.w === 'SET' ? (j ? ['1', '0'] : PINS) : b.w === 'WAIT' ? SECS : SAY, all = [...list, ''];
      b.t[j] = all[(all.indexOf(b.t[j]) + 1) % all.length]; changed(); keep(`#prog [data-i="${t.dataset.i}"][data-j="${j}"]`);
    } else if (t.dataset.del != null) {
      const i = +t.dataset.del, w = prog[i].w, was = ui.busy;
      if (w === 'WHILE') { prog.splice(i, 2); const j = at('}'); if (j >= 0) prog.splice(j, 1); } else prog.splice(i, 1);
      if (was) { run.on = false; build3D(); render(); pad.fail({ code: 'E11', line: i + 1, word: w }); } else changed();
    } else if (t.dataset.up != null) { const i = +t.dataset.up, j = upTo(i); prog.splice(j, 0, prog.splice(i, 1)[0]); changed(); keep(`#prog [data-up="${j}"]`); }
  });
  const tail = () => { const a = at('}'), b = at('END'); return a >= 0 ? a : b >= 0 ? b : prog.length; }; // new blocks go to the end, inside the loop
  const MAKE = { SET: () => SET('P0', '1'), WAIT: () => WAIT('1'), PRINT: () => PRINT('Hello') };
  $$('[data-add]').forEach((b) => b.addEventListener('click', () => {
    const w = b.dataset.add; if (MAKE[w]) prog.splice(tail(), 0, MAKE[w]()); else prog.splice(w === 'START' ? 0 : w === 'END' ? prog.length : tail(), 0, { w });
    changed(); live(w + ' block added.'); if (b.hidden) $('#go').focus({ preventScroll: true });
  }));
  $('#loop').addEventListener('change', (e) => {
    if (e.target.checked) { const i = at('START') + 1, z = at('END'); prog.splice(z < 0 ? prog.length : z, 0, { w: '}' }); prog.splice(i, 0, { w: 'WHILE', t: ['1', '=', '1'] }, { w: '{' }); }
    else { const i = at('WHILE'); prog.splice(i, 2); const j = at('}'); if (j >= 0) prog.splice(j, 1); }
    changed();
  });
  $('#lang').addEventListener('change', (e) => { lang = e.target.value; render(); if (blocks) blocks.blocks.forEach((b) => b.setLang(lang)); });
  if (document.fonts) { const again = () => { blocks && blocks.blocks.forEach((b) => b.paint()); pad.render(); }; document.fonts.ready.then(again); document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', again); }

  /* ---------- loop ---------- */
  render(); build3D(); pad.render(); size(); fit('all');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let last = performance.now(), t = 0, shown = false;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    if (run.on === 'running') { run.left -= dt; for (let k = 0; k < 12 && run.on === 'running' && run.left <= 1e-9; k++) step(); }
    Object.keys(LAMP).forEach((k, i) => { const p = ui.lights[k]; c.led(i, p === 'on' || (p === 'slow' && now % 1000 < 500)); });
    if (badAt >= 0) at3D(badAt, calm || now % 1000 < 550 ? 'error' : null);
    fanSpeed += ((out.M1 && run.on !== 'paused' ? 1 : 0) - fanSpeed) * Math.min(1, dt * (run.on === 'paused' ? 12 : 2.5)); fan.rotation.z -= fanSpeed * dt * 24;
    if (buz.pulse) buz.pulse(sounding() ? 0.5 + 0.5 * Math.sin(t * 60) : 0);
    Object.values(wires).forEach((w) => w.tick(dt));
    ctl.update(); R.render(S, C);
    if (!shown) { shown = true; $('#load').remove(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__soco = { pad, keys: () => Object.fromEntries(Object.entries(c.keys).map(([n, k]) => { const v = k.getWorldPosition(V()).project(C), r = cv.getBoundingClientRect(); return [n, [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]]; })), state: () => Object.assign(pad.state(), { on: run.on, pc: run.pc, out: Object.assign({}, out), fan: fanSpeed, tone: !!tone, chain: prog.map((b) => b.w).join(' '), lights: ui.lights }) };
})();
