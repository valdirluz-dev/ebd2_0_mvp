import { API_BASE_URL, API_ROOT_URL } from '../config';
import { formatarMensagemErro } from '../mensagens';
import type { ErroApi, ErroCampo, RefreshResposta } from './tipos';
import { parsearCorpoJsonSeguro } from '../utils/apiHelpers';

const CHAVE_REFRESH = 'ebd2_refresh_token';
const TIMEOUT_MS = 90_000;
const LIMIAR_ACORDANDO_MS = 5_000;

let accessTokenMemoria: string | null = null;
let refreshTokenMemoria: string | null = null;
let refreshEmAndamento: Promise<boolean> | null = null;
let requisicoesLentasAtivas = 0;

type OuvinteSessao = () => void;
type OuvinteAcordando = (acordando: boolean) => void;

const ouvintesSessaoExpirada = new Set<OuvinteSessao>();
const ouvintesTrocaObrigatoria = new Set<OuvinteSessao>();
const ouvintesAcordando = new Set<OuvinteAcordando>();
const ouvintesIndisponivel = new Set<OuvinteSessao>();

export function aoExpirarSessao(cb: OuvinteSessao): () => void {
  ouvintesSessaoExpirada.add(cb);
  return () => ouvintesSessaoExpirada.delete(cb);
}

export function aoExigirTrocaSenha(cb: OuvinteSessao): () => void {
  ouvintesTrocaObrigatoria.add(cb);
  return () => ouvintesTrocaObrigatoria.delete(cb);
}

export function aoMudarEstadoAcordando(cb: OuvinteAcordando): () => void {
  ouvintesAcordando.add(cb);
  return () => ouvintesAcordando.delete(cb);
}

export function aoFicarIndisponivel(cb: OuvinteSessao): () => void {
  ouvintesIndisponivel.add(cb);
  return () => ouvintesIndisponivel.delete(cb);
}

function notificarAcordando(ativo: boolean) {
  ouvintesAcordando.forEach((cb) => cb(ativo));
}

export class ErroApiException extends Error {
  status: number;
  codigo: string;
  detalhes?: Record<string, unknown>;
  erros: ErroCampo[];
  requestId?: string | null;

  constructor(params: {
    status: number;
    codigo: string;
    message?: string;
    detalhes?: Record<string, unknown>;
    erros?: ErroCampo[];
    requestId?: string | null;
  }) {
    const mensagem = formatarMensagemErro(params.codigo, params.detalhes, params.message);
    super(mensagem);
    this.name = 'ErroApiException';
    this.status = params.status;
    this.codigo = params.codigo;
    this.detalhes = params.detalhes;
    this.erros = params.erros ?? [];
    this.requestId = params.requestId;
  }
}

export function obterAccessToken(): string | null {
  return accessTokenMemoria;
}

export function obterRefreshToken(): string | null {
  try {
    const guardado = window.sessionStorage.getItem(CHAVE_REFRESH);
    if (guardado) return guardado;
  } catch {
    // Fallback em memória caso sessionStorage falhe
  }
  return refreshTokenMemoria;
}

export function definirTokens(accessToken: string, refreshToken: string): void {
  accessTokenMemoria = accessToken;
  refreshTokenMemoria = refreshToken;
  try {
    window.sessionStorage.setItem(CHAVE_REFRESH, refreshToken);
  } catch {
    // Fallback em memória
  }
}

export function limparTokens(): void {
  accessTokenMemoria = null;
  refreshTokenMemoria = null;
  try {
    window.sessionStorage.removeItem(CHAVE_REFRESH);
  } catch {
    // Ignora falha de storage
  }
}

async function tentarRefreshSerializado(): Promise<boolean> {
  if (refreshEmAndamento) {
    return refreshEmAndamento;
  }

  refreshEmAndamento = (async () => {
    const rt = obterRefreshToken();
    if (!rt) {
      return false;
    }
    try {
      const resposta = await executarFetchBruto(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: rt }),
      });

      if (!resposta.ok) {
        limparTokens();
        return false;
      }

      const texto = await resposta.text();
      if (!texto) {
        limparTokens();
        return false;
      }
      const dados = JSON.parse(texto) as RefreshResposta;
      definirTokens(dados.accessToken, dados.refreshToken);
      return true;
    } catch {
      return false;
    } finally {
      refreshEmAndamento = null;
    }
  })();

  return refreshEmAndamento;
}

export async function restaurarSessaoComRefresh(): Promise<boolean> {
  const rt = obterRefreshToken();
  if (!rt) return false;
  return tentarRefreshSerializado();
}

