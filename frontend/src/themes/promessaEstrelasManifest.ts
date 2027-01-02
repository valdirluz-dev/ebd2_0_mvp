import { caminhoAssetTema } from './manifesto';
import type { AssetSlotSpec, TemaManifesto } from './types';

export const PROMESSA_ESTRELAS_ID = 'promessa_estrelas';

/**
 * UI Kit "Promessa das Estrelas": tema exclusivamente escuro (universo noturno, galáxias e estrelas).
 * Não existem nem devem ser criados assets do modo claro.
 * Assets finais: public/assets/themes/promessa_estrelas/ (diretório = chave do tema).
 */
export const PROMESSA_ESTRELAS_ASSET_SLOTS: readonly AssetSlotSpec[] = [
  {
    chave: 'wallpaper',
    rotulo: 'Fundo principal (escuro)',
    caminhoEsperado: caminhoAssetTema(PROMESSA_ESTRELAS_ID, 'wallpaper-dark.webp'),
    proporcao: '16:9',
    status: 'pronto',
    observacao: 'Nebulosa profunda com centro calmo para leitura dos cards.',
  },
  {
    chave: 'loginBackground',
    rotulo: 'Fundo de login (escuro)',
    caminhoEsperado: caminhoAssetTema(PROMESSA_ESTRELAS_ID, 'login-bg-dark.webp'),
    proporcao: '16:9',
    status: 'pronto',
    observacao: 'Céu estrelado e arco de nebulosa com área central limpa para o formulário.',
  },
  {
    chave: 'rankingBackground',
    rotulo: 'Fundo do ranking (escuro)',
    caminhoEsperado: caminhoAssetTema(PROMESSA_ESTRELAS_ID, 'ranking-bg-dark.webp'),
    proporcao: '16:9',
    status: 'pronto',
    observacao: 'Cenário cósmico com constelações sutis atrás da classificação.',
  },
  {
    chave: 'avatarFrame',
    rotulo: 'Moldura de avatar',
    caminhoEsperado: caminhoAssetTema(PROMESSA_ESTRELAS_ID, 'avatar-frame.png'),
    proporcao: '1:1 (PNG transparente)',
    status: 'pronto',
    observacao: 'Anel orbital dourado/azul com estrelas e miolo transparente (recorte 1:1 centralizado).',
  },
  {
    chave: 'rankingFrame',
    rotulo: 'Ornamento de ranking (pódio)',
    caminhoEsperado: caminhoAssetTema(PROMESSA_ESTRELAS_ID, 'ranking-frame.png'),
    proporcao: 'PNG transparente (~2:1)',
    status: 'pronto',
    observacao: 'Moldura ornamental estelar (origem raster ranking_frame.png) para 1º, 2º e 3º lugares.',
  },
  {
    chave: 'previewImage',
    rotulo: 'Capa da loja',
    caminhoEsperado: caminhoAssetTema(PROMESSA_ESTRELAS_ID, 'preview.webp'),
    proporcao: '16:9',
    status: 'pronto',
    observacao: 'Arte promocional do tema Promessa das Estrelas sem texto embutido.',
  },
];

export const PROMESSA_ESTRELAS_MANIFEST: TemaManifesto = {
  id: PROMESSA_ESTRELAS_ID,
  nome: 'Promessa das Estrelas',
  versao: '1.0.0',
  descricao:
    'Identidade galáctica inspirada na promessa das estrelas: vidro fosco cósmico, tons de violeta, azul profundo e brilho estelar em uma noite nebular. Disponível apenas no modo escuro.',
  modos: ['dark'],
  skin: 'galaxy',
  layoutVariante: 'padrao',
  cores: {
    dark: {
      primary: '#A855F7',
      primaryDark: '#C084FC',
      secondary: '#38BDF8',
      background: '#05040E',
      surface: '#110C26',
      surfaceMuted: '#1B143B',
      text: '#F6F3FF',
      textMuted: '#B8B0DC',
      border: '#322663',
      borderInput: '#624DA8',
      success: '#34D399',
      warning: '#FBBF24',
      error: '#FB7185',
      info: '#60A5FA',
      focus: '#38BDF8',
      panel: '#181036',
      onPrimary: '#0A0518',
      onSecondary: '#06121F',
      onDanger: '#18050C',
      rankGold: '#FACC15',
      rankSilver: '#CBD5E1',
      rankBronze: '#FB923C',
      gradientBrand: 'linear-gradient(135deg, #6D28D9 0%, #A855F7 48%, #38BDF8 100%)',
      glow: '0 0 0 1px rgba(168, 85, 247, 0.38), 0 0 28px rgba(139, 92, 246, 0.24)',
      surfaceGlass: 'rgba(19, 14, 42, 0.72)',
      borderHighlight: 'rgba(216, 180, 254, 0.22)',
      navActiveBg: 'linear-gradient(135deg, #7C3AED 0%, #A855F7 55%, #C026D3 100%)',
      navActiveText: '#FFFFFF',
      navActiveGlow: '0 0 22px rgba(168, 85, 247, 0.58), inset 0 1px 0 rgba(255, 255, 255, 0.32)',
      badgePrimaryBg: 'rgba(139, 92, 246, 0.22)',
      badgePrimaryText: '#E9D5FF',
      badgeSuccessBg: 'rgba(52, 211, 153, 0.16)',
      badgeSuccessText: '#86EFAC',
      badgeInfoBg: 'rgba(56, 189, 248, 0.16)',
      badgeInfoText: '#BAE6FD',
      badgeWarningBg: 'rgba(251, 191, 36, 0.16)',
      badgeWarningText: '#FDE68A',
      badgeErrorBg: 'rgba(251, 113, 133, 0.18)',
      badgeErrorText: '#FECDD3',
      badgeNeutralBg: 'rgba(27, 20, 59, 0.85)',
      badgeNeutralText: '#C9C0EC',
    },
  },
  tipografia: {
    fontFamily: '"Montserrat", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
    displayWeight: 700,
    headingTracking: '-0.01em',
  },
  raios: {
    sm: '6px',
    md: '12px',
    lg: '20px',
  },
  sombras: {
    dark: {
      sm: '0 2px 14px rgba(4, 2, 14, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
      md: '0 10px 30px rgba(4, 2, 14, 0.65), 0 0 20px rgba(124, 58, 237, 0.14)',
      lg: '0 22px 58px rgba(2, 1, 10, 0.85), 0 0 32px rgba(168, 85, 247, 0.22)',
    },
  },
  espacamentos: {
    sm: '1rem',
    md: '1.5rem',
    lg: '2rem',
  },
  assets: {
    // Somente o modo escuro possui artes (public/assets/themes/promessa_estrelas/).
    // Caso algum arquivo falhe ao carregar, os componentes fazem fallback para CSS/SVG.
    wallpaper: caminhoAssetTema(PROMESSA_ESTRELAS_ID, 'wallpaper-dark.webp'),
    rankingBackground: caminhoAssetTema(PROMESSA_ESTRELAS_ID, 'ranking-bg-dark.webp'),
    loginBackground: caminhoAssetTema(PROMESSA_ESTRELAS_ID, 'login-bg-dark.webp'),
    avatarFrame: caminhoAssetTema(PROMESSA_ESTRELAS_ID, 'avatar-frame.png'),
    rankingFrame: caminhoAssetTema(PROMESSA_ESTRELAS_ID, 'ranking-frame.png'),
    previewImage: caminhoAssetTema(PROMESSA_ESTRELAS_ID, 'preview.webp'),
  },
};
