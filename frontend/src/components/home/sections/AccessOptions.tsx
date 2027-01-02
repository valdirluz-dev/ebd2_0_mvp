import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, GraduationCap, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HOME_SCREENSHOTS } from '../../../data/homeContent';
import { DeviceMockup } from '../DeviceMockup';

const ALUNO_ITENS = [
  'Frequência, faltas e justificativas',
  'Calendário de aulas e eventos',
  'Saldo e histórico de dracmas',
  'Rankings e desempenho',
  'Catálogo da loja de recompensas',
  'Perfil, biografia e conquistas',
];

const PROFESSOR_ITENS = [
  'Lista, cadastro e ficha individual de alunos',
  'Lançamento de presença (P, F e FJ) e critérios',
  'Gestão de aulas, eventos e trimestres',
  'Análise e decisão de justificativas',
  'Lançamento de dracmas e catálogo da loja',
  'Painel de pendências, premiação e auditoria',
];

interface AccessOptionsProps {
  modo?: 'aluno' | 'professor';
}

export function AccessOptions({ modo = 'aluno' }: AccessOptionsProps) {
  const ehProfessor = modo === 'professor';

  return (
    <section id="areas" className="scroll-mt-20 bg-[var(--color-bg)] py-16 sm:py-20">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold text-[var(--color-secondary)]">
            {ehProfessor ? 'Ambiente do professor' : 'Ambiente do aluno'}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text)] [text-wrap:balance]">
            {ehProfessor
              ? 'Um ambiente pensado para a rotina do professor'
              : 'Um ambiente pensado para o dia a dia do aluno'}
          </h2>
          <p className="text-sm sm:text-base text-[var(--color-text-muted)]">
            {ehProfessor
              ? 'A tela de login é única. Após entrar com uma conta de professor, o sistema direciona automaticamente para o Painel.'
              : 'A tela de login é única. Após entrar com sua conta de aluno, o sistema direciona automaticamente para o Desempenho.'}
          </p>
        </div>

        <div className="w-full">
          {ehProfessor ? (
            <motion.article
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8 flex flex-col justify-between gap-6 shadow-[var(--shadow-sm)]"
            >
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <div className="w-11 h-11 rounded-[var(--radius-md)] bg-[var(--badge-primary-bg)] text-[var(--color-primary)] flex items-center justify-center">
                    <Users className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-[var(--color-text)] pt-2">
                    Área do Professor
                  </h3>
                  <p className="text-sm text-[var(--color-text-muted)]">
                    Ferramentas para acompanhar os alunos e organizar as atividades da EBD.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                  <ul className="md:col-span-5 space-y-2.5 text-sm text-[var(--color-text)]">
                    {PROFESSOR_ITENS.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span
                          className="mt-2 w-1.5 h-1.5 rounded-full bg-[var(--color-primary)] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="md:col-span-7">
                    <DeviceMockup preview={HOME_SCREENSHOTS.profLancarAula} />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--color-border)] flex flex-wrap items-center justify-between gap-3">
                <a
                  href="#professor"
                  className="text-sm font-semibold text-[var(--color-primary)] hover:underline whitespace-nowrap"
                >
                  Ver telas do professor
                </a>
                <Link
                  to="/entrar"
                  className="min-h-[44px] px-5 rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:opacity-90 transition-opacity inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap"
                >
                  <span>Acessar área do professor</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </motion.article>
          ) : (
            <motion.article
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8 flex flex-col justify-between gap-6 shadow-[var(--shadow-sm)]"
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="w-11 h-11 rounded-[var(--radius-md)] bg-[var(--badge-success-bg)] text-[var(--color-secondary)] flex items-center justify-center">
                      <GraduationCap className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-[var(--color-text)] pt-2">
                      Área do Aluno
                    </h3>
                    <p className="text-sm text-[var(--color-text-muted)]">
                      Seu espaço para acompanhar a caminhada na EBD.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center pt-1">
                  <ul className="sm:col-span-7 space-y-2.5 text-sm text-[var(--color-text)]">
                    {ALUNO_ITENS.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span
                          className="mt-2 w-1.5 h-1.5 rounded-full bg-[var(--color-secondary)] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="sm:col-span-5 max-w-[230px] mx-auto w-full">
                    <DeviceMockup preview={HOME_SCREENSHOTS.alunoDesempenho} compacto />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--color-border)] flex flex-wrap items-center justify-between gap-3">
                <a
                  href="#aluno"
                  className="text-sm font-semibold text-[var(--color-secondary)] hover:underline whitespace-nowrap"
                >
                  Ver telas do aluno
                </a>
                <Link
                  to="/entrar"
                  className="min-h-[44px] px-5 rounded-[var(--radius-md)] bg-[var(--color-secondary)] text-[var(--color-on-secondary)] hover:opacity-90 transition-opacity inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap"
                >
                  <span>Acessar área do aluno</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </motion.article>
          )}
        </div>
      </div>
    </section>
  );
}
