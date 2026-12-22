import { useState, type CSSProperties } from 'react';
import { useApp } from '../data/store';
import { to } from '../app/router';
import { brl, count, duration, lines } from '../domain/format';
import { isSelling, listedCourses, myEnrollment, nextLesson, today, totalMinutes } from '../domain/rules';
import type { CourseContent } from '../domain/types';
import { Check, courseFacts, CourseCard, field, Lock, NotFound, Rating, ratingOf, Star } from '../ui/bits';
import { Piece3D, PieceImage } from '../ui/Piece';

export function CoursePage({ id }: { id: string }) {
  const s = useApp(), course = s.courses.find((c) => c.id === id), mine = myEnrollment(s, id);
  const clinic = s.clinics.find((k) => k.id === course?.clinicId);
  const selling = isSelling(clinic, today());
  if (!course?.live || (!selling && !mine)) return <NotFound what="Curso" />;
  const c = course.live, next = nextLesson(c, mine), free = c.modules.flatMap((m) => m.lessons).find((l) => l.free);
  const reviews = s.enrollments.filter((e) => e.courseId === id && e.review);
  const buy = mine
    ? <a className="btn" href={next ? to('aula', id, next.id) : to('meus-cursos')}>Continuar curso</a>
    : <a className="btn" href={to('comprar', id)}>Comprar curso</a>;
  return (
    <>
      <section className="course-hero">
        <div className="wrap course-hero-in">
          <div>
            <h1>{c.title}</h1>
            <p className="lead">{c.tagline}</p>
            <p>Por {c.instructor}, <a href={to('clinica', clinic!.id)}>{clinic!.name}</a></p>
            <Rating {...ratingOf(s, id)} />
            <div className="buy"><b className="price">{brl(c.priceCents)}</b>{buy}{free && !mine && <a className="btn btn-line" href={to('aula', id, free.id)}>Ver aula grátis</a>}</div>
          </div>
          <div className="course-art" style={{ viewTransitionName: `peca-${id}` }}><Piece3D category={c.category} variant={c.variant} /></div>
        </div>
      </section>
      <div className="wrap section course-body">
        <section>
          <h2>O que você vai conseguir fazer</h2>
          <ul className="ticks">{lines(c.outcomes).map((o) => <li key={o}><Check />{o}</li>)}</ul>
        </section>
        <dl className="facts">
          <div><dt>Conteúdo</dt><dd>{courseFacts(c)}</dd></div>
          <div><dt>Nível</dt><dd>{c.level}</dd></div>
          <div><dt>Instrução</dt><dd>{c.instructor}</dd></div>
          <div><dt>Certificado</dt><dd>Incluído, ao concluir aulas e quizzes</dd></div>
        </dl>
      </div>
      <Modules id={id} c={c} owned={!!mine} />
      {reviews.length > 0 && (
        <section className="wrap section">
          <h2>Quem fez o curso</h2>
          <p className="muted">Avaliações de demonstração.</p>
          <div className="reviews">
            {reviews.map((e) => (
              <figure key={e.id}>
                <span role="img" aria-label={`${e.review!.stars} de 5 estrelas`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} off={n > e.review!.stars} />)}</span>
                <blockquote>{e.review!.text}</blockquote><figcaption>{e.studentName}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

/** Módulos como folhas empilhadas em perspectiva; a escolhida se levanta e mostra as aulas. */
function Modules({ id, c, owned }: { id: string; c: CourseContent; owned: boolean }) {
  const [on, setOn] = useState(0), m = c.modules[on];
  if (!m) return null;
  return (
    <section className="modules">
      <div className="wrap modules-in">
        <div className="stack" style={{ '--n': c.modules.length } as CSSProperties} role="group" aria-label="Módulos do curso">
          {c.modules.map((x, i) => (
            <button key={x.id} aria-pressed={i === on} onClick={() => setOn(i)} style={{ '--i': i } as CSSProperties}>
              <span>Módulo {i + 1}</span><strong>{x.title}</strong>
            </button>
          ))}
        </div>
        <div>
          <h2>{m.title}</h2>
          <p>{count(m.lessons.length, 'aula', 'aulas')}, {duration(m.lessons.reduce((n, l) => n + l.minutes, 0))}{m.quiz.length ? ' e um quiz no final' : ''}</p>
          <ul className="lessons">
            {m.lessons.map((l) => {
              const open = owned || l.free;
              const body = <><span>{open ? <Play /> : <Lock />}</span><span className="grow">{l.title}</span>{l.free && !owned && <em>Grátis</em>}<small>{duration(l.minutes)}</small></>;
              return <li key={l.id}>{open ? <a href={to('aula', id, l.id)}>{body}</a> : <div>{body}</div>}</li>;
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
const Play = () => <svg className="check fill" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4v12l10-6z" /></svg>;

export function ClinicPage({ id }: { id: string }) {
  const s = useApp(), clinic = s.clinics.find((k) => k.id === id);
  if (!clinic || clinic.status !== 'aprovada') return <NotFound what="Clínica" />;
  const list = listedCourses(s, today()).filter((c) => c.clinicId === id);
  return (
    <>
      <section className="clinic-hero" style={list[0] && field(list[0].live.category)}>
        <div className="wrap clinic-hero-in">
          <div><h1>{clinic.name}</h1><p className="lead">{clinic.bio}</p><p>{clinic.city}. Responsável: {clinic.responsible}</p></div>
          <div className="clinic-art">{list.slice(0, 3).map((c) => <PieceImage key={c.id} category={c.live.category} variant={c.live.variant} />)}</div>
        </div>
      </section>
      <section className="wrap section">
        <h2>Cursos desta clínica</h2>
        {list.length ? <div className="grid">{list.map((c) => <CourseCard key={c.id} id={c.id} c={c.live} clinic={clinic} rating={ratingOf(s, c.id)} />)}</div>
          : <p>Nenhum curso à venda no momento.</p>}
        {list.length > 0 && <p className="muted">Total de {duration(list.reduce((n, c) => n + totalMinutes(c.live), 0))} de aulas.</p>}
      </section>
    </>
  );
}
