import React from 'react';
import { Award, X } from 'lucide-react';
import type { Badge, PerfilBadgeItem } from '../../api/tipos';
import { TEXTOS_UX } from '../../mensagens';

type BadgeItemGenerico = Badge | PerfilBadgeItem;

interface BadgesGridProps {
  badges?: BadgeItemGenerico[];
  podeRemover?: boolean;
  onRemoverBadge?: (badge: BadgeItemGenerico) => void;
}

export function BadgesGrid({
  badges = [],
  podeRemover = false,
  onRemoverBadge,
}: BadgesGridProps) {
  if (!badges.length) {
    return <p className="text-sm text-[var(--color-text-muted)]">{TEXTOS_UX.vazioBadges}</p>;
  }

  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
      {badges.map((badge) => {
        const codigo = 'codigo' in badge ? badge.codigo ?? '' : '';
        const ehAcimaMedia =
          codigo.toUpperCase().includes('ACIMA_MEDIA') ||
          codigo.toUpperCase().includes('ACIMA_DA_MEDIA') ||
          badge.nome.toLowerCase().includes('acima da média');

        return (
          <div
            key={badge.id}
            className="ebd-badge-card flex flex-col items-center text-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 relative"
          >
            <div
              className={`w-14 h-14 rounded-full p-0.5 flex items-center justify-center ${
                ehAcimaMedia ? 'gradient-brand' : 'bg-[var(--color-border)]'
              }`}
            >
              <div className="w-full h-full rounded-full bg-[var(--color-surface)] overflow-hidden flex items-center justify-center">
                {badge.imagemUrl ? (
                  <img
                    src={badge.imagemUrl}
                    alt={badge.nome}
                    width={56}
                    height={56}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Award className="w-6 h-6 text-[var(--color-primary)]" aria-hidden="true" />
                )}
              </div>
            </div>

            <span className="text-xs font-semibold text-[var(--color-text)] leading-tight line-clamp-2">
              {badge.nome}
            </span>

            {podeRemover && onRemoverBadge && (
              <button
                type="button"
                onClick={() => onRemoverBadge(badge)}
                className="mt-1 min-h-[36px] px-2 rounded-[var(--radius-sm)] text-[11px] font-semibold text-[var(--color-error)] hover:bg-[var(--badge-error-bg)] inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                Remover badge
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
