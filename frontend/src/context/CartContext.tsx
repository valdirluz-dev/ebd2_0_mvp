import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { AcessoLoja, Produto } from '../api/tipos';
import {
  adicionarItemAoCarrinho,
  atualizarQuantidadeCarrinho,
  calcularResumoCarrinho,
  podeAdicionarProdutoAoCarrinho,
  removerItemDoCarrinho,
  type ItemCarrinho,
  type ResumoCarrinho,
} from '../utils/cartLogic';

interface CartContextValor {
  itens: ItemCarrinho[];
  aberto: boolean;
  abrirCarrinho: () => void;
  fecharCarrinho: () => void;
  adicionar: (produto: Produto, acessoLoja?: AcessoLoja | null) => { ok: boolean; codigoErro?: string };
  alterarQuantidade: (produtoId: string, quantidade: number) => void;
  remover: (produtoId: string) => void;
  limpar: () => void;
  obterQuantidade: (produtoId: string) => number;
  calcularResumo: (saldoAtual: number, acessoLoja?: AcessoLoja | null) => ResumoCarrinho;
  quantidadeTotal: number;
}

const CartContext = createContext<CartContextValor | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [itens, setItens] = useState<ItemCarrinho[]>([]);
  const [aberto, setAberto] = useState(false);

  const abrirCarrinho = useCallback(() => setAberto(true), []);
  const fecharCarrinho = useCallback(() => setAberto(false), []);

  const adicionar = useCallback((produto: Produto, acessoLoja?: AcessoLoja | null) => {
    const check = podeAdicionarProdutoAoCarrinho(produto, acessoLoja);
    if (!check.ok) return check;
    setItens((prev) => adicionarItemAoCarrinho(prev, produto));
    return { ok: true };
  }, []);

  const alterarQuantidade = useCallback((produtoId: string, quantidade: number) => {
    setItens((prev) => atualizarQuantidadeCarrinho(prev, produtoId, quantidade));
  }, []);

  const remover = useCallback((produtoId: string) => {
    setItens((prev) => removerItemDoCarrinho(prev, produtoId));
  }, []);

  const limpar = useCallback(() => setItens([]), []);

  const obterQuantidade = useCallback(
    (produtoId: string) => itens.find((i) => i.produto.id === produtoId)?.quantidade ?? 0,
    [itens]
  );

  const calcularResumo = useCallback(
    (saldoAtual: number, acessoLoja?: AcessoLoja | null) =>
      calcularResumoCarrinho(itens, saldoAtual, acessoLoja),
    [itens]
  );

  const quantidadeTotal = useMemo(
    () => itens.reduce((acc, i) => acc + i.quantidade, 0),
    [itens]
  );

  return (
    <CartContext.Provider
      value={{
        itens,
        aberto,
        abrirCarrinho,
        fecharCarrinho,
        adicionar,
        alterarQuantidade,
        remover,
        limpar,
        obterQuantidade,
        calcularResumo,
        quantidadeTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValor {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart deve ser usado dentro de CartProvider');
  }
  return ctx;
}
