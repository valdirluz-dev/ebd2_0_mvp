import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CACHE_TTL_MS,
  CHAVE_TEMA_PADRAO,
  DEFAULT_THEME_MANIFEST,
  gerarTokensCssDoManifesto,
  caminhoAssetTema,
  coresDoModo,
  gravarManifestoCache,
  lerManifestoCache,
  lerTemaAtivoCache,
  limparCacheManifesto,
  mensagemModoUnico,
  obterModosSuportados,
  podeAtivarTema,
  resolverAssetPorModo,
  resolverModoEfetivo,
  resolverTemaEfetivo,
  salvarTemaAtivoCache,
  temaPermiteAlternarModo,
  validarCorCss,
  validarManifestoTema,
  validarUrlAsset,
  type StorageLike,
} from './manifesto';
import {
  chaveDoTema,
  normalizarChaveTema,
  normalizarListaMeusTemas,
  normalizarListaTemas,
  normalizarTemaAtivoResposta,
} from './normalizacao';
import {
  PROMESSA_ESTRELAS_ASSET_SLOTS,
  PROMESSA_ESTRELAS_ID,
  PROMESSA_ESTRELAS_MANIFEST,
} from './promessaEstrelasManifest';
import { formatarMensagemErro } from '../mensagens';

function criarStorageMemoria(): StorageLike {
  const mapa = new Map<string, string>();
  return {
    getItem: (k) => mapa.get(k) ?? null,
    setItem: (k, v) => {
      mapa.set(k, v);
    },
    removeItem: (k) => {
      mapa.delete(k);
    },
  };
}

