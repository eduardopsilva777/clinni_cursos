// Percurso completo: clínica cria curso, administração aprova, aluno compra, estuda e recebe o certificado.
// Uso: npm run build && npm run preview, e em outro terminal: npm run e2e
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL = process.env.URL ?? 'http://localhost:4173/';
const phone = process.argv[2] === 'celular';

const browser = await chromium.launch();
const ctx = await browser.newContext(phone ? { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' } : { viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
const p = await ctx.newPage();
p.setDefaultTimeout(8000);
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
const btn = (name, o = {}) => p.getByRole('button', { name, ...o });
const link = (name, o = {}) => p.getByRole('link', { name, ...o });
const go = (h) => p.goto(`${URL}#${h}`);
const sees = (t) => p.getByText(t).first().waitFor();
const fits = async (where) => assert.ok(await p.evaluate((w) => document.documentElement.scrollWidth <= w, p.viewportSize().width), `rolagem lateral em ${where}`);

await p.goto(URL); await fits('início');

// Clínica se cadastra e monta o curso
await go('cadastro-clinica--essencial');
await p.getByLabel('Nome da clínica').fill('Clínica Teste');
await p.getByLabel('Cidade e estado').fill('Natal, RN');
await p.getByLabel('Responsável').fill('Rita Paz');
await p.getByLabel(/^Apresentação/).fill('Cursos de teste.');
await fits('cadastro'); await btn('Cadastrar clínica').click();
await sees('Seu cadastro está em análise');
await btn('Criar curso').click();
assert.ok(await btn('Enviar para análise').isDisabled());
await p.getByLabel('Título', { exact: true }).fill('Curso de teste');
await p.getByLabel('Preço em reais').fill('150.5');
await p.getByRole('textbox', { name: 'Módulo 1' }).fill('Primeiro módulo');
await p.getByLabel('Título da aula').fill('Aula única');
await p.getByLabel('Link do vídeo').fill('javascript:alert(1)');
await sees('Este link não funciona aqui');
assert.ok(await btn('Enviar para análise').isDisabled());
await p.getByLabel('Link do vídeo').fill('');
await btn('Adicionar pergunta ao quiz').click();
await p.getByLabel('Pergunta', { exact: true }).fill('Dois mais dois?');
for (const [i, v] of ['3', '4', '5'].entries()) await p.getByLabel(`Alternativa ${i + 1}`, { exact: true }).fill(v);
await p.getByLabel('Alternativa 2 é a correta').check();
await fits('editor'); await btn('Enviar para análise').click();
await sees('O curso está na fila de análise');

// Ainda não aparece na vitrine
await go('cursos'); await p.getByLabel('Buscar').fill('curso de teste'); await sees('0 cursos encontrados');

// Administração aprova
await go('admin'); await fits('administração');
await p.locator('.rows li', { hasText: 'Clínica Teste' }).getByRole('button', { name: 'Aprovar clínica' }).click();
await p.locator('.review', { hasText: 'Curso de teste' }).getByRole('button', { name: 'Aprovar curso' }).click();

// Aluno compra e passa pelo onboarding
await go('cursos'); await p.getByLabel('Buscar').fill('curso teste'); await fits('cursos');
await link(/Curso de teste/).click(); await sees('R$ 150,50'); await fits('curso');
await link('Comprar curso').first().click();
await p.getByLabel(/^Seu nome/).fill('Ana Souza'); await fits('compra'); await btn('Concluir compra').click();
await sees('Como podemos te chamar?'); await btn('Continuar').click();
await btn('Começando agora').click(); await btn('Oferecer um serviço novo').click(); await btn('1 hora').click();
await sees('Ana, seu plano tem 1 semana'); await fits('onboarding'); await btn('Abrir minha mesa de estudo').click();
await fits('mesa'); await link(/Começar: Aula única/).click();

// Estuda; as anotações resistem a recarregar a página
await p.getByLabel(/^Nova nota/).fill('Lembrar disto'); await btn('Anotar').click(); await p.reload();
await sees('Lembrar disto');
await fits('aula'); await btn('Concluir aula').click(); await link(/Quiz do módulo/).click();
await p.getByRole('radio', { name: '3' }).check(); await btn('Enviar respostas').click(); await sees('Você acertou 0%');
await btn('Tentar de novo').click(); await p.getByRole('radio', { name: '4' }).check(); await btn('Enviar respostas').click();
await sees('Aprovado com 100%'); await fits('quiz'); await link('Ver certificado').first().click();
await p.getByRole('heading', { name: 'Ana Souza' }).waitFor(); await fits('certificado');

// Mensalidade vencida: sai da vitrine, mas quem comprou continua assistindo
await go('admin'); await btn('Vencer mensalidade de Clínica Teste').click();
await go('cursos'); await p.getByLabel('Buscar').fill('curso de teste'); await sees('0 cursos encontrados');
await go('meus-cursos'); await sees('Curso de teste'); await fits('meus cursos');
await go('painel-clinica'); await sees('Mensalidade vencida'); await fits('painel');
await go('painel-clinica--alunos'); await sees('Ana Souza'); await fits('alunos');

// Quem não comprou não abre aula paga
await go('aula--curadoria-de-orelha--cur-m1-a2'); await sees('Esta aula faz parte do curso completo');
await go('nao-existe'); await sees('Página não encontrada');

assert.deepEqual(errors, []);
await browser.close();
console.log(`Percurso completo aprovado (${phone ? 'celular' : 'computador'})`);
