const PROTOCOLOS_PERMITIDOS = new Set(['http:', 'https:', 'mailto:']);

/**
 * Permite apenas URLs com protocolos seguros (http, https ou mailto) em links Markdown.
 * Bloqueia esquemas potencialmente perigosos como javascript:, data: e vbscript:.
 */
export function sanitizarUrlMarkdown(url: string | null | undefined): string {
  const limpa = url?.trim() ?? '';
  if (!limpa) return '';

  // Bloquear URLs protocol-relative (//exemplo.com) ou com caracteres de controle
  if (limpa.startsWith('//') || /[\u0000-\u001F\u007F]/.test(limpa)) {
    return '';
  }

  try {
    const parsed = new URL(limpa);
    if (!PROTOCOLOS_PERMITIDOS.has(parsed.protocol)) {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

/**
 * Indica se a URL já validada é externa (http/https) e deve abrir em nova aba com segurança.
 */
export function ehUrlExternaHttp(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
