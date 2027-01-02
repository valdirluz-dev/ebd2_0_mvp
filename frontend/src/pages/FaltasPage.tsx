import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck2, Send } from 'lucide-react';
import { ErroApiException } from '../api/cliente';
import { apiFrequenciasDoAluno, apiJustificarFalta } from '../api/endpoints';
import type { FrequenciaAluno } from '../api/tipos';
import { Button } from '../components/ui/Button';
import { TextArea } from '../components/ui/FormFields';
import { PageHeader } from '../components/ui/PageHeader';
import { BannerAviso, EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';
import { formatarMensagemErro } from '../mensagens';
import { executarParaAlunoComFallback } from '../utils/apiHelpers';
import { formatarDataCalendario, formatarDataHoraRecife } from '../utils/formatters';

export function FaltasPage() {
  const { usuario } = useAuth();
  const { mostrarToast } = useToast();

  const [frequencias, setFrequencias] = useState<FrequenciaAluno[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<{ mensagem: string; requestId?: string | null } | null>(null);
  const [textos, setTextos] = useState<Record<string, string>>({});
  const [enviandoId, setEnviandoId] = useState<string | null>(null);
  const [errosLinha, setErrosLinha] = useState<Record<string, string>>({});

  const carregar = useCallback(async () => {
    if (!usuario) return;
    setCarregando(true);
    setErro(null);
    try {
      const lista = await executarParaAlunoComFallback(usuario.id, (id) =>
        apiFrequenciasDoAluno(id)
      );
      const segura = Array.isArray(lista) ? lista : [];
      setFrequencias(segura.filter((f) => f.situacao === 'F' || f.situacao === 'FJ'));
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro({
          mensagem: formatarMensagemErro(err.codigo, err.detalhes, err.message),
          requestId: err.status >= 500 ? err.requestId : null,
        });
      } else {
        setErro({ mensagem: formatarMensagemErro('ERRO_INTERNO') });
      }
    } finally {
      setCarregando(false);
    }
  }, [usuario]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function handleJustificar(freq: FrequenciaAluno) {
    const texto = (textos[freq.frequenciaId] ?? '').trim();
    if (!texto) {
      setErrosLinha((p) => ({
        ...p,
        [freq.frequenciaId]: 'Escreva o motivo da ausência antes de enviar.',
      }));
      return;
    }

    setEnviandoId(freq.frequenciaId);
    setErrosLinha((p) => {
      const copia = { ...p };
      delete copia[freq.frequenciaId];
      return copia;
    });
    try {
      await apiJustificarFalta(freq.frequenciaId, texto);
      mostrarToast('Justificativa enviada para análise do professor.', 'sucesso');
      setTextos((p) => ({ ...p, [freq.frequenciaId]: '' }));
      await carregar();
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErrosLinha((p) => ({
          ...p,
          [freq.frequenciaId]: formatarMensagemErro(err.codigo, err.detalhes, err.message),
        }));
      } else {
        setErrosLinha((p) => ({
          ...p,
          [freq.frequenciaId]: formatarMensagemErro('ERRO_INTERNO'),
        }));
      }
    } finally {
      setEnviandoId(null);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        titulo="Minhas faltas e justificativas"
        subtitulo="Envie justificativas para manter sua elegibilidade ao prêmio e acesso à loja."
        voltarPara="/desempenho"
      />

      {carregando ? (
        <SkeletonLista quantidade={3} />
      ) : erro ? (
        <div className="space-y-4">
          <ErrorState
            mensagem={erro.mensagem}
            requestId={erro.requestId}
            aoTentarNovamente={carregar}
          />
          <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--color-text-muted)]">
              Enquanto isso, você pode acessar outras áreas do seu painel:
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/desempenho"
                className="min-h-[40px] px-3.5 rounded-[var(--radius-md)] border border-[var(--color-border)] hover:bg-[var(--color-surface-muted)] inline-flex items-center text-xs font-semibold text-[var(--color-text)]"
              >
                Meu desempenho
              </Link>
              <Link
                to="/saldo"
                className="min-h-[40px] px-3.5 rounded-[var(--radius-md)] border border-[var(--color-border)] hover:bg-[var(--color-surface-muted)] inline-flex items-center text-xs font-semibold text-[var(--color-text)]"
              >
                Saldo e extrato
              </Link>
              <Link
                to="/ranking"
                className="min-h-[40px] px-3.5 rounded-[var(--radius-md)] border border-[var(--color-border)] hover:bg-[var(--color-surface-muted)] inline-flex items-center text-xs font-semibold text-[var(--color-text)]"
              >
                Rankings
              </Link>
            </div>
          </div>
        </div>
      ) : frequencias.length === 0 ? (
        <EmptyState
          icone={CalendarCheck2}
          titulo="Nenhuma falta registrada"
          descricao="Parabéns! Você não possui faltas para justificar neste período."
        />
      ) : (
        <div className="space-y-4">
          {frequencias.map((freq) => {
            const just = freq.justificativa;
            const rejeicoes = just?.rejeicoes ?? 0;
            const limiteAtingido = rejeicoes >= 3;
            const podeEnviar =
              freq.podeJustificar !== undefined
                ? freq.podeJustificar
                : freq.situacao === 'F' &&
                  (!just || just.status === 'REJEITADA') &&
                  !limiteAtingido;
            const valorTexto = textos[freq.frequenciaId] ?? '';

            return (
              <article
                key={freq.frequenciaId}
                className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 space-y-3 shadow-[var(--shadow-sm)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-base font-bold text-[var(--color-text)]">
                      Aula de {freq.tipo === 'EBD' ? 'EBD' : 'Doutrina'}
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)] tabular-nums">
                      {formatarDataCalendario(freq.data)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={freq.situacao} />
                    {just && <StatusBadge status={just.status} />}
                  </div>
                </div>

                {just && just.rejeicoes > 0 && just.status === 'REJEITADA' && !limiteAtingido && (
                  <p className="text-xs font-semibold text-[var(--color-warning)]">
                    Tentativa {just.rejeicoes} de 3 rejeitada. Você pode reenviar sua justificativa.
                  </p>
                )}

                {limiteAtingido && (
                  <BannerAviso
                    tipo="aviso"
                    titulo="Limite de tentativas atingido"
                    descricao={formatarMensagemErro('JUSTIFICATIVA_LIMITE_REJEICOES')}
                  />
                )}

                {just?.status === 'PENDENTE' && (
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Aguardando decisão do professor.
                  </p>
                )}

                {freq.justificativas && freq.justificativas.length > 0 && (
                  <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] p-3 space-y-1.5">
                    <p className="text-xs font-bold text-[var(--color-text-muted)]">
                      Histórico de justificativas
                    </p>
                    <ul className="space-y-1.5 text-xs">
                      {freq.justificativas.map((h) => (
                        <li key={h.id} className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[var(--color-text)]">{h.texto}</span>
                          <span className="inline-flex items-center gap-2 shrink-0">
                            <StatusBadge status={h.status} compacto />
                            <span className="text-[11px] text-[var(--color-text-muted)] tabular-nums">
                              {formatarDataHoraRecife(h.createdAt)}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {podeEnviar && (
                  <div className="space-y-2 pt-1">
                    <TextArea
                      label="Justificativa"
                      maxLength={5000}
                      placeholder="Explique o motivo da falta (até 5.000 caracteres)…"
                      value={valorTexto}
                      onChange={(e) =>
                        setTextos((p) => ({ ...p, [freq.frequenciaId]: e.target.value }))
                      }
                      hint={`${valorTexto.length} / 5.000 caracteres`}
                      error={errosLinha[freq.frequenciaId]}
                    />
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        loading={enviandoId === freq.frequenciaId}
                        onClick={() => handleJustificar(freq)}
                      >
                        <Send className="w-4 h-4" />
                        {just?.status === 'REJEITADA'
                          ? 'Reenviar justificativa'
                          : 'Enviar justificativa'}
                      </Button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
