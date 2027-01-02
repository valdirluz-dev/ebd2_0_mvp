import React, { useCallback, useEffect, useState } from 'react';
import { Check, Plus, UserPlus, X } from 'lucide-react';
import { ErroApiException } from '../api/cliente';
import {
  apiAlterarConvertidoVisitante,
  apiAprovarDecisaoVisitante,
  apiDecisoesVisitantes,
  apiListarAlunos,
  apiListarAulas,
  apiListarVisitantes,
  apiManterVisitante,
  apiRegistrarVisita,
} from '../api/endpoints';
import type {
  AlunoResumo,
  Aula,
  DecisaoVisitante,
  Pagina,
  Visitante,
} from '../api/tipos';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { DateFieldBR, PasswordField, Select, TextField } from '../components/ui/FormFields';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useToast } from '../components/ui/Toast';
import { formatarMensagemErro } from '../mensagens';
import {
  dataAtualRecife,
  ehDataIsoValida,
  formatarDataCalendario,
  validarNomeUsuario,
} from '../utils/formatters';

export function VisitantesPage() {
  const { mostrarToast } = useToast();

  const [visitantes, setVisitantes] = useState<Pagina<Visitante> | null>(null);
  const [decisoes, setDecisoes] = useState<DecisaoVisitante[]>([]);
  const [aulas, setAulas] = useState<Aula[]>([]);
  const [alunos, setAlunos] = useState<AlunoResumo[]>([]);
  const [pagina, setPagina] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  // Modal registrar visita
  const [modalVisita, setModalVisita] = useState(false);
  const [aulaId, setAulaId] = useState('');
  const [alunoId, setAlunoId] = useState('');
  const [modo, setModo] = useState<'NOVO' | 'EXISTENTE'>('NOVO');
  const [visitanteId, setVisitanteId] = useState('');
  const [novoNome, setNovoNome] = useState('');
  const [novoConvertido, setNovoConvertido] = useState(false);
  const [erroModalVisita, setErroModalVisita] = useState<string | null>(null);

  // Modal aprovar decisão como aluno
  const [decisaoAprovar, setDecisaoAprovar] = useState<DecisaoVisitante | null>(null);
  const [apUsuario, setApUsuario] = useState('');
  const [apNome, setApNome] = useState('');
  const [apNascimento, setApNascimento] = useState('');
  const [apSenha, setApSenha] = useState('');
  const [erroAprovar, setErroAprovar] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const hoje = dataAtualRecife();
      const [ano, mes, dia] = hoje.split('-').map(Number);
      const de = new Date(ano, mes - 3, dia).toISOString().slice(0, 10);
      const ate = new Date(ano, mes + 1, dia).toISOString().slice(0, 10);

      const [vis, dec, listaAulas, listaAlunos] = await Promise.all([
        apiListarVisitantes({ page: pagina, size: 20 }),
        apiDecisoesVisitantes(),
        apiListarAulas({ de, ate }),
        apiListarAlunos({ ativo: 'true', page: 0, size: 100 }),
      ]);

      setVisitantes(vis);
      setDecisoes(dec);
      const ativas = listaAulas
        .filter((a) => a.status === 'ATIVA')
        .sort((a, b) => b.data.localeCompare(a.data));
      setAulas(ativas);
      setAlunos(listaAlunos.content);

      if (ativas.length > 0 && !aulaId) setAulaId(ativas[0].id);
      if (listaAlunos.content.length > 0 && !alunoId) setAlunoId(listaAlunos.content[0].id);
      if (vis.content.length > 0 && !visitanteId) setVisitanteId(vis.content[0].id);
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErro(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setCarregando(false);
    }
  }, [pagina, aulaId, alunoId, visitanteId]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function aoRegistrarVisita(e: React.FormEvent) {
    e.preventDefault();
    setErroModalVisita(null);
    if (!aulaId || !alunoId) return;
    if (modo === 'NOVO' && !novoNome.trim()) {
      setErroModalVisita('Informe o nome do visitante.');
      return;
    }
    setOcupado(true);
    try {
      const res = await apiRegistrarVisita({
        aulaId,
        alunoId,
        ...(modo === 'EXISTENTE'
          ? { visitanteId }
          : { novoVisitante: { nome: novoNome.trim(), convertido: novoConvertido } }),
      });
      if (res.creditouDracmas) {
        mostrarToast(`Visita registrada: +${res.dracmas} dracmas creditadas.`, 'sucesso');
      } else {
        mostrarToast(
          'Visita registrada (sem dracmas: o aluno já recebeu bônus de visitante neste trimestre).',
          'aviso'
        );
      }
      setModalVisita(false);
      setNovoNome('');
      setNovoConvertido(false);
      await carregar();
    } catch (err) {
      const msg =
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO');
      setErroModalVisita(msg);
    } finally {
      setOcupado(false);
    }
  }

  async function aoAlternarConvertido(v: Visitante) {
    setOcupado(true);
    try {
      await apiAlterarConvertidoVisitante(v.id, !v.convertido);
      mostrarToast('Status atualizado.', 'sucesso');
      await carregar();
    } catch (err) {
      if (err instanceof ErroApiException) {
        mostrarToast(formatarMensagemErro(err.codigo, err.detalhes, err.message), 'erro');
      }
    } finally {
      setOcupado(false);
    }
  }

  async function aoManterVisitante(d: DecisaoVisitante) {
    setOcupado(true);
    try {
      await apiManterVisitante(d.decisaoId);
      mostrarToast('Mantido como visitante.', 'sucesso');
      await carregar();
    } catch (err) {
      if (err instanceof ErroApiException) {
        mostrarToast(formatarMensagemErro(err.codigo, err.detalhes, err.message), 'erro');
      }
    } finally {
      setOcupado(false);
    }
  }

  async function aoAprovarComoAluno(e: React.FormEvent) {
    e.preventDefault();
    if (!decisaoAprovar) return;
    setErroAprovar(null);
    if (!validarNomeUsuario(apUsuario.trim())) {
      setErroAprovar('Nome de usuário inválido (3 a 30 caracteres: letras, números, . _ -).');
      return;
    }
    if (!ehDataIsoValida(apNascimento)) {
      setErroAprovar('Informe uma data de nascimento válida no formato dd/mm/aaaa.');
      return;
    }
    if (apSenha.length < 8 || apSenha.length > 72) {
      setErroAprovar('Senha temporária deve ter entre 8 e 72 caracteres.');
      return;
    }
    setOcupado(true);
    try {
      await apiAprovarDecisaoVisitante(decisaoAprovar.decisaoId, {
        nomeUsuario: apUsuario.trim(),
        nome: apNome.trim(),
        dataNascimento: apNascimento,
        senhaTemporaria: apSenha,
      });
      mostrarToast('Visitante aprovado e cadastrado como aluno.', 'sucesso');
      setDecisaoAprovar(null);
      await carregar();
    } catch (err) {
      setErroAprovar(
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO')
      );
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        titulo="Visitantes"
        subtitulo="Registro de visitas e decisões após a 3ª visita no trimestre"
        acoes={
          <Button
            onClick={() => {
              setErroModalVisita(null);
              setModalVisita(true);
            }}
          >
            <Plus className="w-4 h-4" />
            Registrar visita
          </Button>
        }
      />

      {carregando ? (
        <SkeletonLista quantidade={5} />
      ) : erro ? (
        <ErrorState mensagem={erro} aoTentarNovamente={carregar} />
      ) : (
        <>
          {decisoes.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-bold text-[var(--color-text)]">
                Decisões pendentes (3ª visita)
              </h2>
              {decisoes.map((d) => {
                const status = d.status ?? 'PENDENTE';
                return (
                  <div
                    key={d.decisaoId}
                    className="rounded-[var(--radius-lg)] border border-[var(--color-warning)] bg-[var(--color-surface)] p-4 flex flex-wrap items-center justify-between gap-3 shadow-[var(--shadow-sm)]"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-base font-bold text-[var(--color-text)]">
                          {d.visitante.nome}
                        </p>
                        <StatusBadge status={status} />
                      </div>
                      <p className="text-sm text-[var(--color-text-muted)] mt-0.5">
                        Trazido por @{d.trazidoPor.nomeUsuario} · {d.visitas} visitas ({d.trimestre})
                      </p>
                    </div>
                    {status === 'PENDENTE' && (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          disabled={ocupado}
                          onClick={() => {
                            setDecisaoAprovar(d);
                            setApNome(d.visitante.nome);
                            setApUsuario('');
                            setApNascimento('');
                            setApSenha('');
                            setErroAprovar(null);
                          }}
                        >
                          <Check className="w-4 h-4" />
                          Aprovar como aluno
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={ocupado}
                          onClick={() => aoManterVisitante(d)}
                        >
                          <X className="w-4 h-4" />
                          Manter visitante
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          )}

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-bold text-[var(--color-text)]">Visitantes cadastrados</h2>
            {!visitantes || visitantes.content.length === 0 ? (
              <EmptyState
                icone={UserPlus}
                titulo="Nenhum visitante registrado"
                descricao="Registre a primeira visita para acompanhar frequência e conversões."
                acao={
                  <Button
                    onClick={() => {
                      setErroModalVisita(null);
                      setModalVisita(true);
                    }}
                  >
                    <Plus className="w-4 h-4" />
                    Registrar visita
                  </Button>
                }
              />
            ) : (
              <div className="flex flex-col gap-2.5">
                {visitantes.content.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-base font-bold text-[var(--color-text)]">{v.nome}</p>
                      <p className="text-sm text-[var(--color-text-muted)] tabular-nums">
                        {v.visitasNoTrimestre} visita(s) neste trimestre ·{' '}
                        {v.convertido ? 'Convertido' : 'Não convertido'}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={ocupado}
                      onClick={() => aoAlternarConvertido(v)}
                    >
                      {v.convertido ? 'Marcar não convertido' : 'Marcar convertido'}
                    </Button>
                  </div>
                ))}

                {visitantes.totalPages > 1 && (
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
                      Página {visitantes.page + 1} de {visitantes.totalPages}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={Boolean(visitantes.last)}
                      onClick={() => setPagina((p) => p + 1)}
                    >
                      Próxima
                    </Button>
                  </div>
                )}
              </div>
            )}
          </section>
        </>
      )}

      {/* Modal Registrar Visita */}
      <Dialog open={modalVisita} onOpenChange={setModalVisita} title="Registrar visita">
        <form onSubmit={aoRegistrarVisita} className="flex flex-col gap-4">
          <Select
            label="Aula"
            value={aulaId}
            onChange={(e) => setAulaId(e.target.value)}
            options={
              aulas.length > 0
                ? aulas.map((a) => ({
                    value: a.id,
                    label: `${a.tipo} · ${formatarDataCalendario(a.data)}`,
                  }))
                : [{ value: '', label: 'Nenhuma aula disponível' }]
            }
          />

          <Select
            label="Aluno que trouxe"
            value={alunoId}
            onChange={(e) => setAlunoId(e.target.value)}
            options={
              alunos.length > 0
                ? alunos.map((a) => ({
                    value: a.id,
                    label: `${a.nome} (@${a.nomeUsuario})`,
                  }))
                : [{ value: '', label: 'Nenhum aluno ativo' }]
            }
          />

          <Select
            label="Visitante"
            value={modo}
            onChange={(e) => setModo(e.target.value as 'NOVO' | 'EXISTENTE')}
            options={[
              { value: 'NOVO', label: 'Novo visitante' },
              { value: 'EXISTENTE', label: 'Visitante já cadastrado' },
            ]}
          />

          {modo === 'NOVO' ? (
            <>
              <TextField
                label="Nome do visitante"
                value={novoNome}
                onChange={(e) => setNovoNome(e.target.value)}
                required
              />
              <label className="flex items-center gap-2 min-h-[44px] text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={novoConvertido}
                  onChange={(e) => setNovoConvertido(e.target.checked)}
                  className="w-5 h-5"
                />
                <span>Convertido</span>
              </label>
            </>
          ) : (
            <Select
              label="Selecione o visitante"
              value={visitanteId}
              onChange={(e) => setVisitanteId(e.target.value)}
              options={
                visitantes && visitantes.content.length > 0
                  ? visitantes.content.map((v) => ({
                      value: v.id,
                      label: `${v.nome} (${v.visitasNoTrimestre} visitas)`,
                    }))
                  : [{ value: '', label: 'Nenhum visitante cadastrado' }]
              }
            />
          )}

          {erroModalVisita && (
            <p role="alert" className="text-sm font-medium text-[var(--color-error)]">
              {erroModalVisita}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalVisita(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={ocupado}>
              Registrar
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal Aprovar como Aluno */}
      <Dialog
        open={Boolean(decisaoAprovar)}
        onOpenChange={(v) => !v && setDecisaoAprovar(null)}
        title="Aprovar visitante como aluno"
      >
        <form onSubmit={aoAprovarComoAluno} className="flex flex-col gap-4">
          <TextField
            label="Nome de usuário"
            value={apUsuario}
            onChange={(e) => setApUsuario(e.target.value)}
            placeholder="ex: maria.souza"
            required
          />
          <TextField
            label="Nome completo"
            value={apNome}
            onChange={(e) => setApNome(e.target.value)}
            required
          />
          <DateFieldBR
            label="Data de nascimento"
            value={apNascimento}
            onChange={setApNascimento}
            required
          />
          <PasswordField
            label="Senha temporária"
            value={apSenha}
            onChange={(e) => setApSenha(e.target.value)}
            hint="8 a 72 caracteres"
            required
          />
          {erroAprovar && (
            <p role="alert" className="text-sm font-medium text-[var(--color-error)]">
              {erroAprovar}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDecisaoAprovar(null)}>
              Cancelar
            </Button>
            <Button type="submit" loading={ocupado}>
              Criar aluno
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
