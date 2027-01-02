import type {
  CategoriaMaterial,
  DadosMaterialRequest,
  MaterialResponse,
  TipoConteudoMaterial,
} from '../api/tipos';

export const LIMITE_PDF_BYTES = 10 * 1024 * 1024; // 10 MB
export const LIMITE_PAGINA_BYTES = 2 * 1024 * 1024; // 2 MB

export const CSP_PAGINA_HTML =
  "default-src 'none'; img-src data: https:; style-src 'unsafe-inline'; font-src data:";

export const META_CSP_TAG = `<meta http-equiv="Content-Security-Policy" content="${CSP_PAGINA_HTML}">`;

export function rotuloCategoriaMaterial(categoria: CategoriaMaterial): string {
  switch (categoria) {
    case 'REVISTA':
      return 'Revista';
    case 'VIDEO':
      return 'Vídeo';
    case 'EBOOK':
      return 'E-book';
  }
}

export function rotuloTipoConteudoMaterial(tipo: TipoConteudoMaterial): string {
  switch (tipo) {
    case 'LINK':
      return 'Link externo';
    case 'PDF':
      return 'PDF';
    case 'PAGINA':
      return 'Página HTML';
  }
}

export function validarUrlHttpEstrita(valor: string): boolean {
  const limpo = valor.trim();
  if (!limpo || limpo.length > 2048) return false;
  try {
    const parsed = new URL(limpo);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function formatarTamanhoBytes(bytes?: number | null): string | null {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes) || bytes < 0) {
    return null;
  }
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toLocaleString('pt-BR', { maximumFractionDigits: kb < 10 ? 1 : 0 })} KB`;
  }
  const mb = kb / 1024;
  return `${mb.toLocaleString('pt-BR', { maximumFractionDigits: mb < 10 ? 2 : 1 })} MB`;
}

export function extrairNomeArquivoContentDisposition(
  headerValue: string | null | undefined,
  fallback: string
): string {
  const sanitizar = (nome: string): string => {
    const semCaminho = nome.replace(/^.*[\\/]/, '').replace(/[\r\n\0"<>|:*?]/g, '_').trim();
    return semCaminho || fallback;
  };

  if (!headerValue) return sanitizar(fallback);

  // RFC 5987: filename*=UTF-8''arquivo%20com%20acento.pdf
  const matchStar = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(headerValue);
  if (matchStar && matchStar[1]) {
    try {
      return sanitizar(decodeURIComponent(matchStar[1].trim()));
    } catch {
      return sanitizar(matchStar[1].trim());
    }
  }

  // filename="arquivo.pdf" ou filename=arquivo.pdf
  const matchSimples = /filename\s*=\s*(?:"([^"]*)"|([^;\s]+))/i.exec(headerValue);
  const bruto = matchSimples?.[1] ?? matchSimples?.[2];
  if (bruto) {
    return sanitizar(bruto);
  }

  return sanitizar(fallback);
}

/**
 * Injeta a meta tag CSP exigida em páginas HTML antes de renderizar em iframe sandbox sem scripts.
 */
export function injetarCspHtml(html: string): string {
  const conteudo = html ?? '';
  const regexHead = /<head(\s[^>]*)?>/i;
  if (regexHead.test(conteudo)) {
    return conteudo.replace(regexHead, (match) => `${match}\n${META_CSP_TAG}`);
  }
  const regexHtml = /<html(\s[^>]*)?>/i;
  if (regexHtml.test(conteudo)) {
    return conteudo.replace(regexHtml, (match) => `${match}\n<head>${META_CSP_TAG}</head>`);
  }
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">${META_CSP_TAG}</head><body>${conteudo}</body></html>`;
}

export function validarUtf8Estrito(buffer: ArrayBuffer): boolean {
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    return true;
  } catch {
    return false;
  }
}

