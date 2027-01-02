import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Coins,
  FileCheck,
  KeyRound,
  LogOut,
  Moon,
  Palette,
  RefreshCw,
  ShieldOff,
  ShoppingBag,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ErroApiException } from '../api/cliente';
import {
  apiAtualizarMe,
  apiBadgesDoAluno,
  apiMeusBackgrounds,
  apiPerfilPublico,
  apiRemoverFotoMe,
  apiUploadFotoMe,
} from '../api/endpoints';
import type {
  AtualizarMeRequest,
  BackgroundAluno,
  PerfilBadgeItem,
  PerfilPublico,
} from '../api/tipos';
import { GalaxyBanner } from '../components/theme/GalaxyArtwork';
import { Avatar } from '../components/ui/Avatar';
import { BadgesGrid } from '../components/ui/BadgesGrid';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { TextArea, TextField } from '../components/ui/FormFields';
import { BannerAviso } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { formatarMensagemErro, TEXTOS_UX } from '../mensagens';
import { resolverVisualPublicoParticipante } from '../themes/publicVisual';
import { validarNomeUsuario, validarUrlFoto } from '../utils/formatters';
import { ErroImagemLocal, reduzirImagemParaUpload } from '../utils/imageResize';

export function PerfilPage() {
  const {
    usuario,
    atualizarUsuarioLocal,
    recarregarUsuario,
    sair,
    sairDeTodas,
  } = useAuth();
  const { tema, alternarTema, modoBloqueado, mensagemModoBloqueado, manifestoEfetivo, obterAssetTema } =
    useTheme();
  const { mostrarToast } = useToast();
  const navigate = useNavigate();

  const fotoInputRef = useRef<HTMLInputElement | null>(null);

  const [perfilDados, setPerfilDados] = useState<PerfilPublico | null>(null);
  const [badgesAluno, setBadgesAluno] = useState<PerfilBadgeItem[]>([]);
  const [erroBadges, setErroBadges] = useState<string | null>(null);
  const [backgrounds, setBackgrounds] = useState<BackgroundAluno[]>([]);
  const [carregandoBackgrounds, setCarregandoBackgrounds] = useState(false);
  const [erroBackgrounds, setErroBackgrounds] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);

  const [nomeUsuario, setNomeUsuario] = useState(usuario?.nomeUsuario ?? '');
  const [bio, setBio] = useState(usuario?.bio ?? '');
  const [fotoUrlInput, setFotoUrlInput] = useState(
    usuario?.fotoUrl && !usuario.fotoUrl.startsWith('blob:') ? usuario.fotoUrl : ''
  );
  const [backgroundProdutoId, setBackgroundProdutoId] = useState<string>(
    usuario?.backgroundProdutoId ?? ''
  );

  const [salvandoPerfil, setSalvandoPerfil] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);

  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [ultimoArquivoFoto, setUltimoArquivoFoto] = useState<File | null>(null);
  const [erroFoto, setErroFoto] = useState<{ mensagem: string; podeTentarDeNovo: boolean } | null>(
    null
  );

  const [confirmarLogoutTodas, setConfirmarLogoutTodas] = useState(false);

  const carregarDadosExtras = useCallback(async () => {
    if (!usuario) return;
    if (usuario.perfil === 'ALUNO') {
      setCarregandoBackgrounds(true);
      setErroBackgrounds(null);
      setErroBadges(null);
    } else {
      setBackgrounds([]);
      setErroBackgrounds(null);
      setBadgesAluno([]);
      setErroBadges(null);
    }
    const [perfilRes, bgRes, badgesRes] = await Promise.allSettled([
      usuario.perfil === 'ALUNO' ? apiPerfilPublico(usuario.id) : Promise.resolve(null),
      usuario.perfil === 'ALUNO' ? apiMeusBackgrounds(usuario.id) : Promise.resolve([]),
      usuario.perfil === 'ALUNO' ? apiBadgesDoAluno(usuario.id) : Promise.resolve([]),
    ]);
    if (perfilRes.status === 'fulfilled') {
      setPerfilDados(perfilRes.value);
    }
    if (usuario.perfil === 'ALUNO') {
      setCarregandoBackgrounds(false);
      if (bgRes.status === 'fulfilled') {
        setBackgrounds(bgRes.value);
      } else {
        const err = bgRes.reason;
        setErroBackgrounds(
          err instanceof ErroApiException
            ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
            : formatarMensagemErro('ERRO_INTERNO')
        );
      }
      if (badgesRes.status === 'fulfilled') {
        setBadgesAluno(badgesRes.value);
      } else {
        const err = badgesRes.reason;
        setErroBadges(
          err instanceof ErroApiException
            ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
            : formatarMensagemErro('ERRO_INTERNO')
        );
      }
    }
  }, [usuario]);

  useEffect(() => {
    void carregarDadosExtras();
  }, [carregarDadosExtras]);

  useEffect(() => {
    if (usuario) {
      setNomeUsuario(usuario.nomeUsuario);
      setBio(usuario.bio ?? '');
      setFotoUrlInput(usuario.fotoUrl && !usuario.fotoUrl.startsWith('blob:') ? usuario.fotoUrl : '');
      setBackgroundProdutoId(usuario.backgroundProdutoId ?? '');
    }
  }, [usuario]);

  if (!usuario) return null;

  const backgroundAtivoUrl =
    usuario.backgroundUrl !== undefined
      ? usuario.backgroundUrl
      : (perfilDados?.backgroundUrl ?? null);
  const visualPerfil = resolverVisualPublicoParticipante(
    {
      backgroundUrl: backgroundAtivoUrl,
      temaAtivoId: perfilDados?.temaAtivoId ?? usuario.temaAtivoId,
      temaAtivoSkin: perfilDados?.temaAtivoSkin ?? usuario.temaAtivoSkin,
      avatarFrameUrl: perfilDados?.avatarFrameUrl ?? usuario.avatarFrameUrl,
      perfilBannerUrl: perfilDados?.perfilBannerUrl ?? usuario.perfilBannerUrl,
    },
    {
      ehUsuarioAtual: true,
      skinVisualizador: manifestoEfetivo.skin,
      avatarFrameVisualizador: obterAssetTema('avatarFrame'),
    }
  );
  const badges: PerfilBadgeItem[] =
    perfilDados?.badges && perfilDados.badges.length > 0 ? perfilDados.badges : badgesAluno;

  async function enviarArquivoFoto(arquivo: File) {
    setEnviandoFoto(true);
    setErroFoto(null);
    setUltimoArquivoFoto(arquivo);
    try {
      const reduzida = await reduzirImagemParaUpload(arquivo, 512);
      const res = await apiUploadFotoMe(reduzida);
      if (res?.fotoUrl) {
        atualizarUsuarioLocal({ fotoUrl: res.fotoUrl });
        setFotoUrlInput(res.fotoUrl.startsWith('blob:') ? '' : res.fotoUrl);
      } else {
        await recarregarUsuario();
      }
      await carregarDadosExtras();
      setUltimoArquivoFoto(null);
      mostrarToast('Foto atualizada.', 'sucesso');
    } catch (err) {
      if (err instanceof ErroImagemLocal) {
        setErroFoto({ mensagem: formatarMensagemErro(err.codigo), podeTentarDeNovo: false });
      } else if (err instanceof ErroApiException) {
        setErroFoto({
          mensagem: formatarMensagemErro(err.codigo, err.detalhes, err.message),
          podeTentarDeNovo: err.codigo === 'ARMAZENAMENTO_INDISPONIVEL' || err.status >= 500,
        });
      } else {
        setErroFoto({
          mensagem: formatarMensagemErro('ARMAZENAMENTO_INDISPONIVEL'),
          podeTentarDeNovo: true,
        });
      }
    } finally {
      setEnviandoFoto(false);
    }
  }

  async function handleRemoverFoto() {
    if (!usuario) return;
    setEnviandoFoto(true);
    setErroFoto(null);
    try {
      await apiRemoverFotoMe();
      atualizarUsuarioLocal({ fotoUrl: null });
      setFotoUrlInput('');
      mostrarToast('Foto removida.', 'sucesso');
      await carregarDadosExtras();
    } catch (err) {
      if (err instanceof ErroApiException) {
        mostrarToast(formatarMensagemErro(err.codigo, err.detalhes, err.message), 'erro');
      } else {
        mostrarToast(formatarMensagemErro('ERRO_INTERNO'), 'erro');
      }
    } finally {
      setEnviandoFoto(false);
    }
  }

  async function handleSalvarPerfil(e: React.FormEvent) {
    e.preventDefault();
    if (!usuario) return;
    const uLimpo = nomeUsuario.trim();
    if (!validarNomeUsuario(uLimpo)) {
      setErroForm('O nome de usuário deve ter de 3 a 30 caracteres (letras, números, ".", "_" ou "-").');
      return;
    }

    const fotoTrim = fotoUrlInput.trim();
    if (fotoTrim && !validarUrlFoto(fotoTrim)) {
      setErroForm('A URL da foto deve começar com https:// e ter no máximo 255 caracteres.');
      return;
    }

    setSalvandoPerfil(true);
    setErroForm(null);
    try {
      const payload: AtualizarMeRequest = {
        nomeUsuario: uLimpo,
        bio: bio.trim() || null,
        fotoUrl: fotoTrim || null,
        ...(usuario.perfil === 'ALUNO'
          ? { backgroundProdutoId: backgroundProdutoId.trim() || null }
          : {}),
      };
      const atualizado = await apiAtualizarMe(payload);

      if (atualizado) {
        atualizarUsuarioLocal(atualizado);
      } else {
        await recarregarUsuario();
      }

      await carregarDadosExtras();
      setEditando(false);
      mostrarToast(TEXTOS_UX.sucessoSalvo, 'sucesso');
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErroForm(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErroForm(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setSalvandoPerfil(false);
    }
  }

  function handleAlternarTema() {
    if (modoBloqueado) return;
    alternarTema();
    mostrarToast('Preferência de tema salva neste navegador.', 'sucesso');
  }

  async function handleSairTodas() {
    setConfirmarLogoutTodas(false);
    await sairDeTodas();
    navigate('/entrar', { replace: true });
  }

  async function handleSair() {
    await sair();
    navigate('/entrar', { replace: true });
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Cartão principal do perfil (Wireframe 6.6) */}
      <section className="ebd-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden shadow-[var(--shadow-sm)]">
        {/* Banner de perfil (galáxia cósmica quando tema Promessa das Estrelas ativo) */}
        <div
          data-testid="perfil-banner"
          className="h-36 sm:h-44 w-full relative bg-[var(--color-panel)] overflow-hidden"
        >
          {visualPerfil.perfilBannerUrl ? (
            <img
              src={visualPerfil.perfilBannerUrl}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : visualPerfil.usarBannerGalaxiaPerfil ? (
            <GalaxyBanner variant="profile" />
          ) : (
            <div className="w-full h-full gradient-brand opacity-90" aria-hidden="true" />
          )}
          {visualPerfil.usarBannerGalaxiaPerfil && (
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-14 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, transparent 0%, rgba(12, 7, 32, 0.55) 100%)',
              }}
            />
          )}
        </div>

        <div className="px-5 pb-6 -mt-12 relative z-10 flex flex-col items-center text-center">
          {/* Avatar 96px + botão câmera 36px (08_2 §2) */}
          <div className="relative inline-block">
            <Avatar
              fotoUrl={usuario.fotoUrl}
              nomeOuUsuario={usuario.nomeUsuario}
              size="xl"
              skinOverride={visualPerfil.skinEfetiva}
              frameUrl={visualPerfil.avatarFrameUrl}
            />
            <input
              ref={fotoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                const arq = e.target.files?.[0];
                e.target.value = '';
                if (arq) void enviarArquivoFoto(arq);
              }}
            />
            <button
              type="button"
              onClick={() => fotoInputRef.current?.click()}
              disabled={enviandoFoto}
              aria-label="Trocar foto de perfil"
              className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-[var(--color-primary)] text-[var(--color-on-primary)] border-2 border-[var(--color-surface)] flex items-center justify-center shadow-[var(--shadow-sm)] hover:bg-[var(--color-primary-dark)] cursor-pointer"
            >
              <Camera className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {erroFoto && (
            <div className="w-full max-w-md mt-3 text-left">
              <BannerAviso
                tipo="erro"
                titulo={erroFoto.mensagem}
                acao={
                  erroFoto.podeTentarDeNovo && ultimoArquivoFoto ? (
                    <Button
                      size="sm"
                      variant="outline"
                      loading={enviandoFoto}
                      onClick={() => void enviarArquivoFoto(ultimoArquivoFoto)}
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Tentar de novo
                    </Button>
                  ) : undefined
                }
              />
            </div>
          )}

          <h1 className="text-xl sm:text-2xl font-bold text-[var(--color-text)] mt-2">
            {usuario.nomeUsuario}
          </h1>
          <p className="text-xs font-medium text-[var(--color-text-muted)] mt-0.5">
            Nome cadastrado: {usuario.nome}
          </p>

          <p className="text-sm text-[var(--color-text)] max-w-md mt-3 leading-relaxed">
            {usuario.bio || 'Sem descrição ainda. Toque em "Editar perfil" para adicionar uma bio.'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
            <Button size="sm" variant="outline" onClick={() => setEditando((e) => !e)}>
              {editando ? 'Fechar edição' : 'Editar perfil'}
            </Button>
            {usuario.fotoUrl && (
              <Button
                size="sm"
                variant="ghost"
                disabled={enviandoFoto}
                onClick={handleRemoverFoto}
              >
                <Trash2 className="w-4 h-4" />
                Remover foto
              </Button>
            )}
          </div>
        </div>

        {/* Formulário inline de edição */}
        {editando && (
          <form
            onSubmit={handleSalvarPerfil}
            className="border-t border-[var(--color-border)] p-5 space-y-4 bg-[var(--color-surface-muted)]/35"
          >
            {erroForm && <BannerAviso tipo="erro" titulo={erroForm} />}

            <TextField
              label="Nome de usuário"
              value={nomeUsuario}
              onChange={(e) => setNomeUsuario(e.target.value)}
              hint="Visível nos rankings públicos (3 a 30 caracteres)."
              required
            />

            <TextArea
              label="Descrição opcional (bio)"
              maxLength={200}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              hint={`${bio.length} / 200 caracteres`}
            />

            <TextField
              label="URL da foto de perfil (opcional)"
              type="url"
              value={fotoUrlInput}
              onChange={(e) => setFotoUrlInput(e.target.value)}
              placeholder="https://..."
              hint="Deixe vazio para remover a foto salva no servidor."
            />

            {usuario.perfil === 'ALUNO' && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--color-text)] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
                    Background do perfil
                  </span>
                  {backgroundProdutoId && (
                    <button
                      type="button"
                      onClick={() => setBackgroundProdutoId('')}
                      disabled={salvandoPerfil}
                      className="text-xs font-semibold text-[var(--color-primary)] hover:underline cursor-pointer disabled:opacity-50"
                    >
                      Usar fundo padrão
                    </button>
                  )}
                </div>
                {carregandoBackgrounds ? (
                  <p className="text-xs text-[var(--color-text-muted)]">Carregando seus fundos…</p>
                ) : erroBackgrounds ? (
                  <BannerAviso
                    tipo="erro"
                    titulo={erroBackgrounds}
                    acao={
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void carregarDadosExtras()}
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Tentar de novo
                      </Button>
                    }
                  />
                ) : backgrounds.length === 0 ? (
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Você ainda não adquiriu fundos digitais na loja.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {backgrounds.map((bg) => {
                      const selecionado = backgroundProdutoId === bg.produtoId;
                      return (
                        <button
                          key={bg.produtoId}
                          type="button"
                          disabled={salvandoPerfil}
                          onClick={() =>
                            setBackgroundProdutoId((atual) =>
                              atual === bg.produtoId ? '' : bg.produtoId
                            )
                          }
                          aria-pressed={selecionado}
                          className={`rounded-[var(--radius-md)] border overflow-hidden text-left transition-all cursor-pointer disabled:opacity-60 ${
                            selecionado
                              ? 'border-[3px] border-[var(--color-primary)]'
                              : 'border-[var(--color-border)]'
                          }`}
                        >
                          <div className="aspect-video w-full bg-[var(--color-panel)] relative">
                            <img
                              src={bg.imagemUrl}
                              alt={bg.nome}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            {selecionado && (
                              <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[var(--color-primary)] text-[var(--color-on-primary)] flex items-center justify-center">
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-[var(--color-text)] p-2 truncate">
                            {bg.nome}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditando(false)}>
                Cancelar
              </Button>
              <Button type="submit" size="sm" loading={salvandoPerfil}>
                Salvar alterações
              </Button>
            </div>
          </form>
        )}
      </section>

      {/* Badges (apenas ALUNO) */}
      {usuario.perfil === 'ALUNO' && (
        <section className="ebd-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-3 shadow-[var(--shadow-sm)]">
          <h2 className="text-lg font-semibold text-[var(--color-text)]">Badges</h2>
          {erroBadges && badges.length === 0 ? (
            <BannerAviso
              tipo="erro"
              titulo={erroBadges}
              acao={
                <Button size="sm" variant="outline" onClick={() => void carregarDadosExtras()}>
                  <RefreshCw className="w-3.5 h-3.5" />
                  Tentar de novo
                </Button>
              }
            />
          ) : (
            <BadgesGrid badges={badges} />
          )}
        </section>
      )}

      {/* Menu Minha conta */}
      <section className="ebd-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-3 shadow-[var(--shadow-sm)]">
        <h2 className="text-lg font-semibold text-[var(--color-text)]">Minha conta</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {usuario.perfil === 'ALUNO' && (
            <>
              <Link
                to="/temas?aba=inventario"
                className="min-h-[44px] px-4 rounded-[var(--radius-md)] border border-[var(--color-border)] hover:bg-[var(--color-surface-muted)] flex items-center gap-2.5 text-sm font-semibold text-[var(--color-text)]"
              >
                <Palette className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
                Meus temas ({manifestoEfetivo.nome})
              </Link>
              <Link
                to="/saldo"
                className="min-h-[44px] px-4 rounded-[var(--radius-md)] border border-[var(--color-border)] hover:bg-[var(--color-surface-muted)] flex items-center gap-2.5 text-sm font-semibold text-[var(--color-text)]"
              >
                <Coins className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
                Saldo e extrato
              </Link>
              <Link
                to="/meus-pedidos"
                className="min-h-[44px] px-4 rounded-[var(--radius-md)] border border-[var(--color-border)] hover:bg-[var(--color-surface-muted)] flex items-center gap-2.5 text-sm font-semibold text-[var(--color-text)]"
              >
                <ShoppingBag className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
                Meus pedidos
              </Link>
              <Link
                to="/faltas"
                className="min-h-[44px] px-4 rounded-[var(--radius-md)] border border-[var(--color-border)] hover:bg-[var(--color-surface-muted)] flex items-center gap-2.5 text-sm font-semibold text-[var(--color-text)]"
              >
                <FileCheck className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
                Minhas faltas e justificativas
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={handleAlternarTema}
            disabled={modoBloqueado}
            className="disabled:opacity-60 disabled:cursor-not-allowed min-h-[44px] px-4 rounded-[var(--radius-md)] border border-[var(--color-border)] hover:bg-[var(--color-surface-muted)] flex items-center gap-2.5 text-sm font-semibold text-[var(--color-text)] text-left cursor-pointer"
          >
            {tema === 'light' ? (
              <Moon className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
            ) : (
              <Sun className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
            )}
            {modoBloqueado
              ? `Tema: ${tema === 'light' ? 'Claro' : 'Escuro'} (fixo)`
              : `Tema: ${tema === 'light' ? 'Claro (mudar para escuro)' : 'Escuro (mudar para claro)'}`}
          </button>
          {mensagemModoBloqueado && (
            <p className="text-xs text-[var(--color-text-muted)] px-1">{mensagemModoBloqueado}</p>
          )}

          <Link
            to="/trocar-senha"
            className="min-h-[44px] px-4 rounded-[var(--radius-md)] border border-[var(--color-border)] hover:bg-[var(--color-surface-muted)] flex items-center gap-2.5 text-sm font-semibold text-[var(--color-text)]"
          >
            <KeyRound className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
            Trocar senha
          </Link>

          <button
            type="button"
            onClick={() => setConfirmarLogoutTodas(true)}
            className="min-h-[44px] px-4 rounded-[var(--radius-md)] border border-[var(--color-border)] hover:bg-[var(--color-surface-muted)] flex items-center gap-2.5 text-sm font-semibold text-[var(--color-text)] text-left cursor-pointer"
          >
            <ShieldOff className="w-4 h-4 text-[var(--color-warning)]" aria-hidden="true" />
            Encerrar todas as sessões
          </button>

          <button
            type="button"
            onClick={handleSair}
            className="min-h-[44px] px-4 rounded-[var(--radius-md)] border border-[var(--color-error)] hover:bg-[var(--badge-error-bg)] flex items-center gap-2.5 text-sm font-semibold text-[var(--color-error)] text-left cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Sair
          </button>
        </div>
      </section>

      <Dialog
        open={confirmarLogoutTodas}
        onOpenChange={setConfirmarLogoutTodas}
        title="Encerrar todas as sessões?"
        description="Você será desconectado de todos os aparelhos onde entrou com esta conta."
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirmarLogoutTodas(false)}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={handleSairTodas}>
            Encerrar sessões
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
