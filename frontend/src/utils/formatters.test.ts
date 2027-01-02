import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatarDataCalendario,
  formatarIsoParaBr,
  formatarMascaraDataBr,
  converterBrParaIso,
  ehDataIsoValida,
  formatarMesRotulo,
  deslocarMes,
  obterIniciais,
  normalizarPagina,
  alternarCriterioComExclusividade,
  calcularDracmasAlunoRascunho,
  calcularResumoAula,
  validarNomeUsuario,
  validarUrlHttps,
} from './formatters';
import { formatarMensagemErro } from '../mensagens';
import type { Criterio } from '../api/tipos';

const CATALOGO_EXEMPLO: Criterio[] = [
  { id: '1', codigo: 'BIBLIA', nome: 'Bíblia', grupo: 'GERAL', dracmas: 4 },
  { id: '2', codigo: 'PERGUNTAS', nome: 'Perguntas', grupo: 'GERAL', dracmas: 3 },
  { id: '3', codigo: 'PONTUAL_CULTO', nome: 'Pontualidade Culto', grupo: 'PONTUALIDADE', dracmas: 2 },
  { id: '4', codigo: 'PONTUAL_AULA', nome: 'Pontualidade Aula', grupo: 'PONTUALIDADE', dracmas: 1 },
];

test('formatarDataCalendario preserva data sem deslocar fuso horário', () => {
  assert.equal(formatarDataCalendario('2026-12-20'), '20/12/2026');
  assert.equal(formatarDataCalendario('2027-01-02'), '02/01/2027');
  assert.equal(formatarDataCalendario(null), '—');
});

test('helpers de data BR/ISO formatam e validam corretamente', () => {
  assert.equal(formatarIsoParaBr('2008-05-14'), '14/05/2008');
  assert.equal(formatarIsoParaBr(''), '');
  assert.equal(formatarMascaraDataBr('14052008'), '14/05/2008');
  assert.equal(formatarMascaraDataBr('14/05/200'), '14/05/200');
  assert.equal(formatarMascaraDataBr('14a05b'), '14/05');
  assert.equal(converterBrParaIso('14/05/2008'), '2008-05-14');
  assert.equal(converterBrParaIso('29/02/2024'), '2024-02-29');
  assert.equal(converterBrParaIso('29/02/2023'), null);
  assert.equal(converterBrParaIso('31/04/2020'), null);
  assert.equal(converterBrParaIso('14/05/20'), null);
  assert.equal(ehDataIsoValida('2008-05-14'), true);
  assert.equal(ehDataIsoValida('2023-02-29'), false);
  assert.equal(ehDataIsoValida(''), false);
});

test('deslocarMes navega entre anos corretamente', () => {
  assert.equal(deslocarMes('2026-12', 1), '2027-01');
  assert.equal(deslocarMes('2026-01', -1), '2025-12');
  assert.equal(formatarMesRotulo('2026-12'), 'Dezembro 2026');
});

test('obterIniciais gera iniciais consistentes', () => {
  assert.equal(obterIniciais('pedro.silva'), 'PS');
  assert.equal(obterIniciais('Ana Maria Costa'), 'AC');
  assert.equal(obterIniciais('joao'), 'JO');
  assert.equal(obterIniciais(''), '?');
});

test('normalizarPagina calcula last quando ausente', () => {
  assert.equal(
    normalizarPagina({ content: [], page: 0, size: 20, totalElements: 40, totalPages: 2 }).last,
    false
  );
  assert.equal(
    normalizarPagina({ content: [], page: 1, size: 20, totalElements: 40, totalPages: 2 }).last,
    true
  );
  assert.equal(
    normalizarPagina({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 }).last,
    true
  );
});

test('alternarCriterioComExclusividade garante apenas uma pontualidade por aluno', () => {
  let sel = alternarCriterioComExclusividade([], 'BIBLIA', CATALOGO_EXEMPLO);
  sel = alternarCriterioComExclusividade(sel, 'PONTUAL_CULTO', CATALOGO_EXEMPLO);
  assert.deepEqual(sel, ['BIBLIA', 'PONTUAL_CULTO']);

  sel = alternarCriterioComExclusividade(sel, 'PONTUAL_AULA', CATALOGO_EXEMPLO);
  assert.deepEqual(sel, ['BIBLIA', 'PONTUAL_AULA']);

  sel = alternarCriterioComExclusividade(sel, 'PONTUAL_AULA', CATALOGO_EXEMPLO);
  assert.deepEqual(sel, ['BIBLIA']);
});

test('calcularDracmasAlunoRascunho e calcularResumoAula somam P=1 + critérios', () => {
  assert.equal(calcularDracmasAlunoRascunho('P', ['BIBLIA', 'PONTUAL_CULTO'], CATALOGO_EXEMPLO), 7);
  assert.equal(calcularDracmasAlunoRascunho('F', ['BIBLIA'], CATALOGO_EXEMPLO), 0);

  const resumo = calcularResumoAula(
    [
      { situacao: 'P', criterios: ['BIBLIA'] },
      { situacao: 'F', criterios: [] },
      { situacao: 'FJ', criterios: [] },
      { situacao: null, criterios: [] },
    ],
    CATALOGO_EXEMPLO
  );
  assert.deepEqual(resumo, { p: 1, f: 1, fj: 1, semRegistro: 1, totalDracmas: 5 });
});

test('formatarMensagemErro interpola detalhes e usa fallback', () => {
  assert.equal(
    formatarMensagemErro('LIMITE_EXTRAS_EXCEDIDO', { extrasRestantes: 5 }),
    'Este aluno está no top 3 e só pode receber mais 5 dracmas extras neste trimestre.'
  );
  assert.equal(
    formatarMensagemErro('CONTA_BLOQUEADA', { minutosRestantes: 28 }),
    'Muitas tentativas. Tente de novo em 28 minutos ou peça ao professor uma nova senha.'
  );
  assert.equal(
    formatarMensagemErro('DESCONHECIDO'),
    'Algo deu errado do nosso lado. Tente de novo em instantes.'
  );
});

test('validadores de nomeUsuario e URL https', () => {
  assert.equal(validarNomeUsuario('pedro.silva_01'), true);
  assert.equal(validarNomeUsuario('ab'), false);
  assert.equal(validarNomeUsuario('pedro silva'), false);
  assert.equal(validarUrlHttps('https://exemplo.com/foto.jpg'), true);
  assert.equal(validarUrlHttps('http://exemplo.com/foto.jpg'), false);
});
