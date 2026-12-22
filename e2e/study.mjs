// Área de estudo: mesa, quadro que fica salvo, notas com tempo, revisão, mapa e uso sem 3D.
// Uso: npm run build && npm run preview, e em outro terminal: npm run e2e:estudo (ou com -- celular)
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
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

const board = () => visit({}, async (p, go, fits) => {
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
  // Carimbo e foto da prática
  await p.getByRole('button', { name: 'Carimbos' }).click(); await p.getByRole('button', { name: 'Argola' }).click();
  await until(async () => (await saved(p))?.kinds.filter((k) => k === 'image').length === 3, 'o carimbo não entrou');
  await p.locator('.board-bar input[type=file]').setInputFiles('public/pieces/' + readdirSync('public/pieces')[0]);
  await until(async () => (await saved(p))?.kinds.filter((k) => k === 'image').length === 4, 'a foto não entrou');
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

const notes = () => visit({}, async (p, go, fits) => {
  await go(`aula--${C}--${A}`);
  await p.getByLabel('Posição do vídeo').fill('9'); await p.getByLabel(/^Nova nota/).fill('Conferir ângulo'); await p.getByRole('button', { name: 'Anotar' }).click();
  await p.getByLabel('Posição do vídeo').fill('0'); await p.getByRole('button', { name: 'Ir para 0:09' }).click();
  assert.ok(+(await p.getByLabel('Posição do vídeo').inputValue()) >= 9, 'a nota não levou ao momento certo');
  await p.getByRole('button', { name: 'Apagar nota' }).click(); assert.equal(await p.getByText('Conferir ângulo').count(), 0);
  await fits('aula');
  if (!phone) {
    // Divisória pelo teclado, e o vídeo continua montado, no mesmo ponto, sobre o quadro
    const width = async () => (await p.locator('.split-video').boundingBox()).width, before = await width();
    await p.getByRole('separator').focus(); await p.keyboard.press('ArrowRight'); assert.ok(await width() > before, 'a divisória não moveu');
    await p.locator('.player-box').evaluate((el) => { el.dataset.mesmo = '1'; });
    await p.getByRole('button', { name: 'Quadro', exact: true }).click(); assert.equal(await p.locator('.player-box').getAttribute('data-mesmo'), '1');
    await p.getByRole('button', { name: 'Esconder vídeo' }).click(); await p.getByRole('button', { name: 'Mostrar vídeo' }).click(); await fits('quadro com vídeo flutuante');
    await p.getByRole('button', { name: 'Lado a lado' }).click();
  }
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

const flat = () => visit({}, async (p, go, fits) => {
  await go(`mesa--${C}`); await fits('mesa sem 3D');
  await p.getByRole('link', { name: /^Escolha da joia/ }).click(); await p.getByRole('heading', { name: 'Escolha da joia inicial' }).waitFor();
  await go(''); await p.getByRole('heading', { name: /Aqui o curso é uma mesa/ }).waitFor(); await fits('início sem 3D');
  // Sem comprar não há mesa, mas a aula grátis já vem com o quadro
  await go('mesa--curadoria-de-orelha'); await p.getByText(/não encontrad/).first().waitFor();
  await go('aula--curadoria-de-orelha--cur-m1-a1'); if (phone) await p.getByRole('button', { name: 'Abrir quadro' }).click();
  await p.locator('.excalidraw canvas.interactive').waitFor();
}, true);

const live = () => visit({ reducedMotion: 'no-preference' }, async (p, go) => {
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

// Treino completo pelo teclado e por toque, com e sem 3D, até ganhar o pin
const drill = (no3d) => () => visit({}, async (p, go, fits) => {
  await go(`treino--${C}`); await p.locator(no3d ? '.drill-flat' : '.drill-canvas').waitFor(); await p.waitForTimeout(no3d ? 100 : 2500); await fits('treino');
  const spots = { 'Lóbulo': [205, 540], 'Hélix': [391, 220], 'Tragus': [148, 362], 'Concha': [232, 385], 'Antitragus': [206, 470], 'Flat': [240, 122] };
  const names = { '205,540': 'Lóbulo', '384,160': 'Hélix', '148,362': 'Tragus', '232,385': 'Concha', '206,470': 'Antitragus', '240,122': 'Flat' };
  for (let k = 0; k < 9; k++) {
    await p.getByText(`Etapa ${k + 1} de 9`).waitFor();
    const title = await p.locator('.drill-panel h2').innerText();
    if (title.startsWith('Toque em')) {
      if (no3d) {
        const [x, y] = spots[title.replace('Toque em: ', '')];
        const at = await p.locator('.drill-flat').evaluate((el, [a, b]) => { const q = new DOMPoint(a, b).matrixTransform(el.getScreenCTM()); return [q.x, q.y]; }, [x, y]);
        await p.mouse.click(...at);
      } else await p.getByRole('button', { name: 'Mostrar onde fica' }).click();
    } else if (no3d) {
      const at = await p.locator('.drill-flat circle[fill=none]').evaluate((el) => `${el.getAttribute('cx')},${el.getAttribute('cy')}`);
      await p.getByRole('button', { name: names[at], exact: true }).click();
    } else for (const b of await p.locator('.drill-options button').all()) { if (await p.locator('.drill-ok').count()) break; await b.click(); }
    await p.locator('.drill-ok').waitFor(); await p.keyboard.press('Enter');
  }
  if (no3d) { await p.getByText('Treino sem nenhum erro').waitFor(); await p.getByText('Novo pin: Mão certeira').waitFor(); }
  else await p.getByText('na primeira tentativa').waitFor();
  await go(`pins--${C}`); await p.getByRole('heading', { name: /de 8 pins/ }).waitFor(); await fits('pins');
  assert.equal(await p.locator('.pins-page li.won', { hasText: 'Mão certeira' }).count(), no3d ? 1 : 0);
}, no3d);
// Tocar no relevo 3D acerta o ponto; girar a mesa não abre folha nenhuma
const touch3d = () => visit({}, async (p, go) => {
  await go(`treino--${C}`); await p.locator('.drill-canvas').waitFor(); await p.waitForTimeout(2500);
  const b = await p.locator('.drill-canvas').boundingBox();
  let felt = false;
  for (const [fx, fy] of [[0.5, 0.6], [0.5, 0.5], [0.45, 0.75]]) { if (felt) break; await p.mouse.click(b.x + b.width * fx, b.y + b.height * fy); await p.waitForTimeout(500); felt = await p.locator('.drill-ok, .drill-no').count() > 0; }
  assert.ok(felt, 'o relevo não respondeu ao toque');
  await go(`mesa--${C}`); await p.locator('.desk-canvas.is-ready').waitFor(); await p.waitForTimeout(1200);
  const d = await p.locator('.desk-canvas').boundingBox(), x = d.x + d.width * 0.7, y = d.y + d.height * (phone ? 0.3 : 0.6);
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x - 120, y + 10, { steps: 5 }); await p.mouse.up();
  await p.getByRole('button', { name: 'Voltar ao ângulo inicial' }).click(); await p.getByRole('button', { name: 'Voltar ao ângulo inicial' }).waitFor({ state: 'hidden' });
  assert.match(p.url(), /#mesa--/);
  await p.keyboard.press('ArrowRight'); await p.getByText('Módulo 3 de 3').waitFor();
});

// Em dois grupos: sem placa de vídeo, muitas cenas 3D ao mesmo tempo disputam o processador.
const results = [];
for (const group of [[board, notes, flat, drill(true)], [live, drill(false), touch3d]]) results.push(...await Promise.allSettled(group.map((f) => f())));
await browser.close();
const bad = results.filter((r) => r.status === 'rejected');
bad.forEach((r) => console.error(r.reason));
assert.equal(bad.length, 0); assert.deepEqual(errors, []); assert.deepEqual(outside, [], 'pedidos para fora do site');
console.log(`Área de estudo aprovada (${phone ? 'celular' : 'computador'})`);
