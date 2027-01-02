import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Eye,
  Palette,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { ErroApiException } from '../api/cliente';
import { apiSaldoAluno } from '../api/endpoints';
import {
  apiAtivarTema,
  apiComprarTema,
  apiListarTemas,
  apiMeusTemas,
  apiObterTemaAtivo,
  apiRestaurarTemaPadrao,
  resolverPreviewTema,
} from '../api/temas';
import { Button } from '../components/ui/Button';
import { Chips } from '../components/ui/Chips';
import { Dialog } from '../components/ui/Dialog';
import { PageHeader } from '../components/ui/PageHeader';
import { BannerAviso, EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { formatarMensagemErro } from '../mensagens';
import {
  CHAVE_TEMA_PADRAO,
  DEFAULT_THEME_MANIFEST,
  mensagemModoUnico,
  salvarTemaAtivoCache,
} from '../themes/manifesto';
import { chaveDoTema, normalizarChaveTema } from '../themes/normalizacao';
import {
  listarAssetSlotsDoTema,
  listarManifestosShowcase,
  obterEntradaRegistro,
  obterManifestoRegistrado,
} from '../themes/registry';
import type { MeuTemaItem, TemaManifesto, TemaResumo } from '../themes/types';
import { executarParaAlunoComFallback } from '../utils/apiHelpers';
import { formatarNumeroInteiro } from '../utils/formatters';

type AbaTemas = 'loja' | 'inventario';

function obterStorageSeguro() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function nomeSkin(skin?: string | null): string {
  switch (skin) {
    case 'galaxy':
      return 'Galáxia';
    case 'cyber':
      return 'Cyber Neon';
    case 'medieval':
      return 'Medieval';
    case 'minimal':
      return 'Minimal';
    default:
      return 'Clássico';
  }
}

function ThemeMiniPreview({
  src,
  alt,
  chave,
  skin,
}: {
  src: string | null;
  alt: string;
  chave?: string;
  skin?: string | null;
}) {
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    setFalhou(false);
  }, [src]);

  if (!src || falhou) {
    const manifesto = obterManifestoRegistrado(chave);
    const coresDark = manifesto?.cores.dark ?? manifesto?.cores.light;
    const primary = coresDark?.primary ?? '#7C3AED';
    const secondary = coresDark?.secondary ?? '#38BDF8';
    const bg = coresDark?.background ?? '#0A071A';
    const ehGalaxia = skin === 'galaxy' || manifesto?.skin === 'galaxy';

    return (
      <div
        className="w-full h-full relative overflow-hidden flex flex-col items-center justify-center gap-2 text-[#F5F1FF]"
        style={{
          backgroundImage: ehGalaxia
            ? `radial-gradient(circle at 22% 28%, ${primary}88 0%, transparent 48%), radial-gradient(circle at 78% 24%, ${secondary}55 0%, transparent 44%), radial-gradient(circle at 52% 82%, ${primary}66 0%, transparent 52%), radial-gradient(1.5px 1.5px at 18% 62%, #FFFFFF 0%, transparent 100%), radial-gradient(1px 1px at 66% 42%, #E9D5FF 0%, transparent 100%), radial-gradient(1.5px 1.5px at 84% 72%, #BAE6FD 0%, transparent 100%), radial-gradient(1px 1px at 36% 18%, #FFFFFF 0%, transparent 100%), linear-gradient(135deg, ${bg} 0%, #150E36 55%, ${bg} 100%)`
            : `linear-gradient(135deg, ${bg} 0%, ${primary}55 100%)`,
        }}
      >
        {ehGalaxia && (
          <div
            aria-hidden="true"
            className="w-24 h-24 rounded-full border border-white/25 opacity-60 absolute -right-5 -top-5"
            style={{ boxShadow: `0 0 40px ${primary}66` }}
          />
        )}
        <Sparkles className="w-7 h-7 opacity-90 drop-shadow" aria-hidden="true" />
        <span className="text-[11px] font-semibold tracking-wide uppercase opacity-90 px-3 text-center">
          {ehGalaxia ? 'Prévia cósmica (CSS/SVG)' : 'Prévia visual'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFalhou(true)}
      className="w-full h-full object-cover"
    />
  );
}

