# Clinni

Marketplace de cursos de estética. Clínicas publicam e vendem cursos pagando uma mensalidade;
quem compra estuda em uma mesa 3D: cada módulo é uma peça que ganha acabamento, com aulas, quiz e
um quadro para riscar ao lado do vídeo.

Esta é uma versão navegável, com dados de demonstração guardados no navegador de cada
pessoa. Ainda não há login, cobrança real nem servidor.

## Abrir no computador

Precisa do Node 22 ou mais novo.

    npm install
    npm run dev

## Comandos

- `npm test`: testes das regras de negócio
- `npm run build`: gera o site em `dist/`, pronto para qualquer hospedagem
- `npm run preview` e depois `npm run e2e`: percurso completo no navegador (`npm run e2e -- celular` para o celular). Precisa do Playwright instalado
- `npm run e2e:estudo`: mesa, quadro, notas, treino, pins, revisão e mapa (também aceita `-- celular`)
- `npm run pieces`: gera de novo as imagens das peças 3D

## Onde fica cada coisa

- `src/domain`: regras (mensalidade, vitrine, acesso, progresso, análise de cursos)
- `src/data`: dados de demonstração e a camada que será trocada pelo servidor na etapa 2
- `src/three`: peças 3D, iluminação e a mesa de estudo
- `src/study`: quadro (Excalidraw), moldes e carimbos, pontos do treino (`training.ts`), players de vídeo e mapa de estudo
- `vendor/sem-mermaid`: substituto vazio de uma parte do Excalidraw que não usamos
- `src/pages`: telas
- `docs/superpowers`: desenho e plano

Os quadros ficam no navegador do aluno (IndexedDB) até existir login. O quadro usa o
[Excalidraw](https://github.com/excalidraw/excalidraw), de código aberto (licença MIT).
