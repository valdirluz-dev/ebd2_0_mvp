import React, { useMemo } from 'react';
import { CalendarOff, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import type { Aula, Evento } from '../../api/tipos';
import { useTheme } from '../../context/ThemeContext';
import { dataAtualRecife } from '../../utils/formatters';
import {
  agruparItensPorDia,
  formatarDataCabecalhoDia,
  formatarMesPartes,
  formatarNomeAtividade,
  gerarEstiloChipEvento,
  normalizarCorEvento,
  rotuloContagemMes,
} from '../../utils/calendarioHelpers';

interface CalendarListViewProps {
  mes: string;
  aulas: Aula[];
  eventos: Evento[];
  diaSelecionado: string | null;
  hojeIso?: string;
  filtrando?: boolean;
  onSelecionarDia: (dataIso: string) => void;
  onMudarMes: (delta: number) => void;
  onIrParaHoje?: () => void;
  onLimparFiltros?: () => void;
}

export function CalendarListView({
  mes,
  aulas,
  eventos,
  diaSelecionado,
  hojeIso,
  filtrando = false,
  onSelecionarDia,
  onMudarMes,
  onIrParaHoje,
  onLimparFiltros,
}: CalendarListViewProps) {
  const { tema } = useTheme();
  const ehDark = tema === 'dark';
  const hoje = hojeIso ?? dataAtualRecife();
  const { mesNome, ano } = useMemo(() => formatarMesPartes(mes), [mes]);
  const estaNoMesAtual = mes === hoje.slice(0, 7);

  const grupos = useMemo(
    () => agruparItensPorDia(aulas, eventos, mes),
    [aulas, eventos, mes]
  );

  const resumoMes = useMemo(() => {
    const aulasNoMes = aulas.filter((a) => a.data.startsWith(mes)).length;
    const eventosNoMes = eventos.filter((e) => e.data.startsWith(mes)).length;
    return rotuloContagemMes(aulasNoMes, eventosNoMes);
  }, [aulas, eventos, mes]);

  return (
    <section
      aria-label={`Agenda de ${mesNome} de ${ano}`}
      className="ebd-cal-surface rounded-[18px] bg-[var(--cal-surface)] border border-[var(--cal-border-subtle)] shadow-[var(--cal-shadow-card)] p-4 sm:p-5 lg:p-6 transition-colors duration-150"
    >
      {/* Cabeçalho do mês */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-[var(--cal-border-subtle)]">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <h2 className="text-[22px] sm:text-[26px] font-bold tracking-[-0.02em] text-[var(--cal-text)] leading-tight">
              {mesNome}
            </h2>
            <span className="text-[20px] sm:text-[22px] font-medium text-[var(--cal-text-secondary)] tabular-nums leading-tight">
              {ano}
            </span>
          </div>
          <p className="text-[12px] sm:text-[13px] text-[var(--cal-text-secondary)] mt-1 tabular-nums">
            {resumoMes}
            {filtrando ? ' · filtrado' : ''}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onIrParaHoje && (
            <button
              type="button"
              onClick={onIrParaHoje}
              disabled={estaNoMesAtual && diaSelecionado === hoje}
              className="min-h-[44px] sm:min-h-[40px] px-4 rounded-[10px] border border-[var(--cal-border-subtle)] bg-[var(--cal-surface-elevated)] text-[13px] font-semibold text-[var(--cal-text)] hover:border-[var(--cal-accent-primary)]/50 hover:text-[var(--cal-accent-text)] disabled:opacity-45 disabled:cursor-default transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              Hoje
            </button>
          )}
          <div className="inline-flex items-center rounded-[10px] border border-[var(--cal-border-subtle)] bg-[var(--cal-surface-elevated)] p-0.5">
            <button
              type="button"
              onClick={() => onMudarMes(-1)}
              aria-label="Mês anterior"
              className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center rounded-[8px] text-[var(--cal-text-secondary)] hover:bg-[var(--cal-surface)] hover:text-[var(--cal-text)] transition-colors duration-150 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="w-px h-5 bg-[var(--cal-border-subtle)]" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onMudarMes(1)}
              aria-label="Próximo mês"
              className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center rounded-[8px] text-[var(--cal-text-secondary)] hover:bg-[var(--cal-surface)] hover:text-[var(--cal-text)] transition-colors duration-150 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {grupos.length === 0 ? (
        <div className="rounded-[14px] bg-[var(--cal-board-bg)] px-6 py-12 text-center flex flex-col items-center gap-3">
          <div
            className="w-12 h-12 rounded-[14px] bg-[var(--cal-surface)] border border-[var(--cal-border-subtle)] flex items-center justify-center text-[var(--cal-text-secondary)]"
            aria-hidden="true"
          >
            <CalendarOff className="w-5 h-5" />
          </div>
          <p className="text-[15px] font-semibold text-[var(--cal-text)]">
            {filtrando ? 'Nenhum item encontrado com esses filtros' : 'Nenhuma atividade neste mês'}
          </p>
          <p className="text-[13px] text-[var(--cal-text-secondary)] max-w-[320px] leading-relaxed">
            {filtrando
              ? 'Tente ajustar o termo de busca ou selecionar outra categoria.'
              : 'Navegue para outro mês para visualizar aulas e eventos agendados.'}
          </p>
          {filtrando && onLimparFiltros && (
            <button
              type="button"
              onClick={onLimparFiltros}
              className="mt-1 inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-[10px] border border-[var(--cal-border-subtle)] bg-[var(--cal-surface)] text-[13px] font-semibold text-[var(--cal-accent-text)] hover:border-[var(--cal-accent-primary)]/60 transition-colors duration-150 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Limpar filtros</span>
            </button>
          )}
        </div>
      ) : (
        <div className="cal-month-enter flex flex-col gap-3">
          {grupos.map((grupo) => {
            const { dia, diaSemana, mesNome: mesCurto } = formatarDataCabecalhoDia(grupo.dataIso);
            const ehHoje = grupo.dataIso === hoje;
            const selecionado = grupo.dataIso === diaSelecionado;

            return (
              <button
                key={grupo.dataIso}
                type="button"
                onClick={() => onSelecionarDia(grupo.dataIso)}
                aria-pressed={selecionado}
                className={`ebd-cal-cell w-full text-left rounded-[14px] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-5 transition-[background-color,box-shadow,transform] duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cal-accent-primary)] ${
                  selecionado
                    ? 'ebd-cal-cell-selected bg-[var(--cal-selected-bg)] shadow-[var(--cal-shadow-selected)]'
                    : ehHoje
                      ? 'ebd-cal-cell-today bg-[var(--cal-today-bg)] hover:bg-[var(--cal-selected-bg)]'
                      : 'bg-[var(--cal-board-bg)] hover:bg-[var(--cal-cell-hover-bg)]'
                }`}
              >
                {/* Coluna da data */}
                <div className="flex sm:flex-col items-baseline sm:items-center gap-2 sm:gap-0.5 sm:w-[76px] shrink-0">
                  <span
                    className={`inline-flex items-center justify-center tabular-nums text-[18px] sm:text-[20px] font-bold leading-none ${
                      ehHoje
                        ? 'min-w-[36px] h-[36px] px-2 rounded-[10px] bg-[var(--cal-today-badge-bg)] text-[var(--cal-today-badge-text)]'
                        : 'text-[var(--cal-text)]'
                    }`}
                  >
                    {dia}
                  </span>
                  <span className="text-[12px] font-medium text-[var(--cal-text-secondary)]">
                    {diaSemana.split('-')[0]}
                    <span className="sm:hidden"> · {mesCurto}</span>
                  </span>
                </div>

                {/* Lista de aulas e eventos do dia */}
                <div className="flex-1 min-w-0 flex flex-col gap-2">
                  {grupo.aulas.map((aula) => {
                    const cancelada = aula.status === 'CANCELADA';
                    const ehEbd = aula.tipo === 'EBD';
                    const bg = cancelada
                      ? 'var(--cal-chip-cancelada-bg)'
                      : ehEbd
                        ? 'var(--cal-chip-ebd-bg)'
                        : 'var(--cal-chip-doutrina-bg)';
                    const color = cancelada
                      ? 'var(--cal-chip-cancelada-text)'
                      : ehEbd
                        ? 'var(--cal-chip-ebd-text)'
                        : 'var(--cal-chip-doutrina-text)';
                    const dot = cancelada
                      ? 'var(--cal-chip-cancelada-dot)'
                      : ehEbd
                        ? 'var(--cal-chip-ebd-dot)'
                        : 'var(--cal-chip-doutrina-dot)';
                    const simbolo = cancelada ? '✕' : ehEbd ? '●' : '▲';

                    return (
                      <div
                        key={aula.id}
                        style={{ backgroundColor: bg, color }}
                        className="rounded-[10px] px-3 py-2 flex items-center justify-between gap-2 min-w-0"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            style={{ color: dot }}
                            className="text-[10px] font-bold shrink-0"
                            aria-hidden="true"
                          >
                            {simbolo}
                          </span>
                          <span
                            className={`text-[13px] font-semibold truncate ${
                              cancelada ? 'line-through opacity-85' : ''
                            }`}
                          >
                            {formatarNomeAtividade(aula.tipo)}
                          </span>
                        </div>
                        {(cancelada || aula.ultimaDoTrimestre || ehEbd) && (
                          <span className="text-[11px] font-medium opacity-85 shrink-0 whitespace-nowrap">
                            {cancelada
                              ? ehEbd
                                ? 'Cancelada'
                                : 'Cancelado'
                              : aula.ultimaDoTrimestre
                                ? 'Última do trimestre'
                                : 'Escola Bíblica'}
                          </span>
                        )}
                      </div>
                    );
                  })}

                  {grupo.eventos.map((ev) => {
                    const corCustom = normalizarCorEvento(ev.cor);
                    const estiloCustom = gerarEstiloChipEvento(corCustom, ehDark);
                    const bg = estiloCustom?.backgroundColor ?? 'var(--cal-chip-evento-bg)';
                    const color = estiloCustom?.color ?? 'var(--cal-chip-evento-text)';
                    const dot = estiloCustom?.dotColor ?? 'var(--cal-chip-evento-dot)';

                    return (
                      <div
                        key={ev.id}
                        style={{ backgroundColor: bg, color }}
                        className="rounded-[10px] px-3 py-2 flex items-center justify-between gap-2 min-w-0"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            style={{ color: dot }}
                            className="text-[10px] font-bold shrink-0"
                            aria-hidden="true"
                          >
                            ◆
                          </span>
                          <span className="text-[13px] font-semibold truncate">{ev.titulo}</span>
                        </div>
                        {ev.categoria && (
                          <span className="text-[11px] font-medium opacity-85 shrink-0 max-w-[140px] truncate">
                            {ev.categoria}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
