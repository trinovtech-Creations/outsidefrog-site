/* Hand control for the SoCo and fufu classrooms: every part and every button, worked by a hand in front of the camera.
   PRIVACY: the camera starts only after a person has pressed "Start the camera". Its pictures are looked at on this device
   (gesture.js, gesture-worker.js) and thrown away at once. Nothing is recorded, stored or sent.
   The hand does what a finger does: the pinch presses buttons, moves sliders and carries pieces. So whatever works by touch works by hand. */
(function () {
  'use strict';
  const K = window.socoClass, cv = document.getElementById('cv'), stage = document.getElementById('stage'), top = document.querySelector('.top');
  if (!K || !K.turn || !cv || !stage || !top) return;
  const HERE = new URL('.', document.currentScript.src).href, ID = 9901;   // ID: the hand's own pointer number
  const can = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.Worker && window.createImageBitmap && window.isSecureContext);
  if (!can) return;   // no button where it cannot work

  const css = document.createElement('style'); css.textContent = `
#handb{opacity:1!important}#handb b{font-size:1.1rem}
#handb[aria-pressed=true]{background:#1f8a4c;color:#fff;border-color:#1f8a4c}
#handcam{position:absolute;right:10px;bottom:10px;width:148px;aspect-ratio:4/3;border-radius:12px;overflow:hidden;background:#111;z-index:6;border:2px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,.3)}
#handcam[hidden],#handbox[hidden],#handdot[hidden]{display:none!important}
#handcam video,#handcam canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scaleX(-1)}
#handsee{position:absolute;left:0;right:0;bottom:0;padding:3px 4px;font:600 12px/1.3 Inter,system-ui,sans-serif;text-align:center;color:#fff;background:rgba(20,26,40,.82)}#handsee.yes{background:#1f8a4c}
#handdot{position:fixed;left:0;top:0;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;border:3px solid #fff;background:rgba(255,138,8,.45);box-shadow:0 0 0 2px rgba(0,0,0,.45);pointer-events:none;z-index:60}
#handdot.pinch{background:#ff8a08;width:22px;height:22px;margin:-11px 0 0 -11px}
.handon{outline:4px solid #ff8a08!important;outline-offset:2px}
#handbox{position:fixed;inset:0;z-index:70;display:grid;place-items:center;padding:14px;background:rgba(15,20,32,.6);overflow:auto}
#handbox>div{max-width:440px;width:100%;padding:20px;border-radius:20px;background:#fff;color:#1d2433;font:400 1rem/1.45 Inter,system-ui,sans-serif}
#handbox h2{margin:0 0 8px;font:600 1.4rem Fredoka,Inter,sans-serif}#handbox p{margin:0 0 12px}#handbox ul{list-style:none;margin:0 0 14px;padding:0}#handbox li{display:flex;gap:10px;padding:5px 0;border-top:1px solid #e6e9f0}#handbox li b{flex:0 0 46%}
#handbox .safe{padding:10px 12px;border-radius:12px;background:#e9f7ef}#handbox .bad{padding:10px 12px;border-radius:12px;background:#fdecea}
#handbox .row,#handbox .how{display:flex;gap:10px}#handbox .how{margin-bottom:10px}#handbox [aria-pressed=true]{background:#fff2dc;border-color:#ff8a08;box-shadow:inset 0 0 0 1px #ff8a08}#handbox [data-hands='1'] .h2,#handbox [data-hands='2'] .h1{display:none}#view{flex-wrap:wrap}#handbox button{flex:1;min-height:48px;border-radius:14px;border:1.5px solid #c9cfdb;background:#fff;color:#1d2433;font:600 1rem Inter,system-ui,sans-serif;cursor:pointer}#handbox .yes{background:#1f6fd6;border-color:#1f6fd6;color:#fff}
@media (max-width:640px){#handcam{width:104px;right:6px;bottom:6px}#handsee{font-size:11px}}`;
  /* full size: in a lesson the part gets the whole page, and only what this step needs stays, large and far apart */
  css.textContent += `
body.handfull main{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto}
body.handfull #panel{border-left:0;border-top:1px solid var(--line);max-height:42vh;min-height:0}
body.handfull #body{flex:0 1 auto;padding:8px 16px 4px}body.handfull #body>*{display:none}
body.handfull #body>.pn,body.handfull #body>.won,body.handfull #body>.note:not(:empty),body.handfull #body>.say,body.handfull #body>.read{display:block;margin:0 0 6px}
body.handfull #body>.ctl,body.handfull #body>.rng{display:block;margin:4px 0}body.handfull #body>.eyes{display:grid;margin:4px 0}
body.handfull #body>.say{padding:0;border:0;background:none;font-size:1rem}body.handfull .say .seat,body.handfull .say::before,body.handfull .say::after{display:none!important}
body.handfull .say p{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}body.handfull .pn{font-size:1.15rem}
body.handfull .say p{padding:0!important;border:0!important;background:none!important;box-shadow:none!important}body.handfull .say p::before,body.handfull .say p::after{display:none!important}
body.handfull #body:has(>.ctl)>.say{display:none}body.handfull #body>.read{padding:6px 12px}body.handfull .rng input{height:52px}
body.handfull .pick{gap:14px}body.handfull .pick button,body.handfull .btn2{min-height:56px}
body.handfull #nav{gap:22vw;padding-top:8px;border-top:0;background:none}body.handfull #nav .btn{min-height:64px;margin:0;flex:1}body.handfull #nav .btn:only-child{margin-left:auto;flex:0 1 50%}
@media (max-height:520px) and (orientation:landscape){body.handfull #panel{max-height:46vh}body.handfull #nav .btn{min-height:50px}body.handfull .say p{-webkit-line-clamp:1}}`;
  document.head.appendChild(css);

  const el = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; };
  const btn = el('<button id="handb" type="button" aria-pressed="false"><b aria-hidden="true">✋</b><span>Hand control</span></button>'); top.insertBefore(btn, top.querySelector('button, a')); btn.setAttribute('aria-label', 'Hand control');
  const cam = el('<div id="handcam" aria-hidden="true" hidden><video playsinline muted></video><canvas width="320" height="240"></canvas><div id="handsee"></div></div>'); stage.appendChild(cam);
  const dot = el('<div id="handdot" aria-hidden="true" hidden></div>'); document.body.appendChild(dot);
  const box = el(`<div id="handbox" role="dialog" aria-modal="true" aria-labelledby="handt" hidden><div><h2 id="handt">Use your hand</h2><p class="bad" hidden></p>
<div class="how" role="group" aria-label="How many hands"><button type="button" data-h="1">✋ One hand</button><button type="button" data-h="2">🙌 Two hands</button></div>
<ul><li><b>👉 Point, one finger</b><span>move the dot</span></li><li><b>🤏 Pinch</b><span>press a button, carry a piece</span></li><li class="h1"><b>🖐 Open hand sideways</b><span>turn the part</span></li><li class="h1"><b>🖐 Open hand closer, away</b><span>zoom in, out</span></li><li class="h2"><b>🤏🤏 Pinch with both, move</b><span>turn the part</span></li><li class="h2"><b>🤏🤏 Pull apart, together</b><span>zoom in, out</span></li><li><b>👍 Thumbs up</b><span>next step</span></li><li><b>✊ Fist, 1 second</b><span>view back to start</span></li></ul>
<p class="safe"><b>The camera picture stays on this device.</b> It is not recorded and not sent to anyone. The camera stops when you switch hand control off.</p>
<p class="wait" role="status" hidden>Getting the hand finder ready. The first time this loads about 10 MB and can take up to a minute.</p><div class="row"><button type="button" class="no">Not now</button><button type="button" class="yes">Start the camera</button></div></div></div>`); document.body.appendChild(box);
  const text = el('<button id="handtext" type="button" hidden>Show the text</button>'); document.getElementById('view').appendChild(text);
  const $ = (q) => box.querySelector(q), see = cam.querySelector('#handsee'), mx = cam.querySelector('canvas').getContext('2d');

  /* ---------- the dot ---------- */
  // the middle of the camera picture reaches the whole page, so that the hand need not leave the picture to get to an edge
  const RX = 0.68, RY = 0.6, MY = 0.45, lim = (v) => Math.min(0.999, Math.max(0, v)); let at = [0, 0], off = [0, 0];
  const page = (e) => [((e.x - 0.5) / RX + 0.5) * innerWidth, ((e.y - MY) / RY + 0.5) * innerHeight];
  const to = (x, y) => { at = [lim(x / innerWidth) * innerWidth, lim(y / innerHeight) * innerHeight]; dot.style.transform = `translate(${at[0]}px,${at[1]}px)`; };
  /* one hand or two: chosen before the start, and with a finger at any time */
  const many = el('<button id="handmany" type="button" hidden></button>'); document.getElementById('view').appendChild(many); let hands = 1;
  function count(n) { hands = n; box.firstElementChild.dataset.hands = n; box.querySelectorAll('[data-h]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.h === n)); many.textContent = n === 1 ? '✋ One hand' : '🙌 Two hands'; many.setAttribute('aria-label', (n === 1 ? 'One hand' : 'Two hands') + ', press to change'); if (window.SoCoGesture) SoCoGesture.config.hands = n; }
  box.querySelectorAll('[data-h]').forEach((b) => b.addEventListener('click', () => count(+b.dataset.h))); many.addEventListener('click', () => count(3 - hands)); count(1);
  /* full size while the hand is used in a lesson. The button that brings the text back is for a finger only */
  let wantFull = true, testing = false;
  const full = () => document.body.classList.contains('handfull');
  function sync() { const inLesson = (running || testing) && K.S.view === 'lesson', f = inLesson && wantFull; text.hidden = !inLesson; many.hidden = !(running || testing); if (f !== full()) { document.body.classList.toggle('handfull', f); text.textContent = f ? 'Show the text' : 'Full size'; const r = document.getElementById('reset'); if (r) r.click(); } }
  text.addEventListener('click', () => { wantFull = !wantFull; sync(); });
  /* what is under the dot. A hand is not as exact as a finger: a button within 12 px also counts, no more, or it is pressed by mistake.
     Never by hand: the bar at the top (it leads away from the lesson) and the small buttons over the picture */
  const USE = 'button:not([disabled]),a[href],input,label.rng,select', near = [[0, 0], [0, -12], [0, 12], [-12, 0], [12, 0]];
  function under() { for (const [x, y] of near) { const e = document.elementFromPoint(at[0] + x, at[1] + y), u = e && !e.closest('.top,#view') && e.closest(USE); if (u) return u.matches('label.rng') ? u.querySelector('input') : u; } return null; }
  let lit = null; const light = (u) => { if (u === lit) return; if (lit) lit.classList.remove('handon'); lit = u; if (u) u.classList.add('handon'); };
  const send = (type, t, held) => t.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: ID, pointerType: 'mouse', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: held ? 1 : 0, clientX: at[0], clientY: at[1] }));
  // the browser knows no pointer with the hand's number and would complain
  ['setPointerCapture', 'releasePointerCapture'].forEach((n) => { const o = cv[n]; cv[n] = function (id) { if (id !== ID) return o.call(this, id); }; });

  /* ---------- pinch = a finger on the glass ---------- */
  let grip = null, swung = -1e9;   // swung: when the open hand last turned or zoomed
  function slide(i) { const r = i.getBoundingClientRect(), a = +i.min || 0, b = i.max === '' ? 100 : +i.max, st = +i.step || 1, v = Math.round((a + Math.min(1, Math.max(0, (at[0] - r.left - 14) / (r.width - 28))) * (b - a) - a) / st) * st + a; if (+i.value !== v) { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); } }
  function down() {
    const u = performance.now() - swung < 300 ? null : under(); grip = { from: at.slice(), last: at.slice(), u };   // a hand that closes after turning is not pressing
    if (u && u.type === 'range') { grip.kind = 'slide'; slide(u); } else if (u) { grip.kind = 'press'; send('pointerdown', u, true); } else if (document.elementFromPoint(...at) === cv) { grip.kind = 'cv'; send('pointerdown', cv, true); } else { const b = document.elementFromPoint(...at); grip.kind = 'scroll'; grip.box = b && b.closest('#body'); }
  }
  function move() {
    if (!grip) return;
    if (grip.kind === 'slide') { if (grip.u.isConnected) slide(grip.u); } else if (grip.kind === 'cv') send('pointermove', cv, true);
    else { const b = grip.box || (grip.kind === 'press' && grip.u.closest('#body')), d = at[1] - grip.from[1]; if (b && (grip.moved || Math.abs(d) > 40)) { grip.moved = true; b.scrollTop -= at[1] - grip.last[1]; } }
    grip.last = at.slice();
  }
  function up(lost) {
    const g = grip; grip = null; if (!g) return;
    if (g.kind === 'slide') { if (g.u.isConnected) g.u.dispatchEvent(new Event('change', { bubbles: true })); } else if (g.kind === 'cv') send(lost ? 'pointercancel' : 'pointerup', cv);
    else if (g.kind === 'press') { const same = g.u.isConnected; send(lost ? 'pointercancel' : 'pointerup', same ? g.u : document.body); if (!lost && same && !g.moved && under() === g.u) g.u.click(); }
  }

  /* ---------- what the hand says ---------- */
  const nav = (sel) => { const b = [...document.querySelectorAll('#nav button:not([disabled])')]; const x = sel === 'next' ? b[b.length - 1] : b.length > 1 && b[0]; if (x && !document.getElementById('nav').hidden) x.click(); };
  let gone = false;
  function on(e) {
    if (e.type === 'error') { stop(); ask(e.message); return; }
    if (document.hidden || !box.hidden) return; sync();
    switch (e.type) {
      case 'hand': dot.hidden = !e.count; gone = !e.count; if (!e.count) { light(null); } break;
      case 'point': if (grip) break; to(...page(e)); light(under()); send('pointermove', document.elementFromPoint(...at) === cv ? cv : document.body); break;
      case 'pinchstart': { const p = page(e); off = [at[0] - p[0], at[1] - p[1]]; dot.classList.add('pinch'); down(); break; }
      case 'pinchmove': { const p = page(e); to(p[0] + off[0], p[1] + off[1]); move(); break; }
      case 'pinchend': dot.classList.remove('pinch'); up(gone || e.cancelled); light(null); break;
      case 'rotate': if (Math.hypot(e.dx, e.dy) > 0.002) swung = performance.now(); K.turn(e.dx * 5, e.dy * 3); break;
      case 'zoom': swung = performance.now(); K.zoom(e.factor); break;
      case 'thumbsup': nav('next'); break;
      case 'fist': { const r = document.getElementById('reset'); if (r) r.click(); break; }
    }
  }
  const NAMES = { open: 'Open hand', fist: 'Fist', thumbsup: 'Thumbs up' };
  function draw() {
    if (!running) return; requestAnimationFrame(draw); sync(); const s = SoCoGesture.state, h = s.hands[0], w = !s.count || !h ? 'No hand seen' : s.mode === 'zoom' ? 'Zooming' : h.pinching ? 'Pinch' : NAMES[h.pose] || 'Pointing';
    if (see.textContent !== w) { see.textContent = w; see.classList.toggle('yes', !!s.count); }
    mx.clearRect(0, 0, 320, 240); mx.fillStyle = '#ffb03a'; s.hands.forEach((h) => h.landmarks.forEach((p) => { const v = vid.videoWidth / vid.videoHeight || 4 / 3, k = Math.max(320 / v, 240) /* the picture fills the box as "cover" does */, W = k * v; mx.beginPath(); mx.arc((320 - W) / 2 + p.x * W, (240 - k) / 2 + p.y * k, 4, 0, 7); mx.fill(); }));
  }

  /* ---------- on and off ---------- */
  const vid = cam.querySelector('video'); let running = false, lib = null, back = null;
  const script = () => lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = HERE + 'gesture.js?v=2'; s.onload = ok; s.onerror = () => { lib = null; no(new Error('load')); }; document.head.appendChild(s); }));
  const show = (b) => { btn.setAttribute('aria-pressed', b); cam.hidden = !b; };
  function ask(bad) { back = document.activeElement; const b = $('.bad'); b.hidden = !bad; b.textContent = bad || ''; $('.yes').disabled = false; $('.yes').textContent = bad ? 'Try again' : 'Start the camera'; $('.wait').hidden = true; box.hidden = false; $('.yes').focus({ preventScroll: true }); box.scrollTop = 0; }
  const shut = () => { box.hidden = true; if (back && back.isConnected) back.focus({ preventScroll: true }); };
  async function start() {
    $('.yes').disabled = true; $('.yes').textContent = 'Starting…'; $('.bad').hidden = true; $('.wait').hidden = false;
    try { await script(); count(hands); await SoCoGesture.start({ video: vid, onEvent: on, base: 'vendor/mediapipe/' }); }
    catch (e) { if (!box.hidden && $('.bad').hidden) ask('Hand control could not start. Please check the internet connection and try again.'); return; }
    if (box.hidden) { SoCoGesture.stop(); return; }   // "Not now" was pressed while it was starting
    running = true; shut(); show(true); see.textContent = ''; draw();
  }
  function stop() { running = false; up(true); light(null); dot.hidden = true; dot.classList.remove('pinch'); show(false); if (window.SoCoGesture) SoCoGesture.stop(); sync(); }
  btn.addEventListener('click', () => (running ? stop() : ask()));
  $('.yes').addEventListener('click', start); $('.no').addEventListener('click', shut);
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); if (e.key === 'Tab') { const b = [...box.querySelectorAll('button')].filter((x) => !x.disabled), i = b.indexOf(document.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus(); } });
  // nobody is looking at the page: the camera goes off
  document.addEventListener('visibilitychange', () => { if (document.hidden && running) stop(); }); addEventListener('pagehide', () => { if (running) stop(); });
  window.handControl = { on, hands: count, test(b) { testing = b; sync(); }, full, get at() { return at; }, get running() { return running; } };   // for tests
})();
