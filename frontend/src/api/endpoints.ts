import { requisitar, requisitarRespostaBruta } from './cliente';
import type {
  AcessoLoja,
  AjusteDracmasRequest,
  AlunoFicha,
  AlunoResumo,
  AniversarioResposta,
  AtualizarAlunoRequest,
  AtualizarMeRequest,
  AtualizarProdutoRequest,
  AuditoriaItem,
  Aula,
  BackgroundAluno,
  Badge,
  CalendarioMes,
  CasoMensagemSugestao,
  ConcederDracmasRequest,
  ConsolidadoPedidos,
  CriarAlunoRequest,
  AtualizarBadgeRequest,
  CriarBadgeRequest,
  CriarPedidoRequest,
  CriarPedidoResposta,
  CriarProdutoRequest,
  CriarVisitaRequest,
  Criterio,
  DecisaoVisitante,
  DesempenhoAluno,
  EncerrarPeriodoResposta,
  EstatisticasTurma,
  Evento,
  ExtrasRestantes,
  FrequenciaAluno,
  GrupoCriterio,
  ImagemUploadResposta,
  ItemExtrato,
  ItemFrequenciaReal,
  JustificativaItem,
  LancarCriteriosRequest,
  LoginResposta,
  MaterialResponse,
  MensagemSugestao,
  NotificacaoItem,
  Pagina,
  ParametroSistema,
  SalvarMensagemSugestaoRequest,
  Pedido,
  PerfilBadgeItem,
  PerfilPublico,
  Periodo,
  Produto,
  Ranking,
  ReconciliarMateriaisResponse,
  RefreshResposta,
  RegistrarFrequenciaRequest,
  RespostaCriteriosAnterior,
  ResultadoPeriodoItem,
  SaldoInicialRequest,
  SaldoResposta,
  Semestre,
  TipoAula,
  UsuarioLogado,
  Versiculo,
  VisitaResposta,
  Visitante,
} from './tipos';
import { normalizarFrequenciasAluno, type RespostaFrequenciasBruta } from '../utils/apiHelpers';
import { normalizarPagina } from '../utils/formatters';

function qs(params: Record<string, string | number | boolean | undefined | null>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      sp.set(k, String(v));
    }
  });
  const str = sp.toString();
  return str ? `?${str}` : '';
}

// Operação / Saúde
export const apiHealth = () =>
  requisitar<{ status: string }>('/health', {
    autenticado: false,
    raizApi: true,
    dispararIndisponivel503: false,
  });

export const apiHealthReady = () =>
  requisitar<{ status: string }>('/health/ready', {
    autenticado: false,
    raizApi: true,
    dispararIndisponivel503: false,
  });

// Autenticação
export const apiLogin = (nomeUsuario: string, senha: string) =>
  requisitar<LoginResposta>('/auth/login', {
    method: 'POST',
    body: { nomeUsuario, senha },
    autenticado: false,
  });

export const apiLogout = () =>
  requisitar<void>('/auth/logout', { method: 'POST', tentarRefreshEm401: false });

export const apiLogoutTodas = () =>
  requisitar<void>('/auth/logout-todas', { method: 'POST' });

export const apiTrocarSenha = (senhaAtual: string, novaSenha: string) =>
  requisitar<RefreshResposta>('/auth/trocar-senha', {
    method: 'POST',
    body: { senhaAtual, novaSenha },
  });

export const apiResgatarAniversario = () =>
  requisitar<AniversarioResposta>('/aniversario/resgatar', {
    method: 'POST',
  });

// Imagens (upload reduzido -> URL)
export function apiUploadImagem(arquivo: File) {
  const form = new FormData();
  form.append('arquivo', arquivo);
  return requisitar<ImagemUploadResposta>('/imagens', {
    method: 'POST',
    body: form,
  });
}

export function apiUploadFotoMe(arquivo: File) {
  const form = new FormData();
  form.append('arquivo', arquivo);
  return requisitar<{ fotoUrl: string }>('/me/foto', {
    method: 'PUT',
    body: form,
  });
}

export const apiRemoverFotoMe = () =>
  requisitar<void>('/me/foto', { method: 'DELETE' });

// Perfil e Alunos
export const apiMe = () => requisitar<UsuarioLogado>('/me');

export const apiMeusBackgrounds = (alunoId: string) =>
  requisitar<BackgroundAluno[]>(`/alunos/${encodeURIComponent(alunoId)}/backgrounds`);

