export interface ScreenPreview {
  src: string;
  alt: string;
  titulo: string;
  legenda: string;
  dispositivo: 'mobile' | 'desktop';
}

export interface FeatureGroup {
  id: string;
  numero: string;
  titulo: string;
  resumo: string;
  explicacao: string;
  acoes: string[];
  telas: ScreenPreview[];
}

export interface FlowStep {
  numero: string;
  titulo: string;
  descricao: string;
  icone: 'login' | 'perfil' | 'aula' | 'dracma' | 'loja' | 'calendario' | 'checagem' | 'justificativa' | 'premiacao';
}

export interface FaqItem {
  pergunta: string;
  resposta: string;
}

export const HOME_SCREENSHOTS = {
  alunoRanking: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_18-58-15_1a2cad77.png',
    alt: 'Tela real do Ranking de dracmas no perfil de aluno',
    titulo: 'Ranking de dracmas',
    legenda: 'Classificação geral e do trimestre atual com destaque para sua posição.',
    dispositivo: 'mobile',
  },
  alunoDesempenho: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_18-58-37_ea022758.png',
    alt: 'Tela real de Desempenho no perfil de aluno',
    titulo: 'Painel de desempenho',
    legenda: 'Saldo de dracmas, frequência, últimas 3 aulas e requisitos de elegibilidade.',
    dispositivo: 'mobile',
  },
  alunoMateriais: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_18-58-43_5145e68f.png',
    alt: 'Tela real de Materiais da EBD no perfil de aluno',
    titulo: 'Materiais da EBD',
    legenda: 'Acesso rápido a revistas, vídeos e ebooks de apoio às lições.',
    dispositivo: 'mobile',
  },
  alunoLoja: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-02-57_18125019.png',
    alt: 'Tela real da Loja de recompensas no perfil de aluno',
    titulo: 'Loja de recompensas',
    legenda: 'Catálogo de itens físicos e fundos digitais com saldo disponível e carrinho.',
    dispositivo: 'mobile',
  },
  alunoPerfil: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-03-41_ff694cd6.png',
    alt: 'Tela real do Perfil padrão do aluno com badges',
    titulo: 'Perfil e badges',
    legenda: 'Informações da conta, botão de edição, conquistas e atalhos rápidos.',
    dispositivo: 'mobile',
  },
  alunoPerfilCustom: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-04-42_2ed1137d.png',
    alt: 'Tela real do Perfil do aluno personalizado com fundo e biografia',
    titulo: 'Perfil personalizado',
    legenda: 'Visual do perfil com imagem de fundo selecionada e biografia do aluno.',
    dispositivo: 'mobile',
  },
  alunoCalendario: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-12-43_b5863c79.png',
    alt: 'Tela real do Calendário de aulas no celular',
    titulo: 'Calendário mensal',
    legenda: 'Visualização de aulas de EBD, Doutrina e eventos do mês.',
    dispositivo: 'mobile',
  },
  alunoCaixa: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-12-54_69dd2754.png',
    alt: 'Tela real da Caixa de entrada no celular',
    titulo: 'Caixa de entrada',
    legenda: 'Avisos de dracmas, decisões de justificativas, pedidos e mensagens da turma.',
    dispositivo: 'mobile',
  },
  profPainel: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-07-03_ed7a4b8b.png',
    alt: 'Tela real do Painel do professor no computador',
    titulo: 'Painel do professor',
    legenda: 'Resumo de pendências, próxima aula e atalhos diretos para cada módulo.',
    dispositivo: 'desktop',
  },
  profCalendario: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-07-14_62c1d4ec.png',
    alt: 'Tela real do Calendário na Área do Professor',
    titulo: 'Gestão do calendário',
    legenda: 'Geração de aulas do trimestre, cadastro de aulas avulsas e eventos.',
    dispositivo: 'desktop',
  },
  profLancarAula: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-07-21_d37c8818.png',
    alt: 'Tela real de Lançar aula com frequência e critérios',
    titulo: 'Lançar aula e critérios',
    legenda: 'Marcação rápida de P, F e FJ com atribuição de critérios e cálculo imediato de dracmas.',
    dispositivo: 'desktop',
  },
  profVisitantes: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-07-33_785caaa5.png',
    alt: 'Tela real de Visitantes na Área do Professor',
    titulo: 'Visitantes',
    legenda: 'Registro de visitas e acompanhamento de decisões após a 3ª visita no trimestre.',
    dispositivo: 'desktop',
  },
  profAlunos: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-07-42_9b79a788.png',
    alt: 'Tela real de lista e cadastro de alunos',
    titulo: 'Lista e cadastro de alunos',
    legenda: 'Busca, filtro por ativos/inativos, ficha individual, senha temporária e sessões.',
    dispositivo: 'desktop',
  },
  profDracmas: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-07-49_ce0226ab.png',
    alt: 'Tela real de gestão de dracmas pelo professor',
    titulo: 'Lançamento de dracmas',
    legenda: 'Concessão de extras, desafios, saldo inicial, ajustes e remoções com motivo.',
    dispositivo: 'desktop',
  },
  profJustificativas: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-07-54_f4f30c8f.png',
    alt: 'Tela real de fila de justificativas de faltas',
    titulo: 'Justificativas de faltas',
    legenda: 'Fila organizada por Pendentes, Aceitas e Rejeitadas para decisão rápida.',
    dispositivo: 'desktop',
  },
  profPeriodos: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-08-00_bd46b50d.png',
    alt: 'Tela real de gestão de trimestres (períodos)',
    titulo: 'Períodos (trimestres)',
    legenda: 'Organização de trimestres contíguos, edição de datas e encerramento.',
    dispositivo: 'desktop',
  },
  profPremiacao: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-08-09_004dfdf0.png',
    alt: 'Tela real de premiação e histórico por trimestre',
    titulo: 'Premiação e histórico',
    legenda: 'Prévia ao vivo e resultado final de elegibilidade por trimestre.',
    dispositivo: 'desktop',
  },
  profEstatisticas: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-08-15_9e2bdffe.png',
    alt: 'Tela real de estatísticas da turma',
    titulo: 'Estatísticas da turma',
    legenda: 'Indicadores de frequência média, dracmas por critério e evolução semanal.',
    dispositivo: 'desktop',
  },
  profProdutos: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-08-24_27d0a49b.png',
    alt: 'Tela real de gestão de produtos e backgrounds',
    titulo: 'Produtos e backgrounds',
    legenda: 'Cadastro, edição e desativação de recompensas físicas e digitais.',
    dispositivo: 'desktop',
  },
  profPedidos: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-08-31_1c1ed720.png',
    alt: 'Tela real de pedidos consolidados da loja',
    titulo: 'Pedidos da loja',
    legenda: 'Lista consolidada do que comprar, resumo por aluno e controle de entrega.',
    dispositivo: 'desktop',
  },
  profBadges: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-08-39_504a6497.png',
    alt: 'Tela real de gestão de badges e conquistas',
    titulo: 'Badges e conquistas',
    legenda: 'Catálogo de badges do sistema e personalizados, concessão e remoção por aluno.',
    dispositivo: 'desktop',
  },
  profMateriais: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-08-44_489d82cd.png',
    alt: 'Tela real de gestão de materiais da EBD',
    titulo: 'Materiais (gestão)',
    legenda: 'Cadastro e organização de revistas, vídeos e ebooks exibidos aos alunos.',
    dispositivo: 'desktop',
  },
  profConfiguracoes: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-08-51_a6dd4b70.png',
    alt: 'Tela real de configurações de critérios e parâmetros',
    titulo: 'Configurações',
    legenda: 'Valores dos critérios, parâmetros gerais, mensagens de sugestão e versículos.',
    dispositivo: 'desktop',
  },
  profCaixa: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-09-04_e1a1218a.png',
    alt: 'Tela real da Caixa de entrada do professor',
    titulo: 'Caixa de entrada',
    legenda: 'Central de notificações do sistema e envio de avisos à turma.',
    dispositivo: 'desktop',
  },
  profAuditoria: {
    src: '/assets/aistudio/Screenshot_from_2026-12-18_19-09-11_a73ec11a.png',
    alt: 'Tela real do histórico de auditoria',
    titulo: 'Auditoria',
    legenda: 'Registro imutável das ações realizadas com filtros por data e entidade.',
    dispositivo: 'desktop',
  },
} satisfies Record<string, ScreenPreview>;

