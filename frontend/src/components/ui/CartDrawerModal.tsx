import React, { useState } from 'react';
import { Info, Minus, Package, Plus, ShoppingCart, Sparkles, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ErroApiException } from '../../api/cliente';
import { apiCriarPedido } from '../../api/endpoints';
import type { AcessoLoja } from '../../api/tipos';
import { useCart } from '../../context/CartContext';
import { formatarMensagemErro, TEXTOS_UX } from '../../mensagens';
import { precoUnitarioEfetivo } from '../../utils/cartLogic';
import { formatarNumeroInteiro } from '../../utils/formatters';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { BannerAviso } from './States';
import { useToast } from './Toast';

interface CartSummaryBodyProps {
  saldoAtual: number;
  acessoLoja?: AcessoLoja | null;
  onPedidoConcluido: (saldoApos?: number) => Promise<void> | void;
  onFechar?: () => void;
}

export function CartSummaryBody({
  saldoAtual,
  acessoLoja,
  onPedidoConcluido,
  onFechar,
}: CartSummaryBodyProps) {
  const { itens, alterarQuantidade, remover, limpar, calcularResumo } = useCart();
  const { mostrarToast } = useToast();
  const navigate = useNavigate();
  const [enviando, setEnviando] = useState(false);
  const [erroConfirmar, setErroConfirmar] = useState<string | null>(null);

  const resumo = calcularResumo(saldoAtual, acessoLoja);

  async function confirmarCompra() {
    if (enviando || itens.length === 0) return;
    if (resumo.saldoInsuficiente || resumo.bloqueadoParaCompra) return;

    if (itens.length > 20) {
      setErroConfirmar('Cada pedido aceita no máximo 20 itens diferentes. Remova alguns itens e tente novamente.');
      return;
    }

    setEnviando(true);
    setErroConfirmar(null);
    try {
      const resposta = await apiCriarPedido({
        itens: itens.map((i) => ({
          produtoId: i.produto.id,
          quantidade: i.produto.tipo === 'DIGITAL' ? 1 : i.quantidade,
        })),
      });

      const msg =
        resumo.temFisico && resumo.temDigital
          ? 'Compra feita em 2 pedidos: um físico e um digital já aplicado ao seu perfil.'
          : resumo.temDigital
            ? 'Item aplicado ao seu perfil.'
            : "Pedido feito! Você pode cancelar enquanto ele estiver como 'feito'.";

      limpar();
      onFechar?.();
      await onPedidoConcluido(resposta?.saldoApos);

      mostrarToast(msg, 'sucesso', {
        rotulo: 'Ver meus pedidos',
        para: '/meus-pedidos',
      });

      if (resumo.temFisico) {
        navigate('/meus-pedidos');
      }
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErroConfirmar(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErroConfirmar(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setEnviando(false);
    }
  }

  if (itens.length === 0) {
    return (
      <div className="py-6 text-center flex flex-col items-center gap-2 text-[var(--color-text-muted)]">
        <ShoppingCart className="w-8 h-8 opacity-60" aria-hidden="true" />
        <p className="text-sm font-medium">{TEXTOS_UX.carrinhoVazio}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="divide-y divide-[var(--color-border)]">
        {itens.map((item) => {
          const preco = precoUnitarioEfetivo(item.produto);
          const subtotal = preco * item.quantidade;
          return (
            <li key={item.produto.id} className="py-3 flex items-center gap-3">
              <div className="w-12 h-12 rounded-[var(--radius-sm)] bg-[var(--color-surface-muted)] overflow-hidden shrink-0 flex items-center justify-center">
                {item.produto.imagemUrl ? (
                  <img
                    src={item.produto.imagemUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : item.produto.tipo === 'DIGITAL' ? (
                  <Sparkles className="w-5 h-5 text-[var(--color-text-muted)]" />
                ) : (
                  <Package className="w-5 h-5 text-[var(--color-text-muted)]" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[var(--color-text)] truncate">
                  {item.produto.nome}
                </p>
                <p className="text-xs text-[var(--color-text-muted)] tabular-nums">
                  {preco === 0
                    ? `${item.quantidade} × Grátis = 0`
                    : `${item.quantidade} × ${formatarNumeroInteiro(preco)} = ${formatarNumeroInteiro(subtotal)}`}
                </p>
              </div>

              {item.produto.tipo === 'FISICO' ? (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => alterarQuantidade(item.produto.id, item.quantidade - 1)}
                    aria-label={`Diminuir ${item.produto.nome}`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => alterarQuantidade(item.produto.id, item.quantidade + 1)}
                    aria-label={`Aumentar ${item.produto.nome}`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => remover(item.produto.id)}
                  aria-label={`Remover ${item.produto.nome}`}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-error)] hover:bg-[var(--badge-error-bg)] cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] p-3.5 space-y-1.5 text-sm">
        <div className="flex items-center justify-between font-bold text-base text-[var(--color-text)] tabular-nums">
          <span>Total</span>
          <span>{formatarNumeroInteiro(resumo.totalDracmas)} dracmas</span>
        </div>
        <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)] tabular-nums">
          <span>Saldo: {formatarNumeroInteiro(saldoAtual)}</span>
          <span>
            ➔ depois:{' '}
            <strong
              className={
                resumo.saldoDepois < 0 ? 'text-[var(--color-error)]' : 'text-[var(--color-text)]'
              }
            >
              {formatarNumeroInteiro(resumo.saldoDepois)}
            </strong>
          </span>
        </div>
      </div>

      {resumo.vaiGerarDoisPedidos && (
        <div className="rounded-[var(--radius-md)] bg-[var(--badge-info-bg)] text-[var(--badge-info-text)] p-3 flex items-start gap-2 text-xs font-medium">
          <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{TEXTOS_UX.carrinhoMistoAviso}</span>
        </div>
      )}

      {resumo.saldoInsuficiente && (
        <BannerAviso
          tipo="erro"
          titulo={`Faltam ${formatarNumeroInteiro(resumo.faltamDracmas)} dracmas para esta compra.`}
        />
      )}

      {erroConfirmar && <BannerAviso tipo="erro" titulo={erroConfirmar} />}

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        {onFechar && (
          <Button variant="outline" onClick={onFechar} disabled={enviando}>
            Cancelar
          </Button>
        )}
        <Button
          variant="primary"
          loading={enviando}
          disabled={enviando || resumo.saldoInsuficiente || resumo.bloqueadoParaCompra}
          onClick={confirmarCompra}
          className="flex-1 sm:flex-initial"
        >
          {resumo.soGratuitos ? 'Obter gratuitos' : 'Confirmar'}
        </Button>
      </div>
    </div>
  );
}

export function CartConfirmModal({
  open,
  onOpenChange,
  saldoAtual,
  acessoLoja,
  onPedidoConcluido,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saldoAtual: number;
  acessoLoja?: AcessoLoja | null;
  onPedidoConcluido: (saldoApos?: number) => Promise<void> | void;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Seu carrinho"
      description="Confira os itens e o saldo antes de finalizar."
    >
      <CartSummaryBody
        saldoAtual={saldoAtual}
        acessoLoja={acessoLoja}
        onPedidoConcluido={onPedidoConcluido}
        onFechar={() => onOpenChange(false)}
      />
    </Dialog>
  );
}
