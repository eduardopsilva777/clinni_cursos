# Mesa de Estudo

**Por quê:** a sala de aula estava parecida com Hotmart e Udemy (vídeo com lista ao lado). O dono quer
um jeito único de viver o curso, com mais 3D, movimento e um quadro integrado.

**Escolhida: Mesa de Estudo.** Alternativas: Ateliê 3D (impressiona, mas pesa no celular e não se adapta a
cada clínica) e Treino interativo (ensina muito, mas exige exercício sob medida por tema; fica para depois).

## O que o aluno encontra
- **Mesa** (`#mesa--curso`): cena 3D. Cada módulo é uma peça que ganha acabamento; aulas, quiz e quadro são
  folhas sobre a mesa, ligadas por uma trilha. A câmera entra voando e vai ao módulo atual. Um painel comum
  repete tudo em links, para teclado, leitor de tela e aparelhos sem 3D.
- **Aula com quadro** (`#aula--curso--aula`): vídeo de um lado, Excalidraw do outro; no celular, quadro em tela cheia.
  Concluir a aula volta à mesa, onde a peça avança.
- **Um quadro por módulo**, que já nasce com o molde da categoria (orelha, rosto, olho, mão, costas). A miniatura
  aparece na mesa.
- **Notas no tempo do vídeo:** tocar na nota volta ao momento.
- **Revisão** (`#revisao--curso`): cartas 3D feitas do próprio curso (perguntas dos quizzes e pontos das aulas
  concluídas). Acertou, volta em 1, 3, 7 e 14 dias; errou, volta na mesma sessão.
- **Mapa de estudo** (`#mapa--curso`): os quadros reunidos em uma imagem.
- **Vitrine:** peças dos cartões ao vivo em 3D ao passar o mouse ou rolar; abertura que se espalha com a rolagem;
  mesa de exemplo clicável no início.

## Regras
- Nada disso pede trabalho extra da clínica.
- Quadros ficam no aparelho (IndexedDB), por causa das fotos. Sem armazenamento, valem só na visita.
- Excalidraw só carrega ao abrir um quadro. Fontes servidas por nós, sem CDN.
- Aula grátis também abre o quadro, para experimentar; notas exigem compra.
- Notas escritas na versão anterior são mantidas, sem marca de tempo.
