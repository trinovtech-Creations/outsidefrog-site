/* The classroom's drawn shapes: things that are not a real part of the kit (pictures to count, demo wires, glowing marks). Needs three.min.js and models.js. */
(function () {
  'use strict';
  const T = THREE, C = (window.SoCoClass = { parts: {}, levels: [], mm: 1 }), M = window.SoCoModels, PI = Math.PI;
  const V = (C.V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0));
  const KIND = {
    plastic: { o: { roughness: 0.4 }, g: 0.14, s: 0.3 }, soft: { o: { roughness: 0.78 }, g: 0.35, s: 0.35 }, metal: { o: { roughness: 0.27, metalness: 1 } }, gloss: { o: { roughness: 0.1, clearcoat: 1 }, p: 1 },
    glass: { o: { roughness: 0.06, transparent: true, opacity: 0.32, depthWrite: false, clearcoat: 1 }, p: 1 }, wood: { o: { roughness: 0.55 }, g: 0.3, s: 0.5 }, paper: { o: { roughness: 0.92 }, g: 0.3, s: 0.25 },
  };
  /* mm: how many millimetres one step of the shape's own numbers is */
  C.mat = (c, o) => {
    o = o || {}; const k = KIND[o.m || 'plastic'], m = new (k.p ? T.MeshPhysicalMaterial : T.MeshStandardMaterial)(Object.assign({ color: c }, k.o)); m.userData = { grain: o.map ? 0 : k.g || 0, size: k.s || 0.5 };
    if (o.op != null) Object.assign(m, { transparent: true, opacity: o.op, depthWrite: o.op > 0.7 }); if (o.em) { m.emissive = new T.Color(o.em); m.emissiveIntensity = o.ei == null ? 1 : o.ei; } if (o.map) m.map = o.map; if (o.two) m.side = T.DoubleSide; return M.dress(m, o.mm || C.mm);
  };
  C.canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  C.rr = (x, X, Y, W, H, r) => { x.beginPath(); x.roundRect(X, Y, W, H, r); };
  /* a block with soft edges, and a round one */
  const soft = (C.softBox = (w, h, d, r) => { const m = Math.min(w, h, d); return new T.RoundedBoxGeometry(w, h, d, m > 0.2 ? 3 : 2, r == null ? Math.min(m * 0.24, Math.max(w, h, d) * 0.035) : Math.min(r, m * 0.499)); });
  const round = (C.softCyl = (a, b, h, n) => { const e = Math.min(h * 0.24, Math.min(a, b) * 0.24, Math.max(a, h) * 0.06), P = [[0, -h / 2]]; for (let i = 0; i <= 4; i++) { const q = (i / 4) * (PI / 2); P.push([b - e + Math.sin(q) * e, -h / 2 + e - Math.cos(q) * e]); } for (let i = 0; i <= 4; i++) { const q = (i / 4) * (PI / 2); P.push([a - e + Math.cos(q) * e, h / 2 - e + Math.sin(q) * e]); } P.push([0, h / 2]); return new T.LatheGeometry(P.map((p) => new T.Vector2(p[0], p[1])), n || 48); });

  // a builder that puts every shape into the group g and remembers the named ones in g.userData. mm: millimetres of one step
  C.builder = function (g, mm) {
    const h = {
      g,
      put(geo, c, x, y, z, o) {
        o = o || {}; geo.userData.drawn = 1; const m = new T.Mesh(geo, o.mat || C.mat(c, Object.assign({ mm }, o))); m.position.set(x || 0, y || 0, z || 0); if (o.r) m.rotation.set(o.r[0] || 0, o.r[1] || 0, o.r[2] || 0);
        m.castShadow = o.m !== 'glass' && !o.flat; m.receiveShadow = true; if (o.k) g.userData[o.k] = m; (o.in || g).add(m); return m;
      },
      group(x, y, z, k, p) { const q = new T.Group(); q.position.set(x || 0, y || 0, z || 0); if (k) g.userData[k] = q; (p || g).add(q); return q; },
      box: (w, hh, d, c, x, y, z, o) => h.put(soft(w, hh, d, o && o.e), c, x, y, z, o),
      cyl: (a, b, hh, c, x, y, z, o) => h.put(round(a, b, hh, 48), c, x, y, z, o),
      rod: (a, b, hh, c, x, y, z, o) => h.put(new T.CylinderGeometry(a, b, hh, (o && o.n) || 32, 1, !!(o && o.open)), c, x, y, z, o),
      ball: (r, c, x, y, z, o) => h.put(new T.SphereGeometry(r, 40, 26), c, x, y, z, o),
      ring: (R, r, c, x, y, z, o) => h.put(new T.TorusGeometry(R, r, 14, 56, (o && o.arc) || PI * 2), c, x, y, z, o),
      turn: (pts, c, x, y, z, o) => h.put(new T.LatheGeometry(pts.map((a) => new T.Vector2(a[0], a[1])), 56), c, x, y, z, o),
      wire: (pts, r, c, o) => h.put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((a) => V(a[0], a[1], a[2])), false, 'catmullrom', (o && o.tension) || 0.5), Math.max(32, pts.length * 14), r, 12, false), c, 0, 0, 0, o),
      // flat plate with holes. holes: { x, z, w, d, r } or { x, z, R }
      plate(w, d, t, c, x, y, z, holes, o) {
        o = o || {}; const s = new T.Shape(), q = o.cr == null ? Math.min(w, d) * 0.04 : o.cr, rect = (S, X, Z, W, D, r) => { const a = X - W / 2, b = Z - D / 2; r = Math.min(r, W / 2 - 1e-4, D / 2 - 1e-4); S.moveTo(a + r, b); S.lineTo(a + W - r, b); S.quadraticCurveTo(a + W, b, a + W, b + r); S.lineTo(a + W, b + D - r); S.quadraticCurveTo(a + W, b + D, a + W - r, b + D); S.lineTo(a + r, b + D); S.quadraticCurveTo(a, b + D, a, b + D - r); S.lineTo(a, b + r); S.quadraticCurveTo(a, b, a + r, b); };
        if (o.R) s.absarc(0, 0, o.R, 0, PI * 2, false); else rect(s, 0, 0, w, d, q);
        (holes || []).forEach((k) => { const p = new T.Path(); if (k.R) p.absarc(k.x, -k.z, k.R, 0, PI * 2, true); else rect(p, k.x, -k.z, k.w, k.d, k.r || 0.03); s.holes.push(p); });
        const e = new T.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 28 }); e.rotateX(-PI / 2); e.translate(0, -t / 2, 0); return h.put(e, c, x, y, z, o);
      },
      tray(w, hh, d, t, c, x, y, z, o) { h.plate(w, d, t, c, x, y + t / 2, z, [], o); return h.plate(w, d, hh - t, c, x, y + t + (hh - t) / 2, z, [{ x: 0, z: 0, w: w - 2 * t, d: d - 2 * t, r: 0.06 }], o); },
      // writing on a flat face, looking up (or with o.r to turn it)
      text(t, w, hh, x, y, z, o) {
        o = Object.assign({ fg: '#ffffff', r: [-PI / 2, 0, 0] }, o || {}); const px = 256, W = Math.round((px * w) / hh), tex = C.canvas(W, px, (q) => { if (o.bg) { q.fillStyle = o.bg; q.fillRect(0, 0, W, px); } const L = String(t).split('\n'); let f = (px / L.length) * 0.72; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = o.fg; do { q.font = `700 ${f}px Inter, Verdana, sans-serif`; f *= 0.93; } while (L.some((l) => q.measureText(l).width > W * 0.92) && f > 12); L.forEach((l, i) => q.fillText(l, W / 2, (px * (i + 0.53)) / L.length)); });
        const mt = new T.MeshStandardMaterial({ map: tex, transparent: !o.bg, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }); mt.userData = {}; const m = h.put(new T.PlaneGeometry(w, hh), '#fff', x, y, z, { mat: M.dress(mt, 1), r: o.r, in: o.in, k: o.k, flat: true }); m.castShadow = false; return m;
      },
      gear(R, n, t, c, x, y, z, o) { const s = new T.Shape(), N = n * 4; for (let i = 0; i < N; i++) { const a = (i / N) * PI * 2, q = i % 4 < 2 ? R : R * 0.84; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); const e = new T.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); e.rotateX(-PI / 2); e.translate(0, -t / 2, 0); return h.put(e, c, x, y, z, o); },
    };
    return h;
  };

  /* P(name, what it does, clue for the building task, options { out: [right, up, front] in mm, zoom, sym })   or, for drawn lessons, P(name, what, clue, make(h), options) */
  C.P = (n, d, clue, make, o) => Object.assign({ n, d, clue }, typeof make === 'function' ? { make } : make || {}, o || {});
  C.part = (id, o) => { C.parts[id] = Object.assign({ id, pieces: [] }, o); };
  C.level = (o) => C.levels.push(o);
})();
