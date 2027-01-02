import React from 'react';
import { motion } from 'motion/react';
import { ArrowDownRight, ArrowRight, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HOME_SCREENSHOTS } from '../../../data/homeContent';
import { DeviceMockup } from '../DeviceMockup';

interface HomeHeroProps {
  modo?: 'aluno' | 'professor';
}

export function HomeHero({ modo = 'aluno' }: HomeHeroProps) {
  const ehProfessor = modo === 'professor';

  return (
    <section
      id="inicio"
      className="scroll-mt-20 bg-[var(--color-surface)] border-b border-[var(--color-border)] overflow-x-clip"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Coluna de texto */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 space-y-6"
          >
            <p className="text-xs font-semibold tracking-wide text-[var(--color-secondary)]">
              {ehProfessor
                ? 'Escola Bíblica Dominical · Área do Professor'
                : 'Escola Bíblica Dominical · Guia prático da plataforma'}
            </p>

            <h1 className="text-[clamp(2.1rem,3.8vw,3.35rem)] font-bold leading-[1.08] tracking-tight text-[var(--color-text)] [text-wrap:balance]">
              {ehProfessor
                ? 'Gestão completa da EBD, em um só lugar.'
                : 'Tudo o que acontece na EBD, em um só lugar.'}
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-[var(--color-text-muted)] max-w-[52ch]">
              {ehProfessor
                ? 'Organize alunos, lance aulas e critérios, acompanhe justificativas, dracmas e premiações. Tudo reunido para tornar a rotina da Escola Bíblica Dominical mais simples e precisa.'
                : 'Acompanhe sua participação, conquistas, aulas e recompensas. Um ambiente pensado para aproximar alunos e professores e tornar a experiência na Escola Bíblica Dominical ainda mais organizada e interativa.'}
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 pt-1">
              {ehProfessor ? (
                <>
                  <a
                    href="#professor"
                    className="min-h-[46px] px-4 rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-2 text-sm font-semibold whitespace-nowrap"
                  >
                    <span>Explorar recursos do professor</span>
                    <ArrowDownRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>

                  <Link
                    to="/home"
                    className="min-h-[46px] px-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-bg)] transition-colors inline-flex items-center justify-center gap-2 text-sm font-semibold whitespace-nowrap"
                  >
                    <span>Conhecer a Área do Aluno</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </Link>
                </>
              ) : (
                <>
                  <a
                    href="#aluno"
                    className="min-h-[46px] px-4 rounded-[var(--radius-md)] bg-[var(--color-secondary)] text-[var(--color-on-secondary)] hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-2 text-sm font-semibold whitespace-nowrap"
                  >
                    <span>Conhecer a Área do Aluno</span>
                    <ArrowDownRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>

                  <Link
                    to="/home/professor"
                    className="min-h-[46px] px-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-bg)] transition-colors inline-flex items-center justify-center text-sm font-semibold whitespace-nowrap"
                  >
                    Conhecer a Área do Professor
                  </Link>

                  <Link
                    to="/calendario"
                    className="min-h-[46px] px-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-bg)] transition-colors inline-flex items-center justify-center gap-2 text-sm font-semibold whitespace-nowrap"
                  >
                    <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Entrar como visitante</span>
                  </Link>
                </>
              )}
            </div>

            <div className="pt-4 border-t border-[var(--color-border)] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[var(--color-text-muted)]">
              {ehProfessor ? (
                <>
                  <span>Alunos e visitantes</span>
                  <span aria-hidden="true">·</span>
                  <span>Lançamento de aulas</span>
                  <span aria-hidden="true">·</span>
                  <span>Premiação e auditoria</span>
                </>
              ) : (
                <>
                  <span>Frequência e critérios</span>
                  <span aria-hidden="true">·</span>
                  <span>Dracmas e rankings</span>
                  <span aria-hidden="true">·</span>
                  <span>Calendário e loja</span>
                </>
              )}
            </div>
          </motion.div>

          {/* Composição visual com telas reais separadas por perfil */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 relative pb-8 sm:pb-12"
          >
            {ehProfessor ? (
              <>
                <div className="lg:pl-6 lg:pr-4">
                  <DeviceMockup preview={HOME_SCREENSHOTS.profPainel} prioridade />
                </div>
                <div className="hidden sm:block absolute right-0 -bottom-2 w-[300px] lg:w-[340px]">
                  <DeviceMockup preview={HOME_SCREENSHOTS.profLancarAula} />
                </div>
                <div className="mt-4 sm:hidden">
                  <DeviceMockup preview={HOME_SCREENSHOTS.profLancarAula} />
                </div>
              </>
            ) : (
              <>
                {/* Desktop / tablet: 3 telas reais do aluno sem sobrepor texto */}
                <div className="hidden sm:flex items-end justify-center gap-4 lg:gap-5 px-2">
                  <div className="w-[180px] lg:w-[198px] mb-5 shrink-0">
                    <DeviceMockup preview={HOME_SCREENSHOTS.alunoCalendario} compacto />
                  </div>
                  <div className="w-[215px] lg:w-[242px] shrink-0">
                    <DeviceMockup preview={HOME_SCREENSHOTS.alunoDesempenho} compacto prioridade />
                  </div>
                  <div className="w-[180px] lg:w-[198px] mb-5 shrink-0">
                    <DeviceMockup preview={HOME_SCREENSHOTS.alunoRanking} compacto prioridade />
                  </div>
                </div>

                {/* Versão mobile compacta */}
                <div className="grid grid-cols-2 gap-3 sm:hidden">
                  <DeviceMockup preview={HOME_SCREENSHOTS.alunoDesempenho} compacto prioridade />
                  <DeviceMockup preview={HOME_SCREENSHOTS.alunoRanking} compacto prioridade />
                </div>
              </>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
