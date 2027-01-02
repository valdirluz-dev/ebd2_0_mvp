import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, Plus, Send } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ErroApiException } from '../api/cliente';
import {
  apiEnviarMensagemNotificacao,
  apiLerNotificacao,
  apiLerTodasNotificacoes,
  apiListarAlunos,
  apiListarNotificacoes,
} from '../api/endpoints';
import type { AlunoResumo, NotificacaoItem } from '../api/tipos';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { Select, TextArea } from '../components/ui/FormFields';
import { PageHeader } from '../components/ui/PageHeader';
import { BannerAviso, EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';
import { formatarMensagemErro, TEXTOS_UX } from '../mensagens';
import { formatarDataCurta, formatarNumeroInteiro } from '../utils/formatters';

export function CaixaPage() {
  const { usuario, atualizarNaoLidas, notificacoesVersao } = useAuth();
  const { mostrarToast } = useToast();
  const navigate = useNavigate();

  const ehProfessor = usuario?.perfil === 'PROFESSOR';

  const [itens, setItens] = useState<NotificacaoItem[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [marcandoTodas, setMarcandoTodas] = useState(false);

  const [modalMensagem, setModalMensagem] = useState(false);
  const [alunos, setAlunos] = useState<AlunoResumo[]>([]);
  const [carregandoAlunos, setCarregandoAlunos] = useState(false);
  const [erroAlunos, setErroAlunos] = useState<string | null>(null);
  const [destinatario, setDestinatario] = useState<'TURMA' | 'ALUNO'>('TURMA');
  const [alunoId, setAlunoId] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erroMensagem, setErroMensagem] = useState<string | null>(null);
  const [enviandoMsg, setEnviandoMsg] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const lista = await apiListarNotificacoes();
      const ordenadas = [...lista].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      setItens(ordenadas);
      await atualizarNaoLidas();
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErro(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setCarregando(false);
    }
  }, [atualizarNaoLidas]);

  useEffect(() => {
    void carregar();
  }, [carregar, notificacoesVersao]);

  useEffect(() => {
    if (!ehProfessor || !modalMensagem) return;
    let ativo = true;
    setCarregandoAlunos(true);
    setErroAlunos(null);
    apiListarAlunos({ ativo: true, size: 100 })
      .then((res) => {
        if (!ativo) return;
        setAlunos(res.content);
        setAlunoId((atual) => atual || res.content[0]?.id || '');
      })
      .catch((err) => {
        if (!ativo) return;
        if (err instanceof ErroApiException) {
          setErroAlunos(formatarMensagemErro(err.codigo, err.detalhes, err.message));
        } else {
          setErroAlunos(formatarMensagemErro('ERRO_INTERNO'));
        }
      })
      .finally(() => {
        if (ativo) setCarregandoAlunos(false);
      });
    return () => {
      ativo = false;
    };
  }, [ehProfessor, modalMensagem]);

  async function abrirNotificacao(n: NotificacaoItem) {
    if (!n.lida) {
      try {
        await apiLerNotificacao(n.id);
        setItens((prev) => prev.map((x) => (x.id === n.id ? { ...x, lida: true } : x)));
        void atualizarNaoLidas();
      } catch {
        // Segue a navegação mesmo se marcar lida falhar
      }
    }

    const ref = (n.referenciaTipo ?? '').toUpperCase();
    if (ref === 'PEDIDO') {
      navigate(ehProfessor ? '/pedidos' : '/meus-pedidos');
    } else if (ref === 'JUSTIFICATIVA') {
      navigate(ehProfessor ? '/justificativas' : '/faltas');
    }
  }

  async function handleLerTodas() {
    setMarcandoTodas(true);
    try {
      await apiLerTodasNotificacoes();
      setItens((prev) => prev.map((x) => ({ ...x, lida: true })));
      await atualizarNaoLidas();
      mostrarToast('Todos os avisos foram marcados como lidos.', 'sucesso');
    } catch (err) {
      if (err instanceof ErroApiException) {
        mostrarToast(formatarMensagemErro(err.codigo, err.detalhes, err.message), 'erro');
      } else {
        mostrarToast(formatarMensagemErro('ERRO_INTERNO'), 'erro');
      }
    } finally {
      setMarcandoTodas(false);
    }
  }

  async function handleEnviarMensagem(e: React.FormEvent) {
    e.preventDefault();
    const msgLimpa = mensagem.trim();
    if (!msgLimpa) {
      setErroMensagem('Escreva uma mensagem antes de enviar.');
      return;
    }
    if (msgLimpa.length > 500) {
      setErroMensagem('A mensagem deve ter no máximo 500 caracteres.');
      return;
    }
    if (destinatario === 'ALUNO' && !alunoId) {
      setErroMensagem('Selecione um aluno destinatário.');
      return;
    }

    setEnviandoMsg(true);
    setErroMensagem(null);
    try {
      if (destinatario === 'TURMA') {
        await apiEnviarMensagemNotificacao({ turma: true, mensagem: msgLimpa });
      } else {
        await apiEnviarMensagemNotificacao({ destinatarioId: alunoId, mensagem: msgLimpa });
      }
      mostrarToast('Mensagem enviada com sucesso.', 'sucesso');
      setModalMensagem(false);
      setMensagem('');
      await carregar();
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErroMensagem(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErroMensagem(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setEnviandoMsg(false);
    }
  }

  function abrirModalNovaMensagem() {
    setErroMensagem(null);
    setModalMensagem(true);
  }

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <PageHeader
        titulo="Caixa de entrada"
        subtitulo="Avisos de dracmas, justificativas, pedidos e mensagens da turma."
        acoes={
          <div className="flex flex-wrap items-center gap-2">
            {itens.some((n) => !n.lida) && (
              <Button
                size="sm"
                variant="outline"
                loading={marcandoTodas}
                onClick={handleLerTodas}
              >
                <CheckCheck className="w-4 h-4" />
                Ler todas
              </Button>
            )}
            {ehProfessor && (
              <Button size="sm" onClick={abrirModalNovaMensagem}>
                <Plus className="w-4 h-4" />
                Nova mensagem
              </Button>
            )}
          </div>
        }
      />

      {carregando ? (
        <SkeletonLista quantidade={4} />
      ) : erro ? (
        <ErrorState mensagem={erro} aoTentarNovamente={carregar} />
      ) : itens.length === 0 ? (
        <EmptyState icone={Bell} titulo={TEXTOS_UX.vazioCaixa} />
      ) : (
        <div className="space-y-2.5">
          {itens.map((n) => {
            const corpo = n.mensagem || n.texto || n.titulo || 'Aviso do sistema';
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => void abrirNotificacao(n)}
                className={`w-full rounded-[var(--radius-lg)] border p-4 text-left flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                  !n.lida
                    ? 'border-[var(--color-primary)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)]'
                    : 'border-[var(--color-border)] bg-[var(--color-surface-muted)]/55 hover:bg-[var(--color-surface-muted)]'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)] tabular-nums">
                    {!n.lida && (
                      <span
                        className="w-2 h-2 rounded-full bg-[var(--color-primary)] shrink-0"
                        aria-label="Não lida"
                      />
                    )}
                    <span>dia {formatarDataCurta(n.createdAt)}</span>
                  </div>
                  {n.titulo && n.mensagem && (
                    <p
                      className={`text-sm ${
                        !n.lida
                          ? 'font-bold text-[var(--color-text)]'
                          : 'font-semibold text-[var(--color-text)]'
                      }`}
                    >
                      {n.titulo}
                    </p>
                  )}
                  <p
                    className={`text-sm leading-snug ${
                      !n.lida
                        ? 'font-bold text-[var(--color-text)]'
                        : 'font-normal text-[var(--color-text-muted)]'
                    }`}
                  >
                    {corpo}
                  </p>
                </div>

                {n.valorDracmas !== undefined && n.valorDracmas !== null && n.valorDracmas !== 0 && (
                  <span className="shrink-0 text-sm font-bold tabular-nums text-[var(--color-secondary)]">
                    {n.valorDracmas > 0 ? '+' : ''}
                    {formatarNumeroInteiro(n.valorDracmas)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <Dialog
        open={modalMensagem}
        onOpenChange={(aberto) => {
          if (!enviandoMsg) {
            setModalMensagem(aberto);
            if (!aberto) setErroMensagem(null);
          }
        }}
        title="Nova mensagem"
        description="Envie um aviso para a caixa de entrada de todos os alunos ativos ou de um aluno específico."
      >
        <form onSubmit={handleEnviarMensagem} className="space-y-4">
          {erroMensagem && <BannerAviso tipo="erro" titulo={erroMensagem} />}

          <Select
            label="Destinatário"
            value={destinatario}
            disabled={enviandoMsg}
            onChange={(e) => {
              setDestinatario(e.target.value as 'TURMA' | 'ALUNO');
              setErroMensagem(null);
            }}
            options={[
              { value: 'TURMA', label: 'Toda a turma (alunos ativos)' },
              { value: 'ALUNO', label: 'Um aluno específico' },
            ]}
          />

          {destinatario === 'ALUNO' && (
            <div className="space-y-2">
              {erroAlunos ? (
                <BannerAviso tipo="erro" titulo={erroAlunos} />
              ) : carregandoAlunos ? (
                <p className="text-xs text-[var(--color-text-muted)]">Carregando alunos…</p>
              ) : alunos.length === 0 ? (
                <p className="text-xs text-[var(--color-text-muted)]">
                  Nenhum aluno ativo encontrado.
                </p>
              ) : (
                <Select
                  label="Aluno"
                  value={alunoId}
                  disabled={enviandoMsg}
                  onChange={(e) => {
                    setAlunoId(e.target.value);
                    setErroMensagem(null);
                  }}
                  options={alunos.map((a) => ({
                    value: a.id,
                    label: `${a.nomeUsuario} (${a.nome})`,
                  }))}
                />
              )}
            </div>
          )}

          <TextArea
            label="Mensagem"
            maxLength={500}
            value={mensagem}
            disabled={enviandoMsg}
            onChange={(e) => {
              setMensagem(e.target.value);
              if (erroMensagem) setErroMensagem(null);
            }}
            required
            hint={`${mensagem.length} / 500 caracteres`}
            placeholder="Escreva a mensagem…"
          />

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={enviandoMsg}
              onClick={() => setModalMensagem(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              loading={enviandoMsg}
              disabled={
                !mensagem.trim() ||
                mensagem.trim().length > 500 ||
                (destinatario === 'ALUNO' && (carregandoAlunos || !alunoId))
              }
            >
              <Send className="w-4 h-4" />
              Enviar mensagem
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
