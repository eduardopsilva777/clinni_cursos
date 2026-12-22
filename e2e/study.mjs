// Área de estudo: mesa, quadro que fica salvo, notas com tempo, revisão, mapa e uso sem 3D.
// Uso: npm run build && npm run preview, e em outro terminal: npm run e2e:estudo (ou com -- celular)
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL = process.env.URL ?? 'http://localhost:4173/', C = 'perfuracao-lobulo-helix', M = 'plh-m2', A = 'plh-m2-a2';
const phone = process.argv[2] === 'celular';
const screen = phone ? { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } };
const browser = await chromium.launch(), errors = [], outside = [];

async function visit(options, steps, no3d = false) {
  const ctx = await browser.newContext({ ...screen, reducedMotion: 'reduce', ...options }), p = await ctx.newPage();
  p.setDefaultTimeout(12000);
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('request', (r) => { if (r.url().startsWith('http') && !r.url().startsWith(URL)) outside.push(r.url()); });
  if (no3d) await p.addInitScript(() => { const f = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : f.call(this, k, ...a); }; });
  await p.goto(`${URL}#meus-cursos`); await p.getByText('Abrir exemplo').click();
  await p.getByRole('link', { name: 'Abrir mesa de estudo' }).first().waitFor();
  await steps(p, (h) => p.goto(`${URL}#${h}`), async (where) => assert.ok(await p.evaluate((w) => document.documentElement.scrollWidth <= w, p.viewportSize().width), `rolagem lateral em ${where}`));
  await ctx.close();
}
const saved = (p) => p.evaluate(([c, m]) => new Promise((done) => {
  const r = indexedDB.open('clinni', 1);
  r.onsuccess = () => { const q = r.result.transaction('quadros').objectStore('quadros').get(`${c}/${m}`); q.onsuccess = () => { r.result.close(); done(q.result && { n: q.result.elements.length, kinds: q.result.elements.map((e) => e.type), thumb: q.result.thumb.slice(0, 15) }); }; };
}), [C, M]);
const until = async (f, what) => { for (let i = 0; i < 40; i++) { if (await f()) return; await new Promise((r) => setTimeout(r, 150)); } assert.fail(what); };

const board = visit({}, async (p, go, fits) => {
  await go(`mapa--${C}`); await p.getByText('Seu mapa ainda está em branco').waitFor();
  await go(`aula--${C}--${A}`);
  if (phone) await p.getByRole('button', { name: 'Abrir quadro' }).click();
  await p.locator('.excalidraw canvas.interactive').waitFor(); await p.waitForTimeout(1200); await fits('aula com quadro');
  assert.equal(await saved(p), undefined, 'abrir o quadro não deveria gravar nada');
  // Desenha, sai logo em seguida e o traço continua lá
  const box = await p.locator('.excalidraw canvas.interactive').boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 40, y + 30, { steps: 5 }); await p.mouse.move(x + 70, y - 10, { steps: 5 }); await p.mouse.up();
  await go(`mesa--${C}`);
  await until(async () => (await saved(p))?.kinds.includes('freedraw'), 'o traço não foi salvo');
  await until(async () => (await saved(p))?.thumb === 'data:image/webp', 'faltou a miniatura');
  await p.reload(); await p.getByText('Com desenho').waitFor(); await fits('mesa');
  // Moldes e resumo entram no mesmo quadro
  await go(`quadro--${C}--${M}`); await p.locator('.excalidraw canvas.interactive').waitFor(); await p.waitForTimeout(1000);
  await p.getByRole('button', { name: 'Moldes' }).click(); await p.getByRole('button', { name: 'Rosto' }).click();
  await until(async () => (await saved(p))?.kinds.filter((k) => k === 'image').length === 2, 'o molde não entrou');
  await go(`aula--${C}--${A}`); await p.getByRole('button', { name: 'Colar resumo no quadro' }).click();
  await until(async () => (await saved(p))?.kinds.includes('rectangle'), 'o resumo não foi colado');
  await go(`mapa--${C}`); await p.locator('.map-page img').waitFor(); await fits('mapa');
  const [file] = await Promise.all([p.waitForEvent('download'), p.getByRole('link', { name: 'Baixar imagem' }).click()]);
  assert.equal(file.suggestedFilename(), `mapa-${C}.png`);
  // Outro módulo tem o próprio quadro, e reiniciar apaga tudo
  await go(`mesa--${C}`); await p.getByRole('button', { name: 'Próximo módulo' }).click(); await p.getByText('Em branco').waitFor();
  await p.getByRole('button', { name: 'Reiniciar' }).click();
  await until(async () => (await saved(p)) === undefined, 'reiniciar não apagou os quadros');
});

