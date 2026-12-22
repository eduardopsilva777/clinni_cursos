import { Component, lazy, Suspense, useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { to } from '../app/router';
import type { CourseContent } from '../domain/types';
import { field } from '../ui/bits';

/** Moldura das telas de estudo: ocupa a tela toda, com uma barra só. */
export function Study({ c, back, backLabel, title, actions, children, fixed = false }: { c: CourseContent; back: string; backLabel: string; title: string; actions?: ReactNode; children: ReactNode; fixed?: boolean }) {
  return (
    <div className={'study' + (fixed ? ' study-fixed' : '')} style={field(c.category)}>
      <header className="study-bar">
        <a className="back" href={back}><svg className="check" viewBox="0 0 20 20" aria-hidden="true"><path d="m12 4-6 6 6 6" /></svg>{backLabel}</a>
        <h1>{title}</h1>
        <div className="row">{actions}</div>
      </header>
      {children}
    </div>
  );
}
export const deskLink = (courseId: string) => to('mesa', courseId);

export function useNarrow(px = 900) {
  const q = `(max-width: ${px}px)`, [n, setN] = useState(() => matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q), f = () => setN(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [q]);
  return n;
}

class Guard extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() {
    return this.state.bad
      ? <div className="board-wait"><p>O quadro não abriu. Verifique a conexão e recarregue a página; seus desenhos continuam salvos.</p><button className="btn" onClick={() => location.reload()}>Recarregar</button></div>
      : this.props.children;
  }
}
const Lazy = lazy(() => import('./Board'));
export const Board = (p: ComponentProps<typeof Lazy>) => <Guard><Suspense fallback={<div className="board-wait"><p>Abrindo o quadro</p></div>}><Lazy {...p} /></Suspense></Guard>;
