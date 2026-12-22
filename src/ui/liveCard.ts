import type { CategoryId } from '../domain/types';
import type { PieceScene } from '../three/scenes';
import { calmMotion, canUse3D } from './Piece';

// Um único canvas passa de cartão em cartão: a peça vira 3D ao vivo sem abrir um contexto por curso.
let canvas: HTMLCanvasElement | null = null, scene: PieceScene | null = null, owner: HTMLElement | null = null, loading: Promise<void> | null = null;

function start() {
  return loading ??= import('../three/scenes').then(({ pieceScene }) => {
    canvas = document.createElement('canvas'); canvas.className = 'live-canvas'; canvas.setAttribute('aria-hidden', 'true');
    scene = pieceScene(canvas, false, true);
  });
}
export function showLive(el: HTMLElement, category: CategoryId, variant: number) {
  if (calmMotion() || !canUse3D()) return;
  owner?.classList.remove('is-live');
  owner = el;
  start().then(() => {
    if (owner !== el || !el.isConnected || !canvas || !scene) return;
    scene.set({ category, variant, finish: 1, spin: 1 });
    el.append(canvas); el.classList.add('is-live');
  }).catch(() => {});
}
export function hideLive(el: HTMLElement) {
  if (owner !== el) return;
  el.classList.remove('is-live'); owner = null;
}
export function lookLive(el: HTMLElement, x: number, y: number) {
  if (owner !== el) return;
  const r = el.getBoundingClientRect();
  scene?.look((x - r.left) / r.width - 0.5, (y - r.top) / r.height - 0.5);
}