export const STUDENT_FEATURE_GROUPS: FeatureGroup[] = [
  {
    id: 'perfil',
    numero: '01',
    titulo: 'Meu perfil',
    resumo: 'Suas informações pessoais, foto, biografia e conquistas.',
    explicacao:
      'No perfil você confere seu nome cadastrado, atualiza a biografia, acessa o extrato, personaliza o fundo com os backgrounds adquiridos na loja e acompanha suas badges.',
    acoes: [
      'Editar biografia e foto de perfil',
      'Visualizar badges e conquistas recebidas',
      'Acessar rapidamente saldo, extrato e meus pedidos',
      'Personalizar o visual com backgrounds adquiridos na loja',
    ],
    telas: [HOME_SCREENSHOTS.alunoPerfil, HOME_SCREENSHOTS.alunoPerfilCustom],
  },
  {
    id: 'participacao',
    numero: '02',
    titulo: 'Minha participação',
    resumo: 'Calendário de aulas, eventos, frequência e justificativas.',
    explicacao:
      'Consulte as datas de EBD, Doutrina e eventos do mês no calendário. Quando precisar se ausentar, acompanhe suas faltas e envie justificativas diretamente pela tela de faltas.',
    acoes: [
      'Ver aulas de EBD, Doutrina e eventos do trimestre',
      'Acompanhar presenças (P), faltas (F) e faltas justificadas (FJ)',
      'Enviar e reenviar justificativas (até 3 tentativas)',
      'Acompanhar materiais de apoio (revistas, vídeos e ebooks)',
    ],
    telas: [HOME_SCREENSHOTS.alunoCalendario, HOME_SCREENSHOTS.alunoMateriais],
  },
  {
    id: 'dracmas',
    numero: '03',
    titulo: 'Minhas dracmas',
    resumo: 'Saldo atualizado e transparência em cada movimentação.',
    explicacao:
      'Seu saldo de dracmas aparece logo no topo da tela de desempenho e na loja. No extrato você acompanha cada crédito por presença, critérios, extras ou ajustes realizados pelo professor.',
    acoes: [
      'Consultar saldo atual de dracmas em tempo real',
      'Abrir o extrato detalhado direto pelo card de saldo',
      'Acompanhar lançamentos por aula, desafio ou ajuste',
    ],
    telas: [HOME_SCREENSHOTS.alunoDesempenho],
  },
  {
    id: 'desempenho',
    numero: '04',
    titulo: 'Meu desempenho',
    resumo: 'Frequência, elegibilidade ao prêmio e rankings da turma.',
    explicacao:
      'Alterne entre o recorte Geral e o Trimestre atual para acompanhar sua evolução, verificar os requisitos de frequência das últimas 3 aulas e consultar sua posição nos rankings.',
    acoes: [
      'Comparar sua posição no ranking de dracmas e desempenho',
      'Verificar requisitos de frequência e elegibilidade ao prêmio',
      'Acompanhar gráficos por critério após os primeiros lançamentos',
    ],
    telas: [HOME_SCREENSHOTS.alunoRanking, HOME_SCREENSHOTS.alunoDesempenho],
  },
  {
    id: 'loja',
    numero: '05',
    titulo: 'Minha loja',
    resumo: 'Catálogo de itens físicos e digitais com preço em dracmas.',
    explicacao:
      'O catálogo exibe os produtos físicos e fundos digitais cadastrados pelo professor no servidor, junto do seu saldo disponível. Faça pedidos, acompanhe o andamento e utilize os fundos adquiridos no perfil.',
    acoes: [
      'Filtrar recompensas por Todos, Físicos ou Digitais',
      'Conferir valores em dracmas e produtos disponíveis',
      'Enviar pedidos pelo carrinho e acompanhar o andamento',
    ],
    telas: [HOME_SCREENSHOTS.alunoLoja],
  },
  {
    id: 'notificacoes',
    numero: '06',
    titulo: 'Minhas notificações',
    resumo: 'Avisos sobre dracmas, justificativas, pedidos e turma.',
    explicacao:
      'A caixa de entrada centraliza alertas importantes para você não perder nenhuma atualização de lançamentos, decisões de justificativa ou comunicados enviados pelo professor.',
    acoes: [
      'Visualizar avisos de dracmas e participação',
      'Marcar notificações como lidas individualmente ou todas de uma vez',
      'Acompanhar o contador de não lidas na barra superior',
    ],
    telas: [HOME_SCREENSHOTS.alunoCaixa],
  },
];

