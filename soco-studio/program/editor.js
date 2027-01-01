/* SoCo Studio: the block editor (window.SoCoEditor). Touch first, pointer events, no framework. Needs lang.js, codegen.js and editor.css. See API.md.
   Tap a block in the tray, or drag it into the program. Drag a block by its handle (with a mouse: anywhere on it). Tap a tile to change it. */
(function () {
  'use strict';
  const L = window.SoCoProgram, DEPTH = L.LIMITS.depth, clone = (x) => JSON.parse(JSON.stringify(x));
  const NEW = { SET: { pin: 'P0', value: 1 }, WAIT: { seconds: 1 }, WHILE: { a: 'P5', op: '=', b: 1, body: [] }, IF: { a: 'P5', op: '=', b: 1, body: [], else: [] }, REPEAT: { times: 3, body: [] }, FOREVER: { body: [] } };
  const TRAY = [['SET', 'switch a pin'], ['WAIT', 'some seconds'], ['REPEAT', 'a few times'], ['FOREVER', 'again and again'], ['WHILE', 'as long as'], ['IF', 'or ELSE']];
  const SIGN = { '=': 'is the same as', '≠': 'is not the same as', '<': 'is less than', '>': 'is more than' };
  const WHAT = { digital: 'On and off', motor: 'Motors', button: 'Buttons', sensor: 'Sensors' };
  const svg = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = { undo: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'), bin: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'), close: svg('<path d="M6 6l12 12M18 6 6 18"/>'), back: svg('<path d="M21 5H8l-6 7 6 7h13zM12 9l6 6M18 9l-6 6"/>') };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), say = (v) => (typeof v === 'number' ? String(v).replace('-', '−') : v);
  const fixed = (b) => b.type === 'START' || b.type === 'END';
  const deep = (b) => { const k = L.lists(b); return k.length ? 1 + Math.max(0, ...k.flatMap((q) => b[q].map(deep))) : 0; };

  function mount(host, opts) {
    const o = opts || {}, root = document.createElement('div'); root.className = 'soco-ed'; host.appendChild(root);
    root.innerHTML = `<div class="se-bar"><div class="se-tabs" role="group" aria-label="Show the program as">${[['blocks', 'Blocks'], ['python', 'Python'], ['c', 'C']].map(([k, t]) => `<button type="button" data-tab="${k}">${t}</button>`).join('')}</div>
      <button type="button" class="se-icon" data-do="undo" aria-label="Undo" title="Undo">${ICON.undo}</button><button type="button" class="se-icon" data-do="delete" aria-label="Delete the chosen block" title="Delete the chosen block">${ICON.bin}</button></div>
      <div class="se-main"><div class="se-tray" role="group" aria-label="Blocks to add">${TRAY.map(([t, s]) => `<button type="button" class="se-new" data-new="${t}"><b>${t}</b><small>${s}</small></button>`).join('')}<div class="se-drop">${ICON.bin}<span>Drop here to take it out</span></div></div>
      <div class="se-stack"></div><div class="se-code" tabindex="0" role="region" aria-label="Code"></div></div>
      <div class="se-sheet" hidden></div><div class="se-toast" role="status"></div>`;
    const $ = (s) => root.querySelector(s), stack = $('.se-stack'), codeBox = $('.se-code'), tray = $('.se-tray'), sheet = $('.se-sheet'), toast = $('.se-toast'), main = $('.se-main');
    let prog, past = [], sel = null, tab = 'blocks', hot = null, drag = null, pick = null, toastTimer = 0, quiet = 0;

    /* ---------- the program ---------- */
    function tidy(p) {
      const q = L.normalise(p), only = (t) => q.blocks.find((b) => b.type === t) || { type: t };
      // the editor always shows one START at the top and one END at the bottom
      const clean = (list) => list.filter((b) => { L.lists(b).forEach((k) => { b[k] = clean(b[k]); }); return !fixed(b); });
      return L.normalise({ blocks: [only('START'), ...clean(q.blocks), only('END')] });
    }
    // where a block is: { list, at, owner, key, depth }
    function find(id, list, owner, key, depth) {
      list = list || prog.blocks; depth = depth || 0;
      for (let at = 0; at < list.length; at++) { const b = list[at]; if (b.id === id) return { b, list, at, owner, key, depth }; for (const k of L.lists(b)) { const r = find(id, b[k], b, k, depth + 1); if (r) return r; } }
      return null;
    }
    const listOf = (key) => { if (key === 'top') return { list: prog.blocks, depth: 0 }; const [id, k] = key.split('|'), f = find(id); return f && { list: f.b[k], depth: f.depth + 1 }; };
    const size = () => L.walk(prog, () => {});
    const remember = () => { past.push(JSON.stringify(prog)); if (past.length > 100) past.shift(); };
    function changed() { render(); if (o.onChange) o.onChange(clone(prog)); }
    function tell(t) { toast.textContent = t; toast.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('on'), 2600); }
    function fits(b, depth) {
      if (depth + deep(b) > DEPTH) { tell('That is as deep as blocks can go.'); return false; }
      return true;
    }
    // a new block goes right below the chosen row
    function place() {
      const f = sel && find(sel.id); if (!f) return { list: prog.blocks, at: prog.blocks.length - 1, depth: 0 };
      if (f.b.type === 'END') return { list: f.list, at: f.at, depth: 0 };
      if (sel.part !== 'after' && L.lists(f.b).length) return { list: f.b[sel.part === 'else' ? 'else' : 'body'], at: 0, depth: f.depth + 1 };
      return { list: f.list, at: f.at + 1, depth: f.depth };
    }
    const make = (type) => L.normalise({ blocks: [{ type, ...clone(NEW[type]) }] }).blocks[0];
    const fresh = () => { let n = 1; while (find('b' + n)) n++; return 'b' + n; };
    function add(type, to) {
      const t = to || place(), b = Object.assign(make(type), { id: fresh() });
      if (size() >= L.LIMITS.blocks) { tell('The program is full.'); return; }
      if (!fits(b, t.depth)) return;
      remember(); t.list.splice(t.at, 0, b); sel = { id: b.id, part: null }; changed(); show(b.id);
    }
    function remove(id) { const f = find(id); if (!f || fixed(f.b)) return; remember(); f.list.splice(f.at, 1); const n = f.list[f.at - 1] || f.owner; sel = n ? { id: n.id, part: f.list[f.at - 1] ? (L.lists(n).length ? 'after' : null) : f.key === 'else' ? 'else' : null } : null; changed(); }
    function move(id, key, at) {
      const f = find(id), t = listOf(key); if (!f || !t) return false;
      if (f.list === t.list && (at === f.at || at === f.at + 1)) return false;
      if (!fits(f.b, t.depth)) return false;
      remember(); f.list.splice(f.at, 1); if (f.list === t.list && at > f.at) at--; t.list.splice(at, 0, f.b); sel = { id, part: null }; changed(); show(id); return true;
    }
    // with the arrow keys: one place up or down, out of a block at its edge
    function nudge(id, d) {
      const f = find(id); if (!f || fixed(f.b)) return; const key = f.owner ? f.owner.id + '|' + f.key : 'top', to = f.at + d;
      if (to >= 0 && to < f.list.length && !fixed(f.list[to])) move(id, key, d > 0 ? to + 1 : to);
      else if (f.owner) { const q = find(f.owner.id); move(id, q.owner ? q.owner.id + '|' + q.key : 'top', d > 0 ? q.at + 1 : q.at); }
    }
    function undo() { if (!past.length) return; endDrag(); closeSheet(); prog = JSON.parse(past.pop()); if (sel && !find(sel.id)) sel = null; changed(); }

    /* ---------- drawing ---------- */
    const tile = (slot, v, cls, label) => `<button type="button" class="se-tile se-${cls}${v == null ? ' se-empty' : ''}" data-slot="${slot}" aria-label="${esc(label)}: ${v == null ? 'empty' : esc(v)}"><span>${v == null ? '?' : esc(say(v))}</span></button>`;
    const operand = (slot, v) => tile(slot, v, typeof v === 'string' ? 'pin' : 'num', slot === 'a' ? 'Look at' : 'Compare with'), eq = '<span class="se-tile se-op"><span>=</span></span>', unit = (t) => `<span class="se-tile se-unit"><span>${t}</span></span>`;
    function inner(b) {
      if (b.type === 'SET') return tile('pin', b.pin, 'pin', 'Pin') + eq + tile('value', b.value, 'num', 'Value');
      if (b.type === 'WAIT') return tile('seconds', b.seconds, 'num', 'Seconds') + unit('s');
      if (b.type === 'REPEAT') return tile('times', b.times, 'num', 'How many times') + unit('×');
      if (b.type === 'WHILE' || b.type === 'IF') return operand('a', b.a) + tile('op', b.op, 'op', 'Sign') + operand('b', b.b);
      return '';
    }
    const grip = (b) => (fixed(b) ? '<span class="se-grip se-none"></span>' : `<button type="button" class="se-grip" aria-label="Move ${b.type}. Arrow keys move it up and down."></button>`);
    const brace = (t) => `<i class="se-brace">${t}</i>`;
    const row = (b, part, body) => `<div class="se-row${part ? ' se-part' : ''}" data-row="${b.id}" data-part="${part || ''}">${body}</div>`;
    const word = (b, t) => `<button type="button" class="se-word" aria-label="Choose ${t}">${t}</button>`;
    function html(list, key) {
      const on = (b) => `<div class="se-block se-t-${b.type}" data-id="${b.id}">${row(b, '', grip(b) + word(b, b.type) + `<span class="se-tiles">${inner(b)}</span>` + (L.lists(b).length ? brace('{') : ''))}${
        L.lists(b).map((k) => (k === 'else' ? row(b, 'else', `<span class="se-grip se-none"></span>${brace('}')}${word(b, 'ELSE')}${brace('{')}`) : '') + html(b[k], b.id + '|' + k)).join('')}${L.lists(b).length ? row(b, 'after', `<span class="se-grip se-none"></span><button type="button" class="se-word se-end" aria-label="Choose the end of ${b.type}">}</button>`) : ''}</div>`;
      return `<div class="se-list" data-list="${key}">${list.map(on).join('') || '<div class="se-hole">put blocks here</div>'}</div>`;
    }
    function render() {
      const a = root.contains(document.activeElement) ? document.activeElement : null, r = a && a.closest('.se-row'), back = r && [r.dataset.row, r.dataset.part, a.dataset.slot ? `[data-slot="${a.dataset.slot}"]` : '.' + a.classList[0]], top = stack.scrollTop;
      stack.innerHTML = html(prog.blocks, 'top'); stack.scrollTop = top; if (back) { const e = stack.querySelector(`[data-row="${CSS.escape(back[0])}"][data-part="${back[1]}"] ${back[2]}`); if (e) e.focus({ preventScroll: true }); }
      if (tab !== 'blocks') { const c = window.SoCoCode[tab](prog), owner = {}; Object.entries(c.map).forEach(([id, n]) => n.forEach((q) => { owner[q] = id; })); codeBox.innerHTML = `<ol>${c.lines.map((t, i) => `<li${owner[i + 1] ? ` data-line="${esc(owner[i + 1])}"` : ''}>${esc(t) || ' '}</li>`).join('')}</ol>`; }
      marks();
    }
    function marks() {
      root.dataset.tab = tab; root.querySelectorAll('button[data-tab]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === tab)));
      stack.querySelectorAll('.se-row').forEach((r) => { const mine = sel && r.dataset.row === sel.id; r.classList.toggle('is-sel', !!mine && r.dataset.part === (sel.part || '')); r.classList.toggle('is-run', hot === r.dataset.row && !r.dataset.part); });
      // the code line of the block that runs: its first line only
      const seen = new Set(); codeBox.querySelectorAll('[data-line]').forEach((l) => { const id = l.dataset.line; l.classList.toggle('is-run', id === hot && !seen.has(id)); seen.add(id); });
      const f = sel && find(sel.id); $('[data-do="undo"]').disabled = !past.length; $('[data-do="delete"]').disabled = !f || fixed(f.b) || tab !== 'blocks';
    }
    // scrolls inside the editor only, never the page around it
    function into(box, e) { if (!e || !box.clientHeight) return; const a = box.getBoundingClientRect(), b = e.getBoundingClientRect(), m = 10; if (b.top < a.top + m) box.scrollTop += b.top - a.top - m; else if (b.bottom > a.bottom - m) box.scrollTop += b.bottom - a.bottom + m; }
    const show = (id) => into(stack, stack.querySelector(`[data-row="${CSS.escape(id)}"]`));

    /* ---------- tapping ---------- */
    function choose(id, part) { sel = sel && sel.id === id && (sel.part || '') === (part || '') ? null : { id, part: part || null }; marks(); }
    root.addEventListener('click', (e) => {
      if (Date.now() < quiet) return; // the click that follows a drag
      const t = e.target, hit = (s) => t.closest(s); let b;
      if (sheet.contains(t)) { sheetClick(t, e); return; }
      if ((b = hit('button[data-tab]'))) api.showCode(b.dataset.tab);
      else if ((b = hit('[data-do]'))) { if (b.dataset.do === 'undo') undo(); else if (sel) remove(sel.id); }
      else if ((b = hit('[data-new]'))) add(b.dataset.new);
      else if ((b = hit('button[data-slot]'))) { const r = b.closest('.se-row'); sel = { id: r.dataset.row, part: null }; marks(); openSheet(r.dataset.row, b.dataset.slot); }
      else if ((b = hit('.se-row'))) choose(b.dataset.row, b.dataset.part);
      else if ((b = hit('.se-hole'))) { const [id, k] = b.parentNode.dataset.list.split('|'); sel = { id, part: k === 'else' ? 'else' : null }; marks(); }
      else if (hit('.se-stack')) { sel = null; marks(); }
    });
    root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { if (drag) { endDrag(); e.preventDefault(); } else if (pick) { closeSheet(); e.preventDefault(); } return; }
      if (pick) { keypadKey(e); return; }
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') { undo(); e.preventDefault(); return; }
      const r = e.target.closest('.se-row'); if (!r) return;
      if (e.target.classList.contains('se-grip') && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { nudge(r.dataset.row, e.key === 'ArrowUp' ? -1 : 1); e.preventDefault(); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && !r.dataset.part) { remove(r.dataset.row); e.preventDefault(); }
    });

    /* ---------- dragging ---------- */
    // Everything is measured anew at every move, so a window that is resized or turned in between does no harm.
    root.addEventListener('pointerdown', (e) => {
      if (drag || pick || tab !== 'blocks' || (e.pointerType === 'mouse' && e.button)) return;
      const n = e.target.closest('[data-new]'), r = e.target.closest('.se-row');
      const g = r && !r.dataset.part && (e.target.closest('.se-grip') || e.pointerType === 'mouse'), f = g && find(r.dataset.row);
      if (!n && (!f || fixed(f.b))) return;
      drag = { pid: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, type: n && n.dataset.new, id: f && f.b.id, on: false, to: null };
      addEventListener('pointermove', onMove); addEventListener('pointerup', onUp); addEventListener('pointercancel', onCancel); addEventListener('blur', endDrag);
    });
    function onMove(e) {
      if (!drag || e.pointerId !== drag.pid) return; drag.x = e.clientX; drag.y = e.clientY;
      if (!drag.on) { if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) < 7) return; lift(); }
      e.preventDefault(); follow();
    }
    function lift() {
      drag.on = true; try { root.setPointerCapture(drag.pid); } catch (x) { /* a pointer made by the hand camera cannot be captured */ }
      root.classList.add('is-dragging'); if (drag.id) root.classList.add('is-moving');
      const b = drag.id ? find(drag.id).b : make(drag.type), g = (drag.ghost = document.createElement('div')); g.className = 'se-ghost'; g.setAttribute('aria-hidden', 'true');
      g.innerHTML = html([b], 'ghost'); root.appendChild(g); drag.line = document.createElement('div'); drag.line.className = 'se-line'; stack.appendChild(drag.line);
      if (drag.id) stack.querySelector(`[data-id="${CSS.escape(drag.id)}"]`).classList.add('is-lifted');
      const tick = () => { if (!drag) return; const a = stack.getBoundingClientRect(), edge = Math.min(56, a.height / 4); let v = 0; if (drag.x > a.left && drag.x < a.right) { if (drag.y < a.top + edge && drag.y > a.top - 30) v = -1; else if (drag.y > a.bottom - edge && drag.y < a.bottom + 10) v = 1; } if (!v) drag.edge = 0; else if (!drag.edge) drag.edge = performance.now(); // passing through the edge does not scroll, staying there does
        if (v && performance.now() - drag.edge > 250) { const was = stack.scrollTop; stack.scrollTop += v * 9; if (stack.scrollTop !== was) follow(); } drag.raf = requestAnimationFrame(tick); };
      drag.raf = requestAnimationFrame(tick);
    }
    const inside = (e, x, y) => { const r = e.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
    function follow() {
      const q = root.getBoundingClientRect(), { x, y } = drag; drag.ghost.style.transform = `translate(${x - q.left - 22}px, ${y - q.top - 26}px)`;
      drag.bin = inside(tray, x, y); tray.classList.toggle('is-over', drag.bin && !!drag.id); drag.to = null;
      if (!drag.bin && inside(stack, x, y)) {
        // the nearest gap between two blocks; of two gaps at one height the one nearer to the finger's side
        let best = 1e9;
        stack.querySelectorAll('.se-list').forEach((l) => {
          if (l.closest('.is-lifted')) return; const kids = [...l.children].filter((k) => k.classList.contains('se-block')), top = l.dataset.list === 'top', lr = l.getBoundingClientRect();
          for (let i = top ? 1 : 0; i <= kids.length - (top ? 1 : 0); i++) {
            const gy = !kids.length ? lr.top + lr.height / 2 : i < kids.length ? kids[i].getBoundingClientRect().top - 2 : kids[i - 1].getBoundingClientRect().bottom + 2;
            const d = Math.abs(gy - y) + Math.min(40, Math.abs(lr.left - x + 22)) * 0.1; if (d < best) { best = d; drag.to = { key: l.dataset.list, at: i, y: gy, x: lr.left, w: lr.width }; }
          }
        });
      }
      const t = drag.to, s = stack.getBoundingClientRect(); drag.line.hidden = !t;
      if (t) Object.assign(drag.line.style, { left: t.x - s.left + stack.scrollLeft + 'px', top: t.y - s.top + stack.scrollTop - 3 + 'px', width: t.w + 'px' });
    }
    function onUp(e) {
      if (!drag || e.pointerId !== drag.pid) return; const d = drag; if (d.on) { d.x = e.clientX; d.y = e.clientY; follow(); quiet = Date.now() + 80; }
      endDrag(); if (!d.on) return;
      if (d.id) { if (d.bin) remove(d.id); else if (d.to) move(d.id, d.to.key, d.to.at); } else if (d.to) { const t = listOf(d.to.key); add(d.type, { list: t.list, at: d.to.at, depth: t.depth }); }
    }
    const onCancel = (e) => { if (drag && e.pointerId === drag.pid) endDrag(); };
    function endDrag() {
      if (!drag) return; const d = drag; drag = null; cancelAnimationFrame(d.raf); removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onCancel); removeEventListener('blur', endDrag);
      if (d.ghost) d.ghost.remove(); if (d.line) d.line.remove(); root.classList.remove('is-dragging', 'is-moving'); tray.classList.remove('is-over'); stack.querySelectorAll('.is-lifted').forEach((q) => q.classList.remove('is-lifted'));
      try { root.releasePointerCapture(d.pid); } catch (x) { /* already free */ }
    }

    /* ---------- the picker ---------- */
    const pinsOf = (kinds) => kinds.map((k) => `<h4>${WHAT[k]}</h4><div class="se-grid">${L.PINS[k].map((p) => `<button type="button" class="se-big se-pin" data-v="${p}">${p}</button>`).join('')}</div>`).join('');
    const two = (a, b) => `<div class="se-grid se-two"><button type="button" class="se-big se-num" data-n="1"><b>1</b><small>${a}</small></button><button type="button" class="se-big se-num" data-n="0"><b>0</b><small>${b}</small></button></div>`;
    const other = (b, slot) => { const v = b[slot === 'a' ? 'b' : 'a']; return typeof v === 'string' ? L.kind(v) : null; };
    function openSheet(id, slot) {
      const b = find(id).b, v = b[slot]; pick = { id, slot, mode: 'num', typed: '', now: v, back: document.activeElement };
      if (slot === 'a' || slot === 'b') pick.mode = typeof v === 'number' ? 'num' : v == null && slot === 'b' ? 'num' : 'pin';
      drawSheet(); sheet.hidden = false; main.inert = true; const f = sheet.querySelector('.is-now') || sheet.querySelector('.se-x'); if (f) f.focus({ preventScroll: true });
    }
    function closeSheet() { if (!pick) return; const p = pick; pick = null; sheet.hidden = true; sheet.innerHTML = ''; main.inert = false; const e = stack.querySelector(`[data-row="${CSS.escape(p.id)}"] [data-slot="${p.slot}"]`); if (e) e.focus({ preventScroll: true }); }
    // what the keypad takes: [smallest, largest, whole numbers only, quick choices, words]
    function rule(b, slot) {
      if (slot === 'seconds') return { range: L.LIMITS.seconds, quick: [0.2, 0.5, 1, 2, 5], unit: 's' };
      if (slot === 'times') return { range: L.LIMITS.times, whole: true, quick: [2, 3, 5, 10, 20], unit: '×' };
      if (slot === 'value') return { range: L.LIMITS.motor, whole: true, quick: [[-100, 'back'], [-50, 'slow back'], [0, 'stop'], [50, 'slow'], [100, 'full']], sign: true };
      return other(b, slot) === 'sensor' ? { range: L.LIMITS.sensor, whole: true, quick: [[100, 'little'], [300], [500, 'half'], [700], [900, 'much']] } : { range: [-1023, 1023], whole: true, quick: [0, 1, 10, 100], sign: true };
    }
    function drawSheet() {
      const b = find(pick.id).b, s = pick.slot, v = b[s]; let title, body = '', tabs = '';
      const isOn = s === 'value' ? L.kind(b.pin) !== 'motor' : (s === 'a' || s === 'b') && ['digital', 'button'].includes(other(b, s));
      if (s === 'pin') { title = 'Which pin?'; body = pinsOf(['digital', 'motor']); }
      else if (s === 'op') { title = 'How do you compare?'; body = `<div class="se-grid se-two">${L.OPS.map((q) => `<button type="button" class="se-big se-sign" data-v="${esc(q)}"><b>${esc(q)}</b><small>${SIGN[q]}</small></button>`).join('')}</div>`; }
      else {
        title = { value: L.kind(b.pin) === 'motor' ? 'How fast?' : 'On or off?', seconds: 'How many seconds?', times: 'How many times?', a: 'What do you look at?', b: 'Compare with what?' }[s];
        if (s === 'a' || s === 'b') tabs = `<div class="se-tabs">${[['num', 'Number'], ['pin', 'Pin']].map(([k, t]) => `<button type="button" data-mode="${k}" aria-pressed="${pick.mode === k}">${t}</button>`).join('')}</div>`;
        if (tabs && pick.mode === 'pin') body = pinsOf(['button', 'sensor', 'digital']);
        else if (isOn) body = s !== 'value' && other(b, s) === 'button' ? two('pressed', 'not pressed') : two('on', 'off');
        else {
          const r = (pick.rule = rule(b, s)); body = `<div class="se-quick">${r.quick.map((q) => (Array.isArray(q) ? q : [q])).map(([n, t]) => `<button type="button" class="se-big se-num" data-n="${n}"><b>${say(n)}</b>${t ? `<small>${t}</small>` : ''}</button>`).join('')}</div>
          <div class="se-show"><output>${esc(say(pick.typed || (pick.now == null ? '' : String(pick.now))))}</output><span>${r.unit || ''}</span></div><p class="se-wrong" role="alert"></p>
          <div class="se-keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', r.whole ? (r.sign ? '−' : '') : '.', '0', 'back'].map((k) => (k ? `<button type="button" data-key="${k}"${k === 'back' ? ' aria-label="Delete a digit"' : ''}>${k === 'back' ? ICON.back : k}</button>` : '<span></span>')).join('')}</div><button type="button" class="se-ok" data-key="ok">OK</button>`;
        }
      }
      sheet.innerHTML = `<div class="se-card" role="dialog" aria-modal="true" aria-label="${title}"><div class="se-head"><h3>${title}</h3><button type="button" class="se-icon se-x" aria-label="Close">${ICON.close}</button></div>${tabs}${body}</div>`;
      sheet.querySelectorAll('[data-v],[data-n]').forEach((q) => { const same = q.dataset.v != null ? q.dataset.v === v : +q.dataset.n === v; q.classList.toggle('is-now', same); q.setAttribute('aria-pressed', String(same)); });
    }
    function put(v) {
      const f = find(pick.id), b = f.b, s = pick.slot, same = b[s] === v; if (same) { closeSheet(); return; }
      remember(); b[s] = v;
      // the other tiles follow, so that the block always makes sense
      if (s === 'pin' && b.value != null) { const m = L.kind(v) === 'motor'; if (m && Math.abs(b.value) === 1) b.value *= 100; else if (!m) b.value = b.value ? 1 : 0; }
      if (s === 'a' || s === 'b') {
        const q = s === 'a' ? 'b' : 'a', k = typeof v === 'string' ? L.kind(v) : null;
        if (typeof b[q] === 'number') { if (k === 'sensor' && b[q] >= 0 && b[q] <= 1) { b[q] = 500; if (b.op === '=') b.op = '<'; } else if ((k === 'button' || k === 'digital') && b[q] !== 0 && b[q] !== 1) { b[q] = 1; b.op = '='; } }
      }
      closeSheet(); changed();
    }
    function type(k) {
      const r = pick.rule, out = sheet.querySelector('output'), wrong = sheet.querySelector('.se-wrong'); if (!out) return; wrong.textContent = '';
      if (k === 'ok') {
        if (!pick.typed) { closeSheet(); return; } const n = Number(pick.typed), [a, z] = r.range;
        if (pick.typed === '-' || !Number.isFinite(n) || n < a || n > z) { wrong.textContent = `Use a number from ${say(a)} to ${z}.`; return; } put(n === 0 ? 0 : n); return;
      }
      let t = pick.typed;
      if (k === 'back') t = (t || (pick.now == null ? '' : String(pick.now))).slice(0, -1); else if (k === '−' || k === '-') { if (!r.sign) return; t = t.startsWith('-') ? t.slice(1) : '-' + t; } else if (k === '.') { if (r.whole || t.includes('.')) return; t = (t || '0') + '.'; } else if (t.replace(/\D/g, '').length < 5 && !/\.\d\d/.test(t)) t = t === '0' ? k : t + k; else return;
      pick.typed = t; if (!t) pick.now = null; out.textContent = say(t);
    }
    function keypadKey(e) { if (!sheet.querySelector('.se-keys') || e.ctrlKey || e.metaKey) return; const k = e.key; if (/^[\d.-]$/.test(k)) type(k); else if (k === 'Backspace') type('back'); else if (k === 'Enter' && !e.target.closest('[data-n],[data-mode],[data-key]:not([data-key="ok"]),.se-x')) type('ok'); else return; e.preventDefault(); }
    function sheetClick(t) {
      const b = t.closest('button'); if (!b) { if (t === sheet) closeSheet(); return; }
      if (b.classList.contains('se-x')) closeSheet(); else if (b.dataset.mode) { pick.mode = b.dataset.mode; pick.typed = ''; drawSheet(); } else if (b.dataset.v != null) put(b.dataset.v); else if (b.dataset.n != null) put(+b.dataset.n); else if (b.dataset.key) type(b.dataset.key);
    }

    /* ---------- what the page can do ---------- */
    const api = {
      el: root, get: () => clone(prog),
      // onChange is not called; undo brings the old program back
      set(p) { endDrag(); closeSheet(); const was = JSON.stringify(prog); prog = tidy(p); if (JSON.stringify(prog) !== was) { past.push(was); if (past.length > 100) past.shift(); } sel = null; hot = null; stack.scrollTop = 0; render(); },
      highlight(id) { id = id || null; if (id === hot) return; hot = id; marks(); if (hot && !drag && !pick) { if (tab === 'blocks') show(hot); else into(codeBox, codeBox.querySelector('.is-run')); } },
      showCode(k) { if (!['blocks', 'python', 'c'].includes(k)) return; endDrag(); closeSheet(); tab = k; render(); },
      undo, destroy() { endDrag(); clearTimeout(toastTimer); root.remove(); },
    };
    prog = tidy(o.program); render(); return api;
  }
  window.SoCoEditor = { mount };
})();
