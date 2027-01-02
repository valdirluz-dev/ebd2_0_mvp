import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Aula, Evento } from '../../api/tipos';
import { useTheme } from '../../context/ThemeContext';
import { dataAtualRecife } from '../../utils/formatters';
import {
  formatarMesPartes,
  formatarNomeAtividade,
  gerarEstiloChipEvento,
  gerarGradeMensal,
  normalizarCorEvento,
  rotuloContagemMes,
} from '../../utils/calendarioHelpers';

interface MonthCalendarProps {
  mes: string;
  aulas: Aula[];
  eventos: Evento[];
  diaSelecionado: string | null;
  hojeIso?: string;
  filtrando?: boolean;
  onSelecionarDia: (dataIso: string, mesDoDia?: string) => void;
  onMudarMes: (delta: number) => void;
  onIrParaHoje?: () => void;
  acaoCabecalho?: React.ReactNode;
}

const DIAS_SEMANA = [
  { curto: 'D', completo: 'Dom', aria: 'Domingo' },
  { curto: 'S', completo: 'Seg', aria: 'Segunda-feira' },
  { curto: 'T', completo: 'Ter', aria: 'Terça-feira' },
  { curto: 'Q', completo: 'Qua', aria: 'Quarta-feira' },
  { curto: 'Q', completo: 'Qui', aria: 'Quinta-feira' },
  { curto: 'S', completo: 'Sex', aria: 'Sexta-feira' },
  { curto: 'S', completo: 'Sáb', aria: 'Sábado' },
];

type ItemChipDia = {
  id: string;
  chave: string;
  tipoSemantica: 'EBD' | 'DOUTRINA' | 'CANCELADA' | 'EVENTO';
  simbolo: '●' | '▲' | '✕' | '◆';
  titulo: string;
  rotuloCurto: string;
  corCustomizada?: string;
};

function obterEstiloChipPadrao(tipo: ItemChipDia['tipoSemantica']): {
  bg: string;
  text: string;
  dot: string;
} {
  switch (tipo) {
    case 'EBD':
      return {
        bg: 'var(--cal-chip-ebd-bg)',
        text: 'var(--cal-chip-ebd-text)',
        dot: 'var(--cal-chip-ebd-dot)',
      };
    case 'DOUTRINA':
      return {
        bg: 'var(--cal-chip-doutrina-bg)',
        text: 'var(--cal-chip-doutrina-text)',
        dot: 'var(--cal-chip-doutrina-dot)',
      };
    case 'CANCELADA':
      return {
        bg: 'var(--cal-chip-cancelada-bg)',
        text: 'var(--cal-chip-cancelada-text)',
        dot: 'var(--cal-chip-cancelada-dot)',
      };
    default:
      return {
        bg: 'var(--cal-chip-evento-bg)',
        text: 'var(--cal-chip-evento-text)',
        dot: 'var(--cal-chip-evento-dot)',
      };
  }
}

