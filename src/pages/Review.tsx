import { useEffect, useRef, useState } from 'react';
import { actions, useApp } from '../data/store';
import { to } from '../app/router';
import { count, date } from '../domain/format';
import { myEnrollment, today } from '../domain/rules';
import { cardsOf, dueCards, type Card } from '../domain/study';
import type { CourseContent, Enrollment } from '../domain/types';
import { deskLink, Study } from '../study/Frame';
import { NotFound } from '../ui/bits';

export function ReviewPage({ courseId }: { courseId: string }) {
  const s = useApp(), c = s.courses.find((x) => x.id === courseId)?.live, e = myEnrollment(s, courseId);
  if (!c || !e) return <NotFound what="Página" />;
  return <Study c={c} back={deskLink(courseId)} backLabel="Mesa" title="Revisão"><Session courseId={courseId} c={c} e={e} /></Study>;
}

function Session({ courseId, c, e }: { courseId: string; c: CourseContent; e: Enrollment }) {
  const [queue, setQueue] = useState<Card[]>(() => dueCards(c, e, today())), [open, setOpen] = useState(false), [leave, setLeave] = useState<'' | 'sim' | 'nao'>('');
  const [right, setRight] = useState(0), total = useRef(queue.length), box = useRef<HTMLButtonElement>(null), timer = useRef(0), card = queue[0];
  useEffect(() => () => clearTimeout(timer.current), []);
  const answer = (knew: boolean) => {
    if (leave || !card) return;
    actions.answerCard(courseId, card.id, knew);
    setLeave(knew ? 'sim' : 'nao');
    timer.current = window.setTimeout(() => {
      setQueue((q) => (knew ? q.slice(1) : [...q.slice(1), q[0]]));
      if (knew) setRight((n) => n + 1);
      setOpen(false); setLeave(''); box.current?.focus();
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 320);
  };
  if (!card) {
    const next = cardsOf(c, e).map((k) => e.cards[k.id]?.due ?? '').filter(Boolean).sort()[0];
    return (
      <div className="study-page review-end">
        <h2>{total.current ? 'Revisão de hoje concluída' : next ? 'Nada para revisar hoje' : 'Suas cartas nascem das aulas'}</h2>
        <p>{next ? `${total.current ? `Você lembrou de ${count(total.current, 'carta', 'cartas')}. ` : ''}A próxima revisão é em ${date(next)}.` : 'Conclua uma aula ou faça um quiz, e as cartas de revisão aparecem aqui sozinhas.'}</p>
        <a className="btn" href={deskLink(courseId)}>Voltar à mesa</a>
      </div>
    );
  }
  return (
    <div className="study-page review-play">
      <p className="review-count" role="status">{right} de {total.current} lembradas</p>
      <div className="deck" style={{ ['--left' as string]: Math.min(4, queue.length - 1) }}>
        {queue.slice(1, 5).map((k, i) => <span key={k.id + i} className="deck-under" style={{ ['--i' as string]: i + 1 }} />)}
        <div key={card.id} className={`flip${open ? ' open' : ''}${leave ? ` leave-${leave}` : ''}`}>
          <button ref={box} className="face front" onClick={() => setOpen(true)} aria-expanded={open} tabIndex={open ? -1 : 0}><small>{card.topic}</small><strong>{card.front}</strong><span>Tocar para virar</span></button>
          <div className="face back-face" aria-hidden={!open} aria-live="polite">{open && <><small>Resposta</small>{card.back.length > 1 ? <ul className="points">{card.back.map((b) => <li key={b}>{b}</li>)}</ul> : <strong>{card.back[0]}</strong>}</>}</div>
        </div>
      </div>
      <div className="row review-actions">
        {open ? <><button className="btn btn-line" onClick={() => answer(false)}>Não lembrei</button><button className="btn" onClick={() => answer(true)}>Lembrei</button></>
          : <button className="btn" onClick={() => setOpen(true)}>Virar carta</button>}
      </div>
      <small>Errou, a carta volta agora. Acertou, volta em 1, 3, 7 e 14 dias.</small>
    </div>
  );
}

/** Reúne os quadros do curso em uma imagem para guardar. */
export function MapPage({ courseId }: { courseId: string }) {
  const s = useApp(), c = s.courses.find((x) => x.id === courseId)?.live, e = myEnrollment(s, courseId), [url, setUrl] = useState<string | null | undefined>();
  useEffect(() => {
    if (!c || !e) return;
    let gone = false, made = '';
    import('../study/studyMap').then((m) => m.drawMap(courseId, c, s.profile.name)).then((blob) => {
      if (gone) return;
      if (!blob) return setUrl(null);
      made = URL.createObjectURL(blob); setUrl(made);
    }).catch(() => { if (!gone) setUrl(null); });
    return () => { gone = true; if (made) URL.revokeObjectURL(made); };
  }, [courseId]);
  if (!c || !e) return <NotFound what="Página" />;
  return (
    <Study c={c} back={deskLink(courseId)} backLabel="Mesa" title="Mapa de estudo" actions={url && <a className="btn btn-small" href={url} download={`mapa-${courseId}.png`}>Baixar imagem</a>}>
      <div className="study-page map-page">
        {url ? <img src={url} alt={`Seus quadros do curso ${c.title}, reunidos`} />
          : url === null ? <div className="review-end"><h2>Seu mapa ainda está em branco</h2><p>Desenhe no quadro de um módulo, e ele aparece aqui. No fim do curso, você leva o mapa completo.</p><a className="btn" href={to('quadro', courseId, c.modules[0].id)}>Abrir primeiro quadro</a></div>
            : <p role="status">Montando seu mapa</p>}
      </div>
    </Study>
  );
}
