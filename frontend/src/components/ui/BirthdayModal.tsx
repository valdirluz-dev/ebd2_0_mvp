import React from 'react';
import { Gift } from 'lucide-react';
import type { AniversarioResposta } from '../../api/tipos';
import { formatarNumeroInteiro } from '../../utils/formatters';
import { Button } from './Button';
import { Dialog } from './Dialog';

interface BirthdayModalProps {
  dados: AniversarioResposta | null;
  nomeUsuario: string;
  onClose: () => void;
}

export function BirthdayModal({ dados, nomeUsuario, onClose }: BirthdayModalProps) {
  const aberto = Boolean(dados?.resgatou);

  return (
    <Dialog open={aberto} onOpenChange={(o) => !o && onClose()} title="Feliz aniversário!">
      {dados && (
        <div className="flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 rounded-full gradient-brand text-[#F5F5F0] flex items-center justify-center shadow-[var(--shadow-md)]">
            <Gift className="w-8 h-8" aria-hidden="true" />
          </div>

          <p className="text-base font-semibold text-[var(--color-text)]">
            Feliz aniversário, {nomeUsuario}! Você ganhou{' '}
            <span className="text-[var(--color-secondary)] font-bold tabular-nums">
              {formatarNumeroInteiro(dados.dracmas)} dracmas
            </span>
            .
          </p>

          <p className="font-display text-[var(--color-secondary)]">
            +{formatarNumeroInteiro(dados.dracmas)} dracmas
          </p>

          {dados.versiculo && (
            <blockquote className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4 text-left space-y-1.5">
              <p className="text-base font-semibold text-[var(--color-text)] leading-relaxed">
                {dados.versiculo.texto}
              </p>
              <footer className="text-xs font-bold text-[var(--color-primary)]">
                {dados.versiculo.referencia}
              </footer>
            </blockquote>
          )}

          <Button onClick={onClose} className="w-full">
            Receber e continuar
          </Button>
        </div>
      )}
    </Dialog>
  );
}
