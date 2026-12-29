/* The classroom's stage: a wooden desk with a cutting mat whose squares are real millimetres, studio light, soft shadows and a school room out of focus behind it. */
(function () {
  'use strict';
  const T = THREE;
  window.SoCoStage = function (canvas, o) {
    o = o || {}; const base = o.base || '', dark = !!o.dark, R = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!o.keep }); if (!R.getContext()) throw new Error('no 3D graphics');
    R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.transmissionResolutionScale = 0.75;
    const S = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 400), set = { R, scene: S, cam, dark, mm: 1, level: 2 };
    S.background = new T.Color(dark ? '#1a2232' : '#dfe8f2'); const LUM = dark ? { e: 0.5, s: 1.25, f: 0.15, b: 0.2 } : { e: 0.72, s: 2.0, f: 0.22, b: 0.86 }; S.environmentIntensity = LUM.e;

    /* ---------- light ---------- */
    const sun = (set.sun = new T.DirectionalLight('#fff1de', LUM.s)), fill = (set.fill = new T.DirectionalLight('#dbe8ff', LUM.f)); sun.position.set(-5, 11, 7); fill.position.set(7, 4, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; S.add(sun, sun.target, fill);
    // lamps that a lesson can switch on (a glowing LED lights the things around it). They are always there, so that switching one on costs nothing
    set.spots = [0, 1].map(() => { const l = new T.PointLight('#ffffff', 0, 0, 2); S.add(l); return l; });
    const env = (photo) => {
      const e = new T.Scene(), m = new T.ShaderMaterial({ side: T.BackSide, uniforms: { t: { value: photo }, has: { value: photo ? 1 : 0 } }, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 vD;uniform sampler2D t;uniform float has;
      float bx(vec2 p,vec2 s,float b){vec2 d=smoothstep(s+b,s-b,abs(p));return d.x*d.y;}
      void main(){vec3 d=normalize(vD);float a=atan(d.x,d.z);vec3 c=mix(vec3(.30,.32,.35),vec3(.62,.65,.70),smoothstep(-.4,.8,d.y));
        if(has>.5){vec3 p=texture2D(t,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5)).rgb;c=mix(c,p*1.05,.72);}
        c=mix(c,vec3(.13,.15,.15),smoothstep(.02,-.30,d.y)*.72);
        c+=vec3(5.2,5.15,5.)*bx(vec2(d.x+.12,d.z-.18)/max(d.y,.001),vec2(.92,.52),.10)*step(.15,d.y);
        c+=vec3(3.2,3.35,3.6)*bx(vec2(a+1.15,d.y-.24),vec2(.30,.40),.05);c+=vec3(1.9,1.85,1.75)*bx(vec2(a-1.45,d.y-.20),vec2(.22,.44),.05);
        c*=1.-.55*bx(vec2(abs(a+.1)-.52,d.y-.12),vec2(.09,.70),.06);gl_FragColor=vec4(c,1.);}` });
      e.add(new T.Mesh(new T.SphereGeometry(50, 64, 40), m)); const p = new T.PMREMGenerator(R), x = p.fromScene(e, 0.015).texture; p.dispose(); m.dispose(); if (S.environment) S.environment.dispose(); S.environment = x;
    };
    env(null);
    set.photo = new Promise((ok) => new T.TextureLoader().load(base + 'room.webp', (t) => { t.colorSpace = T.SRGBColorSpace; t.mapping = T.EquirectangularReflectionMapping; env(t); S.background = t; S.backgroundIntensity = LUM.b; S.backgroundRotation.y = 0.12; ok(); }, null, () => ok()));

    /* ---------- desk and mat, drawn in millimetres ---------- */
    const table = (set.table = new T.Group()); S.add(table);
    const wood = new T.MeshStandardMaterial({ color: '#d9b98f', roughness: 0.52, transparent: true });
    const desk = new T.Mesh(new T.PlaneGeometry(2600, 1500).rotateX(-Math.PI / 2), wood); desk.position.set(0, -2.6, 60); desk.receiveShadow = true; desk.renderOrder = -2; table.add(desk);
    wood.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMm=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMm;').replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a*=smoothstep(-720.,-380.,vMm.z)*smoothstep(1290.,900.,abs(vMm.x));'); };
    set.wood = new Promise((ok) => new T.TextureLoader().load(base + 'wood.webp', (t) => { t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4.2, 2.4); t.anisotropy = 8; wood.map = t; wood.color.set(o.wood || '#f3e3cd'); wood.needsUpdate = true; ok(); }, null, () => ok()));
    const near = { value: new T.Vector3(0, 0, 60) };   // the lines are clear round the part and fade away from it: x, z, how far (mm)
    // nx, ny: squares of 10 mm; z: where its middle is
    const mats = {}, cut = (nx, ny, z) => {
    const W = nx * 10 + 50, D = ny * 10 + 40, shape = new T.Shape(), r = 9; { const a = W / 2, b = D / 2; shape.moveTo(-a + r, -b); shape.lineTo(a - r, -b); shape.absarc(a - r, -b + r, r, -Math.PI / 2, 0); shape.lineTo(a, b - r); shape.absarc(a - r, b - r, r, 0, Math.PI / 2); shape.lineTo(-a + r, b); shape.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); shape.lineTo(-a, -b + r); shape.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); }
    const ink = document.createElement('canvas'); ink.width = 48 + nx * 50; ink.height = 64; { const x = ink.getContext('2d'); x.fillStyle = '#fff'; x.font = '600 34px Inter, Verdana, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i <= nx; i++) x.fillText(i, 24 + i * 50, 34); }
    const inkT = new T.CanvasTexture(ink); inkT.anisotropy = 8;
    const vinyl = new T.MeshStandardMaterial({ color: o.mat || '#0f4a40', roughness: 0.62 }), matG = new T.ExtrudeGeometry(shape, { depth: 2.4, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 2, curveSegments: 10 }).rotateX(-Math.PI / 2).translate(0, -2.65, z), mat = new T.Mesh(matG, vinyl); mat.receiveShadow = true; table.add(mat); const hx = nx * 5, hy = ny * 5;
    vinyl.onBeforeCompile = (s) => {
      s.uniforms.uInk = { value: new T.Color(o.ink || '#d9e2b4') }; s.uniforms.uNum = { value: inkT }; s.uniforms.uNear = near;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMm=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uInk,uNear;uniform sampler2D uNum;${SoCoModels.noise}
        float ln(float x,float per,float wide){float w=max(fwidth(x),1e-5),d=abs(fract(x/per+.5)-.5)*per,a=clamp((wide*.5-d)/w+.5,0.,1.);a=wide<w?clamp(1.-d/w,0.,1.)*wide/w:a;return mix(a,wide/per,smoothstep(.22,.55,w/per));}
        float gd(vec2 p,float per,float wide){float a=ln(p.x,per,wide),b=ln(p.y,per,wide);return a+b-a*b;}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float ik=0.;if(vMm.y>-.2){vec2 p=vMm.xz-vec2(0.,${z}.),q=abs(p);float in1=step(q.x,${hx}.05)*step(q.y,${hy}.05);
          float nr=1.-smoothstep(.7,2.6,length(vMm.xz-uNear.xy)/uNear.z);ik=in1*max(max(gd(p,1.,.07)*.05,gd(p,5.,.10)*.09),gd(p,10.,.16)*.22)*(.25+.75*nr);
          float w=max(fwidth(p.x)+fwidth(p.y),1e-4)*.7;
          float bx=max(q.x-${hx + 4}.,q.y-${hy + 4}.);ik=max(ik,(1.-smoothstep(.28,.28+w,abs(bx)))*.30);
          vec2 n=vec2((p.x+${hx + 4.8})/${(48 + nx * 50) / 5},1.-(p.y-${hy + 5.2})/12.8);if(n.y>0.&&n.y<1.&&n.x>0.&&n.x<1.)ik=max(ik,texture2D(uNum,n).a*.38);}
        diffuseColor.rgb=mix(diffuseColor.rgb*(.93+.14*un(vMm*.035)),uInk,ik);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.12*(un(vMm*.09)-.5)-ik*.12,.2,1.);')
        .replace('#include <normal_fragment_maps>', `{ vec3 q=vMm/.32; float w=length(fwidth(q)),k=.24*(1.-smoothstep(.35,1.6,w)); float h=un(q)*.62+un(q*2.3+7.)*.38; vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition),r1=cross(Y,normal),r2=cross(normal,X); float d=dot(X,r1),e=length(X)+length(Y),a=.55*k*e/max(w,.05); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); normal=normalize(abs(d)*normal-a*g); }`);
    }; vinyl.customProgramCacheKey = () => `mat${nx}x${ny}`; return mat; };

    /* a soft dark patch where the part stands on the mat: a picture of how much sky each point of the mat still sees (made with the model) */
    set.contact = (g) => { const x = document.createElement('canvas'); return new Promise((ok) => { const im = new Image(); im.onload = () => { x.width = im.width; x.height = im.height; x.getContext('2d').drawImage(im, 0, 0); const t = new T.CanvasTexture(x), m = new T.Mesh(new T.PlaneGeometry(g.w, g.d).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#04110e', alphaMap: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })); m.position.set(g.x, 0.02, g.z); m.renderOrder = -1; m.userData.flat = 1; ok(m); }; im.onerror = () => ok(null); im.src = g.img; }); };

    /* mm: scene steps for one millimetre. span: about how wide the scene is (scene steps), for the shadow */
    set.scale = (mm, big) => { set.mm = mm; table.scale.setScalar(mm); const k = big ? 'big' : 'one'; if (!mats[k]) mats[k] = big ? cut(60, 44, 10) : cut(40, 26, 60); Object.keys(mats).forEach((n) => { mats[n].visible = n === k; }); };
    set.span = (c, r) => { near.value.set(c.x / set.mm, c.z / set.mm, r / set.mm); const k = r * 1.25; sun.target.position.copy(c); sun.position.copy(c).add(new T.Vector3(-0.42, 0.92, 0.58).multiplyScalar(r * 4)); Object.assign(sun.shadow.camera, { left: -k, right: k, top: k, bottom: -k, near: r * 0.5, far: r * 9 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = r * 0.0045; };
    set.dim = (k) => { S.environmentIntensity = LUM.e * k; sun.intensity = LUM.s * k; fill.intensity = LUM.f * k; S.backgroundIntensity = LUM.b * (0.25 + 0.75 * k); };
    /* 2: everything, 1: no real glass, smaller shadows, 0: no moving shadows, few pixels */
    set.quality = (q) => { set.level = q; R.setPixelRatio(Math.min(window.devicePixelRatio || 1, [1, 1.5, 2][q])); const s = q > 1 ? 2048 : 1024; if (sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } sun.castShadow = q > 0; SoCoModels.setLevel(q); };
    set.quality(o.level == null ? 2 : o.level); set.scale(0.05); set.span(new T.Vector3(), 4); return set;
  };
})();
