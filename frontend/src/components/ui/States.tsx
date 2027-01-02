import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Inbox, Info, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export function SkeletonCard({ linhas = 3 }: { linhas?: number }) {
  return (
    <div
      className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
      aria-hidden="true"
    >
      <div className="space-y-2.5">
        <div className="h-4 w-1/3 rounded ebd-skeleton" />
        {Array.from({ length: linhas }).map((_, idx) => (
          <div
            key={idx}
            className={`h-3.5 rounded ebd-skeleton ${idx === linhas - 1 ? 'w-2/3' : 'w-full'}`}
          />
        ))}
      </div>
    </div>
  );
}

export function SkeletonLista({ quantidade = 4 }: { quantidade?: number }) {
  return (
    <div className="flex flex-col gap-3" aria-label="Carregando...">
      {Array.from({ length: quantidade }).map((_, idx) => (
        <SkeletonCard key={idx} linhas={2} />
      ))}
    </div>
  );
}

export function EmptyState({
  titulo,
  descricao,
  acao,
  acaoSecundaria,
  icone: Icone = Inbox,
  compacto = false,
}: {
  titulo: string;
  descricao?: string;
  acao?: React.ReactNode;
  acaoSecundaria?: React.ReactNode;
  icone?: React.ComponentType<{ className?: string }>;
  compacto?: boolean;
}) {
  return (
    <div
      className={`rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] text-center flex flex-col items-center gap-3 ${
        compacto ? 'p-5' : 'p-8 sm:p-10'
      }`}
    >
      <div
        className={`rounded-full bg-[var(--color-surface-muted)] flex items-center justify-center text-[var(--color-primary)] ${
          compacto ? 'w-11 h-11' : 'w-14 h-14'
        }`}
        aria-hidden="true"
      >
        <Icone className={compacto ? 'w-5 h-5' : 'w-7 h-7'} />
      </div>
      <div className="space-y-1 max-w-md">
        <p className={`${compacto ? 'text-sm' : 'text-base'} font-bold text-[var(--color-text)]`}>
          {titulo}
        </p>
        {descricao && (
          <p className={`${compacto ? 'text-xs' : 'text-sm'} text-[var(--color-text-muted)] leading-relaxed`}>
            {descricao}
          </p>
        )}
      </div>
      {(acao || acaoSecundaria) && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {acao}
          {acaoSecundaria}
        </div>
      )}
    </div>
  );
}

export function ErrorState({
  mensagem,
  requestId,
  aoTentarNovamente,
}: {
  mensagem: string;
  requestId?: string | null;
  aoTentarNovamente?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-[var(--radius-lg)] border border-[var(--color-error)] bg-[var(--color-surface)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-6 h-6 text-[var(--color-error)] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="font-bold text-[var(--color-text)]">Não foi possível carregar</p>
          <p className="text-sm text-[var(--color-text-muted)] mt-0.5">{mensagem}</p>
          {requestId && (
            <p className="text-[11px] text-[var(--color-text-muted)]/80 mt-1 font-mono">
              Ref.: {requestId}
            </p>
          )}
        </div>
      </div>
      {aoTentarNovamente && (
        <Button variant="outline" size="sm" onClick={aoTentarNovamente}>
          <RefreshCw className="w-4 h-4" />
          Tentar de novo
        </Button>
      )}
    </div>
  );
}

export function BannerAviso({
  tipo = 'aviso',
  titulo,
  descricao,
  acao,
  className = '',
}: {
  tipo?: 'aviso' | 'erro' | 'info' | 'sucesso';
  titulo: string;
  descricao?: string;
  acao?: React.ReactNode;
  className?: string;
}) {
  const Icone =
    tipo === 'erro'
      ? AlertCircle
      : tipo === 'sucesso'
        ? CheckCircle2
        : tipo === 'info'
          ? Info
          : AlertTriangle;

  const cores =
    tipo === 'erro'
      ? 'border-[var(--color-error)] bg-[var(--badge-error-bg)] text-[var(--badge-error-text)]'
      : tipo === 'sucesso'
        ? 'border-[var(--color-success)] bg-[var(--badge-success-bg)] text-[var(--badge-success-text)]'
        : tipo === 'info'
          ? 'border-[var(--color-info)] bg-[var(--badge-info-bg)] text-[var(--badge-info-text)]'
          : 'border-[var(--color-warning)] bg-[var(--badge-warning-bg)] text-[var(--badge-warning-text)]';

  return (
    <div
      role={tipo === 'erro' ? 'alert' : 'status'}
      className={`rounded-[var(--radius-md)] border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${cores} ${className}`}
    >
      <div className="flex items-start gap-3">
        <Icone className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="text-sm font-bold text-[var(--color-text)]">{titulo}</p>
          {descricao && (
            <p className="text-sm text-[var(--color-text)] mt-0.5 leading-snug">{descricao}</p>
          )}
        </div>
      </div>
      {acao && <div className="shrink-0">{acao}</div>}
    </div>
  );
}
