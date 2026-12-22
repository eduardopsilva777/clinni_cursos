import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { CATEGORIES } from '../domain/categories';
import { brl, count, duration } from '../domain/format';
import { lessonsOf, totalMinutes } from '../domain/rules';
import type { CategoryId, Clinic, CourseContent, State } from '../domain/types';
import { to } from '../app/router';
import { hideLive, lookLive, showLive } from './liveCard';
import { PieceImage } from './Piece';
import { PinArt } from './PinArt';
import { onPin } from '../data/store';

export const field = (c: CategoryId) => ({ '--field': CATEGORIES[c].field }) as CSSProperties;

export const Logo = () => <span className="logo">Clinni<i aria-hidden="true" /></span>;

export function ratingOf(s: State, courseId: string) {
  const r = s.enrollments.flatMap((e) => (e.courseId === courseId && e.review ? [e.review.stars] : []));
  return { n: r.length, avg: r.length ? r.reduce((a, b) => a + b, 0) / r.length : 0 };
}
export function Rating({ avg, n }: { avg: number; n: number }) {
  if (!n) return <span className="rating">Ainda sem avaliações</span>;
  return <span className="rating"><Star /> {avg.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} <small>({count(n, 'avaliação', 'avaliações')})</small></span>;
}
export const Star = ({ off = false }: { off?: boolean }) => (
  <svg className={'star' + (off ? ' off' : '')} viewBox="0 0 20 20" aria-hidden="true"><path d="m10 1.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z" /></svg>
);
export const Check = () => <svg className="check" viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10.5 4 4 8-9" /></svg>;
export const Lock = () => <svg className="check" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 9h10v8H5zM7 9V6.5a3 3 0 0 1 6 0V9" /></svg>;

export function CourseCard({ id, c, clinic, rating, big = false }: { id: string; c: CourseContent; clinic?: Clinic; rating: { avg: number; n: number }; big?: boolean }) {
  const art = useRef<HTMLSpanElement>(null), live = () => art.current && showLive(art.current, c.category, c.variant), rest = () => art.current && hideLive(art.current);
  // No toque não há mouse: ganha vida o cartão que passa pelo meio da tela.
  useEffect(() => {
    if (!art.current || !matchMedia('(hover: none)').matches) return;
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) live(); else rest(); }, { rootMargin: '-42% 0px -42% 0px' });
    seen.observe(art.current);
    return () => seen.disconnect();
  }, [c.category, c.variant]);
  return (
    <a className={'card' + (big ? ' card-big' : '')} href={to('curso', id)} style={field(c.category)}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') live(); }} onPointerLeave={rest} onPointerMove={(e) => art.current && lookLive(art.current, e.clientX, e.clientY)} onFocus={live} onBlur={rest}>
      <span ref={art} className="card-art" style={{ viewTransitionName: `peca-${id}` }}><PieceImage category={c.category} variant={c.variant} /></span>
      <span className="card-text">
        <strong>{c.title || 'Curso sem título'}</strong>
        {big && <span className="card-tag">{c.tagline}</span>}
        <span className="card-clinic">{clinic?.name}</span>
        <span className="card-meta"><span>{c.level}, {duration(totalMinutes(c))}</span><Rating {...rating} /></span>
        <b className="price">{brl(c.priceCents)}</b>
      </span>
    </a>
  );
}

export const courseFacts = (c: CourseContent) =>
  `${count(c.modules.length, 'módulo', 'módulos')}, ${count(lessonsOf(c).length, 'aula', 'aulas')}, ${duration(totalMinutes(c))}`;

export function Bar({ value, label }: { value: number; label: string }) {
  return <div className="bar" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label}><span style={{ width: `${value}%` }} /></div>;
}

export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return <div className="empty"><h2>{title}</h2>{children}</div>;
}

export function NotFound({ what = 'Página' }: { what?: string }) {
  return (
    <div className="wrap page"><Empty title={`${what} não encontrad${what === 'Curso' ? 'o' : 'a'}`}>
      <p>O link pode estar incompleto ou o conteúdo saiu do ar.</p>
      <a className="btn" href={to('cursos')}>Ver todos os cursos</a>
    </Empty></div>
  );
}

let push: (t: string) => void = () => {};
export const toast = (t: string) => push(t);
export function Toaster() {
  const [msg, setMsg] = useState<{ t: string; k: number; pin?: string } | null>(null);
  useEffect(() => { push = (t) => setMsg({ t, k: Date.now() }); const off = onPin((p) => setTimeout(() => setMsg({ t: `Novo pin: ${p.name}`, k: Date.now(), pin: p.id }), 500)); return () => { push = () => {}; off(); }; }, []);
  useEffect(() => { if (!msg) return; const h = setTimeout(() => setMsg(null), 3600); return () => clearTimeout(h); }, [msg]);
  return <div className="toasts" role="status">{msg && <div key={msg.k} className="toast">{msg.pin && <PinArt id={msg.pin} won />}{msg.t}</div>}</div>;
}
