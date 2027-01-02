import React, { useState } from 'react';
import { Monitor, Smartphone } from 'lucide-react';
import type { ScreenPreview } from '../../data/homeContent';

interface DeviceMockupProps {
  preview: ScreenPreview;
  className?: string;
  compacto?: boolean;
  prioridade?: boolean;
}

export function DeviceMockup({
  preview,
  className = '',
  compacto = false,
  prioridade = false,
}: DeviceMockupProps) {
  const [falhou, setFalhou] = useState(false);

  if (preview.dispositivo === 'mobile') {
    return (
      <figure
        className={`relative mx-auto w-full ${
          compacto ? 'max-w-[230px]' : 'max-w-[280px] sm:max-w-[300px]'
        } rounded-[26px] border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-[var(--shadow-lg)] ${className}`}
      >
        <div
          className="mx-auto mb-1.5 h-1 w-12 rounded-full bg-[var(--color-surface-muted)]"
          aria-hidden="true"
        />
        <div className="relative overflow-hidden rounded-[18px] bg-[var(--color-bg)] border border-[var(--color-border)]">
          {falhou ? (
            <div className="w-full aspect-[9/19] flex flex-col items-center justify-center p-4 text-center gap-2 bg-[var(--color-surface-muted)]">
              <Smartphone className="w-7 h-7 text-[var(--color-secondary)]" aria-hidden="true" />
              <p className="text-xs font-semibold text-[var(--color-text)]">{preview.titulo}</p>
            </div>
          ) : (
            <img
              src={preview.src}
              alt={preview.alt}
              referrerPolicy="no-referrer"
              loading={prioridade ? 'eager' : 'lazy'}
              onError={() => setFalhou(true)}
              className="w-full h-auto block"
            />
          )}
        </div>
      </figure>
    );
  }

  return (
    <figure
      className={`relative w-full rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden shadow-[var(--shadow-lg)] ${className}`}
    >
      <div
        className="flex items-center justify-between gap-3 px-3 py-2 border-b border-[var(--color-border)] bg-[var(--color-bg)]"
        aria-hidden="true"
      >
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-border)]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-border)]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-border)]" />
        </div>
        <span className="text-[11px] font-medium text-[var(--color-text-muted)] truncate">
          EBD 2.0 · {preview.titulo}
        </span>
        <span className="w-8" />
      </div>
      <div className="relative bg-[var(--color-bg)]">
        {falhou ? (
          <div className="w-full aspect-[16/9] flex flex-col items-center justify-center p-6 text-center gap-2 bg-[var(--color-surface-muted)]">
            <Monitor className="w-8 h-8 text-[var(--color-secondary)]" aria-hidden="true" />
            <p className="text-sm font-semibold text-[var(--color-text)]">{preview.titulo}</p>
          </div>
        ) : (
          <img
            src={preview.src}
            alt={preview.alt}
            referrerPolicy="no-referrer"
            loading={prioridade ? 'eager' : 'lazy'}
            onError={() => setFalhou(true)}
            className="w-full h-auto block"
          />
        )}
      </div>
    </figure>
  );
}
