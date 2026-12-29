/* Push button */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P;
  const LAMP = [9.4, -16.2, -12.5], HALF = 2.475, WAY = 0.229; // where the light stands behind the button; half the width of the dome; how far its middle goes down (real: about a quarter of a millimetre)
  const FAR = [[-4.1, 0.2, -3], [6.4, 8.6, 3]], NEAR = [[-2.75, 4.5, -0.6], [1.05, 6.3, 0.6]], VIEW = [-0.05, 0.25, 1];

  C.part('button', {
    n: 'Push button', tag: 'Tells SoCo you pressed', model: 'button', view: [-0.52, 0.5, 1], size: '6 mm wide and 5 mm high, without the legs',
    what: 'A button is like a tiny bridge for electricity. Press it and the bridge closes the gap, so electricity can go through. Let go and the gap is open again.',
    pieces: [
      P('Front pair of legs', 'Two legs, but only one piece of metal. Inside the button it has two bumps, left and right. The dome rests on them.', 'has two bumps for the dome', { out: [0, 0, 0] }),
      P('Back pair of legs', 'The other two legs are one piece too. It ends in a round contact, right in the middle. The two pairs do not touch each other.', 'has a round contact in the middle', { out: [8.3, 0, 0] }),
      P('Plastic base', 'In the factory hot black plastic is poured round the legs. It keeps the two pairs apart, because plastic does not let electricity through.', 'keeps the two pairs of legs apart', { out: [0, 2.8, 0] }),
      P('Springy metal dome', 'A thin metal plate, curved up a little. Push it and it snaps down and joins the two pairs of legs. That is the click you feel.', 'clicks and joins the two pairs of legs', { out: [0, 5.2, 0] }),
      P('Button top', 'The part you press with your finger. A small nose under it pushes on the middle of the dome.', 'your finger presses', { out: [0, 6, 0] }),
      P('Metal cover', 'A steel plate with a hole. It keeps all the pieces together. The four black dots are plastic pins of the base, melted flat to hold it.', 'keeps all the pieces together', { out: [0, 8.5, 0] }),
    ],
    demo: {
      t: 'We cut the button in half, so you can look inside. Press and hold: the dome snaps down onto the middle contact, and the light goes on. It moves only a quarter of a millimetre.',
      ui: [{ k: 'on', type: 'hold', label: 'Press and hold' }, { k: 'near', type: 'toggle', on: 'Step back', off: 'Go closer' }],
      props: ['led'], box: FAR, view: VIEW, xray: { 'Plastic base': 1, 'Springy metal dome': 1, 'Button top': 1, 'Metal cover': 1 },
      start(p, X) {
        // the front halves go away, the faces of the cut get full light
        X.front = []; p.root.traverse((o) => { if (!o.isMesh || !o.material) return; const n = o.material.name; if (/_front$/.test(n)) { o.visible = false; X.front.push(o); } else if (/^cut_(nylon|cap|steel|dome)$/.test(n) && o.material.vertexColors) { o.material.vertexColors = false; o.material.needsUpdate = true; } });
        // the dome really bends: every point of the thin plate gets its own way down, most in the middle, none at the edge
        X.bent = []; p.root.updateMatrixWorld(true); const home = p.root.matrixWorld.clone().invert(), m = new T.Matrix4(), v = new T.Vector3();
        p.h('dome').node.traverse((o) => {
          if (!o.isMesh || !o.visible) return; const old = o.geometry, g = old.clone(), a = old.attributes.position, n = old.attributes.normal, N = a.count, pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), f = new Float32Array(N), s = new Float32Array(N * 2); m.multiplyMatrices(home, o.matrixWorld); const k = p.mm / m.getMaxScaleOnAxis();
          for (let i = 0; i < N; i++) { v.fromBufferAttribute(a, i); v.toArray(pos, i * 3); v.applyMatrix4(m).divideScalar(p.mm); const r = Math.hypot(v.x, v.z), q = Math.min(1, r / HALF), u = 1 - q * q; f[i] = u * u * k; if (r > 1e-4) { const t = (-4 * q * u) / HALF; s[i * 2] = (t * v.x) / r; s[i * 2 + 1] = (t * v.z) / r; } v.fromBufferAttribute(n, i).toArray(nor, i * 3); }
          g.setAttribute('position', new T.BufferAttribute(pos.slice(), 3)); g.setAttribute('normal', new T.BufferAttribute(nor.slice(), 3)); o.geometry = g; X.bent.push({ o, old, g, pos, nor, f, s });
        });
        X.bend = (w) => X.bent.forEach((b) => { const a = b.g.attributes.position, n = b.g.attributes.normal; for (let i = 0; i < b.f.length; i++) { a.array[i * 3 + 1] = b.pos[i * 3 + 1] - w * b.f[i]; const y = b.nor[i * 3 + 1]; n.array[i * 3] = b.nor[i * 3] + w * b.s[i * 2] * y; n.array[i * 3 + 2] = b.nor[i * 3 + 2] + w * b.s[i * 2 + 1] * y; } a.needsUpdate = n.needsUpdate = true; });
        // the light on a small board behind it, and the wires: red comes in at a front leg, yellow goes from a back leg to the light, black goes back
        const B = X.B, [x, y, z] = LAMP, tin = C.mat('#c3c6c8', { m: 'metal' }); tin.roughness = 0.42; const blob = (r, h, e) => { B.put(new T.SphereGeometry(r, 28, 18), '', e[0], e[1], e[2], { mat: tin }).scale.y = h; }, wire = (c, pts, ends) => { B.wire(pts, 0.36, c, { mm: 6 }); ends.forEach((e) => blob(0.42, 1.15, e)); };
        B.box(7.8, 1.6, 7.8, '#0c4a2a', x, 0.8, z, { e: 0.1, mm: 5 }); for (const s of [-1, 1]) { B.rod(0.95, 0.95, 0.04, '', x + s * 1.4, 1.62, z + 2.9, { mat: tin }); B.rod(0.85, 0.85, 0.04, '', x + s * 1.27, 1.62, z, { mat: tin }); blob(0.5, 0.8, [x + s * 1.27, 1.64, z]); }
        X.led = X.prop('led', LAMP); X.halo = X.glow('#ff3a22', 17, [x, y + 24, z - 1]); X.core = X.glow('#ffb27a', 3.6, [x, y + 23.6, z]); X.core.material.depthTest = false; X.core.m.renderOrder = 8; X.red = X.spot('#ff2a18', [x - 2, y + 24, z + 5], 17);
        wire('#b8201c', [[-34, 0.4, 9], [-18, 0.4, 8.4], [-8.5, 0.5, 5.4], [-5.4, 1.1, 3], [-3.95, 1.5, 2.3]], [[-3.8, 1.5, 2.25]]);
        wire('#eab917', [[3.95, 1.5, -2.3], [5.2, 1, -3.4], [6.6, 0.7, -5.4], [7.6, 1.5, -7.6], [x - 1.4, 1.9, z + 3]], [[3.8, 1.5, -2.25], [x - 1.4, 1.75, z + 2.9]]);
        wire('#1b1c1f', [[x + 1.4, 1.9, z + 3], [x + 3.4, 1.4, -8], [16, 0.5, -5.4], [26, 0.4, -4], [44, 0.4, -4]], [[x + 1.4, 1.75, z + 2.9]]);
        X.f = X.flow([[-18, 0.95, 8.4], [-8.5, 1.05, 5.4], [-5.4, 1.65, 3], [-3.95, 1.9, 2.5], [-3.6, 2.6, 2.4], [-3.42, 4.2, 2.4], [-3.1, 4.8, 2.3], [-2.4, 4.85, 2.2], [-2.2, 4.86, 1.85], [-2.2, 5.2, 1.35], [-2.2, 5.32, 0.4], [-2.1, 5.4, 0.1], [-1, 5.3, 0.08], [-0.2, 5.2, 0.08], [0, 5.16, 0.02], [0.05, 5.1, -0.6], [0.1, 4.9, -2], [0.6, 4.8, -2.25], [3.1, 4.8, -2.25], [3.5, 4.4, -2.25], [3.5, 2.6, -2.25], [3.95, 1.95, -2.3], [5.2, 1.5, -3.4], [6.6, 1.2, -5.4], [7.6, 2, -7.6], [x - 1.4, 2.3, z + 3], [x - 1.27, 3.4, z + 0.4], [x - 1.27, 6.4, z + 0.36], [x, y + 23.4, z], [x + 1.27, 5, z + 0.36], [x + 1.4, 2.3, z + 3], [x + 3.4, 1.9, -8], [16, 1, -5.4], [26, 0.9, -4], [44, 0.9, -4]], 60, '#ffd21f', 0.24);
        X.push = X.w = X.lit = X.tick = 0; X.down = false; X.near = 0;
      },
      tick(p, X, v, dt) {
        if (X.near !== v.near) { X.near = v.near; X.look(v.near ? NEAR : FAR, v.near ? [-0.05, 0.17, 1] : VIEW, { mx: 1.55, my: 1.6 }); }
        // the dome holds against the finger, then it snaps: a jump, not a slow slide. On the way back the same
        X.push += ((v.on ? 1 : 0) - X.push) * Math.min(1, dt * 8); const was = X.down; if (X.push > 0.7) X.down = true; if (X.push < 0.3) X.down = false; if (was !== X.down) { X.tone(X.down ? 1700 : 1250, 0.02); X.tick = 0.03; } else if (X.tick > 0 && (X.tick -= dt) <= 0) X.tone(0);
        const to = X.down ? WAY - 0.05 * Math.max(0, 0.7 - X.push) : 0.11 * Math.min(1, X.push / 0.7); X.w += (to - X.w) * Math.min(1, dt * 40); X.bend(X.w); p.h('cap').move(0, -X.w - 0.018 * Math.min(1, X.w / 0.03), 0);
        const on = X.down ? 1 : 0; X.lit += (on - X.lit) * Math.min(1, dt * 14); X.f.set(on ? 0.05 : 0); X.led.h('lamp').light('#ff1a0c', X.lit * 1.5); X.led.h('chip').light('#ffae86', X.lit * 5); X.led.h('mirror').light('#ff3a1c', X.lit * 1.5); X.halo.set(X.lit * 0.9); X.core.set(X.lit * 0.85); X.red.set(X.lit * 0.5); X.dim(1 - 0.28 * X.lit);
      },
      stop(p, X) { X.front.forEach((o) => { o.visible = true; }); X.bent.forEach((b) => { b.o.geometry = b.old; b.g.dispose(); }); },
      read: (v) => (v.on ? 'Pressed: the gap is <b>closed</b>. Electricity goes through.' : 'Not pressed: there is a <b>gap</b>. No electricity.'),
    },
    quiz: ['What happens inside when you press the button?', 'The metal dome joins the two pairs of legs', 'The battery gets full', 'The legs get longer'],
  });
})();
