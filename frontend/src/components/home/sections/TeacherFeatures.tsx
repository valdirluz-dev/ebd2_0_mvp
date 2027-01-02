import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { TEACHER_FEATURE_GROUPS } from '../../../data/homeContent';
import { DeviceMockup } from '../DeviceMockup';

const ROTULO_CURTO_ABA: Record<string, string> = {
  'prof-alunos': 'Alunos',
  'prof-frequencia': 'Frequência',
  'prof-aulas': 'Calendário',
  'prof-justificativas': 'Justificativas',
  'prof-dracmas': 'Dracmas',
  'prof-geral': 'Visão geral',
};

export function TeacherFeatures() {
  const [ativoId, setAtivoId] = useState(TEACHER_FEATURE_GROUPS[0].id);
  const [telaIndex, setTelaIndex] = useState(0);

  const grupoAtivo =
    TEACHER_FEATURE_GROUPS.find((g) => g.id === ativoId) ?? TEACHER_FEATURE_GROUPS[0];
  const telaAtiva = grupoAtivo.telas[telaIndex] ?? grupoAtivo.telas[0];

  function selecionarGrupo(id: string) {
    setAtivoId(id);
    setTelaIndex(0);
  }

  return (
    <section id="professor" className="scroll-mt-20 bg-[var(--color-bg)] py-16 sm:py-20">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold text-[var(--color-secondary)]">Guia do professor</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text)] [text-wrap:balance]">
            Conheça a Área do Professor
          </h2>
          <p className="text-sm sm:text-base text-[var(--color-text-muted)]">
            Veja como organizar a turma, lançar aulas e acompanhar cada módulo. O sistema trabalha
            com dois perfis — Aluno e Professor — concentrando a gestão com o professor.
          </p>
        </div>

        {/* Barra de seleção horizontal */}
        <div
          role="tablist"
          aria-label="Recursos da Área do Professor"
          className="grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-nowrap gap-2"
        >
          {TEACHER_FEATURE_GROUPS.map((grupo) => {
            const selecionado = grupo.id === grupoAtivo.id;
            return (
              <button
                key={grupo.id}
                type="button"
                role="tab"
                aria-selected={selecionado}
                onClick={() => selecionarGrupo(grupo.id)}
                className={`min-h-[42px] px-4 rounded-[var(--radius-md)] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap lg:flex-1 ${
                  selecionado
                    ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                    : 'bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]'
                }`}
              >
                <span className="tabular-nums opacity-80 mr-1.5">{grupo.numero}.</span>
                {ROTULO_CURTO_ABA[grupo.id] ?? grupo.titulo}
              </button>
            );
          })}
        </div>

        {/* Área principal: captura real grande + explicação */}
        <motion.div
          key={grupoAtivo.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8 shadow-[var(--shadow-sm)]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <DeviceMockup preview={telaAtiva} />
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-xs text-[var(--color-text-muted)]">{telaAtiva.legenda}</p>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[var(--color-text-muted)]">
                  Grupo {grupoAtivo.numero} de 06
                </p>
                <h3 className="text-xl sm:text-2xl font-bold text-[var(--color-text)]">
                  {grupoAtivo.titulo}
                </h3>
                <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                  {grupoAtivo.explicacao}
                </p>
              </div>

              <ul className="space-y-2.5 text-sm text-[var(--color-text)]">
                {grupoAtivo.acoes.map((acao) => (
                  <li key={acao} className="flex items-start gap-2.5">
                    <Check
                      className="w-4 h-4 text-[var(--color-secondary)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{acao}</span>
                  </li>
                ))}
              </ul>

              {grupoAtivo.telas.length > 1 && (
                <div className="pt-3 border-t border-[var(--color-border)] space-y-2">
                  <p className="text-xs font-semibold text-[var(--color-text-muted)]">
                    Outras telas deste grupo:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {grupoAtivo.telas.map((tela, idx) => (
                      <button
                        key={tela.src}
                        type="button"
                        onClick={() => setTelaIndex(idx)}
                        className={`min-h-[38px] px-3 rounded-[var(--radius-md)] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          idx === telaIndex
                            ? 'bg-[var(--color-secondary)] text-[var(--color-on-secondary)]'
                            : 'bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]'
                        }`}
                      >
                        {tela.titulo}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
