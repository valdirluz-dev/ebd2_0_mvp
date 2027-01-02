import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Ban,
  CalendarClock,
  CalendarOff,
  CalendarPlus,
  ChevronRight,
  Flag,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import type { Aula, Evento } from '../../api/tipos';
import { useTheme } from '../../context/ThemeContext';
import { dataAtualRecife, formatarDataCalendario } from '../../utils/formatters';
import {
  formatarDataCabecalhoDia,
  formatarNomeAtividade,
  gerarEstiloChipEvento,
  normalizarCorEvento,
  obterProximosItens,
  rotuloContagemMes,
} from '../../utils/calendarioHelpers';
import { Button } from './Button';

type AbaPainel = 'DIA' | 'PROXIMOS';

interface DayPanelProps {
  dataIso: string;
  aulas: Aula[];
  eventos: Evento[];
  todasAulasMes: Aula[];
  todosEventosMes: Evento[];
  ehProfessor: boolean;
  ocupado?: boolean;
  hojeIso?: string;
  onSelecionarData?: (dataIso: string) => void;
  onCriarAula?: () => void;
  onCriarEvento?: () => void;
  onLancarAula?: (aula: Aula) => void;
  onCancelarAula?: (aula: Aula) => void;
  onRealocarAula?: (aula: Aula) => void;
  onAlternarUltima?: (aula: Aula) => void;
  onRemoverAula?: (aula: Aula) => void;
  onEditarEvento?: (evento: Evento) => void;
  onRemoverEvento?: (evento: Evento) => void;
}

