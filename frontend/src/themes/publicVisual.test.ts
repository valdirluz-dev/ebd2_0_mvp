import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizarSkinPublica,
  resolverVisualPublicoParticipante,
} from './publicVisual';

test('normalizarSkinPublica reconhece skins explícitas e infere pelo temaAtivoId', () => {
  assert.equal(normalizarSkinPublica('galaxy'), 'galaxy');
  assert.equal(normalizarSkinPublica('GALAXY'), 'galaxy');
  assert.equal(normalizarSkinPublica('default'), null);
  assert.equal(normalizarSkinPublica(null, 'promessa_estrelas'), 'galaxy');
  assert.equal(normalizarSkinPublica(undefined, 'cyber_neon'), 'cyber');
  assert.equal(normalizarSkinPublica(null, null), null);
});

test('outro usuário com tema padrão enxerga borda cósmica e banner de galáxia do colega no ranking e perfil', () => {
  const visual = resolverVisualPublicoParticipante(
    {
      temaAtivoId: 'promessa_estrelas',
      temaAtivoSkin: 'galaxy',
      backgroundUrl: null,
    },
    {
      ehUsuarioAtual: false,
      skinVisualizador: 'default',
      avatarFrameVisualizador: null,
    }
  );

  assert.equal(visual.skinEfetiva, 'galaxy');
  assert.equal(visual.usarMolduraCosmica, true);
  assert.equal(visual.usarBannerGalaxiaRanking, true);
  assert.equal(visual.usarBannerGalaxiaPerfil, true);
  assert.equal(visual.temBannerRanking, true);
});

test('usuário atual herda seu próprio tema ativo como fallback quando o backend ainda não enviou temaAtivoSkin', () => {
  const visual = resolverVisualPublicoParticipante(
    {
      backgroundUrl: null,
    },
    {
      ehUsuarioAtual: true,
      skinVisualizador: 'galaxy',
      avatarFrameVisualizador: null,
    }
  );

  assert.equal(visual.skinEfetiva, 'galaxy');
  assert.equal(visual.usarMolduraCosmica, true);
  assert.equal(visual.usarBannerGalaxiaRanking, true);
  assert.equal(visual.usarBannerGalaxiaPerfil, true);
});

test('colega sem tema ativo não herda a borda cósmica de quem está visualizando', () => {
  const visual = resolverVisualPublicoParticipante(
    {
      temaAtivoId: null,
      temaAtivoSkin: null,
      backgroundUrl: null,
    },
    {
      ehUsuarioAtual: false,
      skinVisualizador: 'galaxy',
      avatarFrameVisualizador: 'https://cdn.exemplo.com/frame.png',
    }
  );

  assert.equal(visual.skinEfetiva, null);
  assert.equal(visual.avatarFrameUrl, null);
  assert.equal(visual.usarMolduraCosmica, false);
  assert.equal(visual.usarBannerGalaxiaRanking, false);
  assert.equal(visual.usarBannerGalaxiaPerfil, false);
});

test('URLs explícitas de banner e moldura têm prioridade sobre fallback procedural e aluno inativo não exibe cosméticos', () => {
  const comUrls = resolverVisualPublicoParticipante({
    temaAtivoSkin: 'galaxy',
    avatarFrameUrl: 'https://cdn.exemplo.com/avatar-frame.png',
    rankingBannerUrl: 'https://cdn.exemplo.com/ranking-banner.webp',
    perfilBannerUrl: 'https://cdn.exemplo.com/perfil-banner.webp',
  });

  assert.equal(comUrls.avatarFrameUrl, 'https://cdn.exemplo.com/avatar-frame.png');
  assert.equal(comUrls.usarMolduraCosmica, false);
  assert.equal(comUrls.rankingBannerUrl, 'https://cdn.exemplo.com/ranking-banner.webp');
  assert.equal(comUrls.usarBannerGalaxiaRanking, false);
  assert.equal(comUrls.perfilBannerUrl, 'https://cdn.exemplo.com/perfil-banner.webp');
  assert.equal(comUrls.usarBannerGalaxiaPerfil, false);

  const inativo = resolverVisualPublicoParticipante(
    {
      inativo: true,
      temaAtivoSkin: 'galaxy',
      rankingBannerUrl: 'https://cdn.exemplo.com/ranking-banner.webp',
    },
    { ehUsuarioAtual: true, skinVisualizador: 'galaxy' }
  );

  assert.equal(inativo.skinEfetiva, null);
  assert.equal(inativo.temBannerRanking, false);
  assert.equal(inativo.usarMolduraCosmica, false);
});
