export type TemaLuminosidade = 'light' | 'dark';

export type TemaSkin = 'default' | 'cyber' | 'galaxy' | 'medieval' | 'minimal';

export interface AssetSlotSpec {
  chave:
    | 'wallpaper'
    | 'wallpaperLight'
    | 'loginBackground'
    | 'loginBackgroundLight'
    | 'rankingBackground'
    | 'rankingBackgroundLight'
    | 'avatarFrame'
    | 'rankingFrame'
    | 'previewImage';
  rotulo: string;
  caminhoEsperado: string;
  proporcao: string;
  status: 'pronto' | 'pendente';
  observacao?: string;
}

export interface TemaCoresModo {
  primary: string;
  primaryDark: string;
  secondary: string;
  background: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  textMuted: string;
  border: string;
  borderInput: string;
  success: string;
  warning: string;
  error: string;
  info: string;
  focus: string;
  panel: string;
  onPrimary: string;
  onSecondary: string;
  onDanger: string;
  rankGold?: string;
  rankSilver?: string;
  rankBronze?: string;
  gradientBrand?: string;
  glow?: string;
  surfaceGlass?: string;
  borderHighlight?: string;
  navActiveBg?: string;
  navActiveText?: string;
  navActiveGlow?: string;
  badgePrimaryBg?: string;
  badgePrimaryText?: string;
  badgeSuccessBg?: string;
  badgeSuccessText?: string;
  badgeInfoBg?: string;
  badgeInfoText?: string;
  badgeWarningBg?: string;
  badgeWarningText?: string;
  badgeErrorBg?: string;
  badgeErrorText?: string;
  badgeNeutralBg?: string;
  badgeNeutralText?: string;
}

export interface TemaTipografia {
  fontFamily?: string;
  displayWeight?: number;
  headingTracking?: string;
}

export interface TemaRaios {
  sm?: string;
  md?: string;
  lg?: string;
}

export interface TemaSombras {
  sm?: string;
  md?: string;
  lg?: string;
}

export interface TemaEspacamentos {
  sm?: string;
  md?: string;
  lg?: string;
}

export interface TemaAssets {
  wallpaper?: string | null;
  wallpaperLight?: string | null;
  rankingBackground?: string | null;
  rankingBackgroundLight?: string | null;
  loginBackground?: string | null;
  loginBackgroundLight?: string | null;
  avatarFrame?: string | null;
  rankingFrame?: string | null;
  previewImage?: string | null;
}

export interface TemaManifesto {
  /** Chave técnica do tema (mesmo valor de `chave` na API). */
  id: string;
  nome: string;
  versao: string;
  descricao?: string;
  /**
   * Modos de aparência suportados. Ausente equivale a ['light', 'dark'].
   * Temas de um único modo nunca carregam assets nem tokens do modo não suportado.
   */
  modos?: readonly TemaLuminosidade[];
  skin: TemaSkin;
  layoutVariante?: 'padrao' | 'compacto' | 'angular';
  cores: {
    light?: TemaCoresModo;
    dark?: TemaCoresModo;
  };
  tipografia?: TemaTipografia;
  raios?: TemaRaios;
  sombras?: {
    light?: TemaSombras;
    dark?: TemaSombras;
  };
  espacamentos?: TemaEspacamentos;
  assets?: TemaAssets;
}

export interface TemaResumo {
  /** Identificador comercial (UUID do produto). */
  id: string;
  /** Identificador técnico usado para resolver o tema no registry local. */
  chave?: string;
  codigo?: string;
  nome: string;
  descricao: string;
  precoDracmas: number;
  skin?: TemaSkin;
  versao?: string;
  previewUrl?: string | null;
  previewImage?: string | null;
  destaque?: boolean;
  ativo?: boolean;
  adquirido?: boolean;
  emUso?: boolean;
  telasDemo?: string[];
}

export interface TemaDetalhe extends TemaResumo {
  manifestUrl?: string | null;
  manifesto?: Partial<TemaManifesto> | null;
  recursos?: string[];
}

export interface MeuTemaItem {
  temaId: string;
  chave?: string;
  nome: string;
  descricao?: string;
  skin?: TemaSkin;
  versao?: string;
  previewUrl?: string | null;
  adquiridoEm?: string | null;
  ativo?: boolean;
}

export interface TemaAtivoResposta {
  temaId: string | null;
  chave?: string | null;
  nome?: string | null;
  skin?: TemaSkin | null;
  versao?: string | null;
  manifestUrl?: string | null;
  manifesto?: unknown;
}

export interface CompraTemaResposta {
  temaId: string;
  nome?: string;
  saldoApos?: number;
  adquiridoEm?: string;
  mensagem?: string;
}

export interface EntradaCacheManifesto {
  manifesto: TemaManifesto;
  salvoEm: number;
}
