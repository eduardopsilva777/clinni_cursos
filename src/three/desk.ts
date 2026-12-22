import * as T from 'three';
import type { CategoryId } from '../domain/types';
import { PIN_ART } from '../ui/pinPaths';
import { buildPiece, plasterOf } from './pieces';
import { props } from './props';
import { createStage } from './stage';

export interface DeskModule {
  id: string; title: string;
  /** De 0 a 1. `from` é o acabamento da última visita: a diferença é animada. */
  finish: number; from: number;
  lessons: { id: string; title: string; note: string; done: boolean }[];
  quiz: { passed: boolean } | null;
}
export interface DeskData { category: CategoryId; variant: number; field: string; mold: string; modules: DeskModule[]; next: string; certificate: boolean; due: number; pins: { id: string; won: boolean }[]; drill: { mold: string; note: string } }
export type Hit = { kind: 'aula' | 'quiz' | 'quadro' | 'revisao' | 'certificado' | 'treino' | 'pins' | 'modulo'; module: number; id: string };
export interface DeskApi {
  focus(module: number): void; overview(): void; center(): void; twirl(module: number): void; inset(left: number, bottom: number): void;
  thumb(module: number, url: string): void; dive(hit: Hit, then: () => void): void; dispose(): void;
}
interface Handlers { onHit(h: Hit): void; onFocus(module: number): void; onTurn(turned: boolean): void }

const PLUM = '#3a0d24', CHERRY = '#c8143c', GAP = 8.8, PIECE_Y = 2.55, FOV = 22;
const DISPLAY = '"Familjen Grotesk Variable", sans-serif', BODY = '"Figtree Variable", sans-serif';

type Paint = (g: CanvasRenderingContext2D, w: number, h: number) => void;
function paint(w: number, h: number, draw: Paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function wrapText(g: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, line: number, max: number) {
  let row = '', n = 0;
  const words = text.split(' ');
  for (let i = 0; i < words.length; i++) {
    const next = row ? `${row} ${words[i]}` : words[i];
    if (g.measureText(next).width <= width || !row) { row = next; continue; }
    if (n === max - 1) { g.fillText(`${row}…`, x, y + n * line); return; }
    g.fillText(row, x, y + n++ * line); row = words[i];
  }
  g.fillText(row, x, y + n * line);
}

/** Folha com espessura. O desenho vai em uma face separada, para manter as bordas limpas. */
function sheet(w: number, h: number, color: string, face: T.Texture | null) {
  const r = 0.12, s = new T.Shape();
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const g = new T.Group();
  const body = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false }), color === '#fff' ? new T.MeshStandardMaterial({ color, roughness: 0.75 }) : new T.MeshBasicMaterial({ color, toneMapped: false }));
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);
  const top = new T.Mesh(new T.PlaneGeometry(w - 0.1, h - 0.1), new T.MeshBasicMaterial({ map: face, transparent: true, toneMapped: false }));
  top.position.z = 0.075; g.add(top);
  return { g, body, top };
}

