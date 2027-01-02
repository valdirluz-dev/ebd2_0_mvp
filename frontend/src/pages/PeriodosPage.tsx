import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CalendarRange, Edit, Lock, Plus, Unlock } from 'lucide-react';
import { ErroApiException } from '../api/cliente';
import {
  apiAtualizarPeriodo,
  apiCriarPeriodo,
  apiEncerrarPeriodo,
  apiListarPeriodos,
  apiListarSemestres,
  apiReabrirPeriodo,
} from '../api/endpoints';
import type { Periodo, Semestre } from '../api/tipos';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { TextField } from '../components/ui/FormFields';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useToast } from '../components/ui/Toast';
import { formatarMensagemErro } from '../mensagens';
import { formatarDataCalendario } from '../utils/formatters';

function adicionarUmDia(dataIso: string): string {
  if (!dataIso) return '';
  const [y, m, d] = dataIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + 1));
  return dt.toISOString().slice(0, 10);
}

export function PeriodosPage() {
  const { mostrarToast } = useToast();
  const [periodos, setPeriodos] = useState<Periodo[]>([]);
  const [semestres, setSemestres] = useState<Semestre[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const [modalNovo, setModalNovo] = useState(false);
  const [rotulo, setRotulo] = useState('');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [erroModal, setErroModal] = useState<string | null>(null);

  const [editando, setEditando] = useState<Periodo | null>(null);
  const [editInicio, setEditInicio] = useState('');
  const [editFim, setEditFim] = useState('');
  const [erroEdit, setErroEdit] = useState<string | null>(null);

  const [confirmarEncerrar, setConfirmarEncerrar] = useState<Periodo | null>(null);
  const [erroEncerrar, setErroEncerrar] = useState<string | null>(null);
  const [confirmarReabrir, setConfirmarReabrir] = useState<Periodo | null>(null);
  const [erroReabrir, setErroReabrir] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [p, s] = await Promise.all([apiListarPeriodos(), apiListarSemestres()]);
      setPeriodos(p);
      setSemestres(s);
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErro(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  function abrirModalNovo() {
    setErroModal(null);
    setRotulo('');
    // Sugere dia seguinte ao término do último trimestre (contiguidade)
    if (periodos.length > 0) {
      const ordenado = [...periodos].sort((a, b) => b.dataFim.localeCompare(a.dataFim));
      setDataInicio(adicionarUmDia(ordenado[0].dataFim));
    } else {
      setDataInicio('');
    }
    setDataFim('');
    setModalNovo(true);
  }

  async function aoCriar(e: React.FormEvent) {
    e.preventDefault();
    setErroModal(null);
    setOcupado(true);
    try {
      await apiCriarPeriodo({
        rotulo: rotulo.trim(),
        dataInicio,
        dataFim,
      });
      mostrarToast('Trimestre criado e aulas padrão geradas.', 'sucesso');
      setModalNovo(false);
      await carregar();
    } catch (err) {
      setErroModal(
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO')
      );
    } finally {
      setOcupado(false);
    }
  }

  async function aoSalvarEdicao(e: React.FormEvent) {
    e.preventDefault();
    if (!editando) return;
    setErroEdit(null);
    setOcupado(true);
    try {
      await apiAtualizarPeriodo(editando.id, {
        dataInicio: editInicio,
        dataFim: editFim,
      });
      mostrarToast('Datas do trimestre atualizadas.', 'sucesso');
      setEditando(null);
      await carregar();
    } catch (err) {
      setErroEdit(
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO')
      );
    } finally {
      setOcupado(false);
    }
  }

  async function aoEncerrar() {
    if (!confirmarEncerrar) return;
    setErroEncerrar(null);
    setOcupado(true);
    try {
      await apiEncerrarPeriodo(confirmarEncerrar.id);
      mostrarToast('Trimestre encerrado e resultado arquivado.', 'sucesso');
      setConfirmarEncerrar(null);
      await carregar();
    } catch (err) {
      const mensagem =
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO');
      setErroEncerrar(mensagem);
      mostrarToast(mensagem, 'erro');
    } finally {
      setOcupado(false);
    }
  }

  async function aoReabrirConfirmado() {
    if (!confirmarReabrir) return;
    setErroReabrir(null);
    setOcupado(true);
    try {
      await apiReabrirPeriodo(confirmarReabrir.id);
      mostrarToast('Trimestre reaberto.', 'sucesso');
      setConfirmarReabrir(null);
      await carregar();
    } catch (err) {
      const mensagem =
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO');
      setErroReabrir(mensagem);
      mostrarToast(mensagem, 'erro');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        titulo="Períodos (Trimestres)"
        subtitulo="Gerencie trimestres contíguos, semestres derivados e encerramento"
        acoes={
          <Button onClick={abrirModalNovo}>
            <Plus className="w-4 h-4" />
            Novo trimestre
          </Button>
        }
      />

      {carregando ? (
        <SkeletonLista quantidade={4} />
      ) : erro ? (
        <ErrorState mensagem={erro} aoTentarNovamente={carregar} />
      ) : (
        <>
          {periodos.length === 0 ? (
            <EmptyState
              icone={CalendarRange}
              titulo="Nenhum trimestre cadastrado"
              descricao="Cadastre o primeiro trimestre para gerar o calendário automático de aulas."
              acao={
                <Button onClick={abrirModalNovo}>
                  <Plus className="w-4 h-4" />
                  Novo trimestre
                </Button>
              }
            />
          ) : (
            <div className="flex flex-col gap-3">
              {periodos.map((p) => (
                <div
                  key={p.id}
                  className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[var(--shadow-sm)]"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-[var(--color-text)]">{p.rotulo}</h3>
                      {p.atual && (
                        <span className="text-xs font-bold text-[var(--color-secondary)]">
                          · Atual
                        </span>
                      )}
                      {p.encerradoEm && <StatusBadge status="CANCELADO" compacto />}
                      {p.encerradoEm && (
                        <span className="text-xs font-semibold text-[var(--color-text-muted)]">
                          Encerrado
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[var(--color-text-muted)] mt-1 tabular-nums">
                      {formatarDataCalendario(p.dataInicio)} até {formatarDataCalendario(p.dataFim)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link to={`/premiacao?periodoId=${p.id}`}>
                      <Button size="sm" variant="outline">
                        <Award className="w-4 h-4" />
                        Resultado
                      </Button>
                    </Link>
                    {!p.encerradoEm && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={ocupado}
                          onClick={() => {
                            setEditando(p);
                            setEditInicio(p.dataInicio);
                            setEditFim(p.dataFim);
                            setErroEdit(null);
                          }}
                        >
                          <Edit className="w-4 h-4" />
                          Editar datas
                        </Button>
                        <Button
                          size="sm"
                          disabled={ocupado}
                          onClick={() => {
                            setErroEncerrar(null);
                            setConfirmarEncerrar(p);
                          }}
                        >
                          <Lock className="w-4 h-4" />
                          Encerrar
                        </Button>
                      </>
                    )}
                    {p.encerradoEm && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={ocupado}
                        onClick={() => {
                          setErroReabrir(null);
                          setConfirmarReabrir(p);
                        }}
                      >
                        <Unlock className="w-4 h-4" />
                        Reabrir
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {semestres.length > 0 && (
            <section className="mt-2">
              <h2 className="text-lg font-bold text-[var(--color-text)] mb-3">
                Semestres derivados
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {semestres.map((s) => (
                  <div
                    key={`${s.ano}-${s.semestre}`}
                    className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
                  >
                    <p className="text-sm font-bold text-[var(--color-text)]">
                      {s.semestre}º Semestre {s.ano}
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)] mt-1 tabular-nums">
                      {formatarDataCalendario(s.dataInicio)} a {formatarDataCalendario(s.dataFim)}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Modal Criar Período */}
      <Dialog
        open={modalNovo}
        onOpenChange={setModalNovo}
        title="Novo trimestre"
        description="O início deve ser o dia seguinte ao fim do trimestre anterior."
      >
        <form onSubmit={aoCriar} className="flex flex-col gap-4">
          <TextField
            label="Rótulo"
            value={rotulo}
            onChange={(e) => setRotulo(e.target.value)}
            placeholder="ex: 1º Trimestre 2027"
            required
          />
          <TextField
            label="Data de início"
            type="date"
            value={dataInicio}
            onChange={(e) => setDataInicio(e.target.value)}
            required
          />
          <TextField
            label="Data de término"
            type="date"
            value={dataFim}
            onChange={(e) => setDataFim(e.target.value)}
            required
          />
          {erroModal && (
            <p role="alert" className="text-sm font-medium text-[var(--color-error)]">
              {erroModal}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalNovo(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={ocupado}>
              Criar e gerar aulas
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal Editar Datas */}
      <Dialog
        open={Boolean(editando)}
        onOpenChange={(v) => !v && setEditando(null)}
        title={`Editar datas — ${editando?.rotulo ?? ''}`}
        description="Alterar as datas ajusta automaticamente as datas do trimestre vizinho (se não houver lançamentos incompatíveis)."
      >
        <form onSubmit={aoSalvarEdicao} className="flex flex-col gap-4">
          <TextField
            label="Data de início"
            type="date"
            value={editInicio}
            onChange={(e) => setEditInicio(e.target.value)}
            required
          />
          <TextField
            label="Data de término"
            type="date"
            value={editFim}
            onChange={(e) => setEditFim(e.target.value)}
            required
          />
          {erroEdit && (
            <p role="alert" className="text-sm font-medium text-[var(--color-error)]">
              {erroEdit}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button type="submit" loading={ocupado}>
              Salvar datas
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Confirmar Encerramento */}
      <Dialog
        open={Boolean(confirmarEncerrar)}
        onOpenChange={(v) => {
          if (!v && !ocupado) {
            setErroEncerrar(null);
            setConfirmarEncerrar(null);
          }
        }}
        title={`Encerrar ${confirmarEncerrar?.rotulo ?? ''}?`}
        description="O resultado do trimestre será arquivado e novos lançamentos ficarão bloqueados até que seja reaberto."
      >
        <div className="flex flex-col gap-4 pt-2">
          {erroEncerrar && (
            <p role="alert" className="text-sm font-medium text-[var(--color-error)]">
              {erroEncerrar}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={ocupado}
              onClick={() => {
                setErroEncerrar(null);
                setConfirmarEncerrar(null);
              }}
            >
              Cancelar
            </Button>
            <Button loading={ocupado} onClick={aoEncerrar}>
              Confirmar encerramento
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Confirmar Reabertura */}
      <Dialog
        open={Boolean(confirmarReabrir)}
        onOpenChange={(v) => {
          if (!v && !ocupado) {
            setErroReabrir(null);
            setConfirmarReabrir(null);
          }
        }}
        title={`Reabrir ${confirmarReabrir?.rotulo ?? ''}?`}
        description="Reabrir descarta o resultado arquivado; ele será refeito quando você encerrar de novo. Os badges já dados ficam. Reabrir?"
      >
        <div className="flex flex-col gap-4 pt-2">
          {erroReabrir && (
            <p role="alert" className="text-sm font-medium text-[var(--color-error)]">
              {erroReabrir}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={ocupado}
              onClick={() => {
                setErroReabrir(null);
                setConfirmarReabrir(null);
              }}
            >
              Cancelar
            </Button>
            <Button variant="danger" loading={ocupado} onClick={aoReabrirConfirmado}>
              Confirmar reabertura
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
