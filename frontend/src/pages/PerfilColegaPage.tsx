import React, { useCallback, useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { ErroApiException } from '../api/cliente';
import { apiPerfilPublico } from '../api/endpoints';
import type { PerfilPublico } from '../api/tipos';
import { GalaxyBanner } from '../components/theme/GalaxyArtwork';
import { Avatar } from '../components/ui/Avatar';
import { BadgesGrid } from '../components/ui/BadgesGrid';
import { PageHeader } from '../components/ui/PageHeader';
import { ErrorState, SkeletonLista } from '../components/ui/States';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { formatarMensagemErro } from '../mensagens';
import { resolverVisualPublicoParticipante } from '../themes/publicVisual';

export function PerfilColegaPage() {
  const { alunoId } = useParams<{ alunoId: string }>();
  const { usuario } = useAuth();
  const { manifestoEfetivo, obterAssetTema } = useTheme();
  const [perfil, setPerfil] = useState<PerfilPublico | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    if (!alunoId) return;
    setCarregando(true);
    setErro(null);
    try {
      const res = await apiPerfilPublico(alunoId);
      setPerfil(res);
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErro(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setCarregando(false);
    }
  }, [alunoId]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const visual = perfil
    ? resolverVisualPublicoParticipante(perfil, {
        ehUsuarioAtual: Boolean(usuario && perfil.id === usuario.id),
        skinVisualizador: manifestoEfetivo.skin,
        avatarFrameVisualizador: obterAssetTema('avatarFrame'),
      })
    : null;

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <PageHeader titulo="Perfil do aluno" voltarPara="/ranking" />

      {carregando ? (
        <SkeletonLista quantidade={3} />
      ) : erro ? (
        <ErrorState mensagem={erro} aoTentarNovamente={carregar} />
      ) : perfil && visual ? (
        <>
          <section className="ebd-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden shadow-[var(--shadow-sm)]">
            <div
              data-testid="perfil-colega-banner"
              className="h-36 sm:h-44 w-full relative bg-[var(--color-panel)] overflow-hidden"
            >
              {visual.perfilBannerUrl ? (
                <img
                  src={visual.perfilBannerUrl}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : visual.usarBannerGalaxiaPerfil ? (
                <GalaxyBanner variant="profile" />
              ) : (
                <div className="w-full h-full gradient-brand opacity-90" aria-hidden="true" />
              )}
              {visual.usarBannerGalaxiaPerfil && (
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
              <Avatar
                fotoUrl={perfil.fotoUrl}
                nomeOuUsuario={perfil.nomeUsuario}
                size="xl"
                skinOverride={visual.skinEfetiva}
                frameUrl={visual.avatarFrameUrl}
              />

              <h2 className="text-xl font-bold text-[var(--color-text)] mt-3">
                {perfil.nomeUsuario}
              </h2>

              <p className="text-sm text-[var(--color-text-muted)] max-w-md mt-2">
                {perfil.bio || 'Sem descrição pública.'}
              </p>

              <div className="grid grid-cols-2 gap-3 w-full max-w-sm mt-5">
                <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] p-3">
                  <p className="text-xs font-medium text-[var(--color-text-muted)] flex items-center justify-center gap-1">
                    <Trophy className="w-3.5 h-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                    Dracmas
                  </p>
                  <p className="text-lg font-bold tabular-nums text-[var(--color-text)] mt-0.5">
                    {perfil.posicaoDracmas ? `${perfil.posicaoDracmas}º` : '—'}
                  </p>
                </div>

                <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] p-3">
                  <p className="text-xs font-medium text-[var(--color-text-muted)] flex items-center justify-center gap-1">
                    <Trophy className="w-3.5 h-3.5 text-[var(--color-secondary)]" aria-hidden="true" />
                    Desempenho
                  </p>
                  <p className="text-lg font-bold tabular-nums text-[var(--color-text)] mt-0.5">
                    {perfil.posicaoDesempenho ? `${perfil.posicaoDesempenho}º` : '—'}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {perfil.badges && perfil.badges.length > 0 && (
            <section className="ebd-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-3 shadow-[var(--shadow-sm)]">
              <h3 className="text-lg font-semibold text-[var(--color-text)]">Badges</h3>
              <BadgesGrid badges={perfil.badges} />
            </section>
          )}
        </>
      ) : null}
    </div>
  );
}