export const apiBadgesDoAluno = (alunoId = 'me') =>
  requisitar<PerfilBadgeItem[]>(`/alunos/${encodeURIComponent(alunoId)}/badges`);

export const apiAtualizarMe = (dados: AtualizarMeRequest): Promise<UsuarioLogado | void> =>
  requisitar<UsuarioLogado | void>('/me', {
    method: 'PATCH',
    body: dados,
  });

export const apiPerfilPublico = (alunoId: string) =>
  requisitar<PerfilPublico>(`/perfis/${alunoId}`);

export const apiCriarAluno = (dados: CriarAlunoRequest) =>
  requisitar<AlunoFicha | void>('/alunos', { method: 'POST', body: dados });

export async function apiListarAlunos(params: {
  q?: string;
  ativo?: string | boolean;
  page?: number;
  size?: number;
}) {
  const res = await requisitar<Pagina<AlunoResumo>>(
    `/alunos${qs({ q: params.q, ativo: params.ativo, page: params.page ?? 0, size: params.size ?? 20 })}`
  );
  return normalizarPagina(res);
}

export const apiObterAluno = (alunoId: string) =>
  requisitar<AlunoFicha>(`/alunos/${alunoId}`);

export const apiAtualizarAluno = (alunoId: string, dados: AtualizarAlunoRequest) =>
  requisitar<AlunoFicha | void>(`/alunos/${alunoId}`, { method: 'PUT', body: dados });

export function apiEnviarFotoAluno(alunoId: string, arquivo: File) {
  const form = new FormData();
  form.append('arquivo', arquivo);
  return requisitar<{ fotoUrl: string }>(`/alunos/${encodeURIComponent(alunoId)}/foto`, {
    method: 'PUT',
    body: form,
  });
}

export const apiDefinirFotoAluno = (alunoId: string, fotoUrl: string) =>
  requisitar<{ fotoUrl: string }>(`/alunos/${encodeURIComponent(alunoId)}/foto`, {
    method: 'PUT',
    body: { fotoUrl },
  });

export const apiRemoverFotoAluno = (alunoId: string) =>
  requisitar<void>(`/alunos/${encodeURIComponent(alunoId)}/foto`, { method: 'DELETE' });

export const apiAlterarAtivoAluno = (alunoId: string, ativo: boolean) =>
  requisitar<void>(`/alunos/${alunoId}/ativo`, { method: 'PATCH', body: { ativo } });

export const apiSenhaTemporariaAluno = (alunoId: string, senhaTemporaria: string) =>
  requisitar<void>(`/alunos/${alunoId}/senha-temporaria`, {
    method: 'POST',
    body: { senhaTemporaria },
  });

export const apiEncerrarSessoesAluno = (alunoId: string) =>
  requisitar<void>(`/alunos/${alunoId}/sessoes`, { method: 'DELETE' });

// Calendário, trimestres, aulas, eventos
export const apiCalendario = (mes: string) =>
  requisitar<CalendarioMes>(`/calendario${qs({ mes })}`, { autenticado: false });

export const apiListarAulas = (params: { de?: string; ate?: string; tipo?: TipoAula }) =>
  requisitar<Aula[]>(`/aulas${qs(params)}`);

export const apiObterAula = (aulaId: string) => requisitar<Aula>(`/aulas/${aulaId}`);

export const apiCriarAula = (dados: { tipo: TipoAula; data: string }) =>
  requisitar<Aula | void>('/aulas', { method: 'POST', body: dados });

export const apiGerarAulas = (dados: { inicio: string; fim: string }) =>
  requisitar<{ criadas: number }>('/aulas/gerar', { method: 'POST', body: dados });

export const apiCancelarAula = (aulaId: string) =>
  requisitar<void>(`/aulas/${aulaId}/cancelar`, { method: 'POST' });

export const apiRealocarAula = (aulaId: string, novaData: string) =>
  requisitar<void>(`/aulas/${aulaId}/realocar`, { method: 'POST', body: { novaData } });

export const apiMarcarUltimaDoTrimestre = (aulaId: string, valor: boolean) =>
  requisitar<void>(`/aulas/${aulaId}/ultima-do-trimestre`, { method: 'PATCH', body: { valor } });

export const apiRemoverAula = (aulaId: string) =>
  requisitar<void>(`/aulas/${aulaId}`, { method: 'DELETE' });

