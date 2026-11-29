// The parametric crown. A config goes in, a Three.js group comes out, built from
// faceted stones (instanced), gold or silver wire (tubes), prongs and an engraved band.
import * as THREE from '../vendor/three.js';
import { cutGeometry, prongPoints, gemMaterial, STONES } from './gems.js';

export const METALS = {
  gold: { label: 'Gold tone', color: 0xe9c27e, rough: 0.2 },
  silver: { label: 'Silver tone', color: 0xe4e6ea, rough: 0.16 },
  rose: { label: 'Rose gold tone', color: 0xeab097, rough: 0.2 }
};

export const MOTIFS = {
  swag: 'Scalloped swags',
  starburst: 'Starburst rays',
  cluster: 'Dome cluster',
  spire: 'Gothic spires'
};

export const FORMS = { tiara: 'Tiara', crown: 'Full crown' };
export const CUTS = { pear: 'Pear', marquise: 'Marquise', oval: 'Oval' };

export const DEFAULTS = {
  form: 'tiara',
  motif: 'swag',
  metal: 'gold',
  accent: 'clear',
  cut: 'pear',
  height: 6,
  engraving: ''
};

const R = 1; // band radius; 1 unit is about 9 cm on a head
const BAND = 0.085;
const UP = new THREE.Vector3(0, 1, 0);

function rand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const radial = (phi) => new THREE.Vector3(Math.sin(phi), 0, Math.cos(phi));
const onBand = (phi, y, r = R) => new THREE.Vector3(Math.sin(phi) * r, y, Math.cos(phi) * r);

class Builder {
  constructor() {
    this.stones = [];
    this.wires = [];
    this.beads = [];
  }
  // face: where the table looks. point: where a pear or marquise tip points.
  stone(cut, color, pos, face, point, size) {
    const Y = face.clone().normalize();
    const X = point.clone().sub(Y.clone().multiplyScalar(point.dot(Y))).normalize();
    const Z = new THREE.Vector3().crossVectors(X, Y);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const q = new THREE.Quaternion().setFromRotationMatrix(m);
    this.stones.push({ cut, color, pos: pos.clone(), q, size });
  }
  wire(points, radius = 0.008) {
    if (points.length > 1) this.wires.push({ points, radius });
  }
  bead(pos, size) {
    this.beads.push({ pos: pos.clone(), size });
  }
}

function profile(cfg, phi, span) {
  if (cfg.form === 'crown') return 1;
  const t = Math.min(1, Math.abs(phi) / span);
  return 0.34 + 0.66 * Math.pow(Math.cos(t * Math.PI * 0.5), 1.25);
}

function band(b, cfg, a0, a1) {
  const steps = Math.max(24, Math.round((a1 - a0) * 40));
  for (const y of [0.006, BAND - 0.006]) {
    const pts = [];
    for (let i = 0; i <= steps; i++) pts.push(onBand(a0 + ((a1 - a0) * i) / steps, y));
    b.wire(pts, 0.014);
  }
  const n = Math.round(((a1 - a0) * R) / 0.07);
  for (let i = 0; i <= n; i++) {
    const phi = a0 + ((a1 - a0) * i) / n;
    const f = radial(phi);
    b.stone('round', 'clear', onBand(phi, BAND / 2, R + 0.012), f, UP, 0.031);
  }
}

function spread(cfg, count) {
  // angles for posts: a tiara spans its arc end to end, a crown goes round
  const out = [];
  if (cfg.form === 'crown') {
    for (let i = 0; i < count; i++) out.push((i / count) * Math.PI * 2);
  } else {
    for (let i = 0; i < count; i++) out.push(-cfg.span + (2 * cfg.span * i) / (count - 1));
  }
  return out;
}

