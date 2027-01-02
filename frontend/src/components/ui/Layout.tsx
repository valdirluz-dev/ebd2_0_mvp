import React, { useCallback, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { GalaxyBackdrop } from '../theme/GalaxyArtwork';
import { BirthdayModal } from './BirthdayModal';
import { BottomNav } from './BottomNav';
import {
  AcordandoBanner,
  ConvidadoRestritoModal,
  NavegadorAviso,
  SessaoExpiradaModal,
  SistemaIndisponivelTela,
} from './GlobalStates';
import { SideMenu } from './SideMenu';
import { TopBar } from './TopBar';

export function Layout({ children }: { children: React.ReactNode }) {
  const { usuario, sistemaIndisponivel, aniversarioModal, fecharAniversarioModal } = useAuth();
  const { tema, obterAssetTema, manifestoEfetivo, emPreview } = useTheme();
  const { pathname } = useLocation();
  const [menuProfessorAberto, setMenuProfessorAberto] = useState(false);

  const ehProfessor = usuario?.perfil === 'PROFESSOR';
  const ehCalendario = pathname === '/calendario';
  const ehMateriais = pathname === '/materiais' || pathname.startsWith('/materiais/');
  const wallpaperUrl = obterAssetTema('wallpaper');
  const usarGalaxiaProcedural = !wallpaperUrl && manifestoEfetivo.skin === 'galaxy';
  const temFundoEspecial = Boolean(wallpaperUrl || usarGalaxiaProcedural);

  const abrirMenu = useCallback(() => setMenuProfessorAberto(true), []);
  const fecharMenu = useCallback(() => setMenuProfessorAberto(false), []);

  if (sistemaIndisponivel) {
    return <SistemaIndisponivelTela />;
  }

  return (
    <div
      className={`relative min-h-screen flex flex-col transition-colors duration-150 ${
        ehCalendario
          ? `cal-scope ${temFundoEspecial ? 'bg-transparent' : 'bg-[var(--cal-bg)]'} text-[var(--cal-text)]`
          : `${temFundoEspecial ? 'bg-transparent' : 'bg-[var(--color-bg)]'} text-[var(--color-text)]`
      }`}
    >
      {usarGalaxiaProcedural && <GalaxyBackdrop tema={tema} />}

      {wallpaperUrl && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
        >
          <img
            src={wallpaperUrl}
            alt=""
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover ${
              tema === 'dark' ? 'opacity-45' : 'opacity-[0.12]'
            }`}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                tema === 'dark'
                  ? 'linear-gradient(180deg, rgba(8,5,18,0.68) 0%, rgba(8,5,18,0.88) 100%)'
                  : 'linear-gradient(180deg, rgba(244,241,252,0.88) 0%, rgba(244,241,252,0.96) 100%)',
            }}
          />
        </div>
      )}

      <a
        href="#conteudo-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[var(--radius-md)] focus:bg-[var(--color-primary)] focus:text-[var(--color-on-primary)] focus:px-4 focus:py-2 focus:font-semibold"
      >
        Pular para o conteúdo
      </a>

      <SideMenu abertoMobile={menuProfessorAberto} onFecharMobile={fecharMenu} />

      <div className={`relative z-10 flex-1 flex flex-col min-w-0 ${ehProfessor ? 'lg:pl-64' : ''}`}>
        <AcordandoBanner />
        <NavegadorAviso />
        <TopBar onAbrirMenuProfessor={abrirMenu} />

        <main
          id="conteudo-principal"
          data-route-scope={ehMateriais ? 'materiais' : undefined}
          className={`flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 ${
            ehCalendario ? 'max-w-[1380px]' : 'max-w-[1280px]'
          } ${ehProfessor ? (emPreview ? 'pb-28 lg:pb-24' : 'pb-10') : emPreview ? 'pb-40 lg:pb-24' : 'pb-24 lg:pb-10'}`}
        >
          {children}
        </main>
      </div>

      <BottomNav />

      <SessaoExpiradaModal />
      <ConvidadoRestritoModal />
      <BirthdayModal
        dados={aniversarioModal}
        nomeUsuario={usuario?.nomeUsuario ?? ''}
        onClose={fecharAniversarioModal}
      />
    </div>
  );
}
