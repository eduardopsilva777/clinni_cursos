import * as T from 'three';
import type { CategoryId } from '../domain/types';
import { TEMPLATES, templateUrl, type TemplateId } from '../study/templates';
import { createStage } from './stage';

// Placa de gesso com o molde em relevo. A altura soma camadas desenhadas e desfocadas.

interface Layer { d: string; h: number; b: number; w?: number }
const ell = (x: number, y: number, a: number, b = a) => `M${x - a} ${y}A${a} ${b} 0 1 0 ${x + a} ${y}A${a} ${b} 0 1 0 ${x - a} ${y}Z`;
const both = (axis: number, f: (x: (v: number) => number) => string) => f((v) => v) + f((v) => axis * 2 - v);

const EAR = 'M118 300C70 250 52 176 84 112C116 48 190 20 262 32C346 46 408 116 412 208C416 290 376 340 344 396C320 438 322 484 296 530C274 570 234 602 192 596C150 590 128 552 134 506C138 474 146 448 140 420C126 410 126 398 140 392C166 384 174 360 160 338C150 322 132 316 118 300Z';
const LAYERS: Partial<Record<TemplateId, Layer[]>> = {
  orelha: [
    { d: EAR, h: 44, b: 9 },
    { d: 'M124 262C104 206 118 134 164 100C214 64 292 74 334 126C378 180 372 254 338 314C318 350 300 384 284 408C250 330 200 320 160 330Z', h: -22, b: 7 },
    { d: 'M168 268C164 226 190 172 240 160C290 152 322 190 322 250C322 310 304 370 286 416', h: 15, b: 9, w: 34 },
    { d: 'M176 256C176 232 184 214 194 202C218 164 266 158 298 188L300 250C262 230 212 232 176 256Z', h: -13, b: 6 },
    { d: ell(222, 388, 66, 66), h: -30, b: 9 }, { d: ell(204, 358, 24, 18), h: -14, b: 7 },
    { d: ell(148, 364, 20, 26), h: 14, b: 8 }, { d: ell(202, 470, 24, 13), h: 13, b: 7 }, { d: ell(212, 536, 58, 46), h: 12, b: 22 },
  ],
  rosto: [
    { d: 'M280 40C166 40 92 122 92 250C92 330 104 404 140 470C176 536 232 616 280 616C328 616 384 536 420 470C456 404 468 330 468 250C468 122 394 40 280 40Z', h: 74, b: 34 },
    { d: both(280, (x) => ell(x(74), 330, 20, 58)), h: 24, b: 8 },
    { d: both(280, (x) => ell(x(190), 304, 60, 32)), h: -16, b: 16 }, { d: both(280, (x) => ell(x(190), 306, 44, 17)), h: 13, b: 7 },
    { d: 'M150 272C176 256 214 256 244 268M410 272C384 256 346 256 316 268', h: 8, b: 9, w: 14 },
    { d: 'M268 270L292 270L318 424L242 424Z', h: 28, b: 12 }, { d: both(280, (x) => ell(x(250), 420, 14, 12)), h: 10, b: 7 },
    { d: 'M206 506C236 484 262 484 280 494C298 484 324 484 354 506C324 540 236 540 206 506Z', h: 15, b: 6 }, { d: 'M206 506C240 512 320 512 354 506', h: -9, b: 3, w: 6 },
    { d: both(280, (x) => ell(x(170), 410, 50, 44)), h: 9, b: 24 }, { d: ell(280, 574, 40, 26), h: 13, b: 14 },
  ],
  sobrancelha: [
    { d: 'M20 20H740V400H20Z', h: 26, b: 22 }, { d: 'M110 200C250 130 420 96 520 100C610 100 660 150 700 200', h: 16, b: 26, w: 80 },
    { d: 'M118 196C170 158 330 110 500 88C580 84 650 130 692 186C640 140 580 122 506 128C350 146 210 186 136 222C120 224 108 208 118 196Z', h: 13, b: 3 },
    { d: ell(385, 312, 240, 84), h: -14, b: 26 }, { d: 'M190 330C250 262 330 244 400 248C480 254 540 290 580 330C510 366 430 380 360 376C290 372 230 354 190 330Z', h: 20, b: 9 },
    { d: ell(390, 312, 44), h: 5, b: 3 }, { d: 'M176 316C240 240 330 222 404 226C490 232 556 270 596 316', h: -7, b: 5, w: 12 },
  ],
  olho: [
    { d: 'M16 16H744V424H16Z', h: 24, b: 20 },
    { d: 'M96 262C168 146 300 92 420 104C532 116 614 176 668 250C580 332 460 356 344 344C240 334 160 306 96 262Z', h: 13, b: 7, w: 40 },
    { d: 'M96 262C168 146 300 92 420 104C532 116 614 176 668 250C580 332 460 356 344 344C240 334 160 306 96 262Z', h: -18, b: 4 },
    { d: ell(390, 226, 230, 150), h: 22, b: 40 }, { d: ell(390, 224, 100), h: 7, b: 3 }, { d: ell(390, 224, 42), h: -9, b: 3 },
    { d: 'M110 196C184 90 312 44 436 58C552 72 632 128 690 206', h: -9, b: 5, w: 14 }, { d: ell(126, 264, 20, 12), h: 10, b: 5 },
  ],
  costas: [
    { d: 'M256 20C256 80 262 104 226 126C178 150 104 150 72 206C50 248 48 312 36 380C30 414 24 450 22 486L92 486C98 420 108 360 124 300C140 380 158 430 154 494C150 556 122 600 120 700H500C498 600 470 556 466 494C462 430 480 380 496 300C512 360 522 420 528 486L598 486C596 450 590 414 584 380C572 312 570 248 548 206C516 150 442 150 394 126C358 104 364 80 364 20Z', h: 48, b: 16 },
    { d: both(310, (x) => `M${x(150)} 214C${x(176)} 190 ${x(226)} 196 ${x(250)} 226C${x(262)} 270 ${x(238)} 322 ${x(208)} 352C${x(176)} 330 ${x(152)} 272 ${x(150)} 214Z`), h: 14, b: 13 },
    { d: 'M310 120V610', h: -17, b: 11, w: 20 }, { d: both(310, (x) => ell(x(262), 430, 28, 170)), h: 9, b: 20 },
    { d: both(310, (x) => ell(x(232), 156, 60, 26)), h: 11, b: 16 }, { d: both(310, (x) => ell(x(92), 210, 38, 46)), h: 11, b: 17 }, { d: both(310, (x) => ell(x(222), 690, 88, 62)), h: 22, b: 24 },
  ],
  unha: [
    { d: 'M60 640C58 480 62 330 76 230C90 120 150 40 230 40C310 40 370 120 384 230C398 330 402 480 400 640Z', h: 58, b: 26 },
    { d: 'M120 326C108 230 118 130 160 100M340 326C352 230 342 130 300 100M108 326C126 396 334 396 352 326', h: 12, b: 9, w: 30 },
    { d: 'M120 320C108 230 124 130 160 100C200 60 260 60 300 100C336 130 352 230 340 320C322 366 138 366 120 320Z', h: 8, b: 3 },
    { d: 'M138 330C160 280 300 280 322 330C300 352 160 352 138 330Z', h: -4, b: 3 }, { d: 'M92 520C160 540 300 540 368 520M100 548C166 566 294 566 360 548', h: -7, b: 5, w: 9 },
  ],
};

