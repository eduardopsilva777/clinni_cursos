import type { CategoryId } from './types';

/** `field` é a cor de esmalte que preenche o fundo da categoria. */
export const CATEGORIES: Record<CategoryId, { name: string; field: string; piece: string }> = {
  piercing: { name: 'Piercing', field: '#F7B4C6', piece: 'Argola com pedra facetada' },
  sobrancelhas: { name: 'Sobrancelhas', field: '#F3C69B', piece: 'Pinça de aço polido' },
  cilios: { name: 'Cílios', field: '#CFE3EA', piece: 'Faixa de cílios' },
  facial: { name: 'Facial', field: '#BCDDC9', piece: 'Rolo de jade' },
  corporal: { name: 'Corporal', field: '#DCC9EE', piece: 'Pedras quentes empilhadas' },
  unhas: { name: 'Unhas', field: '#FF9C92', piece: 'Vidro de esmalte' },
};
export const CATEGORY_IDS = Object.keys(CATEGORIES) as CategoryId[];