export const apiCriarEvento = (dados: {
  titulo: string;
  data: string;
  descricao?: string | null;
  cor?: string | null;
  categoria?: string | null;
}) => requisitar<Evento | void>('/eventos', { method: 'POST', body: dados });

export const apiAtualizarEvento = (
  eventoId: string,
  dados: {
    titulo: string;
    data: string;
    descricao?: string | null;
    cor?: string | null;
    categoria?: string | null;
  }
) => requisitar<Evento | void>(`/eventos/${eventoId}`, { method: 'PUT', body: dados });

export const apiRemoverEvento = (eventoId: string) =>
  requisitar<void>(`/eventos/${eventoId}`, { method: 'DELETE' });

export const apiListarPeriodos = () => requisitar<Periodo[]>('/periodos');

export const apiListarSemestres = () => requisitar<Semestre[]>('/semestres');

export const apiCriarPeriodo = (dados: { rotulo: string; dataInicio: string; dataFim: string }) =>
  requisitar<Periodo | void>('/periodos', { method: 'POST', body: dados });

export const apiAtualizarPeriodo = (
  periodoId: string,
  dados: { dataInicio: string; dataFim: string }
) =>
  requisitar<Periodo | void>(`/periodos/${encodeURIComponent(periodoId)}`, {
    method: 'PUT',
    body: dados,
  });

export const apiEncerrarPeriodo = (periodoId: string) =>
  requisitar<EncerrarPeriodoResposta | void>(
    `/periodos/${encodeURIComponent(periodoId)}/encerrar`,
    { method: 'POST' }
  );

export const apiReabrirPeriodo = (periodoId: string) =>
  requisitar<void>(`/periodos/${encodeURIComponent(periodoId)}/reabrir`, { method: 'POST' });

export const apiResultadoPeriodo = (periodoId: string) =>
  requisitar<ResultadoPeriodoItem[]>(`/periodos/${encodeURIComponent(periodoId)}/resultado`);

// Frequência, critérios, visitantes, justificativas
export async function apiFrequenciasDaAula(aulaId: string): Promise<ItemFrequenciaReal[]> {
  const res = await requisitar<ItemFrequenciaReal[] | { itens: ItemFrequenciaReal[] }>(
    `/aulas/${aulaId}/frequencias`
  );
  if (Array.isArray(res)) return res;
  return res.itens ?? [];
}

export const apiSalvarFrequencias = (aulaId: string, dados: RegistrarFrequenciaRequest) =>
  requisitar<void>(`/aulas/${aulaId}/frequencias`, { method: 'PUT', body: dados });

export async function apiFrequenciasDoAluno(
  alunoId: string,
  params?: { periodoId?: string; situacao?: string }
): Promise<FrequenciaAluno[]> {
  const res = await requisitar<RespostaFrequenciasBruta>(
    `/alunos/${alunoId}/frequencias${qs(params ?? {})}`
  );
  return normalizarFrequenciasAluno(res);
}

export const apiListarCriterios = (params?: { incluirInativos?: boolean }) =>
  requisitar<Criterio[]>(
    `/criterios${qs({ incluirInativos: params?.incluirInativos ? 'true' : undefined })}`
  );

export const apiAtualizarCriterio = (
  criterioId: string,
  dados: { dracmas: number; ativo?: boolean }
) =>
  requisitar<Criterio>(`/criterios/${encodeURIComponent(criterioId)}`, {
    method: 'PUT',
    body: dados,
  });

export const apiLancarCriterios = (aulaId: string, dados: LancarCriteriosRequest) =>
  requisitar<void>(`/aulas/${aulaId}/criterios`, { method: 'POST', body: dados });

export const apiCriteriosAulaAnterior = (aulaId: string) =>
  requisitar<RespostaCriteriosAnterior | { alunoId: string; criterios: string[] }[]>(
    `/aulas/${aulaId}/criterios/anterior`
  );

export async function apiListarVisitantes(params: { page?: number; size?: number }) {
  const res = await requisitar<Pagina<Visitante>>(
    `/visitantes${qs({ page: params.page ?? 0, size: params.size ?? 20 })}`
  );
  return normalizarPagina(res);
}

export const apiRegistrarVisita = (dados: CriarVisitaRequest) =>
  requisitar<VisitaResposta>('/visitas', { method: 'POST', body: dados });

