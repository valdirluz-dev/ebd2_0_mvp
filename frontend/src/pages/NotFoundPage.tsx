import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, ShieldAlert } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { MENSAGENS } from '../mensagens';

export function NotFoundPage({ acessoNegado = false }: { acessoNegado?: boolean }) {
  const { usuario } = useAuth();
  const destino =
    usuario?.perfil === 'PROFESSOR' ? '/painel' : '/calendario';

  const Icone = acessoNegado ? ShieldAlert : Compass;

  return (
    <div className="py-16 flex flex-col items-center justify-center text-center px-4">
      <div className="w-16 h-16 rounded-full bg-[var(--color-surface-muted)] flex items-center justify-center text-[var(--color-primary)] mb-4">
        <Icone className="w-8 h-8" aria-hidden="true" />
      </div>
      <h1 className="text-2xl font-bold text-[var(--color-text)]">
        {acessoNegado ? MENSAGENS.SEM_PERMISSAO : 'Página não encontrada'}
      </h1>
      <p className="text-sm text-[var(--color-text-muted)] mt-2 max-w-md">
        {acessoNegado
          ? 'Seu perfil não possui permissão para visualizar este conteúdo.'
          : 'O endereço que você acessou não existe ou foi movido.'}
      </p>
      <Link to={destino} className="mt-5">
        <Button>Voltar ao início</Button>
      </Link>
    </div>
  );
}
