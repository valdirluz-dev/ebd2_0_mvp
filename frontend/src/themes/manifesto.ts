import type {
  EntradaCacheManifesto,
  TemaAssets,
  TemaCoresModo,
  TemaLuminosidade,
  TemaManifesto,
  TemaSkin,
} from './types';

export const CHAVE_TEMA_PADRAO = 'default';

/** Diretório público dos assets de um tema: a própria chave do tema. */
export function caminhoAssetTema(chave: string, arquivo: string): string {
  return `/assets/themes/${chave}/${arquivo}`;
}
export const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 horas
export const PREFIXO_CACHE_MANIFESTO = 'ebd2_ui_kit_manifesto:';
export const PREFIXO_TEMA_ATIVO_CACHE = 'ebd2_ui_kit_ativo:';
export const CHAVE_ULTIMA_SKIN = 'ebd2_ui_kit_ultima_skin';
export const CHAVE_ULTIMO_MODO = 'ebd2_ui_kit_ultimo_modo';

const SKINS_VALIDAS: readonly TemaSkin[] = ['default', 'cyber', 'galaxy', 'medieval', 'minimal'];
const LAYOUTS_VALIDOS = ['padrao', 'compacto', 'angular'] as const;

export const DEFAULT_THEME_MANIFEST: TemaManifesto = {
  id: CHAVE_TEMA_PADRAO,
  nome: 'EBD 2.0 Padrão',
  versao: '1.0.0',
  descricao: 'Visual clássico institucional do EBD 2.0 com alto contraste.',
  skin: 'default',
  layoutVariante: 'padrao',
  cores: {
    light: {
      primary: '#003366',
      primaryDark: '#002244',
      secondary: '#006633',
      background: '#f5f5f0',
      surface: '#ffffff',
      surfaceMuted: '#e4e4de',
      text: '#333333',
      textMuted: '#595954',
      border: '#cfcfc8',
      borderInput: '#767670',
      success: '#006633',
      warning: '#8a5a00',
      error: '#b3261e',
      info: '#0b5cad',
      focus: '#0b5cad',
      panel: '#003366',
      onPrimary: '#ffffff',
      onSecondary: '#ffffff',
      onDanger: '#ffffff',
      rankGold: '#a67c00',
      rankSilver: '#6b7280',
      rankBronze: '#b45309',
      gradientBrand: 'linear-gradient(135deg, #003366 0%, #006633 100%)',
      glow: 'none',
      badgePrimaryBg: '#e8eef5',
      badgePrimaryText: '#003366',
      badgeSuccessBg: '#e3f1e9',
      badgeSuccessText: '#006633',
      badgeInfoBg: '#e3eef9',
      badgeInfoText: '#0b5cad',
      badgeWarningBg: '#fbf1dc',
      badgeWarningText: '#8a5a00',
      badgeErrorBg: '#fbe7e5',
      badgeErrorText: '#b3261e',
      badgeNeutralBg: '#e4e4de',
      badgeNeutralText: '#595954',
    },
    dark: {
      primary: '#7fb2e5',
      primaryDark: '#9cc4ec',
      secondary: '#5fc48a',
      background: '#16191d',
      surface: '#20252a',
      surfaceMuted: '#2e343a',
      text: '#f5f5f0',
      textMuted: '#b8c0c8',
      border: '#3a4148',
      borderInput: '#8a939c',
      success: '#5fc48a',
      warning: '#e6b84c',
      error: '#ff8a80',
      info: '#7fb2e5',
      focus: '#7fb2e5',
      panel: '#14283d',
      onPrimary: '#16191d',
      onSecondary: '#16191d',
      onDanger: '#16191d',
      rankGold: '#d4af37',
      rankSilver: '#a8b0b8',
      rankBronze: '#e08a4a',
      gradientBrand: 'linear-gradient(135deg, #14283d 0%, #163324 100%)',
      glow: 'none',
      badgePrimaryBg: '#14283d',
      badgePrimaryText: '#7fb2e5',
      badgeSuccessBg: '#163324',
      badgeSuccessText: '#5fc48a',
      badgeInfoBg: '#14283d',
      badgeInfoText: '#7fb2e5',
      badgeWarningBg: '#3a2e10',
      badgeWarningText: '#e6b84c',
      badgeErrorBg: '#3a1b19',
      badgeErrorText: '#ff8a80',
      badgeNeutralBg: '#2e343a',
      badgeNeutralText: '#b8c0c8',
    },
  },
  tipografia: {
    fontFamily: '"Montserrat", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
    displayWeight: 700,
    headingTracking: '-0.02em',
  },
  raios: {
    sm: '4px',
    md: '8px',
    lg: '16px',
  },
  sombras: {
    light: {
      sm: '0 1px 2px rgba(51, 51, 51, 0.1)',
      md: '0 4px 12px rgba(51, 51, 51, 0.12)',
      lg: '0 12px 32px rgba(51, 51, 51, 0.18)',
    },
    dark: {
      sm: 'none',
      md: 'none',
      lg: '0 12px 32px rgba(0, 0, 0, 0.5)',
    },
  },
  espacamentos: {
    sm: '1rem',
    md: '1.5rem',
    lg: '2rem',
  },
  assets: {},
};

