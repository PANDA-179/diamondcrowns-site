import * as THREE from './three.module.js';

const TAU = Math.PI * 2;

function easeOutCubic(x) {
  return 1 - Math.pow(1 - x, 3);
}

function smoothstep(x) {
  return x * x * (3 - 2 * x);
}

function clamp(x, a = 0, b = 1) {
  return Math.min(b, Math.max(a, x));
}

function rand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function envTexture(renderer, dark) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const scene = new THREE.Scene();

  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  if (dark) {
    g.addColorStop(0, '#f3e6d4');
    g.addColorStop(0.42, '#6d5a52');
    g.addColorStop(0.72, '#2a0f16');
    g.addColorStop(1, '#080304');
  } else {
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, '#d9cbbd');
    g.addColorStop(0.75, '#9d8478');
    g.addColorStop(1, '#4a3339');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(12, 32, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide })
  );
  scene.add(dome);

  const panel = (w, h, color, pos, look) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
    );
    m.position.set(pos[0], pos[1], pos[2]);
    m.lookAt(look[0], look[1], look[2]);
    scene.add(m);
  };

  panel(8, 3.6, new THREE.Color(2.9, 2.7, 2.4), [0, 6.5, 1.5], [0, 0, 0]);
  panel(1.8, 7, new THREE.Color(2.3, 1.75, 1.2), [6.5, 2, 3.5], [0, 0, 0]);
  panel(1.6, 7, new THREE.Color(1.1, 0.5, 0.55), [-6.5, 1.5, -2.5], [0, 0, 0]);
  panel(5, 1.6, new THREE.Color(1.3, 1.15, 1.0), [0, -3.4, 4], [0, 0, 0]);
  panel(4, 4, new THREE.Color(1.5, 1.4, 1.5), [0, 1.5, 7], [0, 0, 0]);
  panel(2.4, 2.4, new THREE.Color(0.8, 0.9, 1.2), [-4, 3, 5], [0, 0, 0]);

  const rt = pmrem.fromScene(scene, 0.04);
  pmrem.dispose();
  tex.dispose();
  return rt.texture;
}

