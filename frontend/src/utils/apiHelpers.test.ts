import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ehUuid,
  executarParaAlunoComFallback,
  formatarPercentualSeguro,
  normalizarFrequenciasAluno,
  parsearCorpoJsonSeguro,
} from './apiHelpers.ts';

test('normalizarFrequenciasAluno aceita array direto e envelopes variados', () => {
  const direto = normalizarFrequenciasAluno([
    {
      frequenciaId: 'f1',
      aulaId: 'a1',
      data: '2026-12-13',
      tipo: 'EBD',
      situacao: 'F',
      justificativa: null,
    },
  ]);
  assert.equal(direto.length, 1);
  assert.equal(direto[0].frequenciaId, 'f1');

  const viaItens = normalizarFrequenciasAluno({
    itens: [
      {
        frequenciaId: 'f2',
        aulaId: 'a2',
        data: '2026-12-15',
        tipo: 'DOUTRINA',
        situacao: 'FJ',
        justificativa: { status: 'ACEITA', rejeicoes: 0 },
      },
    ],
  });
  assert.equal(viaItens.length, 1);
  assert.equal(viaItens[0].situacao, 'FJ');

  const viaContent = normalizarFrequenciasAluno({
    content: [
      {
        id: 'f3',
        situacao: 'F',
        aula: { id: 'a3', data: '2026-12-06', tipo: 'EBD' },
        justificativa: null,
      } as never,
    ],
  });
  assert.equal(viaContent.length, 1);
  assert.equal(viaContent[0].frequenciaId, 'f3');
  assert.equal(viaContent[0].aulaId, 'a3');
  assert.equal(viaContent[0].data, '2026-12-06');

  assert.deepEqual(normalizarFrequenciasAluno(null), []);
  assert.deepEqual(normalizarFrequenciasAluno(undefined), []);
});

test('executarParaAlunoComFallback tenta me e faz fallback para UUID em 400/404/500', async () => {
  const idsChamados: string[] = [];
  const res = await executarParaAlunoComFallback('uuid-123', async (id) => {
    idsChamados.push(id);
    if (id === 'me') {
      throw Object.assign(new Error('bad id'), { status: 400 });
    }
    return { ok: true, id };
  });

  assert.deepEqual(idsChamados, ['me', 'uuid-123']);
  assert.deepEqual(res, { ok: true, id: 'uuid-123' });
});

test('executarParaAlunoComFallback nao repete em 401/403 e retorna direto quando me funciona', async () => {
  const idsSucesso: string[] = [];
  const ok = await executarParaAlunoComFallback('uuid-123', async (id) => {
    idsSucesso.push(id);
    return id;
  });
  assert.equal(ok, 'me');
  assert.deepEqual(idsSucesso, ['me']);

  await assert.rejects(
    () =>
      executarParaAlunoComFallback('uuid-123', async () => {
        throw Object.assign(new Error('unauthorized'), { status: 401 });
      }),
    (err: unknown) => (err as { status?: number }).status === 401
  );
});

test('ehUuid valida UUIDs reais e rejeita IDs inválidos', () => {
  assert.equal(ehUuid('550e8400-e29b-41d4-a716-446655440000'), true);
  assert.equal(ehUuid('id-invalido'), false);
  assert.equal(ehUuid('me'), false);
  assert.equal(ehUuid(undefined), false);
});

test('formatarPercentualSeguro trata numeros, strings BigDecimal e nulos', () => {
  assert.equal(formatarPercentualSeguro(85.5), '85,5%');
  assert.equal(formatarPercentualSeguro('92.34' as unknown as number, 1), '92,3%');
  assert.equal(formatarPercentualSeguro(null, 1, '—'), '—');
  assert.equal(formatarPercentualSeguro(undefined, 1, 'n/d'), 'n/d');
  assert.equal(formatarPercentualSeguro('abc' as unknown as number, 1, '—'), '—');
});

test('parsearCorpoJsonSeguro evita SyntaxError em respostas vazias ou nao-JSON', () => {
  assert.equal(parsearCorpoJsonSeguro(''), undefined);
  assert.equal(parsearCorpoJsonSeguro('   \n\t  '), undefined);
  assert.equal(parsearCorpoJsonSeguro('OK', 'text/plain'), undefined);
  assert.equal(parsearCorpoJsonSeguro('Trimestre encerrado'), undefined);
  assert.deepEqual(
    parsearCorpoJsonSeguro('{"badgesConcedidos":[]}', 'application/json;charset=UTF-8'),
    { badgesConcedidos: [] }
  );
  assert.deepEqual(parsearCorpoJsonSeguro('[{"id":"p1"}]'), [{ id: 'p1' }]);
  assert.equal(parsearCorpoJsonSeguro('true', 'application/json'), true);
  assert.equal(parsearCorpoJsonSeguro('{invalido', 'application/json'), undefined);
});

