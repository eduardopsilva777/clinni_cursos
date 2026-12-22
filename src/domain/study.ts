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
  return { ...rest, marks: e.marks ?? old, cards: e.cards ?? {} };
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

function plusDays(iso: string, n: number) {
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
