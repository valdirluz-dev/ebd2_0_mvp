import type {
  MeuTemaItem,
  TemaAtivoResposta,
  TemaResumo,
  TemaSkin,
} from './types';

const SKINS_CONHECIDAS = new Set<TemaSkin>(['default', 'cyber', 'galaxy', 'medieval', 'minimal']);

function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return Boolean(valor) && typeof valor === 'object' && !Array.isArray(valor);
}

function textoSeguro(valor: unknown): string {
  if (typeof valor === 'string') return valor.trim();
  if (typeof valor === 'number' && Number.isFinite(valor)) return String(valor);
  return '';
}

function skinSegura(valor: unknown): TemaSkin | undefined {
  const limpo = textoSeguro(valor).toLowerCase();
  if (limpo && SKINS_CONHECIDAS.has(limpo as TemaSkin)) {
    return limpo as TemaSkin;
  }
  return undefined;
}

function numeroSeguro(valor: unknown, padrao = 0): number {
  if (typeof valor === 'number' && Number.isFinite(valor)) return valor;
  if (typeof valor === 'string' && valor.trim()) {
    const n = Number(valor);
    if (Number.isFinite(n)) return n;
  }
  return padrao;
}

function extrairArrayDeLista(bruto: unknown): unknown[] {
  if (Array.isArray(bruto)) return bruto;
  if (!ehObjeto(bruto)) return [];
  if (Array.isArray(bruto.content)) return bruto.content;
  if (Array.isArray(bruto.temas)) return bruto.temas;
  if (Array.isArray(bruto.itens)) return bruto.itens;
  if (Array.isArray(bruto.items)) return bruto.items;
  return [];
}

function extrairChave(
  bruto: Record<string, unknown>,
  aninhado: Record<string, unknown> | null
): string | undefined {
  return (
    normalizarChaveTema(bruto.chave ?? aninhado?.chave ?? bruto.codigo ?? bruto.slug ?? aninhado?.codigo) ||
    undefined
  );
}

/**
 * Chave técnica usada para localizar o tema no registry local.
 * Prefere `chave` (API atual); recorre ao id somente quando ele já for uma chave (respostas legadas).
 */
export function chaveDoTema(tema: { chave?: string | null; id?: string; temaId?: string }): string {
  return normalizarChaveTema(tema.chave ?? tema.id ?? tema.temaId);
}

/**
 * Converte qualquer identificador de tema para chave normalizada (lowercase sem espaços).
 * Nunca lança TypeError para undefined, null ou valores não-string.
 */
export function normalizarChaveTema(valor: unknown): string {
  return textoSeguro(valor).toLowerCase();
}

export function normalizarTemaResumo(bruto: unknown): TemaResumo | null {
  if (!ehObjeto(bruto)) return null;
  const aninhado = ehObjeto(bruto.tema) ? bruto.tema : null;

  const id =
    textoSeguro(bruto.id) ||
    textoSeguro(bruto.temaId) ||
    textoSeguro(bruto.codigo) ||
    textoSeguro(bruto.slug) ||
    textoSeguro(aninhado?.id) ||
    textoSeguro(aninhado?.codigo);

  if (!id) return null;

  const nome =
    textoSeguro(bruto.nome) ||
    textoSeguro(bruto.titulo) ||
    textoSeguro(aninhado?.nome) ||
    id;

  const descricao =
    textoSeguro(bruto.descricao) ||
    textoSeguro(aninhado?.descricao) ||
    '';

  const previewUrl =
    textoSeguro(bruto.previewUrl) ||
    textoSeguro(bruto.previewImage) ||
    textoSeguro(bruto.imagemPreviewUrl) ||
    textoSeguro(bruto.imagemUrl) ||
    textoSeguro(aninhado?.previewUrl) ||
    textoSeguro(aninhado?.previewImage) ||
    textoSeguro(aninhado?.imagemPreviewUrl) ||
    textoSeguro(aninhado?.imagemUrl) ||
    null;

  return {
    id,
    chave: extrairChave(bruto, aninhado),
    codigo: textoSeguro(bruto.codigo) || textoSeguro(aninhado?.codigo) || undefined,
    nome,
    descricao,
    precoDracmas: numeroSeguro(
      bruto.precoDracmas ?? bruto.preco ?? bruto.valorDracmas ?? aninhado?.precoDracmas,
      0
    ),
    skin: skinSegura(bruto.skin ?? bruto.variante ?? aninhado?.skin),
    versao: textoSeguro(bruto.versao) || textoSeguro(aninhado?.versao) || undefined,
    previewUrl,
    previewImage: textoSeguro(bruto.previewImage) || previewUrl,
    destaque: typeof bruto.destaque === 'boolean' ? bruto.destaque : undefined,
    ativo:
      typeof bruto.publicado === 'boolean'
        ? bruto.publicado
        : typeof bruto.ativo === 'boolean'
          ? bruto.ativo
          : undefined,
    adquirido: Boolean(bruto.adquirido ?? bruto.jaAdquirido),
    emUso: Boolean(bruto.emUso ?? bruto.ativoNoPerfil),
    telasDemo: Array.isArray(bruto.telasDemo)
      ? bruto.telasDemo.filter((x): x is string => typeof x === 'string')
      : undefined,
  };
}

