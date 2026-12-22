import { describe, expect, it } from 'vitest';
import { TEMPLATES } from './templates';
import { DRILLS, regionAt, roundsFor } from './training';

describe('treino', () => {
  it('cada ponto do gabarito leva à própria região e cabe no molde', () => {
    for (const d of Object.values(DRILLS)) for (const t of d.targets) for (const [x, y] of t.at) {
      expect(regionAt(d.targets, x, y)?.id, `${d.mold} ${t.name}`).toBe(t.id);
      expect(x > 0 && y > 0 && x < TEMPLATES[d.mold].w && y < TEMPLATES[d.mold].h).toBe(true);
    }
  });
  it('longe de tudo não há região', () => expect(regionAt(DRILLS.piercing.targets, 5, 5)).toBeNull());
  it('a rodada cobre todos os pontos e as opções sempre têm a certa', () => {
    for (const d of Object.values(DRILLS)) {
      const r = roundsFor(d.targets);
      expect(new Set(r.filter((x) => x.kind === 'achar').map((x) => x.target.id)).size).toBe(d.targets.length);
      const named = r.filter((x) => x.kind === 'nomear');
      expect(named).toHaveLength(3);
      for (const x of named) { expect(x.options).toContain(x.target); expect(new Set(x.options).size).toBe(4); }
    }
  });
});
