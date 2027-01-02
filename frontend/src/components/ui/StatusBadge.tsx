import React from 'react';
import {
  Ban,
  Check,
  CheckCircle2,
  Clock,
  FileCheck,
  ShoppingBag,
  User,
  UserCheck,
  UserX,
  X,
  XCircle,
} from 'lucide-react';
import type {
  DecisaoVisitanteStatus,
  Situacao,
  StatusAula,
  StatusJustificativa,
  StatusPedido,
} from '../../api/tipos';

type StatusConhecido =
  | Situacao
  | StatusJustificativa
  | StatusAula
  | StatusPedido
  | DecisaoVisitanteStatus
  | 'INATIVO'
  | 'ATIVO';

type FamiliaBadge = 'primary' | 'success' | 'info' | 'warning' | 'error' | 'neutral';

interface ConfigStatus {
  rotulo: string;
  familia: FamiliaBadge;
  icone: React.ComponentType<{ className?: string }>;
}

const MAPA: Record<StatusConhecido, ConfigStatus> = {
  // Frequência
  P: { rotulo: 'P · Presente', familia: 'success', icone: Check },
  F: { rotulo: 'F · Falta', familia: 'error', icone: X },
  FJ: { rotulo: 'FJ · Justificada', familia: 'info', icone: FileCheck },

  // Justificativa
  PENDENTE: { rotulo: 'Pendente', familia: 'warning', icone: Clock },
  ACEITA: { rotulo: 'Aceita', familia: 'success', icone: CheckCircle2 },
  REJEITADA: { rotulo: 'Rejeitada', familia: 'error', icone: XCircle },

  // Pedido
  FEITO: { rotulo: 'Feito', familia: 'info', icone: Clock },
  COMPRADO: { rotulo: 'Comprado', familia: 'warning', icone: ShoppingBag },
  ENTREGUE: { rotulo: 'Entregue', familia: 'success', icone: CheckCircle2 },
  CANCELADO: { rotulo: 'Cancelado', familia: 'neutral', icone: XCircle },
  CONCLUIDO: { rotulo: 'Concluído', familia: 'success', icone: CheckCircle2 },

  // Aula
  ATIVA: { rotulo: 'Ativa', familia: 'success', icone: Check },
  CANCELADA: { rotulo: 'Cancelada', familia: 'error', icone: Ban },

  // Aluno
  INATIVO: { rotulo: 'Inativo', familia: 'neutral', icone: UserX },
  ATIVO: { rotulo: 'Ativo', familia: 'success', icone: Check },

  // Decisão visitante
  APROVADO: { rotulo: 'Aprovado', familia: 'success', icone: UserCheck },
  MANTIDO: { rotulo: 'Mantido', familia: 'neutral', icone: User },
};

const ESTILO_FAMILIA: Record<FamiliaBadge, string> = {
  primary: 'bg-[var(--badge-primary-bg)] text-[var(--badge-primary-text)]',
  success: 'bg-[var(--badge-success-bg)] text-[var(--badge-success-text)]',
  info: 'bg-[var(--badge-info-bg)] text-[var(--badge-info-text)]',
  warning: 'bg-[var(--badge-warning-bg)] text-[var(--badge-warning-text)]',
  error: 'bg-[var(--badge-error-bg)] text-[var(--badge-error-text)]',
  neutral: 'bg-[var(--badge-neutral-bg)] text-[var(--badge-neutral-text)]',
};

export function StatusBadge({
  status,
  compacto = false,
}: {
  status: StatusConhecido;
  compacto?: boolean;
}) {
  const cfg = MAPA[status];
  if (!cfg) return null;
  const Icone = cfg.icone;
  const texto =
    compacto && (status === 'P' || status === 'F' || status === 'FJ') ? status : cfg.rotulo;

  return (
    <span
      className={`ebd-status-badge inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${ESTILO_FAMILIA[cfg.familia]}`}
    >
      <Icone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{texto}</span>
    </span>
  );
}
