import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../data/store';
import { boardKey, getBoard, onBoardSaved } from '../data/boards';
import { go, to } from '../app/router';
import { count, duration } from '../domain/format';
import { certificateReady, myEnrollment, PASS_MARK, progress, today } from '../domain/rules';
import { dueCards, goalDays, moduleProgress, PINS, studiedThisWeek, weekOf } from '../domain/study';
import type { CourseContent, Enrollment } from '../domain/types';
import type { Hit } from '../three/desk';
import { deskData, rememberDesk } from '../study/deskData';
import { DeskView } from '../study/DeskView';
import { Study, useNarrow } from '../study/Frame';
import { Bar, Check, NotFound } from '../ui/bits';

const openHit = (courseId: string) => (h: Hit) => {
  if (h.kind === 'aula') go('aula', courseId, h.id);
  else if (h.kind === 'quiz') go('quiz', courseId, h.id);
  else if (h.kind === 'quadro') go('quadro', courseId, h.id);
  else if (h.kind === 'revisao' || h.kind === 'treino' || h.kind === 'pins') go(h.kind, courseId);
  else go('certificado', courseId);
};

export function DeskPage({ courseId }: { courseId: string }) {
  const s = useApp(), c = s.courses.find((x) => x.id === courseId)?.live, e = myEnrollment(s, courseId);
  if (!c || !e) return <NotFound what="Mesa" />;
  return <Desk courseId={courseId} c={c} e={e} />;
}

function Desk({ courseId, c, e }: { courseId: string; c: CourseContent; e: Enrollment }) {
  const s = useApp(), data = useMemo(() => deskData(courseId, c, e), [courseId]);
  const current = Math.max(0, data.next ? c.modules.findIndex((m) => m.lessons.some((l) => l.id === data.next)) : c.modules.findIndex((m) => moduleProgress(m, e) < 1));
  const [on, setOn] = useState<number | null>(current), [thumbs, setThumbs] = useState<Record<number, string>>({}), narrow = useNarrow(760), compact = useNarrow(1080);
  useEffect(() => { rememberDesk(courseId, data); }, [data]);
  useEffect(() => {
    let gone = false;
    const read = (i: number) => getBoard(boardKey(courseId, c.modules[i].id)).then((b) => { if (!gone && b?.thumb) setThumbs((t) => ({ ...t, [i]: b.thumb })); });
    c.modules.forEach((_, i) => void read(i));
    const off = onBoardSaved((k) => { const i = c.modules.findIndex((m) => boardKey(courseId, m.id) === k); if (i >= 0) void read(i); });
    return () => { gone = true; off(); };
  }, [courseId]);
  const due = dueCards(c, e, today()).length, pct = progress(c, e), i = on ?? current, m = c.modules[i];
  const week = weekOf(today()), days = studiedThisWeek(s, today()), studied = days.length, goal = goalDays(s.profile.minutesPerWeek), won = Object.keys(e.pins).length;
  // Setas do teclado passam de módulo em módulo.
  useEffect(() => {
    const key = (ev: KeyboardEvent) => {
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
      setOn((v) => Math.min(c.modules.length - 1, Math.max(0, (v ?? current) + (ev.key === 'ArrowRight' ? 1 : -1))));
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const tools = (
    <nav className="desk-tools" aria-label="Ferramentas de estudo">
      <a className="btn btn-line btn-small" href={to('treino', courseId)}>Treino</a>
      <a className="btn btn-line btn-small" href={to('revisao', courseId)}>Revisão{due > 0 && ` (${due})`}</a>
      <a className="btn btn-line btn-small" href={to('pins', courseId)}>Pins ({won} de {PINS.length})</a>
      <a className="btn btn-line btn-small" href={to('mapa', courseId)}>Mapa de estudo</a>
    </nav>
  );
  const next = m.lessons.find((l) => l.id === data.next);
  return (
    <Study c={c} fixed back={to('meus-cursos')} backLabel="Meus cursos" title={c.title}
      actions={!compact && tools}>
      <div className="desk">
        <DeskView data={data} focus={on} thumbs={thumbs} inset={narrow ? [0, 300] : [390, 0]} onHit={openHit(courseId)} onFocus={setOn} />
        <section className="desk-panel" aria-label="Módulo em foco">
          <div className="desk-nav">
            <button aria-label="Módulo anterior" disabled={i === 0} onClick={() => setOn(i - 1)}><svg className="check" viewBox="0 0 20 20" aria-hidden="true"><path d="m12 4-6 6 6 6" /></svg></button>
            <span>Módulo {i + 1} de {c.modules.length}</span>
            <button aria-label="Próximo módulo" disabled={i === c.modules.length - 1} onClick={() => setOn(i + 1)}><svg className="check" viewBox="0 0 20 20" aria-hidden="true"><path d="m8 4 6 6-6 6" /></svg></button>
            <button className="link" onClick={() => setOn(on === null ? current : null)}>{on === null ? 'Aproximar' : 'Ver mesa inteira'}</button>
          </div>
          <h2>{m.title}</h2>
          {next ? <a className="btn" href={to('aula', courseId, next.id)}>{e.done.length ? 'Continuar' : 'Começar'}: {next.title}</a>
            : certificateReady(c, e) ? <a className="btn" href={to('certificado', courseId)}>Ver certificado</a> : null}
          <ul>
            {m.lessons.map((l) => { const done = e.done.includes(l.id); return <li key={l.id}><a href={to('aula', courseId, l.id)}><i className={'dot' + (done ? ' done' : '')}>{done && <Check />}</i><span>{l.title}{done && <span className="sr"> (concluída)</span>}</span><small>{duration(l.minutes)}</small></a></li>; })}
            {m.quiz.length > 0 && <li><a href={to('quiz', courseId, m.id)}><i className={'dot' + ((e.quiz[m.id] ?? 0) >= PASS_MARK ? ' done' : '')}>{(e.quiz[m.id] ?? 0) >= PASS_MARK && <Check />}</i><span>Quiz do módulo</span><small>{m.id in e.quiz ? `${e.quiz[m.id]}%` : count(m.quiz.length, 'pergunta', 'perguntas')}</small></a></li>}
            <li><a href={to('quadro', courseId, m.id)}><i className="dot"><svg className="check" viewBox="0 0 20 20" aria-hidden="true"><path d="m4 16 1-4 8-8 3 3-8 8z" /></svg></i><span>Quadro do módulo</span><small>{thumbs[i] ? 'Com desenho' : 'Em branco'}</small></a></li>
          </ul>
          {compact && tools}
          <div className="week">
            <ol>{week.map((d, k) => <li key={d} className={(days.includes(d) ? 'did' : '') + (d === today() ? ' today' : '')}><span aria-hidden="true">{'STQQSSD'[k]}</span><span className="sr">{['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'][k]}{days.includes(d) ? ', estudou' : ''}</span></li>)}</ol>
            <small>{studied >= goal ? 'Meta da semana cumprida' : `${studied} de ${count(goal, 'dia', 'dias')} da sua meta`}</small>
          </div>
          <div className="desk-total"><Bar value={pct} label="Progresso do curso" /><small>{pct}% das aulas do curso</small></div>
        </section>
      </div>
    </Study>
  );
}
