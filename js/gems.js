// Faceted stones and the diamond shader.
// Every cut is the same 57-ish facet brilliant, reshaped in plan (round, pear, marquise, oval).
// The table faces +Y, the girdle has radius 1, the pear and marquise point along +X.
import * as THREE from '../vendor/three.js';

const SHAPES = {
  round: (x, z) => [x, z],
  oval: (x, z) => [x, z * 0.72],
  marquise: (x, z) => [x, z * 0.46 * Math.pow(Math.max(0, 1 - x * x), 0.55)],
  pear: (x, z) => {
    if (x <= 0) return [x * 0.66, z * 0.66];
    return [x, z * 0.66 * Math.pow(1 - x, 0.85)];
  }
};

const cache = new Map();

export function cutGeometry(cut = 'round') {
  if (cache.has(cut)) return cache.get(cut);
  const shape = SHAPES[cut] || SHAPES.round;
  const g = 0.018; // half girdle
  const hc = 0.3; // crown height
  const hp = 0.86; // pavilion depth
  const ring = (n, r, y, off = 0) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + off;
      const [x, z] = shape(Math.cos(a) * r, Math.sin(a) * r);
      out.push(new THREE.Vector3(x, y, z));
    }
    return out;
  };
  const T = ring(8, 0.56, hc + g);
  const M = ring(8, 0.8, g + hc * 0.42, Math.PI / 8);
  const Gt = ring(16, 1, g);
  const Gb = ring(16, 1, -g);
  const P = ring(8, 0.42, -g - hp * 0.52);
  const top = new THREE.Vector3(...shape(0, 0)).setY(hc + g);
  const C = new THREE.Vector3(...shape(0, 0)).setY(-g - hp);
  // centre the table on the shape's centroid for pears
  const cx = cut === 'pear' ? 0.06 : 0;
  top.x += cx;
  C.x += cx;

  const tris = [];
  const w = (i, n) => ((i % n) + n) % n;
  for (let k = 0; k < 8; k++) {
    const k1 = w(k + 1, 8);
    tris.push([top, T[k], T[k1]]); // table
    tris.push([T[k], T[k1], M[k]]); // star
    // bezel kite: table vertex down to girdle
    tris.push([T[k1], M[k], Gt[w(2 * k + 2, 16)]]);
    tris.push([T[k1], Gt[w(2 * k + 2, 16)], M[k1]]);
    // upper girdle
    tris.push([M[k], Gt[w(2 * k + 1, 16)], Gt[w(2 * k + 2, 16)]]);
    tris.push([M[k], Gt[w(2 * k, 16)], Gt[w(2 * k + 1, 16)]]);
    // lower girdle and pavilion mains
    tris.push([Gb[w(2 * k - 1, 16)], Gb[w(2 * k, 16)], P[k]]);
    tris.push([Gb[w(2 * k, 16)], Gb[w(2 * k + 1, 16)], P[k]]);
    tris.push([P[k], Gb[w(2 * k + 1, 16)], P[k1]]);
    tris.push([P[k], P[k1], C]);
  }
  for (let j = 0; j < 16; j++) {
    const j1 = w(j + 1, 16);
    tris.push([Gt[j], Gb[j], Gb[j1]]);
    tris.push([Gt[j], Gb[j1], Gt[j1]]);
  }
  const pos = [];
  const centre = new THREE.Vector3(cx, 0, 0);
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const n = new THREE.Vector3();
  const mid = new THREE.Vector3();
  for (const [a, b, c] of tris) {
    e1.subVectors(b, a);
    e2.subVectors(c, a);
    n.crossVectors(e1, e2);
    mid.copy(a).add(b).add(c).multiplyScalar(1 / 3).sub(centre);
    const flip = n.dot(mid) < 0;
    const order = flip ? [a, c, b] : [a, b, c];
    for (const v of order) pos.push(v.x, v.y, v.z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  cache.set(cut, geo);
  return geo;
}

// Where prongs sit on the girdle for each cut, in stone space.
export function prongPoints(cut) {
  const shape = SHAPES[cut] || SHAPES.round;
  const angles =
    cut === 'marquise' || cut === 'pear'
      ? [0, Math.PI, Math.PI * 0.62, -Math.PI * 0.62]
      : [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];
  if (cut === 'pear') angles.splice(2, 2, Math.PI * 0.7, -Math.PI * 0.7);
  return angles.map((a) => {
    const [x, z] = shape(Math.cos(a) * 1.04, Math.sin(a) * 1.04);
    return new THREE.Vector3(x, 0.08, z);
  });
}

const vert = /* glsl */ `
  varying vec3 vWP;
  varying vec3 vWN;
  varying vec3 vON;
  varying vec3 vUp;
  varying vec3 vOP;
  void main() {
    vOP = position;
    mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
      m = m * instanceMatrix;
    #endif
    vec4 wp = m * vec4(position, 1.0);
    vWP = wp.xyz;
    mat3 nm = mat3(m);
    vWN = normalize(nm * normal);
    vON = normal;
    vUp = normalize(nm * vec3(0.0, 1.0, 0.0));
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const frag = /* glsl */ `
  uniform samplerCube uEnv;
  uniform mat3 uEnvRot;
  uniform vec3 uTint;
  uniform float uBody;
  uniform float uGain;
  uniform float uContrast;
  uniform float uFire;
  varying vec3 vWP;
  varying vec3 vWN;
  varying vec3 vON;
  varying vec3 vUp;
  varying vec3 vOP;

  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  vec3 env(vec3 d) { return textureCube(uEnv, uEnvRot * d).rgb; }

  // A brilliant sends back light that arrives from around the viewer, broken up
  // by the facets: each facet picks its own direction, each colour bends a little apart.
  vec3 bounce(vec3 V, vec3 N, vec3 up, vec3 jit, float spread) {
    vec3 d = normalize(V * 0.9 + up * 0.5 + jit * 1.35);
    return normalize(d + N * spread);
  }

  void main() {
    vec3 N = normalize(vWN);
    vec3 V = normalize(cameraPosition - vWP);
    vec3 I = -V;
    vec3 up = normalize(vUp);
    float cosT = clamp(dot(N, V), 0.0, 1.0);
    float F = 0.17 + 0.83 * pow(1.0 - cosT, 5.0);
    vec3 refl = env(reflect(I, N));
    vec3 body = vec3(0.0);
    for (int k = 0; k < 3; k++) {
      float o = float(k) * 3.17;
      // the pavilion seen through the table: a ring of mirrored segments
      float seg = floor((atan(vOP.z, vOP.x) / 6.2832 + 0.5) * 16.0);
      float ring = floor(length(vOP.xz) * 3.2);
      vec3 cell = vON + vec3(seg, ring, 0.0) * 0.311 + o;
      vec3 jit = vec3(hash(cell), hash(cell + 1.37), hash(cell + 2.71)) - 0.5;
      vec3 w = env(bounce(V, N, up, jit, 0.0));
      vec3 lo = env(bounce(V, N, up, jit, -0.05));
      vec3 hi = env(bounce(V, N, up, jit, 0.06));
      body += w + uFire * 0.3 * max(vec3(lo.r - w.r, 0.0, hi.b - w.b), 0.0);
    }
    body /= 3.0;
    // coloured stones absorb most of what is not their colour
    body = mix(body, body * uTint * uTint * 1.3 + uTint * 0.015, uBody);
    vec3 c = body * (1.0 - F) + refl * F;
    c = pow(max(c, 0.0), vec3(uContrast)) * uGain;
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const STONES = {
  clear: { label: 'Clear crystal', tint: [1, 1, 1], body: 0 },
  emerald: { label: 'Emerald', tint: [0.08, 0.62, 0.3], body: 1 },
  sapphire: { label: 'Sapphire', tint: [0.1, 0.22, 0.85], body: 1 },
  ruby: { label: 'Ruby', tint: [0.85, 0.06, 0.16], body: 1 },
  blush: { label: 'Blush', tint: [1, 0.52, 0.62], body: 0.75 },
  aqua: { label: 'Aquamarine', tint: [0.45, 0.85, 0.95], body: 0.7 }
};

export function gemMaterial(envCube, stone = 'clear') {
  const s = STONES[stone] || STONES.clear;
  return new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      uEnv: { value: envCube },
      uEnvRot: { value: new THREE.Matrix3() },
      uTint: { value: new THREE.Color(...s.tint) },
      uBody: { value: s.body },
      uGain: { value: 1.15 },
      uContrast: { value: 1.6 },
      uFire: { value: 0.6 }
    }
  });
}

