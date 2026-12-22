import type { Clinic, Course, CourseContent, Enrollment, Lesson, PlanId, Question, State } from './types';
import { parseVideo } from './video';

export const ME = 'eu';
export const PASS_MARK = 70;

/** Valores de exemplo: os preços finais da mensalidade ainda serão definidos. */
export const PLANS: Record<PlanId, { name: string; priceCents: number; maxCourses: number; pitch: string }> = {
  essencial: { name: 'Essencial', priceCents: 8900, maxCourses: 3, pitch: 'Para lançar os primeiros cursos da clínica.' },
  profissional: { name: 'Profissional', priceCents: 18900, maxCourses: 15, pitch: 'Para quem já ensina com frequência.' },
  rede: { name: 'Rede', priceCents: 38900, maxCourses: Infinity, pitch: 'Para clínicas com várias unidades e equipes.' },
};

const pad = (n: number) => String(n).padStart(2, '0');
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => isoDate(new Date());

export function addMonth(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const lastDay = new Date(y, m + 1, 0).getDate();
  return isoDate(new Date(y, m, Math.min(d, lastDay)));
}

// Mensalidade e vitrine

export const isPaid = (c: Clinic, day: string) => c.paidUntil >= day;
export const isSelling = (c: Clinic | undefined, day: string) => !!c && c.status === 'aprovada' && isPaid(c, day);

export function listedCourses(s: State, day: string): (Course & { live: CourseContent })[] {
  return s.courses.filter((c): c is Course & { live: CourseContent } =>
    !!c.live && isSelling(s.clinics.find((k) => k.id === c.clinicId), day));
}

export const monthlyRevenue = (s: State, day: string) =>
  s.clinics.filter((c) => isSelling(c, day)).reduce((sum, c) => sum + PLANS[c.planId].priceCents, 0);

const patchClinic = (s: State, id: string, f: (c: Clinic) => Partial<Clinic>): State =>
  ({ ...s, clinics: s.clinics.map((c) => (c.id === id ? { ...c, ...f(c) } : c)) });

export const paySubscription = (s: State, id: string, day: string) =>
  patchClinic(s, id, (c) => ({ paidUntil: addMonth(isPaid(c, day) ? c.paidUntil : day) }));
export const updateClinic = (s: State, id: string, patch: Partial<Clinic>) => patchClinic(s, id, () => patch);

// Compra e acesso

export const myEnrollment = (s: State, courseId: string) =>
  s.enrollments.find((e) => e.studentId === ME && e.courseId === courseId);

export const canWatch = (l: Lesson, e: Enrollment | undefined) => l.free || !!e;

export function buy(s: State, courseId: string, day: string): State {
  const course = listedCourses(s, day).find((c) => c.id === courseId);
  if (!course || myEnrollment(s, courseId)) return s;
  const e: Enrollment = {
    id: `${ME}-${courseId}`, studentId: ME, studentName: s.profile.name, courseId, date: day,
    paidCents: course.live.priceCents, done: [], quiz: {}, notes: {}, lastLessonId: '', review: null,
  };
  return { ...s, enrollments: [...s.enrollments, e] };
}

const patchMine = (s: State, courseId: string, f: (e: Enrollment) => Partial<Enrollment>): State =>
  ({ ...s, enrollments: s.enrollments.map((e) => (e.studentId === ME && e.courseId === courseId ? { ...e, ...f(e) } : e)) });

export const updateEnrollment = (s: State, courseId: string, patch: Partial<Enrollment>) => patchMine(s, courseId, () => patch);
export const toggleLesson = (s: State, courseId: string, lessonId: string) => patchMine(s, courseId, (e) => ({
  done: e.done.includes(lessonId) ? e.done.filter((x) => x !== lessonId) : [...e.done, lessonId],
}));
export const saveNote = (s: State, courseId: string, lessonId: string, text: string) =>
  patchMine(s, courseId, (e) => ({ notes: { ...e.notes, [lessonId]: text } }));
export const saveQuiz = (s: State, courseId: string, moduleId: string, score: number) =>
  patchMine(s, courseId, (e) => ({ quiz: { ...e.quiz, [moduleId]: Math.max(score, e.quiz[moduleId] ?? 0) } }));

// Progresso

