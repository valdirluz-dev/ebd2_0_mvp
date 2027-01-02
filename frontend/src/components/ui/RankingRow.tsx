import React, { useEffect, useState } from 'react';
import { Medal } from 'lucide-react';
import type { ItemRanking } from '../../api/tipos';
import { useTheme } from '../../context/ThemeContext';
import { TEXTOS_UX } from '../../mensagens';
import { resolverVisualPublicoParticipante } from '../../themes/publicVisual';
import { formatarNumeroInteiro } from '../../utils/formatters';
import { GalaxyBanner } from '../theme/GalaxyArtwork';
import { Avatar } from './Avatar';

interface RankingRowProps {
  item: ItemRanking;
  tipo: 'DRACMAS' | 'DESEMPENHO';
  ehUsuarioAtual?: boolean;
  onSelecionar?: (alunoId: string) => void;
}

export function RankingRow({
  item,
  tipo,
  ehUsuarioAtual = false,
  onSelecionar,
}: RankingRowProps) {
  const { manifestoEfetivo, obterAssetTema } = useTheme();

  const pos = item.posicao;
  const ehTop1 = !item.inativo && pos === 1;
  const ehTop2 = !item.inativo && pos === 2;
  const ehTop3 = !item.inativo && pos === 3;
  const ehTop = ehTop1 || ehTop2 || ehTop3;

  const [molduraRankingFalhou, setMolduraRankingFalhou] = useState(false);

  const visual = resolverVisualPublicoParticipante(item, {
    ehUsuarioAtual,
    skinVisualizador: manifestoEfetivo.skin,
    avatarFrameVisualizador: obterAssetTema('avatarFrame'),
  });

  const rankingFrameUrl = ehTop && visual.skinEfetiva === 'galaxy' ? obterAssetTema('rankingFrame') : null;
  const mostrarMolduraRanking = Boolean(rankingFrameUrl && !molduraRankingFalhou);

  useEffect(() => {
    setMolduraRankingFalhou(false);
  }, [rankingFrameUrl]);

  const temBannerGalaxia = visual.usarBannerGalaxiaRanking;
  const temFundoImagem = Boolean(visual.rankingBannerUrl);

  const corTop = ehTop1
    ? 'border-[3px] border-[var(--color-rank-gold)]'
    : ehTop2
      ? 'border-[3px] border-[var(--color-rank-silver)]'
      : ehTop3
        ? 'border-[3px] border-[var(--color-rank-bronze)]'
        : 'border border-[var(--color-border)]';

  const corMedalha = ehTop1
    ? 'text-[var(--color-rank-gold)]'
    : ehTop2
      ? 'text-[var(--color-rank-silver)]'
      : 'text-[var(--color-rank-bronze)]';

  const unidade = tipo === 'DRACMAS' ? 'Dracmas' : 'Pontos';
  const clicavel = Boolean(onSelecionar && !item.inativo);

  const fundoBase = item.inativo
    ? 'bg-[var(--color-surface-muted)] border border-[var(--color-border)]'
    : temBannerGalaxia
      ? `bg-[#12082e] ${corTop}`
      : ehUsuarioAtual
        ? `bg-[var(--color-surface-muted)] ${corTop}`
        : `bg-[var(--color-surface)] ${corTop}`;

  const classeTop = ehTop1
    ? 'ebd-ranking-top1'
    : ehTop2
      ? 'ebd-ranking-top2'
      : ehTop3
        ? 'ebd-ranking-top3'
        : '';

  const classesBase = `ebd-ranking-row ${classeTop} ${
    temBannerGalaxia ? 'ebd-ranking-row-galaxy' : ''
  } ${
    ehUsuarioAtual && !item.inativo ? 'ebd-ranking-row-you' : ''
  } relative overflow-hidden w-full rounded-[var(--radius-lg)] ${
    mostrarMolduraRanking ? 'px-5 sm:px-7 py-4 sm:py-5' : 'px-2.5 sm:px-4 py-3 sm:py-3.5'
  } flex items-center gap-2 sm:gap-3 text-left transition-colors ${fundoBase} ${
    clicavel ? (temBannerGalaxia ? 'hover:brightness-110 cursor-pointer' : 'hover:bg-[var(--color-surface-muted)] cursor-pointer') : ''
  }`;

  const conteudo = (
    <>
      {temFundoImagem && (
        <>
          <img
            src={visual.rankingBannerUrl!}
            alt=""
            aria-hidden="true"
            loading="lazy"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[var(--color-surface)]/80 pointer-events-none"
          />
        </>
      )}

      {temBannerGalaxia && (
        <>
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
            <GalaxyBanner variant="ranking" />
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, rgba(10, 5, 28, 0.72) 0%, rgba(16, 8, 42, 0.36) 52%, rgba(10, 5, 28, 0.76) 100%)',
            }}
          />
        </>
      )}

      {mostrarMolduraRanking && (
        <img
          src={rankingFrameUrl!}
          alt=""
          aria-hidden="true"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setMolduraRankingFalhou(true)}
          className="pointer-events-none absolute inset-0 z-20 w-full h-full object-fill select-none"
        />
      )}

      {/* Posição / medalha */}
      <div className="relative z-10 w-7 sm:w-10 shrink-0 flex items-center justify-center">
        {item.inativo ? (
          <span className="text-sm font-semibold text-[var(--color-text-muted)] tabular-nums">
            —
          </span>
        ) : ehTop ? (
          <span className={`inline-flex flex-col items-center leading-none ${corMedalha}`}>
            <Medal className="w-5 h-5" aria-hidden="true" />
            <span className="text-xs font-bold tabular-nums mt-0.5">{pos}</span>
          </span>
        ) : (
          <span
            className={`text-sm font-semibold tabular-nums ${
              temBannerGalaxia ? 'text-[#E9D5FF]' : 'text-[var(--color-text-muted)]'
            }`}
          >
            {pos ?? '—'}
          </span>
        )}
      </div>

      {/* Avatar 48px com borda cósmica pública do participante */}
      <div className="relative z-10 shrink-0">
        <Avatar
          fotoUrl={item.fotoUrl}
          nomeOuUsuario={item.nomeUsuario}
          size="ranking"
          skinOverride={visual.skinEfetiva}
          frameUrl={visual.avatarFrameUrl}
        />
      </div>

      {/* Nome de usuário / status */}
      <div className="relative z-10 min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0 min-w-0">
          <p
            className={`text-[15px] sm:text-base font-semibold truncate max-w-full ${
              item.inativo
                ? 'text-[var(--color-text-muted)]'
                : temBannerGalaxia
                  ? 'text-[#FFFFFF] drop-shadow-[0_1px_2px_rgba(4,2,16,0.85)]'
                  : 'text-[var(--color-text)]'
            }`}
          >
            {item.nomeUsuario}
          </p>
          {ehUsuarioAtual && !item.inativo && (
            <span
              className={`text-[11px] sm:text-xs font-bold shrink-0 ${
                temBannerGalaxia ? 'text-[#F0ABFC]' : 'text-[var(--color-primary)]'
              }`}
            >
              (você)
            </span>
          )}
        </div>
        {item.inativo && (
          <p className="text-xs text-[var(--color-text-muted)] truncate mt-0.5">
            {TEXTOS_UX.alunoInativoNome}
          </p>
        )}
      </div>

      {/* Valor */}
      <div className="relative z-10 text-right shrink-0">
        {item.inativo ? (
          <span className="text-sm font-semibold text-[var(--color-text-muted)] tabular-nums">
            {TEXTOS_UX.alunoInativoValor}
          </span>
        ) : (
          <span
            className={`inline-flex flex-col sm:flex-row sm:items-baseline items-end sm:gap-1 leading-tight font-semibold tabular-nums ${
              temBannerGalaxia ? 'text-[#FFFFFF]' : 'text-[var(--color-text)]'
            }`}
          >
            <span
              className={`text-base sm:text-lg font-bold ${
                temBannerGalaxia
                  ? 'text-[#F5D0FE] drop-shadow-[0_1px_3px_rgba(4,2,16,0.9)]'
                  : 'text-[var(--color-primary)]'
              }`}
            >
              {formatarNumeroInteiro(item.valor)}
            </span>
            <span
              className={`text-[10px] sm:text-xs ${
                temBannerGalaxia ? 'text-[#DDD6FE]' : 'text-[var(--color-text-muted)]'
              }`}
            >
              {unidade}
            </span>
          </span>
        )}
      </div>
    </>
  );

  if (clicavel) {
    return (
      <button
        type="button"
        data-participant-skin={visual.skinEfetiva ?? undefined}
        onClick={() => onSelecionar?.(item.alunoId)}
        className={classesBase}
      >
        {conteudo}
      </button>
    );
  }

  return (
    <div data-participant-skin={visual.skinEfetiva ?? undefined} className={classesBase}>
      {conteudo}
    </div>
  );
}
