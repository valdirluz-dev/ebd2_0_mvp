import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Award, CalendarRange, CheckCircle2, XCircle } from 'lucide-react';
import { ErroApiException } from '../api/cliente';
import { apiListarPeriodos, apiResultadoPeriodo } from '../api/endpoints';
import type { Periodo, ResultadoPeriodoItem } from '../api/tipos';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/FormFields';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { formatarMensagemErro } from '../mensagens';
import { formatarPercentualSeguro } from '../utils/apiHelpers';
import { formatarNumeroInteiro } from '../utils/formatters';

export function PremiacaoPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [periodos, setPeriodos] = useState<Periodo[]>([]);
  const [periodoId, setPeriodoId] = useState(searchParams.get('periodoId') ?? '');
  const [resultado, setResultado] = useState<ResultadoPeriodoItem[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [carregandoRes, setCarregandoRes] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const carregarPeriodos = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const lista = await apiListarPeriodos();
      setPeriodos(lista);
      if (!periodoId && lista.length > 0) {
        const atual = lista.find((p) => p.atual) ?? lista[0];
        setPeriodoId(atual.id);
        setSearchParams({ periodoId: atual.id }, { replace: true });
      }
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErro(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setCarregando(false);
    }
  }, [periodoId, setSearchParams]);

  useEffect(() => {
    void carregarPeriodos();
  }, [carregarPeriodos]);

  const carregarResultado = useCallback(async (id: string) => {
    if (!id) return;
    setCarregandoRes(true);
    setErro(null);
    try {
      const res = await apiResultadoPeriodo(id);
      setResultado(Array.isArray(res) ? res : []);
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErro(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setCarregandoRes(false);
    }
  }, []);

  useEffect(() => {
    if (periodoId) {
      void carregarResultado(periodoId);
    }
  }, [periodoId, carregarResultado]);

  const periodoAtual = periodos.find((p) => p.id === periodoId) ?? null;
  const premiados = resultado.filter(
    (r) => r.premiado || (r.elegivel && r.posicao !== null && r.posicao <= 3)
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        titulo="Premiação e histórico"
        subtitulo={
          periodoAtual?.encerradoEm
            ? `${periodoAtual.rotulo} · Resultado arquivado`
            : periodoAtual
              ? `${periodoAtual.rotulo} · Prévia ao vivo`
              : undefined
        }
      />

      {carregando ? (
        <SkeletonLista quantidade={4} />
      ) : erro ? (
        <ErrorState
          mensagem={erro}
          aoTentarNovamente={() =>
            periodoId ? carregarResultado(periodoId) : carregarPeriodos()
          }
        />
      ) : periodos.length === 0 ? (
        <EmptyState
          icone={CalendarRange}
          titulo="Nenhum trimestre cadastrado"
          descricao="Crie um trimestre em Períodos para acompanhar a elegibilidade e premiação da turma."
          acao={
            <Link to="/periodos">
              <Button>Ir para Períodos</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="w-full sm:max-w-xs">
              <Select
                label="Trimestre"
                value={periodoId}
                onChange={(e) => {
                  setPeriodoId(e.target.value);
                  setSearchParams({ periodoId: e.target.value }, { replace: true });
                }}
                options={periodos.map((p) => ({
                  value: p.id,
                  label: `${p.rotulo}${p.encerradoEm ? ' (Encerrado)' : ' (Aberto)'}`,
                }))}
              />
            </div>
            {periodoAtual?.encerradoEm && (
              <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-semibold bg-[var(--badge-neutral-bg)] text-[var(--badge-neutral-text)]">
                Resultado arquivado
              </span>
            )}
          </div>

          {carregandoRes ? (
            <SkeletonLista quantidade={5} />
          ) : resultado.length === 0 ? (
            <EmptyState
              icone={Award}
              titulo="Sem dados para este trimestre"
              descricao="Ainda não há registros de frequência ou pontuação para exibir neste período."
              acao={
                <Link to="/aulas/lancar">
                  <Button variant="outline">Lançar aula</Button>
                </Link>
              }
            />
          ) : (
            <>
              {premiados.length > 0 && (
                <section>
                  <h2 className="text-lg font-bold text-[var(--color-text)] mb-3">
                    Top 3 elegíveis ao prêmio
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {premiados.map((p) => (
                      <div
                        key={p.alunoId}
                        className="rounded-[var(--radius-lg)] border-[3px] border-[var(--color-rank-gold)] bg-[var(--color-surface)] p-4 flex flex-col gap-1.5 shadow-[var(--shadow-sm)]"
                      >
                        <div className="flex items-center gap-2 text-[var(--color-rank-gold)] font-bold">
                          <Award className="w-5 h-5" aria-hidden="true" />
                          <span className="tabular-nums">
                            {p.posicao !== null ? `${p.posicao}º lugar` : 'Premiado'}
                          </span>
                        </div>
                        <p className="text-base font-bold text-[var(--color-text)]">
                          @{p.nomeUsuario}
                        </p>
                        <p className="text-sm text-[var(--color-text-muted)] tabular-nums">
                          {formatarNumeroInteiro(p.pontos)} pontos ·{' '}
                          {p.percentualFrequencia !== null && p.percentualFrequencia !== undefined
                            ? `${formatarPercentualSeguro(p.percentualFrequencia, 0, 'n/d')} freq.`
                            : 'n/d'}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-x-auto shadow-[var(--shadow-sm)]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-muted)]/60 text-xs font-semibold text-[var(--color-text-muted)]">
                      <th className="py-3 px-4">Pos.</th>
                      <th className="py-3 px-4">Usuário</th>
                      <th className="py-3 px-4 text-right">Pontos</th>
                      <th className="py-3 px-4 text-right">Presenças</th>
                      <th className="py-3 px-4 text-right">Freq.</th>
                      <th className="py-3 px-4">Elegibilidade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resultado.map((r) => (
                      <tr
                        key={r.alunoId}
                        className="border-b border-[var(--color-border)] last:border-b-0"
                      >
                        <td className="py-3 px-4 font-bold tabular-nums text-sm">
                          {r.posicao !== null ? `${r.posicao}º` : '—'}
                        </td>
                        <td className="py-3 px-4 text-sm font-semibold text-[var(--color-text)]">
                          <Link
                            to={`/alunos/${r.alunoId}`}
                            className="text-[var(--color-primary)] hover:underline"
                          >
                            @{r.nomeUsuario}
                          </Link>
                        </td>
                        <td className="py-3 px-4 text-right text-sm font-bold tabular-nums text-[var(--color-primary)]">
                          {formatarNumeroInteiro(r.pontos)}
                        </td>
                        <td className="py-3 px-4 text-right text-sm tabular-nums">
                          {formatarNumeroInteiro(r.presencas)}
                        </td>
                        <td className="py-3 px-4 text-right text-sm tabular-nums">
                          {formatarPercentualSeguro(r.percentualFrequencia, 0, 'n/d')}
                        </td>
                        <td className="py-3 px-4 text-sm">
                          {r.elegivel ? (
                            <span className="inline-flex items-center gap-1.5 text-[var(--color-success)] font-semibold">
                              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                              Elegível
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[var(--color-error)] font-medium">
                              <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>{r.motivoInelegivel ?? 'Inelegível'}</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
