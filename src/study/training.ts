import type { CategoryId } from '../domain/types';
import type { TemplateId } from './templates';

// Treino: o aluno encontra e reconhece pontos em um relevo 3D. Coordenadas no desenho do molde.

export interface Target { id: string; name: string; fact: string; at: [number, number][]; r: number }
export interface Drill { mold: TemplateId; title: string; targets: Target[] }

export const DRILLS: Record<CategoryId, Drill> = {
  piercing: { mold: 'orelha', title: 'Pontos da orelha', targets: [
    { id: 'lobulo', name: 'Lóbulo', fact: 'Parte macia, sem cartilagem.', at: [[205, 540]], r: 56 },
    { id: 'helix', name: 'Hélix', fact: 'Borda externa da cartilagem.', at: [[384, 160], [391, 220], [368, 300], [330, 82]], r: 38 },
    { id: 'tragus', name: 'Tragus', fact: 'Saliência à frente do canal auditivo.', at: [[148, 362]], r: 30 },
    { id: 'concha', name: 'Concha', fact: 'Cavidade central da orelha.', at: [[232, 385]], r: 48 },
    { id: 'antitragus', name: 'Antitragus', fact: 'Saliência do lado oposto ao tragus.', at: [[206, 470]], r: 26 },
    { id: 'flat', name: 'Flat', fact: 'Área plana logo abaixo da borda superior.', at: [[240, 122], [300, 142]], r: 34 },
  ] },
  sobrancelhas: { mold: 'sobrancelha', title: 'Mapa da sobrancelha', targets: [
    { id: 'inicio', name: 'Início', fact: 'Alinhado com a lateral do nariz.', at: [[140, 198]], r: 44 },
    { id: 'corpo', name: 'Corpo', fact: 'Trecho entre o início e o ponto alto.', at: [[320, 138]], r: 70 },
    { id: 'alto', name: 'Ponto alto', fact: 'Onde o arco muda de direção.', at: [[535, 104]], r: 44 },
    { id: 'cauda', name: 'Cauda', fact: 'Afina até a linha do canto externo do olho.', at: [[668, 160]], r: 46 },
  ] },
  cilios: { mold: 'olho', title: 'Regiões do olho', targets: [
    { id: 'interno', name: 'Canto interno', fact: 'Pede os fios mais curtos.', at: [[112, 264]], r: 46 },
    { id: 'externo', name: 'Canto externo', fact: 'Lado mais distante do nariz.', at: [[656, 250]], r: 46 },
    { id: 'superior', name: 'Raiz dos cílios superiores', fact: 'Onde ficam os fios que recebem a extensão.', at: [[230, 160], [320, 118], [420, 106], [540, 146]], r: 36 },
    { id: 'inferior', name: 'Raiz dos cílios inferiores', fact: 'Fica isolada com a proteção.', at: [[230, 312], [320, 340], [420, 346], [540, 314]], r: 36 },
    { id: 'iris', name: 'Íris', fact: 'Parte colorida, em volta da pupila.', at: [[390, 224]], r: 84 },
  ] },
  facial: { mold: 'rosto', title: 'Regiões do rosto', targets: [
    { id: 'testa', name: 'Testa', fact: 'Parte de cima da zona T.', at: [[280, 150], [210, 170], [350, 170]], r: 58 },
    { id: 'glabela', name: 'Glabela', fact: 'Espaço entre as sobrancelhas.', at: [[280, 268]], r: 30 },
    { id: 'olheira', name: 'Região das olheiras', fact: 'Pele fina, logo abaixo do olho.', at: [[190, 348], [370, 348]], r: 32 },
    { id: 'nariz', name: 'Dorso do nariz', fact: 'Parte central da zona T.', at: [[280, 370]], r: 32 },
    { id: 'bochecha', name: 'Bochecha', fact: 'Lateral do rosto, abaixo da maçã.', at: [[158, 432], [402, 432]], r: 46 },
    { id: 'queixo', name: 'Queixo', fact: 'Base da zona T.', at: [[280, 578]], r: 38 },
  ] },
  corporal: { mold: 'costas', title: 'Regiões das costas', targets: [
    { id: 'ombro', name: 'Ombro', fact: 'Extremidade lateral do tronco.', at: [[92, 205], [528, 205]], r: 44 },
    { id: 'trapezio', name: 'Trapézio', fact: 'Músculo entre o pescoço e o ombro.', at: [[228, 160], [392, 160]], r: 40 },
    { id: 'escapula', name: 'Escápula', fact: 'Osso plano na parte de cima das costas.', at: [[202, 272], [418, 272]], r: 46 },
    { id: 'coluna', name: 'Coluna', fact: 'Linha central, sem pressão direta.', at: [[310, 240], [310, 330], [310, 420]], r: 36 },
    { id: 'lombar', name: 'Lombar', fact: 'Parte de baixo das costas.', at: [[245, 545], [375, 545]], r: 52 },
  ] },
  unhas: { mold: 'unha', title: 'Partes da unha', targets: [
    { id: 'borda', name: 'Borda livre', fact: 'Parte que passa da ponta do dedo.', at: [[230, 100]], r: 34 },
    { id: 'lamina', name: 'Lâmina', fact: 'Superfície que recebe o produto.', at: [[230, 205]], r: 62 },
    { id: 'lunula', name: 'Lúnula', fact: 'Meia-lua clara na base.', at: [[230, 318]], r: 30 },
    { id: 'cuticula', name: 'Cutícula', fact: 'Pele que sela a base da unha.', at: [[230, 366]], r: 24 },
    { id: 'lateral', name: 'Dobra lateral', fact: 'Pele que acompanha os lados da unha.', at: [[100, 235], [360, 235]], r: 34 },
  ] },
};

/** Região tocada: a mais próxima em relação ao próprio tamanho. */
export function regionAt(targets: Target[], x: number, y: number): Target | null {
  let best: Target | null = null, score = 1;
  for (const t of targets) for (const [a, b] of t.at) {
    const d = Math.hypot(x - a, y - b) / t.r;
    if (d <= score) { score = d; best = t; }
  }
  return best;
}

export interface Round { kind: 'achar' | 'nomear'; target: Target; options: Target[] }
const shuffle = <V,>(list: V[], random: () => number) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
/** Primeiro encontrar todos os pontos, depois dizer o nome de três deles. */
export function roundsFor(targets: Target[], random = Math.random): Round[] {
  return [
    ...shuffle(targets, random).map((target): Round => ({ kind: 'achar', target, options: [] })),
    ...shuffle(targets, random).slice(0, 3).map((target): Round => ({ kind: 'nomear', target, options: shuffle([target, ...shuffle(targets.filter((t) => t !== target), random).slice(0, 3)], random) })),
  ];
}
