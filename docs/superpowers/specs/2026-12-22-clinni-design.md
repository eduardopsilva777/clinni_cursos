# Clinni: desenho da plataforma (etapa 1, versão navegável)

## Intenção
Marketplace de cursos de estética. Qualquer clínica anuncia e vende seus cursos; quem
compra assiste dentro do painel da Clinni. A etapa 1 valida a ideia e serve para mostrar
às primeiras clínicas.

## Decidido pelo dono do projeto
- Nome: **Clinni**.
- Receita: **mensalidade paga pela clínica** (sem comissão por venda).
- Site dinâmico, com animações e layouts 3D, aba de cursos, módulos e onboarding.
- Não usar nem acessar o domínio dottovip.com.br. Não há domínio próprio ainda.

## Objetivos da etapa 1
- Vitrine: abertura 3D, busca e categorias, página do curso (módulos, aula grátis,
  avaliações, preço), página da clínica, página de planos para clínicas.
- Aluno: compra simulada libera o curso na hora, onboarding curto, meus cursos,
  progresso, aula com vídeo, materiais, anotações, quiz por módulo, certificado.
- Clínica: cadastro com escolha de plano, painel, criação e edição de cursos,
  módulos e aulas, alunos, vendas, assinatura.
- Administração: aprovar clínicas e cursos, ver assinaturas e receita mensal.

## Regras
- Aula só abre para quem comprou, exceto as marcadas como grátis.
- Curso só aparece na vitrine se estiver aprovado E a clínica estiver aprovada e com
  mensalidade ativa.
- Mensalidade vencida: os cursos saem da vitrine, mas quem já comprou continua assistindo.
- Editar um curso publicado cria uma nova versão, que passa por análise. A versão aprovada
  continua no ar, e para os alunos, até a nova ser aprovada.
- Certificado só com 100% das aulas concluídas e todos os quizzes aprovados (70%).
- Tudo que é fictício (clínicas, preços, avaliações, planos) é identificado como demonstração.

## Fora da etapa 1
Login real, servidor, cobrança real, vídeos protegidos, domínio, aplicativo nativo.

## Abordagens
1. **Aplicação React no navegador, dados locais atrás de uma única camada (escolhida).**
   Abre em qualquer hospedagem, valida o percurso completo; a camada de dados é trocada
   por um servidor na etapa 2. Limite: cada navegador tem os próprios dados.
2. Aplicação completa com servidor e banco já agora: evita a troca, mas adia a validação
   e exige contas e serviços ainda não definidos.
3. Construtor pronto (WordPress/LMS): rápido, mas limita o 3D e o modelo multi-clínica.

A escolha técnica foi delegada pelo dono do projeto (ele falou só de resultados).

## Escolhas do construtor (podem ser corrigidas)
- Vite, React, TypeScript, Three.js. Regras de negócio em funções puras e testadas.
- Planos e preços da mensalidade são exemplos a definir; cada plano limita o número de cursos.
- Assinatura visual: cada categoria é uma peça 3D (argola, pinça, cílios, rolo de jade, pedras,
  esmalte). A peça começa em gesso e ganha acabamento conforme o aluno avança.
- Cores de esmalte: ameixa #3A0D24, cereja #C8143C, rosa #F7B4C6, gelo #CFE3EA, branco.
- Com mensalidade, o valor da venda do curso é 100% da clínica; na etapa 3 o pagamento
  deve ir direto para a conta de recebimento dela.
- 3D simplificado em aparelhos fracos e parado para quem pede menos movimento.

## Critério de pronto
O percurso clínica cria curso → administração aprova → aluno compra → assiste → faz quiz →
emite certificado funciona de ponta a ponta no navegador, no computador e no celular.
