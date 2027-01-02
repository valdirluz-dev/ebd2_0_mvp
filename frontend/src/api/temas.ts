import { API_ROOT_URL } from '../config';
import { requisitar } from './cliente';
import {
  chaveDoTema,
  normalizarListaMeusTemas,
  normalizarListaTemas,
  normalizarTemaAtivoResposta,
} from '../themes/normalizacao';
import { obterEntradaRegistro, obterManifestoRegistrado } from '../themes/registry';
import type {
  CompraTemaResposta,
  MeuTemaItem,
  TemaAtivoResposta,
  TemaDetalhe,
  TemaResumo,
} from '../themes/types';

/**
 * Contrato: o backend cuida do catálogo comercial, da compra, da posse e do tema ativo.
 * A aparência (manifesto, tokens, assets) é resolvida localmente pelo registry usando a `chave`.
 */

/** Completa dados de apresentação (skin) a partir do registry local, sem depender da API. */
function completarComRegistro<T extends { chave?: string | null; skin?: TemaResumo['skin'] }>(
  item: T
): T {
  const entrada = obterEntradaRegistro(chaveDoTema(item));
  return entrada && !item.skin ? { ...item, skin: entrada.skin } : item;
}

export async function apiListarTemas(): Promise<TemaResumo[]> {
  const res = await requisitar<unknown>('/temas', {
    autenticado: true,
  });
  return normalizarListaTemas(res).map(completarComRegistro);
}

export async function apiObterTema(temaId: string): Promise<TemaDetalhe> {
  return requisitar<TemaDetalhe>(`/temas/${encodeURIComponent(temaId)}`, {
    autenticado: true,
  });
}

export async function apiComprarTema(temaId: string): Promise<CompraTemaResposta> {
  return requisitar<CompraTemaResposta>(`/temas/${encodeURIComponent(temaId)}/comprar`, {
    method: 'POST',
    autenticado: true,
  });
}

export async function apiMeusTemas(): Promise<MeuTemaItem[]> {
  const res = await requisitar<unknown>('/alunos/meus-temas', {
    autenticado: true,
  });
  return normalizarListaMeusTemas(res).map(completarComRegistro);
}

export async function apiObterTemaAtivo(): Promise<TemaAtivoResposta | null> {
  const res = await requisitar<unknown>('/alunos/tema-ativo', {
    autenticado: true,
  });
  return normalizarTemaAtivoResposta(res);
}

/** `temaId` é o identificador comercial (UUID) esperado pelo backend. */
export async function apiAtivarTema(temaId: string): Promise<TemaAtivoResposta> {
  return requisitar<TemaAtivoResposta>('/alunos/tema-ativo', {
    method: 'PUT',
    autenticado: true,
    body: { temaId },
  });
}

export async function apiRestaurarTemaPadrao(): Promise<void> {
  await requisitar<void>('/alunos/tema-ativo', {
    method: 'DELETE',
    autenticado: true,
  });
}

/** Converte URLs relativas servidas pela API (ex.: /themes/...) em URLs absolutas da API. */
function urlPublicaDaApi(url: string): string {
  return url.startsWith('/') && !url.startsWith('//') ? `${API_ROOT_URL}${url}` : url;
}

/**
 * Prioriza o asset local do registry; `imagemPreviewUrl` hospedada no backend é apenas fallback
 * de compatibilidade e nunca é requisito para o Theme Engine.
 */
export function resolverPreviewTema(
  tema: Pick<TemaResumo, 'id' | 'chave' | 'previewUrl' | 'previewImage'>
): string | null {
  const local = obterManifestoRegistrado(chaveDoTema(tema))?.assets?.previewImage;
  if (local) return local;
  const remoto = tema.previewUrl || tema.previewImage;
  return remoto ? urlPublicaDaApi(remoto) : null;
}
