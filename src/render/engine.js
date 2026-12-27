// Forward + G-buffer renderer: shadow -> mirror -> main (colour, normal+depth, ids) -> AO -> DoF/bloom/rays -> tone -> paint -> finish.
import * as THREE from 'three';
import { NOISE, TEX, VERT, FRAG_HEAD, FRAG_SKYFN, SKYQ, FRAG_LIGHT, FRAG_DEFAULTS, FRAG_MAIN, DEPTH_FRAG, matDefs, lin } from './common.glsl.js';
import * as PG from './post.glsl.js';

const HF = THREE.HalfFloatType, V3 = THREE.Vector3, TAU = Math.PI * 2;
const fsTri = new THREE.BufferGeometry(); fsTri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const raw = (vertexShader, fragmentShader, uniforms, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...o });
const u = v => ({ value: v });
const c3 = (h, k = 1) => { const a = lin(h); return new V3(a[0] * k, a[1] * k, a[2] * k); };

/** 256x256 lattice of hash12, each texel holding its cell's four corners: see vnt() in common.glsl.js. */
function valueTile() {
  const pcg = v => { const s = (Math.imul(v, 747796405) + 2891336453) >>> 0, w = Math.imul(((s >>> ((s >>> 28) + 4)) ^ s) >>> 0, 277803737) >>> 0; return ((w >>> 22) ^ w) >>> 0; };
  const N = 256, col = Uint32Array.from({ length: N + 1 }, (_, y) => pcg((y - 128) >>> 0)), h = (x, y) => (pcg(((x - 128) + col[y]) >>> 0) >>> 8) / 65793, d = new Uint8Array(N * N * 4);
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++) for (let j = 0; j < 4; j++) d[k++] = h(x + (j & 1), y + (j >> 1));
  const t = new THREE.DataTexture(d, N, N); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
