import { useState } from 'react';
import { actions, getState, useApp } from '../data/store';
import { go, to } from '../app/router';
import { brl } from '../domain/format';
import { isSelling, myEnrollment, today } from '../domain/rules';
import { courseFacts, NotFound, toast } from '../ui/bits';
import { PieceImage } from '../ui/Piece';

export function Checkout({ id }: { id: string }) {
  const s = useApp(), course = s.courses.find((c) => c.id === id), clinic = s.clinics.find((k) => k.id === course?.clinicId);
  const [name, setName] = useState(s.profile.name), [pay, setPay] = useState('pix');
  if (!course?.live || !isSelling(clinic, today())) return <NotFound what="Curso" />;
  if (myEnrollment(s, id)) return (
    <div className="wrap page narrow"><h1>Este curso já é seu</h1><p>Ele está no seu painel, com seu progresso salvo.</p><a className="btn" href={to('meus-cursos')}>Abrir meus cursos</a></div>
  );
  const c = course.live;
  const submit = () => {
    actions.setProfile({ name: name.trim() });
    actions.buy(id);
    toast('Compra concluída. O curso já está no seu painel.');
    if (getState().profile.onboarded) go('meus-cursos'); else go('boas-vindas', id);
  };
  return (
    <div className="wrap page checkout">
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) submit(); }}>
        <h1>Concluir compra</h1>
        <label>Seu nome<input id="nome-compra" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /><small>É o nome que vai no certificado.</small></label>
        <fieldset><legend>Como você quer pagar</legend>
          <label className="opt"><input type="radio" name="pay" checked={pay === 'pix'} onChange={() => setPay('pix')} /><span><strong>Pix</strong><small>Liberação na hora</small></span></label>
          <label className="opt"><input type="radio" name="pay" checked={pay === 'cartao'} onChange={() => setPay('cartao')} /><span><strong>Cartão de crédito</strong><small>Liberação na hora</small></span></label>
        </fieldset>
        <p className="note">Compra simulada: nada será cobrado e nenhum dado de pagamento é pedido.</p>
        <button className="btn">Concluir compra</button>
      </form>
      <aside className="order">
        <PieceImage category={c.category} variant={c.variant} lazy={false} />
        <h2>{c.title}</h2><p>{clinic!.name}</p><p>{courseFacts(c)}</p>
        <p className="order-total"><span>Total</span><b className="price">{brl(c.priceCents)}</b></p>
      </aside>
    </div>
  );
}
