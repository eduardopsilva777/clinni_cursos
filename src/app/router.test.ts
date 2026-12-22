import { expect, it } from 'vitest';
import { parseRoute, to } from './router';

it('monta e lê rotas com parâmetros que têm hífen', () => {
  expect(to('aula', 'nail-art', 'nai-m1-a1')).toBe('#aula--nail-art--nai-m1-a1');
  expect(parseRoute('#aula--nail-art--nai-m1-a1')).toEqual({ page: 'aula', params: ['nail-art', 'nai-m1-a1'] });
});
it('sem hash abre o início', () => { expect(parseRoute('').page).toBe('inicio'); });