function blur(a: Float32Array<ArrayBuffer>, w: number, h: number, r: number) {
  const n = Math.round(r); if (n < 1) return a;
  let src = a, out = new Float32Array(a.length);
  const pass = (count: number, len: number, step: number, stride: number) => {
    for (let k = 0; k < count; k++) {
      const o = k * stride; let sum = 0;
      for (let i = -n; i <= n; i++) sum += src[o + Math.min(len - 1, Math.max(0, i)) * step];
      for (let i = 0; i < len; i++) { out[o + i * step] = sum / (2 * n + 1); sum += src[o + Math.min(len - 1, i + n + 1) * step] - src[o + Math.max(0, i - n) * step]; }
    }
    [src, out] = [out, src];
  };
  for (let i = 0; i < 2; i++) { pass(h, w, 1, w); pass(w, h, w, 1); }
  return src;
}

/** Geometria do relevo, com 4 unidades no lado maior, e o conversor entre desenho e cena. */
export function reliefGeometry(id: TemplateId) {
  const { w, h } = TEMPLATES[id], k = 280 / Math.max(w, h), gw = Math.round(w * k), gh = Math.round(h * k), size = 4 / Math.max(w, h);
  const c = document.createElement('canvas'); c.width = gw; c.height = gh;
  const g = c.getContext('2d', { willReadFrequently: true })!, total = new Float32Array(gw * gh);
  for (const l of LAYERS[id] ?? []) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, gw, gh); g.setTransform(k, 0, 0, k, 0, 0);
    const path = new Path2D(l.d);
    if (l.w) { g.lineWidth = l.w; g.lineCap = g.lineJoin = 'round'; g.stroke(path); } else g.fill(path);
    const px = g.getImageData(0, 0, gw, gh).data, m = new Float32Array(gw * gh);
    for (let i = 0; i < m.length; i++) m[i] = px[i * 4 + 3] / 255;
    blur(m, gw, gh, l.b * k * 0.62).forEach((v, i) => { total[i] += v * l.h; });
  }
  const geo = new T.PlaneGeometry(w * size, h * size, gw - 1, gh - 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, total[i] * size);
  geo.computeVertexNormals();
  const at = (x: number, y: number) => new T.Vector3((x - w / 2) * size, (h / 2 - y) * size, total[Math.min(gh - 1, Math.max(0, Math.round(y * k))) * gw + Math.min(gw - 1, Math.max(0, Math.round(x * k)))] * size);
  return { geo, at, size, w: w * size, h: h * size, toDrawing: (v: T.Vector3) => [v.x / size + w / 2, h / 2 - v.y / size] as [number, number] };
}

