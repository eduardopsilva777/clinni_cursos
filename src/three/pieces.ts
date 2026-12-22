import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { CategoryId } from '../domain/types';

export const VARIANTS = 2;
const PLUM = '#3A0D24', CHERRY = '#C8143C';

const metal = (color: string) => new T.MeshPhysicalMaterial({ color, metalness: 1, roughness: 0.12, side: T.DoubleSide });
const gloss = (color: string) => new T.MeshPhysicalMaterial({ color, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06, side: T.DoubleSide });
const gem = (color: string) => new T.MeshPhysicalMaterial({ color, metalness: 0.55, roughness: 0.03, clearcoat: 1, flatShading: true, side: T.DoubleSide });
const SILVER = '#EDF0F3', GOLD = '#F2C38B';

const mesh = (g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  return o;
};
const lathe = (pts: [number, number][], seg = 64) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg);

/** Tubo que afina até a ponta. */
function taper(curve: T.Curve<T.Vector3>, radius: number) {
  const seg = 18, sides = 7;
  const g = new T.TubeGeometry(curve, seg, radius, sides);
  const p = g.attributes.position;
  for (let i = 0; i <= seg; i++) {
    const c = curve.getPointAt(i / seg), k = 1 - (i / seg) ** 1.6 * 0.96;
    for (let j = 0; j <= sides; j++) {
      const n = i * (sides + 1) + j;
      p.setXYZ(n, c.x + (p.getX(n) - c.x) * k, c.y + (p.getY(n) - c.y) * k, c.z + (p.getZ(n) - c.z) * k);
    }
  }
  g.computeVertexNormals();
  return g;
}

/** Ferradura: aro aberto, uma esfera polida e uma pedra facetada nas pontas. */
function ring(v: number) {
  const g = new T.Group(), m = metal(v ? GOLD : SILVER);
  const gap = 0.52, R = 1.42;
  const arc = mesh(new T.TorusGeometry(R, 0.14, 40, 180, Math.PI * 2 - gap * 2), m);
  arc.rotation.z = -Math.PI / 2 + gap;
  const end = (side: number) => [Math.sin(gap) * R * side, -Math.cos(gap) * R] as const;
  g.add(arc, mesh(new T.SphereGeometry(0.36, 56, 56), m, ...end(-1)));
  const stone = mesh(new T.IcosahedronGeometry(0.44, 1), gem(v ? '#2F8F83' : CHERRY), ...end(1));
  stone.rotation.set(0.3, 0.4, 0);
  g.add(stone);
  const small = mesh(new T.IcosahedronGeometry(0.17, 1), gem(v ? '#2F8F83' : CHERRY), 0, R + 0.17);
  g.add(small, mesh(new T.CylinderGeometry(0.17, 0.1, 0.14, 32), m, 0, R + 0.1));
  g.rotation.z = -0.22;
  const out = new T.Group(); out.add(g);
  return out;
}

function tweezers(v: number) {
  const g = new T.Group(), m = v ? gloss(CHERRY) : metal(SILVER);
  for (const side of [1, -1]) {
    const b = new T.BoxGeometry(1, 3.6, 0.075, 6, 80, 1), p = b.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) + 1.8) / 3.6; // 0 na ponta, 1 na base
      const width = 0.1 + 0.44 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) - 0.12 * t;
      const open = 0.06 + 0.5 * Math.sin(t * Math.PI) ** 0.9 * (1 - t * 0.2);
      p.setX(i, p.getX(i) * width);
      p.setZ(i, p.getZ(i) + side * open);
    }
    b.computeVertexNormals();
    g.add(mesh(b, m));
  }
  g.add(mesh(new RoundedBoxGeometry(0.44, 0.34, 0.26, 5, 0.09), m, 0, 1.76));
  g.rotation.set(0, -0.85, 0);
  g.scale.setScalar(1.08);
  const out = new T.Group(), tilt = new T.Group();
  tilt.add(g); tilt.rotation.z = -0.5; out.add(tilt);
  return out;
}

function lashes(v: number) {
  const g = new T.Group(), dark = gloss(v ? '#7A1230' : PLUM);
  const at = (t: number) => new T.Vector3((t - 0.5) * 3.1, Math.sin(t * Math.PI) * 0.55 - 0.75, Math.sin(t * Math.PI) * 0.5);
  class Band extends T.Curve<T.Vector3> { getPoint(t: number, o = new T.Vector3()) { return o.copy(at(t)); } }
  g.add(mesh(new T.TubeGeometry(new Band(), 80, 0.055, 12), dark));
  const n = 34;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), p = at(t), len = (0.75 + 0.6 * Math.sin(t * Math.PI * 0.86 + 0.25)) * (i % 3 ? 1 : 1.18), out = (t - 0.5) * 1.05;
    const c = new T.QuadraticBezierCurve3(p, new T.Vector3(p.x + out * len * 0.45, p.y + len * 0.2, p.z + len * 0.75), new T.Vector3(p.x + out * len, p.y + len * 1.25, p.z + len * 0.85));
    g.add(mesh(taper(c, 0.042), dark));
  }
  g.scale.setScalar(0.84);
  return g;
}

