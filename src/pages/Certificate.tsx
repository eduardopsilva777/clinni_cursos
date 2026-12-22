import { useEffect } from 'react';
import { actions, useApp } from '../data/store';
import { to } from '../app/router';
import { date, duration } from '../domain/format';
import { certificateReady, myEnrollment, today, totalMinutes } from '../domain/rules';
import { Empty, field, Logo, NotFound } from '../ui/bits';
import { Piece3D } from '../ui/Piece';

const canPrint = () => { try { return window.self === window.top; } catch { return false; } };

export function Certificate({ courseId }: { courseId: string }) {
  const s = useApp(), course = s.courses.find((c) => c.id === courseId), e = myEnrollment(s, courseId), c = course?.live;
  const ready = !!c && certificateReady(c, e);
  useEffect(() => { if (ready && !e?.certifiedOn) actions.updateEnrollment(courseId, { certifiedOn: today() }); }, [ready, courseId, e?.certifiedOn]);
  if (!c || !e) return <NotFound what="Página" />;
  if (!ready) return <div className="wrap page"><Empty title="O certificado ainda não está pronto"><p>Conclua todas as aulas e passe nos quizzes para emitir.</p><a className="btn" href={to('meus-cursos')}>Voltar aos meus cursos</a></Empty></div>;
  const clinic = s.clinics.find((k) => k.id === course!.clinicId);
  return (
    <div className="wrap page">
      <article className="cert" style={field(c.category)}>
        <div className="cert-art"><Piece3D category={c.category} variant={c.variant} /></div>
        <div className="cert-text">
          <Logo />
          <h1>{s.profile.name}</h1>
          <p>concluiu o curso <strong>{c.title}</strong>, de {duration(totalMinutes(c))}, oferecido por {clinic?.name}.</p>
          <dl><div><dt>Emitido em</dt><dd>{date(e.certifiedOn ?? today())}</dd></div><div><dt>Instrução</dt><dd>{c.instructor}</dd></div></dl>
          <small>Documento de demonstração, sem validade.</small>
        </div>
      </article>
      <div className="row no-print">{canPrint() && <button className="btn" onClick={() => window.print()}>Imprimir ou salvar em PDF</button>}<a className="btn btn-line" href={to('mapa', courseId)}>Ver mapa de estudo</a><a className="btn btn-line" href={to('cursos')}>Escolher próximo curso</a></div>
    </div>
  );
}
