import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS, TEACHER_FAQ_ITEMS } from '../../../data/homeContent';

interface FAQProps {
  modo?: 'aluno' | 'professor';
}

export function FAQ({ modo = 'aluno' }: FAQProps) {
  const [aberta, setAberta] = useState<number | null>(0);
  const itens = modo === 'professor' ? TEACHER_FAQ_ITEMS : FAQ_ITEMS;

  return (
    <section
      id="faq"
      className="scroll-mt-20 bg-[var(--color-surface)] border-y border-[var(--color-border)] py-16 sm:py-20"
    >
      <div className="max-w-[920px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <p className="text-xs font-semibold text-[var(--color-secondary)]">Dúvidas comuns</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text)] [text-wrap:balance]">
            Perguntas frequentes
          </h2>
          <p className="text-sm sm:text-base text-[var(--color-text-muted)]">
            Respostas rápidas baseadas no funcionamento atual do EBD 2.0.
          </p>
        </div>

        <div className="divide-y divide-[var(--color-border)] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
          {itens.map((item, idx) => {
            const estaAberta = aberta === idx;
            return (
              <div key={item.pergunta}>
                <button
                  type="button"
                  aria-expanded={estaAberta}
                  onClick={() => setAberta(estaAberta ? null : idx)}
                  className="w-full text-left px-5 sm:px-6 py-4 flex items-center justify-between gap-4 hover:bg-[var(--color-bg)] transition-colors cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-semibold text-[var(--color-text)]">
                    {item.pergunta}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-[var(--color-text-muted)] shrink-0 transition-transform duration-200 ${
                      estaAberta ? 'rotate-180 text-[var(--color-secondary)]' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {estaAberta && (
                  <div className="px-5 sm:px-6 pb-5 pt-0.5 text-sm leading-relaxed text-[var(--color-text-muted)]">
                    {item.resposta}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
