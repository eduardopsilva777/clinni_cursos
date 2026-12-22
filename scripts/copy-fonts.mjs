// Copia as fontes do Excalidraw para o site. Xiaolai fica de fora: são 13 MB só para chinês.
import { cpSync, rmSync } from 'node:fs';
const to = 'public/excalidraw/fonts';
rmSync(to, { recursive: true, force: true });
cpSync('node_modules/@excalidraw/excalidraw/dist/prod/fonts', to, { recursive: true, filter: (f) => !f.includes('Xiaolai') });