export async function validarArquivoMaterial(
  tipo: TipoConteudoMaterial,
  arquivo: File
): Promise<string | null> {
  const nomeLower = arquivo.name.toLowerCase();

  if (tipo === 'PDF') {
    if (arquivo.size === 0) return 'O arquivo PDF está vazio.';
    if (arquivo.size > LIMITE_PDF_BYTES) {
      return 'O arquivo PDF excede o limite de 10 MB.';
    }
    const mimeOk = !arquivo.type || arquivo.type === 'application/pdf';
    if (!mimeOk && !nomeLower.endsWith('.pdf')) {
      return 'Selecione um arquivo no formato PDF (.pdf).';
    }
    if (!nomeLower.endsWith('.pdf') && arquivo.type !== 'application/pdf') {
      return 'Selecione um arquivo no formato PDF (.pdf).';
    }
    return null;
  }

  if (tipo === 'PAGINA') {
    if (arquivo.size === 0) return 'O arquivo HTML está vazio.';
    if (arquivo.size > LIMITE_PAGINA_BYTES) {
      return 'A página HTML excede o limite de 2 MB.';
    }
    const mimeOk =
      arquivo.type === 'text/html' ||
      arquivo.type === 'application/xhtml+xml' ||
      nomeLower.endsWith('.html') ||
      nomeLower.endsWith('.htm');
    if (!mimeOk) {
      return 'Selecione um arquivo HTML (.html ou .htm).';
    }
    const buffer = await arquivo.arrayBuffer();
    if (!validarUtf8Estrito(buffer)) {
      return 'A página HTML precisa estar codificada em UTF-8.';
    }
    return null;
  }

  return null;
}

export function normalizarDadosMaterialParaEnvio(entrada: {
  titulo: string;
  descricao?: string | null;
  categoria: CategoriaMaterial;
  tipoConteudo: TipoConteudoMaterial;
  url?: string | null;
  nomeArquivo?: string | null;
  previewUrl?: string | null;
  ordem?: number | null;
  ativo?: boolean | null;
}): DadosMaterialRequest {
  const ordemValida =
    typeof entrada.ordem === 'number' && Number.isFinite(entrada.ordem)
      ? Math.max(0, Math.trunc(entrada.ordem))
      : 0;

  const base: DadosMaterialRequest = {
    titulo: entrada.titulo.trim(),
    descricao: entrada.descricao?.trim() || null,
    categoria: entrada.categoria,
    tipoConteudo: entrada.tipoConteudo,
    url: null,
    nomeArquivo: null,
    previewUrl: entrada.previewUrl?.trim() || null,
    ordem: ordemValida,
    ativo: Boolean(entrada.ativo ?? true),
  };

  if (entrada.tipoConteudo === 'LINK') {
    return {
      ...base,
      url: entrada.url?.trim() || null,
      nomeArquivo: null,
    };
  }

  return {
    ...base,
    url: null,
    nomeArquivo: entrada.nomeArquivo?.trim() || null,
  };
}

export function montarFormDataMaterial(
  dados: DadosMaterialRequest,
  arquivo?: File | null
): FormData {
  const fd = new FormData();
  const dadosBlob = new Blob([JSON.stringify(dados)], {
    type: 'application/json',
  });
  fd.append('dados', dadosBlob, 'dados.json');
  if (arquivo && dados.tipoConteudo !== 'LINK') {
    fd.append('arquivo', arquivo, arquivo.name);
  }
  return fd;
}

export function materialParaDadosRequest(
  material: MaterialResponse,
  ordemOverride?: number
): DadosMaterialRequest {
  return normalizarDadosMaterialParaEnvio({
    titulo: material.titulo,
    descricao: material.descricao,
    categoria: material.categoria,
    tipoConteudo: material.tipoConteudo,
    url: material.tipoConteudo === 'LINK' ? material.url : null,
    nomeArquivo: material.tipoConteudo === 'LINK' ? null : material.nomeArquivo,
    previewUrl: material.previewUrl,
    ordem: ordemOverride ?? material.ordem,
    ativo: material.ativo,
  });
}

export function ordenarMateriaisPorOrdemETitulo(lista: MaterialResponse[]): MaterialResponse[] {
  return [...lista].sort((a, b) => {
    const diff = (a.ordem ?? 0) - (b.ordem ?? 0);
    if (diff !== 0) return diff;
    return a.titulo.localeCompare(b.titulo, 'pt-BR', { sensitivity: 'base' });
  });
}

/**
 * Garante redirecionamento apenas para rotas internas relativas seguras (evita open redirect).
 */
export function obterDestinoRetornoSeguro(state: unknown, fallback: string): string {
  if (!state || typeof state !== 'object') return fallback;
  const de = (state as { de?: unknown }).de;
  if (typeof de !== 'string') return fallback;
  if (!de.startsWith('/') || de.startsWith('//') || de.includes('\\')) return fallback;
  if (de === '/entrar' || de === '/trocar-senha') return fallback;
  return de;
}
