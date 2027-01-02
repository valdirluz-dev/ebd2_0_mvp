import React from 'react';
import { Check } from 'lucide-react';

export interface ChipOption<T extends string> {
  value: T;
  label: string;
}

interface ChipsProps<T extends string> {
  options: ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  sobreEscuro?: boolean;
}

export function Chips<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  sobreEscuro = false,
}: ChipsProps<T>) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className="flex flex-wrap gap-2">
      {options.map((op) => {
        const ativo = op.value === value;
        const estilo = sobreEscuro
          ? ativo
            ? 'bg-white text-[#003366] border border-transparent'
            : 'bg-white/15 text-[#F5F5F0] border border-white/30 hover:bg-white/25'
          : ativo
            ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] border border-transparent'
            : 'bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-border-input)] hover:bg-[var(--color-surface-muted)]';

        return (
          <button
            key={op.value}
            type="button"
            role="radio"
            aria-checked={ativo}
            onClick={() => onChange(op.value)}
            className={`ebd-chip ${ativo ? 'ebd-chip-active' : 'ebd-chip-idle'} ${
              sobreEscuro ? 'ebd-chip-dark' : ''
            } min-h-[44px] px-4 rounded-full text-sm font-semibold transition-[background-color,color,box-shadow,transform,border-color] duration-150 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${estilo}`}
          >
            {ativo && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
            <span>{op.label}</span>
          </button>
        );
      })}
    </div>
  );
}
