/* Ring of microphones */
(function () {
  'use strict';
  const T = THREE, C = window.SoCoClass, P = C.P, PI = Math.PI;
  /* places in mm. MIC: the four microphones (1 behind right, 2 behind left, 3 front left, 4 front right). TOY: how far the toy stands from the middle, SAY: where the sound starts.
     The sound in the lesson runs SLOW times slower than real sound (343 m in one second) */
  const MIC = [[22.85, -22.85], [-22.85, -22.85], [-22.85, 22.85], [22.85, 22.85]], TOY = 54, SAY = 51, LAMP = 27.5, SLOW = 3500, V = 343000 / SLOW, REACH = 122, PACK = 20, EVERY = 3.4, WAIT = 0.18, NTH = ['1st', '2nd', '3rd', '4th'];
  const BLUE = '#4aa3ff', GOLD = '#ffb52b', near = (a, b) => Math.abs(((a - b + 540) % 360) - 180), ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  /* how far it is from the toy to every microphone, and in which order they hear it (the same distance counts as the same place) */
  function hear(a) { const x = Math.cos((a * PI) / 180) * SAY, z = -Math.sin((a * PI) / 180) * SAY, d = MIC.map((m) => Math.hypot(m[0] - x, m[1] - z)), s = [...d].sort((p, q) => p - q), steps = s.filter((k, i) => !i || k - s[i - 1] > 0.5); return { x, z, d, min: s[0], max: s[3], nth: d.map((k) => steps.filter((q) => q < k - 0.5).length), last: steps.length - 1 }; }
  const late = (mm) => mm / 0.343; // how many millionths of a second real sound needs for this way

  C.part('micarray', {
    n: 'Ring of microphones', tag: 'Hears where you are', model: 'micarray', view: [0.22, 0.72, 1], size: '78 mm wide and 14 mm high',
    what: 'Four microphones in a ring. The one nearest to you hears you a tiny moment earlier. That is how it knows where you stand.',
    pieces: [
      P('Bottom shell', 'The lower half of the case. It stands on four rubber feet. The board is screwed onto its three posts.', 'is the lower half of the case', { out: [0, 0, 0] }),
      P('Round board', 'It holds everything in a circle. The silver socket is for the USB cable, the one with the yellow film is for headphones.', 'holds everything in a circle', { out: [0, 16, 0] }),
      P('Four microphones', 'Four small ears, all the same distance apart. The sound goes in through the tiny hole on top.', 'is four small ears', { out: [0, 28, 0] }),
      P('Main chip', 'It compares the four sounds and finds the tiny time differences. It has 128 legs, 32 on every side.', 'compares the four sounds', { out: [0, 38, 0], zoom: 2 }),
      P('Ring of lights', 'Twelve tiny lamps. The light nearest to your voice comes on, so you know it heard you.', 'shows where the voice comes from', { out: [0, 46, 0] }),
      P('Cover with holes', 'Four tiny holes let the sound in. The thin milky ring lets the light out.', 'protects the ring and has holes', { out: [0, 70, 0] }),
    ],
    demo: {
      t: 'The toy says hello. We see its sound 3500 times slower than it really is. Which microphone hears it first? Move the toy round the ring and watch which light comes on.',
      ui: [{ k: 'a', type: 'range', label: 'Direction of the voice', min: 0, max: 355, step: 5, v: 40, unit: '°' }, { k: 'c', type: 'toggle', on: 'Take the cover off', off: 'Put the cover on' }],
      box: [[-50, 0, -72], [50, 37, 55]], view: [0, 0.95, 1],
      start(p, X) {
        const b = X.b, g = X._g, calm = (m, k) => { m.material.userData.u.uGrain.value = k; return m; }, flat = (geo, mat, y, order) => { const m = X.shape(geo, '', [0, y, 0], { mat, flat: true }); m.castShadow = m.receiveShadow = false; m.renderOrder = order; m.frustumCulled = false; return m; };
        // the toy: a wooden doll with a red hat; its face looks to +x
        const who = (X.who = b.group(0, 0, 0)), o = { in: who }, on = (a, h, r) => { const q = Math.sqrt(Math.max(0, r * r - (h - 14.9) ** 2)); return [Math.cos(a) * q, h, Math.sin(a) * q]; }; who.scale.setScalar(0.82);
        calm(b.cyl(6, 6, 2, '#dcb27c', 0, 1, 0, { m: 'wood', ...o }), 0.03); calm(b.turn([[0, 0], [4.7, 0], [5, 0.35], [4.95, 1.6], [4.4, 5], [3.7, 8], [3.1, 10], [0, 10.3]], '#2f6fe0', 0, 2, 0, o), 0.02); calm(b.ring(3.05, 0.95, '#ffc531', 0, 12.2, 0, { r: [PI / 2, 0, 0], m: 'soft', ...o }), 0.3); calm(b.ball(3.7, '#f2c49a', 0, 14.9, 0, o), 0.02);
        b.turn([[0, 0], [3.95, 0], [4.05, 0.4], [3.6, 1.4], [2.5, 3.6], [1.25, 5.8], [0.4, 7.2], [0, 7.4]], '#e02a22', 0, 16.5, 0, { m: 'soft', ...o }); b.ring(3.8, 0.66, '#fffaf2', 0, 16.95, 0, { r: [PI / 2, 0, 0], m: 'soft', ...o }); b.ball(1.1, '#fffaf2', 0, 23.9, 0, { m: 'soft', ...o });
        for (const e of [-1, 1]) { b.ball(0.55, '#1d1d22', ...on(e * 0.38, 15.3, 3.62), { m: 'gloss', ...o }); b.ball(0.75, '#ee8f7c', ...on(e * 0.68, 14, 3.25), o); } b.ball(0.62, '#e0a070', ...on(0, 14.5, 3.7), o); for (const h of [5, 7.6]) b.ball(0.5, '#ffd76a', h > 6 ? 3.95 : 4.7, h, 0, o);
        X.mouth = b.ball(1, '#7a2418', ...on(0, 13.1, 3.45), o);
        // the sound: a flat disc; its picture runs from the middle to the edge, so that the rings grow
        const disc = new T.RingGeometry(0.5, REACH, 120, 1), A = disc.attributes.position, U = disc.attributes.uv; for (let i = 0; i < A.count; i++) U.setXY(i, Math.hypot(A.getX(i), A.getY(i)) / REACH, 0.5); disc.rotateX(-PI / 2);
        X.tex = C.canvas(1024, 4, (c) => { const I = c.createImageData(1024, 4); for (let i = 0; i < 1024; i++) { const s = PACK - (i / 1024) * REACH, k = s > 0 && s < PACK ? Math.min(1, s / 0.5) * Math.exp(-s / 9.5) * (0.13 + 0.87 * (0.5 + 0.5 * Math.cos(((s - 1.1) / 4.6) * 2 * PI)) ** 3) * Math.min(1, (PACK - s) / 3) : 0; for (let j = 0; j < 4; j++) I.data.set([255, 255, 255, 255 * k], (j * 1024 + i) * 4); } c.putImageData(I, 0, 0); });
        X.sound = flat(disc, new T.MeshBasicMaterial({ color: BLUE, map: X.tex, transparent: true, depthWrite: false, toneMapped: false }), 7, 6);
        // light on the black board, a halo round the lamp, and one round every microphone that hears
        const soft = C.canvas(128, 128, (c) => { const q = c.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 1], [0.12, 0.62], [0.35, 0.22], [0.7, 0.05], [1, 0]].forEach(([s, k]) => q.addColorStop(s, `rgba(255,255,255,${k})`)); c.fillStyle = q; c.fillRect(0, 0, 128, 128); });
        X.pool = flat(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: GOLD, map: soft, transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending }), 5.86, 3); X.halo = X.glow(GOLD, 17, [0, 0, 0]); X.halo.material.depthTest = false; X.halo.m.renderOrder = 7;
        X.ears = MIC.map(() => { const h = X.glow(BLUE, 13, [0, 0, 0]); h.material.depthTest = false; h.m.renderOrder = 7; return h; });
        X.think = X.glow('#8fc8ff', 30, [0, 7.5, -14.2]);
        // 1st, 2nd, 3rd: small signs over the microphones
        X.signs = NTH.map((t, i) => C.canvas(160, 96, (c) => { c.fillStyle = i ? '#ffffff' : '#ffc531'; C.rr(c, 4, 4, 152, 88, 40); c.fill(); c.fillStyle = '#1d2433'; c.font = '700 58px Inter, Verdana, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 80, 51); }));
        X.tags = MIC.map(() => { const s = new T.Sprite(new T.SpriteMaterial({ map: X.signs[0], transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false })); s.userData.flat = 1; s.renderOrder = 12; g.add(s); return s; });
        // the milky ring in the cover gets a picture that runs round once
        X.ring = p.h('ring').light('#ffffff', 0); X.arc = C.canvas(360, 2, () => {}); X.arc.wrapS = T.RepeatWrapping; X.ring.mats.forEach((m) => { m.emissiveMap = X.arc; m.needsUpdate = true; });
        // what the chip compares: the four sounds on a small screen
        X.pic = X.screen(64, 31, 0, 23.5, -73, 1024, 496, { r: [-0.12, 0, 0] }); [-1, 1].forEach((e) => calm(b.box(3, 8, 9, '#23262d', e * 22, 3.4, -74.5, { e: 0.6 }), 0.04));
        X.a = X.last = null; X.n = 0; X.said = -9; X.hz = 0; X.s = 0; X.k = 0; X.l = Array(12).fill(0); X.e = [0, 0, 0, 0]; X.cover = 0; p.h('Cover with holes').show(false);
      },
      tick(p, X, v, dt) {
        if (++X.n === 2 && window.socoClass.cam.aspect > 1.15) X.look([[-44, 0, -62], [44, 30, 46]], [0, 0.95, 1], { mx: 1.55, my: 1.6 }); // beside a wide picture there is room: go closer
        // the toy walks; it says hello again as soon as it stands at a new place
        if (X.a !== v.a) { if (X.a == null) X.last = v.a; X.a = v.a; X.f = hear(v.a); const r = (v.a * PI) / 180; X.who.position.set(Math.cos(r) * TOY, 0, -Math.sin(r) * TOY); X.who.rotation.y = r + PI; if (X.s > 0.2) X.s = 0; X.w = 0; if (X.n > 2 && X.t - X.said > 0.9) { X.said = X.t; X.s = 0; } }
        X.s += dt; if (X.s > EVERY) X.s = 0; const hz = X.t - X.said < 0.13 ? 440 : X.t - X.said < 0.32 ? 587 : 0; if (hz !== X.hz) { X.hz = hz; X.tone(hz, 0.018); } const f = X.f, front = X.s * V, heard = f.d.map((d) => front >= d), done = X.s > f.max / V + WAIT, fresh = Math.min(1, X.s / 0.25), up = X.cover; if (done) X.last = X.a;
        X.mouth.scale.set(0.5, 0.35 + 0.95 * Math.max(0, Math.sin(Math.min(1, X.s / 0.42) * PI)), 0.95);
        // the cover comes down
        X.cover += Math.max(-dt * 1.8, Math.min(dt * 1.8, (v.c ? 1 : 0) - X.cover)); p.h('Cover with holes').show(X.cover > 0.01).move(0, 46 * (1 - ease(X.cover)), 0); const shut = X.cover > 0.96, y = shut ? 14 : 7;
        // the rings of sound
        X.sound.position.set(f.x, y, f.z); X.tex.offset.x = (PACK - front) / REACH; X.sound.material.opacity = Math.max(0, Math.min(1, (REACH - 4 - front) / 22)) * (up > 0.01 && !shut ? 0 : 1);
        // the microphones that have heard it, and in which order
        MIC.forEach((m, i) => { const to = heard[i] && X.s < EVERY - 0.3 ? 1 : 0; X.e[i] += (to - X.e[i]) * Math.min(1, dt * (to ? 12 : 9)); const e = X.e[i]; p.h('mic' + (i + 1)).light(BLUE, e * 1.1); X.ears[i].at(m[0], y + 0.6, m[1]).set(e * 0.85); const s = X.tags[i], q = f.nth[i]; if (s.material.map !== X.signs[q]) { s.material.map = X.signs[q]; s.material.needsUpdate = true; } s.material.opacity = e; const lay = m[1] > 0; s.position.set(m[0] * 1.02, y + (lay ? 0.4 : 4.6) + e * 1.4, m[1] + (lay ? 9 : 0)); // the front ones lie before their microphone, so that they do not hide the light
          s.scale.set(9.2 * (0.6 + 0.4 * e), 5.5 * (0.6 + 0.4 * e), 1); });
        // the light on that side: it goes out when the toy walks away, and comes on again when the new place is known
        const same = X.at === X.last && X.a === X.last; X.k += Math.max(-dt * 6, Math.min(dt * 5, (same ? 1 : 0) - X.k)); if (X.k < 0.02) X.at = X.last;
        const k = X.k, a = X.at || 0, r = (a * PI) / 180, lx = Math.cos(r) * LAMP, lz = -Math.sin(r) * LAMP; for (let i = 0; i < 12; i++) p.h('light' + (i + 1)).light(GOLD, k * 3.4 * Math.max(0, Math.min(1, 1 - (near(a, i * 30) - 6) / 22)));
        const see = up > 0.01 && !shut ? 0 : 1; X.pool.position.set(lx, shut ? 13.72 : 5.86, lz); X.pool.scale.set(shut ? 26 : 40, 1, shut ? 26 : 40); X.pool.material.opacity = k * see * (shut ? 0.55 : 0.75); X.halo.at(lx, shut ? 13.8 : 6.8, lz).set(k * see * (shut ? 0.6 : 0.9));
        if (up > 0.01) { const c = X.arc.image.getContext('2d'); for (let i = 0; i < 360; i++) { const n = Math.exp(-((near(a, i) / 17) ** 2)) * k, b = 0.8 * (1 - n); c.fillStyle = `rgb(${255 * n + 12 * b | 0},${190 * n + 92 * b | 0},${60 * n + 255 * b | 0})`; c.fillRect(i, 0, 1, 2); } X.arc.needsUpdate = true; X.ring.mats.forEach((m) => { m.emissiveIntensity = 1.7 * ease(X.cover * 3 - 2); }); }
        X.think.set(X.s > f.min / V && !done && !shut ? 0.42 : 0); X.dim(0.72);
        // the small screen: every microphone writes one line
        X.w -= dt; const full = late(front - f.min) > 260; if (X.w > 0 || (full && X.full)) return; X.w = 0.04; X.full = full; X.pic.draw((c, W, H) => {
          c.fillStyle = '#0d1b2a'; c.fillRect(0, 0, W, H); const x0 = 188, px = (W - 210 - x0) / 268, now = late(front - f.min), row = H / 4, hit = (t) => (t <= 0 ? 0 : Math.sin(t / 4.4) * Math.min(1, t / 7) * Math.exp(-t / 24)); c.textBaseline = 'middle'; c.lineJoin = 'round';
          c.strokeStyle = '#ffc531'; c.lineWidth = 3; c.setLineDash([9, 10]); c.beginPath(); c.moveTo(x0 + 18 * px, 10); c.lineTo(x0 + 18 * px, H - 10); c.stroke(); c.setLineDash([]);
          f.d.forEach((d, i) => { const y0 = row * (i + 0.5), t = late(d - f.min), ok = heard[i], first = f.nth[i] === 0; c.textAlign = 'left'; c.font = '700 48px Inter, Verdana, sans-serif'; c.fillStyle = ok ? (first ? '#ffc531' : '#ffffff') : '#6f86a3'; c.fillText(`Mic ${i + 1}`, 22, y0); c.strokeStyle = '#2a4766'; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y0); c.lineTo(W - 200, y0); c.stroke();
            const end = Math.min(250, now); if (end > -18) { c.strokeStyle = first ? '#ffc531' : '#5ab0ff'; c.lineWidth = 6; c.beginPath(); for (let q = -18; q <= end; q += 1) c.lineTo(x0 + (q + 18) * px, y0 - hit(q - t) * row * 0.62); c.stroke(); } if (ok) { c.textAlign = 'right'; c.fillStyle = first ? '#ffc531' : '#ffffff'; c.fillText(first ? 'first' : `+ ${Math.round(t)}`, W - 20, y0); } });
        });
      },
      stop(p, X) { X.ring.mats.forEach((m) => { m.emissiveMap = null; m.needsUpdate = true; }); X.arc.dispose(); X.signs.forEach((t) => t.dispose()); },
      read(v) { const f = hear(v.a), say = (n) => { const L = f.nth.map((k, i) => (k === n ? i + 1 : 0)).filter(Boolean); return (L.length > 1 ? 'Microphones ' : 'Microphone ') + `<b>${L.join(' and ')}</b> ` + (L.length > 1 ? 'hear' : 'hears'); }; return `${say(0)} it first. ${say(f.last)} it last, about <b>${Math.round(late(f.max - f.min))} millionths</b> of a second later.`; },
    },
    quiz: ['How does it know where the voice comes from?', 'One microphone hears it a tiny bit earlier', 'It sees your face', 'It asks you'],
  });
})();
