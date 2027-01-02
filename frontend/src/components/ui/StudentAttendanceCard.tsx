import React from 'react';
import { Check, FileCheck, X } from 'lucide-react';
import type { Criterio, ItemFrequenciaReal, Situacao } from '../../api/tipos';
import { calcularDracmasAlunoRascunho } from '../../utils/formatters';
import { Avatar } from './Avatar';

interface StudentAttendanceCardProps {
  item: ItemFrequenciaReal;
  criteriosCatalogo: Criterio[];
  criteriosJaLancados: Set<string>;
  erroLinha?: string | null;
  onMudarSituacao: (alunoId: string, situacao: Situacao) => void;
  onAlternarCriterio: (alunoId: string, codigoCriterio: string) => void;
  modo?: 'card' | 'linha';
}

const SITUACOES: { valor: Situacao; icone: React.ComponentType<{ className?: string }> }[] = [
  { valor: 'P', icone: Check },
  { valor: 'F', icone: X },
  { valor: 'FJ', icone: FileCheck },
];

export function StudentAttendanceCard({
  item,
  criteriosCatalogo,
  criteriosJaLancados,
  erroLinha,
  onMudarSituacao,
  onAlternarCriterio,
  modo = 'card',
}: StudentAttendanceCardProps) {
  const estaPresente = item.situacao === 'P';
  const dracmas = calcularDracmasAlunoRascunho(item.situacao, item.criterios, criteriosCatalogo);

  const corSituacao = (sit: Situacao, ativo: boolean) => {
    if (!ativo) {
      return 'bg-[var(--color-surface)] text-[var(--color-text)] border-[var(--color-border-input)] hover:bg-[var(--color-surface-muted)]';
    }
    if (sit === 'P') {
      return 'bg-[var(--color-success)] text-[var(--color-on-secondary)] border-[var(--color-success)]';
    }
    if (sit === 'F') {
      return 'bg-[var(--color-error)] text-[var(--color-on-danger)] border-[var(--color-error)]';
    }
    return 'bg-[var(--color-info)] text-[var(--color-on-primary)] border-[var(--color-info)]';
  };

  if (modo === 'linha') {
    return (
      <tr className="border-b border-[var(--color-border)] hover:bg-[var(--color-surface-muted)]/40">
        <td className="py-3 px-3 align-top">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar fotoUrl={item.fotoUrl} nomeOuUsuario={item.nomeUsuario} size="sm" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--color-text)] truncate">
                {item.nomeUsuario}
              </p>
              {item.nome && (
                <p className="text-xs text-[var(--color-text-muted)] truncate">{item.nome}</p>
              )}
              {erroLinha && (
                <p className="text-xs font-medium text-[var(--color-error)] mt-1">{erroLinha}</p>
              )}
            </div>
          </div>
        </td>
        <td className="py-3 px-3 align-top">
          <div
            className="flex items-center gap-1"
            role="group"
            aria-label={`Frequência de ${item.nomeUsuario}`}
          >
            {SITUACOES.map(({ valor, icone: Icone }) => {
              const ativo = item.situacao === valor;
              return (
                <button
                  key={valor}
                  type="button"
                  aria-pressed={ativo}
                  onClick={() => onMudarSituacao(item.alunoId, valor)}
                  className={`min-h-[44px] min-w-[52px] px-2.5 rounded-[var(--radius-sm)] text-xs font-bold border inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${corSituacao(
                    valor,
                    ativo
                  )}`}
                >
                  <Icone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{valor}</span>
                </button>
              );
            })}
          </div>
        </td>
        <td className="py-3 px-3 align-top">
          <div className="flex flex-wrap gap-1.5">
            {criteriosCatalogo.map((c) => {
              const marcado = item.criterios.includes(c.codigo);
              const bloqueado = !estaPresente || criteriosJaLancados.has(c.codigo);
              return (
                <button
                  key={c.codigo}
                  type="button"
                  disabled={bloqueado}
                  aria-pressed={marcado}
                  onClick={() => onAlternarCriterio(item.alunoId, c.codigo)}
                  title={
                    criteriosJaLancados.has(c.codigo)
                      ? 'Já lançado nesta aula'
                      : `${c.nome} (+${c.dracmas} dracmas)`
                  }
                  className={`min-h-[38px] px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-semibold border whitespace-nowrap transition-colors ${
                    bloqueado
                      ? marcado
                        ? 'bg-[var(--badge-primary-bg)] border-[var(--color-primary)] text-[var(--badge-primary-text)] cursor-not-allowed'
                        : 'bg-[var(--color-surface-muted)] border-[var(--color-border)] text-[var(--color-text-muted)] opacity-50 cursor-not-allowed'
                      : marcado
                        ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] border-[var(--color-primary)] cursor-pointer'
                        : 'bg-[var(--color-surface)] text-[var(--color-text)] border-[var(--color-border-input)] hover:bg-[var(--color-surface-muted)] cursor-pointer'
                  }`}
                >
                  {c.nome} {c.dracmas}
                </button>
              );
            })}
          </div>
        </td>
        <td className="py-3 px-3 align-top text-right font-bold tabular-nums text-sm text-[var(--color-primary)] whitespace-nowrap">
          +{dracmas}
        </td>
      </tr>
    );
  }

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Avatar fotoUrl={item.fotoUrl} nomeOuUsuario={item.nomeUsuario} size="sm" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-[var(--color-text)] truncate">
              {item.nomeUsuario}
            </p>
            {item.nome && (
              <p className="text-xs text-[var(--color-text-muted)] truncate">{item.nome}</p>
            )}
          </div>
        </div>
        <span className="text-sm font-bold tabular-nums text-[var(--color-primary)] whitespace-nowrap">
          +{dracmas} dracmas
        </span>
      </div>

      {erroLinha && <p className="text-xs font-medium text-[var(--color-error)]">{erroLinha}</p>}

      <div
        className="grid grid-cols-3 gap-2"
        role="group"
        aria-label={`Frequência de ${item.nomeUsuario}`}
      >
        {SITUACOES.map(({ valor, icone: Icone }) => {
          const ativo = item.situacao === valor;
          return (
            <button
              key={valor}
              type="button"
              aria-pressed={ativo}
              onClick={() => onMudarSituacao(item.alunoId, valor)}
              className={`min-h-[44px] rounded-[var(--radius-sm)] text-sm font-bold border inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${corSituacao(
                valor,
                ativo
              )}`}
            >
              <Icone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{valor}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {criteriosCatalogo.map((c) => {
          const marcado = item.criterios.includes(c.codigo);
          const bloqueado = !estaPresente || criteriosJaLancados.has(c.codigo);
          return (
            <button
              key={c.codigo}
              type="button"
              disabled={bloqueado}
              aria-pressed={marcado}
              onClick={() => onAlternarCriterio(item.alunoId, c.codigo)}
              className={`min-h-[44px] px-3 py-1.5 rounded-[var(--radius-sm)] text-xs font-semibold border whitespace-nowrap transition-colors ${
                bloqueado
                  ? marcado
                    ? 'bg-[var(--badge-primary-bg)] border-[var(--color-primary)] text-[var(--badge-primary-text)] cursor-not-allowed'
                    : 'bg-[var(--color-surface-muted)] border-[var(--color-border)] text-[var(--color-text-muted)] opacity-50 cursor-not-allowed'
                  : marcado
                    ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] border-[var(--color-primary)] cursor-pointer'
                    : 'bg-[var(--color-surface)] text-[var(--color-text)] border-[var(--color-border-input)] hover:bg-[var(--color-surface-muted)] cursor-pointer'
              }`}
            >
              {c.nome} {c.dracmas}
            </button>
          );
        })}
      </div>
    </div>
  );
}
