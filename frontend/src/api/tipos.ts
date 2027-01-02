export type Perfil = 'ALUNO' | 'PROFESSOR';
export type Situacao = 'P' | 'F' | 'FJ';
export type TipoAula = 'EBD' | 'DOUTRINA';
export type StatusAula = 'ATIVA' | 'CANCELADA';
export type StatusJustificativa = 'PENDENTE' | 'ACEITA' | 'REJEITADA';
export type SituacaoPreco = 'COM_PRECO' | 'GRATUITO' | 'EM_BREVE';
export type TipoProduto = 'FISICO' | 'DIGITAL';
export type StatusPedido = 'FEITO' | 'COMPRADO' | 'ENTREGUE' | 'CANCELADO' | 'CONCLUIDO';
export type CategoriaMaterial = 'REVISTA' | 'VIDEO' | 'EBOOK';
export type TipoConteudoMaterial = 'LINK' | 'PDF' | 'PAGINA';
export type DecisaoVisitanteStatus = 'PENDENTE' | 'APROVADO' | 'MANTIDO';
export type TipoBadge = 'SISTEMA' | 'PERSONALIZADO';
export type CasoMensagemSugestao = 'ABAIXO_MEDIA' | 'ACIMA_MEDIA';
export type GrupoCriterio =
  | 'PRESENCA'
  | 'BIBLIA'
  | 'PERGUNTAS'
  | 'INTERACAO'
  | 'PONTUALIDADE'
  | 'AULA_MINISTRADA'
  | 'VISITANTES';

export interface UsuarioLogado {
  id: string;
  nomeUsuario: string;
  nome: string;
  perfil: Perfil;
  deveTrocarSenha: boolean;
  fotoUrl: string | null;
  backgroundUrl?: string | null;
  backgroundProdutoId?: string | null;
  dataNascimento?: string;
  bio?: string | null;
  tema?: 'CLARO' | 'ESCURO' | null;
  temaAtivoId?: string | null;
  temaAtivoSkin?: string | null;
  avatarFrameUrl?: string | null;
  rankingBannerUrl?: string | null;
  perfilBannerUrl?: string | null;
}

export interface LoginResposta {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  usuario: UsuarioLogado;
}

export interface RefreshResposta {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}

export interface Pagina<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last?: boolean;
}

export interface ErroCampo {
  campo: string;
  mensagem: string;
}

export interface ErroApi {
  timestamp: string;
  status: number;
  error: string;
  codigo: string;
  message: string;
  path: string;
  erros: ErroCampo[];
  detalhes?: Record<string, unknown>;
}

// Requisições
export interface CriarAlunoRequest {
  nomeUsuario: string;
  nome: string;
  dataNascimento: string;
  senhaTemporaria: string;
}

export interface AtualizarAlunoRequest {
  nome: string;
  dataNascimento: string;
  bio?: string | null;
}

export interface AtualizarMeRequest {
  nomeUsuario?: string;
  bio?: string | null;
  fotoUrl?: string | null;
  backgroundProdutoId?: string | null;
}

export interface RegistrarFrequenciaRequest {
  itens: {
    alunoId: string;
    situacao: Situacao;
    semAjusteDeDracmas?: boolean;
  }[];
}

export interface LancarCriteriosRequest {
  lancamentos: {
    alunoId: string;
    criterio: string;
  }[];
}

export interface ConcederDracmasRequest {
  tipo: 'EXTRA' | 'DESAFIO';
  valor: number;
  motivo: string;
}

export interface AjusteDracmasRequest {
  valor: number;
  motivo: string;
}

export interface SaldoInicialRequest {
  valor: number;
  confirmar?: boolean;
}

export interface JustificarFaltaRequest {
  texto: string;
}

export interface CriarProdutoRequest {
  nome: string;
  descricao?: string;
  tipo: TipoProduto;
  precoDracmas?: number | null;
  imagemUrl?: string | null;
}

export interface AtualizarProdutoRequest {
  nome: string;
  descricao?: string;
  precoDracmas?: number | null;
  imagemUrl?: string | null;
  ativo: boolean;
}

