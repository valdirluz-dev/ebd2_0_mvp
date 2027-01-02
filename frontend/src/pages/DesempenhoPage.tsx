import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  Check,
  ChevronRight,
  FileCheck,
  Lightbulb,
  LineChart as LineChartIcon,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ErroApiException } from '../api/cliente';
import { apiDesempenhoAluno, apiSaldoAluno } from '../api/endpoints';
import type { DesempenhoAluno, SaldoResposta } from '../api/tipos';
import { Chips } from '../components/ui/Chips';
import { BarComparisonSvgCard, RadarChartCard } from '../components/ui/RadarChartCard';
import { EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { useAuth } from '../context/AuthContext';
import { formatarMensagemErro, TEXTOS_UX } from '../mensagens';
import { executarParaAlunoComFallback, formatarPercentualSeguro } from '../utils/apiHelpers';
import { formatarNumeroInteiro, rotuloGrupoCriterio } from '../utils/formatters';

export function DesempenhoPage() {
  const { usuario, saldoVersao } = useAuth();
  const [escopo, setEscopo] = useState<'GERAL' | 'TRIMESTRE_ATUAL'>('TRIMESTRE_ATUAL');
  const [desempenho, setDesempenho] = useState<DesempenhoAluno | null>(null);
  const [saldo, setSaldo] = useState<SaldoResposta | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<{ mensagem: string; requestId?: string | null } | null>(null);

  const carregar = useCallback(async () => {
    if (!usuario) return;
    setCarregando(true);
    setErro(null);
    try {
      const [desRes, salRes] = await Promise.allSettled([
        executarParaAlunoComFallback(usuario.id, (id) => apiDesempenhoAluno(id, escopo)),
        executarParaAlunoComFallback(usuario.id, (id) => apiSaldoAluno(id)),
      ]);

      if (salRes.status === 'fulfilled') {
        setSaldo(salRes.value);
      } else {
        setSaldo(null);
      }

      if (desRes.status === 'fulfilled') {
        setDesempenho(desRes.value);
      } else {
        setDesempenho(null);
        const err = desRes.reason;
        if (err instanceof ErroApiException) {
          setErro({
            mensagem: formatarMensagemErro(err.codigo, err.detalhes, err.message),
            requestId: err.status >= 500 ? err.requestId : null,
          });
        } else {
          setErro({ mensagem: formatarMensagemErro('ERRO_INTERNO') });
        }
      }
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro({
          mensagem: formatarMensagemErro(err.codigo, err.detalhes, err.message),
          requestId: err.status >= 500 ? err.requestId : null,
        });
      } else {
        setErro({ mensagem: formatarMensagemErro('ERRO_INTERNO') });
      }
    } finally {
      setCarregando(false);
    }
  }, [usuario, escopo, saldoVersao]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  if (!usuario) return null;

  const criterios = Array.isArray(desempenho?.criterios) ? desempenho.criterios : [];
  const freq = desempenho?.frequencia;
  const eleg = desempenho?.elegibilidade;
  const ultimasAulas = Array.isArray(eleg?.ultimasAulas) ? eleg.ultimasAulas : [];
  const semDados =
    desempenho &&
    (freq?.aulasTotal ?? 0) === 0 &&
    (desempenho.pontos ?? 0) === 0 &&
    criterios.length === 0;

  return (
    <div className="space-y-6">
      {carregando ? (
        <SkeletonLista quantidade={4} />
      ) : erro && !saldo ? (
        <div className="space-y-4">
          <ErrorState
            mensagem={erro.mensagem}
            requestId={erro.requestId}
            aoTentarNovamente={carregar}
          />
          <div className="ebd-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--color-text-muted)]">
              Enquanto isso, você pode acessar suas outras áreas normalmente:
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/saldo"
                className="min-h-[40px] px-3.5 rounded-[var(--radius-md)] border border-[var(--color-border)] hover:bg-[var(--color-surface-muted)] inline-flex items-center text-xs font-semibold text-[var(--color-text)]"
              >
                Saldo e extrato
              </Link>
              <Link
                to="/faltas"
                className="min-h-[40px] px-3.5 rounded-[var(--radius-md)] border border-[var(--color-border)] hover:bg-[var(--color-surface-muted)] inline-flex items-center text-xs font-semibold text-[var(--color-text)]"
              >
                Minhas faltas
              </Link>
              <Link
                to="/ranking"
                className="min-h-[40px] px-3.5 rounded-[var(--radius-md)] border border-[var(--color-border)] hover:bg-[var(--color-surface-muted)] inline-flex items-center text-xs font-semibold text-[var(--color-text)]"
              >
                Rankings
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Painel escuro de resumo (Wireframe 6.4 / 08_2 §1.1 & §2) */}
          <section className="ebd-panel-accent rounded-[var(--radius-lg)] bg-[var(--color-panel)] text-[#F5F5F0] p-5 sm:p-6 shadow-[var(--shadow-md)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-[#F5F5F0]">
                  {usuario.nomeUsuario}
                </h1>
                {desempenho?.periodo?.rotulo && (
                  <p className="text-xs font-medium text-[#C9D6E3] mt-0.5">
                    {desempenho.periodo.rotulo}
                  </p>
                )}
              </div>

              <Chips
                ariaLabel="Escopo do desempenho"
                value={escopo}
                onChange={setEscopo}
                sobreEscuro
                options={[
                  { value: 'GERAL', label: 'Geral' },
                  { value: 'TRIMESTRE_ATUAL', label: 'Trimestre atual' },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div className="ebd-glass-tile rounded-[var(--radius-md)] bg-white/10 p-4">
                <p className="text-xs font-semibold text-[#C9D6E3]">Saldo de dracmas</p>
                <p className="font-display text-[#F5F5F0] mt-1">
                  {formatarNumeroInteiro(saldo?.saldo ?? 0)}
                </p>
                <Link
                  to="/saldo"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#F5F5F0] underline mt-2 hover:opacity-90"
                >
                  Ver extrato
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="ebd-glass-tile rounded-[var(--radius-md)] bg-white/10 p-4">
                <p className="text-xs font-semibold text-[#C9D6E3]">Frequência</p>
                <p className="font-display text-[#F5F5F0] mt-1">
                  {formatarPercentualSeguro(freq?.percentual, 1, '—')}
                </p>
                <p className="text-xs text-[#C9D6E3] mt-2 tabular-nums">
                  {freq?.presencas ?? 0} de {freq?.aulasTotal ?? 0} aulas ·{' '}
                  {formatarNumeroInteiro(desempenho?.pontos ?? 0)} pts
                </p>
              </div>

              <div className="ebd-glass-tile rounded-[var(--radius-md)] bg-white/10 p-4">
                <p className="text-xs font-semibold text-[#C9D6E3]">Últimas 3 aulas</p>
                <div className="flex items-center gap-2 mt-2">
                  {ultimasAulas.length > 0 ? (
                    ultimasAulas.map((u) => {
                      const Icone =
                        u.situacao === 'P' ? Check : u.situacao === 'F' ? X : FileCheck;
                      return (
                        <span
                          key={u.aulaId}
                          title={`${u.data}: ${u.situacao}`}
                          className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] bg-white/15 px-2 py-1 text-xs font-bold text-[#F5F5F0]"
                        >
                          <Icone className="w-3.5 h-3.5" aria-hidden="true" />
                          {u.situacao}
                        </span>
                      );
                    })
                  ) : (
                    <span className="text-xs text-[#C9D6E3]">Sem aulas recentes</span>
                  )}
                </div>
                <p className="text-xs text-[#C9D6E3] mt-2">
                  {eleg?.faltouSemJustificativaNasUltimas3
                    ? 'Falta não justificada nas últimas 3'
                    : 'Sem faltas não justificadas'}
                </p>
              </div>
            </div>

            {/* Card de Requisitos de frequência (toque abre Minhas faltas) */}
            <Link
              to="/faltas"
              className="ebd-glass-tile block rounded-[var(--radius-md)] bg-white/10 hover:bg-white/15 transition-colors p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  {!eleg || eleg.elegivel ? (
                    <Check className="w-5 h-5 text-[#5FC48A] shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <X className="w-5 h-5 text-[#FF8A80] shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-[#F5F5F0]">
                      Requisitos de frequência:{' '}
                      {!eleg ? 'em acompanhamento' : eleg.elegivel ? 'cumpridos' : 'em atenção'}
                    </p>
                    <p className="text-xs text-[#C9D6E3] leading-relaxed">
                      {eleg?.faltouSemJustificativaNasUltimas3
                        ? TEXTOS_UX.elegibilidadeRisco
                        : eleg?.motivoInelegivel || TEXTOS_UX.elegibilidadeCumprida}
                    </p>
                    <p className="text-[11px] text-[#C9D6E3]/90">
                      {TEXTOS_UX.elegibilidadeApoio}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-[#C9D6E3] shrink-0 mt-1" aria-hidden="true" />
              </div>
            </Link>
          </section>

          {erro ? (
            <ErrorState
              mensagem={erro.mensagem}
              requestId={erro.requestId}
              aoTentarNovamente={carregar}
            />
          ) : semDados ? (
            <EmptyState
              icone={LineChartIcon}
              titulo={TEXTOS_UX.vazioDesempenho}
              descricao="Assim que você participar da primeira aula e receber lançamentos, sua teia de critérios e pontos fortes aparecerão aqui."
            />
          ) : (
            desempenho && (() => {
              const temDetalhesCriterios =
                criterios.length > 0 ||
                Boolean(desempenho.pontosFortes?.length) ||
                Boolean(desempenho.pontosAMelhorar?.length) ||
                Boolean(desempenho.acimaDaMediaEmTodos) ||
                Boolean(desempenho.sugestao);

              return (
                <div className="space-y-6">
                  {temDetalhesCriterios ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                      {criterios.length > 0 ? (
                        <RadarChartCard criterios={criterios} />
                      ) : (
                        <div className="ebd-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center space-y-2">
                          <LineChartIcon
                            className="w-8 h-8 text-[var(--color-primary)] mx-auto"
                            aria-hidden="true"
                          />
                          <h2 className="text-lg font-semibold text-[var(--color-text)]">
                            Resumo de pontuação
                          </h2>
                          <p className="text-sm text-[var(--color-text-muted)]">
                            Você soma{' '}
                            <strong className="text-[var(--color-primary)] tabular-nums">
                              {formatarNumeroInteiro(desempenho.pontos)} pontos
                            </strong>{' '}
                            {desempenho.posicaoDesempenho
                              ? `(${desempenho.posicaoDesempenho}º lugar no ranking de desempenho).`
                              : 'neste período.'}
                          </p>
                        </div>
                      )}

                      <div className="space-y-4">
                        {(desempenho.pontosFortes?.length || desempenho.pontosAMelhorar?.length) ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {desempenho.pontosFortes && desempenho.pontosFortes.length > 0 && (
                              <section className="ebd-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-2.5">
                                <h2 className="text-base font-bold text-[var(--color-success)]">
                                  Pontos fortes
                                </h2>
                                <ul className="space-y-2">
                                  {desempenho.pontosFortes.map((ponto, idx) => (
                                    <li
                                      key={idx}
                                      className="flex items-center gap-2 text-sm font-medium text-[var(--color-text)]"
                                    >
                                      <ArrowUp
                                        className="w-4 h-4 text-[var(--color-success)] shrink-0"
                                        aria-hidden="true"
                                      />
                                      <span>{rotuloGrupoCriterio(ponto)}</span>
                                    </li>
                                  ))}
                                </ul>
                              </section>
                            )}

                            {desempenho.pontosAMelhorar && desempenho.pontosAMelhorar.length > 0 && (
                              <section className="ebd-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-2.5">
                                <h2 className="text-base font-bold text-[var(--color-error)]">
                                  Pontos a melhorar
                                </h2>
                                <ul className="space-y-2">
                                  {desempenho.pontosAMelhorar.map((ponto, idx) => (
                                    <li
                                      key={idx}
                                      className="flex items-center gap-2 text-sm font-medium text-[var(--color-text)]"
                                    >
                                      <ArrowDown
                                        className="w-4 h-4 text-[var(--color-error)] shrink-0"
                                        aria-hidden="true"
                                      />
                                      <span>{rotuloGrupoCriterio(ponto)}</span>
                                    </li>
                                  ))}
                                </ul>
                              </section>
                            )}
                          </div>
                        ) : null}

                        {desempenho.acimaDaMediaEmTodos && (
                          <div className="rounded-[var(--radius-lg)] gradient-brand text-[#F5F5F0] p-4 flex items-center gap-3">
                            <div className="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                              <Award className="w-6 h-6" aria-hidden="true" />
                            </div>
                            <div>
                              <p className="text-sm font-bold">Aluno acima da média</p>
                              <p className="text-xs text-[#C9D6E3]">
                                Você está acima da média da turma em todos os critérios. Continue firme!
                              </p>
                            </div>
                          </div>
                        )}

                        {desempenho.sugestao && (
                          <section className="ebd-card rounded-[var(--radius-md)] border border-[var(--color-border)] border-l-4 border-l-[var(--color-warning)] bg-[var(--color-surface)] p-4 space-y-1.5">
                            <div className="flex items-center gap-2 text-[var(--color-warning)]">
                              <Lightbulb className="w-5 h-5 shrink-0" aria-hidden="true" />
                              <h2 className="text-base font-bold text-[var(--color-text)]">
                                {desempenho.sugestao.caso === 'ACIMA_MEDIA'
                                  ? 'Parabéns pelo desempenho!'
                                  : `Sugestão · ${rotuloGrupoCriterio(desempenho.sugestao.criterioGrupo ?? '')}`}
                              </h2>
                            </div>
                            <p className="text-sm text-[var(--color-text)] leading-relaxed">
                              {desempenho.sugestao.texto}
                            </p>
                          </section>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="ebd-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center space-y-2">
                      <LineChartIcon
                        className="w-8 h-8 text-[var(--color-primary)] mx-auto"
                        aria-hidden="true"
                      />
                      <h2 className="text-lg font-semibold text-[var(--color-text)]">
                        Resumo de pontuação
                      </h2>
                      <p className="text-sm text-[var(--color-text-muted)]">
                        Você soma{' '}
                        <strong className="text-[var(--color-primary)] tabular-nums">
                          {formatarNumeroInteiro(desempenho.pontos)} pontos
                        </strong>{' '}
                        {desempenho.posicaoDesempenho
                          ? `(${desempenho.posicaoDesempenho}º lugar no ranking de desempenho).`
                          : 'neste período.'}
                      </p>
                    </div>
                  )}

                  {criterios.length > 0 && (
                    <BarComparisonSvgCard
                      criterios={criterios}
                      titulo="Comparativo por critério: você × média da turma"
                    />
                  )}
                </div>
              );
            })()
          )}
        </>
      )}
    </div>
  );
}
