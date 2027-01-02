export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 3;
export const ZOOM_STEP = 0.25;
export const LIMIAR_VARIACAO_LARGURA = 8;
export const BUFFER_PAGINAS_VIZINHAS = 2;
export const ASPECT_RATIO_PADRAO_PDF = 1.4142;

export type RotacaoPdf = 0 | 90 | 180 | 270;

export function limitarPagina(pagina: number, totalPaginas: number): number {
  if (!Number.isFinite(totalPaginas) || totalPaginas <= 0) return 1;
  if (!Number.isFinite(pagina)) return 1;
  return Math.max(1, Math.min(Math.floor(totalPaginas), Math.floor(pagina)));
}

export function ajustarZoomPdf(escalaAtual: number, delta: number): number {
  const proxima = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, escalaAtual + delta));
  return Math.round(proxima * 100) / 100;
}

export function formatarPercentualZoom(escala: number): string {
  return `${Math.round(Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, escala)) * 100)}%`;
}

export function rotacionar90(rotacaoAtual: RotacaoPdf): RotacaoPdf {
  switch (rotacaoAtual) {
    case 0:
      return 90;
    case 90:
      return 180;
    case 180:
      return 270;
    case 270:
      return 0;
  }
}

export function calcularLarguraRenderizacao(
  larguraContainer: number,
  escala: number,
  ajustarLargura: boolean
): number {
  const base = Math.max(220, Math.floor(larguraContainer));
  if (ajustarLargura) {
    return base;
  }
  const larguraIdeal = Math.min(base, 860);
  return Math.max(220, Math.floor(larguraIdeal * escala));
}

/**
 * Evita atualizações de estado e re-renderizações desnecessárias em oscilações pequenas de largura
 * (ex.: aparecimento de barra de rolagem ou jitter durante resize da janela).
 */
export function deveAtualizarLarguraContainer(
  larguraAtual: number,
  novaLargura: number,
  limiar: number = LIMIAR_VARIACAO_LARGURA
): boolean {
  if (!Number.isFinite(novaLargura) || novaLargura <= 0) return false;
  if (!Number.isFinite(larguraAtual) || larguraAtual <= 0) return true;
  return Math.abs(Math.floor(novaLargura) - Math.floor(larguraAtual)) >= Math.max(1, limiar);
}

/**
 * Normaliza a razão altura/largura de uma página PDF para evitar placeholders distorcidos.
 */
export function normalizarAspectRatio(width: number, height: number): number {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return ASPECT_RATIO_PADRAO_PDF;
  }
  const ratio = height / width;
  return Math.max(0.35, Math.min(3.5, Math.round(ratio * 10000) / 10000));
}

/**
 * Estima a altura reservada da página em pixels considerando a rotação atual, evitando saltos de rolagem.
 */
export function calcularAlturaEstimadaPagina(
  largura: number,
  aspectRatio: number,
  rotacao: RotacaoPdf
): number {
  const w = Math.max(220, Math.floor(largura));
  const ratioBase =
    Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : ASPECT_RATIO_PADRAO_PDF;
  const ratioEfetivo = rotacao === 90 || rotacao === 270 ? 1 / ratioBase : ratioBase;
  return Math.max(160, Math.round(w * ratioEfetivo));
}

/**
 * Calcula o conjunto de páginas que devem estar montadas (visíveis + pequeno buffer ao redor da página atual).
 */
export function calcularPaginasAtivas(
  paginaAtual: number,
  totalPaginas: number,
  paginasObservadas: Iterable<number>,
  buffer: number = BUFFER_PAGINAS_VIZINHAS
): Set<number> {
  const ativas = new Set<number>();
  if (!Number.isFinite(totalPaginas) || totalPaginas <= 0) {
    return ativas;
  }

  const total = Math.floor(totalPaginas);
  const atual = limitarPagina(paginaAtual, total);
  const raio = Math.max(0, Math.floor(buffer));

  for (let p = Math.max(1, atual - raio); p <= Math.min(total, atual + raio); p += 1) {
    ativas.add(p);
  }

  for (const p of paginasObservadas) {
    if (Number.isInteger(p) && p >= 1 && p <= total) {
      ativas.add(p);
    }
  }

  return ativas;
}

/**
 * Limita o DPR usado na rasterização para preservar nitidez sem explodir memória em telas 3x/4x.
 */
export function limitarDpr(dpr: number): number {
  if (!Number.isFinite(dpr) || dpr <= 0) return 1;
  return Math.max(1, Math.min(2, dpr));
}

export interface PosicaoPagina {
  pagina: number;
  topo: number;
  altura: number;
}

/**
 * Determina qual página está mais evidente na área visível considerando a linha central do leitor.
 */
export function calcularPaginaVisivelPorScroll(
  posicoes: PosicaoPagina[],
  scrollTop: number,
  alturaViewport: number
): number {
  if (posicoes.length === 0) return 1;
  const linhaFoco = scrollTop + Math.max(1, alturaViewport) * 0.35;

  let melhor = posicoes[0].pagina;
  let menorDistancia = Number.POSITIVE_INFINITY;

  for (const pos of posicoes) {
    const fim = pos.topo + pos.altura;
    if (linhaFoco >= pos.topo && linhaFoco <= fim) {
      return pos.pagina;
    }
    const centro = pos.topo + pos.altura / 2;
    const dist = Math.abs(linhaFoco - centro);
    if (dist < menorDistancia) {
      menorDistancia = dist;
      melhor = pos.pagina;
    }
  }

  return melhor;
}
