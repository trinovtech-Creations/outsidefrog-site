/* The classroom's real parts. Loads the models that kit/cad makes (true sizes, in metres) and gives their materials what a file cannot hold: fine moulded texture, brushed metal,
   soft shading in corners (worked out beforehand, kept in the point colours: red = the part put together, green = a piece on its own) and a warm rim when a piece is pointed at. */
(function () {
  'use strict';
  const T = THREE, NOISE = `
varying vec3 vMm;
float uh(ivec3 i){uvec3 q=uvec3(i)*uvec3(1597334673U,3812015801U,2798796415U);uint n=(q.x^q.y^q.z)*1597334673U;return float(n>>8)*(1./16777215.);}
float un(vec3 p){vec3 l=floor(p),f=p-l;ivec3 i=ivec3(l);f=f*f*(3.-2.*f);return mix(mix(mix(uh(i),uh(i+ivec3(1,0,0)),f.x),mix(uh(i+ivec3(0,1,0)),uh(i+ivec3(1,1,0)),f.x),f.y),mix(mix(uh(i+ivec3(0,0,1)),uh(i+ivec3(1,0,1)),f.x),mix(uh(i+ivec3(0,1,1)),uh(i+ivec3(1,1,1)),f.x),f.y),f.z);}
`;
  const M = (window.SoCoModels = { noise: NOISE, base: '', level: 2, all: new Set() });

  /* mm: how many millimetres one step of the geometry's own coordinates is (1000 for models in metres) */
  M.dress = (m, mm) => {
    const x = m.userData, u = (x.u = { uApart: { value: 0 }, uHot: { value: 0 }, uMm: { value: mm }, uGrain: { value: x.grain || 0 }, uSize: { value: x.size || 0.5 } }), B = { x: 'vec3(.06,5.,5.)', y: 'vec3(5.,5.,.06)', z: 'vec3(5.,.06,5.)' }[x.brush];
    if (x.print) { m.polygonOffset = true; m.polygonOffsetFactor = m.transparent ? -1 : 0; m.polygonOffsetUnits = m.transparent ? -2 : -4; /* no slope part for solid prints: an upright board would shine through a thin lid in front of it */ if (m.transparent) m.depthWrite = false; [m.map, m.emissiveMap, m.normalMap].forEach((t) => { if (t) t.anisotropy = 8; }); }
    if (x.glow) m.emissiveIntensity = x.glow; x.trans0 = x.trans0 || m.transmission || 0; if (!x.print && m.transparent && !x.trans0) { m.depthWrite = false; m.side = T.DoubleSide; m.forceSinglePass = true; }
    x.far0 = m.attenuationDistance; x.base = { t: m.transparent, o: m.opacity, d: m.depthWrite, e: m.emissive ? m.emissive.clone() : null, i: m.emissiveIntensity };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      // 'centroid': on needle-thin triangles the values are taken inside the triangle, not beside it (that made white specks)
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMm;uniform float uMm,uApart;\ncentroid varying float vAo;').replace('#include <normal_pars_vertex>', 'centroid varying vec3 vNormal;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMm=position*uMm;\n#ifdef USE_COLOR_ALPHA\nvAo=mix(color.r,color.g,uApart);\n#else\nvAo=1.;\n#endif');
      let f = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGrain,uSize,uHot;\ncentroid varying float vAo;' + NOISE).replace('#include <normal_pars_fragment>', 'centroid varying vec3 vNormal;')
        .replace('#include <color_fragment>', '')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (x.trans0 ? '{ float c=saturate(dot(normal,normalize(vViewPosition))); totalEmissiveRadiance*=mix(.22,1.,c*c); }\n' : '') + 'totalEmissiveRadiance+=vec3(1.,.50,.06)*uHot*(.10+.9*pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.));')
        .replace('#include <aomap_fragment>', `#ifdef USE_COLOR_ALPHA
        { float o=saturate(vAo),o2=o*o; reflectedLight.indirectDiffuse*=o; reflectedLight.directDiffuse*=mix(o,1.,.55); reflectedLight.directSpecular*=mix(o2,1.,.35);
          float nv=saturate(dot(normal,normalize(vViewPosition))),so=saturate(pow(nv+o,exp2(-16.*material.roughness-1.))-1.+o); reflectedLight.indirectSpecular*=so;
          #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect*=so; clearcoatSpecularDirect*=mix(o2,1.,.35);
          #endif
        }
        #endif`);
      if (x.grain) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 q=vMm/uSize; float w=length(fwidth(q)),k=uGrain*(1.-smoothstep(.35,1.6,w)); float h=un(q)*.62+un(q*2.3+7.)*.38; vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition),r1=cross(Y,normal),r2=cross(normal,X); float d=dot(X,r1),e=length(X)+length(Y),a=.55*k*e/max(w,.05); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); normal=normalize(abs(d)*normal-a*g); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+uGrain*.10*(un(vMm*.06)-.5),.05,1.);');
      if (B) f = f.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n{ vec3 q=vMm*${B}; float w=length(fwidth(q)); roughnessFactor=clamp(roughnessFactor+(un(q)-.5)*.34*(1.-smoothstep(.5,2.5,w)),.06,1.); }`);
      s.fragmentShader = f;
    };
    const key = ['s', x.grain ? 1 : 0, x.brush || '', x.print ? 1 : 0, x.trans0 ? 't' : ''].join(''); m.customProgramCacheKey = () => key; M.all.add(m); M.simple(m); return m;
  };
  /* on a weak graphics chip real glass (which needs the whole picture drawn twice) becomes simple see-through plastic */
  M.simple = (m) => { const x = m.userData; if (!x.trans0) return; const real = M.level > 1; m.transmission = real ? x.trans0 : 0; if (!real) { m.transparent = true; const c = m.attenuationColor, q = c ? Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) : 0; m.opacity = 0.36 + 0.3 * q; m.depthWrite = false; if (c) m.color.copy(c).lerp(new T.Color('#ffffff'), 0.25 * (1 - q)); } else { m.transparent = x.base.t; m.opacity = x.base.o; m.depthWrite = x.base.d; } x.base.t = m.transparent; x.base.o = m.opacity; x.base.d = m.depthWrite; m.needsUpdate = true; };

  /* ---------- loading ---------- */
  const g = new T.GLTFLoader(), kept = new Map(); g.setMeshoptDecoder(T.MeshoptDecoder);
  M.load = (id, small) => { const f = `${M.base}models/${small ? 'small/' : ''}${id}.glb${M.v || ''}`; if (!kept.has(f)) kept.set(f, g.loadAsync(f).then((r) => r.scene).catch((e) => { kept.delete(f); throw e; })); return kept.get(f); };
  M.ready = (id, small) => kept.has(`${M.base}models/${small ? 'small/' : ''}${id}.glb${M.v || ''}`);
  M.forget = (id) => { const f = `${M.base}models/${id}.glb${M.v || ''}`, k = kept.get(f); if (!k) return; kept.delete(f); k.then((s) => s.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap'].forEach((n) => { const t = o.material[n]; if (t) { t.dispose(); if (t.image && t.image.close) t.image.close(); } }); o.material.dispose(); }), () => {}); };
  /* a copy of a loaded model with materials of its own. Gives { pieces: { name: node }, handles: { name: { handle: Handle } }, whole: { name: Handle }, mats: { name: [materials] } }; k: scene steps for one metre.
     same: all pieces share their materials (for a model that is only one thing among many). world: scene steps for one metre, if a group round the model makes it larger too */
  M.take = (scene, k, same, world) => {
    const out = { root: new T.Group(), pieces: {}, handles: {}, whole: {}, mats: {} }, all = new Map(), b = new T.Box3(), v = new T.Vector3(); scene.children.forEach((n) => {
      const c = n.clone(true), name = n.userData.piece || n.name, own = same ? all : new Map(), w = new T.Group(); c.updateMatrixWorld(true); b.setFromObject(c).getCenter(v).sub(c.position); w.position.copy(v); [...c.children].forEach((x) => { x.position.sub(v); w.add(x); }); c.add(w); c.scale.multiplyScalar(k); c.position.multiplyScalar(k); c.updateMatrixWorld(true);
      c.traverse((o) => { if (!o.isMesh) return; let m = own.get(o.material); if (!m) { m = o.material.clone(); m.userData.src = o.material.uuid; M.dress(m, o.getWorldScale(new T.Vector3()).x / k * 1000); if (m.attenuationDistance) m.attenuationDistance *= world || k; own.set(o.material, m); } o.material = m; const see = m.transparent || m.transmission > 0; o.castShadow = !see || m.userData.trans0 > 0; o.receiveShadow = true; });
      const H = {}; c.traverse((o) => { if (o.userData.handle) H[o.userData.handle] = new Handle(o).own(); }); out.root.add(c); out.pieces[name] = c; out.handles[name] = H; out.whole[name] = new Handle(w); out.mats[name] = [...new Set(out.whole[name].mats)];
    }); return out;
  };

  /* fewer drawing steps for a big build. w: a group whose own numbers are millimetres. The same shape many times becomes one instanced mesh, different shapes of one material become one mesh.
     The handles that the lesson uses (keep: a Set of names) stay as they are; tiny things and prints throw no shadow */
  const F32 = (a) => { const o = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) o[i * a.itemSize + k] = a.getComponent(i, k); return new T.BufferAttribute(o, a.itemSize); };
  M.fuse = (w, keep) => {
    w.updateMatrixWorld(true); const inv = w.matrixWorld.clone().invert(), same = new Map(), sp = new T.Sphere(); w.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.userData.flat) return; const m = o.material, at = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld); if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); sp.copy(o.geometry.boundingSphere).applyMatrix4(at); if (sp.radius < 3.5 || m.userData.print) o.castShadow = false;
      if (!m.userData.src || m.transparent || m.transmission > 0) return; for (let q = o; q && q !== w; q = q.parent) if (q.userData.handle && keep.has(q.userData.handle)) return;
      const k = m.userData.src; if (!same.has(k)) same.set(k, []); same.get(k).push([o, at]);
    });
    const add = (n, L) => { n.castShadow = L.some(([o]) => o.castShadow); n.receiveShadow = true; n.userData.kept = 1; w.add(n); L.forEach(([o]) => o.parent.remove(o)); };
    same.forEach((L) => {
      if (L.length < 2) return; const geo = new Map(), rest = []; L.forEach((e) => { const g = e[0].geometry; if (!geo.has(g)) geo.set(g, []); geo.get(g).push(e); });
      geo.forEach((E, g) => { if (E.length < 3) { rest.push(...E); return; } const n = new T.InstancedMesh(g, E[0][0].material, E.length); E.forEach((e, i) => n.setMatrixAt(i, e[1])); n.computeBoundingBox(); n.computeBoundingSphere(); add(n, E); });
      if (rest.length < 2) return; const G = rest.map(([o, at]) => { const g = new T.BufferGeometry(); for (const n of Object.keys(o.geometry.attributes)) g.setAttribute(n, F32(o.geometry.attributes[n])); g.setIndex(o.geometry.index); g.applyMatrix4(at); return g; }), one = T.mergeGeometries(G); if (!one) return;
      const m = rest[0][0].material, n = new T.Mesh(one, m); m.userData.u.uMm.value = 1; one.userData.mine = 1; add(n, rest);
    });
    // empty branches are only work for the renderer
    const dead = []; w.traverse((o) => { if (o !== w && !o.isMesh && !o.children.length) dead.push(o); }); dead.forEach((o) => { for (let q = o; q && q !== w && !q.children.length; ) { const up = q.parent; if (up) up.remove(q); q = up; } });
  };

  /* one bit of a piece that a lesson moves, turns or lights. All places in millimetres, in the classroom's directions: x right, y up, z towards the viewer */
  class Handle {
    constructor(node) { this.node = node; this.p = node.position.clone(); this.q = node.quaternion.clone(); this.s = node.scale.clone(); this.mats = []; node.traverse((o) => { if (o.isMesh && !this.mats.includes(o.material)) this.mats.push(o.material); }); }
    /* its own copy of the materials, so that lighting it does not light the rest of the piece */
    own() { if (this.o) return this; this.o = true; const same = new Map(); this.node.traverse((o) => { if (!o.isMesh) return; let m = same.get(o.material); if (!m) { const a = o.material, w = a.userData.u, b = a.userData.base, now = [a.transparent, a.opacity, a.depthWrite]; m = a.clone(); m.userData.col = null; if (a.userData.col) m.color.copy(a.userData.col); if (b) { m.transparent = b.t; m.opacity = b.o; m.depthWrite = b.d; } M.dress(m, w.uMm.value); [m.transparent, m.opacity, m.depthWrite] = now; /* the piece can be see-through at this moment: that is not its normal state */ m.userData.u.uApart = w.uApart; m.userData.u.uHot = w.uHot; same.set(o.material, m); } o.material = m; }); this.mats = [...same.values()]; return this; }
    move(x, y, z) { this.node.position.set(this.p.x + (x || 0) / 1000, this.p.y + (y || 0) / 1000, this.p.z + (z || 0) / 1000); return this; }
    turn(axis, a) { this.node.quaternion.setFromAxisAngle(AX[axis], a).multiply(this.q); return this; }
    size(x, y, z) { this.node.scale.set(this.s.x * x, this.s.y * (y == null ? x : y), this.s.z * (z == null ? x : z)); return this; }
    light(c, k) { this.own(); this.mats.forEach((m) => { if (c) m.emissive.set(c); m.emissiveIntensity = m.userData.trans0 ? 1.15 * (1 - Math.exp(-k * 0.8)) : k; }); return this; }
    colour(c) { this.own(); this.mats.forEach((m) => { if (!m.userData.col) m.userData.col = m.color.clone(); m.color.set(c); }); return this; }
    /* another colour for good (colour() only lasts until the page changes) */
    dye(c) { this.own(); this.mats.forEach((m) => { m.color.set(c); m.userData.col = null; }); return this; }
    show(on) { this.node.visible = !!on; return this; }
    see(o) { this.own(); this.mats.forEach((m) => M.see(m, o)); return this; }
    /* a drawing (canvas) in place of the printed picture, for screens that change */
    screen(w, h) { this.own(); const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; this.mats.forEach((m) => { if (!m.map && !m.emissiveMap) return; if (m.map) m.map = t; if (m.emissiveMap) m.emissiveMap = t; m.needsUpdate = true; }); return { draw(f) { f(c.getContext('2d'), w, h); t.needsUpdate = true; } }; }
    reset() { this.node.position.copy(this.p); this.node.quaternion.copy(this.q); this.node.scale.copy(this.s); this.node.visible = true; this.mats.forEach(M.plain); return this; }
  }
  M.plain = (m) => { const b = m.userData.base; if (!b) return; if (b.e) { m.emissive.copy(b.e); m.emissiveIntensity = b.i; } if (m.transparent !== b.t) m.needsUpdate = true; m.transparent = b.t; m.opacity = b.o; m.depthWrite = b.d; if (m.userData.col) { m.color.copy(m.userData.col); m.userData.col = null; } };
  M.see = (m, o) => { const b = m.userData.base, t = o < 1 || b.t; if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; } m.opacity = Math.min(b.o, o); m.depthWrite = o < 1 ? false : b.d; };
  const AX = { x: new T.Vector3(1, 0, 0), y: new T.Vector3(0, 1, 0), z: new T.Vector3(0, 0, 1) }; M.Handle = Handle;
  M.setLevel = (n) => { if (n === M.level) return; M.level = n; M.all.forEach(M.simple); };
})();
