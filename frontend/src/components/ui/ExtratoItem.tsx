import React from 'react';
import {
  Coins,
  CheckCircle2,
  UserPlus,
  SlidersHorizontal,
  MinusCircle,
  Trophy,
  Sparkles,
} from 'lucide-react';
import type { ItemExtrato } from '../../api/tipos';
import { formatarDataCalendario, formatarNumeroInteiro } from '../../utils/formatters';

function iconeOrigem(origem: string) {
  const o = (origem || '').toUpperCase();
  if (o.includes('PRESENCA') || o.includes('CRITERIO')) return CheckCircle2;
  if (o.includes('VISIT')) return UserPlus;
  if (o.includes('DESAFIO')) return Trophy;
  if (o.includes('REMOC')) return MinusCircle;
  if (o.includes('AJUSTE') || o.includes('SALDO')) return SlidersHorizontal;
  if (o.includes('EXTRA')) return Sparkles;
  return Coins;
}

export function ExtratoItemRow({ item }: { item: ItemExtrato }) {
  const Icone = iconeOrigem(item.origem);
  const positivo = item.valor >= 0;

  return (
    <div className="flex items-start justify-between gap-3 py-3.5 border-b border-[var(--color-border)] last:border-b-0">
      <div className="flex items-start gap-3 min-w-0">
        <div
          className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center ${
            positivo
              ? 'bg-[var(--color-surface-muted)] text-[var(--color-secondary)]'
              : 'bg-[var(--color-surface-muted)] text-[var(--color-error)]'
          }`}
        >
          <Icone className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[var(--color-text)]">
            {item.descricao || item.origem}
          </p>
          {item.motivo && (
            <p className="text-xs text-[var(--color-text-muted)] mt-0.5 break-words">
              {item.motivo}
            </p>
          )}
          <p className="text-xs text-[var(--color-text-muted)] mt-0.5 tabular-nums">
            {formatarDataCalendario(item.dataCompetencia)}
          </p>
        </div>
      </div>

      <span
        className={`text-sm font-bold tabular-nums whitespace-nowrap shrink-0 ${
          positivo ? 'text-[var(--color-secondary)]' : 'text-[var(--color-error)]'
        }`}
      >
        {positivo ? '+' : ''}
        {formatarNumeroInteiro(item.valor)} dracmas
      </span>
    </div>
  );
}