const notes = visit({}, async (p, go, fits) => {
  await go(`aula--${C}--${A}`);
  await p.getByLabel('Posição do vídeo').fill('9'); await p.getByLabel(/^Nova nota/).fill('Conferir ângulo'); await p.getByRole('button', { name: 'Anotar' }).click();
  await p.getByLabel('Posição do vídeo').fill('0'); await p.getByRole('button', { name: 'Ir para 0:09' }).click();
  assert.ok(+(await p.getByLabel('Posição do vídeo').inputValue()) >= 9, 'a nota não levou ao momento certo');
  await p.getByRole('button', { name: 'Apagar nota' }).click(); assert.equal(await p.getByText('Conferir ângulo').count(), 0);
  await fits('aula');
  // Revisão só pelo teclado: errar traz a carta de volta, acertar todas encerra
  await go(`revisao--${C}`); await fits('revisão');
  const total = +(await p.locator('.review-count').innerText()).match(/de (\d+)/)[1];
  assert.ok(total > 0);
  await p.locator('.front').focus(); await p.keyboard.press('Enter'); await p.getByRole('button', { name: 'Não lembrei' }).click(); await p.waitForTimeout(100);
  await p.getByText(`0 de ${total} lembradas`).waitFor();
  for (let i = 0; i < total; i++) { await p.getByRole('button', { name: 'Virar carta' }).click(); await p.getByRole('button', { name: 'Lembrei', exact: true }).click(); await p.waitForTimeout(60); }
  await p.getByText('Revisão de hoje concluída').waitFor();
  await p.reload(); await p.getByText('Nada para revisar hoje').waitFor();
});

const flat = visit({}, async (p, go, fits) => {
  await go(`mesa--${C}`); await fits('mesa sem 3D');
  await p.getByRole('link', { name: /^Escolha da joia/ }).click(); await p.getByRole('heading', { name: 'Escolha da joia inicial' }).waitFor();
  await go(''); await p.getByRole('heading', { name: /Aqui o curso é uma mesa/ }).waitFor(); await fits('início sem 3D');
  // Sem comprar não há mesa, mas a aula grátis já vem com o quadro
  await go('mesa--curadoria-de-orelha'); await p.getByText(/não encontrad/).first().waitFor();
  await go('aula--curadoria-de-orelha--cur-m1-a1'); if (phone) await p.getByRole('button', { name: 'Abrir quadro' }).click();
  await p.locator('.excalidraw canvas.interactive').waitFor();
}, true);

const live = visit({ reducedMotion: 'no-preference' }, async (p, go) => {
  await go(`mesa--${C}`); await p.locator('.desk-canvas.is-ready').waitFor();
  // Clicar na folha dentro da cena abre a aula ou o quiz
  const box = await p.locator('.desk-canvas').boundingBox();
  let opened = false;
  await p.waitForTimeout(3000);
  for (let k = 0; k < 30 && !opened; k++) {
    const x = phone ? box.x + box.width * (0.2 + 0.12 * (k % 6)) : box.x + 400 + (box.width - 400) * (0.2 + 0.12 * (k % 6)), y = box.y + (phone ? box.height - 300 : box.height) * (0.5 + 0.09 * Math.floor(k / 6));
    await p.mouse.click(x, y); await p.waitForTimeout(700);
    opened = /#(aula|quiz|quadro)--/.test(p.url());
  }
  assert.ok(opened, 'nenhuma folha abriu pela cena 3D');
});

const results = await Promise.allSettled([board, notes, flat, live]);
await browser.close();
const bad = results.filter((r) => r.status === 'rejected');
bad.forEach((r) => console.error(r.reason));
assert.equal(bad.length, 0); assert.deepEqual(errors, []); assert.deepEqual(outside, [], 'pedidos para fora do site');
console.log(`Área de estudo aprovada (${phone ? 'celular' : 'computador'})`);
