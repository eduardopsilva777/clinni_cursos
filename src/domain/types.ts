export type CategoryId = 'piercing' | 'sobrancelhas' | 'cilios' | 'facial' | 'corporal' | 'unhas';
export type PlanId = 'essencial' | 'profissional' | 'rede';

export interface Lesson {
  id: string;
  title: string;
  minutes: number;
  free: boolean;
  points: string[];
  checklist: string[];
  videoUrl: string;
}
export interface Question { id: string; text: string; options: string[]; answer: number }
export interface Module { id: string; title: string; lessons: Lesson[]; quiz: Question[] }

/** Tudo que a clínica edita e a administração aprova. */
export interface CourseContent {
  title: string;
  tagline: string;
  category: CategoryId;
  variant: number;
  level: 'Iniciante' | 'Intermediário' | 'Avançado';
  priceCents: number;
  instructor: string;
  outcomes: string[];
  modules: Module[];
}
export type ReviewState = 'rascunho' | 'em_analise' | 'aprovado' | 'recusado';
export interface Course {
  id: string;
  clinicId: string;
  /** Versão no ar. Nula enquanto o curso nunca foi aprovado. */
  live: CourseContent | null;
  /** Versão em edição. */
  draft: CourseContent;
  review: ReviewState;
  reviewNote: string;
}
export interface Clinic {
  id: string;
  name: string;
  city: string;
  bio: string;
  responsible: string;
  status: 'em_analise' | 'aprovada' | 'recusada';
  planId: PlanId;
  /** Último dia pago da mensalidade, AAAA-MM-DD. */
  paidUntil: string;
}
/** Nota do aluno. `at` é o segundo do vídeo, ou nulo quando não tem momento. */
export interface Mark { id: string; lessonId: string; at: number | null; text: string }
export interface Review { stars: number; text: string }
export interface Enrollment {
  id: string;
  studentId: string;
  studentName: string;
  courseId: string;
  date: string;
  paidCents: number;
  done: string[];
  /** Melhor nota de cada quiz, de 0 a 100. */
  quiz: Record<string, number>;
  marks: Mark[];
  /** Revisão de cada carta: caixa atual e próximo dia. */
  cards: Record<string, { box: number; due: string }>;
  /** Dias em que estudou, AAAA-MM-DD, sem repetir. */
  days: string[];
  /** Módulos com desenho no quadro. */
  drew: string[];
  /** Melhor resultado do treino, de 0 a 100; nulo se nunca treinou. */
  training: number | null;
  /** Pins ganhos e o dia de cada um. Não se perde pin. */
  pins: Record<string, string>;
  lastLessonId: string;
  review: Review | null;
  /** Dia em que o certificado foi emitido. */
  certifiedOn?: string;
}
export interface Profile {
  name: string;
  experience: string;
  goal: string;
  minutesPerWeek: number;
  onboarded: boolean;
}
export interface State {
  v: 1;
  clinics: Clinic[];
  courses: Course[];
  enrollments: Enrollment[];
  profile: Profile;
  activeClinicId: string;
}
