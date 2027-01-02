import React, { useEffect, useState } from 'react';
import { Check, Minus, Package, Plus, ShoppingCart, Sparkles, Trash2 } from 'lucide-react';
import type { Produto } from '../../api/tipos';
import { formatarNumeroInteiro } from '../../utils/formatters';
import { Button } from './Button';

interface ProductCardProps {
  produto: Produto;
  ehAluno: boolean;
  lojaLiberada: boolean;
  quantidadeNoCarrinho?: number;
  onAdicionar?: (produto: Produto) => void;
  onAlterarQuantidade?: (produtoId: string, quantidade: number) => void;
  onMotivoBloqueio?: () => void;
}

export function ProductCard({
  produto,
  ehAluno,
  lojaLiberada,
  quantidadeNoCarrinho = 0,
  onAdicionar,
  onAlterarQuantidade,
  onMotivoBloqueio,
}: ProductCardProps) {
  const [imgFalhou, setImgFalhou] = useState(false);

  useEffect(() => {
    setImgFalhou(false);
  }, [produto.imagemUrl]);

  const emBreve = Boolean(produto.emBreve || produto.situacaoPreco === 'EM_BREVE');
  const gratuito = Boolean(produto.gratuito || produto.situacaoPreco === 'GRATUITO');
  const adquirido = produto.tipo === 'DIGITAL' && Boolean(produto.jaAdquirido);
  const bloqueadoPorRegra =
    ehAluno && !lojaLiberada && produto.situacaoPreco === 'COM_PRECO' && !adquirido;
  const noCarrinho = quantidadeNoCarrinho > 0;

  return (
    <article className="ebd-product-card rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden flex flex-col shadow-[var(--shadow-sm)]">
      {/* Imagem 1:1 */}
      <div className="aspect-square w-full bg-[var(--color-surface-muted)] relative overflow-hidden flex items-center justify-center">
        {produto.imagemUrl && !imgFalhou ? (
          <img
            src={produto.imagemUrl}
            alt={produto.nome}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFalhou(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-1 text-[var(--color-text-muted)]">
            {produto.tipo === 'DIGITAL' ? (
              <Sparkles className="w-8 h-8" aria-hidden="true" />
            ) : (
              <Package className="w-8 h-8" aria-hidden="true" />
            )}
            <span className="text-xs font-medium">
              {produto.tipo === 'DIGITAL' ? 'Fundo digital' : 'Item físico'}
            </span>
          </div>
        )}
      </div>

      <div className="p-3.5 flex flex-col gap-2.5 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm sm:text-base font-semibold text-[var(--color-text)] leading-snug line-clamp-2">
            {produto.nome}
          </h3>
          {(gratuito || emBreve) && (
            <span className="shrink-0 rounded-[var(--radius-sm)] bg-[var(--badge-neutral-bg)] text-[var(--badge-neutral-text)] px-2 py-0.5 text-[11px] font-semibold">
              {gratuito ? 'Grátis' : 'Em breve'}
            </span>
          )}
        </div>

        <p className="text-xs text-[var(--color-text-muted)]">
          {produto.tipo === 'DIGITAL' ? 'Digital (background)' : 'Produto físico'}
        </p>

        {produto.descricao && (
          <p className="text-xs text-[var(--color-text-muted)] line-clamp-2">
            {produto.descricao}
          </p>
        )}

        <div className="mt-auto pt-2 flex flex-col gap-2.5">
          {/* Preço */}
          <div className="text-base font-bold tabular-nums text-[var(--color-primary)]">
            {emBreve ? (
              <span className="text-sm font-medium text-[var(--color-text-muted)]">
                Este produto chega em breve.
              </span>
            ) : gratuito ? (
              <span className="text-[var(--color-secondary)]">0 dracmas · Grátis</span>
            ) : (
              <span>{formatarNumeroInteiro(produto.precoDracmas)} dracmas</span>
            )}
          </div>

          {/* Ações (somente aluno logado) */}
          {ehAluno && !emBreve && (
            <>
              {adquirido ? (
                <div className="min-h-[44px] rounded-[var(--radius-md)] bg-[var(--badge-success-bg)] text-[var(--badge-success-text)] px-3 flex items-center justify-center gap-1.5 text-sm font-semibold">
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Você já tem</span>
                </div>
              ) : noCarrinho ? (
                produto.tipo === 'FISICO' ? (
                  <div className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--color-primary)] bg-[var(--badge-primary-bg)] p-1">
                    <button
                      type="button"
                      onClick={() =>
                        onAlterarQuantidade?.(produto.id, quantidadeNoCarrinho - 1)
                      }
                      aria-label={`Diminuir quantidade de ${produto.nome}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-surface)] text-[var(--color-primary)] hover:bg-[var(--color-surface-muted)] cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="text-sm font-bold tabular-nums text-[var(--badge-primary-text)] px-1">
                      No carrinho: {quantidadeNoCarrinho}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onAlterarQuantidade?.(produto.id, quantidadeNoCarrinho + 1)
                      }
                      aria-label={`Aumentar quantidade de ${produto.nome}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-surface)] text-[var(--color-primary)] hover:bg-[var(--color-surface-muted)] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex-1 min-h-[44px] rounded-[var(--radius-md)] bg-[var(--badge-primary-bg)] text-[var(--badge-primary-text)] px-3 flex items-center justify-center text-sm font-semibold">
                      No carrinho
                    </span>
                    <button
                      type="button"
                      onClick={() => onAlterarQuantidade?.(produto.id, 0)}
                      aria-label={`Remover ${produto.nome} do carrinho`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-error)] hover:bg-[var(--badge-error-bg)] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )
              ) : (
                <Button
                  size="sm"
                  variant={gratuito ? 'secondary' : 'primary'}
                  ruleDisabled={bloqueadoPorRegra}
                  onDisabledClick={onMotivoBloqueio}
                  onClick={() => onAdicionar?.(produto)}
                  className="w-full"
                >
                  <ShoppingCart className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{gratuito ? 'Obter' : 'Adicionar'}</span>
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}
