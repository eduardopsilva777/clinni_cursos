import { useState } from 'react';
import { useApp } from '../data/store';
import { to } from '../app/router';
import { CATEGORIES, CATEGORY_IDS } from '../domain/categories';
import { count } from '../domain/format';
import { listedCourses, today } from '../domain/rules';
import { CourseCard, Empty, ratingOf } from '../ui/bits';
import { PieceImage } from '../ui/Piece';

const plain = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function Catalog({ category }: { category?: string }) {
  const s = useApp(), [q, setQ] = useState(''), [level, setLevel] = useState(''), [sort, setSort] = useState('nota');
  const clinic = (id: string) => s.clinics.find((k) => k.id === id);
  const words = plain(q).split(/\s+/).filter(Boolean);
  const list = listedCourses(s, today())
    .filter((c) => !category || c.live.category === category)
    .filter((c) => !level || c.live.level === level)
    .filter((c) => {
      const text = plain([c.live.title, c.live.tagline, c.live.instructor, clinic(c.clinicId)?.name, CATEGORIES[c.live.category].name].join(' '));
      return words.every((w) => text.includes(w));
    })
    .sort((a, b) => sort === 'menor' ? a.live.priceCents - b.live.priceCents : sort === 'maior' ? b.live.priceCents - a.live.priceCents : ratingOf(s, b.id).avg - ratingOf(s, a.id).avg);
  return (
    <div className="wrap page">
      <h1>Cursos</h1>
      <nav className="cats" aria-label="Categorias">
        <a href={to('cursos')} aria-current={!category || undefined}><span className="cats-all">Todos</span></a>
        {CATEGORY_IDS.map((c) => (
          <a key={c} href={to('cursos', c)} aria-current={c === category || undefined} style={{ ['--field' as string]: CATEGORIES[c].field }}>
            <PieceImage category={c} lazy={false} /><span>{CATEGORIES[c].name}</span>
          </a>
        ))}
      </nav>
      <div className="filters">
        <label className="grow">Buscar<input id="busca" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Curso, clínica ou instrutora" /></label>
        <label>Nível<select id="nivel" value={level} onChange={(e) => setLevel(e.target.value)}><option value="">Todos</option><option>Iniciante</option><option>Intermediário</option><option>Avançado</option></select></label>
        <label>Ordenar por<select id="ordem" value={sort} onChange={(e) => setSort(e.target.value)}><option value="nota">Melhor avaliação</option><option value="menor">Menor preço</option><option value="maior">Maior preço</option></select></label>
      </div>
      <p className="muted" role="status">{count(list.length, 'curso encontrado', 'cursos encontrados')}</p>
      {list.length ? (
        <div className="grid">{list.map((c) => <CourseCard key={c.id} id={c.id} c={c.live} clinic={clinic(c.clinicId)} rating={ratingOf(s, c.id)} />)}</div>
      ) : (
        <Empty title="Nenhum curso com esses filtros">
          <p>Tente outra palavra ou volte para todas as categorias.</p>
          <a className="btn" href={to('cursos')} onClick={() => { setQ(''); setLevel(''); }}>Limpar filtros</a>
        </Empty>
      )}
    </div>
  );
}
