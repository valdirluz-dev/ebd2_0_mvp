import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
  loading?: boolean;
  ruleDisabled?: boolean;
  onDisabledClick?: () => void;
}

const VARIANTES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-dark)] border border-transparent shadow-[var(--shadow-sm)]',
  secondary:
    'bg-[var(--color-secondary)] text-[var(--color-on-secondary)] hover:brightness-110 border border-transparent shadow-[var(--shadow-sm)]',
  outline:
    'bg-[var(--color-surface)] text-[var(--color-primary)] border border-[var(--color-primary)] hover:bg-[var(--color-surface-muted)]',
  danger:
    'bg-[var(--color-error)] text-[var(--color-on-danger)] hover:brightness-110 border border-transparent shadow-[var(--shadow-sm)]',
  ghost:
    'bg-transparent text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] border border-transparent',
};

const TAMANHOS: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'min-h-[44px] px-3.5 text-sm',
  md: 'min-h-[48px] lg:min-h-[44px] px-4 text-[15px]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  ruleDisabled = false,
  onDisabledClick,
  disabled,
  className = '',
  children,
  type = 'button',
  onClick,
  ...rest
}: ButtonProps) {
  const nativoDesabilitado = Boolean(disabled || loading);
  const visualDesabilitado = nativoDesabilitado || ruleDisabled;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (nativoDesabilitado) return;
    if (ruleDisabled) {
      e.preventDefault();
      onDisabledClick?.();
      return;
    }
    onClick?.(e);
  };

  return (
    <button
      type={type}
      disabled={nativoDesabilitado}
      aria-disabled={visualDesabilitado || undefined}
      aria-busy={loading || undefined}
      onClick={handleClick}
      className={`ebd-btn ebd-btn-${variant} inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] font-semibold leading-tight transition-[background-color,transform,opacity,box-shadow,filter] duration-150 active:scale-[0.98] ${
        visualDesabilitado ? 'opacity-45 shadow-none cursor-not-allowed active:scale-100' : 'cursor-pointer'
      } ${VARIANTES[variant]} ${TAMANHOS[size]} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}