function swag(b, cfg) {
  const posts = spread(cfg, cfg.form === 'crown' ? 14 : 9);
  const H = cfg.h;
  const tops = posts.map((phi) => H * profile(cfg, phi, cfg.span));
  const pairs = posts.map((phi, i) => [i, (i + 1) % posts.length]).slice(0, cfg.form === 'crown' ? posts.length : posts.length - 1);
  posts.forEach((phi, i) => {
    const h = tops[i];
    const f = radial(phi);
    b.wire([onBand(phi, BAND), onBand(phi, h)], 0.009);
    const n = Math.max(2, Math.floor((h - BAND) / 0.075));
    for (let k = 0; k < n; k++) {
      const y = BAND + 0.04 + (k / n) * (h - BAND - 0.06);
      b.stone('round', 'clear', onBand(phi, y, R + 0.016), f, UP, 0.036 - k * 0.0015);
    }
    const tipCut = cfg.cut === 'oval' ? 'pear' : cfg.cut;
    b.stone(tipCut, cfg.accent, onBand(phi, h + 0.05, R + 0.02), f.clone().add(UP.clone().multiplyScalar(0.25)), UP, 0.075);
  });
  pairs.forEach(([i, j]) => {
    let a = posts[i];
    let c = posts[j];
    if (c < a) c += Math.PI * 2;
    for (const [lift, sag, size] of [
      [0.88, 0.34, 0.026],
      [0.55, 0.2, 0.022]
    ]) {
      const ya = tops[i] * lift;
      const yc = tops[j] * lift;
      const low = Math.max(BAND + 0.03, Math.min(ya, yc) - (tops[i] + tops[j]) * 0.5 * sag);
      const pts = [];
      const steps = 22;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const phi = a + (c - a) * t;
        const line = ya + (yc - ya) * t;
        const y = line - (line - low) * Math.sin(t * Math.PI);
        pts.push(onBand(phi, y, R + 0.01));
      }
      b.wire(pts, 0.006);
      const count = Math.max(4, Math.round(((c - a) * R * 1.3) / 0.05));
      for (let s = 1; s < count; s++) {
        const t = s / count;
        const phi = a + (c - a) * t;
        const line = ya + (yc - ya) * t;
        const y = line - (line - low) * Math.sin(t * Math.PI);
        b.stone('round', 'clear', onBand(phi, y, R + 0.022), radial(phi), UP, size);
      }
      if (lift > 0.8) {
        const mid = (a + c) / 2;
        const y = (ya + yc) / 2 - ((ya + yc) / 2 - low);
        b.wire([onBand(mid, y, R + 0.02), onBand(mid, y - 0.04, R + 0.03)], 0.004);
        b.stone(cfg.cut, cfg.accent === 'clear' ? 'clear' : cfg.accent, onBand(mid, y - 0.1, R + 0.035), radial(mid), UP.clone().negate(), 0.06);
      }
    }
  });
}

function starburst(b, cfg, rnd) {
  const n = cfg.form === 'crown' ? 40 : 27;
  const rays = spread(cfg, n);
  rays.forEach((phi, i) => {
    const p = profile(cfg, phi, cfg.span);
    const len = cfg.h * p * (i % 2 ? 0.62 : 1) * (0.93 + rnd() * 0.07);
    const f = radial(phi);
    b.wire([onBand(phi, BAND), onBand(phi, BAND + len)], 0.005);
    b.stone(cfg.cut === 'oval' ? 'marquise' : cfg.cut, 'clear', onBand(phi, BAND + len + 0.045, R + 0.008), f, UP, 0.058);
    if (i % 2 === 0) b.stone('round', 'clear', onBand(phi, BAND + len * 0.55, R + 0.012), f, UP, 0.022);
  });
  const bursts = cfg.form === 'crown' ? [0, 1.26, 2.51, 3.77, 5.03].map((a) => [a, 0.86, 1]) : [[0, 0.98, 1.15], [-0.78, 0.8, 0.85], [0.78, 0.8, 0.85]];
  bursts.forEach(([phi, hk, sk]) => {
    const p = profile(cfg, phi, cfg.span);
    const cy = BAND + cfg.h * p * hk * 0.72;
    const centre = onBand(phi, cy, R + 0.05);
    const f = radial(phi);
    const t = new THREE.Vector3(Math.cos(phi), 0, -Math.sin(phi));
    b.wire([onBand(phi, BAND), centre], 0.008);
    b.stone('round', cfg.accent, centre, f, UP, 0.062 * sk);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const dir = UP.clone().multiplyScalar(Math.cos(a)).add(t.clone().multiplyScalar(Math.sin(a)));
      const r = 0.13 * sk;
      const pos = centre.clone().add(dir.clone().multiplyScalar(r));
      b.stone('marquise', 'clear', pos, f, dir, 0.058 * sk);
      const a2 = a + Math.PI / 8;
      const dir2 = UP.clone().multiplyScalar(Math.cos(a2)).add(t.clone().multiplyScalar(Math.sin(a2)));
      b.wire([centre.clone().add(dir2.clone().multiplyScalar(0.07 * sk)), centre.clone().add(dir2.clone().multiplyScalar(0.25 * sk))], 0.0035);
      b.bead(centre.clone().add(dir2.clone().multiplyScalar(0.26 * sk)), 0.009 * sk);
    }
  });
}

