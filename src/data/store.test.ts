import { expect, it } from 'vitest';
import { listedCourses, lessonsOf, submitProblems, today } from '../domain/rules';
import { seed } from './seed';
import { load } from './store';

it('dados corrompidos, antigos ou ausentes voltam aos iniciais', () => {
  for (const raw of [null, '', '{', 'null', '{"v":0}', '{"v":1}']) expect(load(raw).clinics.length).toBe(6);
});
it('recupera o que foi salvo', () => {
  const s = seed(); s.profile.name = 'Ana';
  expect(load(JSON.stringify(s)).profile.name).toBe('Ana');
});
it('dados iniciais são coerentes', () => {
  const s = seed();
  expect(listedCourses(s, today())).toHaveLength(8);
  for (const c of s.courses) {
    const ids = lessonsOf(c.draft).map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    if (c.clinicId !== 'calma') expect(submitProblems(s, c, today())).toEqual([]);
    for (const q of c.draft.modules.flatMap((m) => m.quiz)) expect(q.options[q.answer]).toBeTruthy();
  }
});