export class Engine {
  constructor(canvas, opt = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.preserve });
    r.autoClear = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false; r.debug.checkShaderErrors = true;
    this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = true;
    this.cam = new THREE.PerspectiveCamera(13, 1, 10, 600); this.mcam = new THREE.PerspectiveCamera(); this.mcam.matrixAutoUpdate = false; this.mcam.matrixWorldAutoUpdate = false;
    this.sunCam = new THREE.OrthographicCamera(-17, 17, 17, -17, 1, 90); this.sunCam.layers.set(1);
    this.env = new THREE.Group(); this.castle = new THREE.Group(); this.frame = new THREE.Group(); this.scene.add(this.env, this.castle, this.frame);
    this.fsScene = new THREE.Scene(); this.fsMesh = new THREE.Mesh(fsTri); this.fsMesh.frustumCulled = false; this.fsScene.add(this.fsMesh); this.fsCam = new THREE.Camera();
    this.time = 0; this.scale = 1; this.maxPx = opt.maxPx ?? 2.1e6; this.samples = 4; this.RT = {}; this.pmat = {}; this.wipe = 1; this.shadowDirty = true;
    const sh = this.shadowRT = new THREE.WebGLRenderTarget(2048, 2048, { depthBuffer: true, generateMipmaps: false });
    sh.depthTexture = new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType); sh.depthTexture.compareFunction = THREE.LessEqualCompare; sh.depthTexture.minFilter = sh.depthTexture.magFilter = THREE.LinearFilter;
    this.envRT = new THREE.WebGLRenderTarget(512, 256, { type: HF, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, depthBuffer: false });
    this.bakeNoise();
    const N = 1024, so = { type: HF, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; this.shoreA = new THREE.WebGLRenderTarget(N, N, so); this.shoreB = this.shoreA.clone(); this.shoreRT = this.shoreA.clone(); this.shoreT = this.shoreA.clone();
    this.downCam = new THREE.OrthographicCamera(-32, 32, 32, -32, .1, 100); this.downCam.layers.set(2); this.center = new V3(0, 1, 2); this.radius = 17;
    this.U = { uTime: u(0), uPop: u(1), uPopC: u(new V3()), uWater: u(-1.25), uClip: u(new THREE.Vector4(0, 0, 0, 1)), uFrame: u(0), uPassKind: u(0), uGhost: u(0), uGhostC: u(new V3()), uGhostR: u(0), uFocus: u(20), uPx: u(.001), uFog: u(0),
      uCam: u(new V3()), uSun: u(new V3(0, 1, 0)), uSunCol: u(new V3(1, 1, 1)), uSky: u(new V3(.3, .3, .4)), uGnd: u(new V3(.2, .2, .2)), uAccent: u(new V3(1, .6, .2)), uRes: u(new THREE.Vector2()),
      tShore: u(this.shoreRT.texture), uShoreC: u(new THREE.Vector4(0, 0, 64, 0)), uView: u(new THREE.Vector4(0, 9, 24, 1)), uAnch: u([new THREE.Vector4(), new THREE.Vector4()]), uHz: u(new THREE.Vector4(15, 0, 0, 0)), uFade: u(0), tMirror: u(null), tEnv: u(this.envRT.texture), tShadow: u(sh.depthTexture), uShadowVP: u(new THREE.Matrix4()), uLightVP: u(new THREE.Matrix4()), uShadowSoft: u(.0011), uVM: u(new THREE.Matrix4()), tNoise: u(this.noise[0].texture), tGrain: u(this.noise[1].texture), tVal: u(valueTile()), uIVP: u(new THREE.Matrix4()) };
  }
  bakeNoise() {
    this.noise = [0, 1].map(k => { const t = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, anisotropy: 2 }); const m = raw(PG.FSV, PG.BAKE_NOISE, { uKind: u(k) }); this.blit(m, t); m.dispose(); return t; });
  }
  blit(mat, target) { this.fsMesh.material = mat; this.r.setRenderTarget(target); this.r.render(this.fsScene, this.fsCam); }

  /** Compile a style's programs. Programs are cached so revisiting a style is instant. */
  materials(st) {
    const g = st.glsl, U = this.U;
    if (!st._mat) {
      const see = st.glass?.length ? '\n#define GLASS_IDS ' + st.glass.map(k => 'vM==M_' + k).join('||') + '\n' : '', defs = matDefs + see + '\n' + (g.defines || '') + (g.cut ? '\n#define HAS_CUT' : '') + '\n', decl = defs + NOISE + TEX;
      const vs = d => (d ? '#define DEPTH\n' : '') + matDefs + '\n' + (g.vertDecl ? NOISE + TEX : '') + VERT.replace('STYLE_VERT_DECL', g.vertDecl || '').replace('STYLE_VERT_BODY', g.vert || '');
      const cut = (g.cut || '') + FRAG_DEFAULTS, skyDecl = (g.lib || '') + g.sky;
      const fs = decl + FRAG_HEAD.replace('precision highp float;', 'precision highp float;') + 'uniform mat4 uVM;' + cut + FRAG_SKYFN + SKYQ + skyDecl + FRAG_LIGHT + (g.shade || 'vec3 shade(P p,inout S s){return shadeBase(p,s);}') + (g.haze || 'vec3 haze(vec3 c,P p){return c;}') + g.surface + FRAG_MAIN;
      const P = 'precision highp float;precision highp int;precision highp sampler2DShadow;\n';
      st._mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs(false), fragmentShader: P + fs, uniforms: U, side: THREE.DoubleSide }); st._mat.name = st.id;
      // see-through materials (st.glass) are drawn after everything else, far sides first, blended over the finished scene
      if (see) st._glass = [THREE.BackSide, THREE.FrontSide].map(side => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs(false), fragmentShader: '#define GLASSPASS\n' + P + fs, uniforms: U, side, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
      st._depth = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs(true), fragmentShader: P + decl + DEPTH_FRAG.replace('DEFAULTS', cut), uniforms: U, side: THREE.DoubleSide });
      const SK = P + decl + `in vec2 vUv;uniform vec4 uView;uniform float uTime,uFocus;uniform vec3 uCam,uSun,uSunCol,uSky,uGnd;uniform vec2 uRes;uniform mat4 uIVP;uniform int uPassKind;` + SKYQ + skyDecl;
      st._sky = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: PG.FSV.replace('1.,1.);}', '.999999,1.);}'), depthWrite: false, depthTest: true, uniforms: U,
        fragmentShader: SK + `layout(location=0) out vec4 oC;layout(location=1) out vec4 oN;layout(location=2) out vec4 oI;void main(){vec4 q=uIVP*vec4(vUv*2.-1.,.5,1.);vec3 rd=normalize(q.xyz/q.w-uCam);gAz=uView.x;oC=vec4(max(sky(rd,uPassKind==1?vec2(-1.):vUv),0.),1.);oN=vec4(0.,0.,1.,800.);oI=vec4(31./32.,0.,0.,0.);}` });
      st._envm = raw(PG.FSV, SK + `out vec4 o;void main(){float a=(vUv.x-.5)*TAU,e=(vUv.y-.5)*PI;vec3 d=vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e));gAz=uView.x;vec3 c=sky(vec3(d.x,abs(d.y),d.z),vec2(-1.));if(d.y<0.)c=mix(c,uGnd*1.6,smoothstep(0.,-.25,d.y));o=vec4(min(c,vec3(8.)),1.);}`, U);
      st._ins = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs(true), fragmentShader: P + `in vec3 vL;in vec4 vD;flat in int vM;in float vClip;out vec4 o;void main(){if(vClip<0.)discard;o=vec4(gl_FrontFacing?1.:-1.);}`, uniforms: U, side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
      st._fin = raw(PG.FSV, PG.FINISH_HEAD.replace('uniform', '\n' + matDefs + '\nuniform') + (g.finish || 'vec3 finish(vec2 u){return sample_(u);}') + PG.FINISH_MAIN, { ...this.postU() });
    }
  }
  /** Compile without stalling the page (KHR_parallel_shader_compile where available). */
  async warm(st) {
    this.warmed ||= new WeakSet();
    if (this.warmed.has(st)) return;
    this.materials(st); const s = new THREE.Scene(), g = this.warmGeo ||= new THREE.BoxGeometry(1, 1, 1); for (const m of [st._mat, st._depth, st._sky, st._envm, st._fin, st._ins, ...(st._glass || [])]) s.add(new THREE.Mesh(g, m)); try { await this.r.compileAsync(s, this.cam); this.warmed.add(st); } catch { /* compiled on first use instead */ } }
  setStyle(st) {
    this.style = st; this.materials(st); const U = this.U;
    const s = st.sun, az = s.az * Math.PI / 180, el = s.el * Math.PI / 180;
    U.uSun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); U.uSunCol.value.copy(c3(s.color, s.int)); U.uSky.value.copy(c3(st.amb.sky, st.amb.k ?? 1)); U.uGnd.value.copy(c3(st.amb.gnd, st.amb.k ?? 1)); U.uAccent.value.copy(c3(st.accent)); U.uShadowSoft.value = s.soft ?? .0011;
    this.aimSun();
    this.blit(st._envm, this.envRT);
    if (!this.skyMesh) { this.skyMesh = new THREE.Mesh(fsTri); this.skyMesh.frustumCulled = false; this.skyMesh.renderOrder = 10; this.scene.add(this.skyMesh); }
    this.skyMesh.material = st._sky; this.shadowDirty = true;
  }
  postU() { return { uRes: u(new THREE.Vector2()), uTime: this.U.uTime, uFocus: this.U.uFocus, tCol: u(null), tNor: u(null), tId: u(null), tTen: u(null), tRaw: u(null), tNoise: this.U.tNoise, tGrain: this.U.tGrain, uS: u(1), uCam: this.U.uCam, uSun: this.U.uSun, uIVP: this.U.uIVP, uView: this.U.uView }; }
  mesh(geo, o = {}) {
    const m = new THREE.Mesh(geo, geo.groups.length ? [this.style._mat, ...this.style._glass] : this.style._mat); m.userData = { ghost: 0, pop: 1, popC: new V3(), gc: new V3(), gr: 0, frame: 0, ...o }; if (o.shadow !== false && !o.frame) m.layers.enable(1); if (o.shore) m.layers.enable(2); if (o.noCull || o.frame) m.frustumCulled = false; if (o.order) m.renderOrder = o.order;
    const U = this.U; m.onBeforeRender = (r, s, c, g, mat) => { const d = m.userData; U.uGhost.value = d.ghost || d.sel || 0; U.uPop.value = d.pop; U.uPopC.value.copy(d.popC); if (!d.ghost && d.sel && d.sr) { U.uGhostC.value.set(...d.sc); U.uGhostR.value = d.sr; } else { U.uGhostC.value.copy(d.gc); U.uGhostR.value = d.ghost ? d.gr : 0; } U.uFrame.value = d.frame ? 1 : 0; mat.uniformsNeedUpdate = true; }; return m;
  }
  aimSun() { const U = this.U, c = this.sunCam, r = this.radius; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 120; c.position.copy(U.uSun.value).multiplyScalar(60).add(this.center); c.up.set(0, 1, 0); c.lookAt(this.center); c.updateProjectionMatrix(); c.updateMatrixWorld(); U.uShadowVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); U.uLightVP.value.copy(U.uShadowVP.value); this.shadowDirty = true; }
  setBounds(cx, cz, r, discs = []) { this.center.set(cx, 1, cz); this.reach = r; this.discs = discs; this.radius = Math.max(13, r); this.aimSun(); }
  /** Distance to the waterline: slice the solids at water level (front minus back faces above it), then jump-flood. */
  bakeShore(water) {
    const { r, U, scene, downCam: c, style: st } = this, N = 1024; U.uWater.value = water; c.position.set(this.center.x, 60, this.center.z); c.up.set(0, 0, -1); c.lookAt(this.center.x, 0, this.center.z); c.updateMatrixWorld(); U.uShoreC.value.set(this.center.x, this.center.z, 64, 0);
    const vp = U.uLightVP.value.clone(), cl = U.uClip.value.clone(); U.uLightVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); U.uClip.value.set(0, 1, 0, -water - .02); const sky = this.skyMesh.visible; this.skyMesh.visible = false; scene.overrideMaterial = st._ins; r.setClearColor(0, 0); r.setRenderTarget(this.shoreA); r.clear(); const ts = U.tShore.value; U.tShore.value = null; r.render(scene, c); U.tShore.value = ts; scene.overrideMaterial = null; this.skyMesh.visible = sky; U.uLightVP.value.copy(vp); U.uClip.value.copy(cl);
    this.pass('seed', PG.JSEED, { tCol: this.shoreA.texture }, this.shoreB); let a = this.shoreB, b = this.shoreA; for (let k = N / 2; k >= 1; k >>= 1) { this.pass('jump', PG.JUMP, { tCol: a.texture, uK: k }, b); [a, b] = [b, a]; }
    this.pass('jdist', PG.JDIST, { tCol: a.texture, uPxW: 64 / N }, b); this.pass('jblur', PG.JBLUR, { tCol: b.texture, uDir: new THREE.Vector2(1, 0) }, this.shoreT); this.pass('jblur', PG.JBLUR, { tCol: this.shoreT.texture, uDir: new THREE.Vector2(0, 1) }, this.shoreRT);
  }
  resize(w, h, dpr = 1) {
    this.w = w; this.h = h; const px = this.style?.post?.pixel, full = Math.min(dpr, Math.sqrt(this.maxPx / (w * h))) * this.scale;
    let W, H; if (px) { H = px; W = Math.round(px * w / h); } else { W = Math.max(64, Math.round(w * full)); H = Math.max(64, Math.round(h * full)); }
    // Styles with the same target layout can reuse the full postprocessing chain.
    const ow = Math.round(w * Math.min(dpr, 2)), oh = Math.round(h * Math.min(dpr, 2)), key = [W, H, ow, oh, !!px, !!this.style?.post?.dof, this.samples].join(); if (key === this.sizeKey) return; this.sizeKey = key;
    this.r.setPixelRatio(1); this.r.setSize(ow, oh, false); this.W = W; this.H = H; this.ow = ow; this.oh = oh;
    for (const k in this.RT) this.RT[k].dispose(); const rt = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: HF, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
    const R = this.RT = {}, p = this.style.post || {};
    R.G = rt(W, H, { count: 3, depthBuffer: true, samples: px ? 0 : this.samples }); R.G.textures[2].type = THREE.UnsignedByteType; if (px) for (const t of R.G.textures) t.minFilter = t.magFilter = THREE.NearestFilter; else R.G.textures[2].minFilter = R.G.textures[2].magFilter = THREE.NearestFilter;
    R.M = rt(W * .5, H * .5, { depthBuffer: true, count: 3 }); R.A = rt(W / 2, H / 2, { type: THREE.UnsignedByteType }); R.A2 = R.A.clone(); R.C = rt(W, H); R.L = rt(W, H); R.K = rt(W, H); R.F = rt(W, H, { type: THREE.UnsignedByteType }); if (px) R.F.texture.magFilter = THREE.NearestFilter;
    if (p.dof) R.D = rt(W / 2, H / 2); R.B = []; for (let i = 0; i < 6; i++) { const a = rt(W >> (i + 1), H >> (i + 1)); R['B' + i] = a; R['U' + i] = a.clone(); } delete R.B; R.R = rt(W / 4, H / 4); R.T = rt(W / 2, H / 2); R.T2 = R.T.clone();
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.onsize?.();
  }
  pass(name, frag, vals, target) {
    let m = this.pmat[name]; if (!m) { const U = { uRes: u(new THREE.Vector2()), uTime: this.U.uTime, uFocus: this.U.uFocus, tNoise: this.U.tNoise, tGrain: this.U.tGrain }; for (const k in vals) U[k] = u(null); m = this.pmat[name] = raw(PG.FSV, frag, U); }
    for (const k in vals) m.uniforms[k].value = vals[k]; const t = target; m.uniforms.uRes.value.set(t ? t.width : this.ow, t ? t.height : this.oh); this.blit(m, t);
  }
  /** Distance from the pivot to the horizon: the same at every angle, so it stays put while the camera turns, and past everything that is built. */
  horizon(st, f, dt) { let r = st.horizon ?? 30; for (const d of this.discs || []) r = Math.max(r, Math.hypot(d[0] - f.x, d[1] - f.z) + d[2] - .25); const same = this.hzOf === st.id && !this.still; this.hzOf = st.id; return this.hz = same ? this.hz + (r - this.hz) * (1 - Math.exp(-dt * 7)) : r; }
  /** Patterns on the water are laid out for one angle and carried round with the island (see anchor() in common.glsl.js). Once the camera has
   *  turned a little, a fresh layout fades in; when it rests, the layout for exactly that angle does. */
  turn(az, f, hz, dt) {
    const U = this.U, [a, b] = U.uAnch.value, wrap = x => x - TAU * Math.round(x / TAU), off = v => Math.max(Math.abs(wrap(az - v.x)) / .13, Math.hypot(v.y - f.x, v.z - f.z) / 3), set = (v, x) => v.set(x, f.x, f.z, 0); this.round = this.still || this.round === undefined ? az : this.round + wrap(az - this.round); U.uHz.value.set(hz, f.x, f.z, this.round);
    if (this.still || !this.was) { const l = this.lay || [0, 0, 0]; set(a, az + l[0]); set(b, az + l[1]); this.fade = 0; U.uFade.value = l[2]; this.was = new THREE.Vector4(az, f.x, f.z); return; }
    const w = wrap(az - this.was.x), calm = off(this.was) < .004; this.was.set(az, f.x, f.z, 0); this.spin = (this.spin || 0) + (w / Math.max(dt, .004) - (this.spin || 0)) * Math.min(1, dt * 12); const v = Math.abs(this.spin);
    if (this.fade > 0) { this.fade += dt * Math.max(2.4, v * 5); if (this.fade >= 1) { a.copy(b); this.fade = 0; } }
    if (!(this.fade > 0)) { const o = off(a); if (o > .8 || calm && o > .003) { const g = this.goalAz === undefined ? this.spin * .35 : wrap(this.goalAz - az); set(b, calm ? az : az + Math.max(-.11, Math.min(.11, g))); this.fade = 1e-3; } else if (calm && o > 0) set(a, az); }
    U.uFade.value = this.fade;
  }
  /** Keep the current frame to wipe from when the style changes. */
  snapshot() { if (!this.RT.F) return; this.prev?.dispose(); this.prev = new THREE.WebGLRenderTarget(this.W, this.H, { depthBuffer: false }); this.pass('copy', PG.OUT, { tCol: this.RT.F.texture, tPrev: null, uFx: 0, uWipe: 1, uPix: 0, uOut: new THREE.Vector2(1, 1), uSrc: new THREE.Vector2(this.W, this.H) }, this.prev); this.wipe = 0; }

  render(dt, target = null) {
    const { r, U, RT, style: st, cam, scene } = this, p = st.post || {}; r.info.reset(); this.time += dt; U.uTime.value = this.time;
    cam.updateMatrixWorld(); const cp = cam.position; U.uCam.value.copy(cp); U.uVM.value.copy(cam.matrixWorldInverse); U.uFocus.value = cp.distanceTo(this.focus || new V3(0, 2, 0)); const th = Math.tan(cam.fov * Math.PI / 360), fo = this.focus || new V3(); { const fx = fo.x - cp.x, fz = fo.z - cp.z, fl = Math.hypot(fx, fz) || 1, hz = this.horizon(st, fo, dt), q = new V3(fo.x + fx / fl * hz, U.uWater.value, fo.z + fz / fl * hz).project(cam), az = Math.atan2(cp.x - fo.x, cp.z - fo.z); U.uView.value.set(az, q.y * .5 + .5, 2 * th * cp.distanceTo(fo), cam.aspect); this.turn(az, fo, hz - (st.shoreline ?? 0), dt); } U.uPx.value = 2 * th / this.H; U.uRes.value.set(this.W, this.H);
    U.uIVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert();
    this.frameN = (this.frameN || 0) + 1;
    if (this.shoreDirty !== undefined) { this.bakeShore(this.shoreDirty); this.shoreDirty = undefined; } if (this.shadowDirty || this.frameN % (p.shadowEvery ?? 3) === 0) { this.shadowDirty = false; this.skyMesh.visible = false; scene.overrideMaterial = st._depth; U.uClip.value.set(0, 0, 0, 1); r.setRenderTarget(this.shadowRT); r.clear(); const tx = U.tShadow.value; U.tShadow.value = null; r.render(scene, this.sunCam); U.tShadow.value = tx; scene.overrideMaterial = null; this.skyMesh.visible = true; }
    r.setClearColor(0x000000, 1);
    if (p.mirror) {
      const m = this.mcam, wy = U.uWater.value, Sm = new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * wy, 0, 0, 1, 0, 0, 0, 0, 1);
      m.projectionMatrix.copy(cam.projectionMatrix); m.projectionMatrixInverse.copy(cam.projectionMatrixInverse); m.matrixWorldInverse.multiplyMatrices(cam.matrixWorldInverse, Sm); m.matrixWorld.copy(m.matrixWorldInverse).invert(); U.uCam.value.set(cp.x, 2 * wy - cp.y, cp.z); U.uClip.value.set(0, 1, 0, -wy + .04); U.uPassKind.value = 1; U.tMirror.value = null;
      const iv = U.uIVP.value.clone(); U.uIVP.value.multiplyMatrices(m.projectionMatrix, m.matrixWorldInverse).invert(); if (this.water) this.water.visible = false; this.frame.visible = false; r.setRenderTarget(RT.M); r.clear(); r.render(scene, m); if (this.water) this.water.visible = true; this.frame.visible = true; U.uIVP.value.copy(iv); U.uCam.value.copy(cp); U.uPassKind.value = 0; U.uClip.value.set(0, 0, 0, 1); U.tMirror.value = RT.M.textures[0];
    }
    r.setRenderTarget(RT.G); r.clear(); r.render(scene, cam);
    const [gc, gn, gi] = RT.G.textures; let tA = null;
    const ao = p.ao || {}; if (ao.k !== 0) { this.pass('ao', PG.AO, { tNor: gn, uProj: new THREE.Vector4(th * cam.aspect, th, 0, 0), uRad: ao.r ?? .9 }, RT.A); this.pass('aob', PG.AOBLUR, { tNor: gn, tA: RT.A.texture, uDir: new THREE.Vector2(1 / RT.A.width, 0) }, RT.A2); this.pass('aob', PG.AOBLUR, { tNor: gn, tA: RT.A2.texture, uDir: new THREE.Vector2(0, 1 / RT.A.height) }, RT.A); }
    this.pass('comp', PG.COMPOSE, { tCol: gc, tNor: gn, tId: gi, tA: RT.A.texture, uAoTint: c3(ao.tint || '#1a1420'), uAoK: ao.k === 0 ? 0 : ao.k ?? 1 }, RT.C);
    if (p.dof) { const d = p.dof; this.pass('dof', PG.DOF, { tCol: RT.C.texture, tNor: gn, uNear: d.near ?? 12, uFar: d.far ?? 25, uMaxC: d.max ?? .012, uAsp: cam.aspect, uBand: new THREE.Vector2(d.nearBand ?? 5, d.farBand ?? 5) }, RT.D); }
    const bl = p.bloom ?? 0; if (bl) { this.pass('down', PG.DOWN, { tCol: RT.C.texture, uTh: p.bloomTh ?? .9 }, RT.B0); for (let i = 1; i < 6; i++) this.pass('down', PG.DOWN, { tCol: RT['B' + (i - 1)].texture, uTh: 0 }, RT['B' + i]); let src = RT.B5; for (let i = 4; i >= 0; i--) { this.pass('up', PG.UP, { tCol: RT['B' + i].texture, tB: src.texture, uK: p.bloomSpread ?? .85 }, RT['U' + i]); src = RT['U' + i]; } }
    let ray = 0; if (p.rays) { const v = (p.rays.dir ? new V3(...p.rays.dir).normalize() : U.uSun.value.clone()).multiplyScalar(300).add(cp).project(cam); const f = v.z < 1 ? 1 : 0; ray = f * p.rays.k; if (f) this.pass('rays', PG.RAYS, { tCol: RT.C.texture, tNor: gn, uSunUv: new THREE.Vector2(v.x * .5 + .5, v.y * .5 + .5), uLen: p.rays.len ?? .9 }, RT.R); }
    this.pass('tone', PG.TONE, { tCol: RT.C.texture, tD: p.dof ? RT.D.texture : null, uHasD: p.dof ? 1 : 0, tBloom: RT.U0.texture, tRays: RT.R.texture, uExp: st.exposure ?? 1, uBloom: bl, uRays: ray, uRayCol: c3(p.rays?.color || '#ffffff'), uTone: { none: 0, aces: 1, film: 2 }[st.tone || 'none'] }, RT.L);
    let cur = RT.L; if (p.paint || p.tensor) { this.pass('ten', PG.TENSOR, { tCol: cur.texture }, RT.T); const q = p.tensorBlur ?? 1.4; this.pass('blur', PG.BLUR, { tCol: RT.T.texture, uDir: new THREE.Vector2(q / RT.T.width, 0) }, RT.T2); this.pass('blur', PG.BLUR, { tCol: RT.T2.texture, uDir: new THREE.Vector2(0, q / RT.T.height) }, RT.T); }
    if (p.paint) { const d = p.paint, k = this.H / 900; this.pass('paint', PG.PAINT, { tCol: cur.texture, tTen: RT.T.texture, uRad: (d.r ?? 5) * k, uStretch: d.stretch ?? 1.2, uSharp: d.sharp ?? 180 }, RT.K); cur = RT.K; }
    const F = st._fin.uniforms; F.tCol.value = cur.texture; F.tRaw.value = RT.L.texture; F.tNor.value = gn; F.tId.value = gi; F.tTen.value = RT.T.texture; F.uS.value = this.H / 900; F.uRes.value.set(this.W, this.H); this.blit(st._fin, RT.F);
    if (this.prev && this.wipe >= 1) { this.prev.dispose(); this.prev = null; }
    if (this.wipe < 1) this.wipe = Math.min(1, this.wipe + dt / 1.1); this.pass('out', PG.OUT, { tCol: RT.F.texture, tPrev: this.prev?.texture || null, uFx: p.pixel || p.fxaa === false ? 0 : 1, uWipe: this.wipe, uPix: p.pixel ? 2 : 0, uOut: new THREE.Vector2(this.w, this.h), uSrc: new THREE.Vector2(this.W, this.H) }, target);
  }
}
