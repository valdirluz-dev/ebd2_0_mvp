import type { TemaSkin } from './types';

export interface DadosVisualPublicoEntrada {
  temaAtivoId?: string | null;
  temaAtivoSkin?: TemaSkin | string | null;
  avatarFrameUrl?: string | null;
  rankingBannerUrl?: string | null;
  perfilBannerUrl?: string | null;
  backgroundUrl?: string | null;
  inativo?: boolean;
}

export interface VisualPublicoResolvido {
  skinEfetiva: TemaSkin | null;
  avatarFrameUrl: string | null;
  usarMolduraCosmica: boolean;
  rankingBannerUrl: string | null;
  usarBannerGalaxiaRanking: boolean;
  perfilBannerUrl: string | null;
  usarBannerGalaxiaPerfil: boolean;
  temBannerRanking: boolean;
}

const SKINS_VALIDAS: ReadonlySet<TemaSkin> = new Set([
  'default',
  'cyber',
  'galaxy',
  'medieval',
  'minimal',
]);

function limparUrl(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim();
  return limpo.length > 0 ? limpo : null;
}

export function normalizarSkinPublica(
  skinBruta: unknown,
  temaIdBruto?: unknown
): TemaSkin | null {
  if (typeof skinBruta === 'string') {
    const norm = skinBruta.trim().toLowerCase() as TemaSkin;
    if (SKINS_VALIDAS.has(norm) && norm !== 'default') {
      return norm;
    }
  }
  if (typeof temaIdBruto === 'string') {
    const id = temaIdBruto.trim().toLowerCase();
    if (id.includes('promessa') || id.includes('estrela') || id.includes('galax')) {
      return 'galaxy';
    }
    if (id.includes('cyber') || id.includes('neon')) {
      return 'cyber';
    }
    if (id.includes('medieval')) {
      return 'medieval';
    }
    if (id.includes('minimal')) {
      return 'minimal';
    }
  }
  return null;
}

/**
 * Resolve a identidade visual pública (borda de avatar + banner de ranking/perfil)
 * de qualquer aluno, permitindo que outros usuários vejam os cosméticos do tema ativo
 * do colega independentemente do tema que o visualizador esteja usando.
 */
export function resolverVisualPublicoParticipante(
  dados: DadosVisualPublicoEntrada,
  opcoes?: {
    ehUsuarioAtual?: boolean;
    skinVisualizador?: TemaSkin | null;
    avatarFrameVisualizador?: string | null;
  }
): VisualPublicoResolvido {
  if (dados.inativo) {
    return {
      skinEfetiva: null,
      avatarFrameUrl: null,
      usarMolduraCosmica: false,
      rankingBannerUrl: null,
      usarBannerGalaxiaRanking: false,
      perfilBannerUrl: null,
      usarBannerGalaxiaPerfil: false,
      temBannerRanking: false,
    };
  }

  const ehAtual = Boolean(opcoes?.ehUsuarioAtual);
  const skinDoParticipante = normalizarSkinPublica(dados.temaAtivoSkin, dados.temaAtivoId);
  const skinVisualizadorNormalizada = normalizarSkinPublica(opcoes?.skinVisualizador);
  const skinEfetiva =
    skinDoParticipante ?? (ehAtual ? skinVisualizadorNormalizada : null);

  const frameExplicito = limparUrl(dados.avatarFrameUrl);
  const frameVisualizador = ehAtual ? limparUrl(opcoes?.avatarFrameVisualizador) : null;
  const avatarFrameUrl = frameExplicito ?? frameVisualizador;
  const usarMolduraCosmica = !avatarFrameUrl && skinEfetiva === 'galaxy';

  const bgLoja = limparUrl(dados.backgroundUrl);
  const rankingBannerExplicito = limparUrl(dados.rankingBannerUrl);
  const rankingBannerUrl = rankingBannerExplicito ?? bgLoja;
  const usarBannerGalaxiaRanking = !rankingBannerUrl && skinEfetiva === 'galaxy';

  const perfilBannerExplicito = limparUrl(dados.perfilBannerUrl);
  const perfilBannerUrl = bgLoja ?? perfilBannerExplicito;
  const usarBannerGalaxiaPerfil = !perfilBannerUrl && skinEfetiva === 'galaxy';

  return {
    skinEfetiva,
    avatarFrameUrl,
    usarMolduraCosmica,
    rankingBannerUrl,
    usarBannerGalaxiaRanking,
    perfilBannerUrl,
    usarBannerGalaxiaPerfil,
    temBannerRanking: Boolean(rankingBannerUrl || usarBannerGalaxiaRanking),
  };
}
