import assert from 'node:assert/strict';
import test from 'node:test';
import { ehUrlExternaHttp, sanitizarUrlMarkdown } from './markdownHelpers.ts';

test('sanitizarUrlMarkdown permite http, https e mailto válidos', () => {
  assert.equal(sanitizarUrlMarkdown('https://ebd.exemplo.com/licao'), 'https://ebd.exemplo.com/licao');
  assert.equal(sanitizarUrlMarkdown('http://exemplo.com/guia'), 'http://exemplo.com/guia');
  assert.equal(sanitizarUrlMarkdown('mailto:contato@exemplo.com'), 'mailto:contato@exemplo.com');
  assert.equal(sanitizarUrlMarkdown('  https://exemplo.com  '), 'https://exemplo.com/');
});

test('sanitizarUrlMarkdown bloqueia esquemas perigosos e entradas inválidas', () => {
  assert.equal(sanitizarUrlMarkdown('javascript:alert(1)'), '');
  assert.equal(sanitizarUrlMarkdown('JAVASCRIPT:alert(1)'), '');
  assert.equal(sanitizarUrlMarkdown('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizarUrlMarkdown('vbscript:msgbox(1)'), '');
  assert.equal(sanitizarUrlMarkdown('//evil.example.com'), '');
  assert.equal(sanitizarUrlMarkdown('caminho/relativo'), '');
  assert.equal(sanitizarUrlMarkdown(''), '');
  assert.equal(sanitizarUrlMarkdown(null), '');
  assert.equal(sanitizarUrlMarkdown(undefined), '');
});

test('ehUrlExternaHttp distingue http/https de mailto e inválidos', () => {
  assert.equal(ehUrlExternaHttp('https://exemplo.com'), true);
  assert.equal(ehUrlExternaHttp('http://exemplo.com'), true);
  assert.equal(ehUrlExternaHttp('mailto:a@b.com'), false);
  assert.equal(ehUrlExternaHttp(''), false);
});
