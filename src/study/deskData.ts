import { CATEGORIES } from '../domain/categories';
import { duration } from '../domain/format';
import { certificateReady, nextLesson, PASS_MARK, progress, today } from '../domain/rules';
import { dueCards, moduleProgress, PINS } from '../domain/study';
import type { CourseContent, Enrollment } from '../domain/types';
import type { DeskData } from '../three/desk';
import { templateFor, templateUrl } from './templates';
import { DRILLS } from './training';

/** Acabamento visto na última visita à mesa; a cena anima a diferença. */
const seen = new Map<string, number>();

export function deskData(courseId: string, c: CourseContent, e: Enrollment | undefined): DeskData {
  const next = progress(c, e) < 100 ? nextLesson(c, e)?.id ?? '' : '';
  return {
    category: c.category, variant: c.variant, field: CATEGORIES[c.category].field, mold: templateUrl(templateFor[c.category]),
    next, certificate: certificateReady(c, e), due: dueCards(c, e, today()).length,
    pins: PINS.map((p) => ({ id: p.id, won: p.id in (e?.pins ?? {}) })),
    drill: { mold: templateUrl(DRILLS[c.category].mold), note: e?.training != null ? `Melhor: ${e.training}%` : 'Encontre os pontos' },
    modules: c.modules.map((m) => ({
      id: m.id, title: m.title, finish: moduleProgress(m, e), from: seen.get(`${courseId}/${m.id}`) ?? 0,
      lessons: m.lessons.map((l) => ({ id: l.id, title: l.title, note: duration(l.minutes), done: !!e?.done.includes(l.id) })),
      quiz: m.quiz.length ? { passed: (e?.quiz[m.id] ?? 0) >= PASS_MARK } : null,
    })),
  };
}
export const rememberDesk = (courseId: string, d: DeskData) => d.modules.forEach((m) => seen.set(`${courseId}/${m.id}`, m.finish));
