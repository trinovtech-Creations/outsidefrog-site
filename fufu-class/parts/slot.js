/* fufu: a slot. Under the floor sit four small red lights, each with an eye beside it; they look at the marks on the side of the cube that lies down */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, F = window.FufuClass, P = C.P, V = C.V, PI = Math.PI, RED = '#ff2a24', FL = 17.5;
  // the cubes to try: letter on top, letter on the side below, its black corners (top left, top right, bottom right, bottom left), what fufu says
  const TRY = [null, ['p', 'l', [0, 1, 1, 0], 'p makes pat. <b>Try again.</b>'], ['b', 'e', [1, 0, 1, 0], '<b>Right!</b> b comes first in bat.'], ['t', 'f', [1, 1, 0, 1], 't makes tat. <b>Try again.</b>']];
  const PLACE = [[-10.1, -10.3], [10.1, -10.3], [10.1, 10.3], [-10.1, 10.3]], HOLE = 4.07 / 2, ease = (s, a, b) => { const k = Math.max(0, Math.min(1, (s - a) / (b - a))); return k * k * (3 - 2 * k); };
  // the side below: like the other stickers, with its marks. 25.2 mm wide
  const under = (x, s, tone, m) => { x.setTransform(1, 0, 0, 1, 0, 0); const k = 512 / 25.2; x.fillStyle = '#fbfbf7'; x.fillRect(0, 0, 512, 512); C.rr(x, 26, 26, 460, 460, 34); x.fillStyle = tone; x.fill(); x.lineWidth = 5; x.strokeStyle = '#3b3d42'; x.stroke(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => { if (m[i]) [[5.4, '#fbfbf7', 1], [4.6, '#17181b', 0.7]].forEach(([w, c, r]) => { C.rr(x, 256 + (a * 9.85 - w / 2) * k, 256 + (b * 9.85 - w / 2) * k, w * k, w * k, r * k); x.fillStyle = c; x.fill(); }); }); x.fillStyle = '#121317'; x.font = '700 330px Fredoka, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const q = x.measureText(s); x.fillText(s, 256, 256 + (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2); };
  C.part('slot', {
    n: 'A slot', tag: 'It sees which cube is in it', model: 'fufu-slot', view: [-0.5, 0.64, 1], row: 140, size: '45 × 45 × 41 mm, and the plug sticks out by 6 mm',
    what: 'You answer by putting a cube into a slot. The slot looks at the cube and tells fufu which side is on top.',
    pieces: [
      P('Base', 'The bottom of the slot, with four rubber feet. Its four posts carry the board and the floor.', 'stands on the desk and has four posts', { out: [0, 0, 0] }),
      P('Small board', 'The chip in the middle is a tiny computer. It asks the four sensors what they see and sends the answer to the keypad.', 'is green and has a chip in the middle', { out: [0, 13, 0] }),
      P('Plug', 'It goes into the keypad, or into the slot before. Electricity and messages go through it. The two white pegs beside it hold the slots together.', 'sticks out on the left side', { out: [-15, 13, 0] }),
      P('Socket', 'The plug of the next slot goes in here. So the slots make a chain, as long as your word.', 'waits for the next slot, on the right side', { out: [15, 13, 0] }),
      P('Four sensors', 'Each black block has a small red light and an eye. The light shines up at the cube. White sends the light back to the eye, black does not.', 'has four black blocks with red lights and eyes', { out: [0, 24, 0] }),
      P('Glowing floor', 'The cube stands on it. The sensors look through its eight small holes. When fufu waits for a cube, the floor shines red.', 'is a flat plate with eight small holes', { out: [0, 33, 0] }),
      P('Cup', 'The outside. One cube fits in, so it always stands in the right place. The dip in the wall is for your fingers.', 'is the white cup for one cube', { out: [0, 56, 0] }),
    ],
    demo: {
      t: 'fufu asks: which letter comes first in bat? Try a cube. Watch the black marks on the side below.', ui: [{ k: 'c', type: 'pick', label: 'Cube in the slot', list: ['no cube', 'p', 'b', 't'], v: 0 }],
      xray: { Cup: 0.2, 'Glowing floor': 0.4 }, props: ['fufu-cube'], box: [[-26, 0, -23], [66, 74, 23]], view: [0.2, 0.42, 1], eyes: [['All'], ['The light under the cube', [[-24, 4, -16], [24, 30, 16]], [0.1, 0.34, 1]]],
      start(p, X) {
        X.c = X.prop('fufu-cube', [0, FL, 0]); X.c.g.visible = false; const t = (X.sheet = C.canvas(512, 512, (x) => under(x, 'e', F.tone('e'), [0, 0, 0, 0])));
        X.low = X.shape(new T.PlaneGeometry(25.2, 25.2), '#fff', [0, 0, 0], { flat: true, mat: new T.MeshStandardMaterial({ map: t, roughness: 0.62 }) }); X.c.g.add(X.low); X.low.rotation.x = PI / 2; X.low.position.set(0, -0.00014, 0); X.low.scale.setScalar(0.001); // a prop is drawn in metres
        const beam = (c, r) => X.shape(new T.CylinderGeometry(r, r, 1, 18, 1, true), c, [0, 0, 0], { flat: true, mat: new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide }) });
        X.go = PLACE.map(() => beam(RED, 0.75)); X.come = PLACE.map(() => beam('#ff9a8a', 0.6)); X.scr = X.screen(40, 30, 47, 34, -4, 480, 360); X.stand = X.b.box(9, 19, 2, '#1b1e25', 47, 9.5, -7); X.b.box(22, 1.6, 13, '#1b1e25', 47, 0.8, -5); X.was = -1; X.s = 9; X.halo = PLACE.map(([x, z]) => X.glow(RED, 17, [x - HOLE, FL + 0.4, z])); X.wide = X.glow(RED, 64, [0, FL + 3, 2]); X.inside = X.spot(RED, [0, FL + 5, 0], 34); X.said = null;
      },
      tick(p, X, v, dt) {
        const c = TRY[v.c]; if (v.c !== X.was) { X.was = v.c; X.s = 0; X.pop1 = !!c; X.c.g.visible = !!c; if (c) { const t = F.face(c[0], F.tone(c[0])); X.c.h('face').mats.forEach((m) => { if (m.map) { m.map = t; m.needsUpdate = true; } }); under(X.sheet.image.getContext('2d'), c[1], F.tone(c[1]), c[2]); X.sheet.needsUpdate = true; } }
        X.s += dt; const s = X.s, tilt = (-112 * PI) / 180 * (1 - ease(s, 1.5, 2.1)), down = ease(s, 1.9, 2.8), y = 62 - (62 - 32) * down, g = X.c.g, h = y - 14.5; if (c) { g.rotation.set(tilt, 0, 0); g.position.set(26 * (1 - ease(s, 0, 0.5)), y - 14.5 * Math.cos(tilt), -14.5 * Math.sin(tilt)); }
        // light goes up to the cube; from white it comes back
        const lit = !c ? 0.5 + 0.5 * Math.sin(X.t * 5) : 1, near = c ? ease(s, 2.05, 2.5) : 0; PLACE.forEach(([x, z], i) => { const top = c ? Math.max(FL + 0.05, h) : FL + 0.05, L = top - 14.6, dark = c && c[2][i]; [[X.go[i], -HOLE, 0.75 * near], [X.come[i], HOLE, dark ? 0 : 0.8 * near]].forEach(([b, e, o]) => { b.position.set(x + e, 14.6 + L / 2, z); b.scale.y = L; b.material.opacity = o; b.visible = o > 0.01; }); });
        p.h('led').light(RED, 0.4 + 2.2 * lit); const f = c ? 0.8 + 0.5 * near : 0.35 + 1.9 * lit; p.h('Glowing floor', 'lamp').light(RED, f); p.h('Cup', 'lamp').light(RED, f * 0.8); const w = c ? 0.42 + 0.2 * near : 0.12 + 0.62 * lit; X.halo.forEach((q) => q.set(w)); X.wide.set(w * 0.42); X.inside.set(w * 0.8);
        const seen = c && s > 2.85 ? 2 : c ? 1 : 0, key = v.c + '/' + seen; if (key !== X.said) { X.said = key; X.scr.draw((x, W, H) => this.see(x, W, H, c, seen)); if (seen === 2 && X.pop1) { X.pop1 = false; X.pop(); } }
      },
      // the small screen: what the four eyes see
      see(x, W, H, c, seen) {
        x.fillStyle = '#f4f6f8'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#4a5163'; x.font = '600 34px Inter, Arial, sans-serif'; x.fillText('What the four eyes see', W / 2, 40); const X0 = 40, Y0 = 92, S = 220; C.rr(x, X0, Y0, S, S, 24); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#9aa1ad'; x.stroke();
        [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([a, b], i) => { x.beginPath(); x.arc(X0 + 58 + a * 104, Y0 + 58 + b * 104, 38, 0, 7); x.fillStyle = seen < 2 ? '#dfe3e8' : c[2][i] ? '#17181b' : '#ff4a3d'; x.fill(); }); x.fillStyle = seen < 2 ? '#8b93a1' : '#17191f';
        if (seen < 2) { x.font = '700 150px Fredoka, Arial, sans-serif'; x.fillText('?', 365, 200); } else { x.font = '700 190px Fredoka, Arial, sans-serif'; const q = x.measureText(c[0]); x.fillText(c[0], 365, 190 + (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2); x.font = '600 34px Inter, Arial, sans-serif'; x.fillStyle = '#4a5163'; x.fillText('is on top', 365, 316); }
      },
      read: (v) => (v.c ? `Letter ${TRY[v.c][0]} is on top. ${TRY[v.c][3]}` : 'No cube yet. The red light blinks and waits for you.'),
    },
    quiz: ['What do the four eyes of the slot look at?', 'The marks on the side that lies down', 'Your hand', 'The letter on top'], win: 'You built a slot. A cube fits in, and the slot sees it.',
  });
})();
