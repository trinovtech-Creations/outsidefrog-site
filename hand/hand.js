/* Hand control for the SoCo and fufu classrooms: every part and every button, worked by a hand in front of the camera.
   PRIVACY: the camera starts only after a person has pressed "Start the camera". Its pictures are looked at on this device
   (gesture.js, gesture-worker.js) and thrown away at once. Nothing is recorded, stored or sent.
   The hand is a finger on a touch screen (owner, 1-Jan-2027). Fingers apart: the finger is above the glass, only the ring moves, nothing can change.
   Finger and thumb together: the finger is on the glass. So: tap, hold, drag to turn, carry, slide, scroll. Two hands pulling apart: zoom, like two fingers. */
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
#handdot{position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:60}
#handdot i{position:absolute;left:0;top:0;width:60px;height:60px;margin:-30px 0 0 -30px;border-radius:50%;border:4px solid #fff;box-shadow:0 0 0 2px rgba(0,0,0,.5),inset 0 0 0 2px rgba(0,0,0,.35);transform:scale(var(--g,1))}
#handdot:after{content:"";position:absolute;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:#ffb020;box-shadow:0 0 0 2px rgba(0,0,0,.55)}
#handdot.pinch i{transform:scale(.5);background:#ffb020;border-color:#fff}#handdot.pinch:before{content:"";position:absolute;width:60px;height:60px;margin:-30px 0 0 -30px;border-radius:50%;border:4px solid #ffb020;animation:handtap .4s ease-out forwards}
@keyframes handtap{from{transform:scale(.4);opacity:1}to{transform:scale(1.7);opacity:0}}
.handon{outline:4px solid #fff!important;outline-offset:3px;box-shadow:0 0 0 11px rgba(255,176,32,.55)!important;position:relative;z-index:1}
#handbox{position:fixed;inset:0;z-index:70;display:grid;place-items:center;padding:14px;background:rgba(15,20,32,.6);overflow:auto}
#handbox>div{max-width:440px;width:100%;padding:20px;border-radius:20px;background:#fff;color:#1d2433;font:400 1rem/1.45 Inter,system-ui,sans-serif}
#handbox h2{margin:0 0 8px;font:600 1.4rem Fredoka,Inter,sans-serif}#handbox p{margin:0 0 12px}#handbox ul{list-style:none;margin:0 0 14px;padding:0}#handbox li{display:flex;gap:10px;padding:5px 0;border-top:1px solid #e6e9f0}#handbox li b{flex:0 0 46%}
#handbox .safe{padding:10px 12px;border-radius:12px;background:#e9f7ef}#handbox .bad{padding:10px 12px;border-radius:12px;background:#fdecea}
#handbox .row,#handbox .how{display:flex;gap:10px}#handbox .how{margin-bottom:10px}#handbox [aria-pressed=true]{background:#fff2dc;border-color:#ff8a08;box-shadow:inset 0 0 0 1px #ff8a08}#handbox [data-hands='1'] .h2,#handbox [data-hands='2'] .h1{display:none}#view{flex-wrap:wrap}#handbox button{flex:1;min-height:48px;border-radius:14px;border:1.5px solid #c9cfdb;background:#fff;color:#1d2433;font:600 1rem Inter,system-ui,sans-serif;cursor:pointer}#handbox .yes{background:#1f6fd6;border-color:#1f6fd6;color:#fff}
@media (max-width:640px){#handcam{width:104px;right:6px;bottom:6px}#handsee{font-size:11px}}`;
  /* the screen for the hand: dark, calm, few things, all large and far apart. Nothing here looks like the page for a finger, so that one sees at once which of the two it is */
  css.textContent += `
body.handui{--bg:#0b1020;--card:#18223e;--soft:#1f2b4d;--ink:#f3f6ff;--mute:#b3c0de;--line:#33436d;--sky:#9cc0ff;--mint:#63e3b8;color-scheme:dark}
body.handui .top{background:transparent;border:0;flex-wrap:nowrap}body.handui .top h1{flex:1}body.handui .top a,body.handui #voice,body.handui #snd{display:none}
body.handui #handb{order:9;background:#ffb020!important;border-color:#ffb020!important;color:#1b1504!important}body.handui #handb span{position:static!important;width:auto!important;height:auto!important;clip-path:none!important}
body.handui main{gap:12px;padding:0 12px 12px}body.handui #stage{border-radius:26px;box-shadow:0 0 0 2px #33436d}body.handui #panel{border:0!important;background:transparent}body.handui #nav{border:0;background:none}
body.handui .btn{min-height:72px;border-radius:24px;font:600 1.2rem/1.2 Fredoka,Inter,sans-serif}body.handui .btn.go{background:#ffb020;color:#1b1504}body.handui .btn.ghost{background:#1f2b4d;border:2px solid #4a5d92;color:#f3f6ff}
body.handui .btn2,body.handui .pick button{min-height:60px;border-radius:18px;font-size:1.02rem}body.handui .btn2{background:#3568d4}body.handui .pick button{background:#1f2b4d;border:2px solid #4a5d92;color:#f3f6ff}body.handui .pick [aria-pressed=true]{background:#f3f6ff;border-color:#f3f6ff;color:#12203f}
body.handui .lv,body.handui .les button{min-height:72px;border-radius:20px}body.handui .back{min-height:52px;padding:0 10px}body.handui .note.no{color:#ffab9c}body.handui .plan,body.handui .won{color:#1d2433}body.handui .plan{background:#dfe7fb}
body.handui #reset,body.handui #flip{display:none!important}body.handui #view button{background:rgba(11,16,32,.78);color:#f3f6ff;border:1.5px solid rgba(255,255,255,.35)}body.handui #rule{right:auto;left:16px}
/* beside the picture, never over it: what lies under a button could not be picked up */
#handcol{display:none;flex-direction:column;justify-content:center;gap:12px}body.handui #handcol{display:flex}body.handui main{grid-template-columns:minmax(0,1fr) auto clamp(350px,30vw,440px)}
#handcol button{display:grid;place-items:center;align-content:center;width:70px;min-height:62px;padding:4px 2px;border-radius:20px;border:2px solid #4a5d92;background:#1f2b4d;color:#f3f6ff;font:600 12px/1.15 Inter,system-ui,sans-serif;cursor:pointer;touch-action:manipulation}#handcol b{font:600 26px/1 Inter,system-ui,sans-serif}#handcol [hidden]{display:none}#handcol [aria-pressed=true]{background:#ffb020;color:#1b1504}
#handtip{position:absolute;left:12px;top:64px;z-index:6;max-width:min(360px,calc(100% - 150px));padding:10px 14px;border-radius:16px;background:#ffb020;color:#1b1504;font:600 1rem/1.35 Inter,system-ui,sans-serif;pointer-events:none}#handtip:empty{display:none}
#handcam{top:10px;bottom:auto;pointer-events:none}
@media (max-width:860px) and (orientation:portrait),(max-width:640px){body.handui main{grid-template-columns:minmax(0,1fr);grid-template-rows:42% auto minmax(0,1fr)}#handcol{flex-direction:row;gap:10px}#handcol button{flex:1;width:auto;max-width:110px;min-height:54px}#handcol b{font-size:20px}}
body.handfull main{grid-template-columns:minmax(0,1fr) auto!important;grid-template-rows:minmax(0,1fr) auto!important}body.handfull #panel{grid-column:1/-1}@media (max-width:860px) and (orientation:portrait),(max-width:640px){body.handfull main{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr) auto auto!important}}body.handfull #panel{max-height:42vh;min-height:0}
body.handfull #body{flex:0 1 auto;padding:4px 8px}body.handfull #body>*{display:none}
body.handfull #body>.pn,body.handfull #body>.won,body.handfull #body>.note:not(:empty),body.handfull #body>.say,body.handfull #body>.read{display:block;margin:0 0 8px}
body.handfull #body>.ctl{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:4px 0 10px}body.handfull .ctl>*{grid-column:1/-1}body.handfull .ctl>.btn2:has(+.btn2),body.handfull .ctl>.btn2+.btn2{grid-column:auto}body.handfull #body>.rng{display:block;margin:4px 0}body.handfull #body>.eyes{display:grid;margin:4px 0 10px;gap:12px}body.handfull .pick{gap:12px}
body.handfull #body>.say{padding:0;border:0;background:none;font-size:1.1rem}body.handfull .say .seat,body.handfull .say::before,body.handfull .say::after,body.handfull .say p::before,body.handfull .say p::after{display:none!important}
body.handfull .say p{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;padding:0!important;border:0!important;background:none!important;box-shadow:none!important}body.handfull .pn{font-size:1.3rem;color:#ffc95e}
body.handfull #body:has(>.ctl)>.say{display:none}body.handfull #body>.read{padding:8px 14px}body.handfull .rng input{height:56px;accent-color:#ffb020}
body.handfull #nav{gap:clamp(20px,9vw,80px);padding:8px 4px 4px}body.handfull #nav .btn{margin:0;flex:1}body.handfull #nav .btn:only-child{margin-left:auto;flex:0 1 60%}
body.handfull.handquiz #body>.quiz{display:block;position:fixed;z-index:20;left:24px;top:50%;transform:translateY(-50%);width:min(560px,calc(100vw - 120px));max-height:84vh;overflow:auto;padding:18px;border:2px solid #4a5d92;border-radius:24px;background:#18223e}body.handfull .quiz button{min-height:64px;border-radius:18px;font-size:1.05rem}
@media (min-width:900px){body.handfull #panel{flex-direction:row;align-items:center;gap:28px}body.handfull #body{flex:1}body.handfull #nav{flex:0 0 min(44vw,560px);gap:28px}body.handfull #body>.ctl{align-items:center}}
@media (max-height:520px) and (orientation:landscape){body.handfull main,body.handui main{grid-template-columns:minmax(0,1fr) auto minmax(270px,38%)!important;grid-template-rows:minmax(0,1fr)!important}body.handfull #panel{grid-column:auto;flex-direction:column;max-height:none;align-items:stretch;gap:0}body.handfull #body{flex:1}body.handfull #nav{flex:none;gap:16px}body.handfull #nav .btn:only-child{flex:1}body.handui .btn{min-height:60px;font-size:1.05rem}
#handcam{width:92px}#handcol{flex-direction:column;gap:6px}#handcol button{flex:none;min-height:50px;width:60px;font-size:11px}#handcol b{font-size:20px}body.handui #rule{display:none}#handtip{top:54px}}`;
  document.head.appendChild(css);

  const el = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; };
  const btn = el('<button id="handb" type="button" aria-pressed="false"><b aria-hidden="true">✋</b><span>Hand control</span></button>'); top.insertBefore(btn, top.querySelector('button, a')); btn.setAttribute('aria-label', 'Hand control');
  const cam = el('<div id="handcam" aria-hidden="true" hidden><video playsinline muted></video><canvas width="320" height="240"></canvas><div id="handsee"></div></div>'); stage.appendChild(cam);
  const dot = el('<div id="handdot" aria-hidden="true" hidden><i></i></div>'); document.body.appendChild(dot);
  const box = el(`<div id="handbox" role="dialog" aria-modal="true" aria-labelledby="handt" hidden><div><h2 id="handt">Use your hand like a finger on a touch screen</h2><p class="bad" hidden></p>
<div class="how" role="group" aria-label="How many hands"><button type="button" data-h="1">✋ One hand</button><button type="button" data-h="2">🙌 Two hands</button></div>
<ul><li><b>✋ Fingers apart, move</b><span>the ring moves, nothing is pressed</span></li><li><b>🤏 Finger and thumb together</b><span>tap</span></li><li><b>🤏 Stay together, move</b><span>turn the part, carry a piece, scroll</span></li><li class="h2"><b>🤏🤏 Pull both hands apart</b><span>zoom in, together: zoom out</span></li><li><b>＋ and − buttons</b><span>zoom in, out: tap, or stay on it</span></li><li><b>👍 Hold thumbs up</b><span>next step</span></li></ul>
<p class="safe"><b>The camera picture stays on this device.</b> It is not recorded and not sent to anyone. The camera stops when you switch hand control off.</p>
<p class="wait" role="status" hidden>Getting the hand finder ready. The first time this loads about 10 MB and can take up to a minute.</p><div class="row"><button type="button" class="no">Not now</button><button type="button" class="yes">Start the camera</button></div></div></div>`); document.body.appendChild(box);
  const text = el('<button id="handtext" type="button" hidden>Show the text</button>'); document.getElementById('view').appendChild(text);
  /* large buttons in the picture, for the hand and for a finger */
  const col = el('<div id="handcol" role="group" aria-label="The picture"><button type="button" data-z="1"><b aria-hidden="true">＋</b>Closer</button><button type="button" data-z="-1"><b aria-hidden="true">−</b>Away</button><button type="button" data-do="reset"><b aria-hidden="true">⟲</b>Start view</button><button type="button" data-do="flip"><b aria-hidden="true">⇅</b>Turn over</button><button type="button" data-do="quiz" aria-pressed="false"><b aria-hidden="true">?</b>Question</button></div>'); stage.after(col);
  const tip = el('<div id="handtip" role="status"></div>'); stage.appendChild(tip);
  let zoomT = 0; const zoomEnd = () => { clearInterval(zoomT); zoomT = 0; };
  col.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-z]'); if (!b) return; zoomEnd(); const k = +b.dataset.z; K.zoom(1.12 ** k); zoomT = setInterval(() => K.zoom(1.025 ** k), 33); }); addEventListener('pointerup', zoomEnd); addEventListener('pointercancel', zoomEnd);
  col.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.z && !e.detail && !zoomed(e)) K.zoom(1.12 ** +b.dataset.z); if (b.dataset.do === 'quiz') document.body.classList.toggle('handquiz'); else if (b.dataset.do) { const o = document.getElementById(b.dataset.do); if (o) o.click(); } });
  let key = false; const zoomed = () => !key; col.addEventListener('keydown', () => { key = true; }); col.addEventListener('keyup', () => { key = false; });   // with the keyboard there is no pointerdown
  const $ = (q) => box.querySelector(q), see = cam.querySelector('#handsee'), mx = cam.querySelector('canvas').getContext('2d');

  /* ---------- the dot ---------- */
  // the middle of the camera picture reaches the whole page, so that the whole hand stays in the picture also at the lower edge, where "Next" is
  const RX = 0.64, RY = 0.48, MY = 0.44, lim = (v) => Math.min(0.999, Math.max(0, v)); let at = [0, 0], off = [0, 0];
  const page = (e) => [((e.x - 0.5) / RX + 0.5) * innerWidth, ((e.y - MY) / RY + 0.5) * innerHeight];
  const to = (x, y) => { at = [lim(x / innerWidth) * innerWidth, lim(y / innerHeight) * innerHeight]; dot.style.transform = `translate(${at[0]}px,${at[1]}px)`; };
  /* one hand or two: chosen before the start, and with a finger at any time */
  const many = el('<button id="handmany" type="button" hidden></button>'); document.getElementById('view').appendChild(many); let hands = 1;
  function count(n) { hands = n; box.firstElementChild.dataset.hands = n; box.querySelectorAll('[data-h]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.h === n)); many.textContent = n === 1 ? '✋ One hand' : '🙌 Two hands'; many.setAttribute('aria-label', (n === 1 ? 'One hand' : 'Two hands') + ', press to change'); if (window.SoCoGesture) SoCoGesture.config.hands = n; }
  box.querySelectorAll('[data-h]').forEach((b) => b.addEventListener('click', () => count(+b.dataset.h))); many.addEventListener('click', () => count(3 - hands)); count(1);
  /* full size while the hand is used in a lesson. The button that brings the text back is for a finger only */
  let wantFull = true, testing = false;
  const full = () => document.body.classList.contains('handfull');
  function sync() {
    const on = running || testing, inLesson = on && K.S.view === 'lesson', f = inLesson && wantFull, C = document.body.classList; text.hidden = !inLesson; many.hidden = !on;
    if (on !== C.contains('handui')) { C.toggle('handui', on); const sp = btn.querySelector('span'); sp.textContent = on ? 'Stop hand control' : 'Hand control'; btn.setAttribute('aria-label', sp.textContent); }
    if (f !== full()) { C.toggle('handfull', f); text.textContent = f ? 'Show the text' : 'Full size'; const r = document.getElementById('reset'); if (r) r.click(); }
    const fl = document.getElementById('flip'), q = f && !!document.querySelector('#body>.quiz'), B = (n) => col.querySelector(`[data-do=${n}]`); B('flip').hidden = !fl || fl.hidden; B('quiz').hidden = !q; if (!q) C.remove('handquiz'); B('quiz').setAttribute('aria-pressed', C.contains('handquiz'));
    const t = !on || learned > 1 ? '' : !dot.hidden ? (learned ? 'Keep them together and move: the part turns.' : 'Finger and thumb together: that is a tap.') : 'Show your hand to the camera.'; if (tip.textContent !== t) tip.textContent = t;
  }
  let learned = 0;   // the two things to learn: 1 a tap, 2 a drag
  text.addEventListener('click', () => { wantFull = !wantFull; sync(); });
  /* what is under the dot. A hand is not as exact as a finger: a button within 12 px also counts, no more, or it is pressed by mistake.
     Never by hand: the bar at the top (it leads away from the lesson) and the small buttons over the picture */
  let lit = null; const USE = 'button:not([disabled]),a[href],input,label.rng,select', near = [[0, 0], [0, -12], [0, 12], [-12, 0], [12, 0]];
  function under() {
    const ok = (e) => e && !e.closest('.top,#view') && e.closest(USE), is = (u) => (u.matches('label.rng') ? u.querySelector('input') : u); let u = ok(document.elementFromPoint(at[0], at[1])); if (u) return is(u);
    if (lit && lit.isConnected) { const r = lit.getBoundingClientRect(); if (r.width && at[0] > r.left - 22 && at[0] < r.right + 22 && at[1] > r.top - 22 && at[1] < r.bottom + 22) return lit; }   // a button that is lit holds on a little: a hand trembles
    for (const [x, y] of near) { u = ok(document.elementFromPoint(at[0] + x, at[1] + y)); if (u) return is(u); } return null;
  }
  const light = (u) => { if (u === lit) return; if (lit) lit.classList.remove('handon'); lit = u; if (u) u.classList.add('handon'); };
  const send = (type, t, held) => t.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: ID, pointerType: 'mouse', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: held ? 1 : 0, clientX: at[0], clientY: at[1] }));
  // the browser knows no pointer with the hand's number and would complain
  ['setPointerCapture', 'releasePointerCapture'].forEach((n) => { const o = cv[n]; cv[n] = function (id) { if (id !== ID) return o.call(this, id); }; });

  /* ---------- pinch = a finger on the glass ---------- */
  const SLOP = 18;   // a finger that stays within this many px has not moved: without it every small tremble would turn a tap into a drag
  let grip = null, swung = -1e9, trail = [], glide = 0;   // swung: when two hands last zoomed. trail: where the ring was a moment ago
  const ago = (now, ms, far) => { let b = null; for (const q of trail) if (q.t <= now - ms) b = q; return b && Math.hypot(b.x - at[0], b.y - at[1]) < far ? b : null; }
  function slide(i) { const r = i.getBoundingClientRect(), a = +i.min || 0, b = i.max === '' ? 100 : +i.max, st = +i.step || 1, v = Math.round((a + Math.min(1, Math.max(0, (at[0] - r.left - 14) / (r.width - 28))) * (b - a) - a) / st) * st + a; if (+i.value !== v) { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); } }
  function down() {
    const u = performance.now() - swung < 300 ? null : under(); grip = { from: at.slice(), last: at.slice(), u };   // a hand that is still there after zooming is not pressing
    grip.still = true; cancelAnimationFrame(glide);
    if (u && u.type === 'range') { grip.kind = 'slide'; slide(u); } else if (u) { grip.kind = 'press'; send('pointerdown', u, true); } else if (document.elementFromPoint(...at) === cv) { grip.kind = 'cv'; send('pointerdown', cv, true); } else { const b = document.elementFromPoint(...at); grip.kind = 'scroll'; grip.box = b && b.closest('#body'); }
  }
  function move() {
    if (!grip) return;
    if (grip.kind === 'slide') { if (grip.u.isConnected) slide(grip.u); } else if (grip.kind === 'cv') send('pointermove', cv, true);
    else { const b = grip.box || (grip.kind === 'press' && grip.u.closest('#body')), d = at[1] - grip.from[1]; if (b && (grip.moved || Math.abs(d) > 24)) { grip.moved = true; b.scrollTop -= at[1] - grip.last[1]; } }
    grip.last = at.slice();
  }
  function up(lost) {
    const g = grip; grip = null; if (!g) return; if (!lost) learned = Math.max(learned, g.still ? 1 : g.kind === 'cv' ? 2 : 1);
    if (g.moved && !lost) { const a = trail[0], z = trail[trail.length - 1], b = g.box || g.u.closest('#body'); let v = a && z && z.t > a.t ? ((z.y - a.y) / (z.t - a.t)) * 16 : 0; const run = () => { b.scrollTop -= v; v *= 0.94; if (Math.abs(v) > 0.4) glide = requestAnimationFrame(run); }; if (Math.abs(v) > 3) run(); }   // the list runs on a little, as on a phone
    if (g.kind === 'slide') { if (g.u.isConnected) g.u.dispatchEvent(new Event('change', { bubbles: true })); } else if (g.kind === 'cv') send(lost ? 'pointercancel' : 'pointerup', cv);
    else if (g.kind === 'press') { const same = g.u.isConnected; send(lost ? 'pointercancel' : 'pointerup', same ? g.u : document.body); if (!lost && same && !g.moved && under() === g.u) g.u.click(); }
  }

  /* ---------- what the hand says ---------- */
  const nav = (sel) => { const b = [...document.querySelectorAll('#nav button:not([disabled])')]; const x = sel === 'next' ? b[b.length - 1] : b.length > 1 && b[0]; if (x && !document.getElementById('nav').hidden) x.click(); };
  let gone = false; const keep = (t) => { trail.push({ t, x: at[0], y: at[1] }); while (trail.length && trail[0].t < t - 260) trail.shift(); };
  function on(e) {
    if (e.type === 'error') { stop(); ask(e.message); return; }
    if (document.hidden || !box.hidden) return; sync();
    switch (e.type) {
      case 'hand': dot.hidden = !e.count; gone = !e.count; if (!e.count) { light(null); } break;
      case 'point': if (e.gap != null) dot.style.setProperty('--g', Math.min(1, Math.max(0.5, 0.5 + (e.gap - 0.25) * 0.8)).toFixed(2)); if (grip) break; to(...page(e)); keep(e.t); light(under()); send('pointermove', document.elementFromPoint(...at) === cv ? cv : document.body); break;
      case 'pinchstart': { const b = ago(e.t, 110, 90); if (b) to(b.x, b.y); /* where the ring was before the fingers closed: that is what was meant */ const p = page(e); off = [at[0] - p[0], at[1] - p[1]]; dot.classList.add('pinch'); down(); trail = []; break; }
      case 'pinchmove': {
        if (!grip) break; const p = page(e), x = p[0] + off[0], y = p[1] + off[1]; if (grip.still) { const dx = x - at[0], dy = y - at[1]; if (Math.hypot(dx, dy) < SLOP) break; grip.still = false; off[0] -= dx; off[1] -= dy; break; }   // starts from where it stands: no jump
        to(x, y); keep(e.t); move(); break; }
      case 'pinchend': dot.classList.remove('pinch'); if (grip && !grip.still && !grip.moved) { const b = ago(e.t, 130, 30); if (b) { to(b.x, b.y); if (grip.kind === 'slide') move(); } } /* fingers that open move a little: that is not meant */ up(gone || e.cancelled); light(null); break;
      case 'zoom': swung = performance.now(); K.zoom(e.factor); break;
      case 'thumbsup': nav('next'); break;
    }
  }
  const NAMES = { thumbsup: 'Thumbs up' };
  function draw() {
    if (!running) return; requestAnimationFrame(draw); sync(); const s = SoCoGesture.state, h = s.hands[0], w = !s.count || !h ? 'No hand seen' : s.mode === 'zoom' ? 'Zooming' : h.pinching ? (grip && !grip.still ? 'Moving' : 'Touching') : NAMES[h.pose] || 'Fingers apart';
    if (see.textContent !== w) { see.textContent = w; see.classList.toggle('yes', !!s.count); }
    mx.clearRect(0, 0, 320, 240); mx.fillStyle = '#ffb03a'; s.hands.forEach((h) => h.landmarks.forEach((p) => { const v = vid.videoWidth / vid.videoHeight || 4 / 3, k = Math.max(320 / v, 240) /* the picture fills the box as "cover" does */, W = k * v; mx.beginPath(); mx.arc((320 - W) / 2 + p.x * W, (240 - k) / 2 + p.y * k, 4, 0, 7); mx.fill(); }));
  }

  /* ---------- on and off ---------- */
  const vid = cam.querySelector('video'); let running = false, lib = null, back = null;
  const script = () => lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = HERE + 'gesture.js?v=3'; s.onload = ok; s.onerror = () => { lib = null; no(new Error('load')); }; document.head.appendChild(s); }));
  const show = (b) => { btn.setAttribute('aria-pressed', b); cam.hidden = !b; };
  function ask(bad) { back = document.activeElement; const b = $('.bad'); b.hidden = !bad; b.textContent = bad || ''; $('.yes').disabled = false; $('.yes').textContent = bad ? 'Try again' : 'Start the camera'; $('.wait').hidden = true; box.hidden = false; $('.yes').focus({ preventScroll: true }); box.scrollTop = 0; }
  const shut = () => { box.hidden = true; if (back && back.isConnected) back.focus({ preventScroll: true }); };
  async function start() {
    $('.yes').disabled = true; $('.yes').textContent = 'Starting…'; $('.bad').hidden = true; $('.wait').hidden = false;
    try { await script(); count(hands); Object.assign(SoCoGesture.config, { touch: true, holdMs: 700 }); await SoCoGesture.start({ video: vid, onEvent: on, base: 'vendor/mediapipe/' }); }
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
  window.handControl = { on, hands: count, test(b) { testing = b; Object.assign(SoCoGesture.config, { touch: true, holdMs: 700 }); sync(); }, full, get at() { return at; }, get running() { return running; } };   // for tests
})();