export interface CriarVisitaRequest {
  aulaId: string;
  alunoId: string;
  visitanteId?: string;
  novoVisitante?: {
    nome: string;
    convertido: boolean;
  };
}

export interface CriarPedidoRequest {
  itens: {
    produtoId: string;
    quantidade: number;
  }[];
}

export interface DadosMaterialRequest {
  titulo: string;
  descricao?: string | null;
  categoria: CategoriaMaterial;
  tipoConteudo: TipoConteudoMaterial;
  url?: string | null;
  nomeArquivo?: string | null;
  previewUrl?: string | null;
  ordem?: number | null;
  ativo?: boolean | null;
}

export interface CriarBadgeRequest {
  nome: string;
  descricao?: string | null;
  imagemUrl: string;
}

export interface AtualizarBadgeRequest {
  nome?: string;
  descricao?: string | null;
  imagemUrl: string;
}

// Respostas e Modelos
export interface Badge {
  id: string;
  codigo?: string | null;
  nome: string;
  descricao?: string | null;
  tipo?: TipoBadge;
  imagemUrl?: string | null;
}

export interface PerfilBadgeItem {
  id: string;
  nome: string;
  imagemUrl?: string | null;
}

export interface PerfilPublico {
  id: string;
  nomeUsuario: string;
  nome?: string | null;
  bio: string | null;
  fotoUrl: string | null;
  backgroundUrl?: string | null;
  backgroundProdutoId?: string | null;
  posicaoDracmas: number | null;
  posicaoDesempenho: number | null;
  badges?: PerfilBadgeItem[];
  temaAtivoId?: string | null;
  temaAtivoSkin?: string | null;
  avatarFrameUrl?: string | null;
  perfilBannerUrl?: string | null;
}

export interface BackgroundAluno {
  produtoId: string;
  nome: string;
  imagemUrl: string;
}

export interface AlunoResumo {
  id: string;
  nomeUsuario: string;
  nome: string;
  dataNascimento: string;
  bio?: string | null;
  fotoUrl: string | null;
  backgroundUrl?: string | null;
  ativo: boolean;
  saldo?: number;
}

export interface AlunoFicha {
  id: string;
  nomeUsuario: string;
  nome: string;
  dataNascimento: string;
  bio: string | null;
  fotoUrl: string | null;
  backgroundUrl?: string | null;
  ativo: boolean;
  saldo: number;
}

export interface Aula {
  id: string;
  tipo: TipoAula;
  data: string;
  dataOriginal?: string | null;
  status: StatusAula;
  ultimaDoTrimestre: boolean;
  temRegistros?: boolean;
}

export interface Evento {
  id: string;
  titulo: string;
  data: string;
  descricao: string | null;
  cor: string | null;
  categoria: string | null;
}

export interface CalendarioMes {
  mes: string;
  aulas: Aula[];
  eventos: Evento[];
}

export interface Periodo {
  id: string;
  rotulo: string;
  dataInicio: string;
  dataFim: string;
  encerradoEm: string | null;
  atual: boolean;
}

export interface EncerrarPeriodoResposta {
  badgesConcedidos?: {
    alunoId: string;
    nomeUsuario: string;
    badges: string[];
  }[];
}

export interface Semestre {
  ano: number;
  semestre: number;
  dataInicio: string;
  dataFim: string;
  trimestreIds: string[];
}

export interface Criterio {
  id: string;
  codigo: string;
  nome: string;
  grupo: string;
  dracmas: number;
  pontos?: number;
  ativo?: boolean;
}

export interface ItemFrequenciaReal {
  alunoId: string;
  nomeUsuario: string;
  situacao: Situacao | null;
  criterios: string[];
  nome?: string;
  fotoUrl?: string | null;
  dracmasDaAula?: number;
}

export interface JustificativaHistoricoAluno {
  id: string;
  texto: string;
  status: StatusJustificativa;
  createdAt: string;
}

