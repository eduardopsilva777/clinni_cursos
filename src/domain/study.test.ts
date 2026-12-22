import { describe, expect, it } from 'vitest';
import { seed } from '../data/seed';
import { load } from '../data/store';
import { buy, listedCourses, myEnrollment, saveQuiz, toggleLesson } from './rules';
import * as t from './study';

const DAY = '2026-12-22', ID = 'curadoria-de-orelha';
const start = () => { const s = seed(); return buy(s, ID, listedCourses(s, s.clinics[0].paidUntil).length ? s.clinics[0].paidUntil : DAY); };
const content = () => seed().courses.find((c) => c.id === ID)!.live!;
const mine = (s: ReturnType<typeof start>) => myEnrollment(s, ID)!;

describe('notas', () => {
  it('ficam em ordem de tempo e podem ser apagadas', () => {
    let s = t.addMark(start(), ID, { id: 'b', lessonId: 'x', at: 20, text: 'depois' });
    s = t.addMark(s, ID, { id: 'a', lessonId: 'x', at: 3, text: 'antes' });
    s = t.addMark(s, ID, { id: 'c', lessonId: 'y', at: 1, text: 'outra aula' });
    expect(t.marksOf(mine(s), 'x').map((m) => m.text)).toEqual(['antes', 'depois']);
    expect(t.marksOf(mine(t.removeMark(s, ID, 'a')), 'x')).toHaveLength(1);
  });
  it('nota vazia não entra', () => {
    expect(t.marksOf(mine(t.addMark(start(), ID, { id: 'a', lessonId: 'x', at: 0, text: '  ' })), 'x')).toHaveLength(0);
  });
  it('mantém as notas da versão anterior, sem tempo', () => {
    const s = start();
    const old = { ...s, enrollments: s.enrollments.map((e) => ({ ...e, marks: undefined, cards: undefined, notes: e.courseId === ID && e.studentId === 'eu' ? { x: 'antiga', y: '' } : {} })) };
    const back = mine(load(JSON.stringify(old)) as ReturnType<typeof start>);
    expect(t.marksOf(back, 'x')).toMatchObject([{ text: 'antiga', at: null }]);
    expect(t.marksOf(back, 'y')).toHaveLength(0);
  });
  it('mostra o tempo', () => { expect([0, 65, 3725].map(t.clock)).toEqual(['0:00', '1:05', '1:02:05']); });
});

describe('cartas de revisão', () => {
  const l = () => content().modules[0].lessons;
  it('nascem das aulas concluídas e dos quizzes já feitos', () => {
    expect(t.cardsOf(content(), mine(start()))).toHaveLength(0);
    let s = toggleLesson(start(), ID, l()[0].id);
    expect(t.cardsOf(content(), mine(s))).toHaveLength(1);
    s = saveQuiz(s, ID, content().modules[0].id, 0);
    const cards = t.cardsOf(content(), mine(s));
    expect(cards).toHaveLength(1 + content().modules[0].quiz.length);
    expect(cards[cards.length - 1].back).toEqual(['A anatomia do cliente']);
  });
  it('acerto adia cada vez mais; erro volta hoje', () => {
    let s = toggleLesson(start(), ID, l()[0].id);
    const id = t.cardsOf(content(), mine(s))[0].id, due = () => mine(s).cards[id].due;
    for (const d of ['2026-12-23', '2026-12-25', '2026-12-29', '2027-01-05', '2027-01-05']) { s = t.answerCard(s, ID, id, true, DAY); expect(due()).toBe(d); }
    expect(t.dueCards(content(), mine(s), DAY)).toHaveLength(0);
    expect(t.dueCards(content(), mine(s), '2027-01-05')).toHaveLength(1);
    s = t.answerCard(s, ID, id, false, DAY);
    expect(t.dueCards(content(), mine(s), DAY)).toHaveLength(1);
  });
  it('carta de aula que saiu do curso some', () => {
    const s = toggleLesson(start(), ID, l()[0].id), c = content();
    c.modules[0].lessons.shift();
    expect(t.cardsOf(c, mine(s))).toHaveLength(0);
  });
});

it('o acabamento do módulo conta aulas e quiz', () => {
  const m = content().modules[0];
  let s = start();
  expect(t.moduleProgress(m, mine(s))).toBe(0);
  for (const l of m.lessons) s = toggleLesson(s, ID, l.id);
  expect(t.moduleProgress(m, mine(s))).toBeCloseTo(2 / 3);
  s = saveQuiz(s, ID, m.id, 70);
  expect(t.moduleProgress(m, mine(s))).toBe(1);
});
