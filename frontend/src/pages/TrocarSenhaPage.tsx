import React, { useState } from 'react';
import { KeyRound, Moon, Sun } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ErroApiException } from '../api/cliente';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Button } from '../components/ui/Button';
import { PasswordField } from '../components/ui/FormFields';
import { BannerAviso } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { formatarMensagemErro, TEXTOS_UX } from '../mensagens';

export function TrocarSenhaPage() {
  const { trocarSenha, sair } = useAuth();
  const { tema, alternarTema, modoBloqueado, mensagemModoBloqueado } = useTheme();
  const { mostrarToast } = useToast();
  const navigate = useNavigate();

  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!senhaAtual) {
      setErro('Informe sua senha atual ou temporária.');
      return;
    }
    if (novaSenha.length < 8 || novaSenha.length > 72 || novaSenha === senhaAtual) {
      setErro(TEXTOS_UX.novaSenhaRegra);
      return;
    }
    if (novaSenha !== confirmacao) {
      setErro('A confirmação de senha não confere.');
      return;
    }

    setEnviando(true);
    setErro(null);
    try {
      const me = await trocarSenha(senhaAtual, novaSenha);
      mostrarToast(TEXTOS_UX.sucessoSalvo, 'sucesso');
      navigate(me.perfil === 'PROFESSOR' ? '/painel' : '/calendario', { replace: true });
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErro(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)] flex flex-col">
      <div className="w-full max-w-[1280px] mx-auto px-4 pt-4 flex justify-end">
        <button
          type="button"
          onClick={alternarTema}
          disabled={modoBloqueado}
          aria-label={mensagemModoBloqueado ?? (tema === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro')}
          title={mensagemModoBloqueado ?? undefined}
          className="disabled:opacity-60 disabled:cursor-not-allowed min-h-[44px] px-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
        >
          {tema === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          <span>{tema === 'light' ? 'Escuro' : 'Claro'}</span>
        </button>
      </div>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-lg)] space-y-5">
          <div className="flex flex-col items-center text-center gap-2">
            <BrandLogo size="sm" />
            <h1 className="text-xl font-bold text-[var(--color-primary)]">
              Crie uma senha só sua para continuar
            </h1>
            <p className="text-xs text-[var(--color-text-muted)]">
              {TEXTOS_UX.novaSenhaRegra}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            {erro && <BannerAviso tipo="erro" titulo={erro} />}

            <PasswordField
              label="Senha atual (temporária)"
              autoComplete="current-password"
              value={senhaAtual}
              onChange={(e) => setSenhaAtual(e.target.value)}
              required
            />

            <PasswordField
              label="Nova senha"
              autoComplete="new-password"
              hint="De 8 a 72 caracteres, diferente da senha atual."
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              required
            />

            <PasswordField
              label="Confirmar nova senha"
              autoComplete="new-password"
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              required
            />

            <Button type="submit" loading={enviando} className="w-full">
              <KeyRound className="w-4 h-4" />
              Salvar nova senha
            </Button>

            <Button variant="ghost" size="sm" onClick={() => void sair()} className="w-full">
              Sair desta conta
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}
