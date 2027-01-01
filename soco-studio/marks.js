/* SoCo Studio: the things in the 3D picture that are not parts of the kit: names of the pins, the + and - lines, rings round holes, light of an LED, smoke, sound. All places in mm. */
(function () {
  'use strict';
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
  const KIND = (n) => (/^P[0-4]$/.test(n) ? '#2468a6' : /^P/.test(n) ? '#6b3fa0' : n === 'GND' ? '#20242c' : /V/.test(n) ? '#b3271e' : /^M/.test(n) ? '#17704a' : '#5a4a1e');
  const SHOW = (n) => n.replace('-', '−');
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const tex = (c) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

  window.SoCoMarks = function (S, MM, TOP) {
    const M = {}, root = new T.Group(); root.scale.setScalar(MM); S.add(root);

    /* ---------- names: small signs that lie on the desk, each with a thin line to its pin ---------- */
    const NAMES = [...Object.keys(SoCoWiring.PINS), 'A', 'B'], CW = 176, CH = 88, COL = 4, [ac, ax] = canvas(CW * COL, CH * Math.ceil(NAMES.length / COL)), cell = {};
    ax.textAlign = 'center'; ax.textBaseline = 'middle';
    NAMES.forEach((n, i) => { const x = (i % COL) * CW, y = Math.floor(i / COL) * CH; cell[n] = [x, y]; ax.fillStyle = '#fff'; ax.beginPath(); ax.roundRect(x + 2, y + 2, CW - 4, CH - 4, 20); ax.fill(); ax.fillStyle = KIND(n); ax.beginPath(); ax.roundRect(x + 7, y + 7, CW - 14, CH - 14, 15); ax.fill(); ax.fillStyle = '#fff'; ax.font = '700 56px Inter, Verdana, sans-serif'; ax.fillText(SHOW(n), x + CW / 2, y + CH / 2 + 3); });
    const signs = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ map: tex(ac), transparent: true, toneMapped: false })), lines = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: '#dfe7f2', transparent: true, opacity: 0.75 }));
    signs.renderOrder = 3; lines.renderOrder = 2; signs.frustumCulled = lines.frustumCulled = false; root.add(signs, lines);
    const SW = 9.2, SH = 4.6; M.sign = { w: SW, h: SH };
    /* list: [{ name (what is written), at: [x, z], path: [[x, y, z] ...] }] */
    M.signs = (list) => {
      const p = [], uv = [], ix = [], l = []; list.forEach((s, i) => {
        const [x, z] = s.at, y = 0.9, [cx, cy] = cell[s.name], w = ac.width, h = ac.height, k = i * 4;
        p.push(x - SW / 2, y, z - SH / 2, x + SW / 2, y, z - SH / 2, x + SW / 2, y, z + SH / 2, x - SW / 2, y, z + SH / 2); uv.push(cx / w, 1 - cy / h, (cx + CW) / w, 1 - cy / h, (cx + CW) / w, 1 - (cy + CH) / h, cx / w, 1 - (cy + CH) / h); ix.push(k, k + 2, k + 1, k, k + 3, k + 2);
        for (let j = 1; j < s.path.length; j++) l.push(...s.path[j - 1], ...s.path[j]);
      });
      signs.geometry.dispose(); const g = (signs.geometry = new T.BufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
      lines.geometry.dispose(); lines.geometry = new T.BufferGeometry(); lines.geometry.setAttribute('position', new T.Float32BufferAttribute(l, 3));
    };

    /* ---------- the long lines: red for +, blue for -, cut in the middle where the metal is cut ---------- */
    const red = new T.MeshBasicMaterial({ color: '#d8321f' }), blue = new T.MeshBasicMaterial({ color: '#1f5fd0' }), bar = (x0, x1, z, m, w) => { const q = new T.Mesh(new T.PlaneGeometry(x1 - x0, w || 0.45).rotateX(-Math.PI / 2), m); q.position.set((x0 + x1) / 2, TOP + 0.04, z); m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; root.add(q); };
    const plus = (x, z) => { bar(x - 0.95, x + 0.95, z, red, 0.5); bar(x - 0.25, x + 0.25, z, red, 1.9); }, minus = (x, z) => bar(x - 0.95, x + 0.95, z, blue, 0.5);
    SoCoWiring.LINES.forEach((L) => { const out = L.line[1] === '-', z = Math.sign(L.z) * (Math.abs(L.z) + (out ? 1.25 : -1.25)); [[-74.5, -1.7], [1.7, 74.5]].forEach(([a, b]) => bar(a, b, z, out ? blue : red)); [-76.9, 0, 76.9].forEach((x) => (out ? minus : plus)(x, L.z)); });

    /* ---------- rings: where the legs go (big), and which holes are the same strip (small) ---------- */
    const ringSet = (n, a, b, c, o) => { const q = new T.InstancedMesh(new T.RingGeometry(a, b, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false, toneMapped: false }), n); q.count = 0; q.renderOrder = 10; q.frustumCulled = false; root.add(q); return q; };
    const big = ringSet(8, 0.85, 1.55, '#ff8a08', 1), dots = ringSet(60, 0.0, 0.62, '#ffd08a', 0.85), mx = new T.Matrix4(), SIDE = new T.Quaternion(), ONE = V(1, 1, 1), up = V(0, 1, 0);
    const fill = (set, L) => { set.count = Math.min(L.length, set.instanceMatrix.count); L.slice(0, set.count).forEach((h, i) => { const d = h.dir ? V(...h.dir).normalize() : up; set.setMatrixAt(i, mx.compose(V(h.at ? h.at[0] : h.x, h.at ? h.at[1] : TOP + 0.25, h.at ? h.at[2] : h.z), SIDE.setFromUnitVectors(up, d), ONE)); }); set.instanceMatrix.needsUpdate = true; };
    M.rings = (L, bad) => { fill(big, L); big.material.color.set(bad ? '#ff4038' : '#ff8a08'); };
    M.dots = (L) => fill(dots, L);

    /* ---------- the two tips of the multimeter ---------- */
    const probe = (c) => { const g = new T.Group(), a = new T.Mesh(new T.ConeGeometry(1.5, 9, 16).rotateX(Math.PI).translate(0, 7, 0), new T.MeshStandardMaterial({ color: c, roughness: 0.4 })), b = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 12, 16).translate(0, 17.5, 0), a.material), p = new T.Mesh(new T.CylinderGeometry(0.22, 0.1, 5, 8).translate(0, 1, 0), new T.MeshStandardMaterial({ color: '#d8dde2', metalness: 1, roughness: 0.3 })); g.add(a, b, p); g.visible = false; root.add(g); return g; };
    const tips = [probe('#d8321f'), probe('#26282e')];
    M.tip = (i, e) => { const g = tips[i]; g.visible = !!e; if (e) { g.position.set(...e.at); g.quaternion.setFromUnitVectors(up, V(e.dir[0], e.dir[1] + 0.35, e.dir[2] + 0.2).normalize()); } };

    /* ---------- light round an LED, a puff of smoke, rings of sound ---------- */
    const soft = (() => { const [c, x] = canvas(128, 128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(0.6, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return tex(c); })();
    /* a soft light that belongs to a part's group (its own size is in scene steps) */
    M.halo = (g, y) => {
      const one = () => { const s = new T.Sprite(new T.SpriteMaterial({ map: soft, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, toneMapped: false })); s.position.set(0, y * MM, 0); s.visible = false; s.raycast = () => {}; g.add(s); return s; }, wide = one(), core = one(), white = new T.Color('#ffffff');
      return { set(css, k) { wide.visible = core.visible = k > 0.01; wide.material.color.set(css); core.material.color.set(css).lerp(white, 0.35); wide.material.opacity = Math.min(1, k * 0.8); core.material.opacity = Math.min(1, k * 1.1); wide.scale.setScalar((12 + 24 * k) * MM); core.scale.setScalar((7 + 6 * k) * MM); }, free() { [wide, core].forEach((s) => { s.material.dispose(); g.remove(s); }); } };
    };
    const smoke = [];
    M.puff = (pos) => { for (let i = 0; i < 7; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: soft, color: '#c8ccd2', transparent: true, opacity: 0.6, depthWrite: false })); s.position.copy(pos); s.userData = { t: -i * 0.07, a: Math.random() * 6.3, r: 0.5 + Math.random() }; s.visible = false; S.add(s); smoke.push(s); } };
    const waves = new Map();
    M.sound = (id, pos) => { let w = waves.get(id); if (pos && !w) { w = [0, 1, 2].map((i) => { const r = new T.Mesh(new T.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#8ae4bb', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, toneMapped: false })); r.userData.t = i / 3; root.add(r); return r; }); waves.set(id, w); } if (pos && w) w.forEach((r) => r.position.set(pos.x / MM, pos.y / MM + 9, pos.z / MM)); if (!pos && w) { w.forEach((r) => { root.remove(r); r.geometry.dispose(); r.material.dispose(); }); waves.delete(id); } };
    /* moves smoke and sound on. true while something still moves */
    M.tick = (dt) => {
      for (let i = smoke.length - 1; i >= 0; i--) { const s = smoke[i], u = s.userData; u.t += dt; if (u.t < 0) continue; const k = u.t / 1.5; if (k >= 1) { S.remove(s); s.material.dispose(); smoke.splice(i, 1); continue; } s.visible = true; s.position.y += dt * 0.9; s.position.x += Math.cos(u.a) * dt * 0.25 * u.r; s.position.z += Math.sin(u.a) * dt * 0.25 * u.r; s.scale.setScalar((5 + 22 * k) * MM); s.material.opacity = 0.6 * (1 - k); }
      waves.forEach((w) => w.forEach((r) => { r.userData.t = (r.userData.t + dt * 1.3) % 1; const k = r.userData.t; r.scale.setScalar(7 + 15 * k); r.material.opacity = 0.75 * (1 - k); })); return smoke.length + waves.size > 0;
    };
    return M;
  };
})();
