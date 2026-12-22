import { addMonth, isoDate, lessonsOf } from '../domain/rules';
import type { Course, CourseContent, Enrollment, Lesson, Module, Question, State } from '../domain/types';

// Clínicas, pessoas, preços e avaliações deste arquivo são fictícios, só para demonstração.

type L = [title: string, minutes: number, points: string[], checklist?: string[]];
type Q = [text: string, options: string[], answer: number];

const mods = (id: string, list: [string, L[], Q[]][]): Module[] => list.map(([title, ls, qs], m) => ({
  id: `${id}-m${m + 1}`, title,
  lessons: ls.map(([t, minutes, points, checklist], i): Lesson => ({
    id: `${id}-m${m + 1}-a${i + 1}`, title: t, minutes, points, checklist: checklist ?? [], videoUrl: '', free: m === 0 && i === 0,
  })),
  quiz: qs.map(([text, options, answer], i): Question => ({ id: `${id}-m${m + 1}-q${i + 1}`, text, options, answer })),
}));

const course = (id: string, clinicId: string, c: CourseContent, live = true): Course =>
  ({ id, clinicId, live: live ? c : null, draft: c, review: live ? 'aprovado' : 'em_analise', reviewNote: '' });

const COURSES: Course[] = [
  course('perfuracao-lobulo-helix', 'helix', {
    title: 'Perfuração de lóbulo e hélix', category: 'piercing', variant: 0, level: 'Iniciante', priceCents: 49700, instructor: 'Lia Moura',
    tagline: 'Da bancada montada ao retorno do cliente, com foco em biossegurança.',
    outcomes: ['Montar uma bancada limpa e organizada', 'Marcar o ponto com simetria', 'Escolher a joia inicial certa', 'Orientar a cicatrização por escrito'],
    modules: mods('plh', [
      ['Bancada e biossegurança', [
        ['O que você vai aprender', 6, ['Como o curso está dividido', 'O que praticar em pele sintética antes de atender', 'Quando não perfurar e encaminhar']],
        ['Montagem da bancada', 18, ['Separar área limpa e área contaminada', 'Abrir material estéril na frente do cliente', 'Descartar agulhas na caixa rígida'], ['Superfície desinfetada', 'Material dentro da validade', 'Caixa de perfurocortantes ao alcance', 'Luvas novas separadas']],
        ['Esterilização e registro', 22, ['Limpar antes de esterilizar', 'Registrar cada ciclo da autoclave', 'Guardar os pacotes protegidos'], ['Indicador do pacote conferido', 'Ciclo anotado no caderno']],
      ], [
        ['Onde a agulha usada deve ser descartada?', ['No lixo comum, com a tampa', 'Na caixa rígida para perfurocortantes', 'No saco de recicláveis'], 1],
        ['O que vem antes da esterilização?', ['A limpeza do instrumento', 'A embalagem com a peça suja', 'O armazenamento'], 0],
      ]],
      ['Marcação e joia', [
        ['Anatomia da orelha', 20, ['Diferença entre lóbulo e cartilagem', 'Como avaliar a espessura do tecido', 'Regiões que pedem mais cuidado']],
        ['Marcação simétrica', 16, ['Marcar com o cliente sentado e olhando para frente', 'Conferir no espelho com o cliente', 'Refazer a marca sempre que houver dúvida'], ['Marca conferida de frente', 'Marca conferida de perfil', 'Cliente aprovou no espelho']],
        ['Escolha da joia inicial', 19, ['Material próprio para perfuração nova', 'Espaço para o inchaço dos primeiros dias', 'Quando trocar por uma peça menor']],
      ], [
        ['Por que a joia inicial precisa de folga?', ['Para acomodar o inchaço', 'Para ficar mais visível', 'Para trocar no mesmo dia'], 0],
        ['Quem aprova a marcação antes de perfurar?', ['Só o profissional', 'O cliente, no espelho', 'Ninguém, a marca é padrão'], 1],
      ]],
      ['Atendimento e retorno', [
        ['O passo a passo do atendimento', 28, ['Conferir a ficha de saúde', 'Explicar cada etapa antes de fazer', 'Observar o cliente depois do procedimento']],
        ['Cicatrização e sinais de alerta', 21, ['Higiene diária sem excesso', 'O que é esperado e o que não é', 'Quando orientar a procurar um médico'], ['Orientações entregues por escrito', 'Retorno agendado']],
      ], [
        ['Diante de sinais de infecção, o que fazer?', ['Trocar a joia em casa', 'Orientar a procurar atendimento médico', 'Esperar um mês'], 1],
      ]],
    ]),
  }),
  course('curadoria-de-orelha', 'helix', {
    title: 'Curadoria de orelha', category: 'piercing', variant: 1, level: 'Intermediário', priceCents: 38900, instructor: 'Téo Prado',
    tagline: 'Planeje combinações de joias que respeitam a anatomia de cada cliente.',
    outcomes: ['Ler a orelha antes de propor', 'Montar um projeto em etapas', 'Combinar metais, volumes e brilho'],
    modules: mods('cur', [
      ['Leitura da orelha', [
        ['Projeto antes da agulha', 8, ['O que é curadoria', 'Como fotografar a orelha', 'Como ouvir o que o cliente quer']],
        ['Mapa de pontos possíveis', 24, ['Pontos que combinam entre si', 'Distância entre joias', 'Limites da anatomia']],
      ], [['O que define os pontos possíveis?', ['A moda do momento', 'A anatomia do cliente', 'O estoque de joias'], 1]]],
      ['Composição', [
        ['Volume, brilho e respiro', 26, ['Uma peça principal por projeto', 'Repetir metal para dar unidade', 'Deixar espaço vazio de propósito']],
        ['Projeto em etapas', 18, ['Quantas perfurações por visita', 'Ordem de cicatrização', 'Como apresentar o orçamento'], ['Foto com os pontos marcados', 'Etapas com datas', 'Valor de cada etapa']],
      ], [['Por que dividir o projeto em etapas?', ['Para respeitar a cicatrização', 'Para vender mais caro', 'Porque a joia demora'], 0]]],
    ]),
  }),
  course('design-de-sobrancelhas', 'arco', {
    title: 'Design de sobrancelhas do zero', category: 'sobrancelhas', variant: 0, level: 'Iniciante', priceCents: 29700, instructor: 'Nara Lins',
    tagline: 'Meça, desenhe e retire só o necessário, com um método que se repete.',
    outcomes: ['Medir início, arco e fim', 'Corrigir assimetrias com henna', 'Atender em 40 minutos'],
    modules: mods('des', [
      ['Medidas', [
        ['Conheça o método', 7, ['Os três pontos de referência', 'Materiais da primeira semana', 'Como treinar no papel']],
        ['Início, arco e fim', 23, ['Usar o rosto como régua', 'Marcar com lápis claro', 'Comparar os dois lados'], ['Três pontos marcados', 'Lados comparados com paquímetro']],
      ], [['Quantos pontos de referência o método usa?', ['Dois', 'Três', 'Seis'], 1]]],
      ['Retirada e henna', [
        ['Pinça sem falhas', 21, ['Esticar a pele', 'Puxar no sentido do fio', 'Parar e olhar de longe']],
        ['Henna no tom certo', 27, ['Teste de alergia antes', 'Escolher o tom pela raiz do cabelo', 'Tempo de ação e retirada'], ['Teste de alergia feito', 'Tom aprovado pela cliente']],
      ], [
        ['Em que sentido o fio deve ser puxado?', ['No sentido do crescimento', 'Contra o crescimento', 'Tanto faz'], 0],
        ['O que fazer antes da henna?', ['Teste de alergia', 'Depilar com cera', 'Aplicar maquiagem'], 0],
      ]],
    ]),
  }),
  course('extensao-fio-a-fio', 'arco', {
    title: 'Extensão de cílios fio a fio', category: 'cilios', variant: 0, level: 'Intermediário', priceCents: 54900, instructor: 'Nara Lins',
    tagline: 'Isolamento limpo, curvatura certa e manutenção que segura a cliente.',
    outcomes: ['Isolar um fio por vez', 'Escolher curvatura e espessura', 'Montar o mapa de cílios'],
    modules: mods('fio', [
      ['Preparação', [
        ['Como funciona a técnica', 9, ['Diferença entre fio a fio e volume', 'Quem não deve fazer', 'O ambiente ideal']],
        ['Isolamento e higiene', 25, ['Limpar os fios naturais', 'Proteger os cílios inferiores', 'Isolar um fio por vez'], ['Pinças higienizadas', 'Fita posicionada sem tocar o olho']],
      ], [['O que é isolar?', ['Separar um fio natural dos demais', 'Colar vários fios juntos', 'Cobrir os olhos'], 0]]],
      ['Mapa e aplicação', [
        ['Mapa de cílios', 22, ['Ler o formato do olho', 'Distribuir tamanhos', 'Escolher a curvatura']],
        ['Aplicação e retoque', 34, ['Quantidade de cola', 'Distância da pele', 'Conversa sobre manutenção']],
      ], [['O mapa de cílios parte de quê?', ['Do formato do olho', 'Do preço do pacote', 'Da cor do cabelo'], 0]]],
    ]),
  }),
  course('limpeza-de-pele-profissional', 'derme', {
    title: 'Limpeza de pele profissional', category: 'facial', variant: 0, level: 'Iniciante', priceCents: 42900, instructor: 'Iris Campos',
    tagline: 'Um protocolo completo, da ficha de avaliação ao protetor solar.',
    outcomes: ['Avaliar o tipo de pele', 'Seguir um protocolo em sete passos', 'Orientar o cuidado em casa'],
    modules: mods('lim', [
      ['Avaliação', [
        ['Visão geral do protocolo', 8, ['Os sete passos', 'Tempo de cada etapa', 'O que entregar por escrito']],
        ['Ficha e tipo de pele', 24, ['Perguntas que não podem faltar', 'Observar sob boa luz', 'Quando adiar o atendimento'], ['Ficha assinada', 'Alergias anotadas', 'Medicamentos em uso anotados']],
      ], [['O que vem antes de qualquer produto?', ['A ficha de avaliação', 'A extração', 'A máscara'], 0]]],
      ['Protocolo', [
        ['Higienizar e preparar', 20, ['Dupla limpeza', 'Esfoliação leve', 'Emoliência']],
        ['Extração com cuidado', 29, ['Pressão correta', 'Limite de tempo', 'O que não extrair']],
        ['Calmante, máscara e protetor', 18, ['Escolher a máscara pela pele', 'Finalizar com protetor', 'Combinar o retorno'], ['Protetor aplicado', 'Cuidados em casa entregues']],
      ], [['Como o atendimento termina?', ['Com protetor solar', 'Com esfoliação', 'Com a ficha'], 0]]],
    ]),
  }),
  course('massagem-pedras-quentes', 'derme', {
    title: 'Massagem com pedras quentes', category: 'corporal', variant: 0, level: 'Intermediário', priceCents: 35900, instructor: 'Davi Rocha',
    tagline: 'Temperatura segura, sequência fluida e um atendimento que relaxa de verdade.',
    outcomes: ['Aquecer e testar as pedras', 'Conduzir uma sequência de 60 minutos', 'Reconhecer contraindicações'],
    modules: mods('ped', [
      ['Segurança', [
        ['Por que usar pedras', 7, ['O que o calor faz', 'Expectativas da pessoa atendida', 'Contraindicações principais']],
        ['Temperatura e teste', 19, ['Medir com termômetro', 'Testar primeiro em você', 'Perguntar durante toda a sessão'], ['Termômetro conferido', 'Teste na própria pele', 'Pessoa confirmou o conforto']],
      ], [['Quem testa a temperatura primeiro?', ['O profissional, na própria pele', 'A pessoa atendida', 'Ninguém'], 0]]],
      ['Sequência', [
        ['Costas e ombros', 31, ['Deslizar sem perder o contato', 'Trocar a pedra sem interromper', 'Ritmo da respiração']],
        ['Pernas e fechamento', 26, ['Movimento em direção ao centro do corpo', 'Retirar o calor aos poucos', 'Oferecer água e tempo']],
      ], [['Como trocar de pedra?', ['Sem perder o contato', 'Parando a massagem', 'Pedindo para a pessoa levantar'], 0]]],
    ]),
  }),
  course('alongamento-em-gel', 'cuticula', {
    title: 'Alongamento de unhas em gel', category: 'unhas', variant: 0, level: 'Iniciante', priceCents: 33900, instructor: 'Jade Amaral',
    tagline: 'Estrutura resistente, acabamento fino e manutenção sem estragar a unha.',
    outcomes: ['Preparar a unha sem desgastar', 'Construir o ponto de tensão', 'Lixar e dar brilho'],
    modules: mods('gel', [
      ['Preparo', [
        ['O que faz uma unha durar', 8, ['Preparo é metade do resultado', 'Materiais essenciais', 'Erros que descolam o gel']],
        ['Cutícula e superfície', 20, ['Empurrar sem ferir', 'Tirar só o brilho', 'Desidratar antes do gel'], ['Unha sem oleosidade', 'Lixa nova separada']],
      ], [['Quanto lixar na preparação?', ['Só até tirar o brilho', 'Até afinar a unha', 'Até sentir calor'], 0]]],
      ['Construção', [
        ['Molde e ponto de tensão', 32, ['Encaixar o molde sem folga', 'Onde a unha precisa de mais gel', 'Camadas finas']],
        ['Lixamento e brilho', 24, ['Ordem das lixas', 'Conferir de perfil', 'Selar a ponta']],
      ], [['Como aplicar o gel?', ['Em camadas finas', 'Em uma camada grossa', 'Sem preparo'], 0]]],
    ]),
  }),
  course('nail-art-minimalista', 'cuticula', {
    title: 'Nail art minimalista', category: 'unhas', variant: 1, level: 'Intermediário', priceCents: 19700, instructor: 'Jade Amaral',
    tagline: 'Linhas finas, pontos e meia-lua para oferecer como serviço extra.',
    outcomes: ['Traçar linhas firmes', 'Criar dez desenhos base', 'Cobrar pelo tempo certo'],
    modules: mods('nai', [
      ['Traço', [
        ['Pincel, pressão e respiração', 11, ['Como segurar o pincel', 'Quantidade de tinta', 'Treino de dez minutos por dia']],
        ['Dez desenhos base', 33, ['Linha central', 'Meia-lua', 'Pontos em sequência'], ['Dez desenhos feitos em tips']],
      ], [['Quanto treinar por dia?', ['Dez minutos', 'Só no fim de semana', 'Nunca'], 0]]],
    ]),
  }),
  course('relaxamento-corporal', 'calma', {
    title: 'Rotina de relaxamento corporal', category: 'corporal', variant: 1, level: 'Iniciante', priceCents: 24900, instructor: 'Caio Neves',
    tagline: 'Uma sessão curta para oferecer no intervalo do trabalho.',
    outcomes: ['Montar uma sessão de 30 minutos'],
    modules: mods('rot', [['Sessão curta', [['Antes de começar', 6, ['Ambiente e postura', 'Perguntas iniciais']], ['Trinta minutos bem usados', 24, ['Ordem dos movimentos', 'Fechamento']]], []]]),
  }),
  course('esfoliacao-mecanica', 'contorno', {
    title: 'Esfoliação facial mecânica', category: 'facial', variant: 1, level: 'Avançado', priceCents: 61900, instructor: 'Bel Sampaio',
    tagline: 'Indicações, limites e cuidados depois da sessão.',
    outcomes: ['Avaliar indicação', 'Controlar pressão e passadas', 'Planejar o intervalo entre sessões'],
    modules: mods('pee', [['Fundamentos', [
      ['Indicações e limites', 12, ['Peles que pedem cautela', 'O que cabe a cada profissional', 'Quando encaminhar']],
      ['Pressão e passadas', 27, ['Testar em área pequena', 'Direção do movimento', 'Sinais para parar']],
    ], [['Onde testar primeiro?', ['Em uma área pequena', 'No rosto inteiro', 'Na área dos olhos'], 0]]]]),
  }, false),
];

