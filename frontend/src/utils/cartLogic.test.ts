import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adicionarItemAoCarrinho,
  atualizarQuantidadeCarrinho,
  calcularResumoCarrinho,
  podeAdicionarProdutoAoCarrinho,
  removerItemDoCarrinho,
} from './cartLogic';
import type { AcessoLoja, Produto } from '../api/tipos';

const PRODUTO_FISICO: Produto = {
  id: 'p1',
  nome: 'Pipoca',
  descricao: null,
  tipo: 'FISICO',
  precoDracmas: 30,
  situacaoPreco: 'COM_PRECO',
  imagemUrl: null,
  ativo: true,
};

const PRODUTO_DIGITAL: Produto = {
  id: 'p2',
  nome: 'Fundo Aurora',
  descricao: null,
  tipo: 'DIGITAL',
  precoDracmas: 50,
  situacaoPreco: 'COM_PRECO',
  imagemUrl: 'https://picsum.photos/seed/aurora/400/300',
  ativo: true,
  jaAdquirido: false,
};

const PRODUTO_GRATIS: Produto = {
  id: 'p3',
  nome: 'Fundo Padrão',
  descricao: null,
  tipo: 'DIGITAL',
  precoDracmas: 0,
  situacaoPreco: 'GRATUITO',
  imagemUrl: 'https://picsum.photos/seed/padrao/400/300',
  ativo: true,
  jaAdquirido: false,
  gratuito: true,
};

const ACESSO_LIBERADO: AcessoLoja = {
  podeComprar: true,
  motivo: null,
  semanaInicio: '2026-04-12',
  semanaFim: '2026-04-18',
};

const ACESSO_BLOQUEADO: AcessoLoja = {
  podeComprar: false,
  motivo: 'FALTA_EBD',
  semanaInicio: '2026-04-12',
  semanaFim: '2026-04-18',
};

test('carrinho soma quantidades físicas e limita digitais a 1 unidade', () => {
  let itens = adicionarItemAoCarrinho([], PRODUTO_FISICO);
  itens = adicionarItemAoCarrinho(itens, PRODUTO_FISICO);
  itens = adicionarItemAoCarrinho(itens, PRODUTO_DIGITAL);
  itens = adicionarItemAoCarrinho(itens, PRODUTO_DIGITAL);

  assert.equal(itens.length, 2);
  assert.equal(itens[0].quantidade, 2);
  assert.equal(itens[1].quantidade, 1);

  itens = atualizarQuantidadeCarrinho(itens, 'p2', 5);
  assert.equal(itens[1].quantidade, 1);

  const resumo = calcularResumoCarrinho(itens, 127, ACESSO_LIBERADO);
  assert.equal(resumo.quantidadeItens, 3);
  assert.equal(resumo.totalDracmas, 110);
  assert.equal(resumo.saldoDepois, 17);
  assert.equal(resumo.vaiGerarDoisPedidos, true);
  assert.equal(resumo.saldoInsuficiente, false);
});

test('carrinho detecta saldo insuficiente e informa quantas dracmas faltam', () => {
  let itens = adicionarItemAoCarrinho([], PRODUTO_FISICO);
  itens = adicionarItemAoCarrinho(itens, PRODUTO_DIGITAL);
  const resumo = calcularResumoCarrinho(itens, 60, ACESSO_LIBERADO);
  assert.equal(resumo.totalDracmas, 80);
  assert.equal(resumo.saldoInsuficiente, true);
  assert.equal(resumo.faltamDracmas, 20);
});

test('loja bloqueada impede item com preço, mas libera produtos gratuitos', () => {
  assert.deepEqual(podeAdicionarProdutoAoCarrinho(PRODUTO_FISICO, ACESSO_BLOQUEADO), {
    ok: false,
    codigoErro: 'LOJA_BLOQUEADA',
  });
  assert.deepEqual(podeAdicionarProdutoAoCarrinho(PRODUTO_GRATIS, ACESSO_BLOQUEADO), {
    ok: true,
  });

  const itens = adicionarItemAoCarrinho([], PRODUTO_GRATIS);
  const resumo = calcularResumoCarrinho(itens, 0, ACESSO_BLOQUEADO);
  assert.equal(resumo.soGratuitos, true);
  assert.equal(resumo.bloqueadoParaCompra, false);
});

test('produto digital já adquirido é bloqueado e removerItemDoCarrinho remove item', () => {
  assert.deepEqual(
    podeAdicionarProdutoAoCarrinho({ ...PRODUTO_DIGITAL, jaAdquirido: true }, ACESSO_LIBERADO),
    { ok: false, codigoErro: 'PRODUTO_DIGITAL_JA_ADQUIRIDO' }
  );
  const itens = adicionarItemAoCarrinho([], PRODUTO_FISICO);
  assert.equal(removerItemDoCarrinho(itens, 'p1').length, 0);
});
