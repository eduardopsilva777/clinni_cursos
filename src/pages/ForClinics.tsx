import { useState } from 'react';
import { actions } from '../data/store';
import { go, to } from '../app/router';
import { money } from '../domain/format';
import { PLANS } from '../domain/rules';
import type { PlanId } from '../domain/types';
import { Check, toast } from '../ui/bits';
import { Piece3D } from '../ui/Piece';

const PLAN_IDS = Object.keys(PLANS) as PlanId[];
export const planLimit = (id: PlanId) => (PLANS[id].maxCourses === Infinity ? 'Cursos sem limite' : `Até ${PLANS[id].maxCourses} cursos no ar`);

export function ForClinics() {
  return (
    <>
      <section className="clinics-hero">
        <div className="wrap course-hero-in">
          <div>
            <h1>Transforme a técnica da sua clínica em curso</h1>
            <p className="lead">Monte módulos, aulas e quizzes, defina o preço e venda na vitrine da Clinni. O aluno assiste aqui dentro.</p>
            <div className="row"><a className="btn btn-light" href={to('cadastro-clinica')}>Cadastrar clínica</a><a className="btn btn-line" href={to('painel-clinica')}>Ver painel de exemplo</a></div>
          </div>
          <div className="course-art"><Piece3D category="unhas" variant={1} /></div>
        </div>
      </section>
      <section className="wrap section">
        <h2>Uma mensalidade, sem comissão</h2>
        <p className="lead">O valor das vendas é da clínica. Estes planos são exemplos, com preços ainda a definir.</p>
        <div className="plans">
          {PLAN_IDS.map((id) => (
            <div key={id} className={'plan' + (id === 'profissional' ? ' plan-main' : '')}>
              <h3>{PLANS[id].name}</h3><p>{PLANS[id].pitch}</p>
              <p className="plan-price"><b>{money(PLANS[id].priceCents)}</b> por mês</p>
              <ul className="ticks"><li><Check />{planLimit(id)}</li><li><Check />Alunos sem limite</li><li><Check />Sem comissão por venda</li></ul>
              <a className="btn" href={to('cadastro-clinica', id)}>Escolher {PLANS[id].name}</a>
            </div>
          ))}
        </div>
      </section>
      <section className="ice">
        <div className="wrap section">
          <h2>Do cadastro à primeira venda</h2>
          <ol className="flow">
            <li><h3>Cadastre a clínica</h3><p>Conte quem é o responsável e escolha um plano.</p></li>
            <li><h3>Monte o curso</h3><p>Módulos, aulas em vídeo, listas de conferência e quizzes.</p></li>
            <li><h3>Passe pela análise</h3><p>Conferimos o conteúdo antes de ir ao ar. Se algo faltar, você recebe o motivo.</p></li>
            <li><h3>Venda e acompanhe</h3><p>Veja quem comprou e em que ponto cada aluno está.</p></li>
          </ol>
        </div>
      </section>
    </>
  );
}

export function ClinicSignup({ plan }: { plan?: string }) {
  const [f, setF] = useState({ name: '', city: '', responsible: '', bio: '', planId: (plan && plan in PLANS ? plan : 'essencial') as PlanId });
  const put = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="wrap page narrow form" onSubmit={(e) => {
      e.preventDefault();
      if (![f.name, f.city, f.responsible, f.bio].every((x) => x.trim())) return toast('Preencha todos os campos.');
      actions.registerClinic(f); toast('Clínica cadastrada e enviada para análise'); go('painel-clinica');
    }}>
      <h1>Cadastrar clínica</h1>
      <label>Nome da clínica<input id="clinica-nome" required value={f.name} onChange={put('name')} autoComplete="organization" /></label>
      <div className="two">
        <label>Cidade e estado<input id="clinica-cidade" required value={f.city} onChange={put('city')} placeholder="Recife, PE" /></label>
        <label>Responsável<input id="clinica-resp" required value={f.responsible} onChange={put('responsible')} autoComplete="name" /></label>
      </div>
      <label>Apresentação<textarea id="clinica-bio" required rows={3} value={f.bio} onChange={put('bio')} /><small>Aparece na página pública da clínica.</small></label>
      <fieldset><legend>Plano</legend>
        {PLAN_IDS.map((id) => (
          <label key={id} className="opt"><input type="radio" name="plano" checked={f.planId === id} onChange={() => setF({ ...f, planId: id })} />
            <span><strong>{PLANS[id].name}, {money(PLANS[id].priceCents)} por mês</strong><small>{planLimit(id)}</small></span></label>
        ))}
      </fieldset>
      <p className="note">Cadastro simulado: nada será cobrado. O primeiro mês entra como pago.</p>
      <button className="btn">Cadastrar clínica</button>
    </form>
  );
}
