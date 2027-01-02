import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chaveVerificacaoAniversario,
  dataLocalHoje,
  jaVerificouAniversarioHoje,
  registrarVerificacaoAniversarioHoje,
  type StorageBasico,
} from './aniversarioHelpers';

function criarStorageMemoria(): StorageBasico & { dados: Map<string, string> } {
  const dados = new Map<string, string>();
  return {
    dados,
    getItem: (key) => dados.get(key) ?? null,
    setItem: (key, value) => {
      dados.set(key, value);
    },
  };
}

test('dataLocalHoje formata usando o calendário local YYYY-MM-DD', () => {
  const dt = new Date(2027, 0, 5, 23, 59, 0);
  assert.equal(dataLocalHoje(dt), '2027-01-05');
});

test('jaVerificouAniversarioHoje e registrarVerificacaoAniversarioHoje isolam usuário e data', () => {
  const storage = criarStorageMemoria();
  assert.equal(jaVerificouAniversarioHoje(storage, 'aluno-1', '2027-01-05'), false);

  registrarVerificacaoAniversarioHoje(storage, 'aluno-1', '2027-01-05');
  assert.equal(jaVerificouAniversarioHoje(storage, 'aluno-1', '2027-01-05'), true);
  assert.equal(jaVerificouAniversarioHoje(storage, 'aluno-1', '2027-01-06'), false);
  assert.equal(jaVerificouAniversarioHoje(storage, 'aluno-2', '2027-01-05'), false);

  const salvo = JSON.parse(storage.dados.get(chaveVerificacaoAniversario('aluno-1')) ?? '{}');
  assert.deepEqual(salvo, { usuarioId: 'aluno-1', data: '2027-01-05' });
});

test('helpers toleram JSON inválido e storage que lança erro', () => {
  const storage = criarStorageMemoria();
  storage.dados.set(chaveVerificacaoAniversario('aluno-1'), '{invalido');
  assert.equal(jaVerificouAniversarioHoje(storage, 'aluno-1', '2027-01-05'), false);

  const quebrado: StorageBasico = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('blocked');
    },
  };
  assert.equal(jaVerificouAniversarioHoje(quebrado, 'aluno-1', '2027-01-05'), false);
  assert.doesNotThrow(() => registrarVerificacaoAniversarioHoje(quebrado, 'aluno-1', '2027-01-05'));
});
