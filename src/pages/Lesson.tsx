import { useEffect, useRef, useState, type ReactNode } from 'react';
import { actions, useApp } from '../data/store';
import { go, to } from '../app/router';
import { count, duration, lines } from '../domain/format';
import { canWatch, certificateReady, lessonsOf, myEnrollment, PASS_MARK, progress, scoreQuiz } from '../domain/rules';
import type { CourseContent, Enrollment, Lesson } from '../domain/types';
import { parseVideo } from '../domain/video';
import { Bar, Check, field, Lock, NotFound, Star, toast } from '../ui/bits';
import { Piece3D } from '../ui/Piece';

function Room({ id, c, e, current, children }: { id: string; c: CourseContent; e?: Enrollment; current: string; children: ReactNode }) {
  const pct = progress(c, e);
  return (
    <div className="room" style={field(c.category)}>
      <div className="room-main">{children}</div>
      <aside className="room-side">
        <a href={to('curso', id)}><strong>{c.title}</strong></a>
        {e && <><Bar value={pct} label="Progresso do curso" /><p className="muted">{pct}% concluído</p></>}
        {c.modules.map((m, i) => (
          <section key={m.id}>
            <h2>{i + 1}. {m.title}</h2>
            <ul>
              {m.lessons.map((l) => {
                const done = e?.done.includes(l.id), open = canWatch(l, e);
                return <li key={l.id}>{open
                  ? <a href={to('aula', id, l.id)} aria-current={l.id === current ? 'page' : undefined}><i className={'dot' + (done ? ' done' : '')}>{done && <Check />}</i><span>{l.title}{done && <span className="sr"> (concluída)</span>}</span><small>{duration(l.minutes)}</small></a>
                  : <div><i className="dot"><Lock /></i><span>{l.title}</span><small>{duration(l.minutes)}</small></div>}</li>;
              })}
              {m.quiz.length > 0 && <li>{e
                ? <a href={to('quiz', id, m.id)} aria-current={m.id === current ? 'page' : undefined}><i className={'dot' + ((e.quiz[m.id] ?? 0) >= PASS_MARK ? ' done' : '')}>{(e.quiz[m.id] ?? 0) >= PASS_MARK && <Check />}</i><span>Quiz do módulo</span><small>{m.id in e.quiz ? `${e.quiz[m.id]}%` : count(m.quiz.length, 'pergunta', 'perguntas')}</small></a>
                : <div><i className="dot"><Lock /></i><span>Quiz do módulo</span></div>}</li>}
            </ul>
          </section>
        ))}
        {certificateReady(c, e) ? <a className="btn" href={to('certificado', id)}>Ver certificado</a> : !e && <a className="btn" href={to('comprar', id)}>Comprar curso</a>}
      </aside>
    </div>
  );
}

