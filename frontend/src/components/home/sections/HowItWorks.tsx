import React from 'react';
import { motion } from 'motion/react';
import {
  Calendar,
  ClipboardCheck,
  Coins,
  FileCheck2,
  LogIn,
  ShoppingBag,
  Trophy,
  UserCircle2,
  BookOpen,
} from 'lucide-react';
import { STUDENT_FLOW_STEPS, TEACHER_FLOW_STEPS, type FlowStep } from '../../../data/homeContent';

function iconePasso(icone: FlowStep['icone']) {
  switch (icone) {
    case 'login':
      return LogIn;
    case 'perfil':
      return UserCircle2;
    case 'aula':
      return BookOpen;
    case 'dracma':
      return Coins;
    case 'loja':
      return ShoppingBag;
    case 'calendario':
      return Calendar;
    case 'checagem':
      return ClipboardCheck;
    case 'justificativa':
      return FileCheck2;
    case 'premiacao':
      return Trophy;
  }
}

interface HowItWorksProps {
  modo?: 'aluno' | 'professor';
}

export function HowItWorks({ modo = 'aluno' }: HowItWorksProps) {
  const passos = modo === 'professor' ? TEACHER_FLOW_STEPS : STUDENT_FLOW_STEPS;

  return (
    <section
      id="como-funciona"
      className="scroll-mt-20 bg-[var(--color-surface)] border-y border-[var(--color-border)] py-16 sm:py-20"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold text-[var(--color-secondary)]">Passo a passo</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text)] [text-wrap:balance]">
            {modo === 'professor'
              ? 'Como funciona a rotina do professor'
              : 'Como funciona o sistema no dia a dia'}
          </h2>
          <p className="text-sm sm:text-base text-[var(--color-text-muted)]">
            {modo === 'professor'
              ? 'Entenda em cinco etapas simples o acompanhamento da turma no EBD 2.0.'
              : 'Entenda em cinco etapas simples a rotina do aluno no EBD 2.0.'}
          </p>
        </div>

        <motion.ol
          key={modo}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 lg:gap-4"
        >
          {passos.map((passo, idx) => {
            const Icone = iconePasso(passo.icone);
            return (
              <li key={passo.numero} className="relative flex flex-col gap-3">
                {/* Linha conectora no desktop */}
                {idx < passos.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="hidden lg:block absolute top-6 left-[calc(50%+28px)] right-[calc(-50%+20px)] h-px bg-[var(--color-border)]"
                  />
                )}

                <div className="flex items-center lg:flex-col lg:items-start gap-3">
                  <div className="relative z-10 w-12 h-12 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] flex items-center justify-center text-[var(--color-secondary)] shrink-0">
                    <Icone className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-bold tabular-nums text-[var(--color-text-muted)]">
                    Passo {passo.numero}
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-base font-bold text-[var(--color-text)]">{passo.titulo}</h3>
                  <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                    {passo.descricao}
                  </p>
                </div>
              </li>
            );
          })}
        </motion.ol>
      </div>
    </section>
  );
}