function cluster(b, cfg, rnd) {
  // columns of pears and marquises, tips up, packed like flames and peaking at the centre
  const crown = cfg.form === 'crown';
  const span = crown ? Math.PI : cfg.span;
  const lim = (phi) => {
    if (crown) return BAND + cfg.h * (0.7 + 0.3 * Math.pow(Math.abs(Math.cos(phi * 3)), 4));
    const k = Math.min(1, Math.abs(phi) / span);
    return BAND + cfg.h * (0.16 + 0.84 * Math.pow(Math.cos(k * Math.PI * 0.5), 1.6));
  };
  const size = 0.044;
  const step = (size * 1.02) / R;
  const cols = Math.floor((2 * span) / step);
  for (let c = 0; c <= cols; c++) {
    const phi = -span + c * step;
    const top = lim(phi);
    const f = radial(phi);
    const tan = new THREE.Vector3(Math.cos(phi), 0, -Math.sin(phi));
    const fan = crown ? 0 : (phi / span) * 0.35;
    let y = BAND + 0.045 + (c % 2) * size * 0.75;
    let k = 0;
    while (y < top - size * 0.6) {
      const t = (y - BAND) / Math.max(0.01, top - BAND);
      const last = y + size * 1.5 >= top - size * 0.6;
      const s = size * (last ? 1.35 : 1 - t * 0.12) * (0.92 + rnd() * 0.16);
      const face = f.clone().add(UP.clone().multiplyScalar(0.08 + t * 0.12)).add(tan.clone().multiplyScalar((rnd() - 0.5) * 0.25));
      const point = UP.clone().add(tan.clone().multiplyScalar(fan + (rnd() - 0.5) * 0.22));
      const depth = R + 0.016 + (k % 2) * 0.006 - t * t * 0.05;
      const cut = last ? (cfg.cut === 'oval' ? 'pear' : cfg.cut) : k % 3 === 1 ? 'marquise' : 'pear';
      const accent = cfg.accent !== 'clear' && (last || (k === 1 && c % 5 === 0));
      b.stone(cut, accent ? cfg.accent : 'clear', onBand(phi, y, depth), face, point, s);
      y += size * 1.5;
      k++;
    }
  }
}

function spire(b, cfg) {
  const n = cfg.form === 'crown' ? 10 : 7;
  const centres = spread(cfg, n);
  const half = cfg.form === 'crown' ? Math.PI / n : (cfg.span * 2) / (n - 1) / 2;
  centres.forEach((mid) => {
    const apex = BAND + cfg.h * profile(cfg, mid, cfg.span) * 0.92;
    for (const side of [-1, 1]) {
      const pts = [];
      for (let s = 0; s <= 16; s++) {
        const u = s / 16;
        const phi = mid + side * half * Math.pow(Math.cos((u * Math.PI) / 2), 0.75);
        const y = BAND + (apex - BAND) * Math.sin((u * Math.PI) / 2);
        pts.push(onBand(phi, y, R + 0.01));
      }
      b.wire(pts, 0.006);
      for (let s = 1; s < 11; s++) {
        const u = s / 11;
        const phi = mid + side * half * Math.pow(Math.cos((u * Math.PI) / 2), 0.75);
        const y = BAND + (apex - BAND) * Math.sin((u * Math.PI) / 2);
        b.stone('round', 'clear', onBand(phi, y, R + 0.022), radial(phi), UP, 0.027);
      }
    }
    const f = radial(mid);
    b.stone(cfg.cut === 'oval' ? 'pear' : cfg.cut, 'clear', onBand(mid, apex + 0.065, R + 0.02), f.clone().add(UP.clone().multiplyScalar(0.2)), UP, 0.07);
    const dropY = BAND + (apex - BAND) * 0.48;
    b.wire([onBand(mid, apex - 0.02, R + 0.015), onBand(mid, dropY + 0.06, R + 0.03)], 0.004);
    b.stone(cfg.cut, cfg.accent, onBand(mid, dropY, R + 0.035), f, UP.clone().negate(), 0.07);
    // fleur at the foot between two spires
    const foot = mid + half;
    if (cfg.form === 'crown' || foot < cfg.span) {
      const ff = radial(foot);
      const tan = new THREE.Vector3(Math.cos(foot), 0, -Math.sin(foot));
      [-0.6, 0, 0.6].forEach((lean) => {
        const dir = UP.clone().add(tan.clone().multiplyScalar(lean)).normalize();
        b.stone('marquise', 'clear', onBand(foot, BAND + 0.07, R + 0.02).add(dir.clone().multiplyScalar(0.035)), ff, dir, 0.048);
      });
    }
  });
}