export function TemasPage() {
  const { usuario, saldoVersao, notificarSaldoAtualizado, abrirModalConvidado } = useAuth();
  const {
    temaAtivoId,
    manifestoEfetivo,
    emPreview,
    manifestoPreview,
    aplicarManifestoAtivo,
    limparTemaAtivo,
    iniciarPreview,
    cancelarPreview,
  } = useTheme();
  const { mostrarToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const ehAluno = usuario?.perfil === 'ALUNO';
  const abaInicial: AbaTemas =
    searchParams.get('aba') === 'inventario' && ehAluno ? 'inventario' : 'loja';

  const [aba, setAba] = useState<AbaTemas>(abaInicial);
  const [temas, setTemas] = useState<TemaResumo[]>([]);
  const [meusTemas, setMeusTemas] = useState<MeuTemaItem[]>([]);
  const [saldo, setSaldo] = useState<number | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [erroInventario, setErroInventario] = useState<string | null>(null);

  const [detalheTema, setDetalheTema] = useState<TemaResumo | null>(null);
  const [confirmarCompraTema, setConfirmarCompraTema] = useState<TemaResumo | null>(null);
  const [processandoId, setProcessandoId] = useState<string | null>(null);
  const [erroCompra, setErroCompra] = useState<string | null>(null);

  useEffect(() => {
    const param = searchParams.get('aba');
    if (param === 'inventario' && ehAluno) {
      setAba('inventario');
    } else if (param === 'loja') {
      setAba('loja');
    }
  }, [searchParams, ehAluno]);

  function mudarAba(nova: AbaTemas) {
    setAba(nova);
    setSearchParams(nova === 'inventario' ? { aba: 'inventario' } : {}, { replace: true });
  }

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    setErroInventario(null);

    const [catalogoRes, meusRes, ativoRes, saldoRes] = await Promise.allSettled([
      apiListarTemas(),
      ehAluno ? apiMeusTemas() : Promise.resolve([]),
      ehAluno ? apiObterTemaAtivo() : Promise.resolve(null),
      ehAluno && usuario
        ? executarParaAlunoComFallback(usuario.id, (id) => apiSaldoAluno(id))
        : Promise.resolve(null),
    ]);

    if (catalogoRes.status === 'fulfilled') {
      setTemas(catalogoRes.value);
    } else {
      const err = catalogoRes.reason;
      setErro(
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO')
      );
      setTemas([]);
    }

    if (ehAluno) {
      if (meusRes.status === 'fulfilled') {
        setMeusTemas(meusRes.value);
      } else {
        const err = meusRes.reason;
        setErroInventario(
          err instanceof ErroApiException
            ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
            : formatarMensagemErro('ERRO_INTERNO')
        );
      }

      if (saldoRes.status === 'fulfilled' && saldoRes.value) {
        setSaldo(saldoRes.value.saldo ?? 0);
      }

      if (ativoRes.status === 'fulfilled' && ativoRes.value?.temaId) {
        const chaveAtiva = chaveDoTema({ chave: ativoRes.value.chave, id: ativoRes.value.temaId });
        if (chaveAtiva && chaveAtiva !== CHAVE_TEMA_PADRAO && obterManifestoRegistrado(chaveAtiva) && usuario) {
          salvarTemaAtivoCache(obterStorageSeguro(), usuario.id, chaveAtiva);
        }
      }
    }

    setCarregando(false);
  }, [ehAluno, usuario, saldoVersao]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const idsAdquiridos = useMemo(() => {
    const conj = new Set<string>();
    for (const item of meusTemas) {
      const chave = normalizarChaveTema(item?.temaId);
      if (chave) conj.add(chave);
    }
    for (const t of temas) {
      if (t?.adquirido) {
        const chave = normalizarChaveTema(t.id);
        if (chave) conj.add(chave);
      }
    }
    return conj;
  }, [meusTemas, temas]);

  /** O manifesto vem exclusivamente do registry local, resolvido pela chave técnica do tema. */
  function resolverManifestoParaPreview(chave: string): TemaManifesto {
    if (chave === CHAVE_TEMA_PADRAO) {
      return DEFAULT_THEME_MANIFEST;
    }
    const registrado = obterManifestoRegistrado(chave);
    if (registrado) {
      return registrado;
    }
    throw new Error('Este tema ainda não está disponível nesta versão do aplicativo.');
  }

  async function handlePreview(temaItem: Pick<TemaResumo, 'id' | 'chave' | 'nome'>) {
    setProcessandoId(`preview:${temaItem.id}`);
    try {
      const manifesto = resolverManifestoParaPreview(chaveDoTema(temaItem));
      iniciarPreview(manifesto);
      mostrarToast(
        `Pré-visualizando ${manifesto.nome}. Navegue pelas telas para conferir o visual.`,
        'sucesso'
      );
    } catch (err) {
      mostrarToast(
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : err instanceof Error
            ? err.message
            : 'Não foi possível carregar a pré-visualização deste tema.',
        'erro'
      );
    } finally {
      setProcessandoId(null);
    }
  }

  function handlePreviewLocalShowcase(manifesto: TemaManifesto) {
    iniciarPreview(manifesto);
    mostrarToast(
      `Pré-visualizando ${manifesto.nome}. Navegue por Ranking, Loja, Agenda e Perfil para testar.`,
      'sucesso'
    );
  }

  async function handleConfirmarCompra() {
    if (!confirmarCompraTema) return;
    if (!usuario) {
      setConfirmarCompraTema(null);
      abrirModalConvidado();
      return;
    }

    const alvo = confirmarCompraTema;
    setProcessandoId(`buy:${alvo.id}`);
    setErroCompra(null);

    try {
      const res = await apiComprarTema(alvo.id);
      if (typeof res.saldoApos === 'number' && Number.isFinite(res.saldoApos)) {
        setSaldo(res.saldoApos);
      }
      notificarSaldoAtualizado();
      setConfirmarCompraTema(null);
      mostrarToast(`${alvo.nome} adicionado ao seu inventário!`, 'sucesso');
      await carregar();
    } catch (err) {
      const msg =
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO');
      setErroCompra(msg);
      if (err instanceof ErroApiException && err.status === 409) {
        await carregar();
      }
    } finally {
      setProcessandoId(null);
    }
  }

  /** `temaId` é o UUID comercial enviado ao backend; `chave` resolve o visual no registry. */
  async function handleAtivar(temaId: string, nome: string, chave: string) {
    if (!usuario || !ehAluno) {
      abrirModalConvidado();
      return;
    }

    const manifesto = obterManifestoRegistrado(chave);
    if (!manifesto) {
      mostrarToast('Este tema ainda não está disponível nesta versão do aplicativo.', 'erro');
      return;
    }

    setProcessandoId(`activate:${temaId}`);
    try {
      await apiAtivarTema(temaId);
      cancelarPreview();
      aplicarManifestoAtivo(manifesto);
      salvarTemaAtivoCache(obterStorageSeguro(), usuario.id, chave);
      mostrarToast(`Tema ${nome} ativado com sucesso.`, 'sucesso');
      await carregar();
    } catch (err) {
      mostrarToast(
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO'),
        'erro'
      );
    } finally {
      setProcessandoId(null);
    }
  }

  async function handleRestaurarPadrao() {
    if (!usuario || !ehAluno) return;
    setProcessandoId('restore:default');
    try {
      await apiRestaurarTemaPadrao();
      cancelarPreview();
      limparTemaAtivo();
      salvarTemaAtivoCache(obterStorageSeguro(), usuario.id, null);
      mostrarToast('Tema padrão do EBD 2.0 restaurado.', 'sucesso');
      await carregar();
    } catch (err) {
      mostrarToast(
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO'),
        'erro'
      );
    } finally {
      setProcessandoId(null);
    }
  }

  const kitsShowcase = useMemo(() => listarManifestosShowcase(), []);

  const saldoInsuficienteModal =
    confirmarCompraTema &&
    saldo !== null &&
    confirmarCompraTema.precoDracmas > saldo;

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="UI Kits de tema"
        subtitulo="Transforme cores, molduras, cards, ranking e fundos do aplicativo com suas dracmas."
        acoes={
          <Link
            to="/loja"
            className="min-h-[44px] px-3.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-muted)] inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-text)]"
          >
            <ShoppingBag className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
            Voltar à loja
          </Link>
        }
      />

      {/* Painel superior de resumo (saldo + tema ativo) */}
      <section className="ebd-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-[var(--shadow-sm)]">
        <div className="flex flex-wrap items-center gap-6">
          {ehAluno && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Saldo disponível
              </p>
              <p className="mt-0.5 text-2xl font-bold tabular-nums text-[var(--color-primary)] flex items-center gap-1.5">
                <Coins className="w-5 h-5" aria-hidden="true" />
                {saldo === null ? '—' : `${formatarNumeroInteiro(saldo)} dracmas`}
              </p>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
              {emPreview ? 'Em pré-visualização' : 'Tema em uso'}
            </p>
            <p className="mt-0.5 text-base font-bold text-[var(--color-text)] flex items-center gap-2">
              <Palette className="w-4 h-4 text-[var(--color-secondary)]" aria-hidden="true" />
              <span>{manifestoEfetivo.nome}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {emPreview ? (
            <Button size="sm" variant="outline" onClick={cancelarPreview}>
              <X className="w-4 h-4" aria-hidden="true" />
              Sair da prévia
            </Button>
          ) : (
            temaAtivoId !== CHAVE_TEMA_PADRAO &&
            ehAluno && (
              <Button
                size="sm"
                variant="outline"
                loading={processandoId === 'restore:default'}
                onClick={() => void handleRestaurarPadrao()}
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Restaurar padrão
              </Button>
            )
          )}
        </div>
      </section>

      {ehAluno && (
        <Chips
          ariaLabel="Seção de UI Kits"
          value={aba}
          onChange={mudarAba}
          options={[
            { value: 'loja', label: 'Loja de UI Kits' },
            { value: 'inventario', label: `Meus temas (${meusTemas.length + 1})` },
          ]}
        />
      )}

      {/* ABA: LOJA */}
      {aba === 'loja' && (
        <>
          {carregando ? (
            <SkeletonLista quantidade={3} />
          ) : erro ? (
            <div className="space-y-4">
              <ErrorState mensagem={erro} aoTentarNovamente={() => void carregar()} />
              <div className="ebd-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 flex flex-col gap-3">
                <div className="space-y-1 max-w-2xl">
                  <p className="text-sm font-bold text-[var(--color-text)] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
                    Pré-visualização visual dos UI Kits registrados
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    A lista do servidor não respondeu no momento, mas você pode testar os temas
                    registrados localmente. Nenhuma compra ou alteração será salva.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {kitsShowcase.map((kitLocal) => {
                    const ativoPrevia = manifestoPreview?.id === kitLocal.id;
                    return (
                      <Button
                        key={kitLocal.id}
                        size="sm"
                        variant={ativoPrevia ? 'outline' : 'primary'}
                        onClick={
                          ativoPrevia
                            ? cancelarPreview
                            : () => handlePreviewLocalShowcase(kitLocal)
                        }
                      >
                        <Eye className="w-4 h-4" aria-hidden="true" />
                        {ativoPrevia
                          ? `Sair da prévia (${kitLocal.nome})`
                          : `Pré-visualizar ${kitLocal.nome}`}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : temas.length === 0 ? (
            <div className="space-y-4">
              <EmptyState
                icone={Palette}
                titulo="Nenhum UI Kit publicado na loja ainda"
                descricao="Assim que o administrador publicar kits de tema, eles aparecerão aqui para compra e ativação."
              />
              <div className="ebd-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 flex flex-col gap-3">
                <div className="space-y-1 max-w-2xl">
                  <p className="text-sm font-bold text-[var(--color-text)] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
                    Conhecer os visuais disponíveis
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Experimente a pré-visualização temporária dos temas registrados sem alterar sua
                    conta ou saldo.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {kitsShowcase.map((kitLocal) => {
                    const ativoPrevia = manifestoPreview?.id === kitLocal.id;
                    return (
                      <Button
                        key={kitLocal.id}
                        size="sm"
                        variant={ativoPrevia ? 'outline' : 'primary'}
                        onClick={
                          ativoPrevia
                            ? cancelarPreview
                            : () => handlePreviewLocalShowcase(kitLocal)
                        }
                      >
                        <Eye className="w-4 h-4" aria-hidden="true" />
                        {ativoPrevia
                          ? `Sair da prévia (${kitLocal.nome})`
                          : `Pré-visualizar ${kitLocal.nome}`}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {temas.map((kit) => {
                const idNorm = normalizarChaveTema(kit.id);
                const adquirido = idsAdquiridos.has(idNorm);
                const chaveKit = chaveDoTema(kit);
                const emUso = temaAtivoId === chaveKit || Boolean(kit.emUso);
                const emPreviaDeste = manifestoPreview?.id === chaveKit;
                const previewSrc = resolverPreviewTema(kit);
                const saldoFalta = ehAluno && saldo !== null && kit.precoDracmas > saldo;

                return (
                  <article
                    key={kit.id}
                    className="ebd-product-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden flex flex-col shadow-[var(--shadow-sm)]"
                  >
                    <button
                      type="button"
                      onClick={() => setDetalheTema(kit)}
                      className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--color-panel)] text-left cursor-pointer group"
                      aria-label={`Ver detalhes de ${kit.nome}`}
                    >
                      <ThemeMiniPreview
                        src={previewSrc}
                        alt={`Prévia do tema ${kit.nome}`}
                        chave={chaveKit}
                        skin={kit.skin}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                      <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-purple-200">
                            {nomeSkin(kit.skin)}
                          </span>
                          <h2 className="text-lg font-bold text-white leading-tight">
                            {kit.nome}
                          </h2>
                        </div>
                        {emUso ? (
                          <span className="ebd-status-badge rounded-[var(--radius-sm)] bg-[var(--badge-success-bg)] text-[var(--badge-success-text)] px-2.5 py-1 text-xs font-bold inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            Ativo
                          </span>
                        ) : adquirido ? (
                          <span className="ebd-status-badge rounded-[var(--radius-sm)] bg-[var(--badge-info-bg)] text-[var(--badge-info-text)] px-2.5 py-1 text-xs font-bold">
                            Adquirido
                          </span>
                        ) : null}
                      </div>
                    </button>

                    <div className="p-4 flex flex-col gap-3 flex-1">
                      <p className="text-sm text-[var(--color-text-muted)] line-clamp-3">
                        {kit.descricao}
                      </p>

                      <div className="mt-auto pt-2 space-y-3">
                        <div className="flex items-baseline justify-between gap-2 border-t border-[var(--color-border)] pt-3">
                          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                            {adquirido ? 'Status' : 'Investimento'}
                          </span>
                          {adquirido ? (
                            <span className="text-sm font-bold text-[var(--color-secondary)]">
                              No seu inventário
                            </span>
                          ) : kit.precoDracmas === 0 ? (
                            <span className="text-base font-bold text-[var(--color-secondary)]">
                              Grátis
                            </span>
                          ) : (
                            <span className="text-lg font-bold tabular-nums text-[var(--color-primary)]">
                              {formatarNumeroInteiro(kit.precoDracmas)} dracmas
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            loading={processandoId === `preview:${kit.id}`}
                            onClick={() =>
                              emPreviaDeste ? cancelarPreview() : void handlePreview(kit)
                            }
                          >
                            <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{emPreviaDeste ? 'Parar prévia' : 'Prévia'}</span>
                          </Button>

                          {emUso ? (
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled
                              aria-label={`${kit.nome} já está ativo`}
                            >
                              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>Em uso</span>
                            </Button>
                          ) : adquirido ? (
                            <Button
                              size="sm"
                              variant="primary"
                              loading={processandoId === `activate:${kit.id}`}
                              onClick={() => void handleAtivar(kit.id, kit.nome, chaveKit)}
                            >
                              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>Ativar</span>
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => {
                                if (!ehAluno) {
                                  abrirModalConvidado();
                                  return;
                                }
                                setErroCompra(null);
                                setConfirmarCompraTema(kit);
                              }}
                              aria-label={`Comprar ${kit.nome}`}
                            >
                              <Coins className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>Comprar</span>
                            </Button>
                          )}
                        </div>

                        {saldoFalta && !adquirido && (
                          <p className="text-xs font-medium text-[var(--color-warning)]">
                            Faltam {formatarNumeroInteiro(kit.precoDracmas - saldo!)} dracmas para
                            comprar.
                          </p>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ABA: INVENTÁRIO */}
      {aba === 'inventario' && ehAluno && (
        <div className="space-y-4">
          {erroInventario && (
            <BannerAviso
              tipo="erro"
              titulo={erroInventario}
              acao={
                <Button size="sm" variant="outline" onClick={() => void carregar()}>
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Tentar de novo
                </Button>
              }
            />
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Tema padrão sempre disponível */}
            <article className="ebd-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 flex flex-col justify-between gap-4 shadow-[var(--shadow-sm)]">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                    Incluso
                  </span>
                  {temaAtivoId === CHAVE_TEMA_PADRAO && (
                    <span className="ebd-status-badge rounded-[var(--radius-sm)] bg-[var(--badge-success-bg)] text-[var(--badge-success-text)] px-2.5 py-0.5 text-xs font-bold inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Ativo
                    </span>
                  )}
                </div>
                <h2 className="text-lg font-bold text-[var(--color-text)]">
                  {DEFAULT_THEME_MANIFEST.nome}
                </h2>
                <p className="text-sm text-[var(--color-text-muted)]">
                  {DEFAULT_THEME_MANIFEST.descricao}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {temaAtivoId === CHAVE_TEMA_PADRAO ? (
                  <Button size="sm" variant="secondary" disabled className="w-full">
                    <Check className="w-4 h-4" aria-hidden="true" />
                    Em uso
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    loading={processandoId === 'restore:default'}
                    onClick={() => void handleRestaurarPadrao()}
                    className="w-full"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    Restaurar padrão
                  </Button>
                )}
              </div>
            </article>

            {meusTemas.map((item) => {
              const chaveItem = chaveDoTema(item);
              const ativo = temaAtivoId === chaveItem || Boolean(item.ativo);
              const previewSrc = resolverPreviewTema({
                id: item.temaId,
                chave: item.chave,
                previewUrl: item.previewUrl,
              });

              return (
                <article
                  key={item.temaId}
                  className="ebd-product-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden flex flex-col shadow-[var(--shadow-sm)]"
                >
                  <div className="aspect-[16/9] w-full bg-[var(--color-panel)] relative overflow-hidden">
                    <ThemeMiniPreview
                      src={previewSrc}
                      alt={item.nome}
                      chave={chaveItem}
                      skin={item.skin}
                    />
                  </div>
                  <div className="p-4 flex flex-col gap-3 flex-1">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                          {nomeSkin(item.skin)}
                        </span>
                        {ativo && (
                          <span className="ebd-status-badge rounded-[var(--radius-sm)] bg-[var(--badge-success-bg)] text-[var(--badge-success-text)] px-2.5 py-0.5 text-xs font-bold inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            Ativo
                          </span>
                        )}
                      </div>
                      <h2 className="text-base font-bold text-[var(--color-text)] mt-0.5">
                        {item.nome}
                      </h2>
                      {item.descricao && (
                        <p className="text-xs text-[var(--color-text-muted)] mt-1 line-clamp-2">
                          {item.descricao}
                        </p>
                      )}
                    </div>

                    <div className="mt-auto grid grid-cols-2 gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        loading={processandoId === `preview:${item.temaId}`}
                        onClick={() =>
                          void handlePreview({
                            id: item.temaId,
                            chave: item.chave,
                            nome: item.nome,
                          })
                        }
                      >
                        <Eye className="w-4 h-4" aria-hidden="true" />
                        Prévia
                      </Button>
                      {ativo ? (
                        <Button size="sm" variant="secondary" disabled>
                          <Check className="w-4 h-4" aria-hidden="true" />
                          Em uso
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="primary"
                          loading={processandoId === `activate:${item.temaId}`}
                          onClick={() => void handleAtivar(item.temaId, item.nome, chaveItem)}
                        >
                          <Sparkles className="w-4 h-4" aria-hidden="true" />
                          Ativar
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal de Detalhes / Showcase de Telas */}
      <Dialog
        open={Boolean(detalheTema)}
        onOpenChange={(o) => !o && setDetalheTema(null)}
        title={detalheTema?.nome ?? 'Detalhes do UI Kit'}
        description={detalheTema?.descricao}
        contentClassName="max-w-2xl"
      >
        {detalheTema && (() => {
          const chaveDetalhe = chaveDoTema(detalheTema);
          const entrada = obterEntradaRegistro(chaveDetalhe);
          const mensagemModo = entrada ? mensagemModoUnico(entrada.manifesto) : null;
          const fb = entrada?.assetsFallback;
          const pecasRaster = [
            fb?.loginBackground ? { label: 'Login', img: fb.loginBackground } : null,
            fb?.rankingBackground ? { label: 'Ranking', img: fb.rankingBackground } : null,
            fb?.avatarFrame ? { label: 'Moldura Avatar', img: fb.avatarFrame } : null,
          ].filter((x): x is { label: string; img: string } => Boolean(x));
          const slotsPlanejados = listarAssetSlotsDoTema(chaveDetalhe);

          return (
            <div className="space-y-4">
              <div className="aspect-[4/3] w-full rounded-[var(--radius-md)] overflow-hidden bg-[var(--color-panel)] border border-[var(--color-border)]">
                <ThemeMiniPreview
                  src={resolverPreviewTema(detalheTema)}
                  alt={`Prévia ampliada de ${detalheTema.nome}`}
                  chave={chaveDetalhe}
                  skin={detalheTema.skin}
                />
              </div>

              {mensagemModo && (
                <p className="text-xs font-semibold text-[var(--color-text-muted)]">{mensagemModo}</p>
              )}

              {pecasRaster.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                    Peças incluídas neste kit
                  </p>
                  <div className="grid grid-cols-3 gap-2.5">
                    {pecasRaster.map((peca) => (
                      <div
                        key={peca.label}
                        className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] overflow-hidden"
                      >
                        <div className="aspect-square w-full bg-[#080512] overflow-hidden">
                          <img
                            src={peca.img}
                            alt={peca.label}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <p className="text-[11px] font-semibold text-[var(--color-text)] text-center py-1.5 px-1 truncate">
                          {peca.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {slotsPlanejados.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                    Assets planejados para este kit
                  </p>
                  <div className="max-h-52 overflow-y-auto rounded-[var(--radius-md)] border border-[var(--color-border)] divide-y divide-[var(--color-border)] bg-[var(--color-surface-muted)]/60">
                    {slotsPlanejados.map((slot) => (
                      <div
                        key={slot.chave}
                        className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[var(--color-text)]">{slot.rotulo}</p>
                          <p className="text-[11px] text-[var(--color-text-muted)] truncate">
                            {slot.caminhoEsperado} · {slot.proporcao}
                          </p>
                        </div>
                        <span className="ebd-status-badge rounded-[var(--radius-sm)] bg-[var(--badge-info-bg)] text-[var(--badge-info-text)] px-2 py-0.5 text-[11px] font-bold shrink-0">
                          {slot.status === 'pendente' ? 'CSS/SVG ativo' : 'Publicado'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--color-border)]">
                <Button variant="outline" onClick={() => setDetalheTema(null)}>
                  Fechar
                </Button>
                <Button
                  variant="primary"
                  loading={processandoId === `preview:${detalheTema.id}`}
                  onClick={() => {
                    const item = detalheTema;
                    setDetalheTema(null);
                    void handlePreview(item);
                  }}
                >
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  Testar ao vivo no app
                </Button>
              </div>
            </div>
          );
        })()}
      </Dialog>

      {/* Modal de Confirmação de Compra */}
      <Dialog
        open={Boolean(confirmarCompraTema)}
        onOpenChange={(o) => {
          if (!o && !processandoId) {
            setConfirmarCompraTema(null);
            setErroCompra(null);
          }
        }}
        title="Confirmar compra de UI Kit"
        description={
          confirmarCompraTema
            ? `Você está adquirindo "${confirmarCompraTema.nome}". A validação e o débito são confirmados diretamente no servidor.`
            : undefined
        }
      >
        {confirmarCompraTema && (
          <div className="space-y-4">
            <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--color-text-muted)]">Preço</span>
                <span className="font-bold tabular-nums text-[var(--color-text)]">
                  {formatarNumeroInteiro(confirmarCompraTema.precoDracmas)} dracmas
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--color-text-muted)]">Seu saldo atual</span>
                <span className="font-bold tabular-nums text-[var(--color-text)]">
                  {saldo === null ? '—' : `${formatarNumeroInteiro(saldo)} dracmas`}
                </span>
              </div>
              {saldo !== null && (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--color-border)]">
                  <span className="font-semibold text-[var(--color-text)]">Saldo após compra</span>
                  <span
                    className={`font-bold tabular-nums ${
                      saldoInsuficienteModal
                        ? 'text-[var(--color-error)]'
                        : 'text-[var(--color-secondary)]'
                    }`}
                  >
                    {formatarNumeroInteiro(saldo - confirmarCompraTema.precoDracmas)} dracmas
                  </span>
                </div>
              )}
            </div>

            {saldoInsuficienteModal && (
              <BannerAviso
                tipo="aviso"
                titulo={`Faltam ${formatarNumeroInteiro(confirmarCompraTema.precoDracmas - saldo!)} dracmas para concluir esta compra.`}
              />
            )}

            {erroCompra && <BannerAviso tipo="erro" titulo={erroCompra} />}

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                disabled={Boolean(processandoId)}
                onClick={() => {
                  setConfirmarCompraTema(null);
                  setErroCompra(null);
                }}
              >
                Cancelar
              </Button>
              <Button
                variant="primary"
                loading={processandoId === `buy:${confirmarCompraTema.id}`}
                onClick={() => void handleConfirmarCompra()}
              >
                Confirmar compra
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
