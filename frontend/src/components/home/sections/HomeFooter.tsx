import React from 'react';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../../context/ThemeContext';
import { BrandLogo } from '../../ui/BrandLogo';

interface HomeFooterProps {
  modo?: 'aluno' | 'professor';
}

export function HomeFooter({ modo = 'aluno' }: HomeFooterProps) {
  const { tema, alternarTema, modoBloqueado, mensagemModoBloqueado } = useTheme();
  const ehProfessor = modo === 'professor';

  return (
    <>
      {/* Seção 9 — Chamada final */}
      <section className="bg-[var(--color-bg)] py-16 sm:py-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-[var(--radius-lg)] gradient-brand px-6 py-12 sm:px-12 sm:py-14 text-center space-y-6 shadow-[var(--shadow-md)]">
            <div className="max-w-xl mx-auto space-y-2.5">
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#F5F5F0] [text-wrap:balance]">
                {ehProfessor
                  ? 'Pronto para organizar sua turma?'
                  : 'Sua experiência na EBD começa aqui!'}
              </h2>
              <p className="text-sm sm:text-base text-[#D7E4EC]">
                {ehProfessor
                  ? 'Acesse o painel do professor e acompanhe aulas, alunos, dracmas e premiações.'
                  : 'Acesse sua conta e acompanhe tudo o que o EBD 2.0 oferece.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/entrar"
                className="w-full sm:w-auto min-h-[48px] px-6 rounded-[var(--radius-md)] bg-[#FFFFFF] text-[#003366] hover:bg-[#F5F5F0] transition-colors inline-flex items-center justify-center gap-2 text-sm font-bold whitespace-nowrap"
              >
                <span>{ehProfessor ? 'Entrar como professor' : 'Entrar como aluno'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
              <Link
                to={ehProfessor ? '/home' : '/home/professor'}
                className="w-full sm:w-auto min-h-[48px] px-6 rounded-[var(--radius-md)] border border-white/40 bg-white/10 text-[#F5F5F0] hover:bg-white/20 transition-colors inline-flex items-center justify-center gap-2 text-sm font-semibold whitespace-nowrap"
              >
                <span>{ehProfessor ? 'Ver Área do Aluno' : 'Ver Área do Professor'}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Seção 10 — Rodapé */}
      <footer className="bg-[var(--color-surface)] border-t border-[var(--color-border)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-5 space-y-3">
              <BrandLogo size="sm" />
              <p className="text-xs sm:text-sm text-[var(--color-text-muted)] max-w-sm leading-relaxed">
                Plataforma da Escola Bíblica Dominical para acompanhamento de presença, dracmas,
                desempenho, calendário e recompensas.
              </p>
            </div>

            <div className="md:col-span-4 space-y-2.5">
              <p className="text-xs font-bold text-[var(--color-text)]">Navegação</p>
              <nav aria-label="Links do rodapé" className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-[var(--color-text-muted)]">
                <a href="#inicio" className="hover:text-[var(--color-secondary)] transition-colors">
                  Início
                </a>
                <a href="#como-funciona" className="hover:text-[var(--color-secondary)] transition-colors">
                  Como funciona
                </a>
                {ehProfessor ? (
                  <Link to="/home" className="hover:text-[var(--color-secondary)] transition-colors">
                    Área do Aluno
                  </Link>
                ) : (
                  <a href="#aluno" className="hover:text-[var(--color-secondary)] transition-colors">
                    Área do Aluno
                  </a>
                )}
                <a href="#loja" className="hover:text-[var(--color-secondary)] transition-colors">
                  Loja
                </a>
                {ehProfessor ? (
                  <a href="#professor" className="hover:text-[var(--color-secondary)] transition-colors">
                    Área do Professor
                  </a>
                ) : (
                  <Link to="/home/professor" className="hover:text-[var(--color-secondary)] transition-colors">
                    Área do Professor
                  </Link>
                )}
                <a href="#faq" className="hover:text-[var(--color-secondary)] transition-colors">
                  Perguntas frequentes
                </a>
              </nav>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <p className="text-xs font-bold text-[var(--color-text)]">Acesso</p>
              <div className="flex flex-col items-start gap-2 text-sm text-[var(--color-text-muted)]">
                <Link to="/entrar" className="hover:text-[var(--color-secondary)] transition-colors">
                  Acesso do aluno
                </Link>
                <Link to="/entrar" className="hover:text-[var(--color-secondary)] transition-colors">
                  Acesso do professor
                </Link>
                <button
                  type="button"
                  onClick={alternarTema}
                  disabled={modoBloqueado}
                  aria-label={
                    mensagemModoBloqueado ?? (tema === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro')
                  }
                  title={mensagemModoBloqueado ?? undefined}
                  className="disabled:opacity-60 disabled:cursor-not-allowed mt-1 min-h-[38px] px-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                >
                  {tema === 'light' ? (
                    <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{tema === 'light' ? 'Tema escuro' : 'Tema claro'}</span>
                </button>
                {mensagemModoBloqueado && <p className="text-xs">{mensagemModoBloqueado}</p>}
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--color-text-muted)]">
            <p>© {new Date().getFullYear()} EBD 2.0 · IEADALPE. Todos os direitos reservados.</p>
            <p>Escola Bíblica Dominical</p>
          </div>
        </div>
      </footer>
    </>
  );
}
