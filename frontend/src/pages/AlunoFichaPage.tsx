import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  CalendarCheck,
  Coins,
  Lightbulb,
  LogOut,
  ShoppingBag,
  Sparkles,
  UserX,
} from 'lucide-react';
import { ErroApiException } from '../api/cliente';
import {
  apiBadgesDoAluno,
  apiDesempenhoAluno,
  apiEncerrarSessoesAluno,
  apiExtratoAluno,
  apiFrequenciasDoAluno,
  apiObterAluno,
  apiPedidosDoAluno,
  apiRemoverBadge,
} from '../api/endpoints';
import type {
  AlunoFicha,
  DesempenhoAluno,
  FrequenciaAluno,
  ItemExtrato,
  Pagina,
  Pedido,
  PerfilBadgeItem,
} from '../api/tipos';
import { Avatar } from '../components/ui/Avatar';
import { BadgesGrid } from '../components/ui/BadgesGrid';
import { Button } from '../components/ui/Button';
import { Chips } from '../components/ui/Chips';
import { Dialog } from '../components/ui/Dialog';
import { ExtratoItemRow } from '../components/ui/ExtratoItem';
import { PageHeader } from '../components/ui/PageHeader';
import { BarComparisonSvgCard, RadarChartCard } from '../components/ui/RadarChartCard';
import { EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { StatusBadge } from '../components/ui/StatusBadge';
import { TabContent, Tabs } from '../components/ui/Tabs';
import { useToast } from '../components/ui/Toast';
import { formatarMensagemErro, TEXTOS_UX } from '../mensagens';
import { ehUuid, formatarPercentualSeguro } from '../utils/apiHelpers';
import {
  formatarDataCalendario,
  formatarDataHoraRecife,
  formatarNumeroInteiro,
  rotuloGrupoCriterio,
} from '../utils/formatters';

export function AlunoFichaPage() {
  const { id } = useParams<{ id: string }>();
  const { mostrarToast } = useToast();

  const [aba, setAba] = useState<'desempenho' | 'extrato' | 'frequencias' | 'pedidos' | 'perfil'>(
    'desempenho'
  );
  const [escopo, setEscopo] = useState<'TRIMESTRE_ATUAL' | 'GERAL'>('TRIMESTRE_ATUAL');
  const [ficha, setFicha] = useState<AlunoFicha | null>(null);
  const [badgesAluno, setBadgesAluno] = useState<PerfilBadgeItem[]>([]);
  const [desempenho, setDesempenho] = useState<DesempenhoAluno | null>(null);
  const [extrato, setExtrato] = useState<Pagina<ItemExtrato> | null>(null);
  const [frequencias, setFrequencias] = useState<FrequenciaAluno[]>([]);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [paginaExt, setPaginaExt] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [idInvalido, setIdInvalido] = useState(false);
  const [erro, setErro] = useState<{ mensagem: string; requestId?: string | null } | null>(null);
  const [erroDesempenho, setErroDesempenho] = useState<{ mensagem: string; requestId?: string | null } | null>(null);
  const [erroFrequencias, setErroFrequencias] = useState<{ mensagem: string; requestId?: string | null } | null>(null);
  const [erroPedidos, setErroPedidos] = useState<{ mensagem: string; requestId?: string | null } | null>(null);
  const [erroBadges, setErroBadges] = useState<{ mensagem: string; requestId?: string | null } | null>(null);

  const [badgeRemover, setBadgeRemover] = useState<PerfilBadgeItem | null>(null);
  const [removendoBadge, setRemovendoBadge] = useState(false);
  const [encerrandoSessoes, setEncerrandoSessoes] = useState(false);

  const carregar = useCallback(async () => {
    if (!id) return;
    if (!ehUuid(id)) {
      setIdInvalido(true);
      setCarregando(false);
      setErro(null);
      return;
    }

    setIdInvalido(false);
    setCarregando(true);
    setErro(null);
    setErroDesempenho(null);
    setErroFrequencias(null);
    setErroPedidos(null);
    setErroBadges(null);
    try {
      const [fRes, bRes, dRes, extRes, freqRes, pedRes] = await Promise.allSettled([
        apiObterAluno(id),
        apiBadgesDoAluno(id),
        apiDesempenhoAluno(id, escopo),
        apiExtratoAluno(id, { page: paginaExt, size: 20 }),
        apiFrequenciasDoAluno(id),
        apiPedidosDoAluno(id, { page: 0, size: 30 }),
      ]);

      if (fRes.status === 'rejected') {
        throw fRes.reason;
      }

      setFicha(fRes.value);
      if (bRes.status === 'fulfilled') {
        setBadgesAluno(bRes.value);
      } else {
        setBadgesAluno([]);
        const r = bRes.reason;
        setErroBadges(
          r instanceof ErroApiException
            ? { mensagem: formatarMensagemErro(r.codigo, r.detalhes, r.message), requestId: r.status >= 500 ? r.requestId : null }
            : { mensagem: formatarMensagemErro('ERRO_INTERNO') }
        );
      }
      if (dRes.status === 'fulfilled') {
        setDesempenho(dRes.value);
      } else {
        setDesempenho(null);
        const r = dRes.reason;
        setErroDesempenho(
          r instanceof ErroApiException
            ? { mensagem: formatarMensagemErro(r.codigo, r.detalhes, r.message), requestId: r.status >= 500 ? r.requestId : null }
            : { mensagem: formatarMensagemErro('ERRO_INTERNO') }
        );
      }
      if (extRes.status === 'fulfilled') setExtrato(extRes.value);
      if (freqRes.status === 'fulfilled') {
        setFrequencias(Array.isArray(freqRes.value) ? freqRes.value : []);
      } else {
        setFrequencias([]);
        const r = freqRes.reason;
        setErroFrequencias(
          r instanceof ErroApiException
            ? { mensagem: formatarMensagemErro(r.codigo, r.detalhes, r.message), requestId: r.status >= 500 ? r.requestId : null }
            : { mensagem: formatarMensagemErro('ERRO_INTERNO') }
        );
      }
      if (pedRes.status === 'fulfilled') {
        setPedidos(pedRes.value.content);
      } else {
        setPedidos([]);
        const r = pedRes.reason;
        setErroPedidos(
          r instanceof ErroApiException
            ? { mensagem: formatarMensagemErro(r.codigo, r.detalhes, r.message), requestId: r.status >= 500 ? r.requestId : null }
            : { mensagem: formatarMensagemErro('ERRO_INTERNO') }
        );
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
  }, [id, escopo, paginaExt]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function confirmarRemocaoBadge() {
    if (!id || !ficha || !badgeRemover) return;
    setRemovendoBadge(true);
    try {
      await apiRemoverBadge(id, badgeRemover.id);
      mostrarToast(
        `Badge removido de @${ficha.nomeUsuario}. Ele não volta sozinho; você pode concedê-lo de novo.`,
        'sucesso'
      );
      setBadgeRemover(null);
      await carregar();
    } catch (err) {
      if (err instanceof ErroApiException) {
        mostrarToast(formatarMensagemErro(err.codigo, err.detalhes, err.message), 'erro');
      } else {
        mostrarToast(formatarMensagemErro('ERRO_INTERNO'), 'erro');
      }
    } finally {
      setRemovendoBadge(false);
    }
  }

  async function aoEncerrarSessoes() {
    if (!id || !ficha) return;
    setEncerrandoSessoes(true);
    try {
      await apiEncerrarSessoesAluno(id);
      mostrarToast(`Sessões de @${ficha.nomeUsuario} encerradas.`, 'sucesso');
    } catch (err) {
      if (err instanceof ErroApiException) {
        mostrarToast(formatarMensagemErro(err.codigo, err.detalhes, err.message), 'erro');
      } else {
        mostrarToast(formatarMensagemErro('ERRO_INTERNO'), 'erro');
      }
    } finally {
      setEncerrandoSessoes(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        titulo="Ficha do aluno"
        voltarPara="/alunos"
        acoes={
          ficha ? (
            <>
              <Button
                size="sm"
                variant="outline"
                loading={encerrandoSessoes}
                onClick={aoEncerrarSessoes}
              >
                <LogOut className="w-4 h-4" />
                Encerrar sessões
              </Button>
              <Link to={`/dracmas?alunoId=${ficha.id}`}>
                <Button size="sm">
                  <Coins className="w-4 h-4" />
                  Gerenciar dracmas
                </Button>
              </Link>
            </>
          ) : undefined
        }
      />

      {carregando ? (
        <SkeletonLista quantidade={5} />
      ) : idInvalido ? (
        <EmptyState
          icone={UserX}
          titulo="Aluno não encontrado"
          descricao="O identificador informado não corresponde a um aluno cadastrado no servidor."
          acao={
            <Link to="/alunos">
              <Button>Ir para lista de alunos</Button>
            </Link>
          }
          acaoSecundaria={
            <Link to="/estatisticas">
              <Button variant="outline">Voltar às estatísticas</Button>
            </Link>
          }
        />
      ) : erro || !ficha ? (
        <ErrorState
          mensagem={erro?.mensagem ?? formatarMensagemErro('NAO_ENCONTRADO')}
          requestId={erro?.requestId}
          aoTentarNovamente={carregar}
        />
      ) : (
        <>
          <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 flex flex-wrap items-center justify-between gap-4 shadow-[var(--shadow-sm)]">
            <div className="flex items-center gap-4 min-w-0">
              <Avatar fotoUrl={ficha.fotoUrl} nomeOuUsuario={ficha.nomeUsuario} size="lg" />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl font-bold text-[var(--color-text)] truncate">
                    {ficha.nome}
                  </h2>
                  {!ficha.ativo && <StatusBadge status="INATIVO" />}
                </div>
                <p className="text-sm text-[var(--color-text-muted)]">
                  @{ficha.nomeUsuario} · Nascimento: {formatarDataCalendario(ficha.dataNascimento)}
                </p>
                {ficha.bio && (
                  <p className="text-sm text-[var(--color-text)] mt-1">{ficha.bio}</p>
                )}
              </div>
            </div>

            <div className="rounded-[var(--radius-md)] bg-[var(--color-panel)] text-white px-5 py-3">
              <p className="text-xs text-white/80">Saldo atual</p>
              <p className="text-2xl font-bold tabular-nums">
                {formatarNumeroInteiro(ficha.saldo)} dracmas
              </p>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Chips
              ariaLabel="Escopo do desempenho"
              value={escopo}
              onChange={(v) => setEscopo(v)}
              options={[
                { value: 'TRIMESTRE_ATUAL', label: 'Trimestre atual' },
                { value: 'GERAL', label: 'Geral' },
              ]}
            />
            <p className="text-xs text-[var(--color-text-muted)]">{TEXTOS_UX.elegibilidadeApoio}</p>
          </div>

          {desempenho && (
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                <p className="text-xs font-semibold text-[var(--color-text-muted)]">
                  Pontos ({escopo === 'TRIMESTRE_ATUAL' ? 'trimestre atual' : 'geral'})
                </p>
                <p className="text-xl font-bold tabular-nums text-[var(--color-primary)] mt-1">
                  {formatarNumeroInteiro(desempenho.pontos)} pontos
                </p>
                <p className="text-xs text-[var(--color-text-muted)] mt-0.5 tabular-nums">
                  Posição: {desempenho.posicaoDesempenho ? `${desempenho.posicaoDesempenho}º` : '—'}
                </p>
              </div>
              <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                <p className="text-xs font-semibold text-[var(--color-text-muted)]">Frequência</p>
                <p className="text-xl font-bold tabular-nums text-[var(--color-text)] mt-1">
                  {formatarPercentualSeguro(desempenho.frequencia?.percentual, 1, 'n/d')}
                </p>
                <p className="text-xs text-[var(--color-text-muted)] mt-0.5 tabular-nums">
                  {desempenho.frequencia?.presencas ?? 0} / {desempenho.frequencia?.aulasTotal ?? 0}{' '}
                  aulas
                </p>
              </div>
              <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                <p className="text-xs font-semibold text-[var(--color-text-muted)]">Elegibilidade</p>
                <p
                  className={`text-base font-bold mt-1 ${
                    desempenho.elegibilidade?.elegivel
                      ? 'text-[var(--color-success)]'
                      : 'text-[var(--color-warning)]'
                  }`}
                >
                  {desempenho.elegibilidade?.elegivel ? 'Elegível' : 'Inelegível'}
                </p>
                {desempenho.elegibilidade?.motivoInelegivel && (
                  <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                    {desempenho.elegibilidade.motivoInelegivel}
                  </p>
                )}
              </div>
            </section>
          )}

          <Tabs
            value={aba}
            onValueChange={(v) =>
              setAba(v as 'desempenho' | 'extrato' | 'frequencias' | 'pedidos' | 'perfil')
            }
            tabs={[
              { value: 'desempenho', label: 'Desempenho' },
              { value: 'extrato', label: 'Extrato' },
              { value: 'frequencias', label: 'Frequência' },
              { value: 'pedidos', label: 'Pedidos' },
              { value: 'perfil', label: 'Perfil e badges' },
            ]}
          >
            <TabContent value="desempenho" className="mt-4 space-y-5">
              {erroDesempenho ? (
                <ErrorState
                  mensagem={erroDesempenho.mensagem}
                  requestId={erroDesempenho.requestId}
                  aoTentarNovamente={carregar}
                />
              ) : !desempenho ? (
                <EmptyState
                  icone={Sparkles}
                  titulo="Desempenho indisponível"
                  descricao="Ainda não há registros suficientes para apresentar o resumo de desempenho."
                />
              ) : (
                <>
                  {desempenho.criterios && desempenho.criterios.length > 0 && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <RadarChartCard
                        criterios={desempenho.criterios}
                        titulo={`Teia de critérios: @${ficha.nomeUsuario} × média`}
                      />
                      <BarComparisonSvgCard
                        criterios={desempenho.criterios}
                        titulo="Comparativo por critério (pontos)"
                      />
                    </div>
                  )}

                  {(desempenho.pontosFortes?.length || desempenho.pontosAMelhorar?.length) ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {desempenho.pontosFortes && desempenho.pontosFortes.length > 0 && (
                        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                          <h3 className="text-sm font-bold text-[var(--color-text)] mb-2">
                            Pontos fortes
                          </h3>
                          <ul className="space-y-1.5">
                            {desempenho.pontosFortes.map((item) => (
                              <li
                                key={item}
                                className="flex items-center gap-2 text-sm text-[var(--color-text)]"
                              >
                                <ArrowUp
                                  className="w-4 h-4 text-[var(--color-success)] shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{rotuloGrupoCriterio(item)}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {desempenho.pontosAMelhorar && desempenho.pontosAMelhorar.length > 0 && (
                        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                          <h3 className="text-sm font-bold text-[var(--color-text)] mb-2">
                            Pontos a melhorar
                          </h3>
                          <ul className="space-y-1.5">
                            {desempenho.pontosAMelhorar.map((item) => (
                              <li
                                key={item}
                                className="flex items-center gap-2 text-sm text-[var(--color-text)]"
                              >
                                <ArrowDown
                                  className="w-4 h-4 text-[var(--color-error)] shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{rotuloGrupoCriterio(item)}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : (
                    !desempenho.criterios?.length && (
                      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 text-sm text-[var(--color-text-muted)]">
                        {desempenho.elegibilidade?.ultimasAulas?.length ? (
                          <p>
                            Últimas aulas registradas:{' '}
                            {desempenho.elegibilidade.ultimasAulas
                              .map((u) => `${formatarDataCalendario(u.data)} (${u.situacao})`)
                              .join(', ')}
                            .
                          </p>
                        ) : (
                          <p>Nenhuma aula recente registrada para este aluno neste recorte.</p>
                        )}
                      </div>
                    )
                  )}

                  {desempenho.sugestao && (
                    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex items-start gap-3">
                      <Lightbulb
                        className="w-5 h-5 text-[var(--color-warning)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-sm font-bold text-[var(--color-text)]">
                          {desempenho.sugestao.caso === 'ACIMA_MEDIA'
                            ? 'Parabéns pelo desempenho!'
                            : `Sugestão · ${rotuloGrupoCriterio(desempenho.sugestao.criterioGrupo ?? '')}`}
                        </p>
                        <p className="text-sm text-[var(--color-text-muted)] mt-0.5">
                          {desempenho.sugestao.texto}
                        </p>
                      </div>
                    </div>
                  )}
                </>
              )}
            </TabContent>

            <TabContent value="extrato" className="mt-4">
              {!extrato || extrato.content.length === 0 ? (
                <EmptyState
                  icone={Coins}
                  titulo="Sem lançamentos de dracmas"
                  descricao="Este aluno ainda não possui movimentações de dracmas registradas."
                  acao={
                    <Link to={`/dracmas?alunoId=${ficha.id}`}>
                      <Button variant="outline">Gerenciar dracmas</Button>
                    </Link>
                  }
                />
              ) : (
                <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4">
                  {extrato.content.map((item) => (
                    <ExtratoItemRow key={item.id} item={item} />
                  ))}
                  {extrato.totalPages > 1 && (
                    <div className="flex items-center justify-between py-3 border-t border-[var(--color-border)]">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={paginaExt === 0}
                        onClick={() => setPaginaExt((p) => Math.max(0, p - 1))}
                      >
                        Anterior
                      </Button>
                      <span className="text-xs text-[var(--color-text-muted)] tabular-nums">
                        Página {extrato.page + 1} de {extrato.totalPages}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={Boolean(extrato.last)}
                        onClick={() => setPaginaExt((p) => p + 1)}
                      >
                        Próxima
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </TabContent>

            <TabContent value="frequencias" className="mt-4">
              {erroFrequencias ? (
                <ErrorState
                  mensagem={erroFrequencias.mensagem}
                  requestId={erroFrequencias.requestId}
                  aoTentarNovamente={carregar}
                />
              ) : frequencias.length === 0 ? (
                <EmptyState
                  icone={CalendarCheck}
                  titulo="Nenhuma frequência registrada"
                  descricao="As presenças e faltas deste aluno aparecerão após o lançamento das aulas."
                  acao={
                    <Link to="/aulas/lancar">
                      <Button variant="outline">Lançar aula</Button>
                    </Link>
                  }
                />
              ) : (
                <div className="flex flex-col gap-2.5">
                  {frequencias.map((f) => (
                    <div
                      key={f.frequenciaId}
                      className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-bold text-sm tabular-nums">
                          {formatarDataCalendario(f.data)}
                        </span>
                        <span className="text-xs text-[var(--color-text-muted)]">{f.tipo}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={f.situacao} />
                        {f.justificativa && <StatusBadge status={f.justificativa.status} />}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabContent>

            <TabContent value="pedidos" className="mt-4 space-y-3">
              {erroPedidos ? (
                <ErrorState
                  mensagem={erroPedidos.mensagem}
                  requestId={erroPedidos.requestId}
                  aoTentarNovamente={carregar}
                />
              ) : pedidos.length === 0 ? (
                <EmptyState
                  icone={ShoppingBag}
                  titulo="Nenhum pedido feito"
                  descricao="Este aluno ainda não realizou pedidos na loja."
                />
              ) : (
                <div className="space-y-3">
                  {pedidos.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-[var(--color-text-muted)] tabular-nums">
                          {formatarDataHoraRecife(p.createdAt)} · Total:{' '}
                          <strong className="text-[var(--color-text)]">
                            {formatarNumeroInteiro(p.totalDoPedido)} dracmas
                          </strong>
                        </span>
                        <StatusBadge status={p.status} />
                      </div>
                      <ul className="text-sm text-[var(--color-text)] space-y-1">
                        {p.itens.map((it, idx) => (
                          <li key={`${p.id}-${it.produto.id}-${idx}`} className="flex justify-between">
                            <span>{it.produto.nome}</span>
                            <span className="text-xs text-[var(--color-text-muted)] tabular-nums">
                              {it.quantidade} × {formatarNumeroInteiro(it.precoUnitarioDracmas)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </TabContent>

            <TabContent value="perfil" className="mt-4 space-y-4">
              <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[var(--color-text)]">Badges do aluno</h3>
                  <Link
                    to="/badges"
                    className="text-xs font-semibold text-[var(--color-primary)] hover:underline"
                  >
                    Conceder badge em Badges &gt;
                  </Link>
                </div>
                {erroBadges ? (
                  <ErrorState
                    mensagem={erroBadges.mensagem}
                    requestId={erroBadges.requestId}
                    aoTentarNovamente={carregar}
                  />
                ) : (
                  <BadgesGrid
                    badges={badgesAluno}
                    podeRemover
                    onRemoverBadge={(badge) => setBadgeRemover(badge)}
                  />
                )}
              </div>
            </TabContent>
          </Tabs>
        </>
      )}

      <Dialog
        open={Boolean(badgeRemover)}
        onOpenChange={(o) => !o && !removendoBadge && setBadgeRemover(null)}
        title={`Remover badge "${badgeRemover?.nome ?? ''}"?`}
        description="Ele não volta sozinho; você pode concedê-lo de novo depois na tela de Badges."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setBadgeRemover(null)} disabled={removendoBadge}>
            Cancelar
          </Button>
          <Button variant="danger" loading={removendoBadge} onClick={confirmarRemocaoBadge}>
            Remover badge
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