export function LessonPage({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const s = useApp(), c = s.courses.find((x) => x.id === courseId)?.live, e = myEnrollment(s, courseId);
  const all = c ? lessonsOf(c) : [], i = all.findIndex((l) => l.id === lessonId), l = all[i];
  useEffect(() => { if (e && l && e.lastLessonId !== l.id) actions.updateEnrollment(courseId, { lastLessonId: l.id }); }, [courseId, l?.id, !e]);
  const [note, setNote] = useState(e?.notes[lessonId] ?? ''), [ticks, setTicks] = useState<string[]>([]);
  if (!c || !l) return <NotFound what="Aula" />;
  if (!canWatch(l, e)) return (
    <Room id={courseId} c={c} current={l.id}><div className="locked"><Lock /><h1>Esta aula faz parte do curso completo</h1><p>Compre o curso para liberar as {all.length} aulas, os quizzes e o certificado.</p><a className="btn" href={to('comprar', courseId)}>Comprar curso</a></div></Room>
  );
  const done = !!e?.done.includes(l.id), mod = c.modules.find((m) => m.lessons.includes(l))!, lastOfModule = mod.lessons[mod.lessons.length - 1] === l;
  const goNext = () => {
    if (lastOfModule && mod.quiz.length && (e?.quiz[mod.id] ?? 0) < PASS_MARK) go('quiz', courseId, mod.id);
    else if (all[i + 1]) go('aula', courseId, all[i + 1].id);
    else go('meus-cursos');
  };
  const complete = () => { if (!done) { actions.toggleLesson(courseId, l.id); toast('Aula concluída'); } goNext(); };
  const checklist = lines(l.checklist), video = parseVideo(l.videoUrl);
  return (
    <Room id={courseId} c={c} e={e} current={l.id}>
      {video?.kind === 'embed' ? <div className="player"><iframe src={video.src} title={l.title} allow="fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>
        : video ? <div className="player"><video src={video.src} controls playsInline /></div>
          : <DemoPlayer c={c} l={l} />}
      <div className="lesson-head">
        <h1>{l.title}</h1>
        {e ? <div className="row"><button className="btn" onClick={complete}>{done ? 'Próxima' : 'Concluir e continuar'}</button>{done && <button className="btn btn-line" onClick={() => actions.toggleLesson(courseId, l.id)}>Marcar como não concluída</button>}</div>
          : <a className="btn" href={to('comprar', courseId)}>Comprar curso</a>}
      </div>
      <div className="lesson-cols">
        {lines(l.points).length > 0 && <section><h2>Nesta aula</h2><ul className="points">{lines(l.points).map((p) => <li key={p}>{p}</li>)}</ul></section>}
        {checklist.length > 0 && (
          <section><h2>Lista de conferência</h2>
            <div className="checklist">{checklist.map((x) => <label key={x}><input type="checkbox" checked={ticks.includes(x)} onChange={() => setTicks(ticks.includes(x) ? ticks.filter((t) => t !== x) : [...ticks, x])} />{x}</label>)}</div>
          </section>
        )}
        {e && <section className="notes"><h2><label htmlFor="anotacoes">Suas anotações</label></h2><textarea id="anotacoes" rows={5} value={note} onChange={(ev) => { setNote(ev.target.value); actions.saveNote(courseId, l.id, ev.target.value); }} placeholder="Escreva o que quer lembrar no atendimento" /><small>Salvas automaticamente, só você vê.</small></section>}
        {e && progress(c, e) >= 50 && <Opinion courseId={courseId} e={e} />}
      </div>
    </Room>
  );
}

function Opinion({ courseId, e }: { courseId: string; e: Enrollment }) {
  const [stars, setStars] = useState(e.review?.stars ?? 0), [text, setText] = useState(e.review?.text ?? '');
  return (
    <form className="opinion" onSubmit={(ev) => { ev.preventDefault(); if (!stars) return toast('Escolha de 1 a 5 estrelas.'); actions.updateEnrollment(courseId, { review: { stars, text: text.trim() } }); toast('Avaliação publicada'); }}>
      <h2>O que está achando do curso?</h2>
      <div className="stars" role="radiogroup" aria-label="Nota">{[1, 2, 3, 4, 5].map((n) => <label key={n}><input type="radio" name="nota" checked={stars === n} onChange={() => setStars(n)} aria-label={count(n, 'estrela', 'estrelas')} /><Star off={n > stars} /></label>)}</div>
      <label>Comentário<textarea id="comentario" rows={2} value={text} onChange={(ev) => setText(ev.target.value)} /></label>
      <button className="btn btn-line">{e.review ? 'Atualizar avaliação' : 'Publicar avaliação'}</button>
    </form>
  );
}

/** Ocupa o lugar do vídeo enquanto a clínica não envia o link: tópicos da aula com a peça em cena. */
function DemoPlayer({ c, l }: { c: CourseContent; l: Lesson }) {
  const scenes = [l.title, ...lines(l.points)], total = scenes.length * 6;
  const [t, setT] = useState(0), [on, setOn] = useState(false), [rate, setRate] = useState(1), last = useRef(0);
  useEffect(() => {
    if (!on) return;
    last.current = performance.now();
    const h = setInterval(() => {
      const now = performance.now(), dt = ((now - last.current) / 1000) * rate;
      last.current = now;
      setT((x) => Math.min(total, x + dt));
    }, 100);
    return () => clearInterval(h);
  }, [on, rate, total]);
  useEffect(() => { if (t >= total) setOn(false); }, [t, total]);
  const i = Math.min(scenes.length - 1, Math.floor(t / 6)), clock = (x: number) => `0:${String(Math.floor(x)).padStart(2, '0')}`;
  const toggle = () => { if (t >= total) setT(0); setOn(!on); };
  return (
    <div className="player demo-player">
      <div className="demo-art"><Piece3D category={c.category} variant={c.variant} spin={on ? 2 : 0.4} /></div>
      <p className="demo-line" key={i}>{scenes[i]}</p>
      <span className="demo-tag">Vídeo de demonstração</span>
      <div className="controls">
        <button onClick={toggle} aria-label={on ? 'Pausar' : 'Reproduzir'}><svg viewBox="0 0 20 20" aria-hidden="true">{on ? <path d="M5 3h4v14H5zM11 3h4v14h-4z" /> : <path d="M5 3v14l12-7z" />}</svg></button>
        <input type="range" min={0} max={total} step={0.1} value={t} onChange={(e) => setT(+e.target.value)} aria-label="Posição do vídeo" aria-valuetext={clock(t)} style={{ ['--p' as string]: `${(t / total) * 100}%` }} />
        <span>{clock(t)} de {clock(total)}</span>
        <button onClick={() => setRate(rate === 2 ? 1 : rate + 0.5)} aria-label={`Velocidade ${rate} vezes`}>{rate.toLocaleString('pt-BR')}x</button>
      </div>
    </div>
  );
}

export function QuizPage({ courseId, moduleId }: { courseId: string; moduleId: string }) {
  const s = useApp(), c = s.courses.find((x) => x.id === courseId)?.live, e = myEnrollment(s, courseId), m = c?.modules.find((x) => x.id === moduleId);
  const [ans, setAns] = useState<Record<string, number>>({}), [sent, setSent] = useState(false), out = useRef<HTMLDivElement>(null);
  useEffect(() => { if (sent) { out.current?.focus(); } }, [sent]);
  if (!c || !e || !m?.quiz.length) return <NotFound what="Quiz" />;
  const score = scoreQuiz(m.quiz, ans), ok = score >= PASS_MARK, nextM = c.modules[c.modules.indexOf(m) + 1], ready = certificateReady(c, e);
  return (
    <Room id={courseId} c={c} e={e} current={m.id}>
      <form className="quiz" onSubmit={(ev) => { ev.preventDefault(); setSent(true); actions.saveQuiz(courseId, m.id, score); }}>
        <h1>Quiz: {m.title}</h1>
        {!sent && <p>Acerte {PASS_MARK}% ou mais para passar. Dá para tentar de novo quantas vezes quiser.</p>}
        {sent && (
          <div className={'result' + (ok ? ' ok' : '')} ref={out} tabIndex={-1}>
            <strong>{ok ? `Aprovado com ${score}%` : `Você acertou ${score}%`}</strong>
            <p>{ok ? (ready ? 'Aulas e quizzes completos. Seu certificado está pronto.' : 'Siga para a próxima parte do curso.') : 'Reveja as respostas marcadas e tente de novo.'}</p>
            {ok ? (ready ? <a className="btn" href={to('certificado', courseId)}>Ver certificado</a> : nextM ? <a className="btn" href={to('aula', courseId, nextM.lessons[0].id)}>Ir para {nextM.title}</a> : <a className="btn" href={to('meus-cursos')}>Voltar aos meus cursos</a>)
              : <button type="button" className="btn" onClick={() => { setAns({}); setSent(false); }}>Tentar de novo</button>}
          </div>
        )}
        {m.quiz.map((q, n) => (
          <fieldset key={q.id} disabled={sent}><legend>{n + 1}. {q.text}</legend>
            {q.options.map((o, k) => (
              <label key={k} className={'opt' + (sent && ans[q.id] === k ? (k === q.answer ? ' right' : ' wrong') : '')}>
                <input type="radio" name={q.id} required checked={ans[q.id] === k} onChange={() => setAns({ ...ans, [q.id]: k })} /><span>{o}{sent && ans[q.id] === k && <small>{k === q.answer ? 'Correta' : 'Incorreta'}</small>}</span>
              </label>
            ))}
          </fieldset>
        ))}
        {!sent && <button className="btn">Enviar respostas</button>}
      </form>
    </Room>
  );
}
