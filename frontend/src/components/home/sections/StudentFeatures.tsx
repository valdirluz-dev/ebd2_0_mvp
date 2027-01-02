import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { STUDENT_FEATURE_GROUPS } from '../../../data/homeContent';
import { DeviceMockup } from '../DeviceMockup';

export function StudentFeatures() {
  const [ativoId, setAtivoId] = useState(STUDENT_FEATURE_GROUPS[0].id);
  const [telaIndex, setTelaIndex] = useState(0);

  const grupoAtivo =
    STUDENT_FEATURE_GROUPS.find((g) => g.id === ativoId) ?? STUDENT_FEATURE_GROUPS[0];
  const telaAtiva = grupoAtivo.telas[telaIndex] ?? grupoAtivo.telas[0];

  function selecionarGrupo(id: string) {
    setAtivoId(id);
    setTelaIndex(0);
  }

  return (
    <section
      id="aluno"
      className="scroll-mt-20 bg-[var(--color-surface)] border-y border-[var(--color-border)] py-16 sm:py-20"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold text-[var(--color-secondary)]">Guia do aluno</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text)] [text-wrap:balance]">
            Conheça a Área do Aluno
          </h2>
          <p className="text-sm sm:text-base text-[var(--color-text-muted)]">
            Selecione cada bloco abaixo para ver a tela real do aplicativo no celular e entender o
            que você consegue consultar ou fazer.
          </p>
        </div>

        {/* Grade seletora + visualização real */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Lista numerada dos 6 blocos */}
          <div className="lg:col-span-5 flex flex-col gap-2" role="tablist" aria-label="Recursos da Área do Aluno">
            {STUDENT_FEATURE_GROUPS.map((grupo) => {
              const selecionado = grupo.id === grupoAtivo.id;
              return (
                <button
                  key={grupo.id}
                  type="button"
                  role="tab"
                  aria-selected={selecionado}
                  onClick={() => selecionarGrupo(grupo.id)}
                  className={`text-left rounded-[var(--radius-md)] border px-4 py-3.5 transition-colors cursor-pointer ${
                    selecionado
                      ? 'border-[var(--color-secondary)] bg-[var(--badge-success-bg)]/60'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-bg)]'
                  }`}
                >
                  <div className="flex items-baseline gap-3">
                    <span
                      className={`text-xs font-bold tabular-nums shrink-0 ${
                        selecionado
                          ? 'text-[var(--color-secondary)]'
                          : 'text-[var(--color-text-muted)]'
                      }`}
                    >
                      {grupo.numero}.
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--color-text)]">{grupo.titulo}</p>
                      <p className="text-xs text-[var(--color-text-muted)] mt-0.5 leading-relaxed">
                        {grupo.resumo}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Painel instrutivo com captura de tela real */}
          <motion.div
            key={grupoAtivo.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg)] p-6 sm:p-8"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-6 space-y-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[var(--color-text-muted)]">
                    Bloco {grupoAtivo.numero} de 06
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold text-[var(--color-text)]">
                    {grupoAtivo.titulo}
                  </h3>
                </div>

                <p className="text-sm leading-relaxed text-[var(--color-text-muted)]">
                  {grupoAtivo.explicacao}
                </p>

                <div className="space-y-2 pt-1">
                  <p className="text-xs font-semibold text-[var(--color-text)]">
                    O que você consegue fazer nesta tela:
                  </p>
                  <ul className="space-y-2 text-sm text-[var(--color-text)]">
                    {grupoAtivo.acoes.map((acao) => (
                      <li key={acao} className="flex items-start gap-2">
                        <Check
                          className="w-4 h-4 text-[var(--color-secondary)] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{acao}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {grupoAtivo.telas.length > 1 && (
                  <div className="pt-3 flex flex-wrap gap-2">
                    {grupoAtivo.telas.map((tela, idx) => (
                      <button
                        key={tela.src}
                        type="button"
                        onClick={() => setTelaIndex(idx)}
                        className={`min-h-[38px] px-3 rounded-[var(--radius-md)] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          idx === telaIndex
                            ? 'bg-[var(--color-secondary)] text-[var(--color-on-secondary)]'
                            : 'bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]'
                        }`}
                      >
                        {tela.titulo}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="md:col-span-6 space-y-2.5 text-center">
                <DeviceMockup preview={telaAtiva} compacto />
                <p className="text-xs text-[var(--color-text-muted)] max-w-[260px] mx-auto">
                  {telaAtiva.legenda}
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