export const apiAlterarConvertidoVisitante = (visitanteId: string, convertido: boolean) =>
  requisitar<void>(`/visitantes/${visitanteId}`, { method: 'PATCH', body: { convertido } });

export const apiDecisoesVisitantes = () =>
  requisitar<DecisaoVisitante[]>('/visitantes/decisoes');

export const apiAprovarDecisaoVisitante = (decisaoId: string, dados: CriarAlunoRequest) =>
  requisitar<void>(`/visitantes/decisoes/${decisaoId}/aprovar`, { method: 'POST', body: dados });

export const apiManterVisitante = (decisaoId: string) =>
  requisitar<void>(`/visitantes/decisoes/${decisaoId}/manter`, { method: 'POST' });

export const apiJustificarFalta = (frequenciaId: string, texto: string) =>
  requisitar<void>(`/frequencias/${frequenciaId}/justificativas`, {
    method: 'POST',
    body: { texto },
  });

export async function apiListarJustificativas(params: {
  status?: string;
  page?: number;
  size?: number;
}) {
  const res = await requisitar<Pagina<JustificativaItem>>(
    `/justificativas${qs({ status: params.status ?? 'PENDENTE', page: params.page ?? 0, size: params.size ?? 20 })}`
  );
  return normalizarPagina(res);
}

export const apiAceitarJustificativa = (id: string) =>
  requisitar<void>(`/justificativas/${id}/aceitar`, { method: 'POST' });

export const apiRejeitarJustificativa = (id: string) =>
  requisitar<void>(`/justificativas/${id}/rejeitar`, { method: 'POST' });

// Dracmas, saldo, extrato
export const apiSaldoAluno = (alunoId: string) =>
  requisitar<SaldoResposta>(`/alunos/${alunoId}/saldo`);

export async function apiExtratoAluno(
  alunoId: string,
  params: { periodoId?: string; origem?: string; page?: number; size?: number }
) {
  const res = await requisitar<Pagina<ItemExtrato>>(
    `/alunos/${alunoId}/extrato${qs({
      periodoId: params.periodoId,
      origem: params.origem,
      page: params.page ?? 0,
      size: params.size ?? 20,
    })}`
  );
  return normalizarPagina(res);
}

export const apiConcederDracmas = (alunoId: string, dados: ConcederDracmasRequest) =>
  requisitar<void>(`/alunos/${alunoId}/dracmas`, { method: 'POST', body: dados });

export const apiExtrasRestantes = (alunoId: string) =>
  requisitar<ExtrasRestantes>(`/alunos/${alunoId}/dracmas/extras-restantes`);

export const apiSaldoInicial = (alunoId: string, dados: SaldoInicialRequest) =>
  requisitar<void>(`/alunos/${alunoId}/saldo-inicial`, { method: 'POST', body: dados });

export const apiAjusteDracmas = (alunoId: string, dados: AjusteDracmasRequest) =>
  requisitar<void>(`/alunos/${alunoId}/ajustes`, { method: 'POST', body: dados });

export const apiRemocaoDracmas = (alunoId: string, dados: AjusteDracmasRequest) =>
  requisitar<void>(`/alunos/${alunoId}/remocoes`, { method: 'POST', body: dados });

// Rankings e desempenho
export const apiRankingDracmas = (escopo: 'GERAL' | 'TRIMESTRE_ATUAL') =>
  requisitar<Ranking>(`/rankings/dracmas${qs({ escopo })}`, { autenticado: false });

export const apiRankingDesempenho = (escopo: 'TRIMESTRE_ATUAL' | 'GERAL') =>
  requisitar<Ranking>(`/rankings/desempenho${qs({ escopo })}`, { autenticado: false });

export const apiDesempenhoAluno = (
  alunoId: string,
  escopo: 'TRIMESTRE_ATUAL' | 'GERAL' = 'TRIMESTRE_ATUAL'
) => requisitar<DesempenhoAluno>(`/alunos/${alunoId}/desempenho${qs({ escopo })}`);

export const apiEstatisticasTurma = (params?: { periodoId?: string }) =>
  requisitar<EstatisticasTurma>(`/estatisticas/turma${qs(params ?? {})}`);

// Loja, Produtos e Pedidos
export const apiListarProdutos = (
  params?: { tipo?: string; incluirInativos?: boolean },
  autenticado = false
) => requisitar<Produto[]>(`/produtos${qs(params ?? {})}`, { autenticado });

