import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Info, Package, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HOME_SCREENSHOTS } from '../../../data/homeContent';
import { DeviceMockup } from '../DeviceMockup';

interface RewardsStoreProps {
  modo?: 'aluno' | 'professor';
}

export function RewardsStore({ modo = 'aluno' }: RewardsStoreProps) {
  const ehProfessor = modo === 'professor';
  const [abaProf, setAbaProf] = useState<'produtos' | 'pedidos'>('produtos');

  return (
    <section id="loja" className="scroll-mt-20 bg-[var(--color-bg)] py-16 sm:py-20">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Coluna explicativa */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--color-secondary)]">
                Loja e recompensas
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text)] [text-wrap:balance]">
                {ehProfessor
                  ? 'Gerencie o catálogo e os pedidos da loja'
                  : 'Transforme participação em recompensas'}
              </h2>
              <p className="text-sm sm:text-base text-[var(--color-text-muted)] leading-relaxed">
                {ehProfessor
                  ? 'Cadastre produtos físicos e fundos digitais com seus valores em dracmas e acompanhe os pedidos dos alunos.'
                  : 'A loja reúne itens físicos e fundos digitais disponíveis na EBD, com os respectivos valores em dracmas exibidos junto do seu saldo.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-1.5">
                <Package className="w-5 h-5 text-[var(--color-secondary)]" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[var(--color-text)]">Produtos físicos</h3>
                <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
                  Bíblias, cadernos, camisetas e outros itens reais cadastrados no catálogo da EBD.
                </p>
              </div>
              <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-1.5">
                <Sparkles className="w-5 h-5 text-[var(--color-primary)]" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[var(--color-text)]">Produtos digitais</h3>
                <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
                  Fundos de perfil exclusivos exibidos no catálogo com limite de 1 unidade por aluno.
                </p>
              </div>
            </div>

            <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex items-start gap-3">
              <Info className="w-4 h-4 text-[var(--color-secondary)] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
                <strong className="text-[var(--color-text)]">Fluxo integrado:</strong> o catálogo de
                produtos, o saldo do aluno, a criação de pedidos, o cancelamento com estorno e o
                controle de entrega funcionam diretamente com o servidor.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/loja"
                className="min-h-[44px] px-5 rounded-[var(--radius-md)] bg-[var(--color-secondary)] text-[var(--color-on-secondary)] hover:opacity-90 transition-opacity inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap"
              >
                <span>Ver catálogo público</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
              <Link
                to="/entrar"
                className="min-h-[44px] px-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] inline-flex items-center text-sm font-semibold whitespace-nowrap"
              >
                {ehProfessor ? 'Entrar para gerenciar' : 'Entrar para consultar saldo'}
              </Link>
            </div>
          </div>

          {/* Capturas reais separadas por perfil */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-4"
          >
            {ehProfessor ? (
              <>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAbaProf('produtos')}
                    className={`min-h-[36px] px-3 rounded-[var(--radius-md)] text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                      abaProf === 'produtos'
                        ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                        : 'bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]'
                    }`}
                  >
                    Gestão de produtos
                  </button>
                  <button
                    type="button"
                    onClick={() => setAbaProf('pedidos')}
                    className={`min-h-[36px] px-3 rounded-[var(--radius-md)] text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                      abaProf === 'pedidos'
                        ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                        : 'bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]'
                    }`}
                  >
                    Pedidos
                  </button>
                </div>

                <div className="space-y-2">
                  <DeviceMockup
                    preview={
                      abaProf === 'produtos'
                        ? HOME_SCREENSHOTS.profProdutos
                        : HOME_SCREENSHOTS.profPedidos
                    }
                  />
                  <p className="text-xs text-[var(--color-text-muted)] text-center">
                    {abaProf === 'produtos'
                      ? 'Visão do professor: cadastro e edição de produtos físicos e digitais.'
                      : 'Acompanhamento de pedidos consolidados por aluno e produto.'}
                  </p>
                </div>
              </>
            ) : (
              <div className="flex justify-center">
                <div className="w-[260px] sm:w-[290px]">
                  <DeviceMockup preview={HOME_SCREENSHOTS.alunoLoja} compacto />
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
