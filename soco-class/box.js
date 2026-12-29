/* The open kit boxes, one for each level: the first picture of the classroom. A tap on a part opens its lesson. Which part lies where comes from the CAD program of the boxes (cases.js) */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, K = C.bench, big = { case1: 'kit1', case2: 'kit2', case3: 'kit3' };
  const NAMES = { block: 'Code blocks', 'block-bar': 'Code blocks', 'usb-cable': 'USB cable', 'link-plug': 'LINK cable', 'camera-stand': 'Camera', 'screen-stand': 'Screen', 'robot-battery': 'Battery', 'robot-roller': 'Front roller' }, WITH = { 'camera-stand': 'camera', 'screen-stand': 'screen', 'block-bar': 'block' };
  Object.keys(C.cases || {}).forEach((key) => {
    const t = C.cases[key], groups = new Map(), loose = {}; t.parts.forEach((q) => { const id = WITH[q.id] || q.id; if (!groups.has(id)) groups.set(id, []); groups.get(id).push(q); });
    const put = (h, p, q) => {
      const at = [q.x, q.z, -q.y]; if (q.word) return K.block(h, p, q.word, q.tiles, at); const r = p.add(h, q.id, at, { turn: q.turn, tilt: q.tilt }); if (q.colour && r.h.lamp) r.h.lamp.dye(q.colour); if (q.id === 'controller') K.screen(r.h.screen).show('SoCo', 'Hello!'); return r;
    };
    C.part('box' + key.slice(4), {
      n: 'Kit box', tag: '', kit: true, real: true, mm: 0.0125, mat: 1, view: [0, 1.22, 1], focus: [[-t.size[0] / 2 - 2, 0, -178], [t.size[0] / 2 + 2, 128, 140]], lid: { open: -t.lid.open }, keep: ['lid', 'label', 'face', 'lamp', 'screen'],
      props: [key, ...new Set(t.parts.map((q) => q.id)), ...(t.parts.some((q) => q.word) ? ['tile', 'tile-op'] : [])],
      pieces: [
        // wires and cables that belong to the box model become things of their own, so that they can be pointed at
        P('Box', '', '', (h, p) => { const c = p.add(h, key); ['Wires', 'USB cable', 'LINK cable'].forEach((n) => { const o = c.r.pieces[n]; if (o) { o.removeFromParent(); loose[n] = o; } }); }),
        ...[...groups].map(([id, L]) => P((C.parts[id] || {}).n || NAMES[id] || id, '', '', (h, p) => { L.forEach((q) => put(h, p, q)); const o = loose[NAMES[id]]; if (o) { const w = new T.Group(); w.scale.setScalar(1000); w.add(o); h.g.add(w); loose[NAMES[id]] = null; } }, { les: C.parts[id] ? id : big[key] })),
        ...(key === 'case1' ? [P('Wires', '', '', (h) => { const w = new T.Group(); w.scale.setScalar(1000); if (loose.Wires) w.add(loose.Wires); h.g.add(w); }, { les: big[key] })] : []),
      ],
    });
  });
})();