export interface DrillScene {
  /** Marca um ponto acertado. */
  place(x: number, y: number): void;
  /** Mostra onde foi o toque errado. */
  miss(x: number, y: number): void;
  /** Destaca um ponto, ou nenhum. */
  glow(at: [number, number] | null): void;
  /** Acabamento da placa, de 0 a 1. */
  finish(v: number): void;
  clear(): void; dispose(): void;
}

export function drillScene(canvas: HTMLCanvasElement, calm: boolean, mold: TemplateId, category: CategoryId, color: string, onPick: (x: number, y: number) => void): DrillScene {
  const rel = reliefGeometry(mold), turn = { x: -0.12, y: 0, tx: -0.12, ty: 0 }, drag = { on: false, moved: false, x: 0, y: 0, sx: 0, sy: 0 };
  const pins: { g: T.Group; to: T.Vector3; t: number; bad: boolean }[] = [];
  let shine = 0, shineTo = 0, idle = 0;
  const stage = createStage(canvas, calm, (t, dt, s) => {
    const e = (n: number) => (calm ? 1 : 1 - Math.exp(-dt * n));
    const { camera } = s, half = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    camera.position.set(0, 0, Math.max((rel.h * 0.6) / half, (rel.w * 0.6) / (half * camera.aspect)) + 0.6); camera.lookAt(0, 0, 0);
    idle = drag.on ? 0 : idle + dt;
    turn.x += (turn.tx - turn.x) * e(9); turn.y += (turn.ty - turn.y) * e(9);
    const sway = calm || idle < 2 ? 0 : Math.min(1, (idle - 2) / 2);
    root.rotation.set(turn.x + Math.sin(t * 0.6) * 0.035 * sway, turn.y + Math.sin(t * 0.45) * 0.1 * sway, 0);
    shine += (shineTo - shine) * e(2);
    mat.roughness = 0.78 - shine * 0.6; mat.clearcoat = shine; mat.color.copy(plaster).lerp(enamel, shine);
    for (let i = pins.length - 1; i >= 0; i--) {
      const p = pins[i]; p.t += calm ? 1 : dt;
      const k = Math.min(1, p.t / 0.34), drop = calm ? 0 : (1 - k) ** 2 * 1.6;
      p.g.position.copy(p.to); p.g.position.z += drop;
      p.g.scale.setScalar(p.bad ? Math.max(0.001, Math.min(1, (1.3 - p.t) * 4)) : 1 + (k === 1 ? Math.max(0, 0.35 - (p.t - 0.34) * 1.4) : 0));
      if (p.bad && p.t > 1.3) { p.g.removeFromParent(); pins.splice(i, 1); }
    }
    halo.scale.setScalar(calm ? 1 : 1 + Math.sin(t * 4) * 0.12);
  });
  const { scene } = stage, root = new T.Group(), plaster = new T.Color('#f3eceb'), enamel = new T.Color(color).lerp(new T.Color('#fff'), 0.25);
  const mat = new T.MeshPhysicalMaterial({ color: plaster, roughness: 0.78, clearcoatRoughness: 0.1 });
  // As linhas finas do molde ficam impressas de leve, para orientar.
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'), g = c.getContext('2d')!, { w, h } = TEMPLATES[mold];
    c.width = w * 2; c.height = h * 2; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = 0.34; g.drawImage(img, 0, 0, c.width, c.height);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    mat.map = tex; mat.needsUpdate = true; stage.invalidate();
  };
  img.src = templateUrl(mold);
  const face = new T.Mesh(rel.geo, mat); root.add(face);
  const r = 0.2, W = rel.w / 2 + 0.16, H = rel.h / 2 + 0.16, s = new T.Shape();
  s.moveTo(-W + r, -H); s.lineTo(W - r, -H); s.quadraticCurveTo(W, -H, W, -H + r); s.lineTo(W, H - r); s.quadraticCurveTo(W, H, W - r, H); s.lineTo(-W + r, H); s.quadraticCurveTo(-W, H, -W, H - r); s.lineTo(-W, -H + r); s.quadraticCurveTo(-W, -H, -W + r, -H);
  const slab = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.2, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 5 }), mat.clone());
  (slab.material as T.MeshPhysicalMaterial).color.copy(plaster); slab.position.z = -0.262; root.add(slab);
  const side = new T.DirectionalLight('#fff', 2.6); side.position.set(-6, 5, 2.4); scene.add(side, root);
  scene.environmentIntensity = 0.42;
  const halo = new T.Mesh(new T.TorusGeometry(0.19, 0.022, 12, 48), new T.MeshBasicMaterial({ color: '#c8143c', toneMapped: false, depthTest: false }));
  halo.visible = false; halo.renderOrder = 5; root.add(halo);

  const marker = (bad: boolean) => {
    const g = new T.Group(), gold = new T.MeshPhysicalMaterial({ color: bad ? '#8b7f84' : '#f2c38b', metalness: 1, roughness: 0.15 });
    if (category === 'piercing' && !bad) {
      const rim = new T.Mesh(new T.CylinderGeometry(0.105, 0.075, 0.05, 32), gold); rim.rotation.x = Math.PI / 2; rim.position.z = 0.03;
      const stone = new T.Mesh(new T.IcosahedronGeometry(0.092, 1), new T.MeshPhysicalMaterial({ color: '#c8143c', metalness: 0.5, roughness: 0.03, clearcoat: 1, flatShading: true })); stone.position.z = 0.075;
      g.add(rim, stone);
    } else {
      const stem = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.34, 10), gold); stem.rotation.x = Math.PI / 2; stem.position.z = 0.17;
      const head = new T.Mesh(new T.SphereGeometry(0.085, 28, 20), new T.MeshPhysicalMaterial({ color: bad ? '#8b7f84' : '#c8143c', roughness: 0.15, clearcoat: 1 })); head.position.z = 0.36;
      g.add(stem, head);
    }
    return g;
  };
  const put = (x: number, y: number, bad: boolean) => { const g = marker(bad); root.add(g); pins.push({ g, to: rel.at(x, y), t: 0, bad }); stage.invalidate(); if (calm && bad) setTimeout(() => { g.removeFromParent(); stage.invalidate(); }, 900); };

  const ray = new T.Raycaster(), at = new T.Vector2();
  const down = (e: PointerEvent) => { Object.assign(drag, { on: true, moved: false, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }); canvas.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => {
    if (!drag.on) return;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 7) drag.moved = true;
    if (drag.moved) { turn.ty = T.MathUtils.clamp(turn.ty + (e.clientX - drag.x) * 0.007, -1.1, 1.1); turn.tx = T.MathUtils.clamp(turn.tx + (e.clientY - drag.y) * 0.006, -0.9, 0.7); }
    drag.x = e.clientX; drag.y = e.clientY; stage.invalidate();
  };
  const up = (e: PointerEvent) => {
    if (!drag.on) return; drag.on = false;
    if (drag.moved || e.type !== 'pointerup') return;
    const b = canvas.getBoundingClientRect(); at.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(at, stage.camera);
    const hit = ray.intersectObject(face)[0]; if (hit) onPick(...rel.toDrawing(root.worldToLocal(hit.point)));
  };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.style.touchAction = 'none';
  return {
    place: (x, y) => put(x, y, false), miss: (x, y) => put(x, y, true),
    glow(p) { halo.visible = !!p; if (p) { halo.position.copy(rel.at(...p)); halo.position.z += 0.04; } stage.invalidate(); },
    finish(v) { shineTo = v; stage.invalidate(); },
    clear() { pins.splice(0).forEach((p) => p.g.removeFromParent()); halo.visible = false; shineTo = 0; stage.invalidate(); },
    dispose() { canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); mat.map?.dispose(); stage.dispose(); },
  };
}
