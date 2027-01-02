import React, { useEffect, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import type { TemaSkin } from '../../themes/types';
import { obterIniciais } from '../../utils/formatters';
import { CosmicAvatarFrame } from '../theme/GalaxyArtwork';

interface AvatarProps {
  fotoUrl?: string | null;
  nomeOuUsuario: string;
  size?: 'sm' | 'md' | 'ranking' | 'lg' | 'xl';
  frameUrl?: string | null;
  /**
   * Quando informado (ex.: linha do ranking ou perfil de colega), define a skin
   * do dono do avatar, desacoplando a moldura do tema ativo de quem está visualizando.
   * Passe `null` explicitamente para indicar que o dono não possui skin cosmética.
   */
  skinOverride?: TemaSkin | null;
  semMoldura?: boolean;
}

const TAMANHOS = {
  sm: { cls: 'w-9 h-9 text-xs', px: 36 },
  md: { cls: 'w-11 h-11 text-sm', px: 44 },
  ranking: { cls: 'w-12 h-12 text-sm', px: 48 },
  lg: { cls: 'w-16 h-16 text-lg', px: 64 },
  xl: { cls: 'w-24 h-24 text-2xl', px: 96 },
};

// Máscara circular radial para isolar o anel luminoso de molduras JPEG com fundo opaco (ex.: Cyber Neon).
const MASCARA_ANEL_MOLDURA_OPACA: React.CSSProperties = {
  width: '148%',
  height: '148%',
  left: '-24%',
  top: '-24%',
  maskImage:
    'radial-gradient(circle closest-side at center, transparent 61%, #000 66%, #000 87%, transparent 92%)',
  WebkitMaskImage:
    'radial-gradient(circle closest-side at center, transparent 61%, #000 66%, #000 87%, transparent 92%)',
};

// Dimensionamento para molduras PNG/WebP/SVG já transparentes (sem cortar estrelas/adornos externos).
const ESTILO_MOLDURA_TRANSPARENTE: React.CSSProperties = {
  width: '136%',
  height: '136%',
  left: '-18%',
  top: '-18%',
};

function molduraEhTransparente(url: string): boolean {
  return /\.(png|svg|webp)(\?.*)?$/i.test(url) || url.startsWith('data:image/png') || url.startsWith('data:image/svg');
}

export function Avatar({
  fotoUrl,
  nomeOuUsuario,
  size = 'md',
  frameUrl,
  skinOverride,
  semMoldura = false,
}: AvatarProps) {
  const { obterAssetTema, manifestoEfetivo } = useTheme();
  const [falhou, setFalhou] = useState(false);
  const [molduraFalhou, setMolduraFalhou] = useState(false);

  useEffect(() => {
    setFalhou(false);
  }, [fotoUrl]);

  const usarOverride = skinOverride !== undefined;
  const skinEfetiva = usarOverride ? skinOverride : manifestoEfetivo.skin;
  const molduraEfetiva = semMoldura
    ? null
    : usarOverride
      ? frameUrl ?? null
      : frameUrl ?? obterAssetTema('avatarFrame');

  useEffect(() => {
    setMolduraFalhou(false);
  }, [molduraEfetiva]);

  const mostrarImagem = Boolean(fotoUrl && !falhou);
  const mostrarMolduraImg = Boolean(molduraEfetiva && !molduraFalhou);
  const mostrarMolduraCosmica =
    !semMoldura && !mostrarMolduraImg && skinEfetiva === 'galaxy';
  const temMoldura = mostrarMolduraImg || mostrarMolduraCosmica;
  const { cls, px } = TAMANHOS[size];
  const compacto = size === 'sm' || size === 'md' || size === 'ranking';

  return (
    <div
      data-has-frame={temMoldura ? 'true' : undefined}
      data-avatar-skin={skinEfetiva ?? undefined}
      className={`ebd-avatar-frame-wrap relative ${cls} shrink-0`}
    >
      <div className="ebd-avatar-inner w-full h-full rounded-full overflow-hidden border border-[var(--color-border)] bg-[var(--color-panel)] text-[#F5F5F0] flex items-center justify-center font-bold select-none">
        {mostrarImagem ? (
          <img
            src={fotoUrl!}
            alt={`Foto de ${nomeOuUsuario}`}
            width={px}
            height={px}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFalhou(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span aria-hidden="true">{obterIniciais(nomeOuUsuario)}</span>
        )}
      </div>

      {mostrarMolduraImg && (() => {
        const transparente = molduraEhTransparente(molduraEfetiva!);
        return (
          <img
            src={molduraEfetiva!}
            alt=""
            aria-hidden="true"
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setMolduraFalhou(true)}
            className={`pointer-events-none absolute max-w-none object-contain select-none ${
              transparente ? '' : 'rounded-full'
            }`}
            style={transparente ? ESTILO_MOLDURA_TRANSPARENTE : MASCARA_ANEL_MOLDURA_OPACA}
          />
        );
      })()}

      {mostrarMolduraCosmica && <CosmicAvatarFrame compact={compacto} />}
    </div>
  );
}
