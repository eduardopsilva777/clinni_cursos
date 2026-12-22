import { useSyncExternalStore } from 'react';
import * as r from '../domain/rules';
import * as study from '../domain/study';
import type { Clinic, Course, CourseContent, Enrollment, Profile, State } from '../domain/types';
import { clearBoards } from './boards';
import { seed } from './seed';

// Única porta de entrada dos dados. Na etapa 2, estas ações passam a chamar o servidor.

export const KEY = 'clinni';

export function load(raw: string | null): State {
  try {
    const s = JSON.parse(raw ?? '') as State;
    const ok = s?.v === 1 && [s.clinics, s.courses, s.enrollments].every(Array.isArray) && !!s.profile;
    return ok ? { ...s, enrollments: s.enrollments.map(study.upgradeEnrollment) } : seed();
  } catch { return seed(); }
}

const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

let state = load(typeof window === 'undefined' ? null : read());
const listeners = new Set<() => void>();

const show = (next: State) => { state = next; listeners.forEach((f) => f()); };
function set(next: State) {
  if (next === state) return;
  show(next);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* sem armazenamento, vale só nesta visita */ }
}
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => { if (e.key === KEY) show(load(e.newValue)); });
}

export const getState = () => state;
export const useApp = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, getState);

const slug = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
export const newId = (t: string) => `${slug(t) || 'item'}-${Math.random().toString(36).slice(2, 8)}`;

const pinListeners = new Set<(p: study.Pin) => void>();
export const onPin = (f: (p: study.Pin) => void) => { pinListeners.add(f); return () => { pinListeners.delete(f); }; };
/** Ação de estudo: além do efeito, conta o dia e entrega pins. */
function act(courseId: string, next: State) {
  const { state: s, won } = study.logStudy(next, courseId, r.today());
  set(s);
  won.forEach((p) => pinListeners.forEach((f) => f(p)));
}

export const actions = {
  buy: (courseId: string) => set(r.buy(state, courseId, r.today())),
  setProfile: (p: Partial<Profile>) => set({
    ...state, profile: { ...state.profile, ...p },
    enrollments: p.name ? state.enrollments.map((e) => (e.studentId === r.ME ? { ...e, studentName: p.name! } : e)) : state.enrollments,
  }),
  toggleLesson: (c: string, l: string) => act(c, r.toggleLesson(state, c, l)),
  addMark: (c: string, lessonId: string, at: number | null, text: string) => act(c, study.addMark(state, c, { id: newId('nota'), lessonId, at, text })),
  removeMark: (c: string, id: string) => set(study.removeMark(state, c, id)),
  answerCard: (c: string, id: string, knew: boolean) => act(c, study.answerCard(state, c, id, knew, r.today())),
  markDrew: (c: string, m: string) => act(c, study.markDrew(state, c, m)),
  saveTraining: (c: string, n: number) => act(c, study.saveTraining(state, c, n)),
  saveQuiz: (c: string, m: string, n: number) => act(c, r.saveQuiz(state, c, m, n)),
  updateEnrollment: (c: string, p: Partial<Enrollment>) => set(r.updateEnrollment(state, c, p)),

  registerClinic(c: Pick<Clinic, 'name' | 'city' | 'bio' | 'responsible' | 'planId'>) {
    const id = newId(c.name);
    set({ ...state, activeClinicId: id, clinics: [...state.clinics, { ...c, id, status: 'em_analise', paidUntil: r.addMonth(r.today()) }] });
  },
  updateClinic: (id: string, p: Partial<Clinic>) => set(r.updateClinic(state, id, p)),
  paySubscription: (id: string) => set(r.paySubscription(state, id, r.today())),
  setActiveClinic: (activeClinicId: string) => set({ ...state, activeClinicId }),
  createCourse(clinicId: string): string {
    const draft: CourseContent = {
      title: '', tagline: '', category: 'piercing', variant: 0, level: 'Iniciante', priceCents: 0, instructor: '', outcomes: [],
      modules: [{ id: newId('m'), title: '', quiz: [], lessons: [{ id: newId('a'), title: '', minutes: 10, free: true, points: [], checklist: [], videoUrl: '' }] }],
    };
    const c: Course = { id: newId('curso'), clinicId, live: null, draft, review: 'rascunho', reviewNote: '' };
    set({ ...state, courses: [...state.courses, c] });
    return c.id;
  },
  editDraft: (id: string, d: CourseContent) => set(r.editDraft(state, id, d)),
  submitCourse: (id: string) => set(r.submitCourse(state, id, r.today())),
  reviewCourse: (id: string, ok: boolean, note: string) => set(r.reviewCourse(state, id, ok, note)),

  /** Demonstração: um aluno no meio do primeiro curso. */
  loadExampleStudent() {
    const id = 'perfuracao-lobulo-helix';
    let s = r.buy({ ...state, profile: { name: 'Ana Beatriz', experience: 'Começando agora', goal: 'Atender meus primeiros clientes', minutesPerWeek: 60, onboarded: true } }, id, r.today());
    const c = s.courses.find((x) => x.id === id);
    if (c?.live && !r.myEnrollment(s, id)?.done.length) {
      s = r.updateEnrollment(s, id, { done: r.lessonsOf(c.live).slice(0, 4).map((l) => l.id), quiz: { [c.live.modules[0].id]: 100 } });
    }
    set(study.logStudy(s, id, r.today()).state);
  },
  reset: () => { set(seed()); void clearBoards(); },
};