function roller(v: number) {
  const g = new T.Group(), m = metal(v ? SILVER : GOLD), stone = gloss(v ? '#F09BB0' : '#5FAE8B');
  const drum = lathe([[0, -0.62], [0.24, -0.6], [0.38, -0.42], [0.43, 0], [0.38, 0.42], [0.24, 0.6], [0, 0.62]]);
  const fork = (y: number, w: number, h: number, dir: number) => {
    const c = new T.CatmullRomCurve3([[-w, h], [-w, h * 0.35], [-w * 0.5, 0], [0, -0.03], [w * 0.5, 0], [w, h * 0.35], [w, h]].map(([a, b]) => new T.Vector3(a, y + dir * b, 0)));
    g.add(mesh(new T.TubeGeometry(c, 60, 0.05, 14), m));
    const axle = mesh(new T.CylinderGeometry(0.05, 0.05, w * 2 + 0.12, 20), m, 0, y + dir * h);
    axle.rotation.z = Math.PI / 2; g.add(axle);
  };
  fork(0.75, 0.74, 0.72, 1);
  fork(-1.05, 0.46, 0.5, -1);
  const big = mesh(drum, stone, 0, 1.47); big.rotation.z = Math.PI / 2;
  const small = mesh(drum, stone, 0, -1.55); small.rotation.z = Math.PI / 2; small.scale.setScalar(0.6);
  g.add(big, small, mesh(lathe([[0, -0.86], [0.1, -0.86], [0.17, -0.5], [0.13, 0], [0.17, 0.5], [0.1, 0.8], [0, 0.8]]), stone, 0, -0.16));
  [0.68, -0.98].forEach((y) => g.add(mesh(new T.CylinderGeometry(0.14, 0.14, 0.14, 32), m, 0, y)));
  g.rotation.z = -0.45;
  const out = new T.Group(); out.add(g);
  return out;
}

function stones(v: number) {
  const g = new T.Group(), tones = v ? ['#8E6FB0', '#B79AD6', '#EADFF6'] : ['#4A2036', '#7D4A66', '#EBDCE6'];
  ([[1.25, 0.42, -0.95, 0.05], [0.95, 0.37, -0.18, -0.1], [0.62, 0.3, 0.47, 0.06]] as const).forEach(([w, h, y, x], i) => {
    const s = new T.SphereGeometry(1, 72, 48), p = s.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const a = Math.atan2(p.getZ(k), p.getX(k)), wob = 1 + 0.05 * Math.sin(a * 2 + i * 2) + 0.03 * Math.cos(a * 3 + i);
      p.setXYZ(k, p.getX(k) * w * wob, Math.sign(p.getY(k)) * Math.abs(p.getY(k)) ** 0.85 * h, p.getZ(k) * w * 0.82 * wob);
    }
    s.computeVertexNormals();
    const o = mesh(s, gloss(tones[i]), x, y); o.rotation.y = i * 0.9; g.add(o);
  });
  g.add(mesh(new T.SphereGeometry(0.13, 32, 32), metal(GOLD), 0.02, 0.88));
  g.scale.setScalar(1.18);
  return g;
}

function polish(v: number) {
  const g = new T.Group();
  g.add(mesh(new RoundedBoxGeometry(1.35, 1.35, 0.95, 10, 0.3), gloss(v ? '#F06B8B' : CHERRY), 0, -0.85));
  g.add(mesh(new T.CylinderGeometry(0.33, 0.38, 0.24, 48), metal(GOLD), 0, -0.08));
  g.add(mesh(lathe([[0, 0], [0.42, 0], [0.44, 0.06], [0.36, 1.55], [0.3, 1.64], [0, 1.66]]), v ? metal(SILVER) : gloss(PLUM), 0, 0.03));
  g.rotation.y = 0.5; g.scale.setScalar(1.1);
  const out = new T.Group(); out.add(g);
  return out;
}

const BUILD: Record<CategoryId, (v: number) => T.Group> = {
  piercing: ring, sobrancelhas: tweezers, cilios: lashes, facial: roller, corporal: stones, unhas: polish,
};

/** Cada peça cabe em uma esfera de raio aproximado 2, centrada na origem. */
export const buildPiece = (c: CategoryId, variant = 0) => BUILD[c](variant % VARIANTS);

/** Mesma forma em gesso: é como a peça aparece antes do progresso. */
export function plasterOf(piece: T.Group) {
  const mat = new T.MeshStandardMaterial({ color: '#FBF3F1', roughness: 0.95, side: T.DoubleSide });
  const copy = piece.clone(true);
  copy.traverse((o) => { if (o instanceof T.Mesh) o.material = mat; });
  return copy;
}

export function disposeTree(root: T.Object3D) {
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    o.geometry.dispose();
    (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
  });
}
