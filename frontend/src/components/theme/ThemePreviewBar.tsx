import React from 'react';
import { Eye, Moon, Palette, Sun, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

/**
 * Barra flutuante de pré-visualização ao vivo de um UI Kit.
 * Não altera posse nem ativa o tema no backend — apenas permite testar telas reais.
 */
export function ThemePreviewBar() {
  const { usuario } = useAuth();
  const {
    tema,
    alternarTema,
    modoBloqueado,
    mensagemModoBloqueado,
    emPreview,
    manifestoPreview,
    cancelarPreview,
  } = useTheme();
  const { pathname } = useLocation();

  if (!emPreview || !manifestoPreview) return null;

  const links = [
    { to: '/ranking', label: 'Ranking' },
    { to: '/loja', label: 'Loja' },
    { to: '/calendario', label: 'Agenda' },
    ...(usuario ? [{ to: '/perfil', label: 'Perfil' }] : [{ to: '/entrar', label: 'Login' }]),
  ];

  return (
    <div
      role="region"
      aria-label="Barra de pré-visualização de UI Kit"
      className="fixed bottom-20 lg:bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1.5rem)] max-w-4xl"
    >
      <div className="ebd-preview-bar rounded-[var(--radius-lg)] border border-[var(--color-primary)] bg-[var(--color-surface)]/95 backdrop-blur-md shadow-[var(--shadow-lg)] px-3.5 py-2 flex flex-wrap md:flex-nowrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <span
            className="w-8 h-8 rounded-[var(--radius-md)] flex items-center justify-center bg-[var(--badge-primary-bg)] text-[var(--badge-primary-text)] shrink-0"
            aria-hidden="true"
          >
            <Eye className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)] leading-none whitespace-nowrap">
              Pré-visualizando
            </p>
            <p className="text-sm font-semibold text-[var(--color-text)] truncate mt-0.5 max-w-[160px]">
              {manifestoPreview.nome}
            </p>
          </div>
        </div>

        <nav
          aria-label="Atalhos de pré-visualização"
          className="hidden md:flex items-center gap-1 whitespace-nowrap"
        >
          {links.map((item) => {
            const ativo = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`px-2.5 py-1.5 rounded-[var(--radius-md)] text-xs font-semibold transition-colors whitespace-nowrap ${
                  ativo
                    ? 'bg-[var(--badge-primary-bg)] text-[var(--badge-primary-text)]'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            to="/temas"
            className="px-2.5 py-1.5 rounded-[var(--radius-md)] text-xs font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] inline-flex items-center gap-1 whitespace-nowrap"
          >
            <Palette className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            UI Kits
          </Link>
        </nav>

        <div className="flex items-center gap-1.5 shrink-0 ml-auto md:ml-0">
          <button
            type="button"
            onClick={alternarTema}
            disabled={modoBloqueado}
            aria-label={
              mensagemModoBloqueado ??
              (tema === 'light' ? 'Ativar modo escuro na prévia' : 'Ativar modo claro na prévia')
            }
            title={mensagemModoBloqueado ?? (tema === 'light' ? 'Modo escuro' : 'Modo claro')}
            className="disabled:opacity-60 disabled:cursor-not-allowed min-h-[36px] min-w-[36px] flex items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text)] hover:border-[var(--color-primary)] transition-colors cursor-pointer"
          >
            {tema === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={cancelarPreview}
            className="min-h-[36px] px-3 rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-on-primary)] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[var(--color-primary-dark)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Sair da prévia
          </button>
        </div>
      </div>
    </div>
  );
}
