import { actions, useApp } from '../data/store';
import { go, to } from '../app/router';
import { brl, count, date, money } from '../domain/format';
import { isPaid, PLANS, progress, today } from '../domain/rules';
import type { Course, PlanId } from '../domain/types';
import { Bar, courseFacts, Empty, field, toast } from '../ui/bits';
import { PieceImage } from '../ui/Piece';
import { planLimit } from './ForClinics';

export function courseStatus(c: Course): [string, string] {
  if (c.review === 'em_analise') return [c.live ? 'No ar, nova versão em análise' : 'Em análise', 'wait'];
  if (c.review === 'recusado') return [c.live ? 'No ar, nova versão recusada' : 'Recusado', 'bad'];
  if (c.review === 'rascunho') return [c.live ? 'No ar, com alterações não enviadas' : 'Rascunho', ''];
  return ['No ar', 'good'];
}

export function ClinicPanel({ tab }: { tab: string }) {
  const s = useApp(), clinic = s.clinics.find((c) => c.id === s.activeClinicId) ?? s.clinics[0], paid = isPaid(clinic, today());
  const courses = s.courses.filter((c) => c.clinicId === clinic.id), ids = new Set(courses.map((c) => c.id));
  const sales = s.enrollments.filter((e) => ids.has(e.courseId)).sort((a, b) => b.date.localeCompare(a.date));
  const tabs = [['cursos', 'Cursos'], ['alunos', 'Alunos'], ['assinatura', 'Mensalidade']] as const;
  return (
    <div className="wrap page">
      <div className="panel-head">
        <h1>{clinic.name}</h1>
        <label>Ver como<select id="clinica-ativa" value={clinic.id} onChange={(e) => actions.setActiveClinic(e.target.value)}>{s.clinics.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      </div>
      {clinic.status === 'em_analise' && <p className="alert">Seu cadastro está em análise. Você já pode montar cursos, e eles aparecem na vitrine depois da aprovação.</p>}
      {clinic.status === 'recusada' && <p className="alert bad">O cadastro foi recusado, e os cursos não aparecem na vitrine.</p>}
      {!paid && <p className="alert bad">Mensalidade vencida em {date(clinic.paidUntil)}. Seus cursos saíram da vitrine; quem já comprou continua assistindo. <a href={to('painel-clinica', 'assinatura')}>Regularizar mensalidade</a></p>}
      <dl className="figures">
        <div><dt>Vendas</dt><dd>{money(sales.reduce((n, e) => n + e.paidCents, 0))}</dd></div>
        <div><dt>Alunos</dt><dd>{new Set(sales.map((e) => e.studentId)).size}</dd></div>
        <div><dt>Cursos no ar</dt><dd>{clinic.status === 'aprovada' && paid ? courses.filter((c) => c.live).length : 0}</dd></div>
      </dl>
      <nav className="tabs" aria-label="Painel da clínica">{tabs.map(([id, t]) => <a key={id} href={to('painel-clinica', id)} aria-current={tab === id ? 'page' : undefined}>{t}</a>)}</nav>
      {tab === 'cursos' && (
        <section>
          <div className="head"><h2>Cursos</h2><button className="btn" onClick={() => go('editar-curso', actions.createCourse(clinic.id))}>Criar curso</button></div>
          {courses.length ? <ul className="rows">{courses.map((c) => {
            const [label, tone] = courseStatus(c);
            return (
              <li key={c.id} style={field(c.draft.category)}>
                <span className="row-art"><PieceImage category={c.draft.category} variant={c.draft.variant} /></span>
                <div className="grow"><h3>{c.draft.title || 'Curso sem título'}</h3><p>{courseFacts(c.draft)}, {brl(c.draft.priceCents)}</p>{c.review === 'recusado' && c.reviewNote && <p className="bad-text">Motivo: {c.reviewNote}</p>}</div>
                <span className={'status ' + tone}>{label}</span>
                <span className="row-n">{count(sales.filter((e) => e.courseId === c.id).length, 'venda', 'vendas')}</span>
                <a className="btn btn-line btn-small" href={to('editar-curso', c.id)}>Editar<span className="sr"> {c.draft.title}</span></a>
              </li>
            );
          })}</ul> : <Empty title="Crie o primeiro curso"><p>Comece pelo título e por um módulo. Você só envia para análise quando estiver pronto.</p></Empty>}
        </section>
      )}
      {tab === 'alunos' && (
        <section><h2>Alunos</h2>
          {sales.length ? (
            <div className="scroll"><table><thead><tr><th>Aluno</th><th>Curso</th><th>Compra</th><th>Valor</th><th>Progresso</th></tr></thead>
              <tbody>{sales.map((e) => {
                const c = courses.find((x) => x.id === e.courseId)!, p = c.live ? progress(c.live, e) : 0;
                return <tr key={e.id}><td>{e.studentName}</td><td>{c.live?.title}</td><td>{date(e.date)}</td><td>{money(e.paidCents)}</td><td><span className="cell-bar"><Bar value={p} label={`Progresso de ${e.studentName}`} />{p}%</span></td></tr>;
              })}</tbody></table></div>
          ) : <Empty title="Nenhum aluno ainda"><p>Quem comprar seus cursos aparece aqui, com o progresso de cada um.</p></Empty>}
        </section>
      )}
      {tab === 'assinatura' && (
        <section><h2>Mensalidade</h2>
          <div className="sub"><div><strong>Plano {PLANS[clinic.planId].name}</strong><p>{money(PLANS[clinic.planId].priceCents)} por mês. {planLimit(clinic.planId)}.</p><p>{paid ? `Paga até ${date(clinic.paidUntil)}.` : `Vencida em ${date(clinic.paidUntil)}.`}</p></div>
            <button className="btn" onClick={() => { actions.paySubscription(clinic.id); toast('Mensalidade paga (simulação)'); }}>Pagar mais um mês</button></div>
          <h3>Mudar de plano</h3>
          <div className="choices">{(Object.keys(PLANS) as PlanId[]).map((id) => (
            <button key={id} className="choice" aria-pressed={id === clinic.planId} onClick={() => {
              const used = courses.filter((c) => c.live || c.review === 'em_analise').length;
              if (used > PLANS[id].maxCourses) return toast(`Você tem ${used} cursos, e o plano ${PLANS[id].name} permite ${PLANS[id].maxCourses}.`);
              actions.updateClinic(clinic.id, { planId: id }); toast(`Plano ${PLANS[id].name} ativado`);
            }}><strong>{PLANS[id].name}</strong> {money(PLANS[id].priceCents)} por mês. {planLimit(id)}.</button>
          ))}</div>
          <p className="note">Pagamento simulado: nada é cobrado.</p>
        </section>
      )}
    </div>
  );
}