function buildCrown(quality) {
  const hi = quality > 0.5;
  const rng = rand(hi ? 7311 : 1949);
  const group = new THREE.Group();
  const R = 1;
  const gems = [];

  const bandRows = hi ? 4 : 3;
  const bandCount = hi ? 124 : 72;
  const swagGems = hi ? 30 : 16;
  const peaks = 8;

  /* round brilliant: table, crown, girdle, pavilion */
  const gemGeo = (() => {
    const seg = 12;
    const girdle = 1, table = 0.56, crownH = 0.36, pavH = 1.12;
    const ring = (r, y, off) => {
      const a = [];
      for (let i = 0; i < seg; i += 1) {
        const t = (i / seg) * TAU + off;
        a.push(new THREE.Vector3(Math.cos(t) * r, y, Math.sin(t) * r));
      }
      return a;
    };
    const T = ring(table, crownH, Math.PI / seg);
    const G = ring(girdle, 0, 0);
    const Gm = ring(girdle * 0.9, -0.07, Math.PI / seg);
    const apex = new THREE.Vector3(0, -pavH, 0);
    const pos = [];
    const tri = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    const top = new THREE.Vector3(0, crownH, 0);
    for (let i = 0; i < seg; i += 1) {
      const j = (i + 1) % seg;
      tri(top, T[i], T[j]);
      tri(T[i], G[i], G[j]);
      tri(T[i], G[j], T[j]);
      tri(G[i], Gm[i], Gm[j]);
      tri(G[i], Gm[j], G[j]);
      tri(Gm[i], apex, Gm[j]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  })();
  const crystal = new THREE.MeshPhysicalMaterial({
    color: 0x33343c,
    metalness: 0,
    roughness: 0.02,
    envMapIntensity: 5.4,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    iridescence: 0.45,
    iridescenceIOR: 2.0,
    ior: 2.4,
    reflectivity: 1,
    specularIntensity: 1,
    flatShading: true,
    side: THREE.DoubleSide
  });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xa8803f,
    metalness: 1,
    roughness: 0.32,
    envMapIntensity: 1.35,
    side: THREE.DoubleSide
  });
  const velvet = new THREE.MeshStandardMaterial({
    color: 0x140609,
    metalness: 0,
    roughness: 0.95
  });

  const up = new THREE.Vector3(0, 1, 0);
  const push = (pos, scale, outward) => {
    const q = new THREE.Quaternion();
    if (outward) {
      q.setFromUnitVectors(up, outward.clone().normalize());
      q.multiply(new THREE.Quaternion().setFromAxisAngle(up, rng() * TAU));
    } else {
      q.setFromEuler(new THREE.Euler(rng() * TAU, rng() * TAU, rng() * TAU));
    }
    gems.push({ pos: pos.clone(), scale: scale.clone(), quat: q });
  };

  /* band */
  const bandH = 0.085;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(R, R, bandH, 96, 1, true), gold);
  group.add(band);

  const inner = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.006, R - 0.006, bandH, 72, 1, true), velvet);
  group.add(inner);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R - 0.008, 64), velvet);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -bandH / 2 + 0.004;
  group.add(floor);

  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128; shCanvas.height = 128;
  const shCtx = shCanvas.getContext('2d');
  const shGrad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  shGrad.addColorStop(0, 'rgba(0,0,0,0.6)');
  shGrad.addColorStop(0.5, 'rgba(0,0,0,0.26)');
  shGrad.addColorStop(1, 'rgba(0,0,0,0)');
  shCtx.fillStyle = shGrad; shCtx.fillRect(0, 0, 128, 128);
  const shadowTex = new THREE.CanvasTexture(shCanvas);
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 2.1),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.5 })
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = -bandH / 2 - 0.015;
  group.add(contact);

  [-0.043, 0.043].forEach((y) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.006, 6, 96), gold);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = y;
    group.add(rim);
  });

  for (let row = 0; row < bandRows; row += 1) {
    const y = -0.03 + (row / Math.max(1, bandRows - 1)) * 0.06;
    for (let i = 0; i < bandCount; i += 1) {
      const a = ((i + (row % 2) * 0.5) / bandCount) * TAU;
      const outward = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
      const s = 0.019 + rng() * 0.003;
      const pos = outward.clone().multiplyScalar(R + 0.012);
      pos.y = y + (rng() - 0.5) * 0.006;
      push(pos, new THREE.Vector3(s, s, s * 0.62), outward);
    }
  }

  /* peaks, sprigs, swags */
  const peakTop = 0.74;
  for (let p = 0; p < peaks; p += 1) {
    const a = (p / peaks) * TAU;
    const dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    const tan = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));

    const spike = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, peakTop - 0.05, 5), gold);
    spike.position.set(dir.x * R, (peakTop + 0.07) / 2, dir.z * R);
    group.add(spike);

    /* stacked marquise stones up the peak */
    const steps = 5;
    for (let k = 0; k < steps; k += 1) {
      const t = k / (steps - 1);
      const y = 0.09 + t * (peakTop - 0.14);
      const s = 0.04 - t * 0.014;
      push(
        new THREE.Vector3(dir.x * R, y, dir.z * R),
        new THREE.Vector3(s * 0.9, s * 2.4, s * 0.55),
        up
      );
    }
    push(new THREE.Vector3(dir.x * R, peakTop + 0.055, dir.z * R), new THREE.Vector3(0.017, 0.05, 0.017), up);
    [-1, 1].forEach((side) => {
      const off = tan.clone().multiplyScalar(side * 0.028);
      push(
        new THREE.Vector3(dir.x * R + off.x, peakTop + 0.012, dir.z * R + off.z),
        new THREE.Vector3(0.014, 0.026, 0.014),
        up
      );
    });

    /* small stones clustered at the base of the peak */
    [-1, 1].forEach((side) => {
      for (let k = 0; k < 3; k += 1) {
        const off = tan.clone().multiplyScalar(side * (0.03 + k * 0.028));
        const pos = new THREE.Vector3(dir.x * R, 0.1 + k * 0.035, dir.z * R).add(off);
        push(pos, new THREE.Vector3(0.015, 0.02, 0.011), up);
      }
    });

    /* outer swag */
    const a2 = ((p + 1) / peaks) * TAU;
    const am = (a + a2) / 2;
    const start = new THREE.Vector3(Math.sin(a) * R, peakTop - 0.12, Math.cos(a) * R);
    const mid = new THREE.Vector3(Math.sin(am) * R * 1.03, 0.42, Math.cos(am) * R * 1.03);
    const end = new THREE.Vector3(Math.sin(a2) * R, peakTop - 0.12, Math.cos(a2) * R);
    const curve = new THREE.CatmullRomCurve3([start, mid, end]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.004, 5, false), gold));

    for (let k = 0; k < swagGems; k += 1) {
      const t = (k + 0.5) / swagGems;
      const pt = curve.getPoint(t);
      const s = 0.0135 + Math.sin(t * Math.PI) * 0.006;
      push(pt, new THREE.Vector3(s, s * 1.25, s * 0.8), new THREE.Vector3(pt.x, 0.4, pt.z));
    }

    /* marquise drop under the swag */
    push(new THREE.Vector3(mid.x * 1.0, 0.3, mid.z * 1.0), new THREE.Vector3(0.022, 0.06, 0.022), up);
    push(new THREE.Vector3(mid.x * 1.0, 0.235, mid.z * 1.0), new THREE.Vector3(0.01, 0.016, 0.01), up);
  }

  /* instanced gems */
  const mesh = new THREE.InstancedMesh(gemGeo, crystal, gems.length);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  group.add(mesh);

  const dummy = new THREE.Object3D();
  gems.forEach((g, i) => {
    const outward = new THREE.Vector3(g.pos.x, g.pos.y * 0.35, g.pos.z).normalize();
    const dist = 2.2 + rng() * 3.2;
    g.start = g.pos.clone().add(outward.multiplyScalar(dist));
    g.start.y += (rng() - 0.5) * 2.0;
    g.delay = rng() * 0.42;
    g.swirl = (rng() - 0.5) * 2.6;
    g.startQuat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(rng() * TAU, rng() * TAU, rng() * TAU)
    );
    dummy.position.copy(g.pos);
    dummy.quaternion.copy(g.quat);
    dummy.scale.copy(g.scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;

  const tint = new THREE.Color();
  gems.forEach((g, i) => {
    const t = rng();
    tint.setHSL(0.6, 0.06 + t * 0.1, 0.82 + t * 0.1);
    mesh.setColorAt(i, tint);
  });
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  /* sparkles */
  const sparkPositions = [];
  const sparkPhase = [];
  const sparkSize = [];
  gems.forEach((g, i) => {
    if (i % 6 !== 0) return;
    sparkPositions.push(g.pos.x, g.pos.y, g.pos.z);
    sparkPhase.push(rng());
    sparkSize.push(0.45 + rng() * 0.85);
  });
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(sparkPositions, 3));
  sparkGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(sparkPhase, 1));
  sparkGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(sparkSize, 1));

  const sparkMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: 13 },
      uColor: { value: new THREE.Color(0xfff3dc) },
      uOpacity: { value: 0.42 }
    },
    vertexShader: `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      uniform float uSize;
      varying float vTw;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vTw = 0.3 + 0.7 * pow(0.5 + 0.5 * sin(uTime * 1.7 + aPhase * 6.2831), 2.0);
        gl_PointSize = aSize * uSize * vTw * (1.0 / max(0.2, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vTw;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d);
        float a = smoothstep(0.5, 0.0, r);
        a = pow(a, 2.6);
        float streak = smoothstep(0.055, 0.0, abs(d.x)) * smoothstep(0.48, 0.0, abs(d.y)) * 0.55;
        gl_FragColor = vec4(uColor, (a + streak) * vTw * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.frustumCulled = false;
  group.add(sparks);

  return { group, mesh, gems, sparks, sparkMat, crystal, gold, dummy, band, R };
}

function makeStage(el, mode, quality) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality > 0.5 ? 1.5 : 1.25));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.setClearAlpha(0);
  renderer.domElement.style.position = 'absolute';
  renderer.domElement.style.inset = '0';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  camera.position.set(0, 0.42, 3.05);
  const target = new THREE.Vector3(0, 0.28, 0);

  const crown = buildCrown(quality);
  crown.group.position.y = 0.02;
  crown.crystal.transparent = true;
  crown.gold.transparent = true;
  scene.add(crown.group);

  /* the companions the chosen crown hangs among */
  const rig = new THREE.Group();
  scene.add(rig);
  const others = [];
  if (mode === 'hanging') {
    crown.group.scale.setScalar(0.40);
    crown.group.position.set(0, 0.42, 0);
    const spots = quality > 0.5
      ? [[-0.62, 0.52, -0.3], [0.62, 0.66, -0.45], [-0.44, -0.34, 0.3], [0.52, -0.46, 0.22], [0.02, 0.92, -0.9]]
      : [[-0.6, 0.5, -0.3], [0.6, 0.62, -0.45], [-0.42, -0.32, 0.3], [0.5, -0.44, 0.22]];
    spots.forEach((sp, i) => {
      const c = buildCrown(0.1);
      const cheap = new THREE.MeshStandardMaterial({
        color: 0x3a3b44,
        metalness: 0,
        roughness: 0.06,
        envMapIntensity: 5.2,
        side: THREE.DoubleSide,
        flatShading: true,
        transparent: true
      });
      c.mesh.material = cheap;
      c.crystal = cheap;
      c.sparks.visible = false;
      c.gold.transparent = true;
      c.group.scale.setScalar(0.34 + (i % 3) * 0.03);
      c.group.position.set(sp[0], sp[1], sp[2]);
      c.group.rotation.y = i * 0.85;
      scene.add(c.group);
      others.push({
        c,
        n: { x: sp[0], y: sp[1], z: sp[2] },
        seed: i * 1.7,
        dir: sp[0] >= 0 ? 1 : -1
      });
    });
  }

  const key = new THREE.DirectionalLight(0xfff1de, 2.2);
  key.position.set(2.4, 3.4, 2.2);
  scene.add(key);

  const rim = new THREE.PointLight(0xffd3a0, 40, 14, 2);
  rim.position.set(-2.2, 1.2, -1.8);
  scene.add(rim);

  const under = new THREE.PointLight(0xff9d8a, 9, 8, 2);
  under.position.set(1.6, -1.4, 1.2);
  scene.add(under);

  const fill = new THREE.DirectionalLight(0xdfe8ff, 1.1);
  fill.position.set(-2.8, 1.6, 2.6);
  scene.add(fill);

  const spark = new THREE.PointLight(0xffffff, 26, 9, 2);
  spark.position.set(1.1, 2.2, 1.9);
  scene.add(spark);

  scene.add(new THREE.AmbientLight(0xfff0e0, 0.14));

  fill.userData.base = 1.1;
  spark.userData.base = 26;
  key.userData.base = 2.2;
  rim.userData.base = 40;
  under.userData.base = 9;

  const state = {
    el,
    mode,
    renderer,
    scene,
    camera,
    target,
    crown,
    rig,
    others,
    dummy: crown.dummy,
    mesh: crown.mesh,
    visible: false,
    progress: 0,
    progressTarget: 0,
    drag: 0,
    dragTarget: 0,
    pointerLean: new THREE.Vector2(),
    pointerTarget: new THREE.Vector2(),
    dragging: false,
    lastX: 0,
    velocity: 0,
    assembled: mode === 'hero'
  };

  /* pointer */
  el.style.pointerEvents = 'auto';
  el.style.cursor = 'grab';
  el.addEventListener('pointerdown', (e) => {
    state.dragging = true;
    state.lastX = e.clientX;
    el.classList.add('is-dragging');
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    const rect = el.getBoundingClientRect();
    state.pointerTarget.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      ((e.clientY - rect.top) / rect.height) * 2 - 1
    );
    if (state.dragging) {
      const dx = e.clientX - state.lastX;
      state.lastX = e.clientX;
      state.velocity = dx * 0.006;
      state.dragTarget += state.velocity;
    }
  });
  const endDrag = (e) => {
    state.dragging = false;
    el.classList.remove('is-dragging');
    if (e && el.hasPointerCapture && el.hasPointerCapture(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
  };
  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);
  el.addEventListener('pointerleave', () => {
    state.pointerTarget.set(0, 0);
  });

  const resize = () => {
    const rect = el.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    const halfH = Math.tan((camera.fov * Math.PI) / 360);
    const halfW = halfH * aspect;
    const fit = Math.max(1.1 / halfW, 0.52 / halfH);
    state.fitZ = fit;
    state.fitY = 0.28;
    camera.position.z = fit;
    camera.position.y = -0.02;
    camera.updateProjectionMatrix();
    crown.sparkMat.uniforms.uSize.value = 22 * renderer.getPixelRatio() * (w < 700 ? 1.15 : 1);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(el);

  return state;
}

function assembleCrown(crown, p) {
  const { dummy, mesh } = crown;
  for (let i = 0; i < crown.gems.length; i += 1) {
    const g = crown.gems[i];
    const local = clamp((p - g.delay) / (1 - g.delay));
    const e = easeOutCubic(local);
    const swirl = (1 - e) * g.swirl;
    const cos = Math.cos(swirl);
    const sin = Math.sin(swirl);
    const sx = g.start.x;
    const sz = g.start.z;
    dummy.position.set(
      (sx * cos - sz * sin) * (1 - e) + g.pos.x * e,
      g.start.y * (1 - e) + g.pos.y * e,
      (sx * sin + sz * cos) * (1 - e) + g.pos.z * e
    );
    dummy.quaternion.copy(g.startQuat).slerp(g.quat, e);
    const s = 0.12 + 0.88 * e;
    dummy.scale.set(g.scale.x * s, g.scale.y * s, g.scale.z * s);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  crown.sparkMat.uniforms.uTime.value = performance.now() * 0.001;
  crown.sparkMat.uniforms.uOpacity.value = crown.sparkBase === undefined ? 0.42 : crown.sparkBase * (0.35 + 0.65 * p);
}

function applyAssembly(state, p) {
  assembleCrown(state.crown, p);
}

export function start({ views, reduce }) {
  const quality = window.innerWidth < 760 ? 0.4 : 1;
  const stages = [];

  views.forEach((el) => {
    const view = el.dataset.view;
    const mode = view === 'hanging' ? 'hanging' : view === 'crown' ? 'act' : 'hero';
    try {
      const stage = makeStage(el, mode, quality);
      if (mode !== 'hero') stage.section = el.closest('section');
      stages.push(stage);
    } catch (err) {
      document.body.classList.add('no-3d');
    }
  });

  const setDark = (stage, dark) => {
    const env = envTexture(stage.renderer, dark);
    if (stage.scene.environment) stage.scene.environment.dispose();
    stage.scene.environment = env;
    stage.scene.traverse((obj) => {
      if (obj.isDirectionalLight) {
        obj.color.set(dark ? 0xfff1de : 0xfff8f0);
        obj.intensity = dark ? 3.0 : 2.2;
      } else if (obj.isPointLight) {
        obj.intensity = dark ? obj.userData.base : obj.userData.base * 0.45;
      }
    });
    stage.sparkBase = dark ? 0.95 : 0.5;
    stage.crown.sparkMat.uniforms.uOpacity.value = stage.sparkBase;
  };

  const dark0 = true; /* the crown always sits on velvet, in both themes */
  stages.forEach((s) => {
    s.sparkBase = 0.9;
    s.setDark = (dark) => setDark(s, dark);
    setDark(s, dark0);
  });

  if (!stages.length) {
    document.body.classList.add('no-3d');
    return;
  }

  /* visibility */
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const stage = stages.find((s) => s.el === entry.target);
        if (stage) stage.visible = entry.isIntersecting;
      });
    },
    { rootMargin: '120px 0px 120px 0px', threshold: 0 }
  );
  stages.forEach((s) => io.observe(s.el));

  document.addEventListener('dc:theme', (event) => {
    const dark = true;
    stages.forEach((s) => s.setDark(dark));
  });

  const measure = () => {
    stages.forEach((s) => {
      if (!s.section) return;
      s.sectionStart = s.section.offsetTop;
      s.span = Math.max(1, s.section.offsetHeight - window.innerHeight);
    });
  };
  measure();
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  window.setTimeout(measure, 600);

  let last = performance.now();
  let running = true;
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    last = performance.now();
  });

  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (running) {
      stages.forEach((stage) => {
        if (!stage.visible) return;
        update(stage, now * 0.001, dt, reduce);
        stage.renderer.render(stage.scene, stage.camera);
      });
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  function update(stage, time, dt, reduced) {
    const { crown, camera, target } = stage;

    /* pointer lean and drag easing */
    stage.pointerLean.lerp(stage.pointerTarget, Math.min(1, dt * 3));
    if (!stage.dragging) {
      stage.dragTarget += stage.velocity;
      stage.velocity *= Math.pow(0.92, dt * 60);
    }
    stage.drag += (stage.dragTarget - stage.drag) * Math.min(1, dt * 8);

    let p = 1;
    if (stage.section) {
      const scrolled = window.scrollY - (stage.sectionStart || 0);
      stage.progressTarget = clamp(scrolled / (stage.span || 1));
      stage.progress += (stage.progressTarget - stage.progress) * (reduced ? 1 : Math.min(1, dt * 11));
      p = stage.progress;
    }

    if (stage.mode === 'hanging') {
      if (!stage.assembledOnce) {
        assembleCrown(crown, 1);
        stage.others.forEach((o) => assembleCrown(o.c, 1));
        stage.assembledOnce = true;
      }

      const down = smoothstep(clamp(p / 0.32));
      const close = smoothstep(clamp((p - 0.28) / 0.26));
      const grow = smoothstep(clamp((p - 0.54) / 0.20));
      const gone = smoothstep(clamp((p - 0.73) / 0.10));

      /* the chosen crown: descends out of the group, comes close, grows, leaves */
      const portrait = camera.aspect < 0.95;
      const scale = 0.40 + down * 0.22 + close * 0.38;
      const f = (portrait ? 0.21 : 0.13) + down * (portrait ? 0.24 : 0.20) + close * (portrait ? 0.26 : 0.36) + grow * (portrait ? 0.08 : 0.16);
      const z = (1.15 * scale) / (0.268 * Math.max(0.3, camera.aspect) * f) + gone * 0.9;
      const unitH = 0.268 * z;
      const unitW = unitH * camera.aspect;

      const startX = portrait ? 0 : unitW * 0.34;
      const startY = portrait ? unitH * 0.78 : 0.42;
      const y = startY - down * (startY - (portrait ? 0.12 - unitH * 0.10 : 0.10));
      const x = startX * (1 - down);

      crown.group.position.set(x, y + (1 - down) * Math.sin(time * 0.6) * 0.014, 0);
      crown.group.scale.setScalar(scale);
      crown.group.rotation.y = -0.65 + p * 1.5 + stage.drag * 0.5 + stage.pointerLean.x * 0.12;
      crown.group.rotation.x = 0.05 - down * 0.03;

      camera.position.set(x * 0.30, y * 0.52 + 0.08, z);
      target.set(x * 0.70, y * 0.86 + (portrait ? unitH * 0.11 * down : 0), 0);

      /* companions: spread across the frame, then drift away and dim */
      const offX = portrait ? 0 : unitW * 0.36;
      const offY = portrait ? unitH * 0.78 : 0.04;
      const spreadX = unitW * (portrait ? 0.52 : 0.40);
      const spreadY = unitH * (portrait ? 0.30 : 0.45);
      stage.others.forEach((o, i) => {
        const k = smoothstep(clamp((p - 0.02 - i * 0.012) / 0.26));
        const drift = portrait ? 0.8 : 1.25;
        o.c.group.position.set(
          offX + o.n.x * spreadX * (1 + k * 0.5) + o.dir * k * drift * 0.3,
          offY + o.n.y * spreadY * (1 + k * 0.35) + k * drift * 0.35,
          o.n.z * 0.8 - k * 1.8
        );
        o.c.group.rotation.y = o.seed + time * 0.11 * (i % 2 ? 1 : -1);
        o.c.group.rotation.z = Math.sin(time * 0.45 + o.seed) * 0.04 * (1 - k);
        const op = 1 - k;
        o.c.group.visible = op > 0.02;
        o.c.crystal.opacity = op;
        o.c.gold.opacity = op;
        o.c.sparkMat.uniforms.uOpacity.value = 0;
        o.c.sparkMat.uniforms.uTime.value = time;
      });

      const vis = 1 - gone;
      crown.group.visible = vis > 0.02;
      crown.crystal.opacity = vis;
      crown.gold.opacity = vis;
      crown.sparkMat.uniforms.uOpacity.value = stage.sparkBase * vis;
      crown.sparkMat.uniforms.uTime.value = time;

      const sec = stage.section;
      if (sec) {
        sec.dataset.dbg = p.toFixed(3) + ' z' + z.toFixed(2) + ' y' + y.toFixed(2) + ' op' + vis.toFixed(2) + ' sc' + scale.toFixed(2) + ' asp' + camera.aspect.toFixed(2);
        sec.style.setProperty('--copy', clamp(1 - p / 0.16).toFixed(3));
        sec.style.setProperty('--reveal', clamp((p - 0.76) / 0.09).toFixed(3));
        sec.classList.toggle('is-reveal', p > 0.80);
        sec.classList.toggle('is-copy-off', p > 0.15);
      }
    } else if (stage.mode === 'act') {
      applyAssembly(stage, smoothstep(clamp(p * 1.15)));
      crown.group.rotation.y = -0.85 + p * 1.15 + stage.drag * 0.6;
      crown.group.rotation.x = 0.06 - p * 0.1;
      crown.group.position.y = 0.02 + p * 0.05;
      camera.position.z = stage.fitZ * (1.02 - p * 0.16);
      camera.position.y = -0.02 + p * 0.62;
      camera.position.x = Math.sin(p * Math.PI) * 0.42;
      target.set(0, 0.38 + p * 0.03, 0);
    } else {
      if (!stage.assembledOnce) {
        applyAssembly(stage, 1);
        stage.assembledOnce = true;
      }
      crown.sparkMat.uniforms.uTime.value = time;
      if (!reduced) {
        crown.group.rotation.y = time * 0.13 + stage.drag * 0.8 + stage.pointerLean.x * 0.18;
      } else {
        crown.group.rotation.y = 0.35;
      }
      crown.group.rotation.x = 0.05 + stage.pointerLean.y * 0.08;
      crown.group.position.y = 0.02 + Math.sin(time * 0.7) * (reduced ? 0 : 0.012);
      camera.position.z = stage.fitZ;
      camera.position.y = -0.02;
      camera.position.x = 0;
      target.set(0, 0.36, 0);
    }

    crown.sparkMat.uniforms.uTime.value = time;
    camera.lookAt(target);
  }
}
