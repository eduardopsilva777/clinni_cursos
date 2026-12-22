import { describe, expect, it } from 'vitest';
import { seed } from '../data/seed';
import { buy, myEnrollment, toggleLesson } from './rules';
import { addMark, goalDays, logStudy, markDrew, removeMark, saveTraining, upgradeEnrollment, weekOf } from './study';

const C = 'perfuracao-lobulo-helix', D = '2026-12-23';
const start = () => buy({ ...seed(), profile: { ...seed().profile, minutesPerWeek: 60 } }, C, D);
const mine = (s: ReturnType<typeof seed>) => myEnrollment(s, C)!;

describe('semana e pins', () => {
  it('a semana vai de segunda a domingo, mesmo na virada do ano', () => {
    expect(weekOf('2026-12-23')[0]).toBe('2026-12-21');
    expect(weekOf('2026-12-27')).toEqual(weekOf('2026-12-21'));
    expect(weekOf('2027-01-01')[0]).toBe('2026-12-28');
  });
  it('a meta acompanha o tempo disponível', () => expect([30, 60, 120, 300].map(goalDays)).toEqual([2, 3, 4, 5]));
  it('entrega cada pin uma vez e não tira depois', () => {
    let s = start();
    for (let i = 0; i < 5; i++) s = addMark(s, C, { id: `n${i}`, lessonId: 'x', at: 1, text: 'oi' });
    let r = logStudy(s, C, D);
    expect(r.won.map((p) => p.id)).toEqual(['notas']);
    r = logStudy(removeMark(r.state, C, 'n0'), C, D);
    expect(r.won).toEqual([]);
    expect(mine(r.state).pins).toEqual({ notas: D });
    expect(mine(r.state).days).toEqual([D]);
  });
  it('três dias na mesma semana cumprem a meta; em semanas diferentes, não', () => {
    let s = start();
    for (const d of ['2026-12-19', '2026-12-21', '2026-12-22']) s = logStudy(s, C, d).state;
    expect(mine(s).pins.semana).toBeUndefined();
    expect(logStudy(s, C, D).won.map((p) => p.id)).toEqual(['semana']);
  });
  it('a meta soma os dias de todos os cursos', () => {
    let s = buy(start(), 'curadoria-de-orelha', D);
    s = logStudy(logStudy(s, 'curadoria-de-orelha', '2026-12-21').state, 'curadoria-de-orelha', '2026-12-22').state;
    expect(logStudy(s, C, D).won.map((p) => p.id)).toEqual(['semana']);
  });
  it('guarda o melhor treino e conta cada quadro uma vez', () => {
    let s = saveTraining(saveTraining(start(), C, 80), C, 60);
    expect(mine(s).training).toBe(80);
    s = markDrew(markDrew(s, C, 'm1'), C, 'm1');
    expect(mine(s).drew).toEqual(['m1']);
  });
  it('sem matrícula nada muda', () => expect(logStudy(toggleLesson(seed(), C, 'x'), C, D).won).toEqual([]));
  it('matrícula antiga ganha os campos novos', () => {
    const { days, drew, training, pins, ...old } = mine(start());
    expect(upgradeEnrollment(old as never)).toMatchObject({ days, drew, training, pins });
  });
});
