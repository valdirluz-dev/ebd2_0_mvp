import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface PageHeaderProps {
  titulo: string;
  subtitulo?: string;
  voltarPara?: string;
  acoes?: React.ReactNode;
}

export function PageHeader({
  titulo,
  subtitulo,
  voltarPara,
  acoes,
}: PageHeaderProps) {
  const navigate = useNavigate();

  return (
    <header className="flex flex-wrap items-start justify-between gap-3 mb-6">
      <div className="flex items-start gap-2.5 min-w-0">
        {voltarPara && (
          <button
            type="button"
            onClick={() => navigate(voltarPara)}
            aria-label="Voltar"
            className="min-h-[44px] min-w-[44px] -ml-1 flex items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[26px] lg:text-[30px] font-bold leading-[1.2] text-[var(--color-primary)]">
              {titulo}
            </h1>
          </div>
          {subtitulo && (
            <p className="text-sm text-[var(--color-text-muted)] mt-1 leading-relaxed">
              {subtitulo}
            </p>
          )}
        </div>
      </div>
      {acoes && <div className="flex flex-wrap items-center gap-2 shrink-0">{acoes}</div>}
    </header>
  );
}
