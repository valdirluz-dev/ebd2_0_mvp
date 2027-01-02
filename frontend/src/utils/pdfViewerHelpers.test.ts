import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ZOOM_MAX,
  ZOOM_MIN,
  ajustarZoomPdf,
  calcularAlturaEstimadaPagina,
  calcularLarguraRenderizacao,
  calcularPaginaVisivelPorScroll,
  calcularPaginasAtivas,
  deveAtualizarLarguraContainer,
  formatarPercentualZoom,
  limitarDpr,
  limitarPagina,
  normalizarAspectRatio,
  rotacionar90,
} from './pdfViewerHelpers.ts';

test('limitarPagina mantém o número dentro de 1..totalPaginas', () => {
  assert.equal(limitarPagina(0, 5), 1);
  assert.equal(limitarPagina(-3, 5), 1);
  assert.equal(limitarPagina(3.8, 5), 3);
  assert.equal(limitarPagina(9, 5), 5);
  assert.equal(limitarPagina(2, 0), 1);
  assert.equal(limitarPagina(Number.NaN, 5), 1);
});

test('ajustarZoomPdf respeita limites mínimo e máximo e arredonda corretamente', () => {
  assert.equal(ajustarZoomPdf(1, 0.25), 1.25);
  assert.equal(ajustarZoomPdf(1, -0.25), 0.75);
  assert.equal(ajustarZoomPdf(ZOOM_MIN, -0.5), ZOOM_MIN);
  assert.equal(ajustarZoomPdf(ZOOM_MAX, 0.5), ZOOM_MAX);
  assert.equal(formatarPercentualZoom(1.25), '125%');
});

test('rotacionar90 alterna em incrementos de 90 graus até retornar a 0', () => {
  assert.equal(rotacionar90(0), 90);
  assert.equal(rotacionar90(90), 180);
  assert.equal(rotacionar90(180), 270);
  assert.equal(rotacionar90(270), 0);
});

test('calcularLarguraRenderizacao calcula largura em modo ajustar ou zoom manual', () => {
  assert.equal(calcularLarguraRenderizacao(900, 1, true), 900);
  assert.equal(calcularLarguraRenderizacao(900, 1.5, false), 1290);
  assert.equal(calcularLarguraRenderizacao(400, 0.5, false), 220);
  assert.equal(calcularLarguraRenderizacao(100, 1, true), 220);
});

test('deveAtualizarLarguraContainer ignora pequenas variações de largura', () => {
  assert.equal(deveAtualizarLarguraContainer(720, 720), false);
  assert.equal(deveAtualizarLarguraContainer(720, 724), false);
  assert.equal(deveAtualizarLarguraContainer(720, 728), true);
  assert.equal(deveAtualizarLarguraContainer(720, 1200), true);
  assert.equal(deveAtualizarLarguraContainer(0, 500), true);
  assert.equal(deveAtualizarLarguraContainer(500, 0), false);
});

test('normalizarAspectRatio e calcularAlturaEstimadaPagina preservam proporções inclusive na rotação', () => {
  assert.equal(normalizarAspectRatio(595, 842), 1.4151);
  assert.equal(normalizarAspectRatio(0, 842), 1.4142);
  assert.equal(calcularAlturaEstimadaPagina(600, 1.4, 0), 840);
  assert.equal(calcularAlturaEstimadaPagina(600, 1.4, 90), 429);
  assert.equal(calcularAlturaEstimadaPagina(600, 1.4, 180), 840);
  assert.equal(calcularAlturaEstimadaPagina(600, 1.4, 270), 429);
});

test('calcularPaginasAtivas inclui janela ao redor da página atual e páginas observadas', () => {
  const ativas = calcularPaginasAtivas(10, 120, [11, 12, 13, 999, 0], 2);
  assert.deepEqual([...ativas].sort((a, b) => a - b), [8, 9, 10, 11, 12, 13]);

  const inicio = calcularPaginasAtivas(1, 50, [], 2);
  assert.deepEqual([...inicio].sort((a, b) => a - b), [1, 2, 3]);

  const vazio = calcularPaginasAtivas(1, 0, [1], 2);
  assert.equal(vazio.size, 0);
});

test('limitarDpr restringe o fator de pixels entre 1 e 2', () => {
  assert.equal(limitarDpr(Number.NaN), 1);
  assert.equal(limitarDpr(0.5), 1);
  assert.equal(limitarDpr(1.5), 1.5);
  assert.equal(limitarDpr(3), 2);
});

test('calcularPaginaVisivelPorScroll identifica a página visível durante rolagem vertical', () => {
  const posicoes = [
    { pagina: 1, topo: 0, altura: 600 },
    { pagina: 2, topo: 620, altura: 600 },
    { pagina: 3, topo: 1240, altura: 600 },
  ];
  assert.equal(calcularPaginaVisivelPorScroll(posicoes, 0, 500), 1);
  assert.equal(calcularPaginaVisivelPorScroll(posicoes, 520, 500), 2);
  assert.equal(calcularPaginaVisivelPorScroll(posicoes, 1180, 500), 3);
  assert.equal(calcularPaginaVisivelPorScroll([], 0, 500), 1);
});