export const lessonsOf = (c: CourseContent) => c.modules.flatMap((m) => m.lessons);
export const totalMinutes = (c: CourseContent) => lessonsOf(c).reduce((n, l) => n + l.minutes, 0);

export function progress(c: CourseContent, e: Enrollment | undefined): number {
  const all = lessonsOf(c);
  if (!e || !all.length) return 0;
  return Math.round((all.filter((l) => e.done.includes(l.id)).length / all.length) * 100);
}

export const scoreQuiz = (quiz: Question[], answers: Record<string, number>) =>
  quiz.length ? Math.round((quiz.filter((q) => answers[q.id] === q.answer).length / quiz.length) * 100) : 100;

export function certificateReady(c: CourseContent, e: Enrollment | undefined): boolean {
  const all = lessonsOf(c);
  return !!e && all.length > 0 && all.every((l) => e.done.includes(l.id))
    && c.modules.every((m) => !m.quiz.length || (e.quiz[m.id] ?? 0) >= PASS_MARK);
}

/** Próxima aula: a última aberta, se não concluída; senão a primeira pendente. */
export function nextLesson(c: CourseContent, e: Enrollment | undefined): Lesson | undefined {
  const all = lessonsOf(c);
  const pending = (l: Lesson) => !e?.done.includes(l.id);
  return all.find((l) => l.id === e?.lastLessonId && pending(l)) ?? all.find(pending) ?? all[0];
}

export function studyPlan(c: CourseContent, minutesPerWeek: number): Lesson[][] {
  const weeks: Lesson[][] = [];
  let left = 0;
  for (const l of lessonsOf(c)) {
    if (!weeks.length || l.minutes > left) { weeks.push([]); left = minutesPerWeek; }
    weeks[weeks.length - 1].push(l);
    left -= l.minutes;
  }
  return weeks;
}

// Edição e análise de cursos

const patchCourse = (s: State, id: string, f: (c: Course) => Partial<Course>): State =>
  ({ ...s, courses: s.courses.map((c) => (c.id === id ? { ...c, ...f(c) } : c)) });

export const editDraft = (s: State, id: string, draft: CourseContent) =>
  patchCourse(s, id, () => ({ draft, review: 'rascunho', reviewNote: '' }));

export function submitProblems(s: State, course: Course, day: string): string[] {
  const out: string[] = [];
  const d = course.draft;
  const clinic = s.clinics.find((c) => c.id === course.clinicId);
  if (!d.title.trim()) out.push('Dê um título ao curso.');
  if (!Number.isFinite(d.priceCents) || d.priceCents < 0) out.push('Informe um preço válido.');
  if (!d.modules.length || d.modules.some((m) => !m.title.trim() || !m.lessons.length || m.lessons.some((l) => !l.title.trim())))
    out.push('Crie ao menos um módulo, com título e aulas com título em todos eles.');
  if (d.modules.some((m) => m.quiz.some((q) => !q.text.trim() || q.options.some((o) => !o.trim()))))
    out.push('Complete todas as perguntas dos quizzes.');
  if (lessonsOf(d).some((l) => l.videoUrl.trim() && !parseVideo(l.videoUrl)))
    out.push('Use links de vídeo do YouTube, do Vimeo ou de um arquivo .mp4 ou .webm em https.');
  if (clinic && !isPaid(clinic, day)) out.push('Regularize a mensalidade da clínica para enviar cursos.');
  if (clinic && !course.live) {
    const max = PLANS[clinic.planId].maxCourses;
    const used = s.courses.filter((c) => c.clinicId === clinic.id && c.id !== course.id && (c.live || c.review === 'em_analise')).length;
    if (used >= max) out.push(`O plano ${PLANS[clinic.planId].name} permite até ${max} cursos. Mude de plano para enviar mais.`);
  }
  return out;
}

export function submitCourse(s: State, id: string, day: string): State {
  const c = s.courses.find((x) => x.id === id);
  return !c || submitProblems(s, c, day).length ? s : patchCourse(s, id, () => ({ review: 'em_analise', reviewNote: '' }));
}

export function reviewCourse(s: State, id: string, approve: boolean, note: string): State {
  if (s.courses.find((c) => c.id === id)?.review !== 'em_analise') return s;
  return patchCourse(s, id, (c) => approve
    ? { live: c.draft, review: 'aprovado', reviewNote: '' }
    : { review: 'recusado', reviewNote: note });
}
