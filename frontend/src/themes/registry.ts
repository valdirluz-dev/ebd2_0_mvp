import { CYBER_NEON_ASSETS, CYBER_NEON_ID, CYBER_NEON_MANIFEST } from './cyberNeonManifest';
import { CHAVE_TEMA_PADRAO, DEFAULT_THEME_MANIFEST } from './manifesto';
import {
  PROMESSA_ESTRELAS_ASSET_SLOTS,
  PROMESSA_ESTRELAS_ID,
  PROMESSA_ESTRELAS_MANIFEST,
} from './promessaEstrelasManifest';
import type { AssetSlotSpec, TemaManifesto, TemaSkin } from './types';

export interface EntradaRegistroTema {
  id: string;
  skin: TemaSkin;
  manifesto: TemaManifesto;
  assetSlots?: readonly AssetSlotSpec[];
  assetsFallback?: Partial<NonNullable<TemaManifesto['assets']>>;
}

/**
 * Registro central de UI Kits conhecidos no cliente, indexado pela `chave` técnica
 * (`TemaResponse.chave` na API). A chave localiza manifesto, configuração visual e o
 * diretório de assets (public/assets/themes/<chave>/).
 *
 * Para adicionar um novo tema sem tocar na API nem nas telas:
 * 1. Crie src/themes/meuNovoTemaManifest.ts (id = chave, `modos`, tokens e skin).
 * 2. Adicione a entrada neste mapa.
 * 3. Publique os assets em public/assets/themes/<chave>/.
 * 4. Cadastre o produto no backend com manifesto.id = chave.
 */
export const TEMAS_REGISTRADOS: Record<string, EntradaRegistroTema> = {
  [CHAVE_TEMA_PADRAO]: {
    id: CHAVE_TEMA_PADRAO,
    skin: 'default',
    manifesto: DEFAULT_THEME_MANIFEST,
  },
  [PROMESSA_ESTRELAS_ID]: {
    id: PROMESSA_ESTRELAS_ID,
    skin: 'galaxy',
    manifesto: PROMESSA_ESTRELAS_MANIFEST,
    assetSlots: PROMESSA_ESTRELAS_ASSET_SLOTS,
  },
  [CYBER_NEON_ID]: {
    id: CYBER_NEON_ID,
    skin: 'cyber',
    manifesto: CYBER_NEON_MANIFEST,
    assetsFallback: { ...CYBER_NEON_ASSETS },
  },
};

/** Resolve uma entrada exclusivamente pela chave técnica; chave desconhecida retorna null. */
export function obterEntradaRegistro(chave?: string | null): EntradaRegistroTema | null {
  const chaveNorm = chave?.trim().toLowerCase() ?? '';
  return Object.prototype.hasOwnProperty.call(TEMAS_REGISTRADOS, chaveNorm) ? TEMAS_REGISTRADOS[chaveNorm] : null;
}

/** Manifesto local do tema, já com os assets registrados; null se a chave não existir no registry. */
export function obterManifestoRegistrado(chave?: string | null): TemaManifesto | null {
  const entrada = obterEntradaRegistro(chave);
  return entrada ? hidratarAssetsPorRegistro(entrada.manifesto) : null;
}

export function listarAssetSlotsDoTema(chave?: string | null): readonly AssetSlotSpec[] {
  return obterEntradaRegistro(chave)?.assetSlots ?? [];
}

/**
 * Kits disponíveis para pré-visualização visual local caso o endpoint /temas esteja
 * vazio ou temporariamente indisponível. Não concede posse nem permite compras.
 */
export function listarManifestosShowcase(): TemaManifesto[] {
  return [PROMESSA_ESTRELAS_MANIFEST, CYBER_NEON_MANIFEST];
}

/**
 * Enriquece assets ausentes de manifestos vindos da API com os assets locais registrados
 * para o respectivo UI Kit, sem alterar preço, posse ou regras de compra.
 */
export function hidratarAssetsPorRegistro(manifesto: TemaManifesto): TemaManifesto {
  const entrada = obterEntradaRegistro(manifesto.id);
  if (!entrada?.assetsFallback) {
    return manifesto;
  }
  const fb = entrada.assetsFallback;
  return {
    ...manifesto,
    assets: {
      wallpaper: manifesto.assets?.wallpaper ?? fb.wallpaper ?? null,
      wallpaperLight: manifesto.assets?.wallpaperLight ?? fb.wallpaperLight ?? null,
      rankingBackground: manifesto.assets?.rankingBackground ?? fb.rankingBackground ?? null,
      rankingBackgroundLight:
        manifesto.assets?.rankingBackgroundLight ?? fb.rankingBackgroundLight ?? null,
      loginBackground: manifesto.assets?.loginBackground ?? fb.loginBackground ?? null,
      loginBackgroundLight:
        manifesto.assets?.loginBackgroundLight ?? fb.loginBackgroundLight ?? null,
      avatarFrame: manifesto.assets?.avatarFrame ?? fb.avatarFrame ?? null,
      rankingFrame: manifesto.assets?.rankingFrame ?? fb.rankingFrame ?? null,
      previewImage: manifesto.assets?.previewImage ?? fb.previewImage ?? null,
    },
  };
}
