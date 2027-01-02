import React from 'react';
import { BarChart3, BookOpen, Calendar, Home, LineChart, LogIn, Settings } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function BottomNav() {
  const { usuario } = useAuth();

  if (usuario?.perfil === 'PROFESSOR') {
    return null;
  }

  const abas = usuario
    ? [
        { para: '/calendario', rotulo: 'Calendário', icone: Calendar },
        { para: '/ranking', rotulo: 'Ranking', icone: BarChart3 },
        { para: '/desempenho', rotulo: 'Desempenho', icone: LineChart },
        { para: '/materiais', rotulo: 'Materiais', icone: BookOpen },
        { para: '/loja', rotulo: 'Loja', icone: Home },
        { para: '/perfil', rotulo: 'Perfil', icone: Settings },
      ]
    : [
        { para: '/calendario', rotulo: 'Calendário', icone: Calendar },
        { para: '/ranking', rotulo: 'Ranking', icone: BarChart3 },
        { para: '/materiais', rotulo: 'Materiais', icone: BookOpen },
        { para: '/loja', rotulo: 'Loja', icone: Home },
        { para: '/entrar', rotulo: 'Entrar', icone: LogIn },
      ];

  const compacto = abas.length >= 6;

  return (
    <nav
      aria-label="Barra inferior"
      className="ebd-nav-bottom lg:hidden fixed bottom-0 inset-x-0 z-20 border-t border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-md)] pb-safe"
    >
      <div className="h-16 grid" style={{ gridTemplateColumns: `repeat(${abas.length}, minmax(0, 1fr))` }}>
        {abas.map((aba) => {
          const Icone = aba.icone;
          return (
            <NavLink
              key={aba.para}
              to={aba.para}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-1 min-h-[44px] ${
                  compacto ? 'px-0.5' : 'px-1'
                } transition-colors ${
                  isActive
                    ? 'text-[var(--color-primary)] font-bold'
                    : 'text-[var(--color-text-muted)] font-medium hover:text-[var(--color-text)]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 inset-x-2 h-[3px] rounded-b bg-[var(--color-primary)]"
                    />
                  )}
                  <span
                    className={`flex items-center justify-center rounded-full transition-all ${
                      isActive ? 'ebd-nav-active px-2.5 py-0.5' : ''
                    }`}
                  >
                    <Icone className="w-5 h-5 shrink-0" aria-hidden="true" />
                  </span>
                  <span
                    className={`${
                      compacto ? 'text-[10px]' : 'text-[11px] sm:text-[12px]'
                    } leading-none truncate max-w-full`}
                  >
                    {aba.rotulo}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