export function MonthCalendar({
  mes,
  aulas,
  eventos,
  diaSelecionado,
  hojeIso,
  filtrando = false,
  onSelecionarDia,
  onMudarMes,
  onIrParaHoje,
  acaoCabecalho,
}: MonthCalendarProps) {
  const { tema } = useTheme();
  const ehDark = tema === 'dark';
  const hoje = hojeIso ?? dataAtualRecife();
  const { mesNome, ano } = useMemo(() => formatarMesPartes(mes), [mes]);
  const celulas = useMemo(() => gerarGradeMensal(mes, hoje), [mes, hoje]);
  const estaNoMesAtual = mes === hoje.slice(0, 7);

  const itensPorDia = useMemo(() => {
    const mapa = new Map<string, ItemChipDia[]>();

    for (const a of aulas) {
      const lista = mapa.get(a.data) ?? [];
      const nomeAtividade = formatarNomeAtividade(a.tipo);
      if (a.status === 'CANCELADA') {
        lista.push({
          id: a.id,
          chave: `aula-${a.id}`,
          tipoSemantica: 'CANCELADA',
          simbolo: '✕',
          titulo:
            a.tipo === 'EBD' ? `${nomeAtividade} cancelada` : `${nomeAtividade} cancelado`,
          rotuloCurto: nomeAtividade,
        });
      } else if (a.tipo === 'EBD') {
        lista.push({
          id: a.id,
          chave: `aula-${a.id}`,
          tipoSemantica: 'EBD',
          simbolo: '●',
          titulo: a.ultimaDoTrimestre ? `${nomeAtividade} · Última do trimestre` : nomeAtividade,
          rotuloCurto: nomeAtividade,
        });
      } else {
        lista.push({
          id: a.id,
          chave: `aula-${a.id}`,
          tipoSemantica: 'DOUTRINA',
          simbolo: '▲',
          titulo: nomeAtividade,
          rotuloCurto: nomeAtividade,
        });
      }
      mapa.set(a.data, lista);
    }

    for (const ev of eventos) {
      const lista = mapa.get(ev.data) ?? [];
      lista.push({
        id: ev.id,
        chave: `ev-${ev.id}`,
        tipoSemantica: 'EVENTO',
        simbolo: '◆',
        titulo: ev.titulo,
        rotuloCurto: ev.titulo,
        corCustomizada: normalizarCorEvento(ev.cor),
      });
      mapa.set(ev.data, lista);
    }

    return mapa;
  }, [aulas, eventos]);

  const resumoMes = useMemo(() => {
    const aulasNoMes = aulas.filter((a) => a.data.startsWith(mes)).length;
    const eventosNoMes = eventos.filter((e) => e.data.startsWith(mes)).length;
    return rotuloContagemMes(aulasNoMes, eventosNoMes);
  }, [aulas, eventos, mes]);

  return (
    <section
      aria-label={`Calendário de ${mesNome} de ${ano}`}
      className="ebd-cal-surface rounded-[18px] bg-[var(--cal-surface)] border border-[var(--cal-border-subtle)] shadow-[var(--cal-shadow-card)] p-4 sm:p-5 lg:p-6 transition-colors duration-150"
    >
      {/* Cabeçalho do mês */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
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
              className="min-h-[44px] sm:min-h-[40px] px-4 rounded-[10px] border border-[var(--cal-border-subtle)] bg-[var(--cal-surface-elevated)] text-[13px] font-semibold text-[var(--cal-text)] hover:border-[var(--cal-accent-primary)]/50 hover:text-[var(--cal-accent-text)] disabled:opacity-45 disabled:cursor-default transition-[background-color,border-color,color] duration-150 cursor-pointer whitespace-nowrap"
            >
              Hoje
            </button>
          )}

          <div className="inline-flex items-center rounded-[10px] border border-[var(--cal-border-subtle)] bg-[var(--cal-surface-elevated)] p-0.5">
            <button
              type="button"
              onClick={() => onMudarMes(-1)}
              aria-label="Mês anterior"
              title="Mês anterior"
              className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center rounded-[8px] text-[var(--cal-text-secondary)] hover:bg-[var(--cal-surface)] hover:text-[var(--cal-text)] transition-colors duration-150 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="w-px h-5 bg-[var(--cal-border-subtle)]" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onMudarMes(1)}
              aria-label="Próximo mês"
              title="Próximo mês"
              className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center rounded-[8px] text-[var(--cal-text-secondary)] hover:bg-[var(--cal-surface)] hover:text-[var(--cal-text)] transition-colors duration-150 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {acaoCabecalho}
        </div>
      </div>

      {/* Dias da semana */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mb-2 px-0.5" role="row">
        {DIAS_SEMANA.map((diaSemana, idx) => (
          <div
            key={diaSemana.aria}
            role="columnheader"
            aria-label={diaSemana.aria}
            className={`text-center text-[12px] font-semibold py-1.5 ${
              idx === 0 || idx === 6
                ? 'text-[var(--cal-text-subtle)]'
                : 'text-[var(--cal-text-secondary)]'
            }`}
          >
            <span className="sm:hidden">{diaSemana.curto}</span>
            <span className="hidden sm:inline">{diaSemana.completo}</span>
          </div>
        ))}
      </div>

      {/* Grade mensal Quatic: células em cartões discretos sem excesso de bordas */}
      <div
        key={mes}
        className="ebd-cal-board cal-month-enter grid grid-cols-7 gap-1.5 sm:gap-2 rounded-[14px] bg-[var(--cal-board-bg)] p-1.5 sm:p-2"
        role="grid"
        aria-label={`Dias de ${mesNome} de ${ano}`}
      >
        {celulas.map((celula) => {
          const itens = celula.foraDoMes ? [] : (itensPorDia.get(celula.dataIso) ?? []);
          const selecionado = diaSelecionado === celula.dataIso;
          const maxDesktop = 2;
          const itensVisiveisDesktop = itens.slice(0, maxDesktop);
          const excedenteDesktop = Math.max(0, itens.length - maxDesktop);
          const maxMobile = 3;
          const itensVisiveisMobile = itens.slice(0, maxMobile);
          const excedenteMobile = Math.max(0, itens.length - maxMobile);

          const descricaoAcessivel = [
            `Dia ${celula.dia}`,
            celula.foraDoMes ? 'de outro mês' : '',
            celula.ehHoje ? 'hoje' : '',
            itens.length > 0
              ? itens.map((it) => it.titulo).join(', ')
              : !celula.foraDoMes
                ? 'sem registros'
                : '',
          ]
            .filter(Boolean)
            .join(', ');

          return (
            <button
              key={celula.dataIso}
              type="button"
              onClick={() =>
                onSelecionarDia(celula.dataIso, celula.foraDoMes ? celula.mesIso : undefined)
              }
              aria-label={descricaoAcessivel}
              aria-pressed={selecionado}
              aria-current={celula.ehHoje ? 'date' : undefined}
              className={`ebd-cal-cell group relative flex flex-col items-start justify-start rounded-[10px] sm:rounded-[12px] min-h-[56px] sm:min-h-[88px] lg:min-h-[90px] p-1.5 sm:p-2 text-left transition-[background-color,box-shadow,transform] duration-150 cursor-pointer active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cal-accent-primary)] overflow-hidden ${
                selecionado
                  ? 'ebd-cal-cell-selected bg-[var(--cal-selected-bg)] shadow-[var(--cal-shadow-selected)] z-[1]'
                  : celula.ehHoje
                    ? 'ebd-cal-cell-today bg-[var(--cal-today-bg)] shadow-[var(--cal-shadow-cell)] hover:bg-[var(--cal-selected-bg)]'
                    : celula.foraDoMes
                      ? 'ebd-cal-cell-outside bg-[var(--cal-cell-outside-bg)] opacity-75 hover:opacity-100 hover:bg-[var(--cal-cell-hover-bg)]'
                      : 'bg-[var(--cal-cell-bg)] shadow-[var(--cal-shadow-cell)] hover:bg-[var(--cal-cell-hover-bg)]'
              }`}
            >
              {/* Número do dia no canto superior esquerdo */}
              <div className="w-full flex items-center justify-between gap-1 shrink-0">
                <span
                  className={`inline-flex items-center justify-center tabular-nums leading-none text-[12px] sm:text-[13px] transition-colors duration-150 ${
                    celula.ehHoje
                      ? 'min-w-[24px] h-[24px] px-1.5 rounded-[7px] bg-[var(--cal-today-badge-bg)] text-[var(--cal-today-badge-text)] font-bold'
                      : selecionado
                        ? 'font-bold text-[var(--cal-accent-text)]'
                        : celula.foraDoMes
                          ? 'font-normal text-[var(--cal-text-subtle)]'
                          : 'font-semibold text-[var(--cal-text)] group-hover:text-[var(--cal-accent-text)]'
                  }`}
                >
                  {celula.dia}
                </span>
              </div>

              {/* Mobile: marcadores semânticos coloridos compactos */}
              {!celula.foraDoMes && itens.length > 0 && (
                <>
                  <span
                    aria-hidden="true"
                    className="sm:hidden mt-auto w-full flex flex-wrap items-center justify-start gap-1 leading-none text-[10px] pt-1"
                  >
                    {itensVisiveisMobile.map((it) => {
                      const padrao = obterEstiloChipPadrao(it.tipoSemantica);
                      const custom =
                        it.tipoSemantica === 'EVENTO'
                          ? gerarEstiloChipEvento(it.corCustomizada, ehDark)
                          : undefined;
                      return (
                        <span
                          key={it.chave}
                          style={{ color: custom?.dotColor ?? padrao.dot }}
                          className="font-bold"
                        >
                          {it.simbolo}
                        </span>
                      );
                    })}
                    {excedenteMobile > 0 && (
                      <span className="text-[10px] font-semibold text-[var(--cal-text-secondary)] tabular-nums">
                        +{excedenteMobile}
                      </span>
                    )}
                  </span>

                  {/* Tablet / Desktop: etiquetas coloridas (event chips) estilo Quatic */}
                  <span
                    aria-hidden="true"
                    className="hidden sm:flex flex-col gap-1 w-full mt-2 min-w-0"
                  >
                    {itensVisiveisDesktop.map((it) => {
                      const padrao = obterEstiloChipPadrao(it.tipoSemantica);
                      const custom =
                        it.tipoSemantica === 'EVENTO'
                          ? gerarEstiloChipEvento(it.corCustomizada, ehDark)
                          : undefined;

                      return (
                        <span
                          key={it.chave}
                          title={it.titulo}
                          style={{
                            backgroundColor: custom?.backgroundColor ?? padrao.bg,
                            color: custom?.color ?? padrao.text,
                          }}
                          className={`flex items-center gap-1.5 min-w-0 w-full rounded-[6px] px-1.5 py-[3px] text-[11px] leading-[1.25] font-medium ${
                            it.tipoSemantica === 'CANCELADA' ? 'line-through opacity-85' : ''
                          }`}
                        >
                          <span
                            style={{ color: custom?.dotColor ?? padrao.dot }}
                            className="text-[9px] leading-none shrink-0 font-bold"
                          >
                            {it.simbolo}
                          </span>
                          <span className="truncate">{it.rotuloCurto}</span>
                        </span>
                      );
                    })}
                    {excedenteDesktop > 0 && (
                      <span className="text-[11px] font-semibold text-[var(--cal-accent-text)] pl-1 tabular-nums leading-tight">
                        +{excedenteDesktop} {excedenteDesktop === 1 ? 'evento' : 'eventos'}
                      </span>
                    )}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>

      {/* Legenda discreta e semântica */}
      <div
        aria-label="Legenda dos indicadores do calendário"
        className="mt-4 pt-3.5 border-t border-[var(--cal-border-subtle)] flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] sm:text-[13px] text-[var(--cal-text-secondary)]"
      >
        <span className="inline-flex items-center gap-2 whitespace-nowrap">
          <span
            className="text-[10px] font-bold"
            style={{ color: 'var(--cal-chip-ebd-dot)' }}
            aria-hidden="true"
          >
            ●
          </span>
          <span>EBD</span>
        </span>
        <span className="inline-flex items-center gap-2 whitespace-nowrap">
          <span
            className="text-[10px] font-bold"
            style={{ color: 'var(--cal-chip-doutrina-dot)' }}
            aria-hidden="true"
          >
            ▲
          </span>
          <span>Culto de Doutrina</span>
        </span>
        <span className="inline-flex items-center gap-2 whitespace-nowrap">
          <span
            className="text-[10px] font-bold"
            style={{ color: 'var(--cal-chip-evento-dot)' }}
            aria-hidden="true"
          >
            ◆
          </span>
          <span>Evento</span>
        </span>
        <span className="inline-flex items-center gap-2 whitespace-nowrap">
          <span
            className="text-[10px] font-bold"
            style={{ color: 'var(--cal-chip-cancelada-dot)' }}
            aria-hidden="true"
          >
            ✕
          </span>
          <span>Cancelada</span>
        </span>
      </div>
    </section>
  );
}
