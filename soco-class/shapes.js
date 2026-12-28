/* SoCo classroom: the shapes the parts are built from. Needs three.js r128 and kit-models.js (global OFM). */
(function () {
  'use strict';
  const C = (window.SoCoClass = { parts: {}, levels: [] });
  const V = (C.V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0));
  const PI = Math.PI;
  const mats = {
    plastic: { roughness: 0.42, metalness: 0 }, soft: { roughness: 0.75, metalness: 0 }, metal: { roughness: 0.34, metalness: 0.3 },
    gloss: { roughness: 0.12, metalness: 0.05 }, glass: { roughness: 0.08, metalness: 0, transparent: true, opacity: 0.38, depthWrite: false },
  };
  C.mat = (c, o) => { o = o || {}; const m = new THREE.MeshStandardMaterial(Object.assign({ color: c }, mats[o.m || 'plastic'])); if (o.op != null) Object.assign(m, { transparent: true, opacity: o.op, depthWrite: o.op > 0.7 }); if (o.em) { m.emissive = new THREE.Color(o.em); m.emissiveIntensity = o.ei == null ? 1 : o.ei; } if (o.map) m.map = o.map; if (o.two) m.side = THREE.DoubleSide; return m; };
  C.canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };
  C.rr = (x, X, Y, W, H, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); };

  // a builder that puts every shape into the group g and remembers the named ones in g.userData
  C.builder = function (g) {
    const h = {
      g,
      put(geo, c, x, y, z, o) {
        o = o || {}; const m = new THREE.Mesh(geo, o.mat || C.mat(c, o)); m.position.set(x || 0, y || 0, z || 0); if (o.r) m.rotation.set(o.r[0] || 0, o.r[1] || 0, o.r[2] || 0);
        m.castShadow = o.m !== 'glass' && !o.flat; m.receiveShadow = true; if (o.k) g.userData[o.k] = m; (o.in || g).add(m); return m;
      },
      group(x, y, z, k, p) { const q = new THREE.Group(); q.position.set(x || 0, y || 0, z || 0); if (k) g.userData[k] = q; (p || g).add(q); return q; },
      box: (w, hh, d, c, x, y, z, o) => h.put(OFM.softBox(w, hh, d), c, x, y, z, o),
      cyl: (a, b, hh, c, x, y, z, o) => h.put(OFM.softCyl(a, b, hh, 40), c, x, y, z, o),
      rod: (a, b, hh, c, x, y, z, o) => h.put(new THREE.CylinderGeometry(a, b, hh, (o && o.n) || 32, 1, !!(o && o.open)), c, x, y, z, o),
      ball: (r, c, x, y, z, o) => h.put(new THREE.SphereGeometry(r, 32, 20), c, x, y, z, o),
      ring: (R, r, c, x, y, z, o) => h.put(new THREE.TorusGeometry(R, r, 14, 48, (o && o.arc) || PI * 2), c, x, y, z, o),
      turn: (pts, c, x, y, z, o) => h.put(new THREE.LatheGeometry(pts.map((a) => new THREE.Vector2(a[0], a[1])), 44), c, x, y, z, o),
      wire: (pts, r, c, o) => h.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((a) => V(a[0], a[1], a[2])), false, 'catmullrom', (o && o.tension) || 0.5), Math.max(24, pts.length * 10), r, 10, false), c, 0, 0, 0, o),
      // flat plate with holes. holes: { x, z, w, d, r } or { x, z, R }
      plate(w, d, t, c, x, y, z, holes, o) {
        o = o || {}; const s = new THREE.Shape(), q = o.cr == null ? 0.1 : o.cr, rect = (S, X, Z, W, D, r) => { const a = X - W / 2, b = Z - D / 2; r = Math.min(r, W / 2 - 1e-4, D / 2 - 1e-4); S.moveTo(a + r, b); S.lineTo(a + W - r, b); S.quadraticCurveTo(a + W, b, a + W, b + r); S.lineTo(a + W, b + D - r); S.quadraticCurveTo(a + W, b + D, a + W - r, b + D); S.lineTo(a + r, b + D); S.quadraticCurveTo(a, b + D, a, b + D - r); S.lineTo(a, b + r); S.quadraticCurveTo(a, b, a + r, b); };
        if (o.R) s.absarc(0, 0, o.R, 0, PI * 2, false); else rect(s, 0, 0, w, d, q);
        (holes || []).forEach((k) => { const p = new THREE.Path(); if (k.R) p.absarc(k.x, -k.z, k.R, 0, PI * 2, true); else rect(p, k.x, -k.z, k.w, k.d, k.r || 0.03); s.holes.push(p); });
        const e = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 28 }); e.rotateX(-PI / 2); e.translate(0, -t / 2, 0); return h.put(e, c, x, y, z, o);
      },
      // open box: floor and four walls
      tray(w, hh, d, t, c, x, y, z, o) { h.plate(w, d, t, c, x, y + t / 2, z, [], o); return h.plate(w, d, hh - t, c, x, y + t + (hh - t) / 2, z, [{ x: 0, z: 0, w: w - 2 * t, d: d - 2 * t, r: 0.06 }], o); },
      // tube: a ring with a wall, standing on y
      tube(R, r, hh, c, x, y, z, o) { return h.turn([[r, -hh / 2], [R - 0.01, -hh / 2], [R, -hh / 2 + 0.01], [R, hh / 2 - 0.01], [R - 0.01, hh / 2], [r, hh / 2], [r, -hh / 2]], c, x, y, z, Object.assign({ two: true }, o)); },
      // writing on a flat face, looking up (or with o.r to turn it)
      text(t, w, hh, x, y, z, o) {
        o = Object.assign({ fg: '#ffffff', r: [-PI / 2, 0, 0] }, o || {}); const px = 256, W = Math.round((px * w) / hh), tex = C.canvas(W, px, (q) => { if (o.bg) { q.fillStyle = o.bg; q.fillRect(0, 0, W, px); } const L = String(t).split('\n'); let f = (px / L.length) * 0.72; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = o.fg; do { q.font = `700 ${f}px Inter, Verdana, sans-serif`; f *= 0.93; } while (L.some((l) => q.measureText(l).width > W * 0.92) && f > 12); L.forEach((l, i) => q.fillText(l, W / 2, (px * (i + 0.53)) / L.length)); });
        const m = h.put(new THREE.PlaneGeometry(w, hh), '#fff', x, y, z, { mat: new THREE.MeshStandardMaterial({ map: tex, transparent: !o.bg, roughness: 0.6 }), r: o.r, in: o.in, k: o.k, flat: true }); m.castShadow = false; return m;
      },
      // printed circuit board with copper lines and gold holes
      pcb(w, d, c, x, y, z, o) {
        const t = (o && o.t) || 0.08, base = h.plate(w, d, t, new THREE.Color(c).multiplyScalar(0.72).getStyle(), x, y, z, (o && o.holes) || [], { cr: 0.07, in: o && o.in });
        const hi = '#' + new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.28).getHexString(), W = 1024, H = Math.round((1024 * d) / w);
        const tex = C.canvas(W, H, (q) => { q.fillStyle = c; q.fillRect(0, 0, W, H); let s = Math.round(w * 971 + d * 313) || 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; q.strokeStyle = hi; q.lineCap = q.lineJoin = 'round'; for (let i = 0; i < 34; i++) { const a = rnd() * W, b = rnd() * H, l = 40 + rnd() * 190, e = rnd() < 0.5 ? 1 : -1; q.lineWidth = 5; q.beginPath(); q.moveTo(a, b); q.lineTo(a + l, b); q.lineTo(a + l + 34, b + 34 * e); q.lineTo(a + l + 34, b + 100 * e); q.stroke(); q.fillStyle = '#e8c660'; q.beginPath(); q.arc(a, b, 9, 0, 7); q.fill(); q.fillStyle = '#4a4030'; q.beginPath(); q.arc(a, b, 4, 0, 7); q.fill(); } q.strokeStyle = 'rgba(255,255,255,.6)'; q.lineWidth = 4; q.strokeRect(14, 14, W - 28, H - 28); });
        if (!(o && o.holes)) h.put(new THREE.PlaneGeometry(w - 0.05, d - 0.05), '#fff', x, y + t / 2 + 0.002, z, { mat: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }), r: [-PI / 2, 0, 0], in: o && o.in, flat: true });
        return base;
      },
      // chip with legs, lying flat: y is the middle of its body
      chip(w, d, c, x, y, z, label, o) {
        const q = (o && o.in) || g, b = h.box(w, 0.13, d, c || '#1d1f24', x, y, z, { in: q, k: o && o.k }), n = Math.max(3, Math.round(w / 0.12)), n2 = Math.max(3, Math.round(d / 0.12)), P = [];
        for (let i = 0; i < n; i++) for (const e of [-1, 1]) P.push([x + (-0.5 + (i + 0.5) / n) * w * 0.9, z + e * (d / 2 + 0.03), 0.04, 0.09]); if (!(o && o.two)) for (let i = 0; i < n2; i++) for (const e of [-1, 1]) P.push([x + e * (w / 2 + 0.03), z + (-0.5 + (i + 0.5) / n2) * d * 0.9, 0.09, 0.04]);
        const geo = OFM.merge(P.map((p) => OFM.part(new THREE.BoxGeometry(p[2], 0.04, p[3]), '#d5d9e0', p[0], y - 0.045, p[1]))), l = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.3 })); l.castShadow = true; q.add(l);
        if (label) h.text(label, w * 0.84, d * 0.6, x, y + 0.067, z, { in: q }); return b;
      },
      pins(n, x, y, z, o) { o = o || {}; const p = o.p || 0.2, len = o.len || 0.34, dx = o.along === 'z' ? 0 : p, dz = o.along === 'z' ? p : 0, out = o.out || [0, -1, 0]; h.box(dx ? n * p : 0.18, 0.16, dz ? n * p : 0.18, '#1b1d23', x, y, z); for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; h.box(out[0] ? len : 0.06, out[1] ? len : 0.06, out[2] ? len : 0.06, '#f0c040', x + k * dx + out[0] * len * 0.5, y + out[1] * len * 0.5, z + k * dz + out[2] * len * 0.5, { m: 'metal' }); } },
      coil(R, len, n, r, c, x, y, z, o) { const P = []; for (let i = 0; i <= n * 16; i++) { const a = (i / 16) * PI * 2; P.push(V(Math.cos(a) * R, -len / 2 + (len * i) / (n * 16), Math.sin(a) * R)); } return h.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), n * 24, r, 7, false), c || '#c8743a', x, y, z, Object.assign({ m: 'metal' }, o)); },
      gear(R, n, t, c, x, y, z, o) { const s = new THREE.Shape(), N = n * 4; for (let i = 0; i < N; i++) { const a = (i / N) * PI * 2, q = i % 4 < 2 ? R : R * 0.84; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); e.rotateX(-PI / 2); e.translate(0, -t / 2, 0); const m = h.put(e, c, x, y, z, o); return m; },
    };
    return h;
  };

  // P(name, what it does, clue for the building task, how it is made, options { out: [x,y,z], at: [x,y,z] })
  C.P = (n, d, clue, make, o) => Object.assign({ n, d, clue, make }, o || {});
  C.part = (id, o) => { C.parts[id] = Object.assign({ id, gap: 0.62, pieces: [] }, o); };
  C.level = (o) => C.levels.push(o);
})();
