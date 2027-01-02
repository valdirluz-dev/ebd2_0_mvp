import React, { useState } from 'react';
import { AlertTriangle, Loader2, LogIn, RefreshCw, ServerCrash, ShieldAlert, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiHealth, apiHealthReady } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { TEXTOS_UX } from '../../mensagens';
import { BrandLogo } from './BrandLogo';
import { Button } from './Button';
import { Dialog } from './Dialog';

export function AcordandoBanner() {
  const { acordandoSistema } = useAuth();
  if (!acordandoSistema) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="gradient-brand text-[#F5F5F0] px-4 py-2.5 text-sm font-medium flex items-center justify-center gap-2.5"
    >
      <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
      <span>{TEXTOS_UX.acordandoSistema}</span>
    </div>
  );
}

export function NavegadorAviso() {
  const [dispensado, setDispensado] = useState(false);

  const suportado =
    typeof window !== 'undefined' &&
    typeof fetch === 'function' &&
    typeof Intl !== 'undefined' &&
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('display', 'grid');

  if (suportado || dispensado) return null;

  return (
    <div
      role="status"
      className="bg-[var(--badge-warning-bg)] text-[var(--badge-warning-text)] border-b border-[var(--color-warning)] px-4 py-2.5 text-sm flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{TEXTOS_UX.navegadorNaoSuportado}</span>
      </div>
      <button
        type="button"
        onClick={() => setDispensado(true)}
        aria-label="Fechar aviso"
        className="min-h-[36px] min-w-[36px] flex items-center justify-center cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function SessaoExpiradaModal() {
  const { avisoSessao, limparAvisoSessao } = useAuth();
  const navigate = useNavigate();

  return (
    <Dialog
      open={Boolean(avisoSessao)}
      onOpenChange={(o) => !o && limparAvisoSessao()}
      title="Sessão encerrada"
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-[var(--color-text)]">{avisoSessao}</p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={limparAvisoSessao}>
            Continuar como convidado
          </Button>
          <Button
            onClick={() => {
              limparAvisoSessao();
              navigate('/entrar');
            }}
          >
            <LogIn className="w-4 h-4" />
            Entrar
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

export function ConvidadoRestritoModal() {
  const { modalConvidadoAberto, fecharModalConvidado } = useAuth();
  const navigate = useNavigate();

  return (
    <Dialog
      open={modalConvidadoAberto}
      onOpenChange={(o) => !o && fecharModalConvidado()}
      title="Acesso necessário"
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-[var(--color-text)]">{TEXTOS_UX.convidadoRestrito}</p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={fecharModalConvidado}>
            Voltar
          </Button>
          <Button
            onClick={() => {
              fecharModalConvidado();
              navigate('/entrar');
            }}
          >
            <LogIn className="w-4 h-4" />
            Entrar
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

export function SistemaIndisponivelTela() {
  const { limparIndisponivel } = useAuth();
  const [verificando, setVerificando] = useState(false);

  async function tentarDeNovo() {
    setVerificando(true);
    try {
      await apiHealth();
      await apiHealthReady().catch(() => undefined);
      limparIndisponivel();
    } catch {
      // Continua na tela de indisponível
    } finally {
      setVerificando(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--color-bg)] px-4 py-10 text-center">
      <div className="max-w-md w-full rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 flex flex-col items-center gap-4 shadow-[var(--shadow-md)]">
        <BrandLogo size="md" />
        <div className="w-14 h-14 rounded-full bg-[var(--badge-error-bg)] text-[var(--badge-error-text)] flex items-center justify-center">
          <ServerCrash className="w-7 h-7" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-[var(--color-text)]">Sistema temporariamente fora do ar</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          O sistema está fora do ar no momento. Tente de novo em alguns minutos.
        </p>
        <Button onClick={tentarDeNovo} loading={verificando} className="w-full">
          <RefreshCw className="w-4 h-4" />
          Tentar de novo
        </Button>
      </div>
    </div>
  );
}

export function SemPermissaoTela({ voltarPara = '/' }: { voltarPara?: string }) {
  const navigate = useNavigate();

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center max-w-md mx-auto my-8 flex flex-col items-center gap-4">
      <div className="w-14 h-14 rounded-full bg-[var(--badge-warning-bg)] text-[var(--badge-warning-text)] flex items-center justify-center">
        <ShieldAlert className="w-7 h-7" aria-hidden="true" />
      </div>
      <h1 className="text-xl font-bold text-[var(--color-text)]">Você não tem acesso a esta área.</h1>
      <p className="text-sm text-[var(--color-text-muted)]">
        Confira se entrou com a conta correta ou volte para a página inicial.
      </p>
      <Button variant="outline" onClick={() => navigate(voltarPara)}>
        Voltar ao início
      </Button>
    </div>
  );
}