// Four-point star glints, drawn as points over the brightest stones.
const flareVert = /* glsl */ `
  attribute float aSize;
  attribute float aGlow;
  attribute float aSpin;
  varying float vGlow;
  varying float vSpin;
  uniform float uScale;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * aGlow * uScale / -mv.z;
    vGlow = aGlow;
    vSpin = aSpin;
  }
`;
const flareFrag = /* glsl */ `
  uniform vec3 uColor;
  varying float vGlow;
  varying float vSpin;
  void main() {
    if (vGlow < 0.01) discard;
    vec2 p = gl_PointCoord - 0.5;
    float c = cos(vSpin), s = sin(vSpin);
    p = mat2(c, -s, s, c) * p;
    vec2 a = abs(p) * 2.0;
    float ray = exp(-a.x * 60.0) * pow(max(0.0, 1.0 - a.y), 3.0) + exp(-a.y * 60.0) * pow(max(0.0, 1.0 - a.x), 3.0);
    vec2 d = abs(mat2(0.7071, -0.7071, 0.7071, 0.7071) * p) * 2.0;
    float diag = 0.35 * (exp(-d.x * 80.0) * pow(max(0.0, 1.0 - d.y * 1.6), 4.0) + exp(-d.y * 80.0) * pow(max(0.0, 1.0 - d.x * 1.6), 4.0));
    float core = exp(-dot(a, a) * 40.0);
    float v = (ray + diag + core * 1.4) * vGlow;
    gl_FragColor = vec4(uColor * v, 1.0);
  }
`;

export function flareMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: flareVert,
    fragmentShader: flareFrag,
    uniforms: { uScale: { value: 260 }, uColor: { value: new THREE.Color(1, 0.97, 0.92) } },
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });
}