export function DayPanel({
  dataIso,
  aulas,
  eventos,
  todasAulasMes,
  todosEventosMes,
  ehProfessor,
  ocupado = false,
  hojeIso,
  onSelecionarData,
  onCriarAula,
  onCriarEvento,
  onLancarAula,
  onCancelarAula,
  onRealocarAula,
  onAlternarUltima,
  onRemoverAula,
  onEditarEvento,
  onRemoverEvento,
}: DayPanelProps) {
  const { tema } = useTheme();
  const ehDark = tema === 'dark';
  const [aba, setAba] = useState<AbaPainel>('DIA');

  const hoje = hojeIso ?? dataAtualRecife();
  const ehHoje = dataIso === hoje;
  const { dia, mesNome, ano, diaSemana } = formatarDataCabecalhoDia(dataIso);
  const resumoDia = rotuloContagemMes(aulas.length, eventos.length);
  const semRegistros = aulas.length === 0 && eventos.length === 0;

  const proximosItens = useMemo(
    () => obterProximosItens(todasAulasMes, todosEventosMes, hoje, 7),
    [todasAulasMes, todosEventosMes, hoje]
  );

  return (
    <aside
      aria-label={`Painel do calendário para ${formatarDataCalendario(dataIso)}`}
      className="ebd-cal-panel rounded-[18px] bg-[var(--cal-surface)] border border-[var(--cal-border-subtle)] shadow-[var(--cal-shadow-card)] p-4 sm:p-5 flex flex-col gap-4 transition-colors duration-150"
    >
      {/* Alternador limpo: Dia selecionado | Próximos */}
      <div
        role="tablist"
        aria-label="Modo do painel lateral"
        className="grid grid-cols-2 gap-1 rounded-[10px] bg-[var(--cal-surface-elevated)] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'DIA'}
          onClick={() => setAba('DIA')}
          className={`min-h-[40px] px-3 rounded-[8px] text-[13px] font-semibold transition-[background-color,color,box-shadow] duration-150 cursor-pointer whitespace-nowrap ${
            aba === 'DIA'
              ? 'bg-[var(--cal-surface)] text-[var(--cal-text)] shadow-[var(--cal-shadow-cell)]'
              : 'text-[var(--cal-text-secondary)] hover:text-[var(--cal-text)]'
          }`}
        >
          Dia selecionado
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'PROXIMOS'}
          onClick={() => setAba('PROXIMOS')}
          className={`min-h-[40px] px-3 rounded-[8px] text-[13px] font-semibold transition-[background-color,color,box-shadow] duration-150 cursor-pointer whitespace-nowrap tabular-nums ${
            aba === 'PROXIMOS'
              ? 'bg-[var(--cal-surface)] text-[var(--cal-text)] shadow-[var(--cal-shadow-cell)]'
              : 'text-[var(--cal-text-secondary)] hover:text-[var(--cal-text)]'
          }`}
        >
          Próximos{proximosItens.length > 0 ? ` (${proximosItens.length})` : ''}
        </button>
      </div>

      {aba === 'PROXIMOS' ? (
        <div className="flex flex-col gap-3">
          <div className="pb-3 border-b border-[var(--cal-border-subtle)]">
            <h3 className="text-[16px] font-bold text-[var(--cal-text)] leading-snug">
              Próximos compromissos
            </h3>
            <p className="text-[12px] text-[var(--cal-text-secondary)] mt-0.5">
              Aulas ativas e eventos a partir de hoje neste mês
            </p>
          </div>

          {proximosItens.length === 0 ? (
            <div className="rounded-[14px] bg-[var(--cal-board-bg)] px-5 py-8 text-center flex flex-col items-center gap-2.5">
              <div
                className="w-11 h-11 rounded-[12px] bg-[var(--cal-surface)] border border-[var(--cal-border-subtle)] flex items-center justify-center text-[var(--cal-text-secondary)]"
                aria-hidden="true"
              >
                <CalendarClock className="w-5 h-5" />
              </div>
              <p className="text-[14px] font-semibold text-[var(--cal-text)]">
                Sem próximos registros
              </p>
              <p className="text-[12px] text-[var(--cal-text-secondary)] leading-relaxed max-w-[240px]">
                Não há aulas ativas ou eventos futuros dentro do mês selecionado.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2 max-h-[480px] overflow-y-auto cal-scrollbar pr-0.5">
              {proximosItens.map((item) => {
                const { dia: itemDia, mesNome: itemMes } = formatarDataCabecalhoDia(item.data);
                const mesAbrev = itemMes.slice(0, 3);
                const isEvento = item.tipoItem === 'EVENTO';
                const corCustom = isEvento ? normalizarCorEvento(item.evento.cor) : undefined;
                const estiloCustom = isEvento
                  ? gerarEstiloChipEvento(corCustom, ehDark)
                  : undefined;

                const dotColor = isEvento
                  ? (estiloCustom?.dotColor ?? 'var(--cal-chip-evento-dot)')
                  : item.aula.tipo === 'EBD'
                    ? 'var(--cal-chip-ebd-dot)'
                    : 'var(--cal-chip-doutrina-dot)';

                const simbolo = isEvento ? '◆' : item.aula.tipo === 'EBD' ? '●' : '▲';
                const titulo = isEvento
                  ? item.evento.titulo
                  : formatarNomeAtividade(item.aula.tipo);
                const subtitulo = isEvento
                  ? item.evento.categoria || 'Evento'
                  : item.aula.ultimaDoTrimestre
                    ? 'Última do trimestre'
                    : item.aula.tipo === 'EBD'
                      ? 'Escola Bíblica Dominical'
                      : '';

                return (
                  <button
                    key={item.chave}
                    type="button"
                    onClick={() => {
                      onSelecionarData?.(item.data);
                      setAba('DIA');
                    }}
                    className="group w-full text-left rounded-[12px] bg-[var(--cal-surface-elevated)] hover:bg-[var(--cal-cell-hover-bg)] border border-transparent hover:border-[var(--cal-border-subtle)] p-3 flex items-center gap-3 transition-[background-color,border-color] duration-150 cursor-pointer"
                  >
                    <div className="w-11 shrink-0 rounded-[9px] bg-[var(--cal-surface)] border border-[var(--cal-border-subtle)] py-1.5 text-center leading-tight">
                      <div className="text-[14px] font-bold text-[var(--cal-text)] tabular-nums">
                        {itemDia}
                      </div>
                      <div className="text-[11px] font-medium text-[var(--cal-text-secondary)]">
                        {mesAbrev}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          style={{ color: dotColor }}
                          className="text-[9px] font-bold shrink-0"
                          aria-hidden="true"
                        >
                          {simbolo}
                        </span>
                        <p className="text-[13px] font-semibold text-[var(--cal-text)] truncate">
                          {titulo}
                        </p>
                      </div>
                      {subtitulo && (
                        <p className="text-[12px] text-[var(--cal-text-secondary)] truncate mt-0.5 pl-3.5">
                          {subtitulo}
                        </p>
                      )}
                    </div>
                    <ChevronRight
                      className="w-4 h-4 text-[var(--cal-text-subtle)] group-hover:text-[var(--cal-accent-text)] shrink-0 transition-colors duration-150"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Cabeçalho da data selecionada */}
          <div className="flex flex-col gap-3 pb-4 border-b border-[var(--cal-border-subtle)]">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[12px] sm:text-[13px] font-medium text-[var(--cal-text-secondary)]">
                <span>{diaSemana}</span>
                {ehHoje && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[var(--cal-accent-text)]">Hoje</span>
                  </>
                )}
              </div>
              <h3 className="text-[19px] sm:text-[21px] font-bold text-[var(--cal-text)] tracking-[-0.02em] leading-snug mt-0.5 tabular-nums">
                {dia} de {mesNome}
                {ano ? (
                  <span className="font-medium text-[var(--cal-text-secondary)]"> {ano}</span>
                ) : null}
              </h3>
              <p className="text-[12px] sm:text-[13px] text-[var(--cal-text-secondary)] mt-1 tabular-nums">
                {semRegistros ? 'Nenhuma atividade agendada' : resumoDia}
              </p>
            </div>

            {ehProfessor && (
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onCriarAula}
                  disabled={ocupado}
                  className="w-full !rounded-[10px] !border-[var(--cal-border-subtle)] !bg-[var(--cal-surface-elevated)] !text-[var(--cal-text)] hover:!border-[var(--cal-accent-primary)]/50 hover:!text-[var(--cal-accent-text)] whitespace-nowrap"
                >
                  <CalendarPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Nova aula</span>
                </Button>
                <Button
                  size="sm"
                  onClick={onCriarEvento}
                  disabled={ocupado}
                  className="w-full !rounded-[10px] !bg-[var(--cal-accent-primary)] hover:!bg-[var(--cal-accent-primary-hover)] !text-[var(--cal-on-primary)] whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Evento</span>
                </Button>
              </div>
            )}
          </div>

          {/* Estado vazio elegante */}
          {semRegistros ? (
            <div className="rounded-[14px] bg-[var(--cal-board-bg)] px-5 py-8 text-center flex flex-col items-center gap-2.5">
              <div
                className="w-11 h-11 rounded-[12px] bg-[var(--cal-surface)] border border-[var(--cal-border-subtle)] flex items-center justify-center text-[var(--cal-text-secondary)]"
                aria-hidden="true"
              >
                <CalendarOff className="w-5 h-5" />
              </div>
              <p className="text-[14px] font-semibold text-[var(--cal-text)]">
                Dia livre no calendário
              </p>
              <p className="text-[13px] text-[var(--cal-text-secondary)] leading-relaxed max-w-[260px]">
                {ehProfessor
                  ? 'Use os botões acima para adicionar uma atividade ou evento nesta data.'
                  : 'Não há EBD, Culto de Doutrina ou eventos agendados neste dia.'}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4 max-h-[520px] overflow-y-auto cal-scrollbar pr-0.5">
              {/* Aulas do dia */}
              {aulas.length > 0 && (
                <div className="flex flex-col gap-2.5">
                  <p className="text-[12px] font-semibold text-[var(--cal-text-secondary)] tabular-nums">
                    Aulas ({aulas.length})
                  </p>

                  {aulas.map((aula) => {
                    const cancelada = aula.status === 'CANCELADA';
                    const ehEbd = aula.tipo === 'EBD';
                    const simbolo = cancelada ? '✕' : ehEbd ? '●' : '▲';
                    const dotColor = cancelada
                      ? 'var(--cal-chip-cancelada-dot)'
                      : ehEbd
                        ? 'var(--cal-chip-ebd-dot)'
                        : 'var(--cal-chip-doutrina-dot)';

                    return (
                      <article
                        key={aula.id}
                        className="ebd-cal-subcard rounded-[14px] bg-[var(--cal-surface-elevated)] border border-[var(--cal-border-subtle)] p-4 flex flex-col gap-3 transition-colors duration-150"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                style={{ color: dotColor }}
                                className="text-[11px] leading-none font-bold shrink-0"
                                aria-hidden="true"
                              >
                                {simbolo}
                              </span>
                              <h4
                                className={`text-[14px] font-semibold leading-snug ${
                                  cancelada
                                    ? 'text-[var(--cal-text-secondary)] line-through opacity-80'
                                    : 'text-[var(--cal-text)]'
                                }`}
                              >
                                {formatarNomeAtividade(aula.tipo)}
                              </h4>
                            </div>

                            {(ehEbd ||
                              cancelada ||
                              aula.ultimaDoTrimestre ||
                              (aula.dataOriginal && aula.dataOriginal !== aula.data)) && (
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[var(--cal-text-secondary)] mt-1 pl-4.5 tabular-nums">
                                {ehEbd && <span>Escola Bíblica Dominical</span>}
                                {cancelada && (
                                  <>
                                    {ehEbd && <span aria-hidden="true">·</span>}
                                    <span
                                      className="font-semibold"
                                      style={{ color: 'var(--cal-danger-text)' }}
                                    >
                                      {ehEbd ? 'Cancelada' : 'Cancelado'}
                                    </span>
                                  </>
                                )}
                                {aula.ultimaDoTrimestre && (
                                  <>
                                    {(ehEbd || cancelada) && <span aria-hidden="true">·</span>}
                                    <span
                                      className="font-semibold"
                                      style={{ color: 'var(--cal-chip-warning-text)' }}
                                    >
                                      Última do trimestre
                                    </span>
                                  </>
                                )}
                                {aula.dataOriginal && aula.dataOriginal !== aula.data && (
                                  <>
                                    {(ehEbd || cancelada || aula.ultimaDoTrimestre) && (
                                      <span aria-hidden="true">·</span>
                                    )}
                                    <span>
                                      Realocada de {formatarDataCalendario(aula.dataOriginal)}
                                    </span>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {ehProfessor && (
                          <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-[var(--cal-border-subtle)]">
                            {!cancelada && onLancarAula && (
                              <Button
                                size="sm"
                                onClick={() => onLancarAula(aula)}
                                disabled={ocupado}
                                className="!rounded-[9px] !bg-[var(--cal-accent-primary)] hover:!bg-[var(--cal-accent-primary-hover)] !text-[var(--cal-on-primary)] whitespace-nowrap"
                              >
                                <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>Lançar aula</span>
                              </Button>
                            )}
                            {!cancelada && onRealocarAula && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => onRealocarAula(aula)}
                                disabled={ocupado}
                                className="!rounded-[9px] !border-[var(--cal-border-subtle)] !bg-[var(--cal-surface)] !text-[var(--cal-text)] hover:!border-[var(--cal-accent-primary)]/50 whitespace-nowrap"
                              >
                                <ArrowRightLeft
                                  className="w-3.5 h-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>Realocar</span>
                              </Button>
                            )}
                            {ehEbd && !cancelada && onAlternarUltima && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => onAlternarUltima(aula)}
                                disabled={ocupado}
                                className="!rounded-[9px] !border-[var(--cal-border-subtle)] !bg-[var(--cal-surface)] !text-[var(--cal-text)] hover:!border-[var(--cal-accent-primary)]/50 whitespace-nowrap"
                              >
                                <Flag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>
                                  {aula.ultimaDoTrimestre
                                    ? 'Desmarcar última'
                                    : 'Última do trimestre'}
                                </span>
                              </Button>
                            )}
                            {!cancelada && onCancelarAula && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => onCancelarAula(aula)}
                                disabled={ocupado}
                                className="!rounded-[9px] !text-[var(--cal-text-secondary)] hover:!text-[var(--cal-danger-text)] hover:!bg-[var(--cal-surface)] whitespace-nowrap"
                              >
                                <Ban className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>Cancelar</span>
                              </Button>
                            )}
                            {onRemoverAula && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => onRemoverAula(aula)}
                                disabled={ocupado}
                                className="!rounded-[9px] !text-[var(--cal-text-secondary)] hover:!text-[var(--cal-danger-text)] hover:!bg-[var(--cal-surface)] whitespace-nowrap"
                              >
                                <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>Remover</span>
                              </Button>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Eventos do dia */}
              {eventos.length > 0 && (
                <div className="flex flex-col gap-2.5">
                  <p className="text-[12px] font-semibold text-[var(--cal-text-secondary)] tabular-nums">
                    Eventos ({eventos.length})
                  </p>

                  {eventos.map((ev) => {
                    const corCustom = normalizarCorEvento(ev.cor);
                    const estiloCustom = gerarEstiloChipEvento(corCustom, ehDark);
                    const dotColor = estiloCustom?.dotColor ?? 'var(--cal-chip-evento-dot)';

                    return (
                      <article
                        key={ev.id}
                        className="ebd-cal-subcard rounded-[14px] bg-[var(--cal-surface-elevated)] border border-[var(--cal-border-subtle)] p-4 flex flex-col gap-2.5 transition-colors duration-150"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              style={{ color: dotColor }}
                              className="text-[11px] leading-none font-bold shrink-0"
                              aria-hidden="true"
                            >
                              ◆
                            </span>
                            <h4 className="text-[14px] font-semibold text-[var(--cal-text)] leading-snug break-words">
                              {ev.titulo}
                            </h4>
                          </div>
                          {ev.categoria && (
                            <p className="text-[12px] text-[var(--cal-text-secondary)] mt-1 pl-4.5">
                              {ev.categoria}
                            </p>
                          )}
                        </div>

                        {ev.descricao && (
                          <p className="text-[13px] text-[var(--cal-text-secondary)] leading-relaxed pl-4.5 whitespace-pre-line">
                            {ev.descricao}
                          </p>
                        )}

                        {ehProfessor && (
                          <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-[var(--cal-border-subtle)]">
                            {onEditarEvento && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => onEditarEvento(ev)}
                                disabled={ocupado}
                                className="!rounded-[9px] !border-[var(--cal-border-subtle)] !bg-[var(--cal-surface)] !text-[var(--cal-text)] hover:!border-[var(--cal-accent-primary)]/50 whitespace-nowrap"
                              >
                                <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>Editar</span>
                              </Button>
                            )}
                            {onRemoverEvento && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => onRemoverEvento(ev)}
                                disabled={ocupado}
                                className="!rounded-[9px] !text-[var(--cal-text-secondary)] hover:!text-[var(--cal-danger-text)] hover:!bg-[var(--cal-surface)] whitespace-nowrap"
                              >
                                <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>Remover</span>
                              </Button>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </aside>
  );
}
