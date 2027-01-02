import { useEffect } from 'react';
import { apiObterTemaAtivo } from '../../api/temas';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import {
  CHAVE_TEMA_PADRAO,
  lerTemaAtivoCache,
  salvarTemaAtivoCache,
} from '../../themes/manifesto';
import { chaveDoTema } from '../../themes/normalizacao';
import { obterManifestoRegistrado } from '../../themes/registry';

function obterStorageSeguro() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Sincroniza o UI Kit ativo do aluno autenticado: o backend informa qual tema está ativo
 * (`chave`) e o frontend aplica o manifesto correspondente do registry local.
 * O cache guarda apenas a chave, para evitar flash visual, e é sempre revalidado na API.
 */
export function ThemeLoader() {
  const { usuario, carregandoSessao } = useAuth();
  const {
    aplicarManifestoAtivo,
    limparTemaAtivo,
    definirCarregandoTemaKit,
    definirErroTemaKit,
  } = useTheme();

  useEffect(() => {
    if (carregandoSessao) return;

    const storage = obterStorageSeguro();

    if (!usuario || usuario.perfil !== 'ALUNO' || usuario.deveTrocarSenha) {
      limparTemaAtivo();
      definirCarregandoTemaKit(false);
      definirErroTemaKit(null);
      return;
    }

    // Hidratação instantânea com a última chave conhecida (sem confiar para posse/compra)
    const chaveCacheada = lerTemaAtivoCache(storage, usuario.id);
    if (chaveCacheada && chaveCacheada !== CHAVE_TEMA_PADRAO) {
      const manifestoCache = obterManifestoRegistrado(chaveCacheada);
      if (manifestoCache) {
        aplicarManifestoAtivo(manifestoCache);
      }
    }

    let cancelado = false;
    definirCarregandoTemaKit(true);

    (async () => {
      try {
        const ativo = await apiObterTemaAtivo();
        if (cancelado) return;

        const chave = ativo?.temaId
          ? chaveDoTema({ chave: ativo.chave, id: ativo.temaId })
          : '';
        if (!chave || chave === CHAVE_TEMA_PADRAO) {
          salvarTemaAtivoCache(storage, usuario.id, null);
          limparTemaAtivo();
          return;
        }

        const manifesto = obterManifestoRegistrado(chave);
        if (!manifesto) {
          // Tema existente no backend, mas ainda não registrado nesta versão do frontend.
          salvarTemaAtivoCache(storage, usuario.id, null);
          limparTemaAtivo();
          definirErroTemaKit(
            'Este tema ainda não está disponível nesta versão do aplicativo. Usando o visual padrão.'
          );
          return;
        }

        salvarTemaAtivoCache(storage, usuario.id, chave);
        aplicarManifestoAtivo(manifesto);
        definirErroTemaKit(null);
      } catch {
        // Falha momentânea de rede/API: mantém o que já foi hidratado do cache (ou o visual padrão)
        // sem apagar a preferência local nem bloquear o app.
      } finally {
        if (!cancelado) {
          definirCarregandoTemaKit(false);
        }
      }
    })();

    return () => {
      cancelado = true;
    };
  }, [
    usuario,
    carregandoSessao,
    aplicarManifestoAtivo,
    limparTemaAtivo,
    definirCarregandoTemaKit,
    definirErroTemaKit,
  ]);

  return null;
}