export const TEACHER_FEATURE_GROUPS: FeatureGroup[] = [
  {
    id: 'prof-alunos',
    numero: '01',
    titulo: 'Gestão de alunos',
    resumo: 'Cadastro completo, busca, ficha individual e controle de acesso.',
    explicacao:
      'Gerencie todos os alunos da turma em uma única lista com filtros de ativos e inativos. É possível criar contas com senha temporária, editar dados, encerrar sessões e abrir a ficha individual.',
    acoes: [
      'Cadastrar novos alunos com data de nascimento em dd/mm/aaaa',
      'Filtrar por alunos ativos, inativos ou buscar por nome/@usuário',
      'Redefinir senha temporária e encerrar sessões ativas',
      'Acompanhar visitantes e aprovar novos alunos após a 3ª visita',
    ],
    telas: [HOME_SCREENSHOTS.profAlunos, HOME_SCREENSHOTS.profVisitantes],
  },
  {
    id: 'prof-frequencia',
    numero: '02',
    titulo: 'Acompanhamento de frequência',
    resumo: 'Lançamento rápido de presença e critérios por aula.',
    explicacao:
      'Selecione a aula no topo e marque P, F ou FJ para cada aluno. Você pode usar "Marcar todos P", repetir critérios da aula anterior e acompanhar o resumo de dracmas antes de salvar.',
    acoes: [
      'Marcar presença (P), falta (F) e falta justificada (FJ)',
      'Aplicar critérios de Bíblia, perguntas, interação e pontualidade',
      'Registrar visitantes diretamente durante o lançamento da aula',
    ],
    telas: [HOME_SCREENSHOTS.profLancarAula],
  },
  {
    id: 'prof-aulas',
    numero: '03',
    titulo: 'Aulas e calendário',
    resumo: 'Planejamento de aulas de EBD, Doutrina, eventos e trimestres.',
    explicacao:
      'Gere automaticamente as aulas do período, crie aulas avulsas ou eventos da juventude e organize a sequência contígua de trimestres para o fechamento da premiação.',
    acoes: [
      'Gerar aulas em lote e agendar novos eventos no calendário',
      'Cancelar, realocar ou marcar a última aula do trimestre',
      'Gerenciar datas de início, término e encerramento dos períodos',
    ],
    telas: [HOME_SCREENSHOTS.profCalendario, HOME_SCREENSHOTS.profPeriodos],
  },
  {
    id: 'prof-justificativas',
    numero: '04',
    titulo: 'Justificativas',
    resumo: 'Fila clara para analisar e decidir ausências enviadas.',
    explicacao:
      'Todas as justificativas enviadas pelos alunos chegam organizadas por Pendentes, Aceitas e Rejeitadas, mantendo o histórico e o limite de tentativas controlado automaticamente.',
    acoes: [
      'Filtrar solicitações por Pendentes, Aceitas e Rejeitadas',
      'Aceitar para converter falta (F) em falta justificada (FJ)',
      'Rejeitar com rastreamento automático do número de tentativas',
    ],
    telas: [HOME_SCREENSHOTS.profJustificativas],
  },
  {
    id: 'prof-dracmas',
    numero: '05',
    titulo: 'Dracmas e conquistas',
    resumo: 'Lançamentos manuais com motivo, regras do top 3 e badges.',
    explicacao:
      'Selecione um aluno para conceder dracmas extras ou de desafio (respeitando o limite do top 3), saldo inicial, ajustes ou remoções. Você também cria, edita, concede e remove badges reais.',
    acoes: [
      'Conceder extras, desafios, saldo inicial, ajustes e remoções',
      'Visualizar o saldo atual e os últimos lançamentos do aluno',
      'Gerenciar catálogo de produtos e backgrounds reais da loja',
      'Criar, editar, conceder e remover badges reais',
    ],
    telas: [
      HOME_SCREENSHOTS.profDracmas,
      HOME_SCREENSHOTS.profBadges,
      HOME_SCREENSHOTS.profMateriais,
    ],
  },
  {
    id: 'prof-geral',
    numero: '06',
    titulo: 'Acompanhamento geral',
    resumo: 'Painel de pendências, premiação, configurações e auditoria.',
    explicacao:
      'O sistema utiliza hoje dois perfis: Aluno e Professor (sem perfil separado de administrador). O professor concentra o painel operacional, premiação, estatísticas da turma, configurações e auditoria.',
    acoes: [
      'Painel inicial com atalhos e resumo de pendências',
      'Prévia ao vivo da premiação e elegibilidade do trimestre',
      'Registro imutável de auditoria com filtros por data e entidade',
      'Estatísticas da turma, pedidos e parâmetros gerais',
    ],
    telas: [
      HOME_SCREENSHOTS.profPainel,
      HOME_SCREENSHOTS.profPremiacao,
      HOME_SCREENSHOTS.profEstatisticas,
      HOME_SCREENSHOTS.profConfiguracoes,
      HOME_SCREENSHOTS.profCaixa,
      HOME_SCREENSHOTS.profAuditoria,
    ],
  },
];

