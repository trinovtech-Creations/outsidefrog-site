/* SoCo classroom, Level 1: the parts of the kit. Pieces are listed in building order, the first one lies on the desk. */
(function () {
  'use strict';
  const C = window.SoCoClass, P = C.P, PI = Math.PI, V = C.V, STEEL = '#cfd4dc';

  C.part('controller', {
    n: 'SoCo Controller', tag: 'The brain', gap: 0.62,
    what: 'This is the brain of the kit. It reads your code blocks one by one, and switches the lights, the buzzer and the motor on and off.',
    pieces: [
      P('Bottom case', 'A strong plastic tray. It holds everything and keeps fingers away from the electronics.', 'holds everything from below', (h) => { h.tray(3.3, 0.46, 1.8, 0.09, '#f3f1ea', 0, 0, 0, { cr: 0.16 }); }),
      P('Battery', 'It stores energy, so the Controller also works without a wall plug. The CHARGE light shows when it is filling up.', 'stores energy', (h) => { h.box(1.5, 0.24, 1.0, '#3f8cff', -0.6, 0.22, 0); h.text('BATTERY', 1.1, 0.4, -0.6, 0.345, 0); h.wire([[0.15, 0.24, 0.2], [0.45, 0.24, 0.3], [0.7, 0.3, 0.2]], 0.025, '#e5383b'); h.wire([[0.15, 0.24, -0.1], [0.45, 0.24, -0.15], [0.7, 0.3, -0.05]], 0.025, '#23262e'); }),
      P('Circuit board', 'Thin copper lines on this board join all the parts, like roads between houses. The gold pins at the edge are where your wires go.', 'has copper roads and gold pins', (h) => { h.pcb(3.02, 1.52, '#1c8a4e', 0, 0.44, 0); for (let i = 0; i < 11; i++) h.box(0.1, 0.06, 0.05, '#f0c040', 1.5, 0.5, -0.6 + i * 0.12, { m: 'metal' }); }),
      P('Main chip', 'A tiny computer, called a microcontroller. It follows your program, one block after another.', 'thinks and follows your program', (h) => { h.chip(0.56, 0.56, '#1d1f24', 0.05, 0.55, 0.42, 'CHIP', { k: 'chip' }); }),
      P('Screen', 'It shows which line is running, and tells you when a block is wrong.', 'shows words and numbers', (h) => { h.box(1.3, 0.07, 0.98, '#10131a', -0.76, 0.62, -0.12, { m: 'gloss' }); h.put(new THREE.PlaneGeometry(1.16, 0.84), '#fff', -0.76, 0.659, -0.12, { mat: new THREE.MeshBasicMaterial({ map: C.canvas(464, 336, (x, W, H) => { x.fillStyle = '#0d1b2a'; x.fillRect(0, 0, W, H); x.fillStyle = '#5df08c'; x.font = '700 84px Inter, Verdana, sans-serif'; x.textAlign = 'center'; x.fillText('Hello', W / 2, 150); x.fillStyle = '#ffc531'; x.font = '600 44px Inter, Verdana, sans-serif'; x.fillText('Line 2 of 12', W / 2, 240); }) }), r: [-PI / 2, 0, 0], flat: true }); }),
      P('Buttons', 'Arrows to move, OK to start, STOP to stop and a red power button.', 'you press with your fingers', (h) => { const K = '#262a33'; h.cyl(0.13, 0.13, 0.18, K, 0.85, 0.66, -0.12); for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) h.box(0.2, 0.18, 0.2, K, 0.85 + a * 0.29, 0.66, -0.12 + b * 0.29); for (let i = 0; i < 4; i++) h.box(0.22, 0.18, 0.18, K, 0.4 + i * 0.3, 0.66, 0.62); h.cyl(0.1, 0.1, 0.18, '#d8323a', 1.42, 0.66, -0.68); }),
      P('Top cover', 'It closes the box. It has a window for the screen and holes for the buttons.', 'closes the box', (h) => { const H = [{ x: -0.76, z: -0.12, w: 1.18, d: 0.86 }, { x: 0.85, z: -0.12, R: 0.15 }, { x: 1.42, z: -0.68, R: 0.12 }]; for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) H.push({ x: 0.85 + a * 0.29, z: -0.12 + b * 0.29, w: 0.23, d: 0.23 }); for (let i = 0; i < 4; i++) H.push({ x: 0.4 + i * 0.3, z: 0.62, w: 0.25, d: 0.21 }); h.plate(3.3, 1.8, 0.22, '#f8f6f0', 0, 0.57 + 0.01, 0, H, { cr: 0.16 }); }),
    ],
    demo: {
      t: 'The chip sends a 1 to a pin and the light on that pin comes on. It sends a 0 and the light goes off. Try it.', hide: ['Top cover', 'Buttons', 'Screen'],
      ui: [{ k: 'on', type: 'toggle', on: 'Send 0 to P0', off: 'Send 1 to P0' }],
      start(p, X) { X.led = X.lamp('#ff3b30', 2.5, 0, 0.1); X.f = X.flow([[0.05, 0.66, 0.42], [0.6, 0.62, 0.2], [1.5, 0.6, 0.1], [2.1, 0.5, 0.1], [2.44, 0.3, 0.1]], 9); },
      tick(p, X, v) { X.led.set(v.on ? 1 : 0); X.f.set(v.on ? 0.5 : 0); const c = p.piece('Main chip').chip; c.material.emissive.set('#3f8cff'); c.material.emissiveIntensity = v.on ? 0.35 + 0.25 * Math.sin(X.t * 8) : 0; },
      read: (v) => `SET P0 = ${v.on ? 1 : 0} → the light is <b>${v.on ? 'on' : 'off'}</b>`,
    },
    quiz: ['Which piece follows your program, one block after another?', 'The main chip', 'The battery', 'The top cover'],
  });

  C.part('breadboard', {
    n: 'Breadboard', tag: 'Join parts without glue', gap: 0.75,
    what: 'You push parts and wires into the holes to join them. No glue and no hot tool, so you can pull them out and try again.',
    pieces: [
      P('Sticky base', 'The paper-thin base closes the board from below and holds the metal inside.', 'closes the board from below', (h) => { h.plate(3.4, 2.2, 0.07, '#e8dcb8', 0, 0.035, 0, [], { cr: 0.06 }); }),
      P('Short metal strips', 'Each strip hides under five holes. Everything you push into those five holes is joined.', 'joins five holes in a column', (h) => { const g = []; for (let i = 0; i < 14; i++) for (const e of [-1, 1]) { const m = h.box(0.13, 0.16, 0.72, '#c3a55c', -1.43 + i * 0.22, 0.17, e * 0.46, { m: 'metal' }); g.push(m); } h.g.userData.strips = g; }),
      P('Long metal rails', 'These long strips run along the edges. One is for power, one is for ground (GND).', 'runs all along the edge', (h) => { h.g.userData.rails = [-0.98, 0.98].map((z) => h.box(3.1, 0.16, 0.1, '#c3a55c', 0, 0.17, z, { m: 'metal' })); }),
      P('Plastic top', 'The part you see. Every hole guides a wire down to the metal strip below it.', 'has all the holes', (h) => {
        const H = []; for (let i = 0; i < 14; i++) for (const e of [-1, 1]) for (let r = 0; r < 5; r++) H.push({ x: -1.43 + i * 0.22, z: e * (0.18 + r * 0.14), w: 0.07, d: 0.07, r: 0.01 });
        for (let i = 0; i < 14; i++) for (const e of [-1, 1]) H.push({ x: -1.43 + i * 0.22, z: e * 0.98, w: 0.07, d: 0.07, r: 0.01 });
        h.plate(3.4, 2.2, 0.2, '#f5f5f1', 0, 0.36, 0, H, { cr: 0.06 }); h.box(3.36, 0.03, 0.09, '#d6d7d2', 0, 0.455, 0); }),
    ],
    demo: {
      t: 'Move the wire from hole to hole. The metal strip that lights up shows which holes are joined.', xray: { 'Plastic top': 0.28 },
      ui: [{ k: 'c', type: 'range', label: 'Column', min: 1, max: 14, step: 1, v: 5 }, { k: 'rail', type: 'toggle', on: 'Go back to a column', off: 'Try the long rail' }],
      start(p, X) { X.w = X.b.group(0, 0, 0); const b = X.b; b.wire([[0, 0.4, 0], [0, 1.1, 0], [0.3, 1.7, 0.1], [0.9, 2.0, 0.3]], 0.045, '#ff6f59', { in: X.w }); b.box(0.12, 0.42, 0.12, '#1b1d23', 0, 0.72, 0, { in: X.w }); },
      tick(p, X, v) { const i = v.c - 1; X.w.position.set(-1.43 + i * 0.22, 0, v.rail ? 0.98 : 0.32); const s = p.piece('Short metal strips').strips, r = p.piece('Long metal rails').rails, g = 0.7 + 0.3 * Math.sin(X.t * 6); s.forEach((m, k) => { m.material.emissive.set('#ff8a00'); m.material.emissiveIntensity = !v.rail && k === i * 2 + 1 ? g : 0; }); r.forEach((m, k) => { m.material.emissive.set('#ff8a00'); m.material.emissiveIntensity = v.rail && k === 1 ? g : 0; }); },
      read: (v) => (v.rail ? 'The long rail joins <b>every hole</b> along the edge.' : `Column ${v.c}: these <b>5 holes</b> are joined.`),
    },
    quiz: ['Two wires are in the same column, on the same side. Are they joined?', 'Yes, the metal strip joins them', 'No, never', 'Only when it is dark'],
  });

  C.part('resistor', {
    n: 'Resistor', tag: 'Keeps the light safe', axis: 'x', gap: 0.62,
    what: 'A resistor makes the path for electricity narrow. Less current gets through, so the light does not burn out.',
    pieces: [
      P('Ceramic rod', 'The middle of the resistor. It does not let electricity through, and it can take some heat.', 'does not let electricity through', (h) => { h.rod(0.3, 0.3, 1.9, '#f3efe6', 0, 0.62, 0, { r: [0, 0, PI / 2], m: 'soft' }); }, { out: [0, 0, 0] }),
      P('Carbon path', 'A thin dark layer wrapped round the rod. Electricity has to go round and round through it, and that slows it down.', 'electricity has to go round and round', (h) => { h.coil(0.33, 1.7, 7, 0.05, '#3a3d46', 0, 0.62, 0, { r: [0, 0, PI / 2], m: 'soft' }); }, { out: [0, 1.0, 0] }),
      P('Left leg and cap', 'A metal cap with a leg. Electricity can come in here.', 'is the metal leg on the left', (h) => { h.rod(0.39, 0.39, 0.3, STEEL, -0.92, 0.62, 0, { r: [0, 0, PI / 2], m: 'metal' }); h.rod(0.05, 0.05, 1.1, STEEL, -1.6, 0.62, 0, { r: [0, 0, PI / 2], m: 'metal' }); }, { out: [-0.9, 0, 0] }),
      P('Right leg and cap', 'The other leg. It does not matter which way round you put a resistor.', 'is the metal leg on the right', (h) => { h.rod(0.39, 0.39, 0.3, STEEL, 0.92, 0.62, 0, { r: [0, 0, PI / 2], m: 'metal' }); h.rod(0.05, 0.05, 1.1, STEEL, 1.6, 0.62, 0, { r: [0, 0, PI / 2], m: 'metal' }); }, { out: [0.9, 0, 0] }),
      P('Coat with stripes', 'The hard coat protects it. The coloured stripes are a code: orange, orange, brown means 330 ohms.', 'has a colour code', (h) => { h.turn([[0.0, -1.12], [0.4, -1.12], [0.5, -1.02], [0.5, -0.72], [0.44, -0.6], [0.44, 0.6], [0.5, 0.72], [0.5, 1.02], [0.4, 1.12], [0, 1.12]], '#e6cd9d', 0, 0.62, 0, { r: [0, 0, PI / 2] }); [[-0.86, '#f08a24', 0.508], [-0.4, '#f08a24', 0.45], [0.0, '#7a4a22', 0.45], [0.86, '#c9a227', 0.508]].forEach((s) => h.rod(s[2], s[2], 0.16, s[1], s[0], 0.62, 0, { r: [0, 0, PI / 2] })); }, { out: [0, 2.1, 0] }),
    ],
    demo: {
      t: 'Change the resistor. A bigger number lets less current through, so the light gets dimmer.', xray: { 'Coat with stripes': 0.25 },
      ui: [{ k: 'r', type: 'pick', label: 'Resistor', list: ['220 Ω', '330 Ω', '1000 Ω', '4700 Ω'], v: 1 }],
      start(p, X) { X.led = X.lamp('#ff3b30', 2.6, 0, 0); X.f = X.flow([[-2.3, 0.62, 0], [-1, 0.62, 0], [0, 0.95, 0.1], [1, 0.62, 0], [2.1, 0.62, 0], [2.56, 0.3, 0]], 16); },
      tick(p, X, v) { const k = 330 / [220, 330, 1000, 4700][v.r]; X.led.set(Math.min(1.25, Math.pow(k, 0.6))); X.f.set(0.08 + 0.42 * Math.pow(k, 0.7)); },
      read: (v) => { const r = [220, 330, 1000, 4700][v.r]; return `About <b>${((3 / r) * 1000).toFixed(1)} mA</b> flows (5 volts, red light)`; },
    },
    quiz: ['Why does a light need a resistor?', 'To keep the current small', 'To make it louder', 'To change its colour'],
  });

  C.part('led', {
    n: 'LED light', tag: 'Turns electricity into light', gap: 0.95,
    what: 'LED means light-emitting diode. Electricity can go through it in one direction only, and then it glows.',
    pieces: [
      P('Short leg with a cup', 'The minus side (−). It ends in a small cup that throws the light upwards. This leg goes to GND.', 'is minus and ends in a cup', (h) => { h.box(0.09, 1.05, 0.09, STEEL, 0.25, 0.525, 0, { m: 'metal' }); h.box(0.42, 0.3, 0.12, STEEL, 0.14, 1.2, 0, { m: 'metal' }); h.turn([[0, 0], [0.16, 0], [0.27, 0.2], [0.24, 0.2], [0.15, 0.05], [0, 0.05]], STEEL, 0.04, 1.36, 0, { m: 'metal', two: true }); }, { out: [0, 0, 0] }),
      P('Light chip', 'A tiny crystal, smaller than a grain of sand in real life. This is where the light is made.', 'makes the light', (h) => { h.box(0.17, 0.08, 0.17, '#ffb3a8', 0.04, 1.45, 0, { em: '#ff3b30', ei: 0.25, k: 'chip' }); }, { out: [0, 0.75, 0] }),
      P('Long leg', 'The plus side (+). It is longer, so you can tell the two legs apart. This leg goes to the pin, for example P0.', 'is plus and longer', (h) => { h.box(0.09, 1.35, 0.09, STEEL, -0.32, 0.375, 0, { m: 'metal' }); h.box(0.14, 0.42, 0.12, STEEL, -0.32, 1.24, 0, { m: 'metal' }); }, { out: [-1.0, 0, 0] }),
      P('Gold wire', 'Thinner than a hair. It carries electricity from the long leg to the light chip.', 'is thinner than a hair', (h) => { h.wire([[-0.32, 1.45, 0], [-0.24, 1.62, 0], [-0.06, 1.64, 0], [0.04, 1.49, 0]], 0.016, '#f0c040', { m: 'metal' }); }, { out: [-0.35, 1.25, 0] }),
      P('Coloured dome', 'Hard clear plastic. It protects the chip and works as a lens, so the light goes forward.', 'protects the chip and guides the light', (h) => { h.turn([[0, 0.98], [0.78, 0.98], [0.8, 1.0], [0.8, 1.14], [0.68, 1.16], [0.68, 1.75], [0.62, 2.02], [0.45, 2.25], [0.22, 2.38], [0, 2.42]], '#ff5a4e', 0, 0, 0, { m: 'gloss', op: 0.42, k: 'dome' }); }, { out: [0, 2.0, 0] }),
    ],
    demo: {
      t: 'Send electricity in at the long leg and it glows. Now turn the LED round and see what happens.', lift: 0.35,
      ui: [{ k: 'on', type: 'toggle', on: 'Switch off', off: 'Switch on', v: 1 }, { k: 'flip', type: 'toggle', on: 'Turn it back', off: 'Turn the LED round' }],
      start(p, X) { X.a = X.flow([[-0.32, -0.2, 0.08], [-0.32, 0.8, 0.08], [-0.28, 1.6, 0.05], [0.04, 1.6, 0.05], [0.14, 1.2, 0.08], [0.25, 0.7, 0.08], [0.25, 0, 0.08]], 12); X.g = X.glow('#ff4a3d', 4.4, 0, 1.6, 0); },
      tick(p, X, v) { const on = v.on && !v.flip ? 1 : 0; X.a.set(on ? 0.35 : 0); X.g.material.opacity += (on * 0.95 - X.g.material.opacity) * 0.2; const d = p.piece('Coloured dome').dome.material, c = p.piece('Light chip').chip.material; d.emissive.set('#ff3b30'); d.emissiveIntensity = on * 0.8; c.emissiveIntensity = 0.25 + on * 2.5; p.root.rotation.y += ((v.flip ? PI : 0) - p.root.rotation.y) * 0.12; },
      read: (v) => (v.flip ? 'Wrong way round: <b>no light</b>. The long leg must go to the pin.' : v.on ? 'Plus at the long leg: it <b>glows</b>.' : 'No electricity, no light.'),
    },
    quiz: ['Which leg goes to the pin P0?', 'The long leg (+)', 'The short leg (−)', 'It does not matter'],
  });

  C.part('button', {
    n: 'Push button', tag: 'Tells SoCo you pressed', gap: 0.75,
    what: 'A button is a gate for electricity. Press it and the gate closes, so electricity can go through. Let go and it opens again.',
    pieces: [
      P('Base with four legs', 'Metal legs come out of a plastic base. The two sides do not touch each other yet.', 'has four metal legs', (h) => { h.tray(2, 0.62, 2, 0.12, '#2b2f38', 0, 0.3, 0, { cr: 0.1 }); for (const x of [-1, 1]) { for (const z of [-0.6, 0.6]) { h.box(0.08, 0.6, 0.2, STEEL, x * 1.08, 0.3, z, { m: 'metal' }); h.box(0.2, 0.06, 0.2, STEEL, x * 1.0, 0.56, z, { m: 'metal' }); } h.box(0.5, 0.05, 0.9, '#f0c040', x * 0.55, 0.45, 0, { m: 'metal', k: x < 0 ? 'c1' : 'c2' }); } }, { out: [0, 0, 0] }),
      P('Springy metal dome', 'A thin curved metal plate. Push it and it snaps flat and joins the two sides. That is the click you feel.', 'clicks and joins the two sides', (h) => { h.put(new THREE.SphereGeometry(1.0, 36, 12, 0, PI * 2, 0, PI * 0.24), '#dfe3ea', 0, -0.17, 0, { m: 'metal', two: true, k: 'dome' }); }),
      P('Button top', 'The part you press with your finger.', 'your finger presses', (h) => { h.cyl(0.56, 0.6, 0.12, '#ffc531', 0, 0.92, 0, { k: 'a' }); h.cyl(0.42, 0.42, 0.62, '#ffc531', 0, 1.22, 0, { k: 'b' }); }),
      P('Metal cover', 'A steel plate with a hole. It keeps all the pieces together.', 'keeps all the pieces together', (h) => { h.plate(2, 2, 0.09, STEEL, 0, 1.03, 0, [{ x: 0, z: 0, R: 0.46 }], { m: 'metal', cr: 0.1 }); for (const x of [-1, 1]) for (const z of [-1, 1]) h.cyl(0.09, 0.09, 0.08, '#8f96a3', x * 0.8, 1.09, z * 0.8, { m: 'metal' }); }),
    ],
    demo: {
      t: 'Press and hold. The dome goes flat, the two sides join, and SoCo reads a 1.', xray: { 'Metal cover': 0.35, 'Button top': 0.5 },
      ui: [{ k: 'on', type: 'hold', label: 'Press and hold' }],
      start(p, X) { X.k = 0; X.f = X.flow([[-1.9, 0.12, 0], [-1.1, 0.4, 0], [-0.5, 0.55, 0.05], [0, 0.6, 0.05], [0.5, 0.55, 0.05], [1.1, 0.4, 0], [1.9, 0.12, 0]], 12); },
      tick(p, X, v) { X.k += ((v.on ? 1 : 0) - X.k) * 0.35; const d = p.piece('Springy metal dome').dome, t = p.piece('Button top'); d.scale.y = 1 - 0.75 * X.k; d.position.y = -0.17 + 0.54 * X.k; t.a.position.y = 0.92 - 0.17 * X.k; t.b.position.y = 1.22 - 0.17 * X.k; X.f.set(X.k > 0.8 ? 0.4 : 0); },
      read: (v) => `The button reads <b>${v.on ? 1 : 0}</b>: ${v.on ? 'pressed' : 'not pressed'}`,
    },
    quiz: ['What happens inside when you press the button?', 'The metal dome joins the two sides', 'The battery gets full', 'A light comes on inside it'],
  });

  C.part('buzzer', {
    n: 'Buzzer', tag: 'Makes a beep', gap: 0.72,
    what: 'A buzzer turns electricity into sound. A thin metal plate inside shakes very fast, and the shaking air is the beep you hear.',
    pieces: [
      P('Base with two pins', 'Electricity comes in at plus (+) and goes out at minus (−).', 'has a plus pin and a minus pin', (h) => { h.cyl(1.1, 1.1, 0.16, '#2b2f38', 0, 0.42, 0); for (const e of [-1, 1]) h.rod(0.05, 0.05, 0.42, STEEL, e * 0.5, 0.2, 0, { m: 'metal' }); }, { out: [0, 0, 0] }),
      P('Magnet ring', 'A ring-shaped magnet. It always pulls the metal plate a little.', 'is a magnet all the time', (h) => { h.tube(0.92, 0.62, 0.38, '#5a6070', 0, 0.7, 0, { m: 'metal' }); }),
      P('Wire coil', 'Copper wire wound round an iron core. It becomes a magnet only when electricity flows.', 'is a magnet only when electricity flows', (h) => { h.cyl(0.2, 0.2, 0.42, '#8f96a3', 0, 0.7, 0, { m: 'metal' }); h.coil(0.34, 0.32, 7, 0.045, '#d07a3c', 0, 0.68, 0, { k: 'coil' }); }),
      P('Thin metal plate', 'The coil pulls it down and lets it go, more than 2000 times in one second. That makes the sound.', 'shakes to make the sound', (h) => { h.cyl(0.9, 0.9, 0.035, '#e4c46a', 0, 0.95, 0, { m: 'metal', k: 'plate' }); h.cyl(0.2, 0.2, 0.05, '#8f96a3', 0, 0.98, 0, { m: 'metal', k: 'dot' }); }),
      P('Black cap', 'A little room for the sound. It gets louder in here and comes out through the hole.', 'has a hole to let the sound out', (h) => { h.turn([[0.26, 1.72], [1.02, 1.72], [1.12, 1.62], [1.12, 0.36], [1.04, 0.36], [1.04, 1.58], [0.26, 1.6], [0.26, 1.72]], '#23262d', 0, 0, 0, { two: true }); h.text('+', 0.3, 0.3, -0.66, 1.725, 0); }),
    ],
    demo: {
      t: 'Switch it on. The coil pulls the plate, lets go, pulls again. Here it is slowed down so you can see it.', xray: { 'Black cap': 0.22 },
      ui: [{ k: 'on', type: 'toggle', on: 'Stop the buzzer', off: 'Start the buzzer' }],
      start(p, X) { X.wv = X.waves([0, 1.75, 0], [0, 1, 0], '#ff6f59'); X.n = 0; },
      tick(p, X, v, dt) { const q = p.piece('Thin metal plate'), s = v.on ? Math.sin(X.t * 38) * 0.05 : 0; q.plate.position.y = 0.95 + s; q.dot.position.y = 0.98 + s; const c = p.piece('Wire coil').coil.material; c.emissive.set('#ff6a00'); c.emissiveIntensity = v.on ? 0.5 + 0.4 * Math.sin(X.t * 38) : 0; X.n -= dt; if (v.on && X.n <= 0) { X.n = 0.28; X.wv.send(); } X.tone(v.on ? 2300 : 0, 0.03); },
      read: (v) => `SET P1 = ${v.on ? 1 : 0} → <b>${v.on ? 'beep' : 'quiet'}</b>`,
    },
    quiz: ['What makes the sound in a buzzer?', 'A thin metal plate that shakes', 'A tiny bell', 'Hot air'],
  });

  C.part('motor', {
    n: 'Motor', tag: 'Makes things move', axis: 'x', gap: 0.8,
    what: 'A motor turns electricity into movement. Magnets push and pull a coil of wire, so it spins and turns a fan or a wheel.',
    pieces: [
      P('Metal case', 'A steel tube that holds the motor together and keeps the magnets in place.', 'is the steel tube outside', (h) => { h.tube(0.84, 0.78, 1.7, STEEL, 0, 0.86, 0, { r: [0, 0, PI / 2], m: 'metal' }); h.box(1.3, 0.12, 0.9, '#ffc531', 0, 0.03, 0); }, { out: [0, 0, 0] }),
      P('Two magnets', 'One magnet pulls, the other one pushes. They do not move.', 'pulls and pushes but does not move', (h) => { for (const e of [0, 1]) h.put(new THREE.CylinderGeometry(0.77, 0.77, 1.3, 26, 1, true, (e ? PI : 0) - 1.05, 2.1), e ? '#e5383b' : '#3f6fd8', 0, 0.86, 0, { r: [0, 0, PI / 2], two: true }); for (const e of [0, 1]) h.put(new THREE.CylinderGeometry(0.62, 0.62, 1.3, 26, 1, true, (e ? PI : 0) - 1.05, 2.1), e ? '#b92a2e' : '#2f56b0', 0, 0.86, 0, { r: [0, 0, PI / 2], two: true }); }, { out: [0, 1.75, 0] }),
      P('Spinning coil', 'Copper wire on an iron core. With electricity it becomes a magnet, so the two outside magnets make it turn.', 'becomes a magnet and turns', (h) => { const s = h.group(0, 0.86, 0, 'spin'); h.rod(0.06, 0.06, 2.9, '#dfe3ea', 0.2, 0, 0, { r: [0, 0, PI / 2], m: 'metal', in: s }); for (let i = 0; i < 3; i++) { const a = h.group(0, 0, 0, null, s); a.rotation.x = (i * PI * 2) / 3; h.box(1.1, 0.42, 0.16, '#6d7483', 0, 0.25, 0, { m: 'metal', in: a }); h.box(1.12, 0.09, 0.44, '#6d7483', 0, 0.5, 0, { m: 'metal', in: a }); for (let j = 0; j < 4; j++) h.box(1.2, 0.055, 0.28, '#d07a3c', 0, 0.18 + j * 0.07, 0, { m: 'metal', in: a }); } h.rod(0.16, 0.16, 0.3, '#d9a441', -0.82, 0, 0, { r: [0, 0, PI / 2], m: 'metal', in: s }); }, { out: [2.6, 0, 0] }),
      P('End cap with brushes', 'Two small springs, called brushes, touch the turning part and bring electricity to the coil.', 'brings electricity to the coil', (h) => { h.cyl(0.82, 0.82, 0.16, '#f3f1ea', -0.95, 0.86, 0, { r: [0, 0, PI / 2] }); for (const e of [-1, 1]) { h.box(0.3, 0.07, 0.16, '#c8743a', -0.8, 0.86 + e * 0.2, 0, { m: 'metal' }); h.box(0.34, 0.05, 0.16, '#f0c040', -1.15, 0.86 + e * 0.45, 0, { m: 'metal' }); } }, { out: [-1.4, 0, 0] }),
      P('Fan', 'The blades push the air. You can put a wheel here too.', 'pushes the air', (h) => { const f = h.group(1.6, 0.86, 0, 'fan'); h.cyl(0.17, 0.17, 0.24, '#ffffff', 0, 0, 0, { r: [0, 0, PI / 2], in: f }); ['#3f8cff', '#ff6f59', '#21c79a'].forEach((c, i) => { const a = h.group(0, 0, 0, null, f); a.rotation.x = (i * PI * 2) / 3; h.box(0.05, 0.62, 0.3, c, 0, 0.44, 0, { r: [0, 0.5, 0], in: a }); }); }, { out: [3.4, 0, 0] }),
    ],
    demo: {
      t: 'Slide to the right to go forward and to the left to go backward. More power means faster.', xray: { 'Metal case': 0.18, 'Two magnets': 0.55 }, view: [0.35, 0.55, 1],
      ui: [{ k: 's', type: 'range', label: 'Power', min: -100, max: 100, step: 10, v: 40, unit: '%' }],
      start(p, X) { X.s = 0; }, tick(p, X, v, dt) { X.s += (v.s / 100 - X.s) * Math.min(1, dt * 4); const a = X.s * dt * 16; p.piece('Spinning coil').spin.rotation.x += a; p.piece('Fan').fan.rotation.x += a; },
      read: (v) => (v.s ? `M1: <b>${Math.abs(v.s)}%</b>, ${v.s > 0 ? 'forward' : 'backward'}` : 'M1 = 0: the motor <b>stands still</b>'),
    },
    quiz: ['What makes the coil turn?', 'Magnets pull and push it', 'The fan blows it round', 'It is wound up like a toy'],
  });

  C.part('light', {
    n: 'Light sensor', tag: 'Sees bright and dark', gap: 0.7,
    what: 'This is an eye that only knows bright and dark. It gives SoCo a number: a big number for bright, a small number for dark.',
    pieces: [
      P('Blue board', 'It carries all the small parts and joins them with copper lines.', 'carries all the small parts', (h) => { h.pcb(3, 1.6, '#2456c9', 0, 0.16, 0); }, { out: [0, 0, 0] }),
      P('Pins', 'Power, ground and signal. These go to the Controller.', 'goes to the Controller', (h) => { h.pins(3, 1.36, 0.28, 0, { along: 'z', p: 0.3, out: [1, 0, 0], len: 0.7 }); }, { out: [1.1, 0, 0] }),
      P('Small chip', 'It compares the light with your setting: brighter or darker?', 'compares bright and dark', (h) => { h.chip(0.5, 0.4, '#1d1f24', 0.55, 0.28, 0.42, null, { two: true }); }, { out: [0, 0.8, 0] }),
      P('Setting screw', 'Turn it to choose how dark is “dark”.', 'you can turn with a screwdriver', (h) => { h.box(0.46, 0.4, 0.46, '#3f8cff', 0.55, 0.41, -0.42); h.cyl(0.15, 0.15, 0.08, '#f0c040', 0.55, 0.63, -0.42, { m: 'metal' }); h.box(0.22, 0.03, 0.04, '#6b5a1c', 0.55, 0.675, -0.42); }, { out: [0, 1.4, 0] }),
      P('Light cell', 'The wavy line lets more electricity through when light falls on it.', 'has a wavy line that feels light', (h) => { h.cyl(0.5, 0.5, 0.2, '#f2c79a', -0.7, 0.42, 0, { k: 'cell' }); const pts = []; for (let i = 0; i < 6; i++) { const w = i === 0 || i === 5 ? 0.2 : 0.34, z = -0.3 + i * 0.12, e = i % 2 ? 1 : -1; pts.push([-0.7 + e * w, 0.53, z], [-0.7 - e * w, 0.53, z]); } h.wire(pts, 0.025, '#b0472f', { tension: 0.1 }); for (const e of [-1, 1]) h.rod(0.03, 0.03, 0.24, STEEL, -0.7 + e * 0.25, 0.24, 0, { m: 'metal' }); }, { out: [0, 1.4, 0] }),
    ],
    demo: {
      t: 'Make the room brighter or darker and watch the number.', ui: [{ k: 'l', type: 'range', label: 'Light in the room', min: 0, max: 100, step: 5, v: 70, unit: '%' }],
      start(p, X) { X.sun = X.b.ball(0.32, '#ffe28a', -1.9, 2.5, -0.3, { em: '#ffcf3a' }); X.g = X.glow('#ffd84a', 3, -1.9, 2.5, -0.3); X.f = X.flow([[-1.75, 2.25, -0.25], [-1.2, 1.4, -0.1], [-0.75, 0.6, 0]], 8, '#ffe28a'); X.m = X.meter(1.2, 1.9, -0.2); },
      tick(p, X, v) { const k = v.l / 100; X.sun.material.emissiveIntensity = k * 1.3; X.g.material.opacity = k; X.f.set(k * 0.5); X.m.set(k, v.l + '%'); X.dim(0.35 + 0.65 * k); },
      read: (v) => `The sensor reads <b>${v.l}</b> – ${v.l < 30 ? 'dark: a night lamp would switch on' : v.l > 70 ? 'bright' : 'in between'}`,
    },
    quiz: ['It gets dark. What does the number do?', 'It gets smaller', 'It gets bigger', 'It turns red'],
  });

  C.part('sound', {
    n: 'Sound sensor', tag: 'Hears a clap', gap: 0.7,
    what: 'This is an ear for SoCo. Sound shakes a thin skin inside the microphone, and the shaking becomes an electric signal.',
    pieces: [
      P('Red board', 'It carries the microphone and joins it to the pins.', 'carries the microphone', (h) => { h.pcb(3, 1.6, '#c62e3a', 0, 0.16, 0); }, { out: [0, 0, 0] }),
      P('Pins', 'Power, ground and signal for the Controller.', 'goes to the Controller', (h) => { h.pins(3, 1.36, 0.28, 0, { along: 'z', p: 0.3, out: [1, 0, 0], len: 0.7 }); }, { out: [1.1, 0, 0] }),
      P('Amplifier chip', 'The signal from the microphone is tiny. This chip makes it bigger.', 'makes a tiny signal bigger', (h) => { h.chip(0.5, 0.4, '#1d1f24', 0.6, 0.28, 0, null, { two: true }); }, { out: [0.3, 0.7, 0] }),
      P('Back plate', 'It has an electric charge and does not move.', 'has a charge and stays still', (h) => { h.cyl(0.52, 0.52, 0.12, '#d9a441', -0.7, 0.3, 0, { m: 'metal' }); }, { out: [0, 0.6, 0] }),
      P('Thin skin', 'Lighter than paper. Sound makes it shake, and its distance to the back plate changes.', 'shakes when a sound comes', (h) => { h.cyl(0.5, 0.5, 0.025, '#bfe3ff', -0.7, 0.5, 0, { op: 0.85, k: 'skin' }); h.ring(0.5, 0.035, '#8f96a3', -0.7, 0.5, 0, { r: [PI / 2, 0, 0], m: 'metal' }); }, { out: [0, 1.25, 0] }),
      P('Metal can', 'It protects the skin. The hole at the top lets the sound in.', 'protects the skin and has a hole', (h) => { h.turn([[0.2, 0.86], [0.56, 0.86], [0.6, 0.82], [0.6, 0.22], [0.57, 0.22], [0.57, 0.8], [0.2, 0.83], [0.2, 0.86]], STEEL, -0.7, 0, 0, { m: 'metal', two: true }); }, { out: [0, 2.0, 0] }),
    ],
    demo: {
      t: 'Clap, whisper or shout. A louder sound shakes the skin more, and the number goes up.', xray: { 'Metal can': 0.25 },
      ui: [{ k: 'w', type: 'btn', label: 'Whisper', val: 0.25 }, { k: 'w', type: 'btn', label: 'Clap', val: 0.7 }, { k: 'w', type: 'btn', label: 'Shout', val: 1 }],
      start(p, X) { X.a = 0; X.q = []; X.wv = X.waves([-0.7, 3.0, 0], [0, -1, 0], '#3f8cff', 2.1); X.m = X.meter(1.2, 1.9, -0.2); },
      tick(p, X, v, dt) { if (v.w) { const k = v.w; v.w = 0; for (let i = 0; i < 3; i++) X.q.push([X.t + i * 0.14, k]); } X.q = X.q.filter((q) => { if (X.t < q[0]) return true; X.wv.send(q[1]); if (!q[2]) { X.hit = X.hit || []; X.hit.push([X.t + 0.75, q[1]]); } return false; }); X.hit = (X.hit || []).filter((q) => { if (X.t < q[0]) return true; X.a = Math.max(X.a, q[1]); return false; }); X.a *= Math.pow(0.16, dt); p.piece('Thin skin').skin.position.y = 0.5 + Math.sin(X.t * 45) * 0.06 * X.a; X.top = Math.max(X.a, (X.top || 0) * Math.pow(0.6, dt)); X.m.set(X.a, Math.round(X.a * 100) + ''); },
      read: () => 'A clap fan starts when the number goes <b>over 50</b>.',
    },
    quiz: ['What shakes when a sound comes in?', 'The thin skin', 'The back plate', 'The pins'],
  });

  C.part('distance', {
    n: 'Distance sensor', tag: 'Measures like a bat', gap: 0.7, view: [0.55, 0.6, 1],
    what: 'It sends a sound so high that you cannot hear it, and waits for the echo. The longer the echo takes, the farther away the thing is.',
    pieces: [
      P('Board', 'It holds the two round “eyes” and all the small parts.', 'holds the two round eyes', (h) => { h.pcb(3.6, 1.6, '#2456c9', 0, 0.9, -0.1); h.g.children.forEach((m) => { m.rotation.x += PI / 2; m.position.set(0, 0.9, m.position.y - 0.9 - 0.1); }); h.box(1.9, 0.14, 0.7, '#ffc531', 0, 0.06, -0.1); }, { out: [0, 0, 0] }),
      P('Four pins', 'Power, ground, “send now” (TRIG) and “echo came back” (ECHO).', 'has four names: power, ground, TRIG and ECHO', (h) => { h.box(0.8, 0.16, 0.16, '#1b1d23', 0, 0.24, -0.24); for (let i = 0; i < 4; i++) h.box(0.06, 0.06, 0.7, '#f0c040', -0.3 + i * 0.2, 0.24, -0.5, { m: 'metal' }); }, { out: [0, 0, -1.4] }),
      P('Clock crystal', 'It ticks very evenly, millions of times a second, so the time can be measured.', 'ticks like a clock', (h) => { h.box(0.6, 0.2, 0.18, '#dfe3ea', 0, 1.42, 0.04, { m: 'metal' }); }, { out: [0, 1.0, 0.4] }),
      P('Sender', 'It shakes 40 000 times a second and sends the sound out.', 'sends the sound out', (h) => { h.tube(0.62, 0.56, 0.62, STEEL, -1.05, 0.9, 0.28, { r: [PI / 2, 0, 0], m: 'metal' }); h.rod(0.56, 0.56, 0.06, '#23262d', -1.05, 0.9, 0.3, { r: [PI / 2, 0, 0], k: 'disc' }); h.text('T', 0.4, 0.4, -1.05, 0.9, 0.335, { r: [0, 0, 0] }); }, { out: [-0.5, 0, 1.7] }),
      P('Receiver', 'It listens for the echo that comes back.', 'listens for the echo', (h) => { h.tube(0.62, 0.56, 0.62, STEEL, 1.05, 0.9, 0.28, { r: [PI / 2, 0, 0], m: 'metal' }); h.rod(0.56, 0.56, 0.06, '#23262d', 1.05, 0.9, 0.3, { r: [PI / 2, 0, 0], k: 'disc' }); h.text('R', 0.4, 0.4, 1.05, 0.9, 0.335, { r: [0, 0, 0] }); }, { out: [0.5, 0, 1.7] }),
    ],
    demo: {
      t: 'Move the wall. Watch the sound fly out, hit the wall and come back.', view: [0.9, 0.75, 0.75],
      ui: [{ k: 'd', type: 'range', label: 'Distance to the wall', min: 10, max: 100, step: 5, v: 60, unit: ' cm' }],
      start(p, X) { X.wall = X.b.box(3.4, 1.9, 0.16, '#ff8f7d', 0, 0.95, 4); X.p = 0; X.r1 = X.b.ring(0.4, 0.045, '#3f8cff', -1.05, 0.9, 1, { em: '#3f8cff', ei: 0.8 }); X.r2 = X.b.ring(0.4, 0.045, '#21c79a', 1.05, 0.9, 1, { em: '#21c79a', ei: 0.8 }); },
      tick(p, X, v, dt) { const L = 0.9 + v.d * 0.036, z0 = 0.62; X.wall.position.z = z0 + L; X.p = (X.p + (dt * 1.7) / L) % 2.4; const k = Math.min(1, X.p), j = X.p - 1; X.r1.visible = X.p < 1; X.r1.position.set(-1.05 + 1.05 * k, 0.9, z0 + L * k); X.r1.scale.setScalar(0.8 + k); X.r2.visible = j > 0 && j < 1; X.r2.position.set(1.05 * j, 0.9, z0 + L * (1 - j)); X.r2.scale.setScalar(1.8 - j); },
      read: (v) => `The echo takes <b>${((v.d * 2) / 34.3).toFixed(1)} thousandths</b> of a second → ${v.d} cm`,
    },
    quiz: ['The echo takes longer to come back. What does it mean?', 'The thing is farther away', 'The thing is closer', 'The battery is empty'],
  });

  /* ---------- the whole kit ---------- */
  const o3 = (g, x) => { g.add(x.group || x); return x; };
  C.part('kit1', {
    n: 'Build the alarm lamp', tag: 'Put the whole kit together', kit: true, mid: 1.9, row: 5.6, view: [0, 1.0, 1],
    what: 'Now you use everything you know. You will put the kit together, run your code blocks, and make a light, a beep and a fan work one after another.',
    pieces: [
      P('Controller and breadboard', 'The brain, with a breadboard on its side.', 'is the brain of the kit', (h) => { const c = OFM.socoController({ breadboard: true, pins: false }); c.show('Ready', 'SoCo'); o3(h.g, c); h.g.userData.c = c; }),
      P('Red light', 'The long leg goes to the wire from P0.', 'glows red', (h, q) => { const l = OFM.plugPart('led', { color: 'red' }); l.group.position.copy(q.hole(14, 2)); o3(h.g, l); h.g.userData.led = l; }),
      P('Resistor', 'It sits between the light and ground and keeps the light safe.', 'keeps the light safe', (h, q) => { const l = OFM.plugPart('resistor'); l.group.position.copy(q.hole(16, 3)); o3(h.g, l); }),
      P('Buzzer', 'Its plus pin gets the wire from P1.', 'beeps', (h, q) => { const l = OFM.plugPart('buzzer'); l.group.position.copy(q.hole(32, 2)); o3(h.g, l); h.g.userData.buz = l; }),
      P('Fan motor', 'It gets its power from M1.', 'makes wind', (h) => { const m = h.group(2.25, 0, -1.45), A = { in: m }; h.box(0.62, 0.14, 0.52, '#ffc928', 0, 0.07, 0, A); h.box(0.2, 0.46, 0.2, '#ffc928', 0, 0.37, 0, A); h.cyl(0.17, 0.17, 0.42, STEEL, 0, 0.68, 0, { in: m, r: [PI / 2, 0, 0], m: 'metal' }); const f = h.group(0, 0.68, 0.32, 'fan', m); h.cyl(0.07, 0.07, 0.1, '#ffffff', 0, 0, 0, { in: f, r: [PI / 2, 0, 0] }); ['#3f8cff', '#ff6f59', '#21c79a'].forEach((c, i) => { const a = h.group(0, 0, 0, null, f); a.rotation.z = (i * PI * 2) / 3; h.box(0.13, 0.4, 0.03, c, 0, 0.24, 0, { in: a, r: [0, 0.35, 0] }); }); }),
      P('Wire for the light', 'From pin P0 to the light.', 'goes from P0 to the light', (h, q) => { h.g.userData.w = o3(h.g, OFM.jumper(q.pin('P0'), q.at(14, 0), { color: '#ff6f59' })); }),
      P('Wire for the buzzer', 'From pin P1 to the buzzer.', 'goes from P1 to the buzzer', (h, q) => { h.g.userData.w = o3(h.g, OFM.jumper(q.pin('P1'), q.at(32, 0), { color: '#3f8cff' })); }),
      P('Wire for the motor', 'From M1 to the fan motor.', 'goes from M1 to the fan', (h, q) => { h.g.userData.w = o3(h.g, OFM.jumper(q.pin('M1'), { p: V(2.08, 0.68, -1.45), out: V(-1, 0, 0) }, { color: '#ff8a3d' })); }),
      P('Black ground wires', 'They bring the electricity back to GND. Without them nothing works.', 'brings the electricity back to GND', (h, q) => { const k = { color: '#2a2d35' }, s = { color: '#2a2d35', slack: 0.6 }; o3(h.g, OFM.jumper(q.pin('GND'), q.at(3, 'R1'), k)); o3(h.g, OFM.jumper(q.at(22, 0), q.at(22, 'R1'), s)); o3(h.g, OFM.jumper(q.at(35, 0), q.at(35, 'R1'), s)); }),
      P('Code blocks', 'Your program: light, beep and fan. A cable joins it to the Controller.', 'is your program', (h) => { const set = (p, v) => ({ word: 'SET', tiles: [p, '=', v, ''] }), wait = { word: 'WAIT', tiles: ['1', '', 's', ''] }, b = OFM.slotProgram([{ word: 'START' }, set('P0', '1'), wait, set('P1', '1'), wait, set('M1', '1'), { word: 'END' }], 'en'); b.group.position.set(-4.4, 0, -0.75); o3(h.g, b); h.g.userData.b = b; const z = -0.75 + OFM.soco.bar[1] / 2, e = -4.4 + OFM.soco.bar[0]; o3(h.g, OFM.cable([[-1.34, 0.24, -0.2], [-1.62, 0.12, -0.3], [e + 0.35, 0.1, z - 0.1], [e + 0.04, 0.19, z]], { r: 0.03 })); }, { rest: [-0.5, 0, 0.9] }),
    ],
    demo: {
      t: 'You built it. Press Run and watch the blocks work from START to END.', ui: [{ k: 'go', type: 'btn', label: 'Run', val: 1 }],
      start(p, X) { X.i = -1; X.left = 0; X.sp = 0; X.w = ['Wire for the light', 'Wire for the buzzer', 'Wire for the motor'].map((n) => p.piece(n).w); },
      tick(p, X, v, dt) {
        const c = p.piece('Controller and breadboard').c, b = p.piece('Code blocks').b.blocks, led = p.piece('Red light').led, buz = p.piece('Buzzer').buz;
        if (v.go) { v.go = 0; X.i = 0; X.left = 0.7; X.out = [0, 0, 0]; b.forEach((q, i) => q.state(i ? null : 'run')); c.show('START', 'line 1'); }
        if (X.i >= 0) { X.left -= dt; if (X.left <= 0) { X.i++; if (X.i > 7) { X.i = -1; X.out = [0, 0, 0]; b.forEach((q) => q.state(null)); c.show('Done', 'Press Run again'); } else if (X.i < 7) { b.forEach((q, i) => q.state(i === X.i ? 'run' : null)); X.left = [0.7, 0.5, 1, 0.5, 1, 0.5, 2.2][X.i]; const o = { 1: 0, 3: 1, 5: 2 }[X.i]; if (o != null) X.out[o] = 1; c.show(['START', 'P0 = 1', 'WAIT 1', 'P1 = 1', 'WAIT 1', 'M1 = 1', 'END'][X.i], 'line ' + (X.i + 1)); } else X.left = 0.1; } }
        const o = X.out || [0, 0, 0]; led.light(o[0]); X.tone(o[1] ? 1320 : 0, 0.02); if (buz.pulse) buz.pulse(o[1] ? 0.5 + 0.5 * Math.sin(X.t * 60) : 0); X.sp += (o[2] - X.sp) * Math.min(1, dt * 3); p.piece('Fan motor').fan.rotation.z -= X.sp * dt * 22; X.w.forEach((w, i) => { w.flow(o[i] ? 0.9 : 0); w.tick(dt); });
      },
      stop(p, X) { p.piece('Red light').led.light(0); X.w.forEach((w) => w.flow(0)); p.piece('Code blocks').b.blocks.forEach((q) => q.state(null)); p.piece('Controller and breadboard').c.show('Ready', 'SoCo'); },
      read: () => 'Light, then beep, then fan: <b>the blocks run in order</b>.',
    },
    quiz: ['The light stays dark, but the program runs. What do you check first?', 'The wires and which way round the light is', 'The colour of the desk', 'The name of the kit'],
  });

  C.level({ id: 1, n: 'Level 1', t: 'Lights, sound and motion', d: 'Meet the Controller and the sensors. Open each part, see how it works, and build your first machine.', c: '#ff6f59', parts: ['controller', 'breadboard', 'resistor', 'led', 'button', 'buzzer', 'motor', 'light', 'sound', 'distance', 'kit1'], play: '../soco-sim/index.html' });
})();
