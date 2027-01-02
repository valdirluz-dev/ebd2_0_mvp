import React, { useCallback, useEffect, useState } from 'react';
import { SearchX, ShieldCheck } from 'lucide-react';
import { ErroApiException } from '../api/cliente';
import { apiListarAuditoria } from '../api/endpoints';
import type { AuditoriaItem, Pagina } from '../api/tipos';
import { Button } from '../components/ui/Button';
import { TextField } from '../components/ui/FormFields';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { formatarMensagemErro } from '../mensagens';
import { formatarDataHoraRecife } from '../utils/formatters';

export function AuditoriaPage() {
  const [de, setDe] = useState('');
  const [ate, setAte] = useState('');
  const [entidade, setEntidade] = useState('');
  const [pagina, setPagina] = useState(0);
  const [dados, setDados] = useState<Pagina<AuditoriaItem> | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const res = await apiListarAuditoria({
        de: de || undefined,
        ate: ate || undefined,
        entidade: entidade.trim() || undefined,
        page: pagina,
        size: 20,
      });
      setDados(res);
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErro(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setCarregando(false);
    }
  }, [de, ate, entidade, pagina]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader titulo="Auditoria" subtitulo="Registro imutável de ações realizadas no sistema" />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
        <TextField
          label="De"
          type="date"
          value={de}
          onChange={(e) => {
            setDe(e.target.value);
            setPagina(0);
          }}
        />
        <TextField
          label="Até"
          type="date"
          value={ate}
          onChange={(e) => {
            setAte(e.target.value);
            setPagina(0);
          }}
        />
        <TextField
          label="Entidade (opcional)"
          value={entidade}
          onChange={(e) => {
            setEntidade(e.target.value);
            setPagina(0);
          }}
          placeholder="ex: ALUNO, AULA, DRACMA, PEDIDO"
        />
      </div>

      {carregando ? (
        <SkeletonLista quantidade={5} />
      ) : erro || !dados ? (
        <ErrorState
          mensagem={erro ?? formatarMensagemErro('ERRO_INTERNO')}
          aoTentarNovamente={carregar}
        />
      ) : dados.content.length === 0 ? (
        (() => {
          const temFiltro = Boolean(de || ate || entidade.trim());
          return (
            <EmptyState
              icone={temFiltro ? SearchX : ShieldCheck}
              titulo={
                temFiltro
                  ? 'Nenhum registro para os filtros aplicados'
                  : 'Nenhum registro de auditoria ainda'
              }
              descricao={
                temFiltro
                  ? 'Tente ampliar o período ou limpar o filtro de entidade.'
                  : 'As ações administrativas realizadas no sistema ficarão registradas aqui.'
              }
              acao={
                temFiltro ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setDe('');
                      setAte('');
                      setEntidade('');
                      setPagina(0);
                    }}
                  >
                    Limpar filtros
                  </Button>
                ) : undefined
              }
            />
          );
        })()
      ) : (
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-x-auto shadow-[var(--shadow-sm)]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-muted)]/60 text-xs font-semibold text-[var(--color-text-muted)]">
                <th className="py-3 px-4">Quando</th>
                <th className="py-3 px-4">Responsável</th>
                <th className="py-3 px-4">Ação</th>
                <th className="py-3 px-4">Entidade</th>
              </tr>
            </thead>
            <tbody>
              {dados.content.map((item) => (
                <tr key={item.id} className="border-b border-[var(--color-border)] last:border-b-0">
                  <td className="py-3 px-4 text-xs tabular-nums text-[var(--color-text-muted)] whitespace-nowrap">
                    {formatarDataHoraRecife(item.createdAt)}
                  </td>
                  <td className="py-3 px-4 text-sm font-medium">
                    {item.ator ? `@${item.ator.nomeUsuario}` : 'Sistema'}
                  </td>
                  <td className="py-3 px-4 text-sm font-semibold">{item.acao}</td>
                  <td className="py-3 px-4 text-sm text-[var(--color-text-muted)]">
                    {item.entidade}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {dados.totalPages > 1 && (
            <div className="flex items-center justify-between p-4 border-t border-[var(--color-border)]">
              <Button
                size="sm"
                variant="outline"
                disabled={pagina === 0}
                onClick={() => setPagina((p) => Math.max(0, p - 1))}
              >
                Anterior
              </Button>
              <span className="text-xs text-[var(--color-text-muted)] tabular-nums">
                Página {dados.page + 1} de {dados.totalPages}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={Boolean(dados.last)}
                onClick={() => setPagina((p) => p + 1)}
              >
                Próxima
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