export function normalizarListaTemas(bruto: unknown): TemaResumo[] {
  const lista = extrairArrayDeLista(bruto);
  const saida: TemaResumo[] = [];
  for (const item of lista) {
    const norm = normalizarTemaResumo(item);
    if (norm) saida.push(norm);
  }
  return saida;
}

export function normalizarMeuTemaItem(bruto: unknown): MeuTemaItem | null {
  if (!ehObjeto(bruto)) return null;
  const aninhado = ehObjeto(bruto.tema) ? bruto.tema : null;

  const temaId =
    textoSeguro(bruto.temaId) ||
    textoSeguro(bruto.id) ||
    textoSeguro(bruto.codigo) ||
    textoSeguro(bruto.slug) ||
    textoSeguro(aninhado?.id) ||
    textoSeguro(aninhado?.codigo);

  if (!temaId) return null;

  const nome =
    textoSeguro(bruto.nome) ||
    textoSeguro(bruto.titulo) ||
    textoSeguro(aninhado?.nome) ||
    temaId;

  const descricao =
    textoSeguro(bruto.descricao) ||
    textoSeguro(aninhado?.descricao) ||
    undefined;

  const previewUrl =
    textoSeguro(bruto.previewUrl) ||
    textoSeguro(bruto.previewImage) ||
    textoSeguro(bruto.imagemPreviewUrl) ||
    textoSeguro(bruto.imagemUrl) ||
    textoSeguro(aninhado?.previewUrl) ||
    textoSeguro(aninhado?.previewImage) ||
    textoSeguro(aninhado?.imagemPreviewUrl) ||
    textoSeguro(aninhado?.imagemUrl) ||
    null;

  return {
    temaId,
    chave: extrairChave(bruto, aninhado),
    nome,
    descricao,
    skin: skinSegura(bruto.skin ?? bruto.variante ?? aninhado?.skin),
    versao: textoSeguro(bruto.versao) || textoSeguro(aninhado?.versao) || undefined,
    previewUrl,
    adquiridoEm: textoSeguro(bruto.adquiridoEm ?? bruto.compradoEm) || null,
    ativo: Boolean(bruto.ativo ?? bruto.emUso),
  };
}

export function normalizarListaMeusTemas(bruto: unknown): MeuTemaItem[] {
  const lista = extrairArrayDeLista(bruto);
  const saida: MeuTemaItem[] = [];
  for (const item of lista) {
    const norm = normalizarMeuTemaItem(item);
    if (norm) saida.push(norm);
  }
  return saida;
}

export function normalizarTemaAtivoResposta(bruto: unknown): TemaAtivoResposta | null {
  if (!ehObjeto(bruto)) return null;
  const aninhado = ehObjeto(bruto.tema) ? bruto.tema : null;

  const temaId =
    textoSeguro(bruto.temaId) ||
    textoSeguro(bruto.id) ||
    textoSeguro(bruto.codigo) ||
    textoSeguro(aninhado?.id) ||
    textoSeguro(aninhado?.codigo) ||
    null;

  return {
    temaId,
    chave: extrairChave(bruto, aninhado) ?? null,
    nome: textoSeguro(bruto.nome) || textoSeguro(aninhado?.nome) || null,
    skin: skinSegura(bruto.skin ?? bruto.variante ?? aninhado?.skin) ?? null,
    versao: textoSeguro(bruto.versao) || textoSeguro(aninhado?.versao) || null,
    manifestUrl: textoSeguro(bruto.manifestUrl) || textoSeguro(aninhado?.manifestUrl) || null,
    manifesto: bruto.manifesto ?? aninhado?.manifesto ?? undefined,
  };
}
