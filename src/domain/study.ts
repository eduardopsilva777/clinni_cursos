import { ME, PASS_MARK } from './rules';
import type { CourseContent, Enrollment, Mark, Module, State } from './types';

const patch = (s: State, courseId: string, f: (e: Enrollment) => Partial<Enrollment>): State =>
  ({ ...s, enrollments: s.enrollments.map((e) => (e.studentId === ME && e.courseId === courseId ? { ...e, ...f(e) } : e)) });

// Notas no tempo do vídeo

export const addMark = (s: State, courseId: string, m: Mark): State =>
  m.text.trim() ? patch(s, courseId, (e) => ({ marks: [...e.marks, { ...m, text: m.text.trim() }] })) : s;
export const removeMark = (s: State, courseId: string, id: string) =>
  patch(s, courseId, (e) => ({ marks: e.marks.filter((m) => m.id !== id) }));
export const marksOf = (e: Enrollment | undefined, lessonId: string) =>
  (e?.marks ?? []).filter((m) => m.lessonId === lessonId).sort((a, b) => (a.at ?? -1) - (b.at ?? -1));

export function clock(seconds: number): string {
  const t = Math.floor(seconds), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = String(t % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** Matrículas salvas antes da Mesa de Estudo tinham um texto livre por aula. */
export function upgradeEnrollment(e: Enrollment & { notes?: Record<string, string> }): Enrollment {
  const { notes, ...rest } = e;
  const old = Object.entries(notes ?? {}).filter(([, text]) => text.trim())
    .map(([lessonId, text]): Mark => ({ id: `antiga-${lessonId}`, lessonId, at: null, text }));
  return { ...rest, marks: e.marks ?? old, cards: e.cards ?? {}, days: e.days ?? [], drew: e.drew ?? [], training: e.training ?? null, pins: e.pins ?? {} };
}

// Cartas de revisão, no método de caixas: cada acerto afasta a próxima revisão

export interface Card { id: string; topic: string; front: string; back: string[] }
export const REVIEW_DAYS = [1, 3, 7, 14];

export function cardsOf(c: CourseContent, e: Enrollment | undefined): Card[] {
  if (!e) return [];
  return c.modules.flatMap((m) => [
    ...m.lessons.filter((l) => e.done.includes(l.id) && l.points.some((p) => p.trim()))
      .map((l): Card => ({ id: l.id, topic: m.title, front: `O que não esquecer em “${l.title}”?`, back: l.points.filter((p) => p.trim()) })),
    ...(m.id in e.quiz ? m.quiz.map((q): Card => ({ id: q.id, topic: m.title, front: q.text, back: [q.options[q.answer]] })) : []),
  ]);
}
export const dueCards = (c: CourseContent, e: Enrollment | undefined, day: string) =>
  cardsOf(c, e).filter((k) => (e!.cards[k.id]?.due ?? '') <= day);

export function plusDays(iso: string, n: number) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
export const answerCard = (s: State, courseId: string, id: string, knew: boolean, day: string) => patch(s, courseId, (e) => {
  const box = knew ? Math.min((e.cards[id]?.box ?? 0) + 1, REVIEW_DAYS.length) : 0;
  return { cards: { ...e.cards, [id]: { box, due: box ? plusDays(day, REVIEW_DAYS[box - 1]) : day } } };
});

/** De 0 a 1: quanto da peça do módulo já ganhou acabamento. */
export function moduleProgress(m: Module, e: Enrollment | undefined): number {
  const total = m.lessons.length + (m.quiz.length ? 1 : 0);
  if (!e || !total) return 0;
  const passed = m.quiz.length && (e.quiz[m.id] ?? 0) >= PASS_MARK ? 1 : 0;
  return (m.lessons.filter((l) => e.done.includes(l.id)).length + passed) / total;
}

export const markDrew = (s: State, courseId: string, moduleId: string) =>
  patch(s, courseId, (e) => (e.drew.includes(moduleId) ? {} : { drew: [...e.drew, moduleId] }));
export const saveTraining = (s: State, courseId: string, score: number) =>
  patch(s, courseId, (e) => ({ training: Math.max(e.training ?? 0, score) }));

// Meta da semana: dias de estudo, de segunda a domingo

/** Dias por semana, a partir do tempo que o aluno disse ter. */
export const goalDays = (minutesPerWeek: number) => (minutesPerWeek < 60 ? 2 : minutesPerWeek < 120 ? 3 : minutesPerWeek < 240 ? 4 : 5);
export function weekOf(day: string): string[] {
  const [y, m, d] = day.split('-').map(Number), back = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => plusDays(day, i - back));
}

// Pins: conquistas do curso

export interface Pin { id: string; name: string; how: string }
export const PINS: (Pin & { earned: (c: CourseContent, e: Enrollment, week: { done: number; goal: number }) => boolean })[] = [
  { id: 'aula', name: 'Primeira aula', how: 'Conclua uma aula.', earned: (_, e) => e.done.length > 0 },
  { id: 'traco', name: 'Primeiro traço', how: 'Desenhe no quadro de um módulo.', earned: (_, e) => e.drew.length > 0 },
  { id: 'notas', name: 'Cinco notas', how: 'Faça cinco notas nos vídeos.', earned: (_, e) => e.marks.length >= 5 },
  { id: 'peca', name: 'Peça pronta', how: 'Complete todas as aulas e o quiz de um módulo.', earned: (c, e) => c.modules.some((m) => moduleProgress(m, e) === 1) },
  { id: 'quiz', name: 'Quiz sem erro', how: 'Acerte 100% de um quiz.', earned: (_, e) => Object.values(e.quiz).some((n) => n === 100) },
  { id: 'memoria', name: 'Boa memória', how: 'Lembre cinco cartas de revisão.', earned: (_, e) => Object.values(e.cards).filter((k) => k.box > 0).length >= 5 },
  { id: 'mira', name: 'Mão certeira', how: 'Acerte 100% do treino.', earned: (_, e) => e.training === 100 },
  { id: 'semana', name: 'Semana cumprida', how: 'Bata a meta de dias da semana.', earned: (_, __, week) => week.done >= week.goal },
];

/** Dias estudados na semana, somando todos os cursos do aluno. */
export function studiedThisWeek(s: State, day: string): string[] {
  const all = new Set(s.enrollments.filter((e) => e.studentId === ME).flatMap((e) => e.days));
  return weekOf(day).filter((d) => all.has(d));
}

/** Registra o dia de estudo e entrega os pins que acabaram de ser conquistados. */
export function logStudy(s: State, courseId: string, day: string): { state: State; won: Pin[] } {
  const c = s.courses.find((x) => x.id === courseId)?.live;
  let won: Pin[] = [];
  if (!c) return { state: s, won };
  const dated = patch(s, courseId, (e) => (e.days.includes(day) ? {} : { days: [...e.days, day] }));
  const week = { done: studiedThisWeek(dated, day).length, goal: goalDays(s.profile.minutesPerWeek) };
  const state = patch(dated, courseId, (e) => {
    won = PINS.filter((p) => !(p.id in e.pins) && p.earned(c, e, week));
    return { pins: { ...e.pins, ...Object.fromEntries(won.map((p) => [p.id, day])) } };
  });
  return { state, won };
}
