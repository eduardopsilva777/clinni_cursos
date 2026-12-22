import * as T from 'three';
import type { CategoryId } from '../domain/types';

// Objetos de bancada que dão ambiente à mesa. São só cenário: não respondem a toque.

const steel = () => new T.MeshPhysicalMaterial({ color: '#e6eaee', metalness: 1, roughness: 0.22, side: T.DoubleSide });
const solid = (color: string, roughness = 0.35) => new T.MeshPhysicalMaterial({ color, roughness, clearcoat: roughness < 0.5 ? 0.8 : 0 });
const lathe = (pts: [number, number][]) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), 56);
const add = (g: T.Group, geo: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };

function bottle(color: string) {
  const g = new T.Group();
  add(g, lathe([[0, 0], [0.42, 0], [0.46, 0.05], [0.46, 1.1], [0.4, 1.28], [0.17, 1.38], [0.17, 1.5], [0, 1.5]]), solid(color));
  add(g, new T.CylinderGeometry(0.2, 0.2, 0.2, 32), solid('#fff'), 0, 1.56); add(g, new T.CylinderGeometry(0.05, 0.05, 0.24, 16), solid('#fff'), 0, 1.75);
  add(g, new T.CapsuleGeometry(0.09, 0.36, 8, 20), solid('#fff'), 0.12, 1.9).rotation.z = Math.PI / 2;
  add(g, new T.CylinderGeometry(0.463, 0.463, 0.55, 56, 1, true), solid('#fff', 0.8), 0, 0.6);
  return g;
}
function jar(color: string) {
  const g = new T.Group();
  add(g, lathe([[0, 0], [0.44, 0], [0.5, 0.06], [0.5, 0.5], [0, 0.5]]), solid('#fff'));
  add(g, lathe([[0.53, 0], [0.54, 0.04], [0.54, 0.22], [0.5, 0.27], [0, 0.28]]), solid(color), 0, 0.5);
  return g;
}
function lamp() {
  const g = new T.Group(), white = solid('#fff');
  add(g, new T.CylinderGeometry(0.72, 0.78, 0.14, 56), white, 0, 0.07); add(g, new T.CylinderGeometry(0.055, 0.055, 3, 20), steel(), 0, 1.6);
  const head = new T.Group(); head.position.set(0, 3.5, 0.12); head.rotation.x = 0.3; g.add(head);
  add(head, new T.TorusGeometry(0.92, 0.13, 24, 90), white);
  const light = new T.Mesh(new T.TorusGeometry(0.92, 0.085, 16, 90), new T.MeshBasicMaterial({ color: '#fff8ef', toneMapped: false })); light.position.z = 0.075; head.add(light);
  return g;
}
function tray() {
  const g = new T.Group(), s = new T.Shape(); s.absellipse(0, 0, 1.15, 0.62, 0, Math.PI * 2, false, 0);
  add(g, new T.ExtrudeGeometry(s, { depth: 0.03, bevelSize: 0.07, bevelThickness: 0.04, bevelSegments: 5, curveSegments: 60 }), steel(), 0, 0.05).rotation.x = -Math.PI / 2;
  const rim = add(g, new T.TorusGeometry(1, 0.035, 12, 90), steel(), 0, 0.16); rim.scale.set(1.2, 0.67, 1); rim.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 4; i++) add(g, new T.IcosahedronGeometry(0.17, 3), solid('#fff', 1), 0.42 + (i % 2) * 0.3, 0.26 + (i === 3 ? 0.12 : 0), -0.16 + Math.floor(i / 2) * 0.3);
  for (const dz of [-1, 1]) { const arm = add(g, new T.CapsuleGeometry(0.03, 1.05, 6, 12), steel(), -0.34, 0.2, dz * 0.045); arm.rotation.set(0, dz * 0.05 + 0.4, Math.PI / 2); }
  return g;
}

const TONES: Record<CategoryId, [string, string]> = {
  piercing: ['#c8143c', '#3a0d24'], sobrancelhas: ['#8a4b2a', '#3a0d24'], cilios: ['#3a0d24', '#5f8fa6'], facial: ['#3f8f6b', '#c8143c'], corporal: ['#7a4d9c', '#3a0d24'], unhas: ['#c8143c', '#3a0d24'],
};
export function props(n: number, gap: number, category: CategoryId): T.Group[] {
  const [a, b] = TONES[category], out: T.Group[] = [];
  const put = (g: T.Group, x: number, z: number, turn = 0, scale = 1) => { g.position.set(x, 0, z); g.rotation.y = turn; g.scale.setScalar(scale); out.push(g); };
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * gap, back = -4.3;
    if (i === n - 1) { put(bottle(a), x + 0.6, back + 0.4, 0.4); put(jar(b), x + 2, back + 0.8); continue; }
    if (i % 2 === 0) { put(lamp(), x + 0.1, back - 0.2, i % 4 ? 0.3 : -0.2); put(jar(a), x + 0.4, 4.3, 0, 0.9); put(jar(b), x + 1.5, 4.55, 0, 0.72); }
    else { put(tray(), x + 0.2, 3.9, 0.2, 1.15); put(bottle(b), x - 0.4, back, -0.3); }
  }
  return out;
}
