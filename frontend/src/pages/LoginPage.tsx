import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Ghost, Loader2, Lock, Moon, Sun, User } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ErroApiException } from '../api/cliente';
import { LoginBackground, LoginFlameEmblem } from '../components/auth/LoginArtwork';
import { AcordandoBanner, NavegadorAviso } from '../components/ui/GlobalStates';
import { BannerAviso } from '../components/ui/States';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { formatarMensagemErro } from '../mensagens';
import { obterDestinoRetornoSeguro } from '../utils/materiaisHelpers';

export function LoginPage() {
  const { usuario, entrar } = useAuth();
  const { tema, alternarTema, modoBloqueado, mensagemModoBloqueado, obterAssetTema, manifestoEfetivo } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const loginBgUrl = obterAssetTema('loginBackground');
  const ehTemaCustomizado = manifestoEfetivo.skin !== 'default';
  const usarBackdropProcedural = !loginBgUrl && manifestoEfetivo.skin === 'galaxy';

  const [nomeUsuario, setNomeUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (usuario) {
    if (usuario.deveTrocarSenha) return <Navigate to="/trocar-senha" replace />;
    const padrao = usuario.perfil === 'PROFESSOR' ? '/painel' : '/calendario';
    return <Navigate to={obterDestinoRetornoSeguro(location.state, padrao)} replace />;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nomeUsuario.trim() || !senha) {
      setErro('Informe seu nome de usuário e senha.');
      return;
    }
    setEnviando(true);
    setErro(null);
    try {
      const logado = await entrar(nomeUsuario.trim(), senha);
      if (logado.deveTrocarSenha) {
        navigate('/trocar-senha', { replace: true });
      } else {
        const padrao = logado.perfil === 'PROFESSOR' ? '/painel' : '/calendario';
        navigate(obterDestinoRetornoSeguro(location.state, padrao), { replace: true });
      }
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErro(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div
      className={`relative min-h-[100dvh] w-full flex flex-col overflow-x-clip ${
        ehTemaCustomizado
          ? 'text-[var(--color-text)]'
          : 'text-[#071330] dark:text-[#F0F5FF]'
      }`}
    >
      {loginBgUrl ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden bg-[var(--color-bg)]"
        >
          <img
            src={loginBgUrl}
            alt=""
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover ${
              tema === 'dark' ? 'opacity-85' : 'opacity-35'
            }`}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                tema === 'dark'
                  ? 'radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--color-primary) 24%, transparent), rgba(8,5,18,0.72) 68%, rgba(6,3,14,0.92) 100%)'
                  : 'linear-gradient(180deg, rgba(244,241,252,0.82) 0%, rgba(235,227,255,0.92) 100%)',
            }}
          />
        </div>
      ) : usarBackdropProcedural ? (
        <div aria-hidden="true" className="ebd-theme-backdrop" />
      ) : (
        <LoginBackground />
      )}

      <div className="relative z-10 flex flex-col min-h-[100dvh]">
        <AcordandoBanner />
        <NavegadorAviso />

        {/* Modo visitante (esquerda) e alternância de tema (direita) */}
        <header className="w-full px-5 pt-5 sm:px-8 sm:pt-7 flex items-center justify-between">
          <Link
            to="/calendario"
            aria-label="Entrar como visitante"
            title="Entrar como visitante"
            className={
              ehTemaCustomizado
                ? 'w-12 h-12 rounded-[16px] bg-[var(--theme-surface-glass)] border border-[var(--theme-border-highlight)] shadow-[var(--shadow-md)] backdrop-blur-xl text-[var(--color-text)] hover:scale-[1.03] active:scale-[0.97] transition-transform flex items-center justify-center cursor-pointer'
                : 'w-12 h-12 rounded-[16px] bg-white/94 dark:bg-[#13203E]/80 border border-[#C3D4F2] dark:border-blue-300/20 shadow-[0_12px_26px_-6px_rgba(20,56,158,0.24),0_3px_8px_rgba(32,70,178,0.10),inset_0_1px_2px_rgba(255,255,255,1)] dark:shadow-[0_10px_26px_-6px_rgba(0,0,0,0.52),inset_0_1px_1px_rgba(180,210,255,0.22)] backdrop-blur-xl text-[#0A1A4A] dark:text-[#D9E6FF] hover:scale-[1.03] active:scale-[0.97] transition-transform flex items-center justify-center cursor-pointer'
            }
          >
            <Ghost className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={alternarTema}
            disabled={modoBloqueado}
            aria-label={mensagemModoBloqueado ?? (tema === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro')}
            title={mensagemModoBloqueado ?? (tema === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro')}
            className={
              ehTemaCustomizado
                ? 'disabled:opacity-60 disabled:cursor-not-allowed w-12 h-12 rounded-[16px] bg-[var(--theme-surface-glass)] border border-[var(--theme-border-highlight)] shadow-[var(--shadow-md)] backdrop-blur-xl text-[var(--color-text)] hover:scale-[1.03] active:scale-[0.97] transition-transform flex items-center justify-center cursor-pointer'
                : 'disabled:opacity-60 disabled:cursor-not-allowed w-12 h-12 rounded-[16px] bg-white/94 dark:bg-[#13203E]/80 border border-[#C3D4F2] dark:border-blue-300/20 shadow-[0_12px_26px_-6px_rgba(20,56,158,0.24),0_3px_8px_rgba(32,70,178,0.10),inset_0_1px_2px_rgba(255,255,255,1)] dark:shadow-[0_10px_26px_-6px_rgba(0,0,0,0.52),inset_0_1px_1px_rgba(180,210,255,0.22)] backdrop-blur-xl text-[#0A1A4A] dark:text-[#D9E6FF] hover:scale-[1.03] active:scale-[0.97] transition-transform flex items-center justify-center cursor-pointer'
            }
          >
            {tema === 'light' ? (
              <Moon
                className={
                  ehTemaCustomizado
                    ? 'w-5 h-5 text-[var(--color-primary)]'
                    : 'w-5 h-5 fill-[#0A1A4A] text-[#0A1A4A]'
                }
                aria-hidden="true"
              />
            ) : (
              <Sun
                className={
                  ehTemaCustomizado
                    ? 'w-5 h-5 text-[var(--color-secondary)]'
                    : 'w-5 h-5 text-[#9CC6FF]'
                }
                aria-hidden="true"
              />
            )}
          </button>
        </header>

        {/* Conteúdo central */}
        <main className="flex-1 flex flex-col items-center justify-center px-6 pb-12 pt-2">
          <div
            className={`w-full max-w-[400px] flex flex-col items-center ${
              manifestoEfetivo.skin === 'galaxy'
                ? 'rounded-[var(--radius-lg)] border border-[var(--theme-border-highlight)] bg-[var(--theme-surface-glass)] backdrop-blur-2xl px-6 py-8 sm:px-8 sm:py-9 shadow-[var(--shadow-lg)]'
                : ''
            }`}
          >
            <div className="mb-7 sm:mb-8">
              <LoginFlameEmblem />
            </div>

            <div className="text-center mb-7 sm:mb-8">
              <h1
                className={`text-[1.82rem] sm:text-[2.15rem] leading-[1.12] font-bold tracking-[-0.025em] text-balance ${
                  ehTemaCustomizado
                    ? 'text-[var(--color-text)]'
                    : 'text-[#071330] dark:text-[#F5F8FF]'
                }`}
              >
                Bem-vindo ao EBD 2.0
              </h1>
              <p
                className={`mt-2 text-[0.95rem] font-medium tracking-[0.14em] ${
                  ehTemaCustomizado
                    ? 'text-[var(--color-text-muted)]'
                    : 'text-[#5B6780] dark:text-[#98A8C9]'
                }`}
              >
                Entre para continuar
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="w-full flex flex-col gap-4"
              noValidate
            >
              {erro && (
                <div className="mb-1">
                  <BannerAviso tipo="erro" titulo={erro} />
                </div>
              )}

              {/* Campo Usuário ou e-mail */}
              <div className="relative group">
                <label htmlFor="login-usuario" className="sr-only">
                  Usuário ou e-mail
                </label>
                <User
                  className={`pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 z-10 w-5 h-5 transition-colors ${
                    ehTemaCustomizado
                      ? 'text-[var(--color-text-muted)] group-focus-within:text-[var(--color-primary)]'
                      : 'text-[#5D6982] dark:text-[#8CA0C8] group-focus-within:text-[#1668FF] dark:group-focus-within:text-[#7CB4FF]'
                  }`}
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
                <input
                  id="login-usuario"
                  name="nomeUsuario"
                  type="text"
                  autoComplete="username"
                  placeholder="Usuário ou e-mail"
                  value={nomeUsuario}
                  onChange={(e) => setNomeUsuario(e.target.value)}
                  required
                  className={`ebd-input w-full h-[58px] pl-14 pr-5 rounded-[20px] text-[15px] font-medium backdrop-blur-xl transition-[background-color,border-color,box-shadow] duration-200 focus:outline-none ${
                    ehTemaCustomizado
                      ? 'bg-[var(--theme-surface-glass)] border border-[var(--color-border-input)] text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-focus)] focus:ring-2 focus:ring-[var(--color-focus)]/30'
                      : 'bg-white/90 dark:bg-[#101D38]/68 border border-[#BFCEF0] dark:border-blue-300/18 text-[#0B1936] dark:text-[#F2F6FF] placeholder:text-[#5C6A85] dark:placeholder:text-[#7F92B8] shadow-[0_10px_26px_-6px_rgba(20,56,158,0.20),0_2px_6px_rgba(32,70,178,0.08),inset_0_2px_4px_rgba(255,255,255,0.96),inset_0_-1px_2px_rgba(148,174,228,0.22)] dark:shadow-[0_10px_24px_-8px_rgba(0,0,0,0.45),inset_0_1px_2px_rgba(180,210,255,0.12)] focus:bg-white dark:focus:bg-[#152548]/82 focus:border-[#4D8CFF]/85 dark:focus:border-[#6AA6FF]/65 focus:ring-4 focus:ring-[#2575FF]/15'
                  }`}
                />
              </div>

              {/* Campo Senha */}
              <div className="relative group">
                <label htmlFor="login-senha" className="sr-only">
                  Senha
                </label>
                <Lock
                  className={`pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 z-10 w-5 h-5 transition-colors ${
                    ehTemaCustomizado
                      ? 'text-[var(--color-text-muted)] group-focus-within:text-[var(--color-primary)]'
                      : 'text-[#5D6982] dark:text-[#8CA0C8] group-focus-within:text-[#1668FF] dark:group-focus-within:text-[#7CB4FF]'
                  }`}
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
                <input
                  id="login-senha"
                  name="senha"
                  type={mostrarSenha ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Senha"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  required
                  className={`ebd-input w-full h-[58px] pl-14 pr-14 rounded-[20px] text-[15px] font-medium backdrop-blur-xl transition-[background-color,border-color,box-shadow] duration-200 focus:outline-none ${
                    ehTemaCustomizado
                      ? 'bg-[var(--theme-surface-glass)] border border-[var(--color-border-input)] text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-focus)] focus:ring-2 focus:ring-[var(--color-focus)]/30'
                      : 'bg-white/90 dark:bg-[#101D38]/68 border border-[#BFCEF0] dark:border-blue-300/18 text-[#0B1936] dark:text-[#F2F6FF] placeholder:text-[#5C6A85] dark:placeholder:text-[#7F92B8] shadow-[0_10px_26px_-6px_rgba(20,56,158,0.20),0_2px_6px_rgba(32,70,178,0.08),inset_0_2px_4px_rgba(255,255,255,0.96),inset_0_-1px_2px_rgba(148,174,228,0.22)] dark:shadow-[0_10px_24px_-8px_rgba(0,0,0,0.45),inset_0_1px_2px_rgba(180,210,255,0.12)] focus:bg-white dark:focus:bg-[#152548]/82 focus:border-[#4D8CFF]/85 dark:focus:border-[#6AA6FF]/65 focus:ring-4 focus:ring-[#2575FF]/15'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha((prev) => !prev)}
                  aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  aria-pressed={mostrarSenha}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-[14px] flex items-center justify-center transition-colors cursor-pointer ${
                    ehTemaCustomizado
                      ? 'text-[var(--color-text-muted)] hover:text-[var(--color-primary)]'
                      : 'text-[#5D6982] dark:text-[#8CA0C8] hover:text-[#1668FF] dark:hover:text-[#A4CCFF]'
                  }`}
                >
                  {mostrarSenha ? (
                    <Eye className="w-5 h-5" strokeWidth={1.85} aria-hidden="true" />
                  ) : (
                    <EyeOff className="w-5 h-5" strokeWidth={1.85} aria-hidden="true" />
                  )}
                </button>
              </div>

              {/* Botão principal Entrar */}
              <button
                type="submit"
                disabled={enviando}
                style={
                  ehTemaCustomizado
                    ? { backgroundImage: 'var(--theme-nav-active-bg, var(--gradient-brand))' }
                    : undefined
                }
                className={`relative mt-4 w-full h-[62px] rounded-full text-white font-semibold text-[18px] tracking-[-0.01em] hover:brightness-[1.05] active:scale-[0.985] disabled:opacity-75 disabled:cursor-not-allowed transition-[transform,filter,box-shadow] duration-150 flex items-center justify-center cursor-pointer overflow-hidden ${
                  ehTemaCustomizado
                    ? 'ebd-btn-primary border border-white/30 shadow-[var(--theme-nav-active-glow,var(--theme-glow))]'
                    : 'bg-[linear-gradient(96deg,#2A98FF_0%,#0B66FF_46%,#434CE6_100%)] border border-white/65 shadow-[0_18px_38px_-8px_rgba(18,80,235,0.58),0_8px_18px_-4px_rgba(56,66,220,0.36),inset_0_2px_4px_rgba(255,255,255,0.42),inset_0_-4px_10px_rgba(14,42,168,0.28)] dark:shadow-[0_16px_34px_-8px_rgba(24,96,255,0.52),0_6px_14px_-4px_rgba(68,78,232,0.32),inset_0_2px_4px_rgba(255,255,255,0.42),inset_0_-4px_10px_rgba(14,42,168,0.28)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_90%_at_18%_18%,rgba(145,220,255,0.36)_0%,rgba(255,255,255,0)_58%)]"
                />
                <span className="relative z-10 inline-flex items-center gap-2">
                  {enviando && <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />}
                  {enviando ? 'Entrando…' : 'Entrar'}
                </span>
                <span
                  aria-hidden="true"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-[38px] h-[38px] rounded-full bg-white/22 border border-white/28 backdrop-blur-sm flex items-center justify-center"
                >
                  <ArrowRight className="w-5 h-5 text-white" strokeWidth={2} />
                </span>
              </button>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}
