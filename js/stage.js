// One WebGL stage: renderer, a lighting studio baked into an environment, a velvet
// backdrop, bloom, star glints, and a camera you can turn by dragging.
import * as THREE from '../vendor/three.js';
import { gemMaterial, flareMaterial } from './gems.js';
import { buildCrown, METALS } from './crown.js';

// Light presets: each is a studio of glowing panels the stones reflect.
// [azimuth deg, elevation deg, width, height, intensity, [r,g,b]]
export const LIGHTS = {
  atelier: {
    label: 'Atelier',
    note: 'Soft north light on imperial purple, the way the house photographs.',
    base: [0.03, 0.015, 0.04],
    exposure: 1.0,
    velvet: { deep: [0.07, 0.02, 0.1], sheen: [0.26, 0.1, 0.34] },
    panels: [
      [-40, 38, 3.2, 2.4, 9, [1, 0.97, 0.93]],
      [55, 20, 1.6, 3.6, 4, [0.95, 0.97, 1]],
      [0, 80, 6, 0.5, 12, [1, 1, 1]],
      [-120, 10, 0.4, 6, 8, [1, 1, 1]],
      [125, 12, 0.4, 6, 8, [1, 1, 1]],
      [180, 30, 3, 1, 4, [1, 0.95, 0.9]],
      [0, 12, 2.6, 1.6, 5, [1, 0.98, 0.95]],
      [12, 48, 1.4, 1.4, 9, [1, 1, 1]],
      ...Array.from({ length: 18 }, (_, i) => [i * 20 - 170, 12 + (i % 4) * 16, 0.22, 1.2, 22, [1, 0.99, 0.96]])
    ]
  },
  ballroom: {
    label: 'Ballroom',
    note: 'Chandeliers over crimson, warm and close. Every stone throws a spark.',
    base: [0.05, 0.02, 0.012],
    exposure: 1.3,
    velvet: { deep: [0.17, 0.01, 0.025], sheen: [0.55, 0.08, 0.1] },
    panels: [
      [0, 75, 8, 8, 0.6, [1, 0.75, 0.45]],
      [-30, 30, 2.4, 1.6, 4, [1, 0.82, 0.6]],
      [0, 12, 3, 1.8, 7, [1, 0.88, 0.7]],
      [40, 45, 1.2, 1.2, 8, [1, 0.9, 0.75]],
      ...Array.from({ length: 46 }, (_, i) => {
        const a = (i * 137.5) % 360 - 180;
        const e = 18 + ((i * 53) % 60);
        return [a, e, 0.3, 0.3, 22, [1, 0.82, 0.56]];
      }),
      [-60, 10, 3, 6, 1.2, [1, 0.6, 0.35]]
    ]
  },
  garden: {
    label: 'Garden',
    note: 'Open sky on lapis blue. Clear stones read cool and white.',
    base: [0.05, 0.06, 0.07],
    exposure: 0.85,
    velvet: { deep: [0.02, 0.04, 0.14], sheen: [0.16, 0.26, 0.6] },
    panels: [
      [0, 70, 22, 22, 0.7, [0.72, 0.84, 1]],
      [-35, 55, 2, 2, 20, [1, 0.97, 0.9]],
      [0, 14, 2.6, 1.6, 4, [0.95, 0.98, 1]],
      [0, -40, 22, 12, 0.35, [0.45, 0.55, 0.35]],
      [140, 15, 8, 4, 1.4, [0.85, 0.9, 1]],
      [-140, 15, 8, 4, 1.2, [0.85, 0.9, 1]],
      ...Array.from({ length: 10 }, (_, i) => [i * 36 - 180, 8, 0.6, 3, 7, [1, 1, 1]])
    ]
  },
  candle: {
    label: 'Candlelight',
    note: 'A table of candles. Low, gold, and close to the face.',
    base: [0.006, 0.003, 0.002],
    exposure: 1.3,
    velvet: { deep: [0.1, 0.01, 0.05], sheen: [0.42, 0.1, 0.18] },
    panels: [
      ...Array.from({ length: 16 }, (_, i) => [i * 23 - 175, 4 + (i % 4) * 7, 0.26, 0.6, 22, [1, 0.62, 0.28]]),
      [-30, 25, 5, 4, 1.2, [1, 0.55, 0.25]],
      [0, 10, 3.2, 1.8, 7, [1, 0.72, 0.42]],
      [20, 40, 1.2, 1.2, 7, [1, 0.75, 0.45]]
    ]
  }
};

const velvetVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }
`;
const velvetFrag = /* glsl */ `
  uniform vec3 uDeep;
  uniform vec3 uSheen;
  uniform float uAspect;
  uniform vec2 uShift;
  uniform float uLight;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
  float drape(vec2 p) {
    float x = p.x * 2.6 + fbm(p * vec2(0.7, 0.45) + 3.1) * 2.6 + p.y * 0.45 * sin(p.x * 0.7);
    return sin(x) * 0.6 + sin(x * 2.17 + 1.3) * 0.22 + fbm(p * vec2(2.0, 1.2)) * 0.25;
  }
  void main() {
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0) * 2.0 + uShift;
    float e = 0.006;
    float h = drape(p);
    vec3 n = normalize(vec3(-(drape(p + vec2(e, 0.0)) - h) / e * 0.22, -(drape(p + vec2(0.0, e)) - h) / e * 0.22, 1.0));
    vec3 L = normalize(vec3(-0.45, 0.55, 0.7));
    float dif = max(dot(n, L), 0.0);
    float sheen = pow(1.0 - n.z, 1.4);
    vec2 q = (vUv - vec2(0.5, 0.55)) * vec2(uAspect, 1.0);
    float pool = exp(-dot(q, q) * 3.0);
    vec3 col = uDeep * (0.12 + 1.1 * dif * dif) + uSheen * sheen * 1.3;
    col *= (0.18 + 0.75 * pool) * uLight;
    col *= 0.96 + 0.04 * hash(floor(gl_FragCoord.xy));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const deg = Math.PI / 180;

