// @ts-nocheck
/*
 * AstraPulse homepage — fixed WebGL planet scene.
 * Ported from the "Ascend" template (three r0.143: WebGL1Renderer, outputEncoding, sRGBEncoding).
 * Runs client-side only; createPlanetScene() returns a dispose() function.
 */
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { GammaCorrectionShader } from "three/examples/jsm/shaders/GammaCorrectionShader.js";
import { CopyShader } from "three/examples/jsm/shaders/CopyShader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const ASSET_BASE_URL =
  "https://api.getlayers.ai/storage/v1/object/public/public/assets/ascend-d9857ad1f2";
const PLANET_GLB = `${ASSET_BASE_URL}/planet.glb`;
const PLANET_LIGHTS_GLB = `${ASSET_BASE_URL}/planet-lights.glb`;
const PLANET_CLOUDS_PNG = `${ASSET_BASE_URL}/planet-clouds.png`;

const CONFIG = {
  rimColor: "#ffb27a", rimPower: 2.4, nightLights: 10, terrainDepth: 0.33, terrainShade: 1.3,
  oceanGlint: 0.45, oceanDeep: 0.2, oceanFlow: 3, oceanFlowSpeed: 0.8, oceanFlowScale: 2.1,
  glowColor: "#ff5a1f", glowIntensity: 2.4, planetRadius: 1.95, spin: 0.03, initRotation: 2.07,
  tilt: 0.37, autoRotate: 0,
  cloud1Height: 1.005, cloud1Opacity: 0.6, cloud1Spin: 0.06,
  cloud2Height: 1.03, cloud2Opacity: 0.5, cloud2Spin: 0.14,
  cloud3Height: 1.075, cloud3Opacity: 0.5, cloud3Spin: 0.1,
  bgColor: "#0a0608", flameColor: "#ff4d17", flameColor2: "#ffae5c", flameAmt: 0.2,
  atmoColor: "#ffc9a0", atmoCount: 320, atmoSize: 22, atmoSpeed: 0.8,
  starColor: "#fff1e0", starCount: 1400, starSize: 1.6, starFlicker: 1,
  markerColor: "#ffd27a", markerCount: 60, markerSize: 16, markerSpeed: 0.5,
  // signature extras: fiery atmosphere shell + orbit trails
  shellColorDay: "#ffb070", shellColorNight: "#ff3a1a", shellIntensity: 1.6,
  orbitColor: "#ff8a3d", satColor: "#ffe2b8",
};
const LAYERS = { NONE: 0, TORUS_SCENE: 1, BLOOM_SCENE: 2, ENTIRE_SCENE: 3 };

const STOPS_X = [{ p: 0, v: 4.6 }, { p: 0.32, v: -3.1 }, { p: 0.64, v: 3.2 }, { p: 1, v: 0 }];
const STOPS_Y = [{ p: 0, v: 4.6 }, { p: 0.32, v: 0.55 }, { p: 0.64, v: 0.45 }, { p: 1, v: 0.15 }];
const STOPS_S = [{ p: 0, v: 3.0 }, { p: 0.32, v: 1.0 }, { p: 0.64, v: 0.92 }, { p: 1, v: 1.12 }];
const ENTRY_DUR = 1.9;
const ENTRY_START_X = 3.5;
const ENTRY_START_Y = 3.5; // sweeps in from the top-right

const Lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
function hexToVec3(hex) {
  const c = new THREE.Color(hex);
  return new THREE.Vector3(c.r, c.g, c.b);
}
function sample(stops, p) {
  if (p <= stops[0].p) return stops[0].v;
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i], b = stops[i + 1];
    if (p <= b.p) {
      let t = (p - a.p) / (b.p - a.p);
      t = t * t * (3 - 2 * t);
      return Lerp(a.v, b.v, t);
    }
  }
  return stops[stops.length - 1].v;
}

const SNOISE = /* glsl */ `
vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0); const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy); vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + 1.0 * C.xxx; vec3 x2 = x0 - i2 + 2.0 * C.xxx; vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0/7.0; vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z *ns.z);
  vec4 x_ = floor(j * ns.z); vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ *ns.x + ns.yyyy; vec4 y = y_ *ns.x + ns.yyyy; vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy); vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0; vec4 s1 = floor(b1)*2.0 + 1.0; vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy; vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy,h.x); vec3 p1 = vec3(a0.zw,h.y); vec3 p2 = vec3(a1.xy,h.z); vec3 p3 = vec3(a1.zw,h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.5 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0); m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
`;

