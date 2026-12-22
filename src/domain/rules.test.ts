import { describe, expect, it } from 'vitest';
import type { Course, CourseContent, Lesson, State } from './types';
import * as r from './rules';

const TODAY = '2026-12-22';
const lesson = (id: string, free = false): Lesson => ({ id, title: id, minutes: 30, free, points: ['x'], checklist: [], videoUrl: '' });
const content = (over: Partial<CourseContent> = {}): CourseContent => ({
  title: 'Curso', tagline: 't', category: 'piercing', variant: 0, level: 'Iniciante', priceCents: 10000,
  instructor: 'i', outcomes: ['o'],
  modules: [
    { id: 'm1', title: 'M1', lessons: [lesson('a', true), lesson('b')], quiz: [{ id: 'q', text: 'q', options: ['1', '2'], answer: 1 }] },
    { id: 'm2', title: 'M2', lessons: [lesson('c')], quiz: [] },
  ],
  ...over,
});
const course = (over: Partial<Course> = {}): Course => ({ id: 'k', clinicId: 'cl', live: content(), draft: content(), review: 'aprovado', reviewNote: '', ...over });
const state = (over: Partial<State> = {}): State => ({
  v: 1, courses: [course()], enrollments: [], activeClinicId: 'cl',
  clinics: [{ id: 'cl', name: 'C', city: '', bio: '', responsible: '', status: 'aprovada', planId: 'essencial', paidUntil: '2026-12-22' }],
  profile: { name: 'Ana', experience: '', goal: '', minutesPerWeek: 60, onboarded: false },
  ...over,
});

describe('vitrine', () => {
  it('mostra curso aprovado de clínica aprovada com mensalidade em dia, inclusive no último dia pago', () => {
    expect(r.listedCourses(state(), TODAY)).toHaveLength(1);
  });
  it('esconde os cursos no dia seguinte ao vencimento', () => {
    expect(r.listedCourses(state(), '2026-12-23')).toHaveLength(0);
  });
  it('esconde curso nunca aprovado e curso de clínica em análise', () => {
    expect(r.listedCourses(state({ courses: [course({ live: null })] }), TODAY)).toHaveLength(0);
    const s = state(); s.clinics[0].status = 'em_analise';
    expect(r.listedCourses(s, TODAY)).toHaveLength(0);
  });
});

describe('compra e acesso', () => {
  it('libera as aulas na hora e guarda o preço pago', () => {
    const s = r.buy(state(), 'k', TODAY);
    expect(r.myEnrollment(s, 'k')?.paidCents).toBe(10000);
    expect(r.canWatch(lesson('b'), r.myEnrollment(s, 'k'))).toBe(true);
  });
  it('sem compra, só abre aula grátis', () => {
    expect(r.canWatch(lesson('b'), undefined)).toBe(false);
    expect(r.canWatch(lesson('a', true), undefined)).toBe(true);
  });
  it('comprar duas vezes não duplica', () => {
    const s = r.buy(r.buy(state(), 'k', TODAY), 'k', TODAY);
    expect(s.enrollments).toHaveLength(1);
  });
  it('não vende curso fora da vitrine', () => {
    expect(r.buy(state(), 'k', '2026-12-23').enrollments).toHaveLength(0);
  });
  it('quem comprou continua assistindo depois que a mensalidade vence', () => {
    const s = r.buy(state(), 'k', TODAY);
    expect(r.listedCourses(s, '2027-06-01')).toHaveLength(0);
    expect(r.canWatch(lesson('b'), r.myEnrollment(s, 'k'))).toBe(true);
  });
});

describe('progresso e certificado', () => {
  const bought = () => r.buy(state(), 'k', TODAY);
  it('conta aulas concluídas e desfaz a marcação', () => {
    let s = r.toggleLesson(bought(), 'k', 'a');
    expect(r.progress(content(), r.myEnrollment(s, 'k'))).toBe(33);
    s = r.toggleLesson(s, 'k', 'a');
    expect(r.progress(content(), r.myEnrollment(s, 'k'))).toBe(0);
  });
  it('ignora aula que saiu do curso', () => {
    let s = bought();
    for (const id of ['a', 'b', 'c']) s = r.toggleLesson(s, 'k', id);
    const menor = content(); menor.modules = [menor.modules[0]];
    expect(r.progress(menor, r.myEnrollment(s, 'k'))).toBe(100);
  });
  it('exige todas as aulas e 70% em cada quiz existente', () => {
    let s = bought();
    for (const id of ['a', 'b', 'c']) s = r.toggleLesson(s, 'k', id);
    expect(r.certificateReady(content(), r.myEnrollment(s, 'k'))).toBe(false);
    s = r.saveQuiz(s, 'k', 'm1', 69);
    expect(r.certificateReady(content(), r.myEnrollment(s, 'k'))).toBe(false);
    s = r.saveQuiz(s, 'k', 'm1', 70);
    expect(r.certificateReady(content(), r.myEnrollment(s, 'k'))).toBe(true);
  });
  it('mantém a melhor nota do quiz', () => {
    const s = r.saveQuiz(r.saveQuiz(bought(), 'k', 'm1', 100), 'k', 'm1', 0);
    expect(r.myEnrollment(s, 'k')?.quiz.m1).toBe(100);
  });
  it('corrige o quiz', () => {
    expect(r.scoreQuiz(content().modules[0].quiz, { q: 1 })).toBe(100);
    expect(r.scoreQuiz(content().modules[0].quiz, {})).toBe(0);
  });
  it('curso sem aulas tem progresso zero e não gera certificado', () => {
    const vazio = content({ modules: [] });
    expect(r.progress(vazio, undefined)).toBe(0);
    expect(r.certificateReady(vazio, r.myEnrollment(bought(), 'k'))).toBe(false);
  });
});

