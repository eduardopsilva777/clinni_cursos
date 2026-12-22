// Gera em public/pieces as imagens das peças, usadas nos cartões e quando o aparelho não abre 3D.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

const server = await createServer({ server: { port: 5199 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => { console.error(e); process.exitCode = 1; });
await page.goto('http://localhost:5199/scripts/pieces.html');
await page.waitForFunction('window.ready', null, { timeout: 60000 });
mkdirSync('public/pieces', { recursive: true });
for (const c of ['piercing', 'sobrancelhas', 'cilios', 'facial', 'corporal', 'unhas']) {
  for (const [name, v, plaster] of [['0', 0, false], ['1', 1, false], ['gesso', 0, true]]) {
    const url = await page.evaluate(([a, b, d]) => window.shoot(a, b, d), [c, v, plaster]);
    writeFileSync(`public/pieces/${c}-${name}.webp`, Buffer.from(url.split(',')[1], 'base64'));
  }
}
await browser.close(); await server.close();