const lessonFace = (title: string, note: string, tone: 'done' | 'next' | '') => paint(512, 672, (g, w, h) => {
  g.fillStyle = tone === 'next' ? '#fff' : PLUM; g.textBaseline = 'top';
  g.font = `650 60px ${DISPLAY}`; wrapText(g, title, 34, 40, w - 68, 64, 6);
  g.font = `500 40px ${BODY}`; g.fillText(tone === 'next' ? `Próxima, ${note}` : note, 34, h - 84);
  if (tone === 'done') {
    g.fillStyle = CHERRY; g.beginPath(); g.arc(w - 74, h - 66, 38, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(w - 91, h - 66); g.lineTo(w - 79, h - 53); g.lineTo(w - 57, h - 80); g.stroke();
  }
});

/** Tampo de granilite, na cor da categoria, com borda arredondada. */
function tabletop(w: number, d: number, x: number, color: string) {
  const base = new T.Color(color).lerp(new T.Color('#fff'), 0.08), tones = [new T.Color(color), new T.Color(color).multiplyScalar(0.7), new T.Color(color).lerp(new T.Color('#fff'), 0.6), new T.Color('#fff'), new T.Color(CHERRY), new T.Color(PLUM)].map((c) => c.getStyle());
  const map = paint(1024, 1024, (g, s) => {
    g.fillStyle = base.getStyle(); g.fillRect(0, 0, s, s);
    for (let i = 0; i < 620; i++) {
      const cx = (rnd(i) + 0.5) * s, cy = (rnd(i + 900) + 0.5) * s, r = 3 + (rnd(i + 1800) + 0.5) ** 3 * 21, sides = 4 + (i % 3), tone = i % 23 === 0 ? 5 : i % 9 === 0 ? 4 : i % 4;
      g.fillStyle = tones[tone]; g.globalAlpha = tone > 3 ? 0.75 : 0.8;
      // Repete nas bordas para a estampa emendar sem costura.
      for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
        if (cx + ox < -30 || cx + ox > s + 30 || cy + oy < -30 || cy + oy > s + 30) continue;
        g.beginPath();
        for (let j = 0; j < sides; j++) { const a = (j / sides) * 6.283 + i, q = r * (tone > 3 ? 0.6 : 1) * (0.75 + rnd(i * 7 + j) * 0.7); g.lineTo(cx + ox + Math.cos(a) * q, cy + oy + Math.sin(a) * q); }
        g.fill();
      }
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(0.13, 0.13);
  const r = 1.7, W = w / 2, D = d / 2, s = new T.Shape();
  s.moveTo(-W + r, -D); s.lineTo(W - r, -D); s.absarc(W - r, -D + r, r, -Math.PI / 2, 0); s.lineTo(W, D - r); s.absarc(W - r, D - r, r, 0, Math.PI / 2); s.lineTo(-W + r, D); s.absarc(-W + r, D - r, r, Math.PI / 2, Math.PI); s.lineTo(-W, -D + r); s.absarc(-W + r, -D + r, r, Math.PI, Math.PI * 1.5);
  const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.5, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 6, curveSegments: 20 }), new T.MeshStandardMaterial({ map, roughness: 0.55 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, -0.61, 0); m.receiveShadow = true; m.castShadow = true;
  return m;
}

const rnd = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x) - 0.5; };

