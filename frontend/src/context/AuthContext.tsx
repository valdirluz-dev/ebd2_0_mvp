import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  aoExigirTrocaSenha,
  aoExpirarSessao,
  aoFicarIndisponivel,
  aoMudarEstadoAcordando,
  definirTokens,
  limparTokens,
  restaurarSessaoComRefresh,
} from '../api/cliente';
import {
  apiContagemNotificacoes,
  apiLogin,
  apiLogout,
  apiLogoutTodas,
  apiMe,
  apiResgatarAniversario,
  apiTrocarSenha,
} from '../api/endpoints';
import type { AniversarioResposta, UsuarioLogado } from '../api/tipos';
import {
  dataLocalHoje,
  jaVerificouAniversarioHoje,
  registrarVerificacaoAniversarioHoje,
} from '../utils/aniversarioHelpers';

const aniversarioEmVoo = new Map<string, Promise<AniversarioResposta>>();

function obterLocalStorageSeguro(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

interface AuthContextValor {
  usuario: UsuarioLogado | null;
  carregandoSessao: boolean;
  acordandoSistema: boolean;
  sistemaIndisponivel: boolean;
  limparIndisponivel: () => void;
  avisoSessao: string | null;
  limparAvisoSessao: () => void;
  modalConvidadoAberto: boolean;
  abrirModalConvidado: () => void;
  fecharModalConvidado: () => void;
  naoLidas: number;
  atualizarNaoLidas: () => Promise<void>;
  saldoVersao: number;
  notificarSaldoAtualizado: () => void;
  notificacoesVersao: number;
  aniversarioModal: AniversarioResposta | null;
  fecharAniversarioModal: () => void;
  atualizarUsuarioLocal: (dados: Partial<UsuarioLogado>) => void;
  entrar: (nomeUsuario: string, senha: string) => Promise<UsuarioLogado>;
  sair: () => Promise<void>;
  sairDeTodas: () => Promise<void>;
  trocarSenha: (senhaAtual: string, novaSenha: string) => Promise<UsuarioLogado>;
  recarregarUsuario: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValor | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioLogado | null>(null);
  const [carregandoSessao, setCarregandoSessao] = useState(true);
  const [acordandoSistema, setAcordandoSistema] = useState(false);
  const [sistemaIndisponivel, setSistemaIndisponivel] = useState(false);
  const [avisoSessao, setAvisoSessao] = useState<string | null>(null);
  const [modalConvidadoAberto, setModalConvidadoAberto] = useState(false);
  const [naoLidas, setNaoLidas] = useState(0);
  const [saldoVersao, setSaldoVersao] = useState(0);
  const [notificacoesVersao, setNotificacoesVersao] = useState(0);
  const [aniversarioModal, setAniversarioModal] = useState<AniversarioResposta | null>(null);

  const limparAvisoSessao = useCallback(() => setAvisoSessao(null), []);
  const limparIndisponivel = useCallback(() => setSistemaIndisponivel(false), []);
  const abrirModalConvidado = useCallback(() => setModalConvidadoAberto(true), []);
  const fecharModalConvidado = useCallback(() => setModalConvidadoAberto(false), []);
  const fecharAniversarioModal = useCallback(() => setAniversarioModal(null), []);
  const notificarSaldoAtualizado = useCallback(() => {
    setSaldoVersao((v) => v + 1);
  }, []);

  const atualizarUsuarioLocal = useCallback((dados: Partial<UsuarioLogado>) => {
    setUsuario((prev) => {
      if (!prev) return prev;
      return { ...prev, ...dados };
    });
  }, []);

  const recarregarUsuario = useCallback(async () => {
    const me = await apiMe();
    setUsuario(me);
  }, []);

  const atualizarNaoLidas = useCallback(async () => {
    if (!usuario || usuario.deveTrocarSenha) {
      setNaoLidas(0);
      return;
    }
    try {
      const res = await apiContagemNotificacoes();
      setNaoLidas(res.naoLidas ?? 0);
    } catch {
      // Mantém última contagem conhecida em caso de falha
    }
  }, [usuario]);

  useEffect(() => {
    const offAcordando = aoMudarEstadoAcordando((ativo) => setAcordandoSistema(ativo));
    const offExpirada = aoExpirarSessao(() => {
      setUsuario(null);
      setNaoLidas(0);
      setAvisoSessao('Sua sessão terminou. Entre de novo.');
    });
    const offTroca = aoExigirTrocaSenha(() => {
      setUsuario((prev) => (prev ? { ...prev, deveTrocarSenha: true } : prev));
    });
    const offIndisp = aoFicarIndisponivel(() => {
      setSistemaIndisponivel(true);
    });
    return () => {
      offAcordando();
      offExpirada();
      offTroca();
      offIndisp();
    };
  }, []);

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const restaurou = await restaurarSessaoComRefresh();
        if (restaurou && ativo) {
          const me = await apiMe();
          if (ativo) {
            setUsuario(me);
          }
        }
      } catch {
        limparTokens();
        if (ativo) setUsuario(null);
      } finally {
        if (ativo) setCarregandoSessao(false);
      }
    })();
    return () => {
      ativo = false;
    };
  }, []);

  // Polling de contagem de notificações a cada 60s com aba ativa (08_1 Premissas)
  useEffect(() => {
    if (!usuario || usuario.deveTrocarSenha) {
      setNaoLidas(0);
      return;
    }
    void atualizarNaoLidas();

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void atualizarNaoLidas();
      }
    }, 60_000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void atualizarNaoLidas();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [usuario, atualizarNaoLidas]);

  // Presente de aniversário: verifica automaticamente no primeiro acesso do dia do ALUNO
  useEffect(() => {
    if (!usuario || usuario.perfil !== 'ALUNO' || usuario.deveTrocarSenha) return;

    const storage = obterLocalStorageSeguro();
    const hoje = dataLocalHoje();
    if (jaVerificouAniversarioHoje(storage, usuario.id, hoje)) return;

    const chave = `${usuario.id}:${hoje}`;
    let promessa = aniversarioEmVoo.get(chave);
    if (!promessa) {
      promessa = apiResgatarAniversario()
        .then((res) => {
          registrarVerificacaoAniversarioHoje(storage, usuario.id, hoje);
          return res;
        })
        .finally(() => {
          aniversarioEmVoo.delete(chave);
        });
      aniversarioEmVoo.set(chave, promessa);
    }

    let cancelado = false;
    promessa
      .then((res) => {
        if (cancelado || !res?.resgatou) return;
        setAniversarioModal(res);
        setSaldoVersao((v) => v + 1);
        setNotificacoesVersao((v) => v + 1);
        void atualizarNaoLidas();
      })
      .catch(() => {
        // Falha no resgate nunca bloqueia o login e não grava em localStorage
      });

    return () => {
      cancelado = true;
    };
  }, [usuario, atualizarNaoLidas]);

  const entrar = useCallback(async (nomeUsuario: string, senha: string): Promise<UsuarioLogado> => {
    const res = await apiLogin(nomeUsuario, senha);
    definirTokens(res.accessToken, res.refreshToken);
    setUsuario(res.usuario);
    setAvisoSessao(null);
    setSistemaIndisponivel(false);
    return res.usuario;
  }, []);

  const sair = useCallback(async () => {
    try {
      await apiLogout();
    } catch {
      // Limpa sessão local mesmo se a API falhar
    } finally {
      limparTokens();
      setUsuario(null);
      setNaoLidas(0);
    }
  }, []);

  const sairDeTodas = useCallback(async () => {
    try {
      await apiLogoutTodas();
    } catch {
      // Limpa sessão local mesmo se a API falhar
    } finally {
      limparTokens();
      setUsuario(null);
      setNaoLidas(0);
    }
  }, []);

  const trocarSenha = useCallback(async (senhaAtual: string, novaSenha: string) => {
    const tokens = await apiTrocarSenha(senhaAtual, novaSenha);
    definirTokens(tokens.accessToken, tokens.refreshToken);
    const me = await apiMe();
    setUsuario(me);
    return me;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        usuario,
        carregandoSessao,
        acordandoSistema,
        sistemaIndisponivel,
        limparIndisponivel,
        avisoSessao,
        limparAvisoSessao,
        modalConvidadoAberto,
        abrirModalConvidado,
        fecharModalConvidado,
        naoLidas,
        atualizarNaoLidas,
        saldoVersao,
        notificarSaldoAtualizado,
        notificacoesVersao,
        aniversarioModal,
        fecharAniversarioModal,
        atualizarUsuarioLocal,
        entrar,
        sair,
        sairDeTodas,
        trocarSenha,
        recarregarUsuario,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValor {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return ctx;
}
