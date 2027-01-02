import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  CHAVE_TEMA_PADRAO,
  CHAVE_ULTIMA_SKIN,
  CHAVE_ULTIMO_MODO,
  CHAVES_TOKENS_GERENCIADOS,
  DEFAULT_THEME_MANIFEST,
  gerarTokensCssDoManifesto,
  mensagemModoUnico,
  obterModosSuportados,
  resolverAssetPorModo,
  resolverModoEfetivo,
  resolverTemaEfetivo,
  temaPermiteAlternarModo,
  validarManifestoTema,
} from '../themes/manifesto';
import type { TemaLuminosidade, TemaManifesto } from '../themes/types';

export type TemaApp = TemaLuminosidade;

const CHAVE_TEMA = 'ebd2_theme';

interface ThemeContextValor {
  /** Modo efetivamente aplicado: a preferência do usuário limitada aos modos suportados pelo tema. */
  tema: TemaApp;
  /** Preferência do usuário (light | dark). Nunca é sobrescrita por temas de modo único. */
  preferenciaTema: TemaApp;
  definirTema: (tema: TemaApp) => void;
  /** Sem efeito quando o tema efetivo suporta um único modo. */
  alternarTema: () => void;
  modosSuportados: readonly TemaApp[];
  /** true quando o tema efetivo suporta apenas um modo (controle de alternância desabilitado). */
  modoBloqueado: boolean;
  mensagemModoBloqueado: string | null;

  /** Estado do UI Kit (comprável) separado da preferência claro/escuro. */
  temaAtivoId: string;
  manifestoAtivo: TemaManifesto | null;
  manifestoPreview: TemaManifesto | null;
  manifestoEfetivo: TemaManifesto;
  emPreview: boolean;
  carregandoTemaKit: boolean;
  erroTemaKit: string | null;

  aplicarManifestoAtivo: (manifesto: TemaManifesto | null) => void;
  limparTemaAtivo: () => void;
  iniciarPreview: (manifesto: TemaManifesto) => void;
  cancelarPreview: () => void;
  definirCarregandoTemaKit: (carregando: boolean) => void;
  definirErroTemaKit: (erro: string | null) => void;

  /** Resolve um asset do tema efetivo respeitando light/dark. */
  obterAssetTema: (
    chave: 'wallpaper' | 'rankingBackground' | 'loginBackground' | 'avatarFrame' | 'rankingFrame' | 'previewImage'
  ) => string | null;
}

const ThemeContext = createContext<ThemeContextValor | null>(null);

function lerTemaInicial(): TemaApp {
  try {
    const salvo = window.localStorage.getItem(CHAVE_TEMA);
    if (salvo === 'dark') return 'dark';
  } catch {
    // Fallback para tema claro
  }
  return 'light';
}