function engravingTexture(text) {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  if (text) {
    g.fillStyle = '#5a5a5a';
    g.font = 'italic 500 78px "Bodoni Moda", Didot, Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, c.width / 2, c.height / 2 + 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.x = -1;
  tex.anisotropy = 4;
  return tex;
}

export function buildCrown(input, ctx) {
  const cfg = { ...DEFAULTS, ...input };
  cfg.span = 1.72;
  cfg.h = Math.max(0.3, (Number(cfg.height) || 6) / 9);
  const rnd = rand(7);
  const b = new Builder();
  if (cfg.form === 'crown') band(b, cfg, 0, Math.PI * 2);
  else band(b, cfg, -cfg.span - 0.05, cfg.span + 0.05);
  ({ swag, starburst, cluster, spire })[cfg.motif]?.(b, cfg, rnd);

  const group = new THREE.Group();
  const metal = ctx.metal(cfg.metal);

  // wires
  const geos = b.wires.map(({ points, radius }) => {
    const curve = new THREE.CatmullRomCurve3(points);
    const seg = Math.min(64, Math.max(4, points.length * 3));
    return new THREE.TubeGeometry(curve, seg, radius, 6, false);
  });
  if (geos.length) {
    const merged = THREE.mergeGeometries(geos);
    geos.forEach((g) => g.dispose());
    group.add(new THREE.Mesh(merged, metal));
  }

  // stones, one instanced mesh per cut and colour
  const groups = new Map();
  b.stones.forEach((s) => {
    const key = s.cut + '|' + s.color;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(s);
  });
  const m4 = new THREE.Matrix4();
  const sc = new THREE.Vector3();
  const prongs = [];
  groups.forEach((list, key) => {
    const [cut, color] = key.split('|');
    const mesh = new THREE.InstancedMesh(cutGeometry(cut), ctx.gem(STONES[color] ? color : 'clear'), list.length);
    const pp = prongPoints(cut);
    list.forEach((s, i) => {
      sc.setScalar(s.size);
      m4.compose(s.pos, s.q, sc);
      mesh.setMatrixAt(i, m4);
      pp.forEach((p) => prongs.push({ pos: p.clone().multiplyScalar(s.size).applyQuaternion(s.q).add(s.pos), size: s.size * 0.16 }));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  });

  // prongs and beads
  const all = prongs.concat(b.beads);
  if (all.length) {
    const bead = new THREE.InstancedMesh(ctx.beadGeo, metal, all.length);
    all.forEach((p, i) => {
      sc.setScalar(p.size);
      m4.compose(p.pos, new THREE.Quaternion(), sc);
      bead.setMatrixAt(i, m4);
    });
    bead.instanceMatrix.needsUpdate = true;
    bead.computeBoundingSphere();
    group.add(bead);
  }

  // the inside of the band, with the engraving
  const tex = engravingTexture(cfg.engraving);
  const inner = new THREE.Mesh(
    cfg.form === 'crown'
      ? new THREE.CylinderGeometry(R - 0.012, R - 0.012, BAND, 128, 1, true)
      : new THREE.CylinderGeometry(R - 0.012, R - 0.012, BAND, 96, 1, true, -cfg.span - 0.05, 2 * cfg.span + 0.1),
    ctx.engraved(cfg.metal, tex)
  );
  inner.position.y = BAND / 2;
  group.add(inner);

  // candidates for glints: the larger stones
  const flares = b.stones
    .filter((s) => s.size >= 0.03)
    .map((s, i) => ({
      pos: s.pos.clone(),
      normal: new THREE.Vector3(0, 1, 0).applyQuaternion(s.q),
      size: s.size,
      seed: (i * 0.6180339) % 1
    }));

  group.position.y = -(BAND + cfg.h) * 0.5;
  return {
    group,
    count: b.stones.length,
    flares,
    height: BAND + cfg.h + 0.1,
    dispose() {
      group.traverse((o) => {
        if (o.isMesh && o.geometry && !o.isInstancedMesh) o.geometry.dispose();
        if (o.isInstancedMesh) o.dispose();
      });
      tex.dispose();
    }
  };
}
