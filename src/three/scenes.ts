import * as T from 'three';
import { CATEGORY_IDS } from '../domain/categories';
import type { CategoryId } from '../domain/types';
import { buildPiece, disposeTree, plasterOf } from './pieces';
import { createStage } from './stage';

const ease = (dt: number, speed: number) => 1 - Math.exp(-dt * speed);

/** Arrastar para girar, com inércia. Só captura gestos horizontais, para não prender a rolagem no celular. */
function dragger(el: HTMLElement, onMove: () => void) {
  const d = { yaw: 0, speed: 0, x: 0, on: false };
  const down = (e: PointerEvent) => { d.on = true; d.x = e.clientX; };
  const move = (e: PointerEvent) => {
    if (!d.on) return;
    const dx = (e.clientX - d.x) * 0.01;
    d.x = e.clientX; d.yaw += dx; d.speed = dx * 30; onMove();
  };
  const up = () => { d.on = false; };
  el.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  return {
    d,
    off() {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
    },
  };
}

export interface PieceScene { set(p: { category: CategoryId; variant: number; finish: number; spin: number }): void; look(x: number, y: number): void; dispose(): void }

/** Uma peça. `finish` de 0 a 1 é a altura até onde o gesso já virou acabamento. */
export function pieceScene(canvas: HTMLCanvasElement, calm: boolean, polished = false): PieceScene {
  const gaze = { x: 0, y: 0, tx: 0, ty: 0 };
  const below = new T.Plane(new T.Vector3(0, -1, 0), 0), above = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const holder = new T.Group();
  let key = '', target = 1, level = -1, spin = 1, yaw = -0.5;
  const drag = dragger(canvas, () => stage.invalidate());
  const stage = createStage(canvas, calm, (t, dt, s) => {
    level = level < 0 ? (calm || polished ? target : 0) : level + (target - level) * ease(dt, 2.2);
    const y = T.MathUtils.lerp(-2.3, 2.3, level > 0.995 ? 1.05 : level);
    below.constant = y; above.constant = -y;
    if (!drag.d.on) { yaw += dt * 0.35 * spin * (calm ? 0 : 1); drag.d.yaw += drag.d.speed * dt; drag.d.speed *= Math.exp(-dt * 3); }
    gaze.x += (gaze.tx - gaze.x) * ease(dt, 6); gaze.y += (gaze.ty - gaze.y) * ease(dt, 6);
    holder.rotation.set(0.16 + gaze.y * 1.1 + Math.sin(t * 0.7) * 0.05, yaw + gaze.x * 2.4 + drag.d.yaw, Math.sin(t * 0.5) * 0.04);
    s.camera.position.z = s.camera.aspect < 1 ? 9.6 / s.camera.aspect : 9.6;
  });
  stage.scene.add(holder);
  return {
    set(p) {
      const k = p.category + p.variant;
      if (k !== key) {
        key = k; disposeTree(holder); holder.clear();
        const real = buildPiece(p.category, p.variant), raw = plasterOf(real);
        const clip = (g: T.Group, plane: T.Plane) => g.traverse((o) => { if (o instanceof T.Mesh) (o.material as T.Material).clippingPlanes = [plane]; });
        clip(real, below); clip(raw, above);
        holder.add(real, raw);
      }
      target = p.finish; spin = p.spin; stage.invalidate();
    },
    look(x, y) { gaze.tx = x; gaze.ty = y; },
    dispose() { drag.off(); stage.dispose(); },
  };
}

export interface HeroScene { set(active: CategoryId): void; dispose(): void }

/** Abertura: as seis peças em cena. A categoria escolhida vem para a frente. */
export function heroScene(canvas: HTMLCanvasElement, calm: boolean): HeroScene {
  let active = 0;
  const pointer = { x: 0, y: 0 };
  const items = CATEGORY_IDS.map((c, i) => {
    const g = new T.Group(); g.add(buildPiece(c, 0));
    return { g, turn: i * 1.3, w: i === 0 ? 1 : 0 };
  });
  const drag = dragger(canvas, () => stage.invalidate());
  const onPointer = (e: PointerEvent) => { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; };
  window.addEventListener('pointermove', onPointer);
  // Lugares de fundo, em fração da área visível, ao redor da peça principal.
  const SPOTS = [[-0.42, 0.16], [0.4, 0.3], [0.44, -0.22], [-0.4, -0.27], [-0.19, 0.35]];
  let first = true;
  const stage = createStage(canvas, calm, (t, dt, s) => {
    const { camera } = s, tall = canvas.clientWidth <= 760;
    const h = 2 * camera.position.z * Math.tan(T.MathUtils.degToRad(camera.fov / 2)), w = h * camera.aspect;
    const cx = tall ? 0 : w * 0.2, areaW = tall ? w : w * 0.56, k = first ? 1 : ease(dt, 4.2);
    first = false;
    // Ao rolar, as peças se espalham e a principal gira para longe.
    const away = calm ? 0 : Math.min(1, scrollY / innerHeight);
    if (!drag.d.on) { drag.d.yaw += drag.d.speed * dt; drag.d.speed *= Math.exp(-dt * 3); }
    items.forEach((it, i) => {
      const on = i === active, slot = (i - active - 1 + items.length) % items.length, spot = SPOTS[slot] ?? [0, 0];
      const x = on ? cx : cx + spot[0] * areaW * (1 + (spot[0] > 0 ? away * 1.6 : 0)), y = (on ? (-0.02 - away * 0.22) * h : (spot[1] + away * 1.1) * h) + Math.sin(t * 0.8 + i * 2) * 0.08, z = on ? 1.2 : -1.5;
      const size = Math.min(h, areaW) * (on ? 0.155 : 0.056);
      it.w += ((on ? 1 : 0) - it.w) * k;
      it.g.position.x += (x + pointer.x * (on ? 0.2 : -0.35) - it.g.position.x) * k;
      it.g.position.y += (y - pointer.y * (on ? 0.15 : -0.3) - it.g.position.y) * k;
      it.g.position.z += (z - it.g.position.z) * k;
      it.g.scale.setScalar(it.g.scale.x + (size - it.g.scale.x) * k);
      if (!calm) it.turn += dt * (on ? 0.4 : 0.2);
      it.g.rotation.set(0.18 + pointer.y * 0.3, (calm ? -0.5 : it.turn) + pointer.x * 0.5 + (drag.d.yaw + away * 4) * it.w, Math.sin(t * 0.5 + i) * 0.08);
    });
  });
  items.forEach((it) => { it.g.scale.setScalar(0.01); stage.scene.add(it.g); });
  return {
    set(c) { active = CATEGORY_IDS.indexOf(c); stage.invalidate(); },
    dispose() { window.removeEventListener('pointermove', onPointer); drag.off(); stage.dispose(); },
  };
}
