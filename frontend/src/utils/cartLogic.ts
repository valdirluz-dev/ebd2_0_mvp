import type { AcessoLoja, Produto, TipoProduto } from '../api/tipos';

export interface ItemCarrinho {
  produto: Produto;
  quantidade: number;
}

export interface ResumoCarrinho {
  quantidadeItens: number;
  totalDracmas: number;
  temFisico: boolean;
  temDigital: boolean;
  vaiGerarDoisPedidos: boolean;
  soGratuitos: boolean;
  saldoDepois: number;
  faltamDracmas: number;
  saldoInsuficiente: boolean;
  bloqueadoParaCompra: boolean;
}

export function precoUnitarioEfetivo(produto: Pick<Produto, 'situacaoPreco' | 'precoDracmas'>): number {
  if (produto.situacaoPreco === 'GRATUITO') return 0;
  return produto.precoDracmas ?? 0;
}

export function podeAdicionarProdutoAoCarrinho(
  produto: Produto,
  acessoLoja?: AcessoLoja | null
): { ok: boolean; codigoErro?: string } {
  if (!produto.ativo) {
    return { ok: false, codigoErro: 'PRODUTO_INATIVO' };
  }
  if (produto.situacaoPreco === 'EM_BREVE' || produto.emBreve) {
    return { ok: false, codigoErro: 'PRODUTO_SEM_PRECO' };
  }
  if (produto.tipo === 'DIGITAL' && produto.jaAdquirido) {
    return { ok: false, codigoErro: 'PRODUTO_DIGITAL_JA_ADQUIRIDO' };
  }
  if (
    produto.situacaoPreco === 'COM_PRECO' &&
    acessoLoja &&
    !acessoLoja.podeComprar
  ) {
    return { ok: false, codigoErro: 'LOJA_BLOQUEADA' };
  }
  return { ok: true };
}

export function adicionarItemAoCarrinho(
  itens: ItemCarrinho[],
  produto: Produto
): ItemCarrinho[] {
  const existente = itens.find((i) => i.produto.id === produto.id);
  if (existente) {
    if (produto.tipo === 'DIGITAL') {
      return itens;
    }
    return itens.map((i) =>
      i.produto.id === produto.id ? { ...i, quantidade: i.quantidade + 1 } : i
    );
  }
  return [...itens, { produto, quantidade: 1 }];
}

export function atualizarQuantidadeCarrinho(
  itens: ItemCarrinho[],
  produtoId: string,
  novaQuantidade: number
): ItemCarrinho[] {
  if (novaQuantidade <= 0) {
    return itens.filter((i) => i.produto.id !== produtoId);
  }
  return itens.map((i) => {
    if (i.produto.id !== produtoId) return i;
    const qtdFinal = i.produto.tipo === 'DIGITAL' ? 1 : novaQuantidade;
    return { ...i, quantidade: qtdFinal };
  });
}

export function removerItemDoCarrinho(itens: ItemCarrinho[], produtoId: string): ItemCarrinho[] {
  return itens.filter((i) => i.produto.id !== produtoId);
}

export function calcularResumoCarrinho(
  itens: ItemCarrinho[],
  saldoAtual: number,
  acessoLoja?: AcessoLoja | null
): ResumoCarrinho {
  let quantidadeItens = 0;
  let totalDracmas = 0;
  let temFisico = false;
  let temDigital = false;

  for (const item of itens) {
    const qtd = item.produto.tipo === 'DIGITAL' ? 1 : Math.max(0, item.quantidade);
    if (qtd <= 0) continue;
    quantidadeItens += qtd;
    totalDracmas += precoUnitarioEfetivo(item.produto) * qtd;
    const tipo: TipoProduto = item.produto.tipo;
    if (tipo === 'FISICO') temFisico = true;
    if (tipo === 'DIGITAL') temDigital = true;
  }

  const soGratuitos = quantidadeItens > 0 && totalDracmas === 0;
  const saldoDepois = saldoAtual - totalDracmas;
  const faltamDracmas = saldoDepois < 0 ? Math.abs(saldoDepois) : 0;
  const saldoInsuficiente = !soGratuitos && totalDracmas > saldoAtual;
  const bloqueadoParaCompra =
    !soGratuitos && totalDracmas > 0 && Boolean(acessoLoja && !acessoLoja.podeComprar);

  return {
    quantidadeItens,
    totalDracmas,
    temFisico,
    temDigital,
    vaiGerarDoisPedidos: temFisico && temDigital,
    soGratuitos,
    saldoDepois,
    faltamDracmas,
    saldoInsuficiente,
    bloqueadoParaCompra,
  };
}