const MODOS_TODOS: readonly TemaLuminosidade[] = ['light', 'dark'];

function normalizarModos(bruto: unknown): readonly TemaLuminosidade[] {
  if (!Array.isArray(bruto)) return MODOS_TODOS;
  const modos = MODOS_TODOS.filter((m) => bruto.includes(m));
  return modos.length > 0 ? modos : MODOS_TODOS;
}

/** Modos de aparência suportados pelo tema (padrão: claro e escuro). */
export function obterModosSuportados(manifesto: TemaManifesto): readonly TemaLuminosidade[] {
  return normalizarModos(manifesto.modos);
}

/**
 * Modo efetivamente aplicado: a preferência do usuário, se o tema a suportar;
 * caso contrário, o primeiro modo suportado. A preferência original nunca é alterada.
 */
export function resolverModoEfetivo(
  preferido: TemaLuminosidade,
  manifesto: TemaManifesto
): TemaLuminosidade {
  const modos = obterModosSuportados(manifesto);
  return modos.includes(preferido) ? preferido : modos[0];
}

export function temaPermiteAlternarModo(manifesto: TemaManifesto): boolean {
  return obterModosSuportados(manifesto).length > 1;
}

/** Mensagem exibida quando o tema fixa o modo; null se o tema suporta ambos. */
export function mensagemModoUnico(manifesto: TemaManifesto): string | null {
  const modos = obterModosSuportados(manifesto);
  if (modos.length > 1) return null;
  return modos[0] === 'dark'
    ? 'Este tema utiliza apenas o modo escuro'
    : 'Este tema utiliza apenas o modo claro';
}

export function coresDoModo(manifesto: TemaManifesto, modo: TemaLuminosidade): TemaCoresModo {
  return manifesto.cores[modo] ?? DEFAULT_THEME_MANIFEST.cores[modo]!;
}

const REGEX_HEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const REGEX_RGB_HSL = /^(rgba?|hsla?)\(\s*[0-9.%\s,/]+\)$/i;
const REGEX_GRADIENTE = /^(linear|radial)-gradient\((?!.*(?:url|expression|javascript))[^;{}]{1,280}\)$/i;
const REGEX_RAIO_ESPACO = /^[0-9]+(\.[0-9]+)?(px|rem|em)$/;
const REGEX_ID = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
const REGEX_VERSAO = /^[0-9]+\.[0-9]+(\.[0-9]+)?([a-z0-9.-]*)?$/i;

export function validarCorCss(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim();
  if (!limpo || limpo.length > 80) return null;
  if (REGEX_HEX.test(limpo) || REGEX_RGB_HSL.test(limpo)) return limpo;
  return null;
}

export function validarGradienteCss(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim();
  if (!limpo || limpo === 'none') return limpo || null;
  return REGEX_GRADIENTE.test(limpo) ? limpo : null;
}

