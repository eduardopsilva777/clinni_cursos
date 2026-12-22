import { useState } from 'react';
import { actions, useApp } from '../data/store';
import { brl, date, duration, lines, money } from '../domain/format';
import { isPaid, isSelling, monthlyRevenue, PLANS, today } from '../domain/rules';
import type { Course } from '../domain/types';
import { courseFacts, field, toast } from '../ui/bits';
import { PieceImage } from '../ui/Piece';

const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function Admin() {
  const s = useApp(), day = today(), clinics = s.clinics.filter((c) => c.status === 'em_analise'), courses = s.courses.filter((c) => c.review === 'em_analise');
  return (
    <div className="wrap page">
      <h1>Administração</h1>
      <dl className="figures">
        <div><dt>Receita mensal de mensalidades</dt><dd>{money(monthlyRevenue(s, day))}</dd></div>
        <div><dt>Clínicas vendendo</dt><dd>{s.clinics.filter((c) => isSelling(c, day)).length}</dd></div>
        <div><dt>Aguardando análise</dt><dd>{clinics.length + courses.length}</dd></div>
      </dl>
      <section className="section-sm"><h2>Clínicas para analisar</h2>
        {clinics.length ? <ul className="rows">{clinics.map((c) => (
          <li key={c.id}><div className="grow"><h3>{c.name}</h3><p>{c.city}. Responsável: {c.responsible}. Plano {PLANS[c.planId].name}.</p><p>{c.bio}</p></div>
            <div className="row"><button className="btn btn-small" onClick={() => { actions.updateClinic(c.id, { status: 'aprovada' }); toast(`${c.name} aprovada`); }}>Aprovar clínica</button><button className="btn btn-line btn-small" onClick={() => { actions.updateClinic(c.id, { status: 'recusada' }); toast(`${c.name} recusada`); }}>Recusar</button></div></li>
        ))}</ul> : <p className="muted">Nenhuma clínica na fila.</p>}
      </section>
      <section className="section-sm"><h2>Cursos para analisar</h2>
        {courses.length ? courses.map((c) => <ReviewCourse key={c.id} course={c} clinic={s.clinics.find((k) => k.id === c.clinicId)?.name ?? ''} />) : <p className="muted">Nenhum curso na fila.</p>}
      </section>
      <section className="section-sm"><h2>Mensalidades</h2>
        <div className="scroll"><table><thead><tr><th>Clínica</th><th>Plano</th><th>Valor</th><th>Situação</th><th>Simular</th></tr></thead><tbody>
          {s.clinics.map((c) => {
            const paid = isPaid(c, day);
            return <tr key={c.id}><td>{c.name}</td><td>{PLANS[c.planId].name}</td><td>{money(PLANS[c.planId].priceCents)}</td>
              <td><span className={'status ' + (c.status === 'recusada' || !paid ? 'bad' : c.status === 'em_analise' ? 'wait' : 'good')}>{c.status === 'recusada' ? 'Recusada' : c.status === 'em_analise' ? 'Em análise' : paid ? `Em dia até ${date(c.paidUntil)}` : `Vencida em ${date(c.paidUntil)}`}</span></td>
              <td>{paid ? <button className="link" onClick={() => actions.updateClinic(c.id, { paidUntil: yesterday() })}>Vencer mensalidade<span className="sr"> de {c.name}</span></button> : <button className="link" onClick={() => actions.paySubscription(c.id)}>Registrar pagamento<span className="sr"> de {c.name}</span></button>}</td></tr>;
          })}
        </tbody></table></div>
      </section>
    </div>
  );
}

function ReviewCourse({ course, clinic }: { course: Course; clinic: string }) {
  const c = course.draft, [note, setNote] = useState('');
  return (
    <article className="review" style={field(c.category)}>
      <span className="row-art"><PieceImage category={c.category} variant={c.variant} /></span>
      <div className="grow">
        <h3>{c.title}</h3><p>{clinic}. {course.live ? 'Nova versão de um curso no ar.' : 'Curso novo.'}</p><p>{c.tagline}</p><p>{courseFacts(c)}, {c.level.toLowerCase()}, {brl(c.priceCents)}, com {c.instructor || 'instrução não informada'}</p>
        <details><summary>Ver conteúdo completo</summary>
          {lines(c.outcomes).length > 0 && <><h4>Resultados prometidos</h4><ul>{lines(c.outcomes).map((o) => <li key={o}>{o}</li>)}</ul></>}
          {c.modules.map((m) => (
            <div key={m.id}><h4>{m.title}</h4>
              <ul>{m.lessons.map((l) => <li key={l.id}><strong>{l.title}</strong>, {duration(l.minutes)}{l.free && ', grátis'}. {[...lines(l.points), ...lines(l.checklist)].join('; ')}{l.videoUrl && <> Vídeo: <span className="url">{l.videoUrl}</span></>}</li>)}
                {m.quiz.map((q) => <li key={q.id}>Quiz: {q.text} Resposta: {q.options[q.answer]}</li>)}</ul></div>
          ))}
        </details>
        <label>Motivo, se recusar<input id={`motivo-${course.id}`} value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <div className="row">
          <button className="btn btn-small" onClick={() => { actions.reviewCourse(course.id, true, ''); toast('Curso aprovado'); }}>Aprovar curso</button>
          <button className="btn btn-line btn-small" onClick={() => { if (!note.trim()) return toast('Escreva o motivo para a clínica poder corrigir.'); actions.reviewCourse(course.id, false, note.trim()); toast('Curso recusado'); }}>Recusar curso</button>
        </div>
      </div>
    </article>
  );
}