export const STUDENT_FLOW_STEPS: FlowStep[] = [
  {
    numero: '1',
    titulo: 'Acesse sua conta',
    descricao: 'Entre com seu nome de usuário e senha na tela de login. No primeiro acesso, defina sua senha pessoal.',
    icone: 'login',
  },
  {
    numero: '2',
    titulo: 'Consulte suas informações',
    descricao: 'Veja seu perfil, calendário de aulas, notificações e requisitos de frequência do trimestre.',
    icone: 'perfil',
  },
  {
    numero: '3',
    titulo: 'Participe das atividades',
    descricao: 'Compareça às aulas de EBD e Doutrina, leve a Bíblia, interaja e mantenha suas faltas justificadas.',
    icone: 'aula',
  },
  {
    numero: '4',
    titulo: 'Acompanhe dracmas e conquistas',
    descricao: 'Confira cada crédito no extrato, sua posição nos rankings e seu progresso de desempenho.',
    icone: 'dracma',
  },
  {
    numero: '5',
    titulo: 'Explore as recompensas',
    descricao: 'Navegue pelo catálogo real de produtos físicos e digitais na loja usando seu saldo disponível.',
    icone: 'loja',
  },
];

export const TEACHER_FLOW_STEPS: FlowStep[] = [
  {
    numero: '1',
    titulo: 'Acesse a Área do Professor',
    descricao: 'Entre com sua conta de professor e veja imediatamente as pendências no painel inicial.',
    icone: 'login',
  },
  {
    numero: '2',
    titulo: 'Organize aulas e trimestres',
    descricao: 'Gere as aulas no calendário, adicione eventos da juventude e mantenha os períodos atualizados.',
    icone: 'calendario',
  },
  {
    numero: '3',
    titulo: 'Lance presença e critérios',
    descricao: 'Registre P, F ou FJ, aplique critérios da lição e cadastre visitantes em poucos cliques.',
    icone: 'checagem',
  },
  {
    numero: '4',
    titulo: 'Analise justificativas e dracmas',
    descricao: 'Decida solicitações pendentes e lance dracmas extras, desafios ou ajustes com justificativa.',
    icone: 'justificativa',
  },
  {
    numero: '5',
    titulo: 'Acompanhe premiação e loja',
    descricao: 'Consulte a prévia do trimestre, auditoria de ações e o catálogo de recompensas da turma.',
    icone: 'premiacao',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    pergunta: 'Como acesso minha conta?',
    resposta:
      'Clique em "Acessar sistema" (ou em "Entrar como aluno") e informe seu nome de usuário e senha na tela de login. Se for seu primeiro acesso ou se recebeu uma senha temporária, o sistema pedirá para definir uma nova senha imediatamente.',
  },
  {
    pergunta: 'Esqueci minha senha. O que faço?',
    resposta:
      'Solicite ao professor da turma uma senha temporária. Ele pode gerar uma nova pela lista de alunos; no próximo login você criará sua senha pessoal.',
  },
  {
    pergunta: 'Como consulto minha frequência e envio justificativas?',
    resposta:
      'No perfil de aluno, acesse a tela de Desempenho para ver o resumo da frequência e toque no card "Requisitos de frequência" para abrir suas faltas e enviar justificativas (até 3 tentativas por falta).',
  },
  {
    pergunta: 'Como funcionam as dracmas?',
    resposta:
      'As dracmas são registradas conforme presença e critérios definidos nas aulas (como Bíblia, perguntas, interação, pontualidade e aula ministrada), além de visitantes e lançamentos extras feitos pelo professor. Todas as movimentações ficam registradas no extrato.',
  },
  {
    pergunta: 'Onde vejo meu desempenho e os rankings?',
    resposta:
      'Na área do aluno você conta com a aba Desempenho (com filtros Geral e Trimestre atual) e a aba Ranking, onde é possível alternar entre classificação de Dracmas e de Desempenho.',
  },
  {
    pergunta: 'A loja de recompensas já permite comprar itens reais?',
    resposta:
      'Sim. O catálogo de produtos físicos e fundos digitais, o saldo disponível, a criação de pedidos, o cancelamento com estorno e o acompanhamento da entrega funcionam diretamente com o servidor.',
  },
];

