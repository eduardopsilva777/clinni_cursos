import { exportToCanvas } from '@excalidraw/excalidraw';
import { boardKey, getBoard } from '../data/boards';
import { CATEGORIES } from '../domain/categories';
import type { CourseContent } from '../domain/types';

export async function drawMap(courseId: string, c: CourseContent, name: string): Promise<Blob | null> {
  const boards = (await Promise.all(c.modules.map(async (m) => ({ m, b: await getBoard(boardKey(courseId, m.id)) })))).filter((x) => x.b?.elements.length);
  if (!boards.length) return null;
  await document.fonts.load('700 40px "Familjen Grotesk Variable"').catch(() => {});
  const cols = boards.length > 1 ? 2 : 1, W = 2200, pad = 70, gap = 44, cw = (W - pad * 2 - gap * (cols - 1)) / cols, ch = cols === 1 ? 1250 : 860, top = 270;
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d')!;
  canvas.width = W; canvas.height = top + Math.ceil(boards.length / cols) * (ch + gap) + pad - gap;
  g.fillStyle = CATEGORIES[c.category].field; g.fillRect(0, 0, W, canvas.height);
  g.fillStyle = '#3a0d24'; g.textBaseline = 'top';
  g.font = '700 92px "Familjen Grotesk Variable", sans-serif'; g.fillText(c.title, pad, 62, W - pad * 2);
  g.font = '500 42px "Figtree Variable", sans-serif'; g.fillText(name ? `Mapa de estudo de ${name}` : 'Mapa de estudo', pad, 174);
  for (const [i, { m, b }] of boards.entries()) {
    const x = pad + (i % cols) * (cw + gap), y = top + Math.floor(i / cols) * (ch + gap);
    g.fillStyle = b!.background || '#fff'; g.beginPath(); g.roundRect(x, y, cw, ch, 36); g.fill();
    g.fillStyle = '#3a0d24'; g.font = '700 44px "Familjen Grotesk Variable", sans-serif'; g.fillText(m.title, x + 36, y + 30, cw - 72);
    const art = await exportToCanvas({ elements: b!.elements as never, files: b!.files as never, maxWidthOrHeight: 1400, exportPadding: 10, appState: { exportBackground: false } });
    const s = Math.min((cw - 72) / art.width, (ch - 140) / art.height);
    g.drawImage(art, x + (cw - art.width * s) / 2, y + 104 + (ch - 140 - art.height * s) / 2, art.width * s, art.height * s);
  }
  return new Promise((done) => canvas.toBlob(done, 'image/png'));
}
