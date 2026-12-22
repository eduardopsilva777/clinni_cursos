import { useEffect, useRef, useState } from 'react';
import { actions, useApp } from '../data/store';
import { CATEGORIES } from '../domain/categories';
import { date } from '../domain/format';
import { myEnrollment } from '../domain/rules';
import { PINS } from '../domain/study';
import type { CourseContent } from '../domain/types';
import { deskLink, Study } from '../study/Frame';
import { TEMPLATES, templateUrl } from '../study/templates';
import { DRILLS, regionAt, roundsFor } from '../study/training';
import type { DrillScene } from '../three/relief';
import { NotFound } from '../ui/bits';
import { calmMotion, canUse3D } from '../ui/Piece';
import { PinArt } from '../ui/PinArt';

export function TrainingPage({ courseId }: { courseId: string }) {
  const s = useApp(), c = s.courses.find((x) => x.id === courseId)?.live, e = myEnrollment(s, courseId);
  if (!c || !e) return <NotFound what="Página" />;
  return <Study c={c} fixed back={deskLink(courseId)} backLabel="Mesa" title={`Treino: ${DRILLS[c.category].title}`}><Drill courseId={courseId} c={c} best={e.training} /></Study>;
}

function Drill({ courseId, c, best }: { courseId: string; c: CourseContent; best: number | null }) {
  const drill = DRILLS[c.category], canvas = useRef<HTMLCanvasElement>(null), scene = useRef<DrillScene | null>(null), [flat, setFlat] = useState(() => !canUse3D());
  const [rounds, setRounds] = useState(() => roundsFor(drill.targets)), [i, setI] = useState(0), [misses, setMisses] = useState(0), [first, setFirst] = useState(0);
  const [solved, setSolved] = useState(false), [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null), [marks, setMarks] = useState<[number, number][]>([]), next = useRef<HTMLButtonElement>(null);
  const round = rounds[i], over = !round, score = Math.round((first / rounds.length) * 100);

  const solve = (at: [number, number], easy: boolean) => {
    setSolved(true); if (easy) setFirst((n) => n + 1);
    setMarks((m) => [...m, at]); scene.current?.glow(null); scene.current?.place(...at); scene.current?.finish((i + 1) / rounds.length);
    setMsg({ ok: true, text: `${round.target.name}. ${round.target.fact}` });
  };
  const pick = (x: number, y: number) => {
    if (over || solved || round.kind !== 'achar') return;
    const got = regionAt(drill.targets, x, y);
    if (got === round.target) return solve([x, y], misses === 0);
    scene.current?.miss(x, y);
    const n = misses + 1; setMisses(n);
    if (n >= 2) scene.current?.glow(round.target.at[0]);
    setMsg({ ok: false, text: `${got ? `Aqui é ${got.name.toLowerCase()}.` : 'Aqui não há ponto do treino.'} ${n >= 2 ? 'Veja o lugar destacado.' : 'Tente de novo.'}` });
  };
  const live = useRef(pick); live.current = pick;
  const say = (id: string) => {
    if (solved) return;
    if (id === round.target.id) return solve(round.target.at[0], misses === 0);
    setMisses(misses + 1); setMsg({ ok: false, text: `Não é ${drill.targets.find((t) => t.id === id)!.name.toLowerCase()}. Tente de novo.` });
  };
  const go = () => {
    const n = i + 1; setI(n); setMisses(0); setSolved(false); setMsg(null);
    if (rounds[n]?.kind === 'nomear') scene.current?.glow(rounds[n].target.at[0]);
    if (!rounds[n]) actions.saveTraining(courseId, score);
  };
  const again = () => { setRounds(roundsFor(drill.targets)); setI(0); setMisses(0); setFirst(0); setSolved(false); setMsg(null); setMarks([]); scene.current?.clear(); };
  useEffect(() => { if (solved) next.current?.focus(); }, [solved]);
  useEffect(() => {
    if (flat) return;
    let gone = false;
    import('../three/relief').then((m) => { if (!gone && canvas.current) scene.current = m.drillScene(canvas.current, calmMotion(), drill.mold, c.category, CATEGORIES[c.category].field, (x, y) => live.current(x, y)); }).catch(() => { if (!gone) setFlat(true); });
    return () => { gone = true; scene.current?.dispose(); scene.current = null; };
  }, [flat]);

  const t = TEMPLATES[drill.mold], glow = !over && !solved && (round.kind === 'nomear' || misses >= 2) ? round.target.at[0] : null;
  return (
    <div className="drill">
      {flat ? (
        <svg className="drill-flat" viewBox={`0 0 ${t.w} ${t.h}`} aria-hidden="true" onClick={(ev) => { const b = ev.currentTarget, p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(b.getScreenCTM()!.inverse()); pick(p.x, p.y); }}>
          <image href={templateUrl(drill.mold)} width={t.w} height={t.h} />{marks.map(([x, y], k) => <circle key={k} cx={x} cy={y} r="11" fill="#c8143c" />)}{glow && <circle cx={glow[0]} cy={glow[1]} r="24" fill="none" stroke="#c8143c" strokeWidth="6" />}
        </svg>
      ) : <canvas ref={canvas} className="drill-canvas" aria-hidden="true" />}
      <section className="drill-panel" aria-live="polite">
        {over ? (
          <><h2>{score === 100 ? 'Treino sem nenhum erro' : `${first} de ${rounds.length} na primeira tentativa`}</h2>
            <p>{score === 100 ? 'Você conhece cada ponto de cor.' : 'Refaça para fixar os pontos que escaparam. A ordem muda a cada treino.'}</p>
            <div className="row"><button className="btn" onClick={again}>Treinar de novo</button><a className="btn btn-line" href={deskLink(courseId)}>Voltar à mesa</a></div></>
        ) : (
          <><small>Etapa {i + 1} de {rounds.length}{best !== null && `. Seu melhor: ${best}%`}</small>
            <h2>{round.kind === 'achar' ? `Toque em: ${round.target.name}` : 'Qual é o ponto destacado?'}</h2>
            {round.kind === 'nomear' && !solved && <div className="drill-options">{round.options.map((o) => <button key={o.id} className="btn btn-line" onClick={() => say(o.id)}>{o.name}</button>)}</div>}
            {msg ? <p className={msg.ok ? 'drill-ok' : 'drill-no'}>{msg.text}</p> : round.kind === 'achar' && <p>Arraste para girar o relevo e ver melhor.</p>}
            {solved ? <button ref={next} className="btn" onClick={go}>{i + 1 < rounds.length ? 'Próximo ponto' : 'Ver resultado'}</button>
              : round.kind === 'achar' && <button className="link" onClick={() => { setMisses(2); scene.current?.glow(null); solve(round.target.at[0], false); }}>Mostrar onde fica</button>}</>
        )}
      </section>
    </div>
  );
}

export function PinsPage({ courseId }: { courseId: string }) {
  const s = useApp(), c = s.courses.find((x) => x.id === courseId)?.live, e = myEnrollment(s, courseId);
  if (!c || !e) return <NotFound what="Página" />;
  const n = Object.keys(e.pins).length;
  return (
    <Study c={c} back={deskLink(courseId)} backLabel="Mesa" title="Pins">
      <div className="study-page pins-page">
        <h2>{n === 0 ? 'Seu primeiro pin está a uma aula daqui' : `${n} de ${PINS.length} pins na sua bandeja`}</h2>
        <ul>{PINS.map((p) => <li key={p.id} className={p.id in e.pins ? 'won' : ''}><PinArt id={p.id} won={p.id in e.pins} /><h3>{p.name}</h3><p>{p.how}</p><small>{p.id in e.pins ? `Ganho em ${date(e.pins[p.id])}` : 'Ainda em gesso'}</small></li>)}</ul>
      </div>
    </Study>
  );
}
