import React from 'react';
import { Bell, Calendar, LogIn, Menu, Moon, Sun } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { BrandLogo } from './BrandLogo';

interface TopBarProps {
  onAbrirMenuProfessor?: () => void;
}

export function TopBar({ onAbrirMenuProfessor }: TopBarProps) {
  const { usuario, naoLidas } = useAuth();
  const { tema, alternarTema, modoBloqueado, mensagemModoBloqueado } = useTheme();

  const ehProfessor = usuario?.perfil === 'PROFESSOR';
  const ehAluno = usuario?.perfil === 'ALUNO';

  const linksDesktop = ehAluno
    ? [
        { para: '/calendario', rotulo: 'Calendário' },
        { para: '/ranking', rotulo: 'Ranking' },
        { para: '/desempenho', rotulo: 'Desempenho' },
        { para: '/materiais', rotulo: 'Materiais' },
        { para: '/loja', rotulo: 'Loja' },
        { para: '/perfil', rotulo: 'Perfil' },
      ]
    : !ehProfessor
      ? [
          { para: '/calendario', rotulo: 'Calendário' },
          { para: '/ranking', rotulo: 'Ranking' },
          { para: '/materiais', rotulo: 'Materiais' },
          { para: '/loja', rotulo: 'Loja' },
        ]
      : [];

  const badgeTexto = naoLidas > 9 ? '9+' : naoLidas > 0 ? String(naoLidas) : null;

  return (
    <header className="ebd-header sticky top-0 z-20 bg-[var(--color-surface)] border-b border-[var(--color-border)] shadow-[var(--shadow-sm)]">
      {/* Faixa decorativa da marca (08_2 §1.1 / §2) */}
      <div className="ebd-header-beam h-1 w-full gradient-brand" aria-hidden="true" />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {ehProfessor && (
            <button
              type="button"
              onClick={onAbrirMenuProfessor}
              aria-label="Abrir menu"
              className="lg:hidden min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] cursor-pointer"
            >
              <Menu className="w-6 h-6" />
            </button>
          )}

          <Link
            to="/"
            className={`inline-flex items-center rounded-[var(--radius-md)] py-1 pr-2 ${
              ehProfessor ? 'lg:hidden' : ''
            }`}
          >
            <BrandLogo size="sm" />
          </Link>

          {ehProfessor && (
            <span className="hidden lg:inline-flex items-center text-sm font-semibold text-[var(--color-text-muted)]">
              Área do Professor
            </span>
          )}
        </div>

        {/* Navegação horizontal no PC (>= 1024px) para Aluno e Convidado */}
        {!ehProfessor && (
          <nav aria-label="Navegação principal" className="hidden lg:flex items-center gap-1">
            {linksDesktop.map((item) => (
              <NavLink
                key={item.para}
                to={item.para}
                className={({ isActive }) =>
                  `min-h-[44px] px-3.5 rounded-[var(--radius-md)] inline-flex items-center text-sm font-semibold transition-all whitespace-nowrap ${
                    isActive
                      ? 'ebd-nav-active bg-[var(--badge-primary-bg)] text-[var(--badge-primary-text)]'
                      : 'text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]'
                  }`
                }
              >
                {item.rotulo}
              </NavLink>
            ))}
          </nav>
        )}

        {/* Utilitários globais: Calendário (Professor), Sino (Caixa de entrada) e Claro/Escuro */}
        <div className="flex items-center gap-1.5 shrink-0">
          {ehProfessor && (
            <NavLink
              to="/calendario"
              aria-label="Calendário"
              title="Calendário"
              className={({ isActive }) =>
                `min-h-[44px] min-w-[44px] rounded-[var(--radius-md)] flex items-center justify-center transition-colors ${
                  isActive
                    ? 'bg-[var(--badge-primary-bg)] text-[var(--badge-primary-text)]'
                    : 'text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]'
                }`
              }
            >
              <Calendar className="w-5 h-5" />
            </NavLink>
          )}

          {usuario && (
            <NavLink
              to="/caixa"
              aria-label={
                naoLidas > 0
                  ? `Caixa de entrada (${naoLidas} não lidas)`
                  : 'Caixa de entrada'
              }
              title="Caixa de entrada"
              className={({ isActive }) =>
                `relative min-h-[44px] min-w-[44px] rounded-[var(--radius-md)] flex items-center justify-center transition-colors ${
                  isActive
                    ? 'bg-[var(--badge-primary-bg)] text-[var(--badge-primary-text)]'
                    : 'text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]'
                }`
              }
            >
              <Bell className="w-5 h-5" />
              {badgeTexto && (
                <span
                  aria-live="polite"
                  className="absolute top-1.5 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--color-error)] text-[var(--color-on-danger)] text-[10px] font-bold flex items-center justify-center tabular-nums leading-none"
                >
                  {badgeTexto}
                </span>
              )}
            </NavLink>
          )}

          <button
            type="button"
            onClick={alternarTema}
            disabled={modoBloqueado}
            aria-label={
              mensagemModoBloqueado ?? (tema === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro')
            }
            title={mensagemModoBloqueado ?? (tema === 'light' ? 'Tema escuro' : 'Tema claro')}
            className="disabled:opacity-60 disabled:cursor-not-allowed min-h-[44px] px-2.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            {tema === 'light' ? (
              <Moon className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {modoBloqueado ? (tema === 'dark' ? 'Só escuro' : 'Só claro') : tema === 'light' ? 'Escuro' : 'Claro'}
            </span>
          </button>

          {!usuario && (
            <Link
              to="/entrar"
              className="hidden lg:inline-flex min-h-[44px] px-3.5 rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-dark)] items-center gap-1.5 text-sm font-semibold whitespace-nowrap ml-1"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Entrar</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
