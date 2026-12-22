# Mesa de Estudo: plano

**Spec:** `docs/superpowers/specs/2026-12-22-mesa-de-estudo-design.md`. Execução nesta sessão.

**Review Focus:** nota antiga não se perde; carta de aula que saiu do curso some da revisão; quadro corrompido
abre vazio; sair da aula logo após desenhar não perde o traço; sem WebGL a mesa continua navegável.

- [x] 1. `src/domain/study.ts` + testes: `addMark`, `removeMark`, `cardsOf`, `dueCards`, `answerCard`, `moduleProgress`; migração em `store.load`
- [x] 2. `src/data/boards.ts` (IndexedDB), `src/study/templates.ts` (moldes), `src/study/Board.tsx` (Excalidraw)
- [x] 3. `src/study/players.tsx`: tempo e salto em vídeo próprio, demonstração, YouTube e Vimeo
- [x] 4. `src/three/desk.ts` e `src/pages/Desk.tsx`
- [x] 5. Aula, quiz, revisão, mapa; links do painel e do certificado
- [x] 6. Vitrine: cartões ao vivo, abertura com rolagem, mesa de exemplo
- [x] 7. `e2e/journey.mjs` atualizado e `e2e/study.mjs`; capturas; publicar