const FinalPass = {
  uniforms: {
    iTime: { value: 0 }, tDiffuse: { value: null }, torusTexture: { value: null },
    bloomTexture: { value: null }, haloTexture: { value: null },
    uBg: { value: hexToVec3(CONFIG.bgColor) }, uFlameA: { value: hexToVec3(CONFIG.flameColor) },
    uFlameB: { value: hexToVec3(CONFIG.flameColor2) }, uFlameAmt: { value: CONFIG.flameAmt },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position, 1.0); }`,
  fragmentShader: `
    uniform float iTime; uniform sampler2D tDiffuse; uniform sampler2D bloomTexture; uniform sampler2D torusTexture; uniform sampler2D haloTexture;
    uniform vec3 uBg; uniform vec3 uFlameA; uniform vec3 uFlameB; uniform float uFlameAmt;
    varying vec2 vUv;
    vec3 warp3d(vec3 pos, float t){ float curv=.8,a=1.9,b=0.7; pos*=2.;
      pos.x+=curv*sin(t+a*pos.y)+t*b; pos.y+=curv*cos(t+a*pos.x);
      pos.y+=curv*sin(t+a*pos.z)+t*b; pos.z+=curv*cos(t+a*pos.y);
      pos.z+=curv*sin(t+a*pos.x)+t*b; pos.x+=curv*cos(t+a*pos.z);
      return 0.5+0.5*cos(pos.xyz+vec3(1,2,4)); }
    void main(){
      vec2 uv = 2.*vUv - 1.;
      vec3 w = pow(warp3d(vec3(uv.x, sin(uv.y), uv.y), iTime*1.5), vec3(1.5));
      vec3 flame = 1.5*uFlameA*w.x; flame*=w.y; flame += uFlameB*w.z;
      flame *= smoothstep(0.25, 1., abs(uv.y));
      float md = smoothstep(-0.7, 1., -uv.y*uv.x); flame *= md*md;
      vec3 bg = uBg * (1.0 - 0.4 * length(uv));
      vec3 halo = texture2D(haloTexture, vUv).xyz;
      gl_FragColor = vec4(bg + flame*uFlameAmt + texture2D(bloomTexture, vUv).xyz + texture2D(torusTexture, vUv).xyz + texture2D(tDiffuse, vUv).xyz + halo, 1.);
    }`,
};

const PLANET_FRAGMENT_INJECT = /* glsl */ `
#include <dithering_fragment>
vec3 normalizedNormal = normalize(vNormal);
vec3 viewDir = normalize(vViewPosition);
float rim = 1.0 - max(dot(viewDir, normalizedNormal), 0.0);
rim = pow(rim, rimPower); rim = pow(rim, 1.5); rim *= 0.7;
vec3 currentColor = gl_FragColor.rgb;
float blueDom = currentColor.b - max(currentColor.r, currentColor.g);
float waterMask = clamp(smoothstep(-0.005, 0.03, blueDom), 0.0, 1.0);
float shimmer = snoise(vec3(vCustomUv.x * noiseScale + time * speedX, vCustomUv.y * noiseScale - time * speedY, time * speedZ));
gl_FragColor.rgb += waterMask * shimmer * 0.025;
float fT = time * oceanFlowSpeed * 4.0;
float fS = 4.0 * oceanFlowScale;
float warp = snoise(vec3(vCustomUv.x * fS - fT * 0.5, vCustomUv.y * fS + fT * 0.4, fT * 0.5));
float flow = snoise(vec3(vCustomUv.x * fS * 2.0 + fT * 0.6 + warp, vCustomUv.y * fS * 2.0 - fT * 0.5, fT * 0.7));
flow = warp * 0.6 + flow * 0.4;
gl_FragColor.rgb += waterMask * flow * 0.12 * oceanFlow;
gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.01, 0.06, 0.16), waterMask * oceanDeep);
vec3 finalColor = mix(gl_FragColor.rgb, rimColor, rim);
gl_FragColor = vec4(finalColor, 1.0);
vec3 surfPos = -vViewPosition;
float terrH = dot(texture2D(map, vCustomUv).rgb, vec3(0.299, 0.587, 0.114));
vec3 sigX = dFdx(surfPos), sigY = dFdy(surfPos);
vec3 vR1 = cross(sigY, normalizedNormal), vR2 = cross(normalizedNormal, sigX);
float fDet = dot(sigX, vR1);
vec3 vGrad = sign(fDet) * (dFdx(terrH) * vR1 + dFdy(terrH) * vR2);
vec3 bumpedNormal = normalize(abs(fDet) * normalizedNormal - terrainDepth * vGrad);
vec3 shadeNormal = mix(bumpedNormal, normalizedNormal, waterMask);
vec3 cityLights = texture2D(nightBlendTexture, vCustomUv).rgb * gl_FragColor.rgb * nightLights;
vec3 viewSunDir = normalize(vec3(-0.9, 0.18, 0.4));
float ndl = dot(normalizedNormal, viewSunDir);
float dayAmt = smoothstep(-0.05, 0.35, ndl);
float relief = dot(shadeNormal, viewSunDir) - ndl;
gl_FragColor.rgb *= clamp(1.0 + relief * terrainShade * dayAmt, 0.55, 1.6);
float nightFactor  = smoothstep(0.18, -0.30, ndl);
float lightsFactor = smoothstep(0.30, -0.35, ndl);
gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.08, nightFactor);
gl_FragColor.rgb += cityLights * lightsFactor;
vec3 halfDir = normalize(viewSunDir + viewDir);
float ripple = snoise(vec3(vCustomUv * 240.0, time * 4.0));
float ndh = max(dot(normalizedNormal, halfDir) + ripple * 0.02, 0.0);
float glint = pow(ndh, 140.0);
gl_FragColor.rgb += glint * waterMask * dayAmt * oceanGlint * vec3(1.0, 0.97, 0.88);
`;

const CLOUD_FRAGMENT_INJECT = /* glsl */ `
#include <dithering_fragment>
gl_FragColor.rgb = vec3(1.0);
float cloudNoise = snoise(vec3(vCloudUv.x * noiseScale + uTime * uSpeedX + uPhase, vCloudUv.y * noiseScale - uTime * uSpeedY + uPhase, uTime * uSpeedZ + uPhase));
float cloudNdv = max(dot(normalize(vNormal), normalize(vViewPosition)), 0.0);
float cloudEdge = pow(1.0 - cloudNdv, 3.0);
float cloudMod = mix(cloudNoise, 1.0, cloudEdge);
float cloudNdl = dot(normalize(vNormal), normalize(vec3(-0.9, 0.18, 0.4)));
float cloudDay = 1.0 - smoothstep(0.30, -0.30, cloudNdl) * 0.9;
gl_FragColor.a *= cloudMod * uOpacity * cloudDay;
`;

/** Put an object (and optionally its children) exclusively on one render layer. */
function setLayer(obj, layer, recursive = true) {
  if (recursive) obj.traverse((o) => o.layers.set(layer));
  else obj.layers.set(layer);
}

export function createPlanetScene(canvas: HTMLCanvasElement, opts: { reducedMotion: boolean }) {
  const reducedMotion = !!opts?.reducedMotion;
  let disposed = false;
  let rafId = 0;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let W = window.innerWidth;
  let H = window.innerHeight;

  // ---------- renderer / scene / camera ----------
  const renderer = new THREE.WebGL1Renderer({ canvas, antialias: true });
  renderer.setPixelRatio(dpr);
  renderer.setSize(W, H, false);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 200);
  camera.position.set(0, 0, 8);
  camera.layers.enable(LAYERS.TORUS_SCENE);
  camera.layers.enable(LAYERS.BLOOM_SCENE);
  camera.layers.enable(LAYERS.ENTIRE_SCENE);
  scene.add(camera);

  const ambient = new THREE.AmbientLight(0xffffff, 1.8);
  setLayer(ambient, LAYERS.ENTIRE_SCENE);
  scene.add(ambient);
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
  dirLight.position.set(0, 10, 2);
  setLayer(dirLight, LAYERS.ENTIRE_SCENE);
  scene.add(dirLight);

  const resVec = new THREE.Vector2(W * dpr, H * dpr);

  // ---------- composers ----------
  const torusComposer = new EffectComposer(renderer);
  torusComposer.renderToScreen = false;
  torusComposer.setPixelRatio(dpr);
  torusComposer.setSize(W, H);
  torusComposer.addPass(new RenderPass(scene, camera));
  torusComposer.addPass(new ShaderPass(GammaCorrectionShader));
  torusComposer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.22, 0.2, 0));
  torusComposer.addPass(new ShaderPass(CopyShader));

  const bloomComposer = new EffectComposer(renderer);
  bloomComposer.renderToScreen = false;
  bloomComposer.setPixelRatio(dpr);
  bloomComposer.setSize(W, H);
  bloomComposer.addPass(new RenderPass(scene, camera));
  bloomComposer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.5, 0.6, 0));
  bloomComposer.addPass(new ShaderPass(GammaCorrectionShader));

  const finalComposer = new EffectComposer(renderer);
  finalComposer.setPixelRatio(dpr);
  finalComposer.setSize(W, H);
  finalComposer.addPass(new RenderPass(scene, camera));
  const finalPass = new ShaderPass(FinalPass);
  finalPass.needsSwap = true;
  finalComposer.addPass(finalPass);
  // Assigned after construction (ShaderPass clones uniforms) and refreshed per frame,
  // so the final pass always samples each composer's latest output buffer.
  finalPass.uniforms.bloomTexture.value = bloomComposer.renderTarget1.texture;
  finalPass.uniforms.torusTexture.value = torusComposer.renderTarget1.texture;

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.enabled = false; // never capture pointer / scroll
  controls.autoRotate = true;
  controls.autoRotateSpeed = CONFIG.autoRotate;
  controls.minDistance = 3.5;
  controls.maxDistance = 16;
  controls.target.set(0, 0, 0);

  // ---------- groups ----------
  const worldGroup = new THREE.Group();
  worldGroup.position.set(STOPS_X[0].v, STOPS_Y[0].v, 0);
  worldGroup.scale.setScalar(STOPS_S[0].v);
  scene.add(worldGroup);

  const planetGroup = new THREE.Group();
  planetGroup.rotation.z = CONFIG.tilt;
  worldGroup.add(planetGroup);

  const cloudGroup = new THREE.Group();
  cloudGroup.rotation.z = CONFIG.tilt;
  cloudGroup.visible = false;
  worldGroup.add(cloudGroup);

  // shared time uniforms
  const planetTime = { value: 0 };
  const cloudTime = { value: 0 };
  let starTime = 0;
  let markerTime = 0;

  // ---------- atmosphere halo ----------
  const glowMat = new THREE.ShaderMaterial({
    uniforms: { uGlow: { value: hexToVec3(CONFIG.glowColor) }, uIntensity: { value: CONFIG.glowIntensity } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uGlow; uniform float uIntensity; varying vec2 vUv;
      void main(){
        float d = length(vUv - 0.5) * 2.0;
        float a = pow(clamp(1.0 - d, 0.0, 1.0), 2.2);
        gl_FragColor = vec4(uGlow * a * uIntensity, a);
      }`,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const glowMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), glowMat);
  glowMesh.scale.setScalar(CONFIG.planetRadius * 2.3);
  glowMesh.visible = false;
  setLayer(glowMesh, LAYERS.ENTIRE_SCENE);
  worldGroup.add(glowMesh);

  // ---------- fiery atmosphere shell (back-face fresnel) ----------
  const SUN_DIR_GLSL = "normalize(vec3(-0.9, 0.18, 0.4))";
  const shellMat = new THREE.ShaderMaterial({
    uniforms: {
      uDay: { value: hexToVec3(CONFIG.shellColorDay) },
      uNight: { value: hexToVec3(CONFIG.shellColorNight) },
      uIntensity: { value: CONFIG.shellIntensity },
    },
    vertexShader: `
      varying vec3 vN; varying vec3 vV;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uDay; uniform vec3 uNight; uniform float uIntensity;
      varying vec3 vN; varying vec3 vV;
      void main(){
        vec3 n = normalize(vN);
        float t = clamp(-dot(n, normalize(vV)), 0.0, 1.0);
        float glow = smoothstep(0.0, 0.5, t);
        float sunAmt = smoothstep(-0.5, 0.7, dot(n, ${SUN_DIR_GLSL}));
        vec3 col = mix(uNight, uDay, sunAmt);
        col = mix(col, vec3(1.0, 0.95, 0.85), pow(glow, 6.0) * sunAmt * 0.6);
        float a = glow * (0.25 + 0.95 * sunAmt) * uIntensity;
        gl_FragColor = vec4(col * a, a);
      }`,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const shellMesh = new THREE.Mesh(new THREE.SphereGeometry(CONFIG.planetRadius * 1.12, 96, 96), shellMat);
  shellMesh.visible = false;
  shellMesh.renderOrder = 1;
  setLayer(shellMesh, LAYERS.ENTIRE_SCENE);
  worldGroup.add(shellMesh);

  // ---------- orbit trails with travelling satellites ----------
  const ORBITS = [
    { r: 1.38, rx: 0.32, rz: 0.42, speed: 0.26, head: 0.0 },
    { r: 1.62, rx: -0.62, rz: -0.55, speed: -0.17, head: 2.4 },
  ];
  const orbitObjs = [];
  for (const o of ORBITS) {
    const segs = 256;
    const pos = new Float32Array(segs * 3), ang = new Float32Array(segs);
    const R = CONFIG.planetRadius * o.r;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * R; pos[i * 3 + 1] = 0; pos[i * 3 + 2] = Math.sin(a) * R;
      ang[i] = a;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("angle", new THREE.BufferAttribute(ang, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uHead: { value: o.head }, uDir: { value: Math.sign(o.speed) }, uColor: { value: hexToVec3(CONFIG.orbitColor) } },
      vertexShader: `
        attribute float angle; uniform float uHead; uniform float uDir; varying float vA;
        void main(){
          float d = mod(uDir * (uHead - angle), 6.2831853);
          vA = 0.10 + 0.85 * exp(-d * 1.6);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `uniform vec3 uColor; varying float vA; void main(){ gl_FragColor = vec4(uColor * vA, vA); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const line = new THREE.LineLoop(geo, mat);
    const group = new THREE.Group();
    group.rotation.set(o.rx, 0, o.rz);
    group.add(line);

    const satGeo = new THREE.BufferGeometry();
    satGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));
    const satMat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: hexToVec3(CONFIG.satColor) }, uRes: { value: resVec } },
      vertexShader: `uniform vec2 uRes; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = max(22.0 * uRes.y / 900.0 * (7.0 / max(-mv.z, 1.0)), 4.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 uColor; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;
        float a = smoothstep(1.0, 0.0, d); a = a * a + smoothstep(0.25, 0.0, d); gl_FragColor = vec4(uColor, clamp(a, 0.0, 1.0)); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sat = new THREE.Points(satGeo, satMat);
    sat.frustumCulled = false;
    group.add(sat);
    group.traverse((c) => { c.layers.set(LAYERS.ENTIRE_SCENE); });
    sat.layers.enable(LAYERS.BLOOM_SCENE);
    group.visible = false;
    worldGroup.add(group);
    orbitObjs.push({ cfg: o, group, mat, sat, R: CONFIG.planetRadius * o.r, head: o.head });
  }

  // ---------- ambient motes ----------
  const atmoGeo = new THREE.BufferGeometry();
  {
    const n = CONFIG.atmoCount;
    const pos = new Float32Array(n * 3), size = new Float32Array(n), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = Math.random() * 2 - 1;
      pos[i * 3 + 1] = Math.random() * 2 - 1;
      pos[i * 3 + 2] = Math.random() * 2 - 1;
      size[i] = CONFIG.atmoSize * (0.4 + Math.random());
      seed[i] = Math.random();
    }
    atmoGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    atmoGeo.setAttribute("size", new THREE.BufferAttribute(size, 1));
    atmoGeo.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
  }
  const atmoMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uRes: { value: resVec }, uColor: { value: hexToVec3(CONFIG.atmoColor) } },
    vertexShader: `
      attribute float size; attribute float seed; uniform float uTime; uniform vec2 uRes;
      varying float vA;
      vec3 warp(vec3 p, float t){ float c=0.9,a=1.9,b=0.02,s=0.05; p*=2.;
        p.x+=c*sin(s*t+a*p.y)+t*b; p.y+=c*cos(s*t+a*p.x); p.y+=c*sin(s*t+a*p.z)+t*b;
        p.z+=c*cos(s*t+a*p.y); p.z+=c*sin(s*t+a*p.x)+t*b; p.x+=c*cos(s*t+a*p.z);
        return cos(p+vec3(1,2,4)); }
      void main(){
        vec3 v = position*4.0 + warp(position, uTime)*1.2;
        vec4 mv = modelViewMatrix * vec4(v, 1.0);
        float r = length(v); float farF = 1.0 - smoothstep(5.0, 6.5, r); float nearF = smoothstep(0.0, 0.5, -mv.z);
        vA = farF * nearF;
        gl_PointSize = size * uRes.y / 900.0 / -mv.z; gl_PointSize = max(gl_PointSize, 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; varying float vA;
      void main(){ vec2 p = gl_PointCoord - 0.5; float l = length(p); if (l > 0.5) discard;
        float tex = smoothstep(0.5, 0.0, l); gl_FragColor = vec4(uColor * tex, tex * vA * 0.55); }`,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  const atmoPoints = new THREE.Points(atmoGeo, atmoMat);
  atmoPoints.frustumCulled = false;
  atmoPoints.renderOrder = 5;
  setLayer(atmoPoints, LAYERS.ENTIRE_SCENE);
  atmoPoints.onBeforeRender = () => {
    const perfNow = performance.now() / 1000;
    atmoMat.uniforms.uTime.value = perfNow * CONFIG.atmoSpeed * 8;
    atmoPoints.position.copy(camera.position);
    finalPass.uniforms.iTime.value = perfNow;
  };
  scene.add(atmoPoints);

  // ---------- starfield ----------
  const starGeo = new THREE.BufferGeometry();
  {
    const n = CONFIG.starCount;
    const pos = new Float32Array(n * 3), seed = new Float32Array(n), bright = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const u = Math.random(), v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      pos[i * 3] = 90 * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = 90 * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = 90 * Math.cos(phi);
      seed[i] = Math.random() * 100;
      bright[i] = 0.35 + Math.random() * 0.65;
    }
    starGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    starGeo.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
    starGeo.setAttribute("bright", new THREE.BufferAttribute(bright, 1));
  }
  const starMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uSize: { value: CONFIG.starSize }, uFlicker: { value: CONFIG.starFlicker },
      uColor: { value: hexToVec3(CONFIG.starColor) }, uRes: { value: resVec },
    },
    vertexShader: `
      attribute float seed; attribute float bright;
      uniform float uTime; uniform float uSize; uniform float uFlicker; uniform vec2 uRes;
      varying float vTw;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float tw = 0.6 + 0.4 * sin(uTime * uFlicker + seed);
        vTw = bright * tw;
        gl_PointSize = max(uSize * uRes.y / 900.0 * (90.0 / max(-mv.z, 1.0)), 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; varying float vTw;
      void main(){
        vec2 p = gl_PointCoord - 0.5; float l = length(p); if (l > 0.5) discard;
        float core = smoothstep(0.5, 0.0, l);
        gl_FragColor = vec4(uColor, core * vTw);
      }`,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.frustumCulled = false;
  setLayer(stars, LAYERS.ENTIRE_SCENE);
  scene.add(stars);

  // ---------- loaders ----------
  const draco = new DRACOLoader();
  draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.5/");
  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(draco);
  const texLoader = new THREE.TextureLoader();
  texLoader.setCrossOrigin("anonymous");

  const disposables = [];
  let planetMesh = null;
  let markerMat = null;
  const cloudMeshes = [];
  let entryStart = -1; // seconds (clock time) when entrance begins; -1 = not yet

  function firstMesh(root) {
    let found = null;
    root.traverse((o) => { if (!found && o.isMesh) found = o; });
    return found;
  }

  // clouds
  function buildClouds(tex) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(5, 5);
    const layers = [
      { h: CONFIG.cloud1Height, o: CONFIG.cloud1Opacity, spinKey: "cloud1Spin", ry: 0.0, phase: 0.0 },
      { h: CONFIG.cloud2Height, o: CONFIG.cloud2Opacity, spinKey: "cloud2Spin", ry: 2.2, phase: 13.0 },
      { h: CONFIG.cloud3Height, o: CONFIG.cloud3Opacity, spinKey: "cloud3Spin", ry: 4.3, phase: 27.0 },
    ];
    for (const layer of layers) {
      const geo = new THREE.SphereGeometry(CONFIG.planetRadius * layer.h, 64, 64);
      const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false });
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = cloudTime;
        shader.uniforms.noiseScale = { value: 20 };
        shader.uniforms.uSpeedX = { value: 1 };
        shader.uniforms.uSpeedY = { value: 2 };
        shader.uniforms.uSpeedZ = { value: 2 };
        shader.uniforms.uOpacity = { value: layer.o };
        shader.uniforms.uPhase = { value: layer.phase };
        shader.vertexShader = "varying vec2 vCloudUv;\n" + shader.vertexShader.replace(
          "void main() {",
          "void main() {\n  vCloudUv = uv;"
        );
        shader.fragmentShader =
          "uniform float uTime; uniform float noiseScale; uniform float uSpeedX; uniform float uSpeedY; uniform float uSpeedZ; uniform float uOpacity; uniform float uPhase;\nvarying vec2 vCloudUv;\n" +
          SNOISE +
          shader.fragmentShader.replace("#include <dithering_fragment>", CLOUD_FRAGMENT_INJECT);
      };
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.y = layer.ry;
      mesh.renderOrder = 2;
      mesh.userData.spinKey = layer.spinKey;
      setLayer(mesh, LAYERS.ENTIRE_SCENE);
      cloudGroup.add(mesh);
      cloudMeshes.push(mesh);
      disposables.push(geo, mat);
    }
  }

  // land markers
  function buildMarkers(mesh) {
    const map = mesh.material.map;
    const img = map && map.image;
    if (!img) return;
    const iw = img.width, ih = img.height;
    if (!iw || !ih) return;
    const cvs = document.createElement("canvas");
    cvs.width = iw; cvs.height = ih;
    const ctx = cvs.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(img, 0, 0);
    let pixels;
    try { pixels = ctx.getImageData(0, 0, iw, ih).data; } catch { return; } // tainted canvas

    const geo = mesh.geometry;
    const posA = geo.attributes.position;
    const uvA = geo.attributes.uv;
    if (!posA || !uvA) return;
    const index = geo.index;
    const triCount = index ? index.count / 3 : posA.count / 3;
    const vi = (t, k) => (index ? index.getX(t * 3 + k) : t * 3 + k);

    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const ab = new THREE.Vector3(), ac = new THREE.Vector3();
    const cum = new Float32Array(triCount);
    let total = 0;
    for (let t = 0; t < triCount; t++) {
      a.fromBufferAttribute(posA, vi(t, 0));
      b.fromBufferAttribute(posA, vi(t, 1));
      c.fromBufferAttribute(posA, vi(t, 2));
      ab.subVectors(b, a); ac.subVectors(c, a);
      total += ab.cross(ac).length() * 0.5;
      cum[t] = total;
    }
    const pickTri = (r) => {
      let lo = 0, hi = triCount - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < r) lo = mid + 1; else hi = mid; }
      return lo;
    };

    const positions = [], seeds = [];
    const uv0 = new THREE.Vector2(), uv1 = new THREE.Vector2(), uv2 = new THREE.Vector2();
    let attempts = 0;
    while (positions.length / 3 < CONFIG.markerCount && attempts < CONFIG.markerCount * 400) {
      attempts++;
      const t = pickTri(Math.random() * total);
      let r1 = Math.random(), r2 = Math.random();
      if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
      const w0 = 1 - r1 - r2;
      const i0 = vi(t, 0), i1 = vi(t, 1), i2 = vi(t, 2);
      uv0.fromBufferAttribute(uvA, i0); uv1.fromBufferAttribute(uvA, i1); uv2.fromBufferAttribute(uvA, i2);
      let u = uv0.x * w0 + uv1.x * r1 + uv2.x * r2;
      let v = uv0.y * w0 + uv1.y * r1 + uv2.y * r2;
      u = ((u % 1) + 1) % 1; v = ((v % 1) + 1) % 1;
      const px = Math.min(iw - 1, Math.floor(u * iw));
      const py = Math.min(ih - 1, Math.floor((map.flipY ? 1 - v : v) * ih));
      const o = (py * iw + px) * 4;
      const cr = pixels[o], cg = pixels[o + 1], cb = pixels[o + 2];
      if (cb > cr + 6 && cb > cg + 6) continue; // ocean
      a.fromBufferAttribute(posA, i0); b.fromBufferAttribute(posA, i1); c.fromBufferAttribute(posA, i2);
      const p = new THREE.Vector3()
        .addScaledVector(a, w0).addScaledVector(b, r1).addScaledVector(c, r2)
        .multiplyScalar(1.012);
      positions.push(p.x, p.y, p.z);
      seeds.push(Math.random());
    }
    if (!positions.length) return;

    const mGeo = new THREE.BufferGeometry();
    mGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    mGeo.setAttribute("seed", new THREE.Float32BufferAttribute(seeds, 1));
    markerMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 }, uColor: { value: hexToVec3(CONFIG.markerColor) },
        uSize: { value: CONFIG.markerSize }, uSpeed: { value: CONFIG.markerSpeed }, uRes: { value: resVec },
      },
      vertexShader: `
        attribute float seed; uniform float uSize; uniform vec2 uRes;
        varying float vSeed; varying float vFade;
        void main(){
          vSeed = seed;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vec3 vn = normalize(normalMatrix * normalize(position));
          vec3 vd = normalize(-mv.xyz);
          vFade = smoothstep(0.15, 0.5, dot(vn, vd));
          gl_PointSize = max(uSize * uRes.y / 900.0 * (7.0 / max(-mv.z, 1.0)), 2.0);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform vec3 uColor; uniform float uTime; uniform float uSpeed;
        varying float vSeed; varying float vFade;
        void main(){
          if (vFade <= 0.001) discard;
          vec2 p = gl_PointCoord - 0.5;
          float d = length(p) * 2.0;
          if (d > 1.0) discard;
          float core = smoothstep(0.30, 0.0, d) * 1.2;
          float ph = fract(uTime * uSpeed + vSeed);
          float ring = smoothstep(0.07, 0.0, abs(d - ph)) * (1.0 - ph);
          gl_FragColor = vec4(uColor, clamp(core + ring, 0.0, 1.0) * vFade);
        }`,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const markers = new THREE.Points(mGeo, markerMat);
    markers.frustumCulled = false;
    markers.renderOrder = 3;
    markers.layers.set(LAYERS.ENTIRE_SCENE);
    markers.layers.enable(LAYERS.BLOOM_SCENE); // golden pings also feed the bloom composer
    mesh.add(markers);
    disposables.push(mGeo, markerMat);
  }

  // planet
  function loadPlanet() {
    gltfLoader.load(
      PLANET_LIGHTS_GLB,
      (lightsGltf) => {
        if (disposed) return;
        const lightsMesh = firstMesh(lightsGltf.scene);
        const nightTex = lightsMesh && lightsMesh.material ? lightsMesh.material.map : null;
        gltfLoader.load(
          PLANET_GLB,
          (gltf) => {
            if (disposed) return;
            const mesh = firstMesh(gltf.scene);
            if (!mesh) return;
            mesh.removeFromParent();
            mesh.geometry.computeBoundingSphere();
            const r = mesh.geometry.boundingSphere.radius || 1;
            mesh.position.set(0, 0, 0);
            mesh.scale.setScalar(CONFIG.planetRadius / r);

            const mat = mesh.material.clone();
            mat.metalness = 0;
            mat.roughness = 1;
            mat.envMapIntensity = 0;
            mat.onBeforeCompile = (shader) => {
              shader.uniforms.time = planetTime;
              shader.uniforms.noiseScale = { value: 30 };
              shader.uniforms.speedX = { value: 1.5 };
              shader.uniforms.speedY = { value: 2.0 };
              shader.uniforms.speedZ = { value: 2.5 };
              shader.uniforms.rimColor = { value: new THREE.Color(CONFIG.rimColor) };
              shader.uniforms.rimPower = { value: CONFIG.rimPower };
              shader.uniforms.nightBlendTexture = { value: nightTex };
              shader.uniforms.nightLights = { value: nightTex ? CONFIG.nightLights : 0 };
              shader.uniforms.terrainDepth = { value: CONFIG.terrainDepth };
              shader.uniforms.terrainShade = { value: CONFIG.terrainShade };
              shader.uniforms.oceanGlint = { value: CONFIG.oceanGlint };
              shader.uniforms.oceanDeep = { value: CONFIG.oceanDeep };
              shader.uniforms.oceanFlow = { value: CONFIG.oceanFlow };
              shader.uniforms.oceanFlowSpeed = { value: CONFIG.oceanFlowSpeed };
              shader.uniforms.oceanFlowScale = { value: CONFIG.oceanFlowScale };
              shader.vertexShader = "varying vec2 vCustomUv;\n" + shader.vertexShader.replace(
                "void main() {",
                "void main() {\n  vCustomUv = uv;"
              );
              shader.fragmentShader =
                [
                  "uniform float time; uniform float noiseScale; uniform float speedX; uniform float speedY; uniform float speedZ;",
                  "uniform vec3 rimColor; uniform float rimPower; uniform sampler2D nightBlendTexture; uniform float nightLights;",
                  "uniform float terrainDepth; uniform float terrainShade; uniform float oceanGlint; uniform float oceanDeep;",
                  "uniform float oceanFlow; uniform float oceanFlowSpeed; uniform float oceanFlowScale;",
                  "varying vec2 vCustomUv;",
                ].join("\n") +
                "\n" + SNOISE +
                shader.fragmentShader.replace("#include <dithering_fragment>", PLANET_FRAGMENT_INJECT);
            };
            mesh.material = mat;
            setLayer(mesh, LAYERS.ENTIRE_SCENE);
            planetGroup.add(mesh);
            planetMesh = mesh;
            disposables.push(mat);

            try { buildMarkers(mesh); } catch (e) { console.warn("[planet] marker sampling skipped", e); }

            cloudGroup.visible = true;
            glowMesh.visible = true;
            shellMesh.visible = true;
            orbitObjs.forEach((o) => (o.group.visible = true));
            entryStart = reducedMotion ? -2 : clock.getElapsedTime();
          },
          undefined,
          (err) => console.warn("[planet] failed to load planet.glb", err)
        );
      },
      undefined,
      (err) => console.warn("[planet] failed to load planet-lights.glb", err)
    );
  }

  texLoader.load(
    PLANET_CLOUDS_PNG,
    (tex) => { if (!disposed) { buildClouds(tex); disposables.push(tex); } },
    undefined,
    (err) => console.warn("[planet] failed to load clouds", err)
  );
  loadPlanet();

  // ---------- scroll choreography ----------
  let curP = 0, curX = STOPS_X[0].v, curY = STOPS_Y[0].v, curS = STOPS_S[0].v;
  let spinPhase = 0;
  const clock = new THREE.Clock();

  function scrollProgress() {
    const doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - window.innerHeight);
    return clamp(window.scrollY / max, 0, 1);
  }
  // start at the right place if the page loads mid-scroll
  curP = scrollProgress();
  curX = sample(STOPS_X, curP) * clamp(window.innerWidth / 1200, 0.5, 1);
  curY = sample(STOPS_Y, curP);
  curS = sample(STOPS_S, curP);

  function onResize() {
    W = window.innerWidth;
    H = window.innerHeight;
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    renderer.setSize(W, H, false);
    for (const comp of [torusComposer, bloomComposer, finalComposer]) {
      comp.setPixelRatio(dpr);
      comp.setSize(W, H);
    }
    resVec.set(W * dpr, H * dpr);
  }
  window.addEventListener("resize", onResize);

  function frame() {
    if (disposed) return;
    rafId = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    planetTime.value += dt / 12;
    cloudTime.value += dt / 20;
    starTime += dt;
    markerTime += dt;
    starMat.uniforms.uTime.value = starTime;
    if (markerMat) markerMat.uniforms.uTime.value = markerTime;

    // scroll-driven targets
    const pTarget = scrollProgress();
    curP += (pTarget - curP) * Math.min(1, dt * 4.5);
    const sideScale = clamp(window.innerWidth / 1200, 0.5, 1);
    const k = Math.min(1, dt * 3.2);
    curX += (sample(STOPS_X, curP) * sideScale - curX) * k;
    curY += (sample(STOPS_Y, curP) - curY) * k;
    curS += (sample(STOPS_S, curP) - curS) * k;

    // one-time float-up entrance
    let entryK = 0;
    if (entryStart === -1) {
      entryK = 1; // parked off-screen until loaded
    } else if (entryStart >= 0) {
      const t = clamp((elapsed - entryStart) / ENTRY_DUR, 0, 1);
      entryK = Math.pow(1 - t, 3);
      if (t >= 1) entryStart = -2;
    }

    worldGroup.position.set(curX + ENTRY_START_X * entryK, curY + ENTRY_START_Y * entryK, 0);
    worldGroup.scale.setScalar(curS);

    spinPhase += dt * CONFIG.spin;
    planetGroup.rotation.y = CONFIG.initRotation + spinPhase + curP * Math.PI * 1.6;
    cloudGroup.rotation.y = planetGroup.rotation.y;
    for (const m of cloudMeshes) m.rotation.y += dt * CONFIG[m.userData.spinKey];

    for (const o of orbitObjs) {
      o.head = (o.head + dt * o.cfg.speed + Math.PI * 2) % (Math.PI * 2);
      o.mat.uniforms.uHead.value = o.head;
      o.sat.position.set(Math.cos(o.head) * o.R, 0, Math.sin(o.head) * o.R);
    }
    glowMesh.quaternion.copy(camera.quaternion);
    controls.update();

    camera.layers.set(LAYERS.TORUS_SCENE);
    torusComposer.render();
    camera.layers.set(LAYERS.BLOOM_SCENE);
    bloomComposer.render();
    finalPass.uniforms.torusTexture.value = torusComposer.readBuffer.texture;
    finalPass.uniforms.bloomTexture.value = bloomComposer.readBuffer.texture;
    camera.layers.set(LAYERS.ENTIRE_SCENE);
    finalComposer.render();
  }
  rafId = requestAnimationFrame(frame);

  // ---------- teardown ----------
  return function dispose() {
    disposed = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener("resize", onResize);
    controls.dispose();
    draco.dispose();
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      }
    });
    disposables.forEach((d) => d && d.dispose && d.dispose());
    for (const comp of [torusComposer, bloomComposer, finalComposer]) {
      comp.renderTarget1?.dispose();
      comp.renderTarget2?.dispose();
      comp.passes?.forEach((p) => p.dispose && p.dispose());
    }
    renderer.dispose();
  };
}