export interface FrequenciaAluno {
  frequenciaId: string;
  aulaId: string;
  data: string;
  tipo: TipoAula;
  situacao: Situacao;
  podeJustificar?: boolean;
  justificativa: {
    id?: string;
    status: StatusJustificativa;
    rejeicoes: number;
    texto?: string;
  } | null;
  justificativas?: JustificativaHistoricoAluno[];
}

export interface CriterioAnteriorAluno {
  alunoId: string;
  criterios: string[];
}

export interface RespostaCriteriosAnterior {
  dataAulaAnterior?: string | null;
  aulaAnteriorData?: string | null;
  tipoAula?: TipoAula | null;
  itens?: CriterioAnteriorAluno[];
  alunos?: CriterioAnteriorAluno[];
}

export interface Visitante {
  id: string;
  nome: string;
  convertido: boolean;
  visitasNoTrimestre: number;
  createdAt?: string;
}

export interface VisitaResposta {
  visitaId: string;
  creditouDracmas: boolean;
  dracmas: number;
  visitasNoTrimestre: number;
  decisaoPendenteId: string | null;
}

export interface DecisaoVisitante {
  decisaoId: string;
  visitante: { id: string; nome: string };
  trazidoPor: { nomeUsuario: string; id?: string };
  visitas: number;
  trimestre: string;
  status?: DecisaoVisitanteStatus;
}

export interface JustificativaItem {
  id: string;
  texto: string;
  status: StatusJustificativa;
  aluno: { id?: string; nomeUsuario: string; nome: string };
  aula: { id?: string; data: string; tipo: TipoAula };
  rejeicoes: number;
  createdAt: string;
}

export interface SaldoResposta {
  alunoId: string;
  saldo: number;
  atualizadoEm: string;
}

export interface ItemExtrato {
  id: string;
  origem: string;
  valor: number;
  dataCompetencia: string;
  descricao: string | null;
  motivo: string | null;
  aulaId: string | null;
  createdAt: string;
}

export interface ExtrasRestantes {
  noTop3: boolean;
  limite: number | null;
  concedidos: number;
  extrasRestantes: number | null;
}

export interface ItemRanking {
  posicao: number | null;
  alunoId: string;
  nomeUsuario: string;
  fotoUrl: string | null;
  backgroundUrl?: string | null;
  valor: number | null;
  destaque: boolean;
  inativo: boolean;
  temaAtivoId?: string | null;
  temaAtivoSkin?: string | null;
  avatarFrameUrl?: string | null;
  rankingBannerUrl?: string | null;
}

export interface Ranking {
  tipo: 'DRACMAS' | 'DESEMPENHO';
  escopo: 'GERAL' | 'TRIMESTRE_ATUAL';
  periodo: {
    id: string;
    rotulo: string;
    dataInicio: string;
    dataFim: string;
  } | null;
  atualizadoEm: string;
  itens: ItemRanking[];
}

export interface CriterioDesempenhoItem {
  grupo: GrupoCriterio | string;
  pontosAluno: number;
  mediaTurma: number;
  situacao: 'ACIMA' | 'ABAIXO' | 'IGUAL' | 'IGNORADO';
  distanciaPct: number | null;
}

export interface DesempenhoAluno {
  escopo: 'TRIMESTRE_ATUAL' | 'GERAL';
  periodo: { id: string; rotulo: string } | null;
  pontos: number;
  posicaoDesempenho: number | null;
  frequencia: {
    presencas: number;
    aulasTotal: number;
    percentual: number | null;
  };
  elegibilidade: {
    minimoPercentual: number;
    frequenciaPercentual: number | null;
    ultimasAulas: {
      aulaId: string;
      data: string;
      situacao: Situacao;
    }[];
    faltouSemJustificativaNasUltimas3: boolean;
    elegivel: boolean;
    motivoInelegivel: string | null;
  };
  criterios?: CriterioDesempenhoItem[];
  pontosFortes?: string[];
  pontosAMelhorar?: string[];
  acimaDaMediaEmTodos?: boolean;
  sugestao?: {
    caso: CasoMensagemSugestao;
    criterioGrupo?: string | null;
    texto: string;
  } | null;
}