export const TEACHER_FAQ_ITEMS: FaqItem[] = [
  {
    pergunta: 'Como acesso a Área do Professor?',
    resposta:
      'Clique em "Acessar sistema" (ou em "Entrar como professor") e entre pela tela de login única (/entrar). O sistema identifica automaticamente o perfil da conta e direciona professores para o Painel (/painel).',
  },
  {
    pergunta: 'Como cadastro alunos e gero senha temporária?',
    resposta:
      'No menu Lista e cadastro, você pode criar novos alunos (com data de nascimento no formato dd/mm/aaaa), editar dados, encerrar sessões ativas e gerar uma senha temporária para primeiro acesso ou redefinição.',
  },
  {
    pergunta: 'Como faço o lançamento de presença e critérios da aula?',
    resposta:
      'Em Lançar aula, selecione a data no topo, marque P, F ou FJ para cada aluno (com atalho para marcar todos como P) e aplique os critérios de Bíblia, perguntas, interação e pontualidade antes de salvar.',
  },
  {
    pergunta: 'Como funcionam as justificativas de falta?',
    resposta:
      'As justificativas enviadas pelos alunos chegam na fila de Justificativas separadas por Pendentes, Aceitas e Rejeitadas. Ao aceitar, a falta (F) é convertida em falta justificada (FJ) com histórico automático.',
  },
  {
    pergunta: 'Como lançar dracmas extras e gerenciar produtos da loja?',
    resposta:
      'Use a tela de Dracmas para conceder extras, desafios (respeitando o limite do top 3), saldo inicial, ajustes ou remoções. Já o cadastro e edição de produtos físicos e fundos digitais fica em Produtos e backgrounds.',
  },
  {
    pergunta: 'Quais módulos estão integrados ao servidor?',
    resposta:
      'Todos os módulos do aplicativo — alunos, aulas, calendário, frequência, visitantes, justificativas, dracmas, períodos, premiação, loja e pedidos, fundos de perfil, badges, materiais, estatísticas da turma, configurações, upload de imagens, notificações, mensagens e presente de aniversário — estão integrados à API.',
  },
  {
    pergunta: 'Existe um perfil separado de administrador?',
    resposta:
      'Não. O sistema trabalha com apenas dois perfis: Aluno e Professor. As rotinas de gestão, premiação e auditoria ficam concentradas na Área do Professor.',
  },
];
