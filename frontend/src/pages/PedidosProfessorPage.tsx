import React, { useCallback, useEffect, useState } from 'react';
import { PackageCheck, ShoppingBag, Truck, Users, XCircle } from 'lucide-react';
import { ErroApiException } from '../api/cliente';
import {
  apiCancelarPedido,
  apiListarPedidos,
  apiMarcarPedidoComprado,
  apiMarcarPedidoEntregue,
  apiPedidosConsolidado,
} from '../api/endpoints';
import type { ConsolidadoPedidos, Pedido } from '../api/tipos';
import { Button } from '../components/ui/Button';
import { Chips } from '../components/ui/Chips';
import { Dialog } from '../components/ui/Dialog';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useToast } from '../components/ui/Toast';
import { formatarMensagemErro } from '../mensagens';
import { formatarDataHoraRecife, formatarNumeroInteiro } from '../utils/formatters';

export function PedidosProfessorPage() {
  const { mostrarToast } = useToast();

  const [filtro, setFiltro] = useState<'FEITO' | 'COMPRADO' | 'TODOS'>('FEITO');
  const [pagina, setPagina] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [ultimaPagina, setUltimaPagina] = useState(true);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [consolidado, setConsolidado] = useState<ConsolidadoPedidos | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupadoId, setOcupadoId] = useState<string | null>(null);
  const [pedidoCancelar, setPedidoCancelar] = useState<Pedido | null>(null);
  const [erroCancelar, setErroCancelar] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [pedRes, consRes] = await Promise.allSettled([
        apiListarPedidos(
          filtro === 'TODOS'
            ? { page: pagina, size: 50 }
            : { status: filtro, page: pagina, size: 50 }
        ),
        apiPedidosConsolidado(filtro === 'TODOS' ? undefined : { status: filtro }),
      ]);

      if (pedRes.status === 'rejected') {
        throw pedRes.reason;
      }

      setPedidos(pedRes.value.content);
      setTotalPages(pedRes.value.totalPages);
      setUltimaPagina(Boolean(pedRes.value.last));
      if (consRes.status === 'fulfilled') {
        setConsolidado(consRes.value);
      } else {
        setConsolidado(null);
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
  }, [filtro, pagina]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function marcarComprado(id: string) {
    setOcupadoId(id);
    try {
      await apiMarcarPedidoComprado(id);
      mostrarToast('Pedido marcado como comprado.', 'sucesso');
      await carregar();
    } catch (err) {
      const msg =
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO');
      mostrarToast(msg, 'erro');
    } finally {
      setOcupadoId(null);
    }
  }

  async function marcarEntregue(id: string) {
    setOcupadoId(id);
    try {
      await apiMarcarPedidoEntregue(id);
      mostrarToast('Pedido marcado como entregue.', 'sucesso');
      await carregar();
    } catch (err) {
      const msg =
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO');
      mostrarToast(msg, 'erro');
    } finally {
      setOcupadoId(null);
    }
  }

  async function confirmarCancelamento() {
    if (!pedidoCancelar) return;
    setErroCancelar(null);
    setOcupadoId(pedidoCancelar.id);
    try {
      await apiCancelarPedido(pedidoCancelar.id);
      mostrarToast('Pedido cancelado e dracmas devolvidas integralmente ao aluno.', 'sucesso');
      setPedidoCancelar(null);
      await carregar();
    } catch (err) {
      const msg =
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO');
      setErroCancelar(msg);
      mostrarToast(msg, 'erro');
    } finally {
      setOcupadoId(null);
    }
  }

  const porProduto = consolidado?.porProduto ?? [];
  const porAluno = consolidado?.porAluno ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Pedidos da loja"
        subtitulo="Lista consolidada do que comprar e entrega aos alunos"
      />

      <Chips
        ariaLabel="Filtrar pedidos"
        value={filtro}
        onChange={(v) => {
          setFiltro(v);
          setPagina(0);
        }}
        options={[
          { value: 'FEITO', label: 'A comprar' },
          { value: 'COMPRADO', label: 'Comprados' },
          { value: 'TODOS', label: 'Todos' },
        ]}
      />

      {carregando ? (
        <SkeletonLista quantidade={4} />
      ) : erro ? (
        <ErrorState mensagem={erro} aoTentarNovamente={carregar} />
      ) : (
        <>
          {(porProduto.length > 0 || porAluno.length > 0) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {porProduto.length > 0 && (
                <section className="rounded-[var(--radius-lg)] border border-[var(--color-primary)]/30 bg-[var(--badge-primary-bg)] p-4 sm:p-5">
                  <h2 className="text-sm font-bold text-[var(--badge-primary-text)] mb-2.5 flex items-center gap-2">
                    <PackageCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {filtro === 'COMPRADO' ? 'A entregar (por produto)' : 'O que comprar (por produto)'}
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {porProduto.map((item) => (
                      <div
                        key={item.produtoId}
                        className="rounded-[var(--radius-sm)] bg-[var(--color-surface)] border border-[var(--color-border)] px-3 py-1.5 text-sm font-semibold text-[var(--color-text)] tabular-nums"
                      >
                        {item.nome} ×{formatarNumeroInteiro(item.quantidade)}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {porAluno.length > 0 && (
                <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
                  <h2 className="text-sm font-bold text-[var(--color-text)] mb-2.5 flex items-center gap-2">
                    <Users className="w-4 h-4 text-[var(--color-primary)] shrink-0" aria-hidden="true" />
                    {filtro === 'COMPRADO'
                      ? 'Resumo por aluno (a entregar)'
                      : 'Resumo por aluno (a comprar/entregar)'}
                  </h2>
                  <ul className="space-y-1.5 text-xs">
                    {porAluno.map((grupo) => (
                      <li
                        key={grupo.aluno.id}
                        className="flex flex-wrap items-baseline justify-between gap-2 py-1 border-b border-[var(--color-border)] last:border-b-0"
                      >
                        <span className="font-bold text-[var(--color-primary)]">
                          @{grupo.aluno.nomeUsuario}
                        </span>
                        <span className="text-[var(--color-text-muted)] tabular-nums">
                          {grupo.itens
                            .map((i) => `${i.produtoNome} ×${formatarNumeroInteiro(i.quantidade)}`)
                            .join(', ')}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}

          {pedidos.length === 0 ? (
            <EmptyState
              icone={ShoppingBag}
              titulo={
                filtro === 'FEITO'
                  ? 'Nenhum pedido aguardando compra'
                  : filtro === 'COMPRADO'
                    ? 'Nenhum pedido aguardando entrega'
                    : 'Nenhum pedido registrado ainda'
              }
              descricao="Quando os alunos fizerem compras na loja, os pedidos aparecerão aqui."
            />
          ) : (
            <div className="space-y-3">
              {pedidos.map((pedido) => {
                const usuarioAluno = pedido.aluno?.nomeUsuario ?? 'aluno';
                const processando = ocupadoId === pedido.id;
                return (
                  <article
                    key={pedido.id}
                    className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 space-y-3 shadow-[var(--shadow-sm)]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-[var(--color-text)]">
                          @{usuarioAluno}
                        </h3>
                        <p className="text-xs text-[var(--color-text-muted)] tabular-nums mt-0.5">
                          {formatarDataHoraRecife(pedido.createdAt)} ·{' '}
                          {pedido.tipo === 'DIGITAL' ? 'Digital' : 'Físico'} · Total:{' '}
                          <strong className="text-[var(--color-text)]">
                            {formatarNumeroInteiro(pedido.totalDoPedido)} dracmas
                          </strong>
                        </p>
                      </div>
                      <StatusBadge status={pedido.status} />
                    </div>

                    <ul className="divide-y divide-[var(--color-border)] text-sm">
                      {pedido.itens.map((it, idx) => (
                        <li
                          key={`${pedido.id}-${it.produto.id}-${idx}`}
                          className="py-2 flex items-center justify-between gap-3"
                        >
                          <span className="font-medium text-[var(--color-text)]">
                            {it.produto.nome}
                          </span>
                          <span className="text-xs text-[var(--color-text-muted)] tabular-nums">
                            {it.quantidade} × {formatarNumeroInteiro(it.precoUnitarioDracmas)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {pedido.historico && pedido.historico.length > 0 && (
                      <div className="flex flex-wrap gap-2 text-[11px] text-[var(--color-text-muted)]">
                        {pedido.historico.map((h, i) => (
                          <span
                            key={`${pedido.id}-h-${i}`}
                            className="rounded-[var(--radius-sm)] bg-[var(--color-surface-muted)] px-2 py-0.5 tabular-nums"
                          >
                            {h.status} · {formatarDataHoraRecife(h.em)}
                          </span>
                        ))}
                      </div>
                    )}

                    {(pedido.status === 'FEITO' || pedido.status === 'COMPRADO') && (
                      <div className="pt-2 border-t border-[var(--color-border)] flex flex-wrap justify-end gap-2">
                        {pedido.status === 'FEITO' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={ocupadoId !== null}
                              onClick={() => {
                                setErroCancelar(null);
                                setPedidoCancelar(pedido);
                              }}
                            >
                              <XCircle className="w-4 h-4 text-[var(--color-error)]" />
                              Cancelar pedido
                            </Button>
                            <Button
                              size="sm"
                              loading={processando}
                              disabled={ocupadoId !== null && !processando}
                              onClick={() => marcarComprado(pedido.id)}
                            >
                              <PackageCheck className="w-4 h-4" />
                              Marcar comprado
                            </Button>
                          </>
                        )}
                        {pedido.status === 'COMPRADO' && (
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={processando}
                            disabled={ocupadoId !== null && !processando}
                            onClick={() => marcarEntregue(pedido.id)}
                          >
                            <Truck className="w-4 h-4" />
                            Marcar entregue
                          </Button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}

              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pagina === 0}
                    onClick={() => setPagina((p) => Math.max(0, p - 1))}
                  >
                    Anterior
                  </Button>
                  <span className="text-xs font-semibold text-[var(--color-text-muted)] tabular-nums">
                    Página {pagina + 1} de {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={ultimaPagina}
                    onClick={() => setPagina((p) => p + 1)}
                  >
                    Próxima
                  </Button>
                </div>
              )}
            </div>
          )}
        </>
      )}

      <Dialog
        open={Boolean(pedidoCancelar)}
        onOpenChange={(o) => {
          if (!o && ocupadoId === null) {
            setErroCancelar(null);
            setPedidoCancelar(null);
          }
        }}
        title="Cancelar pedido inteiro?"
        description="O cancelamento vale para todo o pedido e devolve integralmente as dracmas para o aluno."
      >
        <div className="space-y-4">
          {pedidoCancelar && (
            <p className="text-sm text-[var(--color-text)] tabular-nums">
              Serão estornadas{' '}
              <strong>{formatarNumeroInteiro(pedidoCancelar.totalDoPedido)} dracmas</strong> para{' '}
              <strong>@{pedidoCancelar.aluno?.nomeUsuario ?? 'aluno'}</strong>.
            </p>
          )}
          {erroCancelar && (
            <p role="alert" className="text-sm font-medium text-[var(--color-error)]">
              {erroCancelar}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setErroCancelar(null);
                setPedidoCancelar(null);
              }}
              disabled={ocupadoId !== null}
            >
              Voltar
            </Button>
            <Button
              variant="danger"
              loading={ocupadoId !== null}
              onClick={confirmarCancelamento}
            >
              Confirmar cancelamento
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
