import type { FrequenciaAluno, Situacao, StatusJustificativa, TipoAula } from '../api/tipos';

export type RespostaFrequenciasBruta =
  | FrequenciaAluno[]
  | {
      itens?: FrequenciaAluno[] | null;
      content?: FrequenciaAluno[] | null;
      frequencias?: FrequenciaAluno[] | null;
    }
  | null
  | undefined;

interface ItemFrequenciaBruto {
  id?: string;
  frequenciaId?: string;
  aulaId?: string;
  data?: string;
  tipo?: TipoAula;
  situacao?: Situacao;
  podeJustificar?: boolean;
  aula?: {
    id?: string;
    data?: string;
    tipo?: TipoAula;
  } | null;
  justificativa?: {
    id?: string;
    status: StatusJustificativa;
    rejeicoes?: number;
    texto?: string;
  } | null;
  justificativas?: FrequenciaAluno['justificativas'];
}

/**
 * Normaliza a resposta de GET /alunos/{id}/frequencias aceitando array direto
 * ou envelopes ({ itens }, { content }, { frequencias }) e campos aninhados em `aula`.
 */
export function normalizarFrequenciasAluno(res: RespostaFrequenciasBruta): FrequenciaAluno[] {
  let bruto: unknown[] = [];
  if (Array.isArray(res)) {
    bruto = res;
  } else if (res && typeof res === 'object') {
    if (Array.isArray(res.itens)) {
      bruto = res.itens;
    } else if (Array.isArray(res.content)) {
      bruto = res.content;
    } else if (Array.isArray(res.frequencias)) {
      bruto = res.frequencias;
    }
  }

  return bruto
    .filter((item): item is ItemFrequenciaBruto => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      frequenciaId: item.frequenciaId ?? item.id ?? `${item.aulaId ?? item.aula?.id ?? ''}-${item.data ?? item.aula?.data ?? ''}`,
      aulaId: item.aulaId ?? item.aula?.id ?? '',
      data: item.data ?? item.aula?.data ?? '',
      tipo: item.tipo ?? item.aula?.tipo ?? 'EBD',
      situacao: item.situacao ?? 'F',
      podeJustificar: item.podeJustificar,
      justificativa: item.justificativa
        ? {
            id: item.justificativa.id,
            status: item.justificativa.status,
            rejeicoes: item.justificativa.rejeicoes ?? 0,
            texto: item.justificativa.texto,
          }
        : null,
      justificativas: Array.isArray(item.justificativas) ? item.justificativas : undefined,
    }));
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function ehUuid(valor?: string | null): boolean {
  return Boolean(valor && UUID_REGEX.test(valor));
}

export function formatarPercentualSeguro(
  valor: number | string | null | undefined,
  casas = 1,
  vazio = '—'
): string {
  if (valor === null || valor === undefined || valor === '') return vazio;
  const num = Number(valor);
  if (!Number.isFinite(num)) return vazio;
  return `${num.toFixed(casas).replace('.', ',')}%`;
}

/**
 * Para rotas de aluno (`/alunos/{alunoId}/...`), tenta primeiro `'me'` (padrão da API para o aluno autenticado)
 * e faz fallback uma única vez para o UUID do usuário caso o endpoint rejeite `'me'` com 400/403/404/500.
 */
export async function executarParaAlunoComFallback<T>(
  usuarioId: string | undefined,
  chamada: (alunoId: string) => Promise<T>
): Promise<T> {
  try {
    return await chamada('me');
  } catch (err) {
    const status =
      err && typeof err === 'object' && 'status' in err
        ? (err as { status?: number }).status
        : undefined;
    if (
      usuarioId &&
      usuarioId !== 'me' &&
      (status === 400 || status === 403 || status === 404 || status === 500)
    ) {
      return await chamada(usuarioId);
    }
    throw err;
  }
}

/**
 * Faz parse seguro de corpo JSON em respostas 2xx.
 * Evita SyntaxError quando o backend devolve corpo vazio, apenas espaços ou texto simples (ex.: "OK").
 */
export function parsearCorpoJsonSeguro(
  texto: string,
  contentType?: string | null
): unknown {
  const limpo = texto.trim();
  if (!limpo) return undefined;

  const tipoJson = Boolean(contentType && /json/i.test(contentType));
  if (!tipoJson && !/^[\[{]/.test(limpo)) {
    return undefined;
  }

  try {
    return JSON.parse(limpo);
  } catch {
    return undefined;
  }
}

