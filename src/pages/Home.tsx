import { useEffect, useRef, useState } from 'react';
import { useApp } from '../data/store';
import { to } from '../app/router';
import { CATEGORIES, CATEGORY_IDS } from '../domain/categories';
import { count } from '../domain/format';
import { listedCourses, today } from '../domain/rules';
import type { CategoryId } from '../domain/types';
import { CourseCard, field, ratingOf } from '../ui/bits';
import { Hero3D, Piece3D } from '../ui/Piece';

const STEPS = [
  ['Compre', 'O curso entra no seu painel na hora, com todas as aulas e materiais.'],
  ['Conte sobre você', 'Quatro perguntas rápidas viram um plano de estudo no seu ritmo.'],
  ['Assista e pratique', 'Marque aulas, preencha listas de conferência e faça um quiz por módulo.'],
  ['Receba o certificado', 'Com as aulas concluídas e os quizzes aprovados, ele fica pronto na hora.'],
] as const;

export function Home() {
  const s = useApp(), list = listedCourses(s, today());
  const [active, setActive] = useState<CategoryId>('piercing');
  const n = list.filter((c) => c.live.category === active).length;
  const pick = ['perfuracao-lobulo-helix', 'limpeza-de-pele-profissional', 'extensao-fio-a-fio', 'alongamento-em-gel', 'design-de-sobrancelhas'];
  const featured = [...list].sort((a, b) => (pick.indexOf(a.id) + 99) % 99 - (pick.indexOf(b.id) + 99) % 99).slice(0, 5);
  return (
    <>
      <section className="hero" style={field(active)}>
        <Hero3D active={active} />
        <div className="hero-text">
          <h1>Aprenda estética com quem atende todo dia</h1>
          <p>Cursos criados por clínicas, com aulas, prática e certificado em um só painel.</p>
          <div className="row">
            <a className="btn" href={to('cursos')}>Ver cursos</a>
            <a className="btn btn-line" href={to('para-clinicas')}>Anunciar meu curso</a>
          </div>
        </div>
        <div className="picker">
          <div className="picker-list" role="group" aria-label="Escolha uma categoria">
            {CATEGORY_IDS.map((c) => <button key={c} aria-pressed={c === active} onClick={() => setActive(c)}>{CATEGORIES[c].name}</button>)}
          </div>
          <a href={to('cursos', active)}>{n ? `Ver ${count(n, 'curso', 'cursos')} de ${CATEGORIES[active].name.toLowerCase()}` : 'Ver categoria'}</a>
        </div>
      </section>

      <section className="wrap section">
        <div className="head"><h2>Para começar esta semana</h2><a href={to('cursos')}>Ver os {list.length} cursos</a></div>
        <div className="grid-feature">
          {featured.map((c, i) => <CourseCard key={c.id} id={c.id} c={c.live} clinic={s.clinics.find((k) => k.id === c.clinicId)} rating={ratingOf(s, c.id)} big={i === 0} />)}
        </div>
      </section>

      <Journey />

      <section className="band">
        <div className="wrap band-in">
          <h2>Sua clínica já sabe ensinar. Falta a sala de aula.</h2>
          <div>
            <p>Publique cursos, acompanhe alunos e venda para todo o Brasil. Você paga uma mensalidade fixa, e a Clinni não cobra comissão sobre as vendas.</p>
            <a className="btn btn-light" href={to('para-clinicas')}>Conhecer os planos</a>
          </div>
        </div>
      </section>

      <section className="wrap section faq">
        <h2>Dúvidas comuns</h2>
        <div>
          <details><summary>Onde assisto às aulas?</summary><p>No seu painel dentro da Clinni, pelo computador ou celular. Todos os cursos que você compra, de qualquer clínica, ficam no mesmo lugar.</p></details>
          <details><summary>Posso ver uma aula antes de comprar?</summary><p>Sim. As aulas marcadas como grátis abrem direto na página do curso.</p></details>
          <details><summary>E se a clínica deixar de anunciar?</summary><p>O curso sai da vitrine para novas vendas, mas quem já comprou continua assistindo.</p></details>
          <details><summary>O certificado me autoriza a fazer qualquer procedimento?</summary><p>Não. Ele comprova a conclusão do curso. Alguns procedimentos exigem formação ou registro profissional: confira as regras antes de atender.</p></details>
        </div>
      </section>
    </>
  );
}

/** A rolagem dá acabamento à peça, do gesso ao polido, enquanto as etapas passam. */
function Journey() {
  const ref = useRef<HTMLElement>(null), [p, setP] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const b = ref.current?.getBoundingClientRect();
      if (!b) return;
      const k = Math.min(1, Math.max(0, (innerHeight * 0.55 - b.top) / (b.height - innerHeight * 0.45)));
      setP(Math.round(k * 50) / 50);
    };
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);
  const on = Math.min(STEPS.length - 1, Math.floor(p * STEPS.length));
  return (
    <section className="journey" ref={ref}>
      <div className="wrap journey-in">
        <div className="journey-art"><Piece3D category="facial" finish={p} /></div>
        <div className="journey-text">
          <h2>Cada aula dá acabamento à sua peça</h2>
          <p>Todo curso começa como uma peça de gesso. Ela ganha cor e brilho conforme você avança, até o certificado.</p>
          <ol>{STEPS.map(([t, d], i) => <li key={t} className={i <= on ? 'on' : ''}><h3>{t}</h3><p>{d}</p></li>)}</ol>
        </div>
      </div>
    </section>
  );
}
