import { useState } from 'react';
import { actions, useApp } from '../data/store';
import { go, to } from '../app/router';
import { count, duration } from '../domain/format';
import { certificateReady, ME, nextLesson, progress, studyPlan } from '../domain/rules';
import type { Course, CourseContent, Enrollment } from '../domain/types';
import { Bar, Empty, field, NotFound } from '../ui/bits';
import { Piece3D, PieceImage } from '../ui/Piece';

const EXPERIENCE = ['Começando agora', 'Já atendo de vez em quando', 'Atendo todos os dias'];
const GOALS = ['Atender meus primeiros clientes', 'Oferecer um serviço novo', 'Aperfeiçoar minha técnica', 'Formar minha equipe'];
const TIMES = [[30, '30 minutos'], [60, '1 hora'], [120, '2 horas'], [240, '4 horas ou mais']] as const;

export function Onboarding({ courseId }: { courseId: string }) {
  const s = useApp(), c = s.courses.find((x) => x.id === courseId)?.live, mine = s.enrollments.find((e) => e.studentId === ME && e.courseId === courseId);
  const [step, setStep] = useState(0), [p, setP] = useState(s.profile);
  if (!c || !mine) return <NotFound />;
  const plan = studyPlan(c, p.minutesPerWeek), first = nextLesson(c, mine);
  const finish = () => { actions.setProfile({ ...p, name: p.name.trim(), onboarded: true }); if (first) go('aula', courseId, first.id); else go('meus-cursos'); };
  const choose = (patch: Partial<typeof p>) => { setP({ ...p, ...patch }); setStep(step + 1); };
  const opt = (on: boolean, label: string, onClick: () => void) => <button key={label} className="choice" aria-pressed={on} onClick={onClick}>{label}</button>;
  return (
    <div className="onboard">
      <div className="onboard-art"><Piece3D category={c.category} variant={c.variant} finish={(step + 0.4) / 4.4} /></div>
      <div className="onboard-text" key={step}>
        {step < 4 && <p className="muted">Pergunta {step + 1} de 4</p>}
        {step === 0 && (
          <form onSubmit={(e) => { e.preventDefault(); if (p.name.trim()) setStep(1); }}>
            <h1>Como podemos te chamar?</h1>
            <label>Nome<input id="nome-aluno" required value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} autoComplete="name" /></label>
            <button className="btn">Continuar</button>
          </form>
        )}
        {step === 1 && <><h1>Qual é a sua experiência?</h1><div className="choices">{EXPERIENCE.map((x) => opt(p.experience === x, x, () => choose({ experience: x })))}</div></>}
        {step === 2 && <><h1>O que você quer com este curso?</h1><div className="choices">{GOALS.map((x) => opt(p.goal === x, x, () => choose({ goal: x })))}</div></>}
        {step === 3 && <><h1>Quanto tempo por semana você tem?</h1><div className="choices">{TIMES.map(([n, x]) => opt(p.minutesPerWeek === n, x, () => choose({ minutesPerWeek: n })))}</div></>}
        {step === 4 && (
          <>
            <h1>{p.name.trim().split(' ')[0]}, seu plano tem {count(plan.length, 'semana', 'semanas')}</h1>
            <ol className="weeks">
              {plan.map((w, i) => <li key={i}><strong>Semana {i + 1}</strong><span>{w.map((l) => l.title).join('; ')}</span><small>{duration(w.reduce((n, l) => n + l.minutes, 0))}</small></li>)}
            </ol>
            <button className="btn" onClick={finish}>Começar primeira aula</button>
          </>
        )}
        {step > 0 && <button className="link" onClick={() => setStep(step - 1)}>Voltar</button>}
      </div>
    </div>
  );
}

export function MyCourses() {
  const s = useApp();
  const mine = s.enrollments.filter((e) => e.studentId === ME)
    .flatMap((e) => { const c = s.courses.find((x) => x.id === e.courseId); return c?.live ? [{ e, course: c as Course & { live: CourseContent } }] : []; });
  if (!mine.length) return (
    <div className="wrap page"><Empty title="Seus cursos vão aparecer aqui">
      <p>Compre um curso na vitrine para começar, ou veja como fica com um curso em andamento.</p>
      <div className="row"><a className="btn" href={to('cursos')}>Ver cursos</a><button className="btn btn-line" onClick={actions.loadExampleStudent}>Abrir exemplo</button></div>
    </Empty></div>
  );
  const open = mine.filter(({ e, course }) => !certificateReady(course.live, e));
  const now = open[open.length - 1] ?? mine[mine.length - 1];
  const rest = mine.filter((x) => x !== now), n = nextLesson(now.course.live, now.e), pct = progress(now.course.live, now.e);
  const clinic = (c: Course) => s.clinics.find((k) => k.id === c.clinicId)?.name;
  return (
    <div className="wrap page">
      <h1>Olá, {s.profile.name.split(' ')[0] || 'aluno'}</h1>
      <section className="now" style={field(now.course.live.category)}>
        <div className="now-art"><Piece3D category={now.course.live.category} variant={now.course.live.variant} finish={pct / 100} /></div>
        <div>
          <h2>{now.course.live.title}</h2><p>{clinic(now.course)}</p>
          <Bar value={pct} label="Progresso do curso" />
          <p><strong>{pct}% concluído.</strong> {pct < 100 && n ? <>Próxima aula: {n.title}, {duration(n.minutes)}.</> : 'Todas as aulas foram concluídas.'}</p>
          <Next e={now.e} id={now.course.id} c={now.course.live} />
        </div>
      </section>
      {rest.length > 0 && (
        <section className="section-sm"><h2>Outros cursos seus</h2>
          <ul className="mine">
            {rest.map(({ e, course }) => (
              <li key={e.id} style={field(course.live.category)}>
                <span className="mine-art"><PieceImage category={course.live.category} variant={course.live.variant} finish={progress(course.live, e) / 100} /></span>
                <div><h3>{course.live.title}</h3><p>{clinic(course)}</p><Bar value={progress(course.live, e)} label={`Progresso de ${course.live.title}`} /><Next e={e} id={course.id} c={course.live} small /></div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Next({ e, id, c, small = false }: { e: Enrollment; id: string; c: CourseContent; small?: boolean }) {
  const cls = 'btn' + (small ? ' btn-small' : ''), n = nextLesson(c, e);
  if (certificateReady(c, e)) return <a className={cls} href={to('certificado', id)}>Ver certificado</a>;
  if (progress(c, e) === 100) {
    const m = c.modules.find((x) => x.quiz.length && (e.quiz[x.id] ?? 0) < 70);
    if (m) return <a className={cls} href={to('quiz', id, m.id)}>Fazer quiz pendente</a>;
  }
  return n ? <a className={cls} href={to('aula', id, n.id)}>{e.done.length ? 'Continuar' : 'Começar'}</a> : null;
}