describe('análise de cursos', () => {
  it('a edição só vai ao ar depois de aprovada', () => {
    let s = r.editDraft(state(), 'k', content({ title: 'Novo' }));
    expect(s.courses[0]).toMatchObject({ review: 'rascunho', live: { title: 'Curso' } });
    s = r.reviewCourse(r.submitCourse(s, 'k', TODAY), 'k', true, '');
    expect(s.courses[0]).toMatchObject({ review: 'aprovado', live: { title: 'Novo' } });
  });
  it('editar durante a análise tira o curso da fila, e não dá para aprovar', () => {
    let s = r.submitCourse(state({ courses: [course({ live: null, review: 'rascunho' })] }), 'k', TODAY);
    expect(s.courses[0].review).toBe('em_analise');
    s = r.reviewCourse(r.editDraft(s, 'k', content({ title: 'Trocado' })), 'k', true, '');
    expect(s.courses[0].live).toBeNull();
  });
  it('recusa guarda o motivo e mantém a versão no ar', () => {
    let s = r.submitCourse(r.editDraft(state(), 'k', content({ title: 'Novo' })), 'k', TODAY);
    s = r.reviewCourse(s, 'k', false, 'Falta biossegurança');
    expect(s.courses[0]).toMatchObject({ review: 'recusado', reviewNote: 'Falta biossegurança', live: { title: 'Curso' } });
  });
  it('explica o que falta para enviar', () => {
    const s = state();
    expect(r.submitProblems(s, course({ draft: content({ title: ' ', modules: [] }) }), TODAY)).toHaveLength(2);
    expect(r.submitProblems(s, course(), '2027-01-01').join()).toContain('mensalidade');
  });
  it('recusa preço inválido e link de vídeo perigoso', () => {
    const ruim = content({ priceCents: NaN });
    ruim.modules[0].lessons[0].videoUrl = 'javascript:alert(1)';
    expect(r.submitProblems(state(), course({ draft: ruim }), TODAY)).toHaveLength(2);
  });
  it('respeita o limite de cursos do plano', () => {
    const cheios = [1, 2, 3].map((n) => course({ id: 'c' + n }));
    const novo = course({ id: 'novo', live: null, review: 'rascunho' });
    const s = state({ courses: [...cheios, novo] });
    expect(r.submitProblems(s, novo, TODAY).join()).toContain('3 cursos');
    expect(r.submitProblems(s, cheios[0], TODAY)).toHaveLength(0);
  });
});

describe('mensalidade', () => {
  it('soma um mês a partir do vencimento quando em dia, e de hoje quando vencida', () => {
    expect(r.paySubscription(state(), 'cl', '2026-12-10').clinics[0].paidUntil).toBe('2027-01-22');
    expect(r.paySubscription(state(), 'cl', '2027-03-01').clinics[0].paidUntil).toBe('2027-04-01');
  });
  it('fim de mês não pula para o mês seguinte', () => {
    expect(r.addMonth('2027-01-31')).toBe('2027-02-28');
  });
  it('receita mensal conta só clínicas aprovadas e em dia', () => {
    expect(r.monthlyRevenue(state(), TODAY)).toBe(r.PLANS.essencial.priceCents);
    expect(r.monthlyRevenue(state(), '2027-01-01')).toBe(0);
  });
});

it('o plano de estudo distribui as aulas pelo tempo da semana', () => {
  expect(r.studyPlan(content(), 60).map((w) => w.map((l) => l.id))).toEqual([['a', 'b'], ['c']]);
  expect(r.studyPlan(content(), 10)).toHaveLength(3);
});
