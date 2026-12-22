import { useEffect, useRef, useState } from 'react';
import { actions, useApp } from '../data/store';
import { go, to } from '../app/router';
import { count, lines } from '../domain/format';
import { canWatch, certificateReady, lessonsOf, myEnrollment, PASS_MARK, progress, scoreQuiz } from '../domain/rules';
import { clock, marksOf } from '../domain/study';
import type { Enrollment, Lesson } from '../domain/types';
import type { BoardHandle } from '../study/Board';
import { Board, deskLink, Study, useNarrow } from '../study/Frame';
import { Player, type PlayerHandle } from '../study/Player';
import { Lock, NotFound, Star, toast } from '../ui/bits';

type Mode = 'video' | 'dois' | 'quadro';
let lastMode: Mode = 'dois';
const SPLIT = 'clinni-divisao', clampSplit = (n: number) => Math.min(68, Math.max(28, Math.round(n)));
const readSplit = () => { try { return clampSplit(Number(localStorage.getItem(SPLIT)) || 44); } catch { return 44; } };

export function LessonPage({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const s = useApp(), c = s.courses.find((x) => x.id === courseId)?.live, e = myEnrollment(s, courseId);
  const all = c ? lessonsOf(c) : [], i = all.findIndex((l) => l.id === lessonId), l = all[i];
  const narrow = useNarrow(), [mode, setMode] = useState<Mode>(narrow ? 'video' : lastMode), [ticks, setTicks] = useState<string[]>([]);
  const [split, setSplit] = useState(readSplit), [hidden, setHidden] = useState(narrow), area = useRef<HTMLDivElement>(null);
  const resize = (n: number) => { const v = clampSplit(n); setSplit(v); try { localStorage.setItem(SPLIT, String(v)); } catch { /* vale só agora */ } };
  const player = useRef<PlayerHandle>(null), board = useRef<BoardHandle | null>(null), waiting = useRef<(() => void) | null>(null);
  useEffect(() => { if (e && l && e.lastLessonId !== l.id) actions.updateEnrollment(courseId, { lastLessonId: l.id }); }, [courseId, l?.id, !e]);
  if (!c || !l) return <NotFound what="Aula" />;
  const back = e ? deskLink(courseId) : to('curso', courseId), backLabel = e ? 'Mesa' : 'Curso';
  if (!canWatch(l, e)) return (
    <Study c={c} back={back} backLabel={backLabel} title={c.title}><div className="study-page"><div className="locked"><Lock /><h2>Esta aula faz parte do curso completo</h2><p>Compre o curso para liberar as {all.length} aulas, a mesa de estudo, os quizzes e o certificado.</p><a className="btn" href={to('comprar', courseId)}>Comprar curso</a></div></div></Study>
  );
  const show: Mode = narrow && mode === 'dois' ? 'video' : mode, done = !!e?.done.includes(l.id), mod = c.modules.find((m) => m.lessons.includes(l))!;
  const pick = (m: Mode) => { setMode(m); if (!narrow) lastMode = m; };
  const paste = (title: string, text: string[]) => {
    const run = () => board.current?.paste(title, text);
    if (show !== 'video' && board.current) return run();
    waiting.current = run; pick(narrow ? 'quadro' : 'dois');
  };
  const complete = () => { if (!done) { actions.toggleLesson(courseId, l.id); toast('Aula concluída'); } go('mesa', courseId); };
  const checklist = lines(l.checklist), points = lines(l.points), marks = marksOf(e, l.id);
  return (
    <Study c={c} fixed={!narrow} back={back} backLabel={backLabel} title={l.title}
      actions={<>
        {narrow ? <button className="btn btn-line btn-small" onClick={() => pick('quadro')}>Abrir quadro</button> : (
          <div className="modes" role="group" aria-label="Como ver a aula">{([['video', 'Vídeo'], ['dois', 'Lado a lado'], ['quadro', 'Quadro']] as const).map(([m, t]) => <button key={m} aria-pressed={show === m} onClick={() => pick(m)}>{t}</button>)}</div>
        )}
        {e ? <button className="btn btn-small" onClick={complete}>{done ? 'Voltar à mesa' : 'Concluir aula'}</button> : <a className="btn btn-small" href={to('comprar', courseId)}>Comprar curso</a>}
      </>}>
      <div ref={area} className={`split mode-${show}`} style={{ ['--split' as string]: `${split}%` }}>
        <div className="split-video">
          <div className={'player-box' + (hidden && show === 'quadro' ? ' is-hidden' : '')}>
            <Player ref={player} c={c} l={l} marks={marks.flatMap((m) => (m.at === null ? [] : [m.at]))} />
            {show === 'quadro' && <button className="float-hide" onClick={() => setHidden(!hidden)}>{hidden ? 'Mostrar vídeo' : 'Esconder vídeo'}</button>}
          </div>
          <div className="lesson-cols">
            {e && <Notes courseId={courseId} l={l} e={e} player={player} paste={paste} />}
            {points.length > 0 && <section><h2>Nesta aula</h2><ul className="points">{points.map((p) => <li key={p}>{p}</li>)}</ul><button className="link" onClick={() => paste(l.title, points)}>Colar resumo no quadro</button></section>}
            {checklist.length > 0 && (
              <section><h2>Lista de conferência</h2>
                <div className="checklist">{checklist.map((x) => <label key={x}><input type="checkbox" checked={ticks.includes(x)} onChange={() => setTicks(ticks.includes(x) ? ticks.filter((t) => t !== x) : [...ticks, x])} />{x}</label>)}</div>
              </section>
            )}
            {done && <section><h2>Aula concluída</h2><button className="btn btn-line btn-small" onClick={() => actions.toggleLesson(courseId, l.id)}>Marcar como não concluída</button></section>}
            {e && progress(c, e) >= 50 && <Opinion courseId={courseId} e={e} />}
          </div>
        </div>
        {show === 'dois' && (
          <div className="splitter" role="separator" aria-orientation="vertical" aria-label="Largura do vídeo" aria-valuenow={split} aria-valuemin={28} aria-valuemax={68} tabIndex={0}
            onPointerDown={(ev) => ev.currentTarget.setPointerCapture(ev.pointerId)}
            onPointerMove={(ev) => { if (!ev.currentTarget.hasPointerCapture(ev.pointerId) || !area.current) return; const b = area.current.getBoundingClientRect(); resize(((ev.clientX - b.left) / b.width) * 100); }}
            onKeyDown={(ev) => { if (ev.key === 'ArrowLeft') resize(split - 3); else if (ev.key === 'ArrowRight') resize(split + 3); else return; ev.preventDefault(); }}><i /></div>
        )}
        {show !== 'video' && (
          <div className="split-board">
            {narrow && <button className="btn board-close" onClick={() => pick('video')}>Fechar quadro</button>}
            <Board courseId={courseId} content={c} module={mod} onReady={(h) => { board.current = h; waiting.current?.(); waiting.current = null; }} />
          </div>
        )}
      </div>
    </Study>
  );
}

function Notes({ courseId, l, e, player, paste }: { courseId: string; l: Lesson; e: Enrollment; player: { current: PlayerHandle | null }; paste: (t: string, x: string[]) => void }) {
  const [text, setText] = useState(''), at = useRef<number | null>(null), list = marksOf(e, l.id);
  return (
    <section className="notes">
      <h2>Suas notas</h2>
      <form onSubmit={(ev) => { ev.preventDefault(); if (!text.trim()) return; actions.addMark(courseId, l.id, at.current ?? player.current?.time() ?? 0, text); setText(''); at.current = null; }}>
        <label className="sr" htmlFor="nota">Nova nota neste momento do vídeo</label>
        <input id="nota" value={text} placeholder="Anotar neste momento do vídeo" autoComplete="off"
          onChange={(ev) => { if (!text) at.current = player.current?.time() ?? 0; setText(ev.target.value); }} />
        <button className="btn btn-small">Anotar</button>
      </form>
      {list.length > 0 && <ul>{list.map((m) => (
        <li key={m.id}>
          {m.at === null ? <span className="stamp">Nota</span> : <button className="stamp" onClick={() => player.current?.seek(m.at!)} aria-label={`Ir para ${clock(m.at)}`}>{clock(m.at)}</button>}
          <p>{m.text}</p>
          <button className="icon" aria-label="Colar nota no quadro" title="Colar no quadro" onClick={() => paste(m.at === null ? l.title : `${l.title}, ${clock(m.at)}`, [m.text])}><svg className="check" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4h12v8l-4 4H4zM12 16v-4h4" /></svg></button>
          <button className="icon" aria-label="Apagar nota" title="Apagar" onClick={() => actions.removeMark(courseId, m.id)}><svg className="check" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg></button>
        </li>
      ))}</ul>}
    </section>
  );
}

function Opinion({ courseId, e }: { courseId: string; e: Enrollment }) {
  const [stars, setStars] = useState(e.review?.stars ?? 0), [text, setText] = useState(e.review?.text ?? '');
  return (
    <form className="opinion" onSubmit={(ev) => { ev.preventDefault(); if (!stars) return toast('Escolha de 1 a 5 estrelas.'); actions.updateEnrollment(courseId, { review: { stars, text: text.trim() } }); toast('Avaliação publicada'); }}>
      <h2>O que está achando do curso?</h2>
      <div className="stars" role="radiogroup" aria-label="Nota">{[1, 2, 3, 4, 5].map((n) => <label key={n}><input type="radio" name="nota-curso" checked={stars === n} onChange={() => setStars(n)} aria-label={count(n, 'estrela', 'estrelas')} /><Star off={n > stars} /></label>)}</div>
      <label>Comentário<textarea id="comentario" rows={2} value={text} onChange={(ev) => setText(ev.target.value)} /></label>
      <button className="btn btn-line">{e.review ? 'Atualizar avaliação' : 'Publicar avaliação'}</button>
    </form>
  );
}

export function BoardPage({ courseId, moduleId }: { courseId: string; moduleId: string }) {
  const s = useApp(), c = s.courses.find((x) => x.id === courseId)?.live, m = c?.modules.find((x) => x.id === moduleId);
  if (!c || !m || !myEnrollment(s, courseId)) return <NotFound what="Página" />;
  return <Study c={c} fixed back={deskLink(courseId)} backLabel="Mesa" title={`Quadro: ${m.title}`}><Board courseId={courseId} content={c} module={m} /></Study>;
}

export function QuizPage({ courseId, moduleId }: { courseId: string; moduleId: string }) {
  const s = useApp(), c = s.courses.find((x) => x.id === courseId)?.live, e = myEnrollment(s, courseId), m = c?.modules.find((x) => x.id === moduleId);
  const [ans, setAns] = useState<Record<string, number>>({}), [sent, setSent] = useState(false), out = useRef<HTMLDivElement>(null);
  useEffect(() => { if (sent) out.current?.focus(); }, [sent]);
  if (!c || !e || !m?.quiz.length) return <NotFound what="Página" />;
  const score = scoreQuiz(m.quiz, ans), ok = score >= PASS_MARK, ready = certificateReady(c, e);
  return (
    <Study c={c} back={deskLink(courseId)} backLabel="Mesa" title={`Quiz: ${m.title}`}>
      <form className="study-page quiz" onSubmit={(ev) => { ev.preventDefault(); setSent(true); actions.saveQuiz(courseId, m.id, score); }}>
        {!sent && <p>Acerte {PASS_MARK}% ou mais para passar. Dá para tentar de novo quantas vezes quiser. As perguntas viram cartas de revisão.</p>}
        {sent && (
          <div className={'result' + (ok ? ' ok' : '')} ref={out} tabIndex={-1}>
            <strong>{ok ? `Aprovado com ${score}%` : `Você acertou ${score}%`}</strong>
            <p>{ok ? (ready ? 'Aulas e quizzes completos. Seu certificado está pronto.' : 'Volte à mesa para ver a peça avançar.') : 'Reveja as respostas marcadas e tente de novo.'}</p>
            <div className="row">
              {ok ? <>{ready && <a className="btn" href={to('certificado', courseId)}>Ver certificado</a>}<a className={'btn' + (ready ? ' btn-line' : '')} href={deskLink(courseId)}>Voltar à mesa</a></>
                : <button type="button" className="btn" onClick={() => { setAns({}); setSent(false); }}>Tentar de novo</button>}
            </div>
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
    </Study>
  );
}