export const apiObterProduto = (produtoId: string) =>
  requisitar<Produto>(`/produtos/${produtoId}`);

export const apiCriarProduto = (dados: CriarProdutoRequest) =>
  requisitar<Produto | void>('/produtos', { method: 'POST', body: dados });

export const apiAtualizarProduto = (produtoId: string, dados: AtualizarProdutoRequest) =>
  requisitar<Produto | void>(`/produtos/${produtoId}`, { method: 'PUT', body: dados });

export const apiAcessoLoja = (alunoId = 'me') =>
  requisitar<AcessoLoja>(`/alunos/${encodeURIComponent(alunoId)}/acesso-loja`);

export const apiCriarPedido = (dados: CriarPedidoRequest) =>
  requisitar<CriarPedidoResposta>('/pedidos', { method: 'POST', body: dados });

export const apiObterPedido = (pedidoId: string) =>
  requisitar<Pedido>(`/pedidos/${encodeURIComponent(pedidoId)}`);

export async function apiMeusPedidos(params: {
  alunoId: string;
  status?: string;
  page?: number;
  size?: number;
}) {
  const res = await requisitar<Pagina<Pedido>>(
    `/alunos/${encodeURIComponent(params.alunoId)}/pedidos${qs({
      status: params.status,
      page: params.page ?? 0,
      size: params.size ?? 20,
    })}`
  );
  return normalizarPagina(res);
}

export async function apiPedidosDoAluno(
  alunoId: string,
  params?: { status?: string; page?: number; size?: number }
) {
  const res = await requisitar<Pagina<Pedido>>(
    `/alunos/${encodeURIComponent(alunoId)}/pedidos${qs({
      status: params?.status,
      page: params?.page ?? 0,
      size: params?.size ?? 20,
    })}`
  );
  return normalizarPagina(res);
}

export async function apiListarPedidos(params?: {
  status?: string;
  tipo?: string;
  alunoId?: string;
  page?: number;
  size?: number;
}) {
  const res = await requisitar<Pagina<Pedido>>(
    `/pedidos${qs({
      status: params?.status,
      tipo: params?.tipo,
      alunoId: params?.alunoId,
      page: params?.page ?? 0,
      size: params?.size ?? 20,
    })}`
  );
  return normalizarPagina(res);
}

export const apiPedidosConsolidado = (params?: { status?: string }) =>
  requisitar<ConsolidadoPedidos>(`/pedidos/consolidado${qs({ status: params?.status })}`);

export const apiMarcarPedidoComprado = (pedidoId: string) =>
  requisitar<Pedido>(`/pedidos/${encodeURIComponent(pedidoId)}/comprado`, { method: 'POST' });

export const apiMarcarPedidoEntregue = (pedidoId: string) =>
  requisitar<Pedido>(`/pedidos/${encodeURIComponent(pedidoId)}/entregue`, { method: 'POST' });

export const apiCancelarPedido = (pedidoId: string) =>
  requisitar<Pedido>(`/pedidos/${encodeURIComponent(pedidoId)}/cancelar`, { method: 'POST' });

// Materiais
export const apiListarMateriais = (autenticado = false) =>
  requisitar<MaterialResponse[]>('/materiais', { autenticado });

export const apiCriarMaterial = (formData: FormData) =>
  requisitar<MaterialResponse>('/materiais', { method: 'POST', body: formData });

