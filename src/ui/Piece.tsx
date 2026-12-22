import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { CategoryId } from '../domain/types';
import type { HeroScene, PieceScene } from '../three/scenes';

const src = (c: CategoryId, v: number | 'gesso') => `./pieces/${c}-${v}.webp`;

export const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let webgl: boolean | null = null;
/** Alguns navegadores bloqueiam o 3D: testa uma vez e devolve o contexto usado no teste. */
const hasWebGL = () => {
  if (webgl !== null) return webgl;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return webgl = !!gl;
  } catch { return webgl = false; }
};
/** Aparelhos sem 3D, com pouca memória ou economia de dados ficam com as imagens. */
export const canUse3D = () => {
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return !((n.deviceMemory ?? 8) <= 2 || n.connection?.saveData) && hasWebGL();
};

interface Look { category: CategoryId; variant?: number; finish?: number }

/** Peça em imagem. A parte de baixo mostra o acabamento, a de cima ainda é gesso. */
export function PieceImage({ category, variant = 0, finish = 1, lazy = true }: Look & { lazy?: boolean }) {
  const cut = finish >= 1 ? 0 : 90 - finish * 80;
  const load = lazy ? 'lazy' : 'eager';
  return (
    <span className="piece-img" aria-hidden="true">
      {finish < 1 && <img src={src(category, 'gesso')} alt="" loading={load} width={720} height={720} style={{ clipPath: `inset(0 0 ${100 - cut}% 0)` }} />}
      <img src={src(category, variant % 2)} alt="" loading={load} width={720} height={720} style={{ clipPath: `inset(${cut}% 0 0 0)` }} />
    </span>
  );
}

export function Piece3D({ category, variant = 0, finish = 1, spin = 1 }: Look & { spin?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const scene = useRef<PieceScene | null>(null);
  const [ready, setReady] = useState(false);
  const props = { category, variant, finish, spin };
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    if (!canUse3D()) return;
    let gone = false;
    import('../three/scenes').then(({ pieceScene }) => {
      if (gone || !ref.current) return;
      scene.current = pieceScene(ref.current, calmMotion());
      scene.current.set(latest.current);
      setReady(true);
    }).catch(() => { /* sem WebGL, a imagem continua no lugar */ });
    return () => { gone = true; scene.current?.dispose(); scene.current = null; };
  }, []);
  useEffect(() => { scene.current?.set(props); }, [category, variant, finish, spin]);

  return (
    <div className={'piece-3d' + (ready ? ' is-ready' : '')}>
      <PieceImage category={category} variant={variant} finish={finish} lazy={false} />
      <canvas ref={ref} aria-hidden="true" />
    </div>
  );
}

export function Hero3D({ active }: { active: CategoryId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const scene = useRef<HeroScene | null>(null);
  const [ready, setReady] = useState(false);
  const latest = useRef(active);
  latest.current = active;
  useEffect(() => {
    if (!canUse3D()) return;
    let gone = false;
    import('../three/scenes').then(({ heroScene }) => {
      if (gone || !ref.current) return;
      scene.current = heroScene(ref.current, calmMotion());
      scene.current.set(latest.current);
      setReady(true);
    }).catch(() => {});
    return () => { gone = true; scene.current?.dispose(); scene.current = null; };
  }, []);
  useEffect(() => { scene.current?.set(active); }, [active]);
  return (
    <div className={'hero-3d' + (ready ? ' is-ready' : '')}>
      <PieceImage category={active} lazy={false} />
      <canvas ref={ref} aria-hidden="true" />
    </div>
  );
}

/** Só monta a cena 3D perto da tela, e libera a memória quando fica longe. */
export function Near({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), [near, setNear] = useState(false);
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '700px 0px' });
    seen.observe(ref.current!);
    return () => seen.disconnect();
  }, []);
  return <div ref={ref} className="near">{near && children}</div>;
}
