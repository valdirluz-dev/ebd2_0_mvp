import React, { useState } from 'react';
import { Eye, LogIn, Menu, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../../ui/BrandLogo';

type NavLinkItem =
  | { tipo: 'ancora'; href: string; rotulo: string }
  | { tipo: 'rota'; to: string; rotulo: string };

const ALUNO_NAV_LINKS: NavLinkItem[] = [
  { tipo: 'ancora', href: '#inicio', rotulo: 'Início' },
  { tipo: 'ancora', href: '#aluno', rotulo: 'Área do Aluno' },
  { tipo: 'rota', to: '/home/professor', rotulo: 'Área do Professor' },
  { tipo: 'ancora', href: '#como-funciona', rotulo: 'Funcionalidades' },
];

const PROFESSOR_NAV_LINKS: NavLinkItem[] = [
  { tipo: 'ancora', href: '#inicio', rotulo: 'Início' },
  { tipo: 'rota', to: '/home', rotulo: 'Área do Aluno' },
  { tipo: 'ancora', href: '#professor', rotulo: 'Área do Professor' },
  { tipo: 'ancora', href: '#como-funciona', rotulo: 'Funcionalidades' },
];

interface HomeHeaderProps {
  modo?: 'aluno' | 'professor';
}

export function HomeHeader({ modo = 'aluno' }: HomeHeaderProps) {
  const [menuAberto, setMenuAberto] = useState(false);
  const navLinks = modo === 'professor' ? PROFESSOR_NAV_LINKS : ALUNO_NAV_LINKS;

  return (
    <header className="sticky top-0 z-30 bg-[var(--color-surface)]/95 backdrop-blur-md border-b border-[var(--color-border)]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 lg:gap-4">
        {/* Zone 1: Brand mark */}
        <Link
          to={modo === 'professor' ? '/home/professor' : '/home'}
          onClick={() => setMenuAberto(false)}
          className="inline-flex items-center whitespace-nowrap shrink-0 rounded-[var(--radius-md)] py-1"
        >
          <BrandLogo size="sm" showText />
        </Link>

        {/* Zone 2: Single-line navigation links */}
        <nav aria-label="Navegação da página inicial" className="hidden lg:flex items-center gap-4 xl:gap-7">
          {navLinks.map((item) =>
            item.tipo === 'rota' ? (
              <Link
                key={item.rotulo}
                to={item.to}
                className="text-[13px] xl:text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-secondary)] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[var(--color-secondary)]"
              >
                {item.rotulo}
              </Link>
            ) : (
              <a
                key={item.rotulo}
                href={item.href}
                className="text-[13px] xl:text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-secondary)] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[var(--color-secondary)]"
              >
                {item.rotulo}
              </a>
            )
          )}
        </nav>

        {/* Zone 3: Visitor + primary login actions + mobile menu trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/calendario"
            className="hidden sm:inline-flex min-h-[42px] px-3 xl:px-3.5 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] transition-colors items-center gap-2 text-[13px] xl:text-sm font-semibold whitespace-nowrap shrink-0"
          >
            <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Entrar como visitante</span>
          </Link>

          <Link
            to="/entrar"
            className="hidden sm:inline-flex min-h-[42px] px-3 xl:px-4 rounded-[var(--radius-md)] bg-[var(--color-secondary)] text-[var(--color-on-secondary)] hover:opacity-90 transition-opacity items-center gap-2 text-[13px] xl:text-sm font-semibold whitespace-nowrap shrink-0"
          >
            <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Acessar sistema</span>
          </Link>

          <button
            type="button"
            onClick={() => setMenuAberto((v) => !v)}
            aria-expanded={menuAberto}
            aria-controls="menu-mobile-home"
            aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
            className="lg:hidden min-h-[44px] min-w-[44px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] flex items-center justify-center cursor-pointer"
          >
            {menuAberto ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Menu móvel */}
      {menuAberto && (
        <div
          id="menu-mobile-home"
          className="lg:hidden border-t border-[var(--color-border)] bg-[var(--color-surface)] px-4 pt-3 pb-4 shadow-[var(--shadow-md)]"
        >
          <nav aria-label="Menu móvel" className="flex flex-col gap-1">
            {navLinks.map((item) =>
              item.tipo === 'rota' ? (
                <Link
                  key={item.rotulo}
                  to={item.to}
                  onClick={() => setMenuAberto(false)}
                  className="min-h-[44px] px-3 rounded-[var(--radius-md)] flex items-center text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-bg)] hover:text-[var(--color-secondary)] transition-colors"
                >
                  {item.rotulo}
                </Link>
              ) : (
                <a
                  key={item.rotulo}
                  href={item.href}
                  onClick={() => setMenuAberto(false)}
                  className="min-h-[44px] px-3 rounded-[var(--radius-md)] flex items-center text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-bg)] hover:text-[var(--color-secondary)] transition-colors"
                >
                  {item.rotulo}
                </a>
              )
            )}
            <a
              href="#loja"
              onClick={() => setMenuAberto(false)}
              className="min-h-[44px] px-3 rounded-[var(--radius-md)] flex items-center text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-bg)] hover:text-[var(--color-secondary)] transition-colors"
            >
              Loja de recompensas
            </a>
            <a
              href="#faq"
              onClick={() => setMenuAberto(false)}
              className="min-h-[44px] px-3 rounded-[var(--radius-md)] flex items-center text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-bg)] hover:text-[var(--color-secondary)] transition-colors"
            >
              Perguntas frequentes
            </a>
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Link
                to="/calendario"
                onClick={() => setMenuAberto(false)}
                className="min-h-[44px] px-4 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] flex items-center justify-center gap-2 text-sm font-semibold"
              >
                <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Entrar como visitante</span>
              </Link>
              <Link
                to="/entrar"
                onClick={() => setMenuAberto(false)}
                className="min-h-[44px] px-4 rounded-[var(--radius-md)] bg-[var(--color-secondary)] text-[var(--color-on-secondary)] flex items-center justify-center gap-2 text-sm font-semibold"
              >
                <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Acessar sistema</span>
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