export const apiAtualizarMaterial = (id: string, formData: FormData) =>
  requisitar<MaterialResponse>(`/materiais/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: formData,
  });

export const apiRemoverMaterial = (id: string) =>
  requisitar<void>(`/materiais/${encodeURIComponent(id)}`, { method: 'DELETE' });

export const apiObterConteudoMaterial = (id: string, autenticado = false) =>
  requisitarRespostaBruta(`/materiais/${encodeURIComponent(id)}/conteudo`, {
    method: 'GET',
    autenticado,
  });

export const apiReconciliarMateriais = () =>
  requisitar<ReconciliarMateriaisResponse>('/materiais/reconciliar', { method: 'POST' });

export const apiListarArquivosOrfaosMateriais = () =>
  requisitar<string[]>('/materiais/arquivos/orfaos', { method: 'GET' });

export const apiRemoverArquivosOrfaosMateriais = () =>
  requisitar<ReconciliarMateriaisResponse>('/materiais/arquivos/orfaos', { method: 'DELETE' });

// Badges
export const apiListarBadges = () => requisitar<Badge[]>('/badges');

export const apiCriarBadge = (dados: CriarBadgeRequest) =>
  requisitar<Badge>('/badges', { method: 'POST', body: dados });

export const apiAtualizarBadge = (badgeId: string, dados: AtualizarBadgeRequest) =>
  requisitar<Badge>(`/badges/${encodeURIComponent(badgeId)}`, { method: 'PUT', body: dados });

export const apiConcederBadge = (alunoId: string, badgeId: string) =>
  requisitar<void>(`/alunos/${encodeURIComponent(alunoId)}/badges`, {
    method: 'POST',
    body: { badgeId },
  });

export const apiRemoverBadge = (alunoId: string, badgeId: string) =>
  requisitar<void>(`/alunos/${encodeURIComponent(alunoId)}/badges/${encodeURIComponent(badgeId)}`, {
    method: 'DELETE',
  });

// Configurações, Mensagens de Sugestão e Versículos
export const apiObterParametros = () => requisitar<ParametroSistema[]>('/parametros');

export const apiAtualizarParametro = (chave: string, valor: number) =>
  requisitar<ParametroSistema>(`/parametros/${encodeURIComponent(chave)}`, {
    method: 'PUT',
    body: { valor },
  });

export async function apiListarMensagensSugestao(params?: {
  caso?: CasoMensagemSugestao;
  criterioGrupo?: GrupoCriterio | string;
  ativa?: boolean;
  page?: number;
  size?: number;
}) {
  const res = await requisitar<Pagina<MensagemSugestao>>(
    `/mensagens-sugestao${qs({
      caso: params?.caso,
      criterioGrupo: params?.criterioGrupo,
      ativa: params?.ativa,
      page: params?.page ?? 0,
      size: params?.size ?? 20,
    })}`
  );
  return normalizarPagina(res);
}

export const apiCriarMensagemSugestao = (dados: SalvarMensagemSugestaoRequest) =>
  requisitar<MensagemSugestao>('/mensagens-sugestao', { method: 'POST', body: dados });

export const apiAtualizarMensagemSugestao = (id: string, dados: SalvarMensagemSugestaoRequest) =>
  requisitar<MensagemSugestao>(`/mensagens-sugestao/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: dados,
  });

export const apiCriarMensagensSugestaoLote = (mensagens: SalvarMensagemSugestaoRequest[]) =>
  requisitar<{ inseridas: number }>('/mensagens-sugestao/lote', {
    method: 'POST',
    body: { mensagens },
  });

export const apiListarVersiculos = () => requisitar<Versiculo[]>('/versiculos');

export const apiCriarVersiculosLote = (versiculos: { referencia: string; texto: string }[]) =>
  requisitar<{ criados?: number; inseridos?: number; ignorados?: unknown[] }>('/versiculos/lote', {
    method: 'POST',
    body: { versiculos },
  });

// Auditoria e Notificações
export async function apiListarAuditoria(params: {
  de?: string;
  ate?: string;
  entidade?: string;
  page?: number;
  size?: number;
}) {
  const res = await requisitar<Pagina<AuditoriaItem>>(
    `/auditoria${qs({ de: params.de, ate: params.ate, entidade: params.entidade, page: params.page ?? 0, size: params.size ?? 20 })}`
  );
  return normalizarPagina(res);
}

export const apiListarNotificacoes = () => requisitar<NotificacaoItem[]>('/notificacoes');

export const apiContagemNotificacoes = () =>
  requisitar<{ naoLidas: number }>('/notificacoes/contagem');

export const apiLerNotificacao = (id: string) =>
  requisitar<void>(`/notificacoes/${id}/ler`, { method: 'POST' });

export const apiLerTodasNotificacoes = () =>
  requisitar<void>('/notificacoes/ler-todas', { method: 'POST' });

export type EnviarMensagemNotificacaoRequest =
  | { destinatarioId: string; mensagem: string; turma?: never }
  | { turma: true; mensagem: string; destinatarioId?: never };

export const apiEnviarMensagemNotificacao = (dados: EnviarMensagemNotificacaoRequest) => {
  const body =
    'turma' in dados && dados.turma
      ? { turma: true, mensagem: dados.mensagem }
      : { destinatarioId: dados.destinatarioId, mensagem: dados.mensagem };
  return requisitar<void>('/notificacoes/mensagens', { method: 'POST', body });
};
