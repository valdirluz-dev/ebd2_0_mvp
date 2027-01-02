import React, { useCallback, useEffect, useState } from 'react';
import { ShoppingBag, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ErroApiException } from '../api/cliente';
import { apiCancelarPedido, apiMeusPedidos } from '../api/endpoints';
import type { Pedido } from '../api/tipos';
import { Button } from '../components/ui/Button';
import { Chips } from '../components/ui/Chips';
import { Dialog } from '../components/ui/Dialog';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';
import { formatarMensagemErro, TEXTOS_UX } from '../mensagens';
import { formatarDataHoraRecife, formatarNumeroInteiro } from '../utils/formatters';

export function MeusPedidosPage() {
  const { usuario } = useAuth();
  const { mostrarToast } = useToast();
  const navigate = useNavigate();

  const [filtroStatus, setFiltroStatus] = useState<
    'TODOS' | 'FEITO' | 'COMPRADO' | 'ENTREGUE' | 'CONCLUIDO' | 'CANCELADO'
  >('TODOS');
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [pagina, setPagina] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [ultimaPagina, setUltimaPagina] = useState(true);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [pedidoCancelar, setPedidoCancelar] = useState<Pedido | null>(null);
  const [erroCancelar, setErroCancelar] = useState<string | null>(null);
  const [cancelando, setCancelando] = useState(false);

  const carregar = useCallback(async () => {
    if (!usuario?.id) {
      setCarregando(false);
      return;
    }
    setCarregando(true);
    setErro(null);
    try {
      const res = await apiMeusPedidos({
        alunoId: usuario.id,
        ...(filtroStatus === 'TODOS' ? {} : { status: filtroStatus }),
        page: pagina,
        size: 20,
      });
      setPedidos(res.content);
      setTotalPages(res.totalPages);
      setUltimaPagina(Boolean(res.last));
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErro(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setCarregando(false);
    }
  }, [filtroStatus, pagina, usuario?.id]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function confirmarCancelamento() {
    if (!pedidoCancelar) return;
    setErroCancelar(null);
    setCancelando(true);
    try {
      await apiCancelarPedido(pedidoCancelar.id);
      mostrarToast('Pedido cancelado e dracmas estornadas integralmente.', 'sucesso');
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
      setCancelando(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        titulo="Meus pedidos"
        subtitulo="Acompanhe seus itens comprados com dracmas."
        voltarPara="/loja"
      />

      <Chips
        ariaLabel="Filtrar pedidos por status"
        value={filtroStatus}
        onChange={(v) => {
          setFiltroStatus(v);
          setPagina(0);
        }}
        options={[
          { value: 'TODOS', label: 'Todos' },
          { value: 'FEITO', label: 'Feito' },
          { value: 'COMPRADO', label: 'Comprado' },
          { value: 'ENTREGUE', label: 'Entregue' },
          { value: 'CONCLUIDO', label: 'Concluído' },
          { value: 'CANCELADO', label: 'Cancelado' },
        ]}
      />

      {carregando ? (
        <SkeletonLista quantidade={3} />
      ) : erro ? (
        <ErrorState mensagem={erro} aoTentarNovamente={carregar} />
      ) : pedidos.length === 0 ? (
        <EmptyState
          icone={ShoppingBag}
          titulo={TEXTOS_UX.vazioPedidos}
          acao={<Button onClick={() => navigate('/loja')}>Ir à loja</Button>}
        />
      ) : (
        <div className="space-y-3">
          {pedidos.map((pedido) => (
            <article
              key={pedido.id}
              className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 space-y-3 shadow-[var(--shadow-sm)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-[var(--color-text-muted)] tabular-nums">
                    {formatarDataHoraRecife(pedido.createdAt)} ·{' '}
                    {pedido.tipo === 'DIGITAL' ? 'Digital' : 'Físico'}
                  </p>
                  <p className="text-base font-bold text-[var(--color-text)] tabular-nums mt-0.5">
                    Total: {formatarNumeroInteiro(pedido.totalDoPedido)} dracmas
                  </p>
                </div>
                <StatusBadge status={pedido.status} />
              </div>

              <ul className="divide-y divide-[var(--color-border)] text-sm">
                {pedido.itens.map((item, idx) => (
                  <li
                    key={`${pedido.id}-${item.produto.id}-${idx}`}
                    className="py-2 flex items-center justify-between gap-3"
                  >
                    <span className="font-medium text-[var(--color-text)]">
                      {item.produto.nome}
                    </span>
                    <span className="text-xs text-[var(--color-text-muted)] tabular-nums">
                      {item.quantidade} × {formatarNumeroInteiro(item.precoUnitarioDracmas)} dracmas
                    </span>
                  </li>
                ))}
              </ul>

              {pedido.historico && pedido.historico.length > 0 && (
                <div className="pt-2 border-t border-[var(--color-border)] flex flex-wrap gap-2 text-[11px] text-[var(--color-text-muted)]">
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

              {pedido.status === 'FEITO' && (
                <div className="pt-2 border-t border-[var(--color-border)] flex justify-end">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setErroCancelar(null);
                      setPedidoCancelar(pedido);
                    }}
                  >
                    <XCircle className="w-4 h-4 text-[var(--color-error)]" />
                    Cancelar pedido
                  </Button>
                </div>
              )}
            </article>
          ))}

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

      <Dialog
        open={Boolean(pedidoCancelar)}
        onOpenChange={(o) => {
          if (!o && !cancelando) {
            setErroCancelar(null);
            setPedidoCancelar(null);
          }
        }}
        title="Cancelar pedido inteiro?"
        description="O cancelamento vale para todos os itens deste pedido e devolve o valor integral ao seu saldo."
      >
        <div className="flex flex-col gap-4">
          {pedidoCancelar && (
            <p className="text-sm text-[var(--color-text)] tabular-nums">
              Serão estornadas{' '}
              <strong>{formatarNumeroInteiro(pedidoCancelar.totalDoPedido)} dracmas</strong>.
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
              disabled={cancelando}
            >
              Voltar
            </Button>
            <Button variant="danger" loading={cancelando} onClick={confirmarCancelamento}>
              Confirmar cancelamento
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