export function deskScene(canvas: HTMLCanvasElement, calm: boolean, data: DeskData, on: Handlers, embed = false): DeskApi {
  const n = data.modules.length;
  const spot = (i: number) => new T.Vector3(i * GAP, 0, i % 2 ? -1.5 : 0.9);
  const hits: { mesh: T.Object3D; hit: Hit; g: T.Group; rest: T.Vector3; tilt: number; up: number; still?: boolean }[] = [];
  const pieces: { g: T.Group; below: T.Plane; above: T.Plane; level: number; to: number; spin: number; kick: number; ring: T.Mesh; burst: boolean; x: number; z: number }[] = [];
  const boards: T.Mesh[] = [];
  const target = spot(0), look = { d: 74, el: 0.5, x: ((n - 1) * GAP) / 2, z: 0 }, want = { mode: 'all' as 'all' | 'one' | 'dive', i: 0 };
  const inset = { left: 0, bottom: 0 }, pointer = new T.Vector2(9, 9), sway = { x: 0, y: 0 };
  /** Giro e aproximação feitos pela pessoa, somados ao enquadramento da cena. */
  const turn = { az: calm ? 0 : -0.75, el: 0, zoom: 1, az2: 0, el2: 0, zoom2: 1, v: 0 };
  let turned = false;
  let hover = -1, dirty = true, dead = false;
  const timers: number[] = [];

  const stage = createStage(canvas, calm, (t, dt, s) => {
    const k = (speed: number) => (calm ? 1 : 1 - Math.exp(-dt * speed));
    const { camera } = s, w = canvas.clientWidth, h = canvas.clientHeight, half = 2 * Math.tan(T.MathUtils.degToRad(FOV / 2));
    const freeW = Math.max(120, w - inset.left), freeH = Math.max(120, h - inset.bottom);
    const fit = (uw: number, uh: number) => Math.max((uw * h) / (half * freeW), (uh * h) / (half * freeH));
    // Câmera
    const goal = want.mode === 'all' ? { x: ((n - 1) * GAP) / 2 - 0.2, z: 0, d: fit((n - 1) * GAP + 19.5, 13), el: 0.98 }
      : want.mode === 'one' ? { x: target.x, z: target.z + 0.9, d: fit(8, 9.8), el: 0.8 } : { x: target.x, z: target.z, d: 5.5, el: 1.25 };
    const sp = k(want.mode === 'dive' ? 7 : 3.4);
    // No meio do caminho a câmera sobe um pouco, como um salto entre módulos.
    const hop = want.mode === 'one' && !calm ? Math.min(14, Math.abs(goal.x - look.x) * 1.1) : 0;
    if (!drag.on && Math.abs(turn.v) > 0.0004) { turn.az2 += turn.v; turn.v *= 1 - k(3); }
    turn.az += (turn.az2 - turn.az) * k(want.mode === 'dive' ? 8 : 5); turn.el += (turn.el2 - turn.el) * k(7); turn.zoom += (turn.zoom2 - turn.zoom) * k(7);
    const free = Math.abs(turn.az2) > 0.12 || Math.abs(turn.el2) > 0.1 || Math.abs(turn.zoom2 - 1) > 0.08;
    if (free !== turned) { turned = free; on.onTurn(free); }
    look.x += (goal.x - look.x) * sp; look.z += (goal.z - look.z) * sp; look.d += ((goal.d + hop) * (want.mode === 'dive' ? 1 : turn.zoom) - look.d) * sp; look.el += (goal.el - look.el) * sp;
    sway.x += ((Math.abs(pointer.x) > 1 ? 0 : pointer.x) - sway.x) * k(3); sway.y += ((Math.abs(pointer.y) > 1 ? 0 : pointer.y) - sway.y) * k(3);
    const az = turn.az + (calm || drag.on ? 0 : sway.x * 0.1), el = T.MathUtils.clamp(look.el + turn.el + (calm ? 0 : sway.y * 0.04), 0.16, 1.5);
    camera.position.set(look.x + Math.sin(az) * Math.cos(el) * look.d, Math.sin(el) * look.d, look.z + Math.cos(az) * Math.cos(el) * look.d);
    camera.lookAt(look.x, want.mode === 'one' ? 1.25 : 0, look.z);
    camera.setViewOffset(w, h, -inset.left / 2, inset.bottom / 2, w, h);
    if (dirty) { camera.near = 0.5; camera.far = 160; camera.fov = FOV; camera.updateProjectionMatrix(); dirty = false; }
    // Folhas
    ray.setFromCamera(pointer, camera);
    hover = drag.moved || Math.abs(pointer.x) > 1 ? -1 : hits.findIndex((x) => x.mesh === ray.intersectObjects(hits.map((y) => y.mesh), false)[0]?.object);
    canvas.style.cursor = drag.on ? 'grabbing' : hover >= 0 ? 'pointer' : 'grab';
    hits.forEach((x, i) => {
      if (x.still) return;
      x.up += ((i === hover ? 1 : 0) - x.up) * k(9);
      x.g.position.set(x.rest.x, x.rest.y + x.up * 0.45, x.rest.z);
      x.g.rotation.x = x.tilt + x.up * 0.3;
    });
    // Peças
    pieces.forEach((p, i) => {
      const before = p.level;
      if (calm || t > 1.1) p.level += (p.to - p.level) * k(1.6);
      p.spin += ((p.level - before) * 60 - p.spin) * k(2);
      const y = PIECE_Y + T.MathUtils.lerp(-2.15, 2.15, p.level > 0.99 ? 1.1 : p.level);
      p.below.constant = y; p.above.constant = -y;
      if (!calm) p.g.rotation.y += dt * (0.3 + Math.max(0, p.spin) * 2 + p.kick);
      p.kick *= 1 - k(1.8);
      p.g.position.y = PIECE_Y + (calm ? 0 : Math.sin(t * 0.9 + i) * 0.05);
      if (Math.abs(p.level - before) > 0.0005 || !p.ring.userData.done) { drawRing(p.ring, p.level); p.ring.userData.done = true; }
      if (p.burst && p.level > 0.97) { p.burst = false; burst(p.x, p.z); }
    });
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sk = sparks[i];
      sk.v.y -= dt * 7; sk.m.position.addScaledVector(sk.v, dt); sk.m.rotation.x += dt * 5; sk.m.rotation.y += dt * 4;
      if (sk.m.position.y < -0.3) { sk.m.removeFromParent(); sparks.splice(i, 1); }
    }
  });
  const { scene, renderer } = stage;
  renderer.shadowMap.enabled = true;
  const ray = new T.Raycaster();

  // Luz com sombra: é ela que assenta as folhas na mesa.
  const sun = new T.DirectionalLight('#fff', 1.7);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 1024); sun.shadow.radius = 6; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  const mid = ((n - 1) * GAP) / 2, reach = (n * GAP) / 2 + 9;
  scene.environmentIntensity = 0.62;
  sun.position.set(mid - 7, 15, 8); sun.target.position.set(mid, 0, 0);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: 13, bottom: -13, near: 1, far: 44 });
  scene.add(sun, sun.target);
  const floor = new T.Mesh(new T.PlaneGeometry(400, 200), new T.ShadowMaterial({ color: PLUM, opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.3; floor.receiveShadow = true; scene.add(floor);
  scene.add(tabletop((n - 1) * GAP + 15.8, 11.4, mid - 0.2, data.field));
  scene.add(...props(n, GAP, data.category));

  const lay = (s: ReturnType<typeof sheet>, hit: Hit, x: number, z: number, turn: number, tilt = -Math.PI / 2, y = 0.01) => {
    const pivot = new T.Group(); pivot.rotation.order = 'YXZ'; pivot.rotation.set(tilt, turn, 0); pivot.position.set(x, y, z);
    pivot.add(s.g); scene.add(pivot);
    hits.push({ mesh: s.body, hit, g: pivot, rest: pivot.position.clone(), tilt, up: 0 });
  };

  data.modules.forEach((m, i) => {
    const c = spot(i);
    // Pedestal e peça
    const base = new T.Mesh(new T.CylinderGeometry(1.62, 1.7, 0.3, 80), new T.MeshStandardMaterial({ color: '#fff', roughness: 0.6 }));
    base.position.set(c.x - 0.95, 0.15, c.z - 1.5); base.castShadow = base.receiveShadow = true; scene.add(base);
    const step2 = new T.Mesh(new T.CylinderGeometry(1.24, 1.28, 0.16, 80), base.material); step2.position.set(base.position.x, 0.38, base.position.z); step2.castShadow = step2.receiveShadow = true; scene.add(step2);
    // Anel do pedestal: o contorno se fecha conforme o módulo avança.
    const rail = new T.Mesh(new T.TorusGeometry(1.45, 0.035, 10, 90), new T.MeshStandardMaterial({ color: '#e4d3da', roughness: 0.6 })); rail.rotation.x = -Math.PI / 2; rail.position.set(base.position.x, 0.3, base.position.z); scene.add(rail);
    const ring = new T.Mesh(new T.BufferGeometry(), new T.MeshPhysicalMaterial({ color: CHERRY, roughness: 0.2, clearcoat: 1 })); ring.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); ring.position.set(base.position.x, 0.31, base.position.z); scene.add(ring);
    for (const mesh of [base, step2]) hits.push({ mesh, hit: { kind: 'modulo', module: i, id: '' }, g: new T.Group(), rest: base.position, tilt: 0, up: 0, still: true });
    const g = new T.Group(), real = buildPiece(data.category, data.variant + i), raw = plasterOf(real);
    const below = new T.Plane(new T.Vector3(0, -1, 0), 0), above = new T.Plane(new T.Vector3(0, 1, 0), 0);
    [[real, below], [raw, above]].forEach(([o, pl]) => (o as T.Group).traverse((q) => {
      if (q instanceof T.Mesh) { (q.material as T.Material).clippingPlanes = [pl as T.Plane]; (q.material as T.Material).clipShadows = false; q.castShadow = true; }
    }));
    g.add(real, raw); g.scale.setScalar(1); g.position.set(base.position.x, PIECE_Y, base.position.z); g.rotation.y = -0.5; scene.add(g);
    pieces.push({ g, below, above, level: calm ? m.finish : m.from, to: m.finish, spin: 0, kick: 0, ring, burst: !calm && m.finish >= 1 && m.from < 1, x: base.position.x, z: base.position.z });
    // Nome do módulo, escrito na mesa
    const name = new T.Mesh(new T.PlaneGeometry(6.6, 0.8), new T.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false, map: paint(1320, 160, (q, w) => {
      q.fillStyle = PLUM; q.textBaseline = 'middle'; q.textAlign = 'center'; let size = 92;
      do q.font = `700 ${size}px ${DISPLAY}`; while (q.measureText(m.title).width > w - 20 && (size -= 4) > 40);
      q.fillText(m.title, w / 2, 80);
    }) }));
    name.rotation.x = -Math.PI / 2; name.scale.y = 1.22; name.position.set(c.x, 0.015, c.z + 0.86); scene.add(name);
    // Aulas e quiz em leque
    const items = [...m.lessons.map((l) => ({ hit: { kind: 'aula', module: i, id: l.id } as Hit, tone: l.done ? 'done' as const : l.id === data.next ? 'next' as const : '' as const, title: l.title, note: l.note })),
      ...(m.quiz ? [{ hit: { kind: 'quiz', module: i, id: m.id } as Hit, tone: m.quiz.passed ? 'done' as const : '' as const, title: 'Quiz do módulo', note: m.quiz.passed ? 'Aprovado' : 'Testar' }] : [])];
    const step = Math.min(1.72, 7 / items.length), size = Math.min(1, step / 1.6);
    items.forEach((it, j) => {
      const o = j - (items.length - 1) / 2, s = sheet(1.5 * size, 1.97 * size, it.tone === 'next' ? CHERRY : it.hit.kind === 'quiz' ? '#cfe3ea' : '#fff', lessonFace(it.title, it.note, it.tone));
      lay(s, it.hit, c.x + o * step, c.z + 2.55 + o * o * 0.045, -o * 0.05 + rnd(i * 9 + j) * 0.07);
    });
    // Quadro no cavalete
    const mold = new T.TextureLoader().load(data.mold, () => stage.invalidate());
    mold.colorSpace = T.SRGBColorSpace;
    const b = sheet(2.7, 2.05, '#fff', mold);
    boards[i] = b.top; fitFace(b.top, mold);
    lay(b, { kind: 'quadro', module: i, id: m.id }, c.x + 2.35, c.z - 1.25, -0.22, -0.42, 1.08);
    for (const dx of [-0.8, 0.8]) {
      const leg = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 1.24, 12), new T.MeshStandardMaterial({ color: PLUM, roughness: 0.5 }));
      leg.position.set(c.x + 2.35 + dx - 0.12, 0.62, c.z - 1.95 + dx * 0.22); leg.rotation.x = -0.36; leg.castShadow = true; scene.add(leg);
    }
  });

  // Trilha: a parte já percorrida fica cereja
  if (n > 1) {
    const dots: [T.Vector3, boolean][] = [];
    for (let i = 0; i < n - 1; i++) {
      const a = spot(i), b = spot(i + 1);
      const c = new T.CubicBezierCurve3(new T.Vector3(a.x + 3.6, 0, a.z - 0.2), new T.Vector3(a.x + 4.6, 0, a.z), new T.Vector3(b.x - 4.6, 0, b.z - 0.4), new T.Vector3(b.x - 2.7, 0, b.z - 1));
      c.getSpacedPoints(8).forEach((p) => dots.push([p, data.modules[i].finish >= 1]));
    }
    const trail = new T.InstancedMesh(new T.CylinderGeometry(0.1, 0.1, 0.03, 24), new T.MeshBasicMaterial({ toneMapped: false }), dots.length), mt = new T.Matrix4();
    dots.forEach(([p, done], i) => { trail.setMatrixAt(i, mt.makeTranslation(p.x, 0.02, p.z)); trail.setColorAt(i, new T.Color(done ? CHERRY : '#fff')); });
    scene.add(trail);
  }
  // Baralho de revisão no começo, certificado no fim
  const first = spot(0), end = spot(n - 1);
  for (let i = 0; i < 6; i++) {
    const top = i === 5, s = sheet(1.4, 1.9, top ? PLUM : '#fff', top ? paint(448, 608, (g, w, h) => {
      g.fillStyle = '#fff'; g.textBaseline = 'top'; g.font = `650 70px ${DISPLAY}`; g.fillText('Revisão', 34, 40);
      g.font = `700 210px ${DISPLAY}`; g.fillText(String(data.due), 30, h - 280);
      g.font = `500 38px ${BODY}`; g.fillText(data.due === 1 ? 'carta hoje' : 'cartas hoje', 36, h - 76, w - 60);
    }) : null);
    if (top) lay(s, { kind: 'revisao', module: 0, id: '' }, first.x - 5.6, first.z + 0.1, 0.16, -Math.PI / 2, 0.42);
    else { s.top.visible = false; s.g.rotation.set(-Math.PI / 2, 0, 0.16 + rnd(i) * 0.2); s.g.position.set(first.x - 5.6, 0.01 + i * 0.08, first.z + 0.1); scene.add(s.g); }
  }
  const cert = sheet(2.5, 1.8, data.certificate ? CHERRY : '#fff', paint(800, 570, (g, w, h) => {
    g.fillStyle = data.certificate ? '#fff' : '#a98091'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 92px ${DISPLAY}`; g.fillText('Certificado', w / 2, h / 2 - 34);
    g.font = `500 40px ${BODY}`; g.fillText(data.certificate ? 'Pronto para emitir' : 'Sua última parada', w / 2, h / 2 + 52);
  }));
  lay(cert, { kind: 'certificado', module: n - 1, id: '' }, end.x + 5.5, end.z + 0.3, -0.14);
  // Placa do treino, em gesso, e a bandeja com os pins
  const drillTex = paint(560, 640, (g, w, h) => {
    g.fillStyle = PLUM; g.textBaseline = 'top'; g.font = `650 76px ${DISPLAY}`; g.fillText('Treino', 36, 34);
    g.font = `500 40px ${BODY}`; g.fillText(data.drill.note, 36, h - 74, w - 70);
  });
  const slab = sheet(1.75, 2, '#fff', drillTex), art = new Image();
  art.onload = () => {
    if (dead) return;
    const c = drillTex.image as HTMLCanvasElement, s = Math.min(420 / art.width, 390 / art.height);
    c.getContext('2d')!.drawImage(art, 280 - (art.width * s) / 2, 340 - (art.height * s) / 2, art.width * s, art.height * s); drillTex.needsUpdate = true; stage.invalidate();
  };
  art.src = data.drill.mold; slab.g.scale.z = 3;
  lay(slab, { kind: 'treino', module: 0, id: '' }, first.x - 5.5, first.z - 3.2, 0.24, -0.62, 0.86);
  const tray = new T.Mesh(new T.BoxGeometry(2.9, 0.12, 1.56), new T.MeshStandardMaterial({ color: PLUM, roughness: 0.85 }));
  tray.position.set(first.x - 5.7, 0.06, first.z + 2.9); tray.rotation.y = 0.08; tray.castShadow = tray.receiveShadow = true; scene.add(tray);
  hits.push({ mesh: tray, hit: { kind: 'pins', module: 0, id: '' }, g: new T.Group(), rest: tray.position, tilt: 0, up: 0, still: true });
  data.pins.forEach((p, i) => {
    const a = PIN_ART[p.id], cap = paint(128, 128, (g) => {
      g.fillStyle = p.won ? a.color : '#efe7ea'; g.fillRect(0, 0, 128, 128); g.scale(1.28, 1.28);
      g.strokeStyle = p.won ? a.ink : '#c3aeb8'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(a.d));
    });
    const face = p.won ? new T.MeshPhysicalMaterial({ map: cap, roughness: 0.15, clearcoat: 1 }) : new T.MeshStandardMaterial({ map: cap, roughness: 0.9 });
    const rim = p.won ? new T.MeshPhysicalMaterial({ color: '#f2c38b', metalness: 1, roughness: 0.2 }) : new T.MeshStandardMaterial({ color: '#ddd0d5', roughness: 0.9 });
    const pin = new T.Mesh(new T.CylinderGeometry(0.29, 0.3, 0.09, 40), [rim, face, rim]);
    pin.position.set((i % 4 - 1.5) * 0.69, 0.1, (i < 4 ? -1 : 1) * 0.36); pin.rotation.y = Math.PI / 2; pin.castShadow = true; tray.add(pin);
  });

  // Comemoração quando um módulo se completa
  const sparks: { m: T.Mesh; v: T.Vector3 }[] = [];
  function burst(x: number, z: number) {
    const geo = new T.IcosahedronGeometry(0.13, 0), mats = [CHERRY, '#fff', PLUM].map((color) => new T.MeshStandardMaterial({ color, roughness: 0.2, flatShading: true }));
    for (let i = 0; i < 30; i++) {
      const m = new T.Mesh(geo, mats[i % 3]), a = (i / 30) * Math.PI * 2;
      m.position.set(x, 3, z); scene.add(m);
      sparks.push({ m, v: new T.Vector3(Math.cos(a) * (1.4 + rnd(i) * 2), 4.4 + rnd(i + 40) * 3, Math.sin(a) * (1.4 + rnd(i + 80) * 2)) });
    }
  }
  function drawRing(m: T.Mesh, v: number) { m.geometry.dispose(); m.geometry = new T.TorusGeometry(1.45, 0.07, 14, 90, Math.max(0.001, Math.min(1, v)) * Math.PI * 2); m.visible = v > 0.01; }
  function fitFace(top: T.Mesh, tex: T.Texture) {
    const apply = () => {
      const img = tex.image as { width: number; height: number } | undefined;
      if (!img?.width) return;
      const r = img.width / img.height, W = 2.56, H = 1.91, s = Math.min(W / r, H);
      top.geometry.dispose(); top.geometry = new T.PlaneGeometry(s * r, s);
    };
    if ((tex.image as { width?: number } | undefined)?.width) apply(); else { const h = window.setInterval(() => { if (dead || (tex.image as { width?: number } | undefined)?.width) { clearInterval(h); apply(); stage.invalidate(); } }, 60); }
  }

  // Arrastar gira, rodinha ou pinça aproxima, toque curto abre a folha
  const drag = { on: false, moved: false, x: 0, y: 0, sx: 0, sy: 0 }, fingers = new Map<number, [number, number]>();
  let pinch = 0;
  const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const place = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
  const down = (e: PointerEvent) => {
    place(e); fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) { pinch = gap(); drag.moved = true; return; }
    Object.assign(drag, { on: true, moved: false, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }); turn.v = 0;
  };
  const zoom = (f: number) => { turn.zoom2 = T.MathUtils.clamp(turn.zoom2 * f, 0.42, 1.7); stage.invalidate(); };
  const move = (e: PointerEvent) => {
    if (e.target === canvas || drag.on) place(e); else pointer.set(9, 9);
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) { const d = gap(); if (pinch) zoom(pinch / d); pinch = d; return; }
    if (drag.on) {
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 7) drag.moved = true;
      if (drag.moved) {
        turn.v = -(e.clientX - drag.x) * 0.0055; turn.az2 += turn.v;
        if (!(embed && e.pointerType !== 'mouse')) turn.el2 = T.MathUtils.clamp(turn.el2 + (e.clientY - drag.y) * 0.004, -0.6, 0.6);
      }
      drag.x = e.clientX; drag.y = e.clientY;
    }
    stage.invalidate();
  };
  const up = (e: PointerEvent) => {
    fingers.delete(e.pointerId); pinch = 0;
    if (!drag.on || fingers.size) return;
    const tap = !drag.moved && e.type === 'pointerup';
    drag.on = false;
    if (tap) {
      ray.setFromCamera(pointer, stage.camera);
      const o = ray.intersectObjects(hits.map((x) => x.mesh), false)[0]?.object, h = hits.find((x) => x.mesh === o);
      if (h) on.onHit(h.hit);
    }
    if (e.pointerType !== 'mouse') pointer.set(9, 9);
    drag.moved = false; stage.invalidate();
  };
  const wheel = (e: WheelEvent) => { e.preventDefault(); zoom(Math.exp(T.MathUtils.clamp(e.deltaY, -120, 120) * 0.0016)); };
  canvas.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  if (!embed) canvas.addEventListener('wheel', wheel, { passive: false });
  canvas.style.touchAction = embed ? 'pan-y' : 'none';

  const center = () => { turn.az = ((turn.az + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; Object.assign(turn, { az2: 0, el2: 0, zoom2: 1, v: 0 }); stage.invalidate(); };
  return {
    focus(i) { want.mode = 'one'; want.i = i; target.copy(spot(i)); center(); },
    overview() { want.mode = 'all'; center(); },
    center,
    twirl(i) { pieces[i].kick = 11; stage.invalidate(); },
    inset(left, bottom) { Object.assign(inset, { left, bottom }); dirty = true; stage.invalidate(); },
    thumb(i, url) {
      new T.TextureLoader().load(url, (t) => {
        if (dead) return t.dispose();
        t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
        const m = boards[i].material as T.MeshBasicMaterial;
        m.map?.dispose(); m.map = t; m.needsUpdate = true; fitFace(boards[i], t); stage.invalidate();
      });
    },
    dive(hit, then) {
      const h = hits.find((x) => x.hit.kind === hit.kind && x.hit.id === hit.id);
      if (calm || !h) return then();
      target.copy(h.rest); want.mode = 'dive'; center(); timers.push(window.setTimeout(then, 520));
    },
    dispose() {
      dead = true; timers.forEach(clearTimeout);
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('wheel', wheel);
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      scene.traverse((o) => { if (o instanceof T.Mesh) for (const m of [o.material].flat() as T.MeshBasicMaterial[]) m.map?.dispose(); });
      stage.dispose();
    },
  };
}
