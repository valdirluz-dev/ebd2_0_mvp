import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';
import { Link } from 'react-router-dom';

type TipoToast = 'sucesso' | 'erro' | 'aviso';

export interface AcaoToast {
  rotulo: string;
  para?: string;
  aoClicar?: () => void;
}

interface ToastItem {
  id: number;
  tipo: TipoToast;
  mensagem: string;
  acao?: AcaoToast;
}

interface ToastContextValor {
  mostrarToast: (mensagem: string, tipo?: TipoToast, acao?: AcaoToast) => void;
}

const ToastContext = createContext<ToastContextValor | null>(null);

let proximoId = 1;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const remover = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const mostrarToast = useCallback(
    (mensagem: string, tipo: TipoToast = 'sucesso', acao?: AcaoToast) => {
      const id = proximoId++;
      setToasts((prev) => [...prev.slice(-3), { id, tipo, mensagem, acao }]);
      if (!acao) {
        window.setTimeout(() => remover(id), 5000);
      }
    },
    [remover]
  );

  return (
    <ToastContext.Provider value={{ mostrarToast }}>
      {children}
      <div
        className="fixed bottom-20 lg:bottom-auto lg:top-20 right-4 left-4 lg:left-auto lg:w-[400px] z-[70] flex flex-col gap-2 pointer-events-none"
      >
        {toasts.map((t) => {
          const Icone =
            t.tipo === 'sucesso' ? CheckCircle2 : t.tipo === 'erro' ? AlertTriangle : Info;
          const corBorda =
            t.tipo === 'sucesso'
              ? 'border-[var(--color-success)] text-[var(--color-success)]'
              : t.tipo === 'erro'
                ? 'border-[var(--color-error)] text-[var(--color-error)]'
                : 'border-[var(--color-warning)] text-[var(--color-warning)]';

          return (
            <div
              key={t.id}
              role="status"
              aria-live={t.tipo === 'erro' ? 'assertive' : 'polite'}
              className={`pointer-events-auto flex items-start gap-3 rounded-[var(--radius-md)] border bg-[var(--color-surface)] p-3.5 shadow-[var(--shadow-md)] ${corBorda}`}
            >
              <Icone className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[var(--color-text)] leading-snug">
                  {t.mensagem}
                </p>
                {t.acao && (
                  <div className="mt-1.5">
                    {t.acao.para ? (
                      <Link
                        to={t.acao.para}
                        onClick={() => remover(t.id)}
                        className="text-xs font-bold text-[var(--color-primary)] underline hover:opacity-80"
                      >
                        {t.acao.rotulo}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          t.acao?.aoClicar?.();
                          remover(t.id);
                        }}
                        className="text-xs font-bold text-[var(--color-primary)] underline hover:opacity-80 cursor-pointer"
                      >
                        {t.acao.rotulo}
                      </button>
                    )}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => remover(t.id)}
                aria-label="Fechar aviso"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValor {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast deve ser usado dentro de ToastProvider');
  return ctx;
}
