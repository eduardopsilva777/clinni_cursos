import { useEffect, useRef, type ReactNode } from 'react';
import { actions, useApp } from '../data/store';
import { CATEGORIES } from '../domain/categories';
import { Logo, NotFound, Toaster, toast } from '../ui/bits';
import { Home } from '../pages/Home';
import { Catalog } from '../pages/Catalog';
import { ClinicPage, CoursePage } from '../pages/Course';
import { Checkout } from '../pages/Checkout';
import { ForClinics, ClinicSignup } from '../pages/ForClinics';
import { MyCourses, Onboarding } from '../pages/Student';
import { BoardPage, LessonPage, QuizPage } from '../pages/Lesson';
import { DeskPage } from '../pages/Desk';
import { MapPage, ReviewPage } from '../pages/Review';
import { PinsPage, TrainingPage } from '../pages/Training';
import { Certificate } from '../pages/Certificate';
import { ClinicPanel } from '../pages/ClinicPanel';
import { CourseEditor } from '../pages/CourseEditor';
import { Admin } from '../pages/Admin';
import { to, useRoute } from './router';

type View = { title: string; area: 'publico' | 'aluno' | 'clinica' | 'admin'; el: ReactNode };

function view(page: string, p: string[], courseTitle: (id: string) => string): View {
  switch (page) {
    case 'inicio': return { title: 'Cursos de estética feitos por clínicas', area: 'publico', el: <Home /> };
    case 'cursos': return { title: 'Cursos', area: 'publico', el: <Catalog category={p[0]} /> };
    case 'curso': return { title: courseTitle(p[0]), area: 'publico', el: <CoursePage key={p[0]} id={p[0]} /> };
    case 'clinica': return { title: 'Clínica', area: 'publico', el: <ClinicPage id={p[0]} /> };
    case 'comprar': return { title: 'Compra', area: 'publico', el: <Checkout id={p[0]} /> };
    case 'para-clinicas': return { title: 'Para clínicas', area: 'publico', el: <ForClinics /> };
    case 'cadastro-clinica': return { title: 'Cadastrar clínica', area: 'publico', el: <ClinicSignup plan={p[0]} /> };
    case 'boas-vindas': return { title: 'Boas-vindas', area: 'aluno', el: <Onboarding courseId={p[0]} /> };
    case 'meus-cursos': return { title: 'Meus cursos', area: 'aluno', el: <MyCourses /> };
    case 'mesa': return { title: courseTitle(p[0]), area: 'aluno', el: <DeskPage key={p[0]} courseId={p[0]} /> };
    case 'quadro': return { title: 'Quadro', area: 'aluno', el: <BoardPage key={p.join()} courseId={p[0]} moduleId={p[1]} /> };
    case 'revisao': return { title: 'Revisão', area: 'aluno', el: <ReviewPage key={p[0]} courseId={p[0]} /> };
    case 'treino': return { title: 'Treino', area: 'aluno', el: <TrainingPage key={p[0]} courseId={p[0]} /> };
    case 'pins': return { title: 'Pins', area: 'aluno', el: <PinsPage key={p[0]} courseId={p[0]} /> };
    case 'mapa': return { title: 'Mapa de estudo', area: 'aluno', el: <MapPage key={p[0]} courseId={p[0]} /> };
    case 'aula': return { title: courseTitle(p[0]), area: 'aluno', el: <LessonPage key={p.join()} courseId={p[0]} lessonId={p[1]} /> };
    case 'quiz': return { title: 'Quiz', area: 'aluno', el: <QuizPage key={p.join()} courseId={p[0]} moduleId={p[1]} /> };
    case 'certificado': return { title: 'Certificado', area: 'aluno', el: <Certificate courseId={p[0]} /> };
    case 'painel-clinica': return { title: 'Painel da clínica', area: 'clinica', el: <ClinicPanel tab={p[0] ?? 'cursos'} /> };
    case 'editar-curso': return { title: 'Editar curso', area: 'clinica', el: <CourseEditor key={p[0]} id={p[0]} /> };
    case 'admin': return { title: 'Administração', area: 'admin', el: <Admin /> };
    default: return { title: 'Página não encontrada', area: 'publico', el: <NotFound /> };
  }
}

export function App() {
  const s = useApp(), route = useRoute(), main = useRef<HTMLElement>(null), started = useRef(false);
  const key = [route.page, ...route.params].join('--');
  const course = (id: string) => s.courses.find((c) => c.id === id);
  const v = view(route.page, route.params, (id) => course(id)?.live?.title ?? 'Curso');

  useEffect(() => {
    document.title = `${v.title} | Clinni`;
    if (started.current) { window.scrollTo(0, 0); main.current?.focus({ preventScroll: true }); }
    started.current = true;
  }, [key]);

  const cur = (page: string) => (route.page === page ? 'page' : undefined);
  const heroField = ['curso', 'comprar', 'boas-vindas'].includes(route.page) ? course(route.params[0])?.live?.category : undefined;
  const study = ['mesa', 'quadro', 'revisao', 'mapa', 'treino', 'pins', 'aula', 'quiz'].includes(route.page) && !!course(route.params[0])?.live;
  return (
    <div className={`app area-${v.area} page-${route.page}${study ? ' is-study' : ''}`} style={heroField ? { ['--field' as string]: CATEGORIES[heroField].field } : undefined}>
      <a className="skip" href="#conteudo" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>Ir para o conteúdo</a>
      <header className="top">
        <a href={to('inicio')} aria-label="Clinni, início"><Logo /></a>
        <nav aria-label="Principal">
          <a href={to('cursos')} aria-current={cur('cursos')}>Cursos</a>
          <a href={to('para-clinicas')} aria-current={cur('para-clinicas')}>Para clínicas</a>
          <a className="btn btn-small" href={to('meus-cursos')} aria-current={cur('meus-cursos')}>Meus cursos</a>
        </nav>
      </header>
      <main ref={main} tabIndex={-1}>{v.el}</main>
      {v.area === 'publico' && (
        <footer className="foot">
          <div className="wrap foot-in">
            <Logo />
            <nav aria-label="Rodapé">
              <a href={to('cursos')}>Cursos</a><a href={to('para-clinicas')}>Anunciar cursos</a><a href={to('meus-cursos')}>Meus cursos</a><a href={to('painel-clinica')}>Painel da clínica</a>
            </nav>
            <p>Cada curso é de responsabilidade da clínica que o publica. Fazer um curso não substitui a habilitação exigida para cada procedimento. Nesta demonstração, clínicas, pessoas, preços e avaliações são fictícios.</p>
          </div>
        </footer>
      )}
      <aside className="demo" aria-label="Demonstração">
        <span>Demonstração: clínicas, pessoas, preços e avaliações são fictícios.</span>
        <nav aria-label="Trocar de visão">
          <a href={to('meus-cursos')} aria-current={v.area === 'aluno' || undefined}>Aluno</a>
          <a href={to('painel-clinica')} aria-current={v.area === 'clinica' || undefined}>Clínica</a>
          <a href={to('admin')} aria-current={v.area === 'admin' || undefined}>Administração</a>
          <button onClick={() => { actions.reset(); location.hash = to('inicio'); toast('Demonstração reiniciada'); }}>Reiniciar</button>
        </nav>
      </aside>
      <Toaster />
    </div>
  );
}
