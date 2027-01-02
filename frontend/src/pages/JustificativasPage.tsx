import React, { useCallback, useEffect, useState } from 'react';
import { Check, FileCheck2, X } from 'lucide-react';
import { ErroApiException } from '../api/cliente';
import {
  apiAceitarJustificativa,
  apiListarJustificativas,
  apiRejeitarJustificativa,
} from '../api/endpoints';
import type { JustificativaItem, Pagina } from '../api/tipos';
import { Button } from '../components/ui/Button';
import { Chips } from '../components/ui/Chips';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useToast } from '../components/ui/Toast';
import { formatarMensagemErro } from '../mensagens';
import { formatarDataCalendario, formatarDataHoraRecife } from '../utils/formatters';

export function JustificativasPage() {
  const { mostrarToast } = useToast();
  const [statusFiltro, setStatusFiltro] = useState('PENDENTE');
  const [pagina, setPagina] = useState(0);
  const [dados, setDados] = useState<Pagina<JustificativaItem> | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupadoId, setOcupadoId] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const res = await apiListarJustificativas({
        status: statusFiltro,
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
  }, [statusFiltro, pagina]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function aoDecidir(id: string, acao: 'ACEITAR' | 'REJEITAR') {
    setOcupadoId(id);
    try {
      if (acao === 'ACEITAR') {
        await apiAceitarJustificativa(id);
        mostrarToast('Justificativa aceita. Falta alterada para FJ.', 'sucesso');
      } else {
        await apiRejeitarJustificativa(id);
        mostrarToast('Justificativa rejeitada.', 'sucesso');
      }
      await carregar();
    } catch (err) {
      if (err instanceof ErroApiException) {
        mostrarToast(formatarMensagemErro(err.codigo, err.detalhes, err.message), 'erro');
        if (err.codigo === 'JUSTIFICATIVA_JA_DECIDIDA') {
          await carregar();
        }
      } else {
        mostrarToast(formatarMensagemErro('ERRO_INTERNO'), 'erro');
      }
    } finally {
      setOcupadoId(null);
    }
  }

  return (
    <div>
      <PageHeader
        titulo="Justificativas de faltas"
        subtitulo="Avalie as solicitações enviadas pelos alunos"
      />

      <div className="mb-6">
        <Chips
          ariaLabel="Filtrar status"
          value={statusFiltro}
          onChange={(v) => {
            setStatusFiltro(v);
            setPagina(0);
          }}
          options={[
            { value: 'PENDENTE', label: 'Pendentes' },
            { value: 'ACEITA', label: 'Aceitas' },
            { value: 'REJEITADA', label: 'Rejeitadas' },
          ]}
        />
      </div>

      {carregando ? (
        <SkeletonLista quantidade={4} />
      ) : erro || !dados ? (
        <ErrorState
          mensagem={erro ?? formatarMensagemErro('ERRO_INTERNO')}
          aoTentarNovamente={carregar}
        />
      ) : dados.content.length === 0 ? (
        <EmptyState
          icone={FileCheck2}
          titulo={
            statusFiltro === 'PENDENTE'
              ? 'Nenhuma justificativa pendente'
              : statusFiltro === 'ACEITA'
                ? 'Nenhuma justificativa aceita'
                : 'Nenhuma justificativa rejeitada'
          }
          descricao={
            statusFiltro === 'PENDENTE'
              ? 'Tudo em dia por aqui. Quando um aluno enviar justificativa de falta, ela aparecerá nesta fila.'
              : 'Não há solicitações registradas com este status no momento.'
          }
          acao={
            statusFiltro !== 'PENDENTE' ? (
              <Button
                variant="outline"
                onClick={() => {
                  setStatusFiltro('PENDENTE');
                  setPagina(0);
                }}
              >
                Ver pendentes
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {dados.content.map((j) => (
            <article
              key={j.id}
              className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 flex flex-col gap-3 shadow-[var(--shadow-sm)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[var(--color-text)]">
                    {j.aluno.nome}{' '}
                    <span className="font-normal text-sm text-[var(--color-text-muted)]">
                      (@{j.aluno.nomeUsuario})
                    </span>
                  </h3>
                  <p className="text-xs text-[var(--color-text-muted)] mt-0.5 tabular-nums">
                    Aula {j.aula.tipo} em {formatarDataCalendario(j.aula.data)} · Enviada em{' '}
                    {formatarDataHoraRecife(j.createdAt)} · Rejeições anteriores: {j.rejeicoes}/3
                  </p>
                </div>
                <StatusBadge status={j.status} />
              </div>

              <p className="text-sm text-[var(--color-text)] whitespace-pre-wrap rounded-[var(--radius-md)] bg-[var(--color-surface-muted)]/60 p-3">
                {j.texto}
              </p>

              {j.status === 'PENDENTE' && (
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    loading={ocupadoId === j.id}
                    disabled={ocupadoId !== null}
                    onClick={() => aoDecidir(j.id, 'REJEITAR')}
                  >
                    <X className="w-4 h-4" />
                    Rejeitar
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={ocupadoId === j.id}
                    disabled={ocupadoId !== null}
                    onClick={() => aoDecidir(j.id, 'ACEITAR')}
                  >
                    <Check className="w-4 h-4" />
                    Aceitar (FJ)
                  </Button>
                </div>
              )}
            </article>
          ))}

          {dados.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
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
