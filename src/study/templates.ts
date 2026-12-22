import type { CategoryId } from '../domain/types';

// Moldes para riscar. São SVGs próprios: entram no quadro como imagem travada, atrás do desenho do aluno.

export type TemplateId = 'orelha' | 'rosto' | 'sobrancelha' | 'olho' | 'nariz' | 'labios' | 'mao' | 'unha' | 'costas';

const wrap = (w: number, h: number, main: string, thin: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" stroke="#8b5c6f" stroke-linecap="round" stroke-linejoin="round"><g stroke-width="5">${main}</g><g stroke-width="3" stroke="#c79fae">${thin}</g></svg>`;
const p = (d: string) => `<path d="${d}"/>`;
const mirror = (axis: number, body: string) => body + `<g transform="translate(${axis * 2} 0) scale(-1 1)">${body}</g>`;

const ear = wrap(460, 640,
  p('M118 300C70 250 52 176 84 112C116 48 190 20 262 32C346 46 408 116 412 208C416 290 376 340 344 396C320 438 322 484 296 530C274 570 234 602 192 596C150 590 128 552 134 506C138 474 146 448 140 420')
  + p('M118 300C132 316 150 322 160 338C174 360 166 384 140 392C126 398 126 410 140 420'),
  p('M112 262C104 206 118 134 164 100C214 64 292 74 334 126C378 180 372 254 338 314C318 350 296 384 290 424')
  + p('M160 338C178 318 214 306 250 320C294 338 304 384 280 424C260 456 222 470 190 462C166 456 150 440 140 420')
  + p('M176 262C212 236 266 236 306 262') + p('M190 200C216 156 270 150 306 184') + p('M176 262C172 240 178 218 190 200')
  + p('M190 462C186 474 184 486 186 498'));

const face = wrap(560, 700,
  p('M280 40C166 40 92 122 92 250C92 330 104 404 140 470C176 536 232 616 280 616C328 616 384 536 420 470C456 404 468 330 468 250C468 122 394 40 280 40Z')
  + mirror(280, p('M92 288C66 270 50 288 56 326C62 366 82 398 110 396')),
  mirror(280, p('M138 306C160 276 214 274 240 308C214 330 162 332 138 306Z') + '<circle cx="190" cy="304" r="15"/>' + p('M264 300C262 350 246 388 240 412C236 432 252 440 264 432'))
  + p('M264 432C274 442 286 442 296 432')
  + p('M206 506C236 484 262 484 280 494C298 484 324 484 354 506C324 540 236 540 206 506Z') + p('M206 506C240 512 320 512 354 506')
  + `<g stroke-dasharray="3 13">${p('M280 60V600')}${p('M110 236H450')}</g>`);

const eye = wrap(760, 440,
  p('M96 262C168 146 300 92 420 104C532 116 614 176 668 250C580 332 460 356 344 344C240 334 160 306 96 262Z')
  + '<circle cx="390" cy="224" r="100"/>',
  '<circle cx="390" cy="224" r="42"/><circle cx="420" cy="194" r="14"/>'
  + p('M96 262C116 254 134 256 150 270C140 284 124 284 110 272')
  + p('M110 196C184 90 312 44 436 58C552 72 632 128 690 206')
  + `<g stroke-dasharray="3 13">${p('M222 140L196 40')}${p('M330 104L318 18')}${p('M446 108L460 20')}${p('M556 146L598 58')}</g>`);

const hand = wrap(560, 720,
  p('M150 690C146 620 120 570 96 510C70 446 44 398 34 352C28 322 62 308 82 336C104 368 122 404 148 424C152 330 140 232 142 150C143 108 196 106 200 148C206 214 210 280 216 340C220 250 218 150 226 78C231 36 286 38 288 80C292 164 286 254 288 338C298 262 306 180 322 112C332 72 382 82 378 124C370 200 356 282 352 356C366 302 384 246 408 198C426 164 470 180 460 220C440 298 420 372 412 446C404 530 384 600 386 690'),
  p('M152 158C152 138 160 130 171 130C182 130 189 138 190 158C190 172 182 178 171 178C160 178 152 172 152 158Z')
  + p('M238 88C239 68 247 60 258 60C269 60 276 68 277 88C277 102 269 108 257 108C246 108 238 102 238 88Z')
  + p('M330 124C334 104 343 97 353 99C364 101 369 110 366 130C364 143 356 148 345 146C335 144 328 137 330 124Z')
  + p('M416 214C422 198 431 192 440 196C449 200 451 208 446 224C442 235 434 238 425 234C417 231 413 225 416 214Z')
  + p('M44 356C40 342 46 334 54 332C64 330 70 336 76 348C80 358 76 364 67 367C57 370 48 367 44 356Z')
  + p('M148 262C166 270 188 270 206 260') + p('M220 214C240 222 268 222 288 212') + p('M302 236C322 246 344 248 364 240') + p('M382 292C396 302 414 306 432 302'));

const back = wrap(620, 720,
  mirror(310, p('M256 30C256 80 262 104 226 126C178 150 104 150 72 206C50 248 48 312 36 380C30 414 24 450 22 486')
    + p('M124 300C140 380 158 430 154 494C150 556 122 600 120 690')),
  mirror(310, p('M150 214C176 190 226 196 250 226C262 270 238 322 208 352C176 330 152 272 150 214Z') + p('M226 126C252 142 284 150 310 152') + p('M194 640C230 604 276 606 304 650'))
  + `<g stroke-dasharray="3 13">${p('M310 120V620')}</g>`);

const brow = wrap(760, 420,
  p('M118 196C170 158 330 110 500 88C580 84 650 130 692 186C640 140 580 122 506 128C350 146 210 186 136 222C120 224 108 208 118 196Z'),
  p('M190 330C250 262 330 244 400 248C480 254 540 290 580 330C510 366 430 380 360 376C290 372 230 354 190 330Z') + '<circle cx="390" cy="312" r="46"/>'
  + `<g stroke-dasharray="3 13">${p('M140 400V60')}${p('M390 400L560 60')}${p('M526 400L720 148')}</g>`);
const nose = wrap(420, 500,
  mirror(210, p('M176 40C176 150 168 230 150 290C120 300 92 330 98 374C104 412 142 420 166 400')),
  mirror(210, p('M132 392C146 370 176 374 184 400') + p('M166 400C184 432 196 438 210 440') + p('M150 290C158 300 160 316 156 330')) + `<g stroke-dasharray="3 13">${p('M210 40V470')}</g>`);
const lips = wrap(600, 420,
  p('M70 210C140 150 210 96 262 96C282 96 292 108 300 112C308 108 318 96 338 96C390 96 460 150 530 210C470 290 390 334 300 334C210 334 130 290 70 210Z'),
  p('M70 210C150 200 230 216 300 208C370 216 450 200 530 210') + `<g stroke-dasharray="3 13">${p('M300 40V390')}${p('M262 40V96')}${p('M338 40V96')}</g>`);
const nail = wrap(460, 620,
  p('M60 610C58 480 62 330 76 230C90 120 150 40 230 40C310 40 370 120 384 230C398 330 402 480 400 610') + p('M120 320C108 230 124 130 160 100C200 76 260 76 300 100C336 130 352 230 340 320C322 366 138 366 120 320Z'),
  p('M132 330C160 276 300 276 328 330') + p('M136 142C190 112 270 112 324 142') + p('M104 330C124 392 336 392 356 330') + p('M92 520C160 540 300 540 368 520'));

export const TEMPLATES: Record<TemplateId, { name: string; w: number; h: number; svg: string }> = {
  orelha: { name: 'Orelha', w: 460, h: 640, svg: ear },
  rosto: { name: 'Rosto', w: 560, h: 700, svg: face },
  sobrancelha: { name: 'Sobrancelha', w: 760, h: 420, svg: brow },
  olho: { name: 'Olho', w: 760, h: 440, svg: eye },
  nariz: { name: 'Nariz', w: 420, h: 500, svg: nose },
  labios: { name: 'Lábios', w: 600, h: 420, svg: lips },
  mao: { name: 'Mão', w: 560, h: 720, svg: hand },
  unha: { name: 'Unha', w: 460, h: 620, svg: nail },
  costas: { name: 'Costas', w: 620, h: 720, svg: back },
};
export const TEMPLATE_IDS = Object.keys(TEMPLATES) as TemplateId[];
export const templateFor: Record<CategoryId, TemplateId> = {
  piercing: 'orelha', sobrancelhas: 'sobrancelha', cilios: 'olho', facial: 'rosto', corporal: 'costas', unhas: 'mao',
};
export const templateUrl = (id: TemplateId) => `data:image/svg+xml;base64,${btoa(TEMPLATES[id].svg)}`;

/** Carimbos: peças prontas para posicionar sobre o molde. */
const stamp = (w: number, h: number, body: string) => ({ w, h, url: `data:image/svg+xml;base64,${btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}" fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`)}` });
const gemAt = (x: number, y: number, k: number, c = '#c8143c') => `<path d="M${x} ${y - k}L${x + k} ${y - k * 0.3}L${x + k * 0.62} ${y + k * 0.8}H${x - k * 0.62}L${x - k} ${y - k * 0.3}Z" fill="${c}" stroke="#3a0d24" stroke-width="2"/><path d="M${x - k} ${y - k * 0.3}H${x + k}M${x - k * 0.62} ${y + k * 0.8}L${x} ${y - k * 0.3}L${x + k * 0.62} ${y + k * 0.8}" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"/>`;
export const STAMPS = {
  argola: { name: 'Argola', ...stamp(64, 64, `<path d="M22 53A25 25 0 1 1 42 53" stroke="#3a0d24" stroke-width="7"/><path d="M22 53A25 25 0 1 1 42 53" stroke="#d9c3cc" stroke-width="3.5"/><circle cx="22" cy="54" r="6" fill="#d9c3cc" stroke="#3a0d24" stroke-width="2"/>${gemAt(43, 54, 8)}`) },
  ponto: { name: 'Ponto de luz', ...stamp(40, 40, gemAt(20, 20, 16)) },
  barra: { name: 'Barra', ...stamp(110, 28, '<path d="M14 14H96" stroke="#3a0d24" stroke-width="8"/><path d="M14 14H96" stroke="#d9c3cc" stroke-width="4"/><circle cx="13" cy="14" r="9" fill="#d9c3cc" stroke="#3a0d24" stroke-width="2.5"/><circle cx="97" cy="14" r="9" fill="#c8143c" stroke="#3a0d24" stroke-width="2.5"/>') },
  marca: { name: 'Marcação', ...stamp(48, 48, '<circle cx="24" cy="24" r="14" stroke="#c8143c" stroke-width="3"/><path d="M24 3V15M24 33V45M3 24H15M33 24H45" stroke="#c8143c" stroke-width="3"/><circle cx="24" cy="24" r="3" fill="#c8143c"/>') },
  evitar: { name: 'Evitar', ...stamp(56, 56, '<circle cx="28" cy="28" r="24" fill="#c8143c" fill-opacity=".14" stroke="#c8143c" stroke-width="4"/><path d="M12 44L44 12" stroke="#c8143c" stroke-width="4"/>') },
  angulo: { name: 'Ângulo', ...stamp(96, 96, '<path d="M10 86H88M10 86L70 26" stroke="#3a0d24" stroke-width="3.5"/><path d="M52 26H70V44" stroke="#3a0d24" stroke-width="3.5"/><path d="M50 86A40 40 0 0 0 38 58" stroke="#c8143c" stroke-width="3.5"/>') },
  medida: { name: 'Medida', ...stamp(150, 34, '<rect x="2" y="4" width="146" height="26" rx="5" fill="#cfe3ea" stroke="#3a0d24" stroke-width="2.5"/><path d="M14 5V18M26 5V12M38 5V12M50 5V18M62 5V12M74 5V12M86 5V18M98 5V12M110 5V12M122 5V18M134 5V12" stroke="#3a0d24" stroke-width="2"/>') },
};
export type StampId = keyof typeof STAMPS;
export const STAMP_IDS = Object.keys(STAMPS) as StampId[];