function aplicarNoDocumento(tema: TemaApp, manifestoEfetivo: TemaManifesto, emPreview: boolean) {
  const root = document.documentElement;
  root.setAttribute('data-theme', tema);
  root.classList.toggle('dark', tema === 'dark');

  const ehPadrao = manifestoEfetivo.id === CHAVE_TEMA_PADRAO && manifestoEfetivo.skin === 'default';
  root.setAttribute('data-ui-kit', manifestoEfetivo.id);
  root.setAttribute('data-skin', manifestoEfetivo.skin);
  root.setAttribute('data-ui-kit-layout', manifestoEfetivo.layoutVariante ?? 'padrao');
  if (emPreview) {
    root.setAttribute('data-ui-kit-preview', 'true');
  } else {
    root.removeAttribute('data-ui-kit-preview');
  }

  if (ehPadrao) {
    // Remove tokens inline para deixar o tokens.css puro governar o visual padrão
    for (const chave of CHAVES_TOKENS_GERENCIADOS) {
      root.style.removeProperty(chave);
    }
    return;
  }

  const tokens = gerarTokensCssDoManifesto(manifestoEfetivo, tema);
  for (const [chave, valor] of Object.entries(tokens)) {
    root.style.setProperty(chave, valor);
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preferenciaTema, setPreferenciaTema] = useState<TemaApp>(lerTemaInicial);
  const [manifestoAtivo, setManifestoAtivo] = useState<TemaManifesto | null>(null);
  const [manifestoPreview, setManifestoPreview] = useState<TemaManifesto | null>(null);
  const [carregandoTemaKit, setCarregandoTemaKit] = useState(false);
  const [erroTemaKit, setErroTemaKit] = useState<string | null>(null);

  const manifestoEfetivo = useMemo(
    () => resolverTemaEfetivo(manifestoAtivo, manifestoPreview),
    [manifestoAtivo, manifestoPreview]
  );

  const emPreview = Boolean(manifestoPreview);

  const modosSuportados = useMemo(() => obterModosSuportados(manifestoEfetivo), [manifestoEfetivo]);
  const modoBloqueado = !temaPermiteAlternarModo(manifestoEfetivo);
  const mensagemModoBloqueado = mensagemModoUnico(manifestoEfetivo);
  const tema = useMemo(
    () => resolverModoEfetivo(preferenciaTema, manifestoEfetivo),
    [preferenciaTema, manifestoEfetivo]
  );

  useEffect(() => {
    aplicarNoDocumento(tema, manifestoEfetivo, emPreview);
  }, [tema, manifestoEfetivo, emPreview]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHAVE_TEMA, preferenciaTema);
    } catch {
      // Ignora erro de storage
    }
  }, [preferenciaTema]);

  // Persiste apenas a última skin confirmada (nunca preview) para evitar flash visual no bootstrap
  useEffect(() => {
    try {
      const skin = manifestoAtivo?.skin ?? 'default';
      window.localStorage.setItem(CHAVE_ULTIMA_SKIN, skin);
      // Modo efetivo do tema confirmado: evita, no próximo carregamento, um flash em modo não suportado.
      if (manifestoAtivo) {
        window.localStorage.setItem(
          CHAVE_ULTIMO_MODO,
          resolverModoEfetivo(preferenciaTema, manifestoAtivo)
        );
      } else {
        window.localStorage.removeItem(CHAVE_ULTIMO_MODO);
      }
    } catch {
      // Ignora erro de storage
    }
  }, [manifestoAtivo, preferenciaTema]);

  const definirTema = useCallback((novoTema: TemaApp) => {
    setPreferenciaTema(novoTema);
  }, []);

  const alternarTema = useCallback(() => {
    if (modoBloqueado) return;
    setPreferenciaTema((atual) => (atual === 'light' ? 'dark' : 'light'));
  }, [modoBloqueado]);

  const aplicarManifestoAtivo = useCallback((manifesto: TemaManifesto | null) => {
    if (!manifesto || manifesto.id === CHAVE_TEMA_PADRAO) {
      setManifestoAtivo(null);
      setErroTemaKit(null);
      return;
    }
    const validado = validarManifestoTema(manifesto);
    if (!validado.valido) {
      setManifestoAtivo(null);
      setErroTemaKit('Manifesto inválido. Aplicado visual padrão.');
      return;
    }
    // Preserva assets locais já validados (como imports Vite) ao lado da validação segura
    setManifestoAtivo({
      ...validado.manifesto,
      assets: {
        ...validado.manifesto.assets,
        ...manifesto.assets,
      },
    });
    setErroTemaKit(null);
  }, []);

  const limparTemaAtivo = useCallback(() => {
    setManifestoAtivo(null);
    setErroTemaKit(null);
  }, []);

  const iniciarPreview = useCallback((manifesto: TemaManifesto) => {
    const validado = validarManifestoTema(manifesto);
    if (!validado.valido) {
      setErroTemaKit('Não foi possível pré-visualizar este manifesto.');
      return;
    }
    setManifestoPreview({
      ...validado.manifesto,
      assets: {
        ...validado.manifesto.assets,
        ...manifesto.assets,
      },
    });
  }, []);

  const cancelarPreview = useCallback(() => {
    setManifestoPreview(null);
  }, []);

  const obterAssetTema = useCallback(
    (
      chave:
        | 'wallpaper'
        | 'rankingBackground'
        | 'loginBackground'
        | 'avatarFrame'
        | 'rankingFrame'
        | 'previewImage'
    ): string | null => {
      if (manifestoEfetivo.id === CHAVE_TEMA_PADRAO && manifestoEfetivo.skin === 'default') {
        return null;
      }
      if (chave === 'wallpaper' || chave === 'rankingBackground' || chave === 'loginBackground') {
        return resolverAssetPorModo(manifestoEfetivo.assets, chave, tema);
      }
      return manifestoEfetivo.assets?.[chave] ?? null;
    },
    [manifestoEfetivo, tema]
  );

  const valor = useMemo<ThemeContextValor>(
    () => ({
      tema,
      preferenciaTema,
      definirTema,
      alternarTema,
      modosSuportados,
      modoBloqueado,
      mensagemModoBloqueado,
      temaAtivoId: manifestoAtivo?.id ?? DEFAULT_THEME_MANIFEST.id,
      manifestoAtivo,
      manifestoPreview,
      manifestoEfetivo,
      emPreview,
      carregandoTemaKit,
      erroTemaKit,
      aplicarManifestoAtivo,
      limparTemaAtivo,
      iniciarPreview,
      cancelarPreview,
      definirCarregandoTemaKit: setCarregandoTemaKit,
      definirErroTemaKit: setErroTemaKit,
      obterAssetTema,
    }),
    [
      tema,
      preferenciaTema,
      definirTema,
      alternarTema,
      modosSuportados,
      modoBloqueado,
      mensagemModoBloqueado,
      manifestoAtivo,
      manifestoPreview,
      manifestoEfetivo,
      emPreview,
      carregandoTemaKit,
      erroTemaKit,
      aplicarManifestoAtivo,
      limparTemaAtivo,
      iniciarPreview,
      cancelarPreview,
      obterAssetTema,
    ]
  );

  return <ThemeContext.Provider value={valor}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValor {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme deve ser usado dentro de ThemeProvider');
  }
  return ctx;
}
