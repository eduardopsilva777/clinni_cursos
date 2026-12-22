# Clinni, etapa 1: plano de implementação

**Goal:** versão navegável do marketplace, com vitrine 3D, painel do aluno, da clínica e da administração.
**Architecture:** regras puras `(estado, ...) => estado` em `src/domain`; `src/data/store.ts` guarda o estado e
persiste no navegador; páginas React só leem o estado e chamam ações. Three.js carregado à parte, com imagens de reserva.
**Tech Stack:** Vite, React, TypeScript, Three.js, Vitest, Playwright.
**Spec:** `docs/superpowers/specs/2026-12-22-clinni-design.md`
**Execução:** nesta sessão, tarefa a tarefa.

## Global Constraints
- Textos em português do Brasil. Nome da plataforma: Clinni. Sem comissão: só mensalidade.
- Nenhum acesso ou menção a dottovip.com.br no produto. Dados fictícios identificados.
- Nunca pedir dados de cartão na compra simulada.
- Rotas só com letras, números e hifens no hash (`#curso--id`).

## Review Focus
- Comprar duas vezes o mesmo curso não duplica a matrícula.
- Aula removida em uma nova versão não trava o progresso em menos de 100%.
- Editar um curso em análise o tira da fila: não se aprova o que não foi lido.
- Link de vídeo inválido ou perigoso (`javascript:`) é recusado.
- Armazenamento do navegador bloqueado ou corrompido: o site abre com os dados iniciais.

## Tarefas
- [x] **1. Regras e testes** `src/domain/{types,rules,video}.ts`, `src/domain/*.test.ts`:
  `isListed`, `canWatch`, `progress`, `certificateReady`, `buy`, `editDraft`, `submitCourse`,
  `reviewCourse`, `canSubmit`, `studyPlan`, `scoreQuiz`, `parseVideo`.
- [x] **2. Dados e rotas** `src/data/{seed,store}.ts`, `src/app/router.ts` com testes de persistência e rota.
- [x] **3. Peças 3D** `src/three/*`, imagens geradas por `scripts/render-pieces.mjs` em `public/pieces`.
- [x] **4. Vitrine** início, cursos, curso, clínica, para clínicas, compra.
- [x] **5. Aluno** onboarding, meus cursos, aula, quiz, certificado.
- [x] **6. Clínica e administração** cadastro, cursos, editor, alunos, assinatura, aprovações.
- [x] **7. Verificação** `e2e/journey.mjs` percorre clínica → aprovação → compra → aulas → certificado;
  capturas no computador e no celular; README.