export function validarSombraCss(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim();
  if (!limpo || limpo.length > 220) return null;
  if (/url\(|expression|javascript|;|[{}]/i.test(limpo)) return null;
  return limpo;
}

export function validarDimensaoCss(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim();
  return REGEX_RAIO_ESPACO.test(limpo) ? limpo : null;
}

export function validarUrlAsset(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim();
  if (!limpo || limpo.length > 600) return null;
  if (/^(javascript|vbscript|file):/i.test(limpo)) return null;
  if (limpo.startsWith('data:image/')) {
    return /^data:image\/(png|jpeg|jpg|webp|svg\+xml);/i.test(limpo) ? limpo : null;
  }
  if (limpo.startsWith('/')) {
    return limpo.includes('"') || limpo.includes("'") || limpo.includes(')') ? null : limpo;
  }
  try {
    const parsed = new URL(limpo);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (limpo.includes('"') || limpo.includes("'") || limpo.includes(')')) return null;
    return limpo;
  } catch {
    return null;
  }
}

function sanitizarObjetoCores(
  bruto: unknown,
  fallback: TemaCoresModo
): TemaCoresModo {
  const origem = bruto && typeof bruto === 'object' ? (bruto as Record<string, unknown>) : {};
  const cor = (chave: keyof TemaCoresModo) => validarCorCss(origem[chave]) ?? fallback[chave];

  return {
    primary: cor('primary')!,
    primaryDark: cor('primaryDark')!,
    secondary: cor('secondary')!,
    background: cor('background')!,
    surface: cor('surface')!,
    surfaceMuted: cor('surfaceMuted')!,
    text: cor('text')!,
    textMuted: cor('textMuted')!,
    border: cor('border')!,
    borderInput: cor('borderInput')!,
    success: cor('success')!,
    warning: cor('warning')!,
    error: cor('error')!,
    info: cor('info')!,
    focus: cor('focus')!,
    panel: cor('panel')!,
    onPrimary: cor('onPrimary')!,
    onSecondary: cor('onSecondary')!,
    onDanger: cor('onDanger')!,
    rankGold: cor('rankGold'),
    rankSilver: cor('rankSilver'),
    rankBronze: cor('rankBronze'),
    gradientBrand: validarGradienteCss(origem.gradientBrand) ?? fallback.gradientBrand,
    glow: validarSombraCss(origem.glow) ?? fallback.glow,
    surfaceGlass: validarCorCss(origem.surfaceGlass) ?? fallback.surfaceGlass,
    borderHighlight: validarCorCss(origem.borderHighlight) ?? fallback.borderHighlight,
    navActiveBg: validarGradienteCss(origem.navActiveBg) ?? validarCorCss(origem.navActiveBg) ?? fallback.navActiveBg,
    navActiveText: validarCorCss(origem.navActiveText) ?? fallback.navActiveText,
    navActiveGlow: validarSombraCss(origem.navActiveGlow) ?? fallback.navActiveGlow,
    badgePrimaryBg: cor('badgePrimaryBg'),
    badgePrimaryText: cor('badgePrimaryText'),
    badgeSuccessBg: cor('badgeSuccessBg'),
    badgeSuccessText: cor('badgeSuccessText'),
    badgeInfoBg: cor('badgeInfoBg'),
    badgeInfoText: cor('badgeInfoText'),
    badgeWarningBg: cor('badgeWarningBg'),
    badgeWarningText: cor('badgeWarningText'),
    badgeErrorBg: cor('badgeErrorBg'),
    badgeErrorText: cor('badgeErrorText'),
    badgeNeutralBg: cor('badgeNeutralBg'),
    badgeNeutralText: cor('badgeNeutralText'),
  };
}

function sanitizarAssets(bruto: unknown): TemaAssets {
  if (!bruto || typeof bruto !== 'object') return {};
  const a = bruto as Record<string, unknown>;
  return {
    wallpaper: validarUrlAsset(a.wallpaper),
    wallpaperLight: validarUrlAsset(a.wallpaperLight),
    rankingBackground: validarUrlAsset(a.rankingBackground),
    rankingBackgroundLight: validarUrlAsset(a.rankingBackgroundLight),
    loginBackground: validarUrlAsset(a.loginBackground),
    loginBackgroundLight: validarUrlAsset(a.loginBackgroundLight),
    avatarFrame: validarUrlAsset(a.avatarFrame),
    rankingFrame: validarUrlAsset(a.rankingFrame),
    previewImage: validarUrlAsset(a.previewImage),
  };
}

function sanitizarFonte(valor: unknown): string | undefined {
  if (typeof valor !== 'string') return undefined;
  const limpo = valor.trim();
  if (!limpo || limpo.length > 180) return undefined;
  if (/[;{}<>\\]|url\(|javascript/i.test(limpo)) return undefined;
  return limpo;
}

export interface ResultadoValidacaoManifesto {
  valido: boolean;
  manifesto: TemaManifesto;
  avisos: string[];
}

export function validarManifestoTema(bruto: unknown): ResultadoValidacaoManifesto {
  const avisos: string[] = [];

  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) {
    return {
      valido: false,
      manifesto: DEFAULT_THEME_MANIFEST,
      avisos: ['Manifesto ausente ou em formato inválido.'],
    };
  }

  const obj = bruto as Record<string, unknown>;
  const idBruto = typeof obj.id === 'string' ? obj.id.trim() : '';
  const nomeBruto = typeof obj.nome === 'string' ? obj.nome.trim() : '';
  const versaoBruta = typeof obj.versao === 'string' ? obj.versao.trim() : '';

  if (!idBruto || !REGEX_ID.test(idBruto)) {
    return {
      valido: false,
      manifesto: DEFAULT_THEME_MANIFEST,
      avisos: ['ID de tema inválido ou ausente.'],
    };
  }

  if (!nomeBruto || nomeBruto.length > 80) {
    return {
      valido: false,
      manifesto: DEFAULT_THEME_MANIFEST,
      avisos: ['Nome de tema inválido ou ausente.'],
    };
  }

  const versao = versaoBruta && REGEX_VERSAO.test(versaoBruta) ? versaoBruta : '1.0.0';
  if (versaoBruta && !REGEX_VERSAO.test(versaoBruta)) {
    avisos.push('Versão fora do padrão semver; aplicado fallback 1.0.0.');
  }

  const skinBruta = typeof obj.skin === 'string'
    ? obj.skin.trim().toLowerCase()
    : typeof obj.variante === 'string'
      ? obj.variante.trim().toLowerCase()
      : 'default';
  const skin: TemaSkin = SKINS_VALIDAS.includes(skinBruta as TemaSkin)
    ? (skinBruta as TemaSkin)
    : 'default';
  if (!SKINS_VALIDAS.includes(skinBruta as TemaSkin)) {
    avisos.push(`Skin desconhecida "${skinBruta}"; aplicado fallback default.`);
  }

  const coresObj = obj.cores && typeof obj.cores === 'object'
    ? (obj.cores as Record<string, unknown>)
    : null;

  if (!coresObj) {
    avisos.push('Bloco "cores" ausente; aplicadas cores padrão com fallback.');
  }

  // Aceita tanto cores.{light,dark} quanto cores planas (fallback para ambos modos)
  const coresLightBruto = coresObj && 'light' in coresObj ? coresObj.light : coresObj;
  const coresDarkBruto = coresObj && 'dark' in coresObj ? coresObj.dark : coresObj;

  const modos = normalizarModos(obj.modos);

  const layoutBruto = typeof obj.layoutVariante === 'string' ? obj.layoutVariante.trim() : 'padrao';
  const layoutVariante = (LAYOUTS_VALIDOS as readonly string[]).includes(layoutBruto)
    ? (layoutBruto as TemaManifesto['layoutVariante'])
    : 'padrao';

  const tipoObj = obj.tipografia && typeof obj.tipografia === 'object'
    ? (obj.tipografia as Record<string, unknown>)
    : undefined;
  const raiosObj = obj.raios && typeof obj.raios === 'object'
    ? (obj.raios as Record<string, unknown>)
    : undefined;
  const sombrasObj = obj.sombras && typeof obj.sombras === 'object'
    ? (obj.sombras as Record<string, unknown>)
    : undefined;
  const espacosObj = obj.espacamentos && typeof obj.espacamentos === 'object'
    ? (obj.espacamentos as Record<string, unknown>)
    : undefined;

  const manifesto: TemaManifesto = {
    id: idBruto.toLowerCase(),
    nome: nomeBruto,
    versao,
    descricao: typeof obj.descricao === 'string' ? obj.descricao.trim().slice(0, 260) : undefined,
    skin,
    layoutVariante,
    modos,
    cores: {
      // Só processa paletas dos modos suportados: um tema escuro não ganha versão clara genérica.
      ...(modos.includes('light')
        ? { light: sanitizarObjetoCores(coresLightBruto, coresDoModo(DEFAULT_THEME_MANIFEST, 'light')) }
        : {}),
      ...(modos.includes('dark')
        ? { dark: sanitizarObjetoCores(coresDarkBruto, coresDoModo(DEFAULT_THEME_MANIFEST, 'dark')) }
        : {}),
    },
    tipografia: {
      fontFamily: sanitizarFonte(tipoObj?.fontFamily) ?? DEFAULT_THEME_MANIFEST.tipografia?.fontFamily,
      displayWeight:
        typeof tipoObj?.displayWeight === 'number' && tipoObj.displayWeight >= 400 && tipoObj.displayWeight <= 900
          ? tipoObj.displayWeight
          : DEFAULT_THEME_MANIFEST.tipografia?.displayWeight,
      headingTracking:
        typeof tipoObj?.headingTracking === 'string' && /^-?[0-9.]+em$/.test(tipoObj.headingTracking.trim())
          ? tipoObj.headingTracking.trim()
          : DEFAULT_THEME_MANIFEST.tipografia?.headingTracking,
    },
    raios: {
      sm: validarDimensaoCss(raiosObj?.sm) ?? DEFAULT_THEME_MANIFEST.raios?.sm,
      md: validarDimensaoCss(raiosObj?.md) ?? DEFAULT_THEME_MANIFEST.raios?.md,
      lg: validarDimensaoCss(raiosObj?.lg) ?? DEFAULT_THEME_MANIFEST.raios?.lg,
    },
    sombras: {
      light: {
        sm: validarSombraCss((sombrasObj?.light as Record<string, unknown> | undefined)?.sm) ?? DEFAULT_THEME_MANIFEST.sombras?.light?.sm,
        md: validarSombraCss((sombrasObj?.light as Record<string, unknown> | undefined)?.md) ?? DEFAULT_THEME_MANIFEST.sombras?.light?.md,
        lg: validarSombraCss((sombrasObj?.light as Record<string, unknown> | undefined)?.lg) ?? DEFAULT_THEME_MANIFEST.sombras?.light?.lg,
      },
      dark: {
        sm: validarSombraCss((sombrasObj?.dark as Record<string, unknown> | undefined)?.sm) ?? DEFAULT_THEME_MANIFEST.sombras?.dark?.sm,
        md: validarSombraCss((sombrasObj?.dark as Record<string, unknown> | undefined)?.md) ?? DEFAULT_THEME_MANIFEST.sombras?.dark?.md,
        lg: validarSombraCss((sombrasObj?.dark as Record<string, unknown> | undefined)?.lg) ?? DEFAULT_THEME_MANIFEST.sombras?.dark?.lg,
      },
    },
    espacamentos: {
      sm: validarDimensaoCss(espacosObj?.sm) ?? DEFAULT_THEME_MANIFEST.espacamentos?.sm,
      md: validarDimensaoCss(espacosObj?.md) ?? DEFAULT_THEME_MANIFEST.espacamentos?.md,
      lg: validarDimensaoCss(espacosObj?.lg) ?? DEFAULT_THEME_MANIFEST.espacamentos?.lg,
    },
    assets: sanitizarAssets(obj.assets),
  };

  return { valido: true, manifesto, avisos };
}

function envolverUrlCss(url: string | null | undefined): string {
  if (!url) return 'none';
  const seguro = validarUrlAsset(url);
  if (!seguro) return 'none';
  return `url("${seguro}")`;
}

export function resolverAssetPorModo(
  assets: TemaAssets | undefined,
  chave: 'wallpaper' | 'rankingBackground' | 'loginBackground',
  modo: TemaLuminosidade
): string | null {
  if (!assets) return null;
  if (modo === 'light') {
    const especifico =
      chave === 'wallpaper'
        ? assets.wallpaperLight
        : chave === 'rankingBackground'
          ? assets.rankingBackgroundLight
          : assets.loginBackgroundLight;
    if (especifico) return especifico;
  }
  return assets[chave] ?? null;
}

export function gerarTokensCssDoManifesto(
  manifesto: TemaManifesto,
  modoSolicitado: TemaLuminosidade
): Record<string, string> {
  // Nunca gera tokens nem assets de um modo que o tema não suporta.
  const modo = resolverModoEfetivo(modoSolicitado, manifesto);
  const c = coresDoModo(manifesto, modo);
  const padrao = coresDoModo(DEFAULT_THEME_MANIFEST, modo);
  const s = manifesto.sombras?.[modo];
  const wallpaper = resolverAssetPorModo(manifesto.assets, 'wallpaper', modo);
  const rankingBg = resolverAssetPorModo(manifesto.assets, 'rankingBackground', modo);
  const loginBg = resolverAssetPorModo(manifesto.assets, 'loginBackground', modo);

  const tokens: Record<string, string> = {
    '--color-primary': c.primary,
    '--color-primary-dark': c.primaryDark,
    '--color-secondary': c.secondary,
    '--color-bg': c.background,
    '--color-surface': c.surface,
    '--color-surface-muted': c.surfaceMuted,
    '--color-text': c.text,
    '--color-text-muted': c.textMuted,
    '--color-border': c.border,
    '--color-border-input': c.borderInput,
    '--color-success': c.success,
    '--color-warning': c.warning,
    '--color-error': c.error,
    '--color-info': c.info,
    '--color-focus': c.focus,
    '--color-panel': c.panel,
    '--color-on-primary': c.onPrimary,
    '--color-on-secondary': c.onSecondary,
    '--color-on-danger': c.onDanger,
    '--color-rank-gold': c.rankGold ?? padrao.rankGold!,
    '--color-rank-silver': c.rankSilver ?? padrao.rankSilver!,
    '--color-rank-bronze': c.rankBronze ?? padrao.rankBronze!,
    '--gradient-brand': c.gradientBrand ?? padrao.gradientBrand!,
    '--theme-glow': c.glow ?? 'none',
    '--theme-surface-glass': c.surfaceGlass ?? c.surface,
    '--theme-border-highlight': c.borderHighlight ?? c.border,
    '--theme-nav-active-bg': c.navActiveBg ?? c.badgePrimaryBg ?? c.surfaceMuted,
    '--theme-nav-active-text': c.navActiveText ?? c.badgePrimaryText ?? c.primary,
    '--theme-nav-active-glow': c.navActiveGlow ?? 'none',
    '--badge-primary-bg': c.badgePrimaryBg ?? c.surfaceMuted,
    '--badge-primary-text': c.badgePrimaryText ?? c.primary,
    '--badge-success-bg': c.badgeSuccessBg ?? c.surfaceMuted,
    '--badge-success-text': c.badgeSuccessText ?? c.success,
    '--badge-info-bg': c.badgeInfoBg ?? c.surfaceMuted,
    '--badge-info-text': c.badgeInfoText ?? c.info,
    '--badge-warning-bg': c.badgeWarningBg ?? c.surfaceMuted,
    '--badge-warning-text': c.badgeWarningText ?? c.warning,
    '--badge-error-bg': c.badgeErrorBg ?? c.surfaceMuted,
    '--badge-error-text': c.badgeErrorText ?? c.error,
    '--badge-neutral-bg': c.badgeNeutralBg ?? c.surfaceMuted,
    '--badge-neutral-text': c.badgeNeutralText ?? c.textMuted,
    '--radius-sm': manifesto.raios?.sm ?? '4px',
    '--radius-md': manifesto.raios?.md ?? '8px',
    '--radius-lg': manifesto.raios?.lg ?? '16px',
    '--space-sm': manifesto.espacamentos?.sm ?? '1rem',
    '--space-md': manifesto.espacamentos?.md ?? '1.5rem',
    '--space-lg': manifesto.espacamentos?.lg ?? '2rem',
    '--shadow-sm': s?.sm ?? 'none',
    '--shadow-md': s?.md ?? 'none',
    '--shadow-lg': s?.lg ?? '0 12px 32px rgba(0, 0, 0, 0.35)',
    '--theme-wallpaper': envolverUrlCss(wallpaper),
    '--theme-ranking-bg': envolverUrlCss(rankingBg),
    '--theme-login-bg': envolverUrlCss(loginBg),
    '--theme-avatar-frame': envolverUrlCss(manifesto.assets?.avatarFrame),
    '--theme-ranking-frame': envolverUrlCss(manifesto.assets?.rankingFrame),
  };

  if (manifesto.tipografia?.fontFamily) {
    tokens['--font-family'] = manifesto.tipografia.fontFamily;
  }

  return tokens;
}

export const CHAVES_TOKENS_GERENCIADOS = Object.keys(
  gerarTokensCssDoManifesto(DEFAULT_THEME_MANIFEST, 'light')
);

export function resolverTemaEfetivo(
  manifestoAtivo: TemaManifesto | null,
  manifestoPreview: TemaManifesto | null
): TemaManifesto {
  if (manifestoPreview) return manifestoPreview;
  if (manifestoAtivo) return manifestoAtivo;
  return DEFAULT_THEME_MANIFEST;
}

export function podeAtivarTema(
  temaId: string | null | undefined,
  idsAdquiridos: Iterable<string>
): boolean {
  if (typeof temaId !== 'string') return false;
  const alvo = temaId.trim().toLowerCase();
  if (!alvo) return false;
  if (alvo === CHAVE_TEMA_PADRAO) return true;
  for (const id of idsAdquiridos) {
    if (typeof id === 'string' && id.trim().toLowerCase() === alvo) return true;
  }
  return false;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function lerManifestoCache(
  storage: StorageLike | null,
  temaId: string,
  agora = Date.now(),
  ttlMs = CACHE_TTL_MS
): TemaManifesto | null {
  if (!storage || !temaId) return null;
  try {
    const raw = storage.getItem(`${PREFIXO_CACHE_MANIFESTO}${temaId.toLowerCase()}`);
    if (!raw) return null;
    const entrada = JSON.parse(raw) as EntradaCacheManifesto;
    if (!entrada || typeof entrada.salvoEm !== 'number') return null;
    if (agora - entrada.salvoEm > ttlMs) {
      storage.removeItem(`${PREFIXO_CACHE_MANIFESTO}${temaId.toLowerCase()}`);
      return null;
    }
    const validado = validarManifestoTema(entrada.manifesto);
    return validado.valido ? validado.manifesto : null;
  } catch {
    return null;
  }
}

export function gravarManifestoCache(
  storage: StorageLike | null,
  temaId: string,
  manifesto: TemaManifesto,
  agora = Date.now()
): void {
  if (!storage || !temaId) return;
  try {
    const entrada: EntradaCacheManifesto = { manifesto, salvoEm: agora };
    storage.setItem(`${PREFIXO_CACHE_MANIFESTO}${temaId.toLowerCase()}`, JSON.stringify(entrada));
  } catch {
    // Ignora cota cheia / modo privado
  }
}

export function limparCacheManifesto(storage: StorageLike | null, temaId?: string): void {
  if (!storage) return;
  try {
    if (temaId) {
      storage.removeItem(`${PREFIXO_CACHE_MANIFESTO}${temaId.toLowerCase()}`);
    }
  } catch {
    // Ignora falha de storage
  }
}

export function salvarTemaAtivoCache(
  storage: StorageLike | null,
  usuarioId: string,
  temaId: string | null
): void {
  if (!storage || !usuarioId) return;
  try {
    if (temaId && temaId !== CHAVE_TEMA_PADRAO) {
      storage.setItem(`${PREFIXO_TEMA_ATIVO_CACHE}${usuarioId}`, temaId.toLowerCase());
    } else {
      storage.removeItem(`${PREFIXO_TEMA_ATIVO_CACHE}${usuarioId}`);
    }
  } catch {
    // Ignora falha de storage
  }
}

export function lerTemaAtivoCache(storage: StorageLike | null, usuarioId: string): string | null {
  if (!storage || !usuarioId) return null;
  try {
    const val = storage.getItem(`${PREFIXO_TEMA_ATIVO_CACHE}${usuarioId}`);
    return val ? val.trim().toLowerCase() : null;
  } catch {
    return null;
  }
}
