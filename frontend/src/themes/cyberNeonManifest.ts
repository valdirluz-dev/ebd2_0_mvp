import avatarFrameImg from '../assets/images/cyber_neon_avatar_frame_1798824774104.jpg';
import loginBgImg from '../assets/images/cyber_neon_login_bg_1798824775928.jpg';
import previewImg from '../assets/images/cyber_neon_preview_1798824774987.jpg';
import rankingBgImg from '../assets/images/cyber_neon_ranking_bg_1798824772300.jpg';
import wallpaperImg from '../assets/images/cyber_neon_wallpaper_1798824772639.jpg';
import type { TemaManifesto } from './types';

export const CYBER_NEON_ID = 'cyber_neon';

export const CYBER_NEON_ASSETS = {
  wallpaper: wallpaperImg,
  rankingBackground: rankingBgImg,
  loginBackground: loginBgImg,
  avatarFrame: avatarFrameImg,
  previewImage: previewImg,
} as const;

export const CYBER_NEON_MANIFEST: TemaManifesto = {
  id: CYBER_NEON_ID,
  nome: 'Cyber Neon',
  versao: '1.0.0',
  descricao:
    'Identidade futurista em roxo elétrico e ciano neon, com superfícies obsidiana no escuro, lavanda luminosa no claro, moldura circular de avatar, arena de ranking e tela de login personalizada.',
  modos: ['light', 'dark'],
  skin: 'cyber',
  layoutVariante: 'angular',
  cores: {
    light: {
      primary: '#6D28D9',
      primaryDark: '#5B21B6',
      secondary: '#0E7490',
      background: '#F4F1FC',
      surface: '#FFFFFF',
      surfaceMuted: '#EAE3FA',
      text: '#1B1130',
      textMuted: '#584B78',
      border: '#C9B8F2',
      borderInput: '#8B74C9',
      success: '#047857',
      warning: '#9A5800',
      error: '#BE123C',
      info: '#0E7490',
      focus: '#7C3AED',
      panel: '#241145',
      onPrimary: '#FFFFFF',
      onSecondary: '#FFFFFF',
      onDanger: '#FFFFFF',
      rankGold: '#B45309',
      rankSilver: '#64748B',
      rankBronze: '#C2410C',
      gradientBrand: 'linear-gradient(135deg, #6D28D9 0%, #9333EA 55%, #0891B2 100%)',
      glow: '0 0 0 1px rgba(124, 58, 237, 0.32), 0 8px 24px rgba(109, 40, 217, 0.16)',
      badgePrimaryBg: '#EDE5FF',
      badgePrimaryText: '#5B21B6',
      badgeSuccessBg: '#DCFCE7',
      badgeSuccessText: '#065F46',
      badgeInfoBg: '#E0F2FE',
      badgeInfoText: '#0E7490',
      badgeWarningBg: '#FEF3C7',
      badgeWarningText: '#92400E',
      badgeErrorBg: '#FFE4E6',
      badgeErrorText: '#9F1239',
      badgeNeutralBg: '#EAE3FA',
      badgeNeutralText: '#584B78',
    },
    dark: {
      primary: '#A855F7',
      primaryDark: '#C084FC',
      secondary: '#22D3EE',
      background: '#080512',
      surface: '#120C24',
      surfaceMuted: '#1D1438',
      text: '#F5F1FF',
      textMuted: '#B8AED4',
      border: '#382666',
      borderInput: '#6E4EC2',
      success: '#34D399',
      warning: '#FBBF24',
      error: '#FB7185',
      info: '#38BDF8',
      focus: '#22D3EE',
      panel: '#190F33',
      onPrimary: '#0B0618',
      onSecondary: '#07131B',
      onDanger: '#16050A',
      rankGold: '#FACC15',
      rankSilver: '#C4D0E0',
      rankBronze: '#FB923C',
      gradientBrand: 'linear-gradient(135deg, #7C3AED 0%, #A855F7 52%, #06B6D4 100%)',
      glow: '0 0 0 1px rgba(168, 85, 247, 0.45), 0 0 24px rgba(139, 92, 246, 0.24)',
      badgePrimaryBg: 'rgba(139, 92, 246, 0.22)',
      badgePrimaryText: '#DEC9FF',
      badgeSuccessBg: 'rgba(52, 211, 153, 0.18)',
      badgeSuccessText: '#86EFAC',
      badgeInfoBg: 'rgba(34, 211, 238, 0.18)',
      badgeInfoText: '#7DD3FC',
      badgeWarningBg: 'rgba(251, 191, 36, 0.18)',
      badgeWarningText: '#FDE68A',
      badgeErrorBg: 'rgba(251, 113, 133, 0.2)',
      badgeErrorText: '#FECDD3',
      badgeNeutralBg: '#1D1438',
      badgeNeutralText: '#C5BAE0',
    },
  },
  tipografia: {
    fontFamily: '"Montserrat", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
    displayWeight: 700,
    headingTracking: '0.01em',
  },
  raios: {
    sm: '3px',
    md: '6px',
    lg: '14px',
  },
  sombras: {
    light: {
      sm: '0 2px 8px rgba(109, 40, 217, 0.10)',
      md: '0 8px 24px rgba(109, 40, 217, 0.16)',
      lg: '0 18px 42px rgba(76, 29, 149, 0.22)',
    },
    dark: {
      sm: '0 0 10px rgba(139, 92, 246, 0.18)',
      md: '0 8px 28px rgba(9, 4, 20, 0.65), 0 0 18px rgba(139, 92, 246, 0.16)',
      lg: '0 18px 50px rgba(4, 2, 12, 0.85), 0 0 28px rgba(168, 85, 247, 0.22)',
    },
  },
  espacamentos: {
    sm: '1rem',
    md: '1.5rem',
    lg: '2rem',
  },
  assets: {
    wallpaper: CYBER_NEON_ASSETS.wallpaper,
    rankingBackground: CYBER_NEON_ASSETS.rankingBackground,
    loginBackground: CYBER_NEON_ASSETS.loginBackground,
    avatarFrame: CYBER_NEON_ASSETS.avatarFrame,
    previewImage: CYBER_NEON_ASSETS.previewImage,
  },
};

/**
 * Permite enriquecer assets ausentes de manifestos vindos da API para o kit oficial Cyber Neon,
 * sem alterar propriedade, preço ou regras de compra.
 */
export function hidratarAssetsKitConhecido(manifesto: TemaManifesto): TemaManifesto {
  if (manifesto.id !== CYBER_NEON_ID && manifesto.skin !== 'cyber') {
    return manifesto;
  }
  return {
    ...manifesto,
    assets: {
      wallpaper: manifesto.assets?.wallpaper ?? CYBER_NEON_ASSETS.wallpaper,
      wallpaperLight: manifesto.assets?.wallpaperLight ?? null,
      rankingBackground: manifesto.assets?.rankingBackground ?? CYBER_NEON_ASSETS.rankingBackground,
      rankingBackgroundLight: manifesto.assets?.rankingBackgroundLight ?? null,
      loginBackground: manifesto.assets?.loginBackground ?? CYBER_NEON_ASSETS.loginBackground,
      loginBackgroundLight: manifesto.assets?.loginBackgroundLight ?? null,
      avatarFrame: manifesto.assets?.avatarFrame ?? CYBER_NEON_ASSETS.avatarFrame,
      rankingFrame: manifesto.assets?.rankingFrame ?? null,
      previewImage: manifesto.assets?.previewImage ?? CYBER_NEON_ASSETS.previewImage,
    },
  };
}