describe('Theme Engine — Validação e Tokens', () => {
  it('rejeita manifestos nulos, arrays ou sem ID/nome e retorna tema padrão', () => {
    assert.equal(validarManifestoTema(null).valido, false);
    assert.equal(validarManifestoTema(null).manifesto.id, CHAVE_TEMA_PADRAO);
    assert.equal(validarManifestoTema([]).valido, false);
    assert.equal(validarManifestoTema({ nome: 'Sem ID' }).valido, false);
    assert.equal(validarManifestoTema({ id: 'abc!!invalido', nome: 'Bad' }).valido, false);
    assert.equal(validarManifestoTema({ id: 'cyber_neon', nome: '' }).valido, false);
  });

  it('valida manifesto Cyber Neon completo e preserva modos light/dark independentes', () => {
    const res = validarManifestoTema({
      id: 'cyber_neon',
      nome: 'Cyber Neon',
      versao: '1.2.0',
      skin: 'cyber',
      cores: {
        light: {
          primary: '#6D28D9',
          background: '#F4F1FC',
          surface: '#FFFFFF',
          text: '#1B1130',
        },
        dark: {
          primary: '#A855F7',
          background: '#080512',
          surface: '#120C24',
          text: '#F5F1FF',
        },
      },
      assets: {
        wallpaper: 'https://cdn.exemplo.com/cyber-bg.webp',
        wallpaperLight: 'https://cdn.exemplo.com/cyber-bg-light.webp',
        avatarFrame: 'https://cdn.exemplo.com/frame.png',
      },
    });

    assert.equal(res.valido, true);
    assert.equal(res.manifesto.skin, 'cyber');
    assert.equal(res.manifesto.cores.light?.primary, '#6D28D9');
    assert.equal(res.manifesto.cores.dark?.primary, '#A855F7');

    const tokensLight = gerarTokensCssDoManifesto(res.manifesto, 'light');
    const tokensDark = gerarTokensCssDoManifesto(res.manifesto, 'dark');

    assert.equal(tokensLight['--color-bg'], '#F4F1FC');
    assert.equal(tokensDark['--color-bg'], '#080512');
    assert.equal(tokensLight['--theme-wallpaper'], 'url("https://cdn.exemplo.com/cyber-bg-light.webp")');
    assert.equal(tokensDark['--theme-wallpaper'], 'url("https://cdn.exemplo.com/cyber-bg.webp")');
  });

  it('sanitiza cores malformadas e bloqueia URLs perigosas (javascript:/vbscript:/injenção CSS)', () => {
    assert.equal(validarCorCss('#7C3AED'), '#7C3AED');
    assert.equal(validarCorCss('rgba(124, 58, 237, 0.5)'), 'rgba(124, 58, 237, 0.5)');
    assert.equal(validarCorCss('red; background:url(x)'), null);
    assert.equal(validarUrlAsset('javascript:alert(1)'), null);
    assert.equal(validarUrlAsset('https://ok.com/img.png")'), null);
    assert.equal(validarUrlAsset('https://ok.com/img.png'), 'https://ok.com/img.png');
    assert.equal(validarUrlAsset('/assets/cyber.jpg'), '/assets/cyber.jpg');

    const res = validarManifestoTema({
      id: 'tema_ruim',
      nome: 'Tema com campos ruins',
      versao: 'invalid',
      skin: 'alien_desconhecida',
      cores: {
        dark: {
          primary: 'expression(alert(1))',
        },
      },
      assets: {
        loginBackground: 'javascript:evil()',
      },
    });

    assert.equal(res.valido, true);
    assert.equal(res.manifesto.skin, 'default');
    assert.equal(res.manifesto.versao, '1.0.0');
    assert.equal(res.manifesto.cores.dark?.primary, DEFAULT_THEME_MANIFEST.cores.dark?.primary);
    assert.equal(res.manifesto.assets?.loginBackground, null);
    assert.ok(res.avisos.length >= 2);
  });

  it('prioriza preview sobre tema ativo e faz fallback para padrão sem mutar estado', () => {
    const ativo = validarManifestoTema({ id: 'tema_a', nome: 'A', skin: 'minimal' }).manifesto;
    const preview = validarManifestoTema({ id: 'cyber_neon', nome: 'Cyber Neon', skin: 'cyber' }).manifesto;

    assert.equal(resolverTemaEfetivo(null, null).id, CHAVE_TEMA_PADRAO);
    assert.equal(resolverTemaEfetivo(ativo, null).id, 'tema_a');
    assert.equal(resolverTemaEfetivo(ativo, preview).id, 'cyber_neon');
    assert.equal(resolverTemaEfetivo(ativo, null).id, 'tema_a');
  });

  it('resolve assets por modo com fallback para imagem principal quando variante clara falta', () => {
    const assets = {
      wallpaper: 'https://cdn.exemplo.com/dark.jpg',
      rankingBackground: 'https://cdn.exemplo.com/rank.jpg',
      rankingBackgroundLight: 'https://cdn.exemplo.com/rank-light.jpg',
    };
    assert.equal(resolverAssetPorModo(assets, 'wallpaper', 'light'), 'https://cdn.exemplo.com/dark.jpg');
    assert.equal(resolverAssetPorModo(assets, 'rankingBackground', 'light'), 'https://cdn.exemplo.com/rank-light.jpg');
    assert.equal(resolverAssetPorModo(assets, 'rankingBackground', 'dark'), 'https://cdn.exemplo.com/rank.jpg');
  });

  it('valida posse de tema para ativação e permite restaurar tema padrão', () => {
    const inventario = ['cyber_neon'];
    assert.equal(podeAtivarTema('default', inventario), true);
    assert.equal(podeAtivarTema('cyber_neon', inventario), true);
    assert.equal(podeAtivarTema('CYBER_NEON', inventario), true);
    assert.equal(podeAtivarTema('medieval_gold', inventario), false);
    assert.equal(podeAtivarTema('', inventario), false);
  });

  it('faz cache de manifestos com expiração TTL e limpeza segura', () => {
    const storage = criarStorageMemoria();
    const manifesto = validarManifestoTema({
      id: 'cyber_neon',
      nome: 'Cyber Neon',
      versao: '1.0.0',
      skin: 'cyber',
    }).manifesto;

    gravarManifestoCache(storage, 'cyber_neon', manifesto, 1000);
    assert.equal(lerManifestoCache(storage, 'cyber_neon', 1000 + 100)?.id, 'cyber_neon');
    assert.equal(lerManifestoCache(storage, 'cyber_neon', 1000 + CACHE_TTL_MS + 1), null);

    gravarManifestoCache(storage, 'cyber_neon', manifesto, 2000);
    limparCacheManifesto(storage, 'cyber_neon');
    assert.equal(lerManifestoCache(storage, 'cyber_neon', 2100), null);

    salvarTemaAtivoCache(storage, 'user-1', 'cyber_neon');
    assert.equal(lerTemaAtivoCache(storage, 'user-1'), 'cyber_neon');
    salvarTemaAtivoCache(storage, 'user-1', null);
    assert.equal(lerTemaAtivoCache(storage, 'user-1'), null);
  });

  it('formata erros de compra/ativação de temas corretamente em português', () => {
    assert.equal(formatarMensagemErro('TEMA_JA_ADQUIRIDO'), 'Você já possui este UI Kit no seu inventário.');
    assert.equal(formatarMensagemErro('TEMA_NAO_ADQUIRIDO'), 'Compre este UI Kit na loja antes de ativá-lo.');
    assert.equal(
      formatarMensagemErro('SALDO_INSUFICIENTE', { faltam: 150 }),
      'Faltam 150 dracmas para esta compra.'
    );
    assert.equal(formatarMensagemErro('MANIFESTO_INVALIDO'), 'Não foi possível aplicar este tema. Mantivemos o visual padrão.');
  });

  it('valida Promessa das Estrelas (skin galaxy, somente dark), tokens de vidro/navegação e assets publicados', () => {
    const res = validarManifestoTema(PROMESSA_ESTRELAS_MANIFEST);
    assert.equal(res.valido, true);
    assert.equal(res.manifesto.id, PROMESSA_ESTRELAS_ID);
    assert.equal(res.manifesto.skin, 'galaxy');
    assert.deepEqual(res.manifesto.modos, ['dark']);
    assert.equal(res.manifesto.cores.light, undefined);
    assert.equal(res.manifesto.assets?.wallpaper, '/assets/themes/promessa_estrelas/wallpaper-dark.webp');
    assert.equal(res.manifesto.assets?.loginBackground, '/assets/themes/promessa_estrelas/login-bg-dark.webp');
    assert.equal(res.manifesto.assets?.rankingBackground, '/assets/themes/promessa_estrelas/ranking-bg-dark.webp');
    assert.equal(res.manifesto.assets?.avatarFrame, '/assets/themes/promessa_estrelas/avatar-frame.png');
    assert.equal(res.manifesto.assets?.rankingFrame, '/assets/themes/promessa_estrelas/ranking-frame.png');
    assert.equal(res.manifesto.assets?.previewImage, '/assets/themes/promessa_estrelas/preview.webp');

    const tokensDark = gerarTokensCssDoManifesto(res.manifesto, 'dark');
    assert.equal(tokensDark['--theme-surface-glass'], 'rgba(19, 14, 42, 0.72)');
    assert.ok(tokensDark['--theme-nav-active-glow'].includes('rgba'));
    assert.equal(tokensDark['--theme-wallpaper'], 'url("/assets/themes/promessa_estrelas/wallpaper-dark.webp")');
    assert.equal(tokensDark['--theme-login-bg'], 'url("/assets/themes/promessa_estrelas/login-bg-dark.webp")');
    assert.equal(tokensDark['--theme-ranking-bg'], 'url("/assets/themes/promessa_estrelas/ranking-bg-dark.webp")');
    assert.equal(tokensDark['--theme-avatar-frame'], 'url("/assets/themes/promessa_estrelas/avatar-frame.png")');
    assert.equal(tokensDark['--theme-ranking-frame'], 'url("/assets/themes/promessa_estrelas/ranking-frame.png")');

    // Pedir o modo claro nunca gera uma versão clara genérica: os tokens continuam escuros.
    const tokensSolicitandoLight = gerarTokensCssDoManifesto(res.manifesto, 'light');
    assert.deepEqual(tokensSolicitandoLight, tokensDark);
  });

  it('declara modos suportados por manifesto e limita o modo efetivo sem perder a preferência', () => {
    const escuro = PROMESSA_ESTRELAS_MANIFEST;
    assert.deepEqual(obterModosSuportados(escuro), ['dark']);
    assert.equal(temaPermiteAlternarModo(escuro), false);
    assert.equal(resolverModoEfetivo('light', escuro), 'dark');
    assert.equal(resolverModoEfetivo('dark', escuro), 'dark');
    assert.equal(mensagemModoUnico(escuro), 'Este tema utiliza apenas o modo escuro');

    // Tema padrão e temas sem `modos` suportam ambos os modos.
    assert.deepEqual(obterModosSuportados(DEFAULT_THEME_MANIFEST), ['light', 'dark']);
    assert.equal(temaPermiteAlternarModo(DEFAULT_THEME_MANIFEST), true);
    assert.equal(resolverModoEfetivo('light', DEFAULT_THEME_MANIFEST), 'light');
    assert.equal(mensagemModoUnico(DEFAULT_THEME_MANIFEST), null);

    const soClaro = validarManifestoTema({
      id: 'alvorada',
      nome: 'Alvorada',
      modos: ['light'],
      cores: { light: { primary: '#0F766E' }, dark: { primary: '#2DD4BF' } },
    }).manifesto;
    assert.deepEqual(soClaro.modos, ['light']);
    assert.equal(soClaro.cores.dark, undefined);
    assert.equal(resolverModoEfetivo('dark', soClaro), 'light');
    assert.equal(mensagemModoUnico(soClaro), 'Este tema utiliza apenas o modo claro');

    const ambos = validarManifestoTema({ id: 'eden', nome: 'Éden', modos: ['light', 'dark'] }).manifesto;
    assert.equal(temaPermiteAlternarModo(ambos), true);
    assert.equal(resolverModoEfetivo('light', ambos), 'light');
    assert.equal(coresDoModo(ambos, 'dark').primary !== undefined, true);

    // Valores inválidos de `modos` caem para claro + escuro.
    assert.deepEqual(validarManifestoTema({ id: 'x', nome: 'X', modos: ['sepia'] }).manifesto.modos, [
      'light',
      'dark',
    ]);
  });

  it('não usa asset claro como fallback em temas de um único modo', () => {
    const assetsEscuros = {
      wallpaper: '/assets/themes/noite/wallpaper-dark.webp',
      rankingBackground: '/assets/themes/noite/ranking-bg-dark.webp',
      loginBackground: '/assets/themes/noite/login-bg-dark.webp',
    };
    const noite = validarManifestoTema({
      id: 'noite',
      nome: 'Noite',
      modos: ['dark'],
      assets: assetsEscuros,
    }).manifesto;
    const modo = resolverModoEfetivo('light', noite);
    assert.equal(modo, 'dark');
    assert.equal(resolverAssetPorModo(noite.assets, 'wallpaper', modo), assetsEscuros.wallpaper);
    const tokens = gerarTokensCssDoManifesto(noite, 'light');
    assert.ok(tokens['--theme-wallpaper'].includes('wallpaper-dark.webp'));
  });

  it('documenta todos os slots de assets pendentes de Promessa das Estrelas e suporta novo tema sem alterar core', () => {
    // Tema exclusivamente escuro: 6 slots publicados (sem variantes claras), no diretório da chave do tema.
    assert.equal(PROMESSA_ESTRELAS_ASSET_SLOTS.length, 6);
    assert.equal(caminhoAssetTema(PROMESSA_ESTRELAS_ID, 'preview.webp'), '/assets/themes/promessa_estrelas/preview.webp');
    assert.ok(
      PROMESSA_ESTRELAS_ASSET_SLOTS.every(
        (s) =>
          s.status === 'pronto' &&
          s.caminhoEsperado.startsWith('/assets/themes/promessa_estrelas/') &&
          !s.chave.endsWith('Light') &&
          !s.caminhoEsperado.includes('-light')
      )
    );
    assert.deepEqual(
      PROMESSA_ESTRELAS_ASSET_SLOTS.map((s) => s.caminhoEsperado.split('/').pop()).sort(),
      [
        'avatar-frame.png',
        'login-bg-dark.webp',
        'preview.webp',
        'ranking-bg-dark.webp',
        'ranking-frame.png',
        'wallpaper-dark.webp',
      ]
    );

    const terceiroTema = validarManifestoTema({
      id: 'aurora_boreal',
      nome: 'Aurora Boreal',
      versao: '1.0.0',
      skin: 'galaxy',
      cores: {
        light: {
          primary: '#0F766E',
          surfaceGlass: 'rgba(240, 253, 250, 0.85)',
          navActiveBg: 'linear-gradient(135deg, #0F766E 0%, #0EA5E9 100%)',
        },
        dark: {
          primary: '#2DD4BF',
          surfaceGlass: 'rgba(8, 28, 32, 0.72)',
          navActiveBg: 'linear-gradient(135deg, #14B8A6 0%, #38BDF8 100%)',
        },
      },
    });
    assert.equal(terceiroTema.valido, true);
    assert.equal(terceiroTema.manifesto.skin, 'galaxy');
    assert.equal(
      gerarTokensCssDoManifesto(terceiroTema.manifesto, 'dark')['--theme-surface-glass'],
      'rgba(8, 28, 32, 0.72)'
    );
  });

  it('normaliza respostas variadas da API de temas sem lançar erro em campos ausentes ou alternativos', () => {
    assert.equal(normalizarChaveTema(undefined), '');
    assert.equal(normalizarChaveTema(null), '');
    assert.equal(normalizarChaveTema(42), '42');
    assert.equal(normalizarChaveTema('  Promessa_Estrelas '), 'promessa_estrelas');

    const meus = normalizarListaMeusTemas([
      { id: 'promessa_estrelas', nome: 'Promessa das Estrelas', skin: 'galaxy', ativo: true },
      { tema: { id: 'cyber_neon', nome: 'Cyber Neon', skin: 'cyber' }, emUso: false },
      { nome: 'Item malformado sem id' },
      null,
    ]);
    assert.equal(meus.length, 2);
    assert.equal(meus[0]?.temaId, 'promessa_estrelas');
    assert.equal(meus[0]?.ativo, true);
    assert.equal(meus[1]?.temaId, 'cyber_neon');
    assert.equal(meus[1]?.nome, 'Cyber Neon');

    const catalogo = normalizarListaTemas({
      content: [
        { temaId: 'promessa_estrelas', titulo: 'Promessa', preco: 320, jaAdquirido: true },
        { codigo: 'cyber_neon', nome: 'Cyber Neon', precoDracmas: 400 },
        { descricao: 'Sem identificador' },
      ],
    });
    assert.equal(catalogo.length, 2);
    assert.equal(catalogo[0]?.id, 'promessa_estrelas');
    assert.equal(catalogo[0]?.precoDracmas, 320);
    assert.equal(catalogo[0]?.adquirido, true);
    assert.equal(catalogo[1]?.id, 'cyber_neon');

    const ativo = normalizarTemaAtivoResposta({ tema: { id: 'promessa_estrelas', skin: 'galaxy' } });
    assert.equal(ativo?.temaId, 'promessa_estrelas');
    assert.equal(ativo?.skin, 'galaxy');
    assert.equal(normalizarTemaAtivoResposta(null), null);
  });

  it('interpreta os DTOs reais do backend: UUID comercial + chave técnica + imagemPreviewUrl', () => {
    const uuid = 'd6ea0632-987c-4c2b-bdd4-2a875074531e';
    const tema = {
      id: uuid,
      chave: 'promessa_estrelas',
      nome: 'Promessa das Estrelas',
      descricao: 'Tema estelar',
      precoDracmas: 10,
      publicado: true,
      imagemPreviewUrl: '/themes/promessa_estrelas/preview.jpg',
      manifestoUrl: `/api/v1/temas/${uuid}/manifest`,
      versao: 1,
    };

    const [catalogo] = normalizarListaTemas([tema]);
    assert.equal(catalogo?.id, uuid);
    assert.equal(catalogo?.chave, 'promessa_estrelas');
    assert.equal(catalogo?.precoDracmas, 10);
    assert.equal(catalogo?.previewUrl, '/themes/promessa_estrelas/preview.jpg');
    assert.equal(catalogo?.ativo, true);
    assert.equal(chaveDoTema(catalogo!), 'promessa_estrelas');

    const [meu] = normalizarListaMeusTemas([{ tema, adquiridoEm: '2027-01-01T10:00:00Z', ativo: true }]);
    assert.equal(meu?.temaId, uuid);
    assert.equal(meu?.chave, 'promessa_estrelas');
    assert.equal(meu?.previewUrl, '/themes/promessa_estrelas/preview.jpg');
    assert.equal(meu?.ativo, true);
    assert.equal(chaveDoTema(meu!), 'promessa_estrelas');

    const ativo = normalizarTemaAtivoResposta({ tema, ativadoEm: '2027-01-01T10:05:00Z' });
    assert.equal(ativo?.temaId, uuid);
    assert.equal(ativo?.chave, 'promessa_estrelas');

    const semAtivo = normalizarTemaAtivoResposta({ tema: null, ativadoEm: null });
    assert.equal(semAtivo?.temaId, null);

    // Sem chave (resposta legada), o id é usado apenas se já for uma chave.
    assert.equal(chaveDoTema({ id: 'Cyber_Neon' }), 'cyber_neon');
  });
});