const NAMES = ['Marina Teles', 'Rafa Quintela', 'Bianca Sá', 'Olívia Dantas', 'João Pires', 'Tainá Reis', 'Luan Freire', 'Carol Mendes', 'Sol Batista'];
const REVIEWS = [
  { stars: 5, text: 'As listas de conferência viraram rotina na minha bancada.' },
  { stars: 5, text: 'Aulas curtas e diretas. Consegui estudar entre um atendimento e outro.' },
  { stars: 4, text: 'Gostei muito do método. Queria mais uma aula de prática.' },
];

const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return isoDate(d); };

export function seed(): State {
  const next = addMonth(daysAgo(9));
  const courses = structuredClone(COURSES);
  const enrollments: Enrollment[] = [];
  courses.filter((c) => c.live).forEach((c, ci) => {
    const n = 3 + ((ci * 2) % 5);
    for (let i = 0; i < n; i++) {
      const all = lessonsOf(c.live!);
      const who = (ci * 3 + i) % NAMES.length;
      enrollments.push({
        id: `d${ci}-${i}`, studentId: `d${who}`, studentName: NAMES[who], courseId: c.id, date: daysAgo(3 + i * 9 + ci * 2),
        paidCents: c.live!.priceCents, done: all.slice(0, Math.round((all.length * (i + 1)) / n)).map((l) => l.id),
        quiz: {}, marks: [], cards: {}, days: [], drew: [], training: null, pins: {}, lastLessonId: '', review: i > 0 && i <= 2 + (ci % 2) ? REVIEWS[(i + ci) % REVIEWS.length] : null,
      });
    }
  });
  return {
    v: 1, courses, enrollments, activeClinicId: 'helix',
    profile: { name: '', experience: '', goal: '', minutesPerWeek: 60, onboarded: false },
    clinics: [
      { id: 'helix', name: 'Estúdio Hélix', city: 'Recife, PE', responsible: 'Lia Moura', bio: 'Estúdio de perfuração que atende e ensina no mesmo endereço. As aulas mostram a bancada como ela é no dia a dia.', status: 'aprovada', planId: 'profissional', paidUntil: next },
      { id: 'arco', name: 'Casa do Arco', city: 'Curitiba, PR', responsible: 'Nara Lins', bio: 'Especializada em olhar: sobrancelhas, henna e cílios. Turmas pequenas presenciais e agora aulas gravadas.', status: 'aprovada', planId: 'essencial', paidUntil: next },
      { id: 'derme', name: 'Derme Estética Integrada', city: 'Belo Horizonte, MG', responsible: 'Iris Campos', bio: 'Clínica de estética facial e corporal com protocolos escritos, testados pela equipe antes de virar aula.', status: 'aprovada', planId: 'profissional', paidUntil: next },
      { id: 'cuticula', name: 'Ateliê Cutícula', city: 'Goiânia, GO', responsible: 'Jade Amaral', bio: 'Ateliê de unhas em gel e nail art. Ensina o que sai da cadeira, com o tempo real de cada etapa.', status: 'aprovada', planId: 'essencial', paidUntil: next },
      { id: 'calma', name: 'Espaço Calma', city: 'Florianópolis, SC', responsible: 'Caio Neves', bio: 'Massagens e rituais de relaxamento.', status: 'aprovada', planId: 'essencial', paidUntil: daysAgo(12) },
      { id: 'contorno', name: 'Clínica Contorno', city: 'Salvador, BA', responsible: 'Bel Sampaio', bio: 'Tratamentos faciais com equipe multiprofissional.', status: 'em_analise', planId: 'essencial', paidUntil: next },
    ],
  };
}
