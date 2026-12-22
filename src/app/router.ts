import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

/** Rotas no hash, como `#curso--id`: funcionam em qualquer hospedagem, sem configurar servidor. */
export interface Route { page: string; params: string[] }

export function parseRoute(hash: string): Route {
  const [page, ...params] = hash.replace(/^#/, '').split('--');
  return { page: page || 'inicio', params };
}
export const to = (page: string, ...params: string[]) => '#' + [page, ...params].join('--');
export const go = (page: string, ...params: string[]) => { location.hash = to(page, ...params); };

let hash = typeof location === 'undefined' ? '' : location.hash;
const listeners = new Set<() => void>();
const update = () => { hash = location.hash; listeners.forEach((f) => f()); };

if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm || !document.startViewTransition) return update();
    const t = document.startViewTransition(() => flushSync(update));
    // Uma navegação rápida cancela a transição anterior; a página já foi trocada.
    t.ready.catch(() => {});
    t.finished.catch(() => {});
  });
}
export const useRoute = () => parseRoute(useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => hash));