async function executarFetchBruto(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  let marcouLento = false;

  const lentoId = window.setTimeout(() => {
    marcouLento = true;
    requisicoesLentasAtivas += 1;
    if (requisicoesLentasAtivas === 1) {
      notificarAcordando(true);
    }
  }, LIMIAR_ACORDANDO_MS);

  try {
    return await fetch(url, {
      ...init,
      credentials: 'omit',
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ErroApiException({ status: 0, codigo: 'TIMEOUT' });
    }
    throw new ErroApiException({ status: 0, codigo: 'SEM_CONEXAO' });
  } finally {
    window.clearTimeout(timeoutId);
    window.clearTimeout(lentoId);
    if (marcouLento) {
      requisicoesLentasAtivas = Math.max(0, requisicoesLentasAtivas - 1);
      if (requisicoesLentasAtivas === 0) {
        notificarAcordando(false);
      }
    }
  }
}

export interface OpcoesRequisicao {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  autenticado?: boolean;
  raizApi?: boolean;
  tentarRefreshEm401?: boolean;
  dispararIndisponivel503?: boolean;
}

async function executarRequisicaoComAuth(
  caminho: string,
  opcoes: OpcoesRequisicao = {}
): Promise<Response> {
  const {
    method = 'GET',
    body,
    autenticado = true,
    raizApi = false,
    tentarRefreshEm401 = true,
    dispararIndisponivel503 = true,
  } = opcoes;

  const base = raizApi ? API_ROOT_URL : API_BASE_URL;
  const url = `${base}${caminho}`;

  const fazerChamada = async (): Promise<Response> => {
    const headers: Record<string, string> = {};
    const ehFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    if (body !== undefined && !ehFormData) {
      headers['Content-Type'] = 'application/json';
    }
    if (autenticado && accessTokenMemoria) {
      headers['Authorization'] = `Bearer ${accessTokenMemoria}`;
    }

    return executarFetchBruto(url, {
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : ehFormData
            ? (body as FormData)
            : JSON.stringify(body),
    });
  };

  let resposta = await fazerChamada();

  if (
    resposta.status === 401 &&
    autenticado &&
    tentarRefreshEm401 &&
    accessTokenMemoria &&
    obterRefreshToken()
  ) {
    const renovou = await tentarRefreshSerializado();
    if (renovou) {
      resposta = await fazerChamada();
    } else {
      limparTokens();
      ouvintesSessaoExpirada.forEach((cb) => cb());
      throw new ErroApiException({
        status: 401,
        codigo: 'SESSAO_REVOGADA',
      });
    }
  }

  if (!resposta.ok) {
    const requestId = resposta.headers.get('X-Request-Id');
    const retryAfterRaw = resposta.headers.get('Retry-After');
    const texto = await resposta.text();

    let erroPayload: Partial<ErroApi> = {};
    if (texto) {
      try {
        erroPayload = JSON.parse(texto) as Partial<ErroApi>;
      } catch {
        // Corpo não-JSON
      }
    }

    const codigo =
      erroPayload.codigo ||
      (resposta.status === 401
        ? 'TOKEN_AUSENTE_OU_INVALIDO'
        : resposta.status === 403
          ? 'SEM_PERMISSAO'
          : resposta.status === 404
            ? 'NAO_ENCONTRADO'
            : resposta.status === 413
              ? 'ARQUIVO_GRANDE_DEMAIS'
              : resposta.status === 415
                ? 'ARQUIVO_INVALIDO'
                : resposta.status === 429
                  ? 'LIMITE_REQUISICOES'
                  : resposta.status === 502
                    ? 'ARMAZENAMENTO_INDISPONIVEL'
                    : resposta.status === 503
                      ? 'INDISPONIVEL'
                      : 'ERRO_INTERNO');

    const detalhes = { ...(erroPayload.detalhes ?? {}) };
    if (resposta.status === 429 && !('segundos' in detalhes)) {
      const parsed = retryAfterRaw ? Number.parseInt(retryAfterRaw, 10) : NaN;
      detalhes.segundos = Number.isFinite(parsed) && parsed > 0 ? parsed : 30;
    }

    if (resposta.status === 403 && codigo === 'TROCA_SENHA_OBRIGATORIA') {
      ouvintesTrocaObrigatoria.forEach((cb) => cb());
    }

    if (
      resposta.status === 401 &&
      [
        'REFRESH_INVALIDO',
        'TOKEN_JA_USADO',
        'TOKEN_REUTILIZADO',
        'SESSAO_REVOGADA',
        'TOKEN_EXPIRADO',
      ].includes(codigo) &&
      autenticado
    ) {
      limparTokens();
      ouvintesSessaoExpirada.forEach((cb) => cb());
    }

    if (resposta.status === 503 && dispararIndisponivel503) {
      ouvintesIndisponivel.forEach((cb) => cb());
    }

    throw new ErroApiException({
      status: resposta.status,
      codigo,
      message: erroPayload.message,
      detalhes,
      erros: erroPayload.erros ?? [],
      requestId,
    });
  }

  return resposta;
}

export async function requisitarRespostaBruta(
  caminho: string,
  opcoes: OpcoesRequisicao = {}
): Promise<Response> {
  return executarRequisicaoComAuth(caminho, opcoes);
}

export async function requisitar<T = void>(
  caminho: string,
  opcoes: OpcoesRequisicao = {}
): Promise<T> {
  const resposta = await executarRequisicaoComAuth(caminho, opcoes);
  const texto = await resposta.text();
  const dados: unknown = parsearCorpoJsonSeguro(texto, resposta.headers.get('content-type'));
  return dados as T;
}
