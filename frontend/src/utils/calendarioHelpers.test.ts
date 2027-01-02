import assert from 'node:assert/strict';
import test from 'node:test';
import type { Aula, Evento } from '../api/tipos';
import {
  agruparItensPorDia,
  filtrarItensCalendario,
  formatarDataCabecalhoDia,
  formatarMesPartes,
  formatarNomeAtividade,
  gerarEstiloChipEvento,
  gerarGradeMensal,
  normalizarCorEvento,
  obterCategoriasEventos,
  obterProximosItens,
  rotuloContagemMes,
} from './calendarioHelpers';

const AULAS_EXEMPLO: Aula[] = [
  {
    id: 'a1',
    tipo: 'EBD',
    data: '2026-12-06',
    status: 'ATIVA',
    ultimaDoTrimestre: false,
  },
  {
    id: 'a2',
    tipo: 'DOUTRINA',
    data: '2026-12-09',
    status: 'ATIVA',
    ultimaDoTrimestre: false,
  },
  {
    id: 'a3',
    tipo: 'EBD',
    data: '2026-12-20',
    status: 'CANCELADA',
    ultimaDoTrimestre: false,
  },
  {
    id: 'a4',
    tipo: 'EBD',
    data: '2026-12-27',
    status: 'ATIVA',
    ultimaDoTrimestre: true,
  },
];

const EVENTOS_EXEMPLO: Evento[] = [
  {
    id: 'e1',
    titulo: 'Culto Jovem de Louvor',
    data: '2026-12-12',
    descricao: 'Encontro mensal da mocidade',
    cor: '#006633',
    categoria: 'Culto Jovem',
  },
  {
    id: 'e2',
    titulo: 'Confraternização de Fim de Ano',
    data: '2026-12-19',
    descricao: null,
    cor: null,
    categoria: 'Comunhão',
  },
];

test('gerarGradeMensal gera semanas completas com dias adjacentes e marca hoje', () => {
  const grade = gerarGradeMensal('2026-12', '2026-12-29');
  assert.equal(grade.length % 7, 0);
  assert.equal(grade.length, 35); // Dez 2026 começa na terça (2) + 31 dias = 33 -> 35 células
  assert.equal(grade[0].dataIso, '2026-11-29');
  assert.equal(grade[0].foraDoMes, true);
  assert.equal(grade[2].dataIso, '2026-12-01');
  assert.equal(grade[2].foraDoMes, false);
  const hoje = grade.find((c) => c.dataIso === '2026-12-29');
  assert.equal(hoje?.ehHoje, true);
  assert.equal(grade[grade.length - 1].dataIso, '2027-01-02');
  assert.equal(grade[grade.length - 1].foraDoMes, true);
});

test('formatarMesPartes e formatarDataCabecalhoDia formatam sem desvio de fuso', () => {
  assert.deepEqual(formatarMesPartes('2026-12'), { mesNome: 'Dezembro', ano: '2026' });
  assert.deepEqual(formatarDataCabecalhoDia('2026-12-29'), {
    dia: '29',
    mesNome: 'dezembro',
    ano: '2026',
    diaSemana: 'Terça-feira',
  });
});

test('filtrarItensCalendario filtra por tipo, busca sem acento e categoria de evento', () => {
  const soEbd = filtrarItensCalendario(AULAS_EXEMPLO, EVENTOS_EXEMPLO, 'EBD', '', '');
  assert.equal(soEbd.aulas.length, 2);
  assert.equal(soEbd.eventos.length, 0);

  const soDoutrina = filtrarItensCalendario(AULAS_EXEMPLO, EVENTOS_EXEMPLO, 'DOUTRINA', '', '');
  assert.equal(soDoutrina.aulas.length, 1);
  assert.equal(soDoutrina.aulas[0].id, 'a2');

  const canceladas = filtrarItensCalendario(AULAS_EXEMPLO, EVENTOS_EXEMPLO, 'CANCELADA', '', '');
  assert.equal(canceladas.aulas.length, 1);
  assert.equal(canceladas.aulas[0].id, 'a3');

  const buscaSemAcento = filtrarItensCalendario(
    AULAS_EXEMPLO,
    EVENTOS_EXEMPLO,
    'TODOS',
    'confraternizacao',
    ''
  );
  assert.equal(buscaSemAcento.aulas.length, 0);
  assert.equal(buscaSemAcento.eventos.length, 1);
  assert.equal(buscaSemAcento.eventos[0].id, 'e2');

  const porCategoria = filtrarItensCalendario(
    AULAS_EXEMPLO,
    EVENTOS_EXEMPLO,
    'TODOS',
    '',
    'Culto Jovem'
  );
  assert.equal(porCategoria.aulas.length, 0);
  assert.equal(porCategoria.eventos.length, 1);
  assert.equal(porCategoria.eventos[0].id, 'e1');
});

test('obterCategoriasEventos e rotuloContagemMes retornam valores ordenados e legíveis', () => {
  assert.deepEqual(obterCategoriasEventos(EVENTOS_EXEMPLO), ['Comunhão', 'Culto Jovem']);
  assert.equal(rotuloContagemMes(1, 2), '1 aula · 2 eventos');
  assert.equal(rotuloContagemMes(0, 0), 'Sem registros');
});

test('agruparItensPorDia ordena cronologicamente e obterProximosItens ignora aulas canceladas e passadas', () => {
  const grupos = agruparItensPorDia(AULAS_EXEMPLO, EVENTOS_EXEMPLO, '2026-12');
  assert.deepEqual(
    grupos.map((g) => g.dataIso),
    ['2026-12-06', '2026-12-09', '2026-12-12', '2026-12-19', '2026-12-20', '2026-12-27']
  );

  const proximos = obterProximosItens(AULAS_EXEMPLO, EVENTOS_EXEMPLO, '2026-12-12', 5);
  assert.deepEqual(
    proximos.map((p) => p.chave),
    ['ev-e1', 'ev-e2', 'aula-a4'] // aula-a3 está cancelada e deve ser omitida
  );
});

test('normalizarCorEvento e gerarEstiloChipEvento tratam cores legadas e customizadas', () => {
  assert.equal(normalizarCorEvento('#006633'), undefined);
  assert.equal(normalizarCorEvento('#003366'), undefined);
  assert.equal(normalizarCorEvento('#f5a'), '#ff55aa');
  const darkChip = gerarEstiloChipEvento('#6c5ce7', true);
  assert.ok(darkChip?.backgroundColor.includes('0.2'));
  const lightChip = gerarEstiloChipEvento('#6c5ce7', false);
  assert.ok(lightChip?.backgroundColor.includes('0.13'));
  assert.equal(gerarEstiloChipEvento(undefined, true), undefined);
});

test('formatarNomeAtividade traduz enums internos para EBD e Culto de Doutrina e permite busca pelo nome novo', () => {
  assert.equal(formatarNomeAtividade('EBD'), 'EBD');
  assert.equal(formatarNomeAtividade('DOUTRINA'), 'Culto de Doutrina');

  const buscaCulto = filtrarItensCalendario(
    AULAS_EXEMPLO,
    EVENTOS_EXEMPLO,
    'TODOS',
    'culto de doutrina',
    ''
  );
  assert.equal(buscaCulto.aulas.length, 1);
  assert.equal(buscaCulto.aulas[0].tipo, 'DOUTRINA');
});