export function createStage(host, opts = {}) {
  const o = {
    interactive: false,
    swing: 0.55,
    distance: 4.2,
    target: 0,
    light: 'atelier',
    reduce: false,
    bloom: true,
    ...opts
  };
  const canvas = document.createElement('canvas');
  canvas.className = 'stage__canvas';
  host.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);

  // studio baked into a cube for the stones and a PMREM for the metal
  const studio = new THREE.Scene();
  const cubeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: false });
  const cubeCam = new THREE.CubeCamera(0.1, 50, cubeRT);
  const pmrem = new THREE.PMREMGenerator(renderer);
  let pmremRT = null;
  const panelGeo = new THREE.PlaneGeometry(1, 1);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: 0x000000 }));
  studio.add(shell);

  const gems = new Map();
  const metals = new Map();
  const ctx = {
    gem(stone) {
      if (!gems.has(stone)) gems.set(stone, gemMaterial(cubeRT.texture, stone));
      return gems.get(stone);
    },
    metal(key) {
      if (!metals.has(key)) {
        const m = METALS[key] || METALS.gold;
        metals.set(key, new THREE.MeshStandardMaterial({ color: m.color, metalness: 1, roughness: m.rough, envMapIntensity: 1.25 }));
      }
      return metals.get(key);
    },
    engraved(key, tex) {
      const m = METALS[key] || METALS.gold;
      const mat = new THREE.MeshStandardMaterial({ color: m.color, metalness: 1, roughness: 0.32, map: tex, bumpMap: tex, bumpScale: 2.5, side: THREE.DoubleSide, envMapIntensity: 1.1 });
      mat.userData.own = true;
      return mat;
    },
    beadGeo: new THREE.SphereGeometry(1, 10, 8)
  };

  // velvet backdrop
  const velvet = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      vertexShader: velvetVert,
      fragmentShader: velvetFrag,
      uniforms: {
        uDeep: { value: new THREE.Color() },
        uSheen: { value: new THREE.Color() },
        uAspect: { value: 1 },
        uShift: { value: new THREE.Vector2() },
        uLight: { value: 1 }
      },
      depthWrite: false
    })
  );
  velvet.frustumCulled = false;
  velvet.renderOrder = -10;
  scene.add(velvet);

  // glints
  const flareGeo = new THREE.BufferGeometry();
  const flares = new THREE.Points(flareGeo, flareMaterial());
  flares.frustumCulled = false;
  flares.renderOrder = 10;
  scene.add(flares);

  const pivot = new THREE.Group();
  scene.add(pivot);

  // post
  const size = new THREE.Vector2(1, 1);
  const composer = new THREE.EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new THREE.RenderPass(scene, camera));
  const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), 0.12, 0.2, 3.2);
  if (o.bloom) composer.addPass(bloom);
  composer.addPass(new THREE.OutputPass());

  let crown = null;
  let keyDirs = [];
  let lightKey = o.light;
  let envYaw = 0;
  let envPitch = 0;
  let envYawT = 0;
  let envPitchT = 0;
  const envRot = new THREE.Matrix3();

  function setLight(key) {
    const L = LIGHTS[key] || LIGHTS.atelier;
    lightKey = key in LIGHTS ? key : 'atelier';
    for (let i = studio.children.length - 1; i >= 0; i--) {
      const c = studio.children[i];
      if (c !== shell) {
        studio.remove(c);
        c.material.dispose();
      }
    }
    shell.material.color.setRGB(...L.base);
    keyDirs = [];
    L.panels.forEach(([az, el, w, h, k, col]) => {
      const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(col[0] * k, col[1] * k, col[2] * k), side: THREE.DoubleSide });
      const m = new THREE.Mesh(panelGeo, mat);
      const dir = new THREE.Vector3(Math.sin(az * deg) * Math.cos(el * deg), Math.sin(el * deg), Math.cos(az * deg) * Math.cos(el * deg));
      m.position.copy(dir).multiplyScalar(12);
      m.scale.set(w, h, 1);
      m.lookAt(0, 0, 0);
      studio.add(m);
      keyDirs.push({ dir, k: k * Math.sqrt(w * h) });
    });
    keyDirs.sort((a, b) => b.k - a.k);
    keyDirs = keyDirs.slice(0, 6);
    const top = keyDirs[0].k;
    keyDirs.forEach((d) => (d.k = Math.min(1, d.k / top)));
    cubeCam.update(renderer, studio);
    if (pmremRT) pmremRT.dispose();
    pmremRT = pmrem.fromScene(studio, 0.015);
    scene.environment = pmremRT.texture;
    renderer.toneMappingExposure = L.exposure;
    paintVelvet();
    needs = true;
  }

  let dark = true;
  function paintVelvet() {
    const L = LIGHTS[lightKey];
    const u = velvet.material.uniforms;
    if (dark) {
      u.uDeep.value.setRGB(...L.velvet.deep);
      u.uSheen.value.setRGB(...L.velvet.sheen);
      u.uLight.value = 1;
    } else {
      u.uDeep.value.setRGB(0.62, 0.52, 0.46);
      u.uSheen.value.setRGB(0.5, 0.42, 0.38);
      u.uLight.value = 1.05;
    }
  }

  function setCrown(config) {
    if (crown) {
      pivot.remove(crown.group);
      crown.group.traverse((ob) => ob.material?.userData?.own && ob.material.dispose());
      crown.dispose();
    }
    crown = buildCrown(config, ctx);
    pivot.add(crown.group);
    const n = crown.flares.length;
    flareGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    flareGeo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(crown.flares.map((f) => f.size * 4.5)), 1));
    flareGeo.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n), 1));
    flareGeo.setAttribute('aSpin', new THREE.BufferAttribute(new Float32Array(crown.flares.map((f) => (f.seed - 0.5) * 0.5)), 1));
    frame();
    needs = true;
    return crown;
  }

  // camera orbit
  let yaw = 0;
  let pitch = 0.18;
  let yawT = 0;
  let pitchT = 0.18;
  let dist = o.distance;
  let distT = o.distance;
  let vel = 0;
  let dragging = false;
  let touched = false;
  const base = { yaw: 0, pitch: 0.18 };

  // o.shift(w, h) -> { x, y, band? }: move the crown off centre (fractions of the view, +x right, +y up).
  // band (optional): the share of the view height the crown may fill, centred on y. When the width
  // is what limits the crown, it sits on the band's foot instead of floating in its middle.
  function shift() {
    return o.shift ? o.shift(size.x, size.y) : { x: 0, y: 0 };
  }
  let eff = { x: 0, y: 0 };
  function applyShift() {
    if (!crown) eff = shift();
    if (eff.x || eff.y) camera.setViewOffset(size.x, size.y, -eff.x * size.x, eff.y * size.y, size.x, size.y);
    else camera.clearViewOffset();
  }

  function frame() {
    // fit the crown in view whatever its height and the aspect
    if (!crown) return;
    const aspect = size.x / size.y;
    const sh = shift();
    const t = Math.tan((camera.fov * deg) / 2);
    const band = sh.band || 1 - 2 * Math.abs(sh.y);
    const vh = t * band;
    const hh = t * aspect * (1 - 2 * Math.abs(sh.x));
    const w = (o.fitWidth || 2.6) / 2;
    const h = (crown.height * 1.25 + 0.35) / 2;
    const byW = w / hh;
    const byH = h / vh;
    let y = sh.y;
    if (sh.band && byW > byH) y -= (band - (band * byH) / byW) / 2;
    eff = { x: sh.x, y };
    applyShift();
    distT = Math.max(byW, byH) * (o.margin || 1.12) + 1;
  }

  const v3 = new THREE.Vector3();
  const v4 = new THREE.Vector3();
  const v5 = new THREE.Vector3();
  function updateFlares(t) {
    if (!crown) return;
    const pos = flareGeo.attributes.position;
    const glow = flareGeo.attributes.aGlow;
    if (!pos) return;
    const mw = crown.group.matrixWorld;
    const nm = new THREE.Matrix3().getNormalMatrix(mw);
    crown.flares.forEach((f, i) => {
      v3.copy(f.pos).applyMatrix4(mw);
      pos.setXYZ(i, v3.x, v3.y, v3.z);
      v4.copy(camera.position).sub(v3).normalize();
      v5.copy(f.normal).applyMatrix3(nm).normalize();
      // facets scatter the reflection; jitter by the stone's seed
      v5.x += Math.sin(f.seed * 91.0) * 0.45;
      v5.y += Math.cos(f.seed * 57.0) * 0.45;
      v5.normalize();
      const r = v4.clone().negate().reflect(v5);
      let g = 0;
      for (const kd of keyDirs) {
        const d = kd.dir.clone().applyMatrix3(envRot);
        const c = Math.max(0, r.dot(d));
        g += Math.pow(c, 400) * kd.k;
      }
      const tw = 0.75 + 0.25 * Math.sin(t * 2.3 + f.seed * 40);
      glow.setX(i, Math.min(1, g * 1.4 * tw));
    });
    pos.needsUpdate = true;
    glow.needsUpdate = true;
  }

  // input
  const pointer = { x: 0, y: 0, id: null, lastX: 0 };
  function onMove(e) {
    const r = host.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    envYawT = nx * 0.9;
    envPitchT = ny * 0.35;
    if (dragging && e.pointerId === pointer.id) {
      const dx = e.clientX - pointer.lastX;
      pointer.lastX = e.clientX;
      yawT += dx * 0.008;
      vel = dx * 0.008;
      const dy = e.movementY || 0;
      pitchT = Math.min(0.75, Math.max(-0.25, pitchT + dy * 0.004));
    }
    needs = true;
  }
  host.addEventListener('pointermove', onMove);
  if (o.interactive) {
    host.addEventListener('pointerdown', (e) => {
      dragging = true;
      touched = true;
      pointer.id = e.pointerId;
      pointer.lastX = e.clientX;
      host.setPointerCapture(e.pointerId);
      host.classList.add('is-dragging');
    });
    const up = (e) => {
      if (e.pointerId !== pointer.id) return;
      dragging = false;
      host.classList.remove('is-dragging');
    };
    host.addEventListener('pointerup', up);
    host.addEventListener('pointercancel', up);
    host.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') yawT -= 0.3;
      else if (e.key === 'ArrowRight') yawT += 0.3;
      else if (e.key === 'ArrowUp') pitchT = Math.min(0.75, pitchT + 0.1);
      else if (e.key === 'ArrowDown') pitchT = Math.max(-0.25, pitchT - 0.1);
      else return;
      touched = true;
      e.preventDefault();
      needs = true;
    });
  }

  function view(name) {
    touched = true;
    const turns = Math.round(yawT / (Math.PI * 2)) * Math.PI * 2;
    if (name === 'front') {
      yawT = turns;
      pitchT = 0.18;
    } else if (name === 'profile') {
      yawT = turns + Math.PI * 0.45;
      pitchT = 0.12;
    } else if (name === 'top') {
      yawT = turns;
      pitchT = 0.72;
    } else if (name === 'inside') {
      yawT = turns + Math.PI;
      pitchT = 0.42;
    }
    needs = true;
  }

  function resize() {
    const r = host.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width));
    const h = Math.max(1, Math.round(r.height));
    if (w === size.x && h === size.y) return;
    size.set(w, h);
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.resolution.set(w / 2, h / 2);
    camera.aspect = w / h;
    applyShift();
    camera.updateProjectionMatrix();
    velvet.material.uniforms.uAspect.value = w / h;
    frame();
    needs = true;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  let visible = false;
  let running = false;
  let needs = true;
  let last = performance.now();
  let t = 0;
  const io = new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible) loop();
  });
  io.observe(host);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) loop();
  });

  function step(dt) {
    t += dt;
    if (!o.reduce && !dragging) {
      if (!touched) {
        yawT = base.yaw + Math.sin(t * 0.22) * o.swing;
      } else {
        yawT += vel;
        vel *= 0.92;
      }
    }
    const k = 1 - Math.pow(0.0015, dt);
    yaw += (yawT - yaw) * k;
    pitch += (pitchT - pitch) * k;
    dist += (distT - dist) * k;
    envYaw += (envYawT - envYaw) * k * 0.6;
    envPitch += (envPitchT - envPitch) * k * 0.6;

    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist + o.target, Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(0, o.target, 0);
    velvet.material.uniforms.uShift.value.set(-yaw * 0.15, pitch * 0.1);

    const e = new THREE.Euler(envPitch, envYaw + yaw * 0.35, 0, 'YXZ');
    const m4 = new THREE.Matrix4().makeRotationFromEuler(e);
    envRot.setFromMatrix4(m4);
    gems.forEach((g) => g.uniforms.uEnvRot.value.copy(envRot));
    scene.environmentRotation.copy(e);
    if (crown) crown.group.updateMatrixWorld(true);
    updateFlares(t);
  }

  function loop() {
    if (running) return;
    running = true;
    last = performance.now();
    const tick = (now) => {
      if (!visible || document.hidden) {
        running = false;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      step(dt);
      composer.render();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // A still for saving or for the mirror. transparent: no velvet, no bloom.
  function snapshot({ width = 1600, height = 1200, transparent = false, angle = null } = {}) {
    const prev = { w: size.x, h: size.y, yaw, pitch };
    if (angle !== null) {
      yaw = angle.yaw;
      pitch = angle.pitch;
    }
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    camera.clearViewOffset();
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const d = dist;
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d + o.target, Math.cos(yaw) * Math.cos(pitch) * d);
    camera.lookAt(0, o.target, 0);
    let url;
    if (transparent) {
      velvet.visible = false;
      flares.visible = false;
      renderer.setClearColor(0x000000, 0);
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      url = canvas.toDataURL('image/png');
      velvet.visible = true;
      flares.visible = true;
    } else {
      composer.setSize(width, height);
      composer.render();
      url = canvas.toDataURL('image/jpeg', 0.92);
    }
    yaw = prev.yaw;
    pitch = prev.pitch;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    size.set(0, 0);
    resize();
    return url;
  }

  setLight(o.light);

  return {
    renderer,
    setCrown,
    // re-measure the layout (after fonts load, say) without a resize
    reframe() {
      frame();
      needs = true;
    },
    setLight,
    view,
    snapshot,
    setTheme(isDark) {
      dark = isDark;
      paintVelvet();
    },
    get crown() {
      return crown;
    },
    get light() {
      return lightKey;
    },
    render() {
      step(0.016);
      composer.render();
    }
  };
}
