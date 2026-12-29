/* fufu: a learning cube. In the model the cube is turned by 31 degrees, so that no sticker is seen edge-on */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, V = C.V, PI = Math.PI, YAW = (-31 * PI) / 180;
  // the sides of cube 1: English, Kannada, Hindi, maths, which way the side looks, where the top of its letters points [right, up, front], the side that lies below
  const S6 = [['t', 'ಫ', 'फ', '8', [0, 1, 0], [0, 0, -1], 'f'], ['w', 'ವ', 'व', '3', [0, 0, 1], [0, 1, 0], 'h'], ['g', 'ರ', 'ग', '0', [1, 0, 0], [0, 1, 0], 's'], ['s', 'ಝ', 'झ', '6', [-1, 0, 0], [0, 1, 0], 'g'], ['h', 'ೇ', 'े', '×', [0, 0, -1], [0, 1, 0], 'w'], ['f', 'ಓ', 'ओ', '7', [0, -1, 0], [0, 0, 1], 't']];
  const LANG = ['English', 'Kannada', 'Hindi', 'maths'], SPOT = [[7.1, 2.1], [-7, 2.1], [0.1, 2.1], [0, -6.6]], out = (x, z, y, k) => { const c = Math.cos(YAW), s = Math.sin(YAW); return [(x * c + z * s) * k, y || 0, (z * c - x * s) * k]; };
  C.part('cube', {
    n: 'A learning cube', tag: 'Six sides, six letters', model: 'fufu-cube', view: [0, 0.72, 1], row: 90, size: '29 × 29 × 29 mm',
    what: 'fufu has 12 cubes that you can hold. Every side of a cube has its own letter. The letter on top is the one that counts.',
    pieces: [
      P('Cube body', 'A small block of printed plastic. It has no battery and no chip inside. It fits into your hand and into every slot.', 'is the white block in the middle', { out: [0, 0, 0] }),
      P('Sticker t', 'This side is on top. Its sticker has four signs: one for Kannada, one for Hindi, the letter t for English, and the number 8 for maths.', 'goes on the top and shows an 8 for maths', { out: [0, 17, 0] }),
      P('Sticker w', 'The front. Every side has other signs. This one has the letter w and the number 3.', 'goes on the front and shows a 3 for maths', { out: out(0, 1, 0, 19) }),
      P('Sticker g', 'The right side, with g and 0. The black marks in the corners are a code. No two sides have the same marks.', 'goes on the right side and shows a 0 for maths', { out: out(1, 0, 0, 19) }),
      P('Sticker s', 'The left side, with s and 6. It has a black mark in every corner.', 'goes on the left side and shows a 6 for maths', { out: out(-1, 0, 6, 21) }),
      P('Sticker h', 'The back, with h and the times sign. It has no black marks at all. That is a code too.', 'goes on the back and shows a times sign', { out: out(0, -1, 14, 17) }),
      P('Sticker f', 'The side that lies down, with f and 7. The slot looks at its marks from below. So fufu knows that t is on top.', 'goes under the cube and shows a 7 for maths', { out: [-37, 0, 13] }),
    ],
    demo: {
      t: 'Choose a side and watch the cube roll over. Then choose what you learn today. The same side has a sign for every subject.',
      ui: [{ k: 's', type: 'pick', label: 'Side on top', list: S6.map((s) => s[0]), v: 0 }, { k: 'l', type: 'pick', label: 'Today we learn', list: ['English', 'Kannada', 'Hindi', 'Maths'], v: 0 }], box: [[-21, 0, -20], [21, 34, 20]], view: [0, 1.15, 1], lift: 0.02,
      start(p, X) {
        // the turn that brings a side to the top, its letters upright for the child
        const back = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), -YAW), base = (n, u) => new T.Matrix4().makeBasis(V(...u).cross(V(...n)), V(...n), V(...u)); X.yaw = back.clone().invert(); X.goal = S6.map((s) => new T.Quaternion().setFromRotationMatrix(base([0, 1, 0], [0, 0, -1]).multiply(base(s[4], s[5]).transpose())).multiply(back));
        X.q = new T.Quaternion(); X.mid = V(0, 0.0146, 0); X.m = new T.Matrix4(); X.was = 0; X.from = X.q.angleTo(X.goal[0]); X.ring = X.shape(new T.RingGeometry(3.95, 4.5, 56), '#ff6f59', [0, 29.36, 0], { r: [-PI / 2, 0, 0], flat: true, mat: new T.MeshBasicMaterial({ color: '#ef4a32', transparent: true, opacity: 0, depthWrite: false }) }); X.on = 0;
      },
      tick(p, X, v, dt) {
        const g = X.goal[v.s]; if (v.s !== X.was) { X.was = v.s; X.from = Math.max(0.01, X.q.angleTo(g)); X.land = 1; } X.q.rotateTowards(g, dt * 3.6); const left = X.q.angleTo(g), e = X.m.makeRotationFromQuaternion(X.q.clone().multiply(X.yaw)).elements;
        const up = (12.7 * (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9])) + 1.9 - 14.6 + 5 * Math.sin(PI * Math.min(1, left / X.from))) / 1000;       // the cube stands on its lowest corner while it turns
        p.pcs.forEach((q) => { const h = p.whole[q.n]; h.node.position.copy(h.p).sub(X.mid).applyQuaternion(X.q).add(X.mid); h.node.position.y += up; h.node.quaternion.copy(X.q).multiply(h.q); });
        const still = left < 0.01; if (still && X.land) { X.land = 0; X.pop(); } X.on += ((still ? 1 : 0) - X.on) * Math.min(1, dt * (still ? 7 : 30)); const a = SPOT[v.l], k = Math.min(1, dt * 9); X.ring.position.x += (a[0] - X.ring.position.x) * k; X.ring.position.z += (-a[1] - X.ring.position.z) * k; X.ring.material.opacity = X.on; X.ring.visible = X.on > 0.02;
      },
      read: (v) => { const s = S6[v.s], w = [s[0], s[1], s[2], s[3]][v.l].replace(/^(?=\p{M})/u, '\u00a0'); return `In ${LANG[v.l]} the side on top says <b>${w}</b>. The side below is ${s[6]}: the slot reads its marks and knows what is on top.`; },
    },
    quiz: ['Which side of the cube counts?', 'The side on top', 'The side at the bottom', 'The side at the back'], win: 'You built a fufu cube with six stickers.',
  });
})();
