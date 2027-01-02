import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CSP_PAGINA_HTML,
  LIMITE_PAGINA_BYTES,
  LIMITE_PDF_BYTES,
  extrairNomeArquivoContentDisposition,
  formatarTamanhoBytes,
  injetarCspHtml,
  montarFormDataMaterial,
  normalizarDadosMaterialParaEnvio,
  obterDestinoRetornoSeguro,
  ordenarMateriaisPorOrdemETitulo,
  validarArquivoMaterial,
  validarUrlHttpEstrita,
} from './materiaisHelpers';

test('validarUrlHttpEstrita aceita apenas HTTP/HTTPS válidos', () => {
  assert.equal(validarUrlHttpEstrita('https://exemplo.com/licao'), true);
  assert.equal(validarUrlHttpEstrita('http://exemplo.com/licao?a=1'), true);
  assert.equal(validarUrlHttpEstrita('javascript:alert(1)'), false);
  assert.equal(validarUrlHttpEstrita('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(validarUrlHttpEstrita('ftp://exemplo.com/arq'), false);
  assert.equal(validarUrlHttpEstrita(''), false);
});

test('extrairNomeArquivoContentDisposition preserva acentos e sanitiza caminhos', () => {
  assert.equal(
    extrairNomeArquivoContentDisposition(
      "inline; filename=\"licao.pdf\"; filename*=UTF-8''Li%C3%A7%C3%A3o%20EBD%204%C2%BA.pdf",
      'fallback.pdf'
    ),
    'Lição EBD 4º.pdf'
  );
  assert.equal(
    extrairNomeArquivoContentDisposition('attachment; filename="../../segredo.pdf"', 'fallback.pdf'),
    'segredo.pdf'
  );
  assert.equal(extrairNomeArquivoContentDisposition(null, 'padrao.html'), 'padrao.html');
});

test('injetarCspHtml adiciona meta CSP em HTML com ou sem head', () => {
  const comHead = injetarCspHtml('<!DOCTYPE html><html><head><title>Oi</title></head><body>Ok</body></html>');
  assert.ok(comHead.includes(CSP_PAGINA_HTML));
  assert.ok(comHead.includes('<title>Oi</title>'));

  const fragmento = injetarCspHtml('<h1>Estudo</h1>');
  assert.ok(fragmento.includes(CSP_PAGINA_HTML));
  assert.ok(fragmento.includes('<h1>Estudo</h1>'));
});

test('validarArquivoMaterial aplica limites de 10MB para PDF e 2MB UTF-8 para PAGINA', async () => {
  const pdfOk = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], 'licao.pdf', {
    type: 'application/pdf',
  });
  assert.equal(await validarArquivoMaterial('PDF', pdfOk), null);

  const pdfGrande = new File([new Uint8Array(LIMITE_PDF_BYTES + 1)], 'grande.pdf', {
    type: 'application/pdf',
  });
  assert.ok(await validarArquivoMaterial('PDF', pdfGrande));

  const htmlOk = new File(['<h1>Lição bíblica</h1>'], 'estudo.html', { type: 'text/html' });
  assert.equal(await validarArquivoMaterial('PAGINA', htmlOk), null);

  const htmlGrande = new File([new Uint8Array(LIMITE_PAGINA_BYTES + 1)], 'grande.html', {
    type: 'text/html',
  });
  assert.ok(await validarArquivoMaterial('PAGINA', htmlGrande));

  // Sequência de bytes inválida em UTF-8
  const htmlUtf8Invalido = new File([new Uint8Array([0xff, 0xfe, 0xfd])], 'invalido.html', {
    type: 'text/html',
  });
  assert.ok(await validarArquivoMaterial('PAGINA', htmlUtf8Invalido));
});

test('normalizarDadosMaterialParaEnvio e montarFormDataMaterial respeitam DTO real', async () => {
  const dadosLink = normalizarDadosMaterialParaEnvio({
    titulo: '  Vídeo da lição  ',
    descricao: '   ',
    categoria: 'VIDEO',
    tipoConteudo: 'LINK',
    url: 'https://youtube.com/watch?v=123',
    nomeArquivo: 'nao-deve-ir.pdf',
    ordem: 2,
    ativo: true,
  });
  assert.equal(dadosLink.titulo, 'Vídeo da lição');
  assert.equal(dadosLink.descricao, null);
  assert.equal(dadosLink.url, 'https://youtube.com/watch?v=123');
  assert.equal(dadosLink.nomeArquivo, null);

  const dadosPdf = normalizarDadosMaterialParaEnvio({
    titulo: 'Revista',
    categoria: 'REVISTA',
    tipoConteudo: 'PDF',
    url: 'https://nao-deve-ir.com',
    nomeArquivo: 'revista.pdf',
    ordem: 1,
    ativo: true,
  });
  assert.equal(dadosPdf.url, null);
  assert.equal(dadosPdf.nomeArquivo, 'revista.pdf');

  const arquivo = new File(['%PDF'], 'revista.pdf', { type: 'application/pdf' });
  const fd = montarFormDataMaterial(dadosPdf, arquivo);
  const parteDados = fd.get('dados') as Blob;
  assert.equal(parteDados.type, 'application/json');
  assert.deepEqual(JSON.parse(await parteDados.text()), dadosPdf);
  assert.ok(fd.get('arquivo') instanceof File);
});

test('ordenarMateriaisPorOrdemETitulo, formatarTamanhoBytes e obterDestinoRetornoSeguro', () => {
  const ordenados = ordenarMateriaisPorOrdemETitulo([
    {
      id: '2',
      titulo: 'Zelo',
      descricao: null,
      categoria: 'REVISTA',
      tipoConteudo: 'LINK',
      url: 'https://ex.com',
      nomeArquivo: null,
      previewUrl: null,
      ordem: 1,
      ativo: true,
      tamanhoBytes: null,
    },
    {
      id: '1',
      titulo: 'Abertura',
      descricao: null,
      categoria: 'EBOOK',
      tipoConteudo: 'PDF',
      url: null,
      nomeArquivo: 'abertura.pdf',
      previewUrl: null,
      ordem: 1,
      ativo: true,
      tamanhoBytes: 1536,
    },
    {
      id: '3',
      titulo: 'Zero',
      descricao: null,
      categoria: 'VIDEO',
      tipoConteudo: 'LINK',
      url: 'https://ex.com',
      nomeArquivo: null,
      previewUrl: null,
      ordem: 0,
      ativo: true,
      tamanhoBytes: null,
    },
  ]);
  assert.deepEqual(ordenados.map((m) => m.id), ['3', '1', '2']);
  assert.equal(formatarTamanhoBytes(512), '512 B');
  assert.equal(formatarTamanhoBytes(2048), '2 KB');
  assert.equal(formatarTamanhoBytes(null), null);

  assert.equal(obterDestinoRetornoSeguro({ de: '/materiais/abc-123' }, '/desempenho'), '/materiais/abc-123');
  assert.equal(obterDestinoRetornoSeguro({ de: '//evil.com' }, '/desempenho'), '/desempenho');
  assert.equal(obterDestinoRetornoSeguro({ de: 'https://evil.com' }, '/desempenho'), '/desempenho');
  assert.equal(obterDestinoRetornoSeguro({ de: '/entrar' }, '/desempenho'), '/desempenho');
});