export interface ResultadoPeriodoItem {
  alunoId: string;
  nomeUsuario: string;
  posicao: number | null;
  pontos: number;
  presencas: number;
  percentualFrequencia: number | null;
  elegivel: boolean;
  motivoInelegivel: string | null;
  premiado: boolean;
}

export interface Produto {
  id: string;
  nome: string;
  descricao: string | null;
  tipo: TipoProduto;
  precoDracmas: number | null;
  situacaoPreco: SituacaoPreco;
  imagemUrl: string | null;
  ativo: boolean;
  jaAdquirido?: boolean;
  emBreve?: boolean;
  gratuito?: boolean;
}

export interface AcessoLoja {
  podeComprar: boolean;
  motivo: 'FALTA_EBD' | 'SEM_EBD_NA_SEMANA' | null;
  semanaInicio: string;
  semanaFim: string;
}

export interface ItemPedido {
  produto: {
    id: string;
    nome: string;
    tipo: TipoProduto;
  };
  quantidade: number;
  precoUnitarioDracmas: number;
}

export interface HistoricoPedidoItem {
  status: StatusPedido;
  em: string;
}

export interface Pedido {
  id: string;
  tipo: TipoProduto;
  status: StatusPedido;
  totalDoPedido: number;
  itens: ItemPedido[];
  historico?: HistoricoPedidoItem[];
  aluno?: { id: string; nomeUsuario: string };
  createdAt: string;
}

export interface CriarPedidoResposta {
  pedidos: Pedido[];
  saldoApos: number;
}

export interface ConsolidadoPedidos {
  porAluno: {
    aluno: { id: string; nomeUsuario: string };
    itens: { produtoNome: string; quantidade: number }[];
  }[];
  porProduto: {
    produtoId: string;
    nome: string;
    quantidade: number;
  }[];
}

export interface MaterialResponse {
  id: string;
  titulo: string;
  descricao: string | null;
  categoria: CategoriaMaterial;
  tipoConteudo: TipoConteudoMaterial;
  url: string | null;
  nomeArquivo: string | null;
  previewUrl: string | null;
  ordem: number;
  ativo: boolean;
  tamanhoBytes: number | null;
}

export interface ReconciliarMateriaisResponse {
  removidos: number;
}

export interface Versiculo {
  id: string;
  referencia: string;
  texto: string;
  createdAt: string;
}

export interface AniversarioResposta {
  resgatou: boolean;
  dracmas: number;
  versiculo: {
    referencia: string;
    texto: string;
  } | null;
}

export interface AuditoriaItem {
  id: string;
  ator: { nomeUsuario: string } | null;
  acao: string;
  entidade: string;
  entidadeId: string | null;
  dadosAntes: unknown;
  dadosDepois: unknown;
  createdAt: string;
}

export interface NotificacaoItem {
  id: string;
  titulo?: string;
  mensagem?: string;
  texto?: string;
  valorDracmas?: number | null;
  referenciaTipo?: 'PEDIDO' | 'JUSTIFICATIVA' | 'DRACMAS' | 'AVISO' | string | null;
  referenciaId?: string | null;
  lida: boolean;
  createdAt: string;
}

export interface EstatisticasTurma {
  frequenciaPorAula: {
    aulaId: string;
    data: string;
    presentes: number;
    total: number;
  }[];
  dracmasPorCriterio: {
    grupo: string;
    dracmas: number;
  }[];
  evolucao: {
    semana: string;
    dracmas: number;
  }[];
  ausentes: {
    alunoId: string;
    nomeUsuario: string;
  }[];
  inativos: {
    alunoId: string;
    nomeUsuario: string;
  }[];
}

export interface ParametroSistema {
  chave: string;
  valor: number;
  descricao: string;
}

export interface MensagemSugestao {
  id: string;
  texto: string;
  caso: CasoMensagemSugestao;
  criterioGrupo?: GrupoCriterio | string | null;
  ativa: boolean;
}

export interface SalvarMensagemSugestaoRequest {
  texto: string;
  caso: CasoMensagemSugestao;
  criterioGrupo?: GrupoCriterio | string | null;
  ativa: boolean;
}

export interface ImagemUploadResposta {
  url: string;
}
