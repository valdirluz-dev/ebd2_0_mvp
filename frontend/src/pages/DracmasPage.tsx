import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Coins, Users } from 'lucide-react';
import { ErroApiException } from '../api/cliente';
import {
  apiAjusteDracmas,
  apiConcederDracmas,
  apiExtratoAluno,
  apiExtrasRestantes,
  apiListarAlunos,
  apiRemocaoDracmas,
  apiSaldoAluno,
  apiSaldoInicial,
} from '../api/endpoints';
import type {
  AlunoResumo,
  ExtrasRestantes,
  ItemExtrato,
  Pagina,
} from '../api/tipos';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { ExtratoItemRow } from '../components/ui/ExtratoItem';
import { Select, TextField } from '../components/ui/FormFields';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { TabContent, Tabs } from '../components/ui/Tabs';
import { useToast } from '../components/ui/Toast';
import { formatarMensagemErro } from '../mensagens';
import { formatarNumeroInteiro } from '../utils/formatters';

export function DracmasPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { mostrarToast } = useToast();

  const [alunos, setAlunos] = useState<AlunoResumo[]>([]);
  const [alunoId, setAlunoId] = useState(searchParams.get('alunoId') ?? '');
  const [saldo, setSaldo] = useState<number | null>(null);
  const [extrasInfo, setExtrasInfo] = useState<ExtrasRestantes | null>(null);
  const [extrato, setExtrato] = useState<Pagina<ItemExtrato> | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [carregandoAluno, setCarregandoAluno] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const [aba, setAba] = useState('extra');
  const [tipoExtra, setTipoExtra] = useState<'EXTRA' | 'DESAFIO'>('EXTRA');
  const [valor, setValor] = useState('');
  const [motivo, setMotivo] = useState('');
  const [erroForm, setErroForm] = useState<string | null>(null);

  const [confirmarSaldoInicial, setConfirmarSaldoInicial] = useState<number | null>(null);
  const [confirmarOperacao, setConfirmarOperacao] = useState<{
    titulo: string;
    descricao: string;
    acao: () => Promise<void>;
  } | null>(null);

  const carregarAlunos = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const res = await apiListarAlunos({ ativo: 'true', page: 0, size: 100 });
      setAlunos(res.content);
      if (!alunoId && res.content.length > 0) {
        setAlunoId(res.content[0].id);
      }
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErro(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setCarregando(false);
    }
  }, [alunoId]);

  useEffect(() => {
    void carregarAlunos();
  }, [carregarAlunos]);

  const carregarDadosAluno = useCallback(
    async (id: string) => {
      if (!id) return;
      setCarregandoAluno(true);
      try {
        const [s, ext, info] = await Promise.all([
          apiSaldoAluno(id),
          apiExtratoAluno(id, { page: 0, size: 15 }),
          apiExtrasRestantes(id),
        ]);
        setSaldo(s.saldo);
        setExtrato(ext);
        setExtrasInfo(info);
      } catch (err) {
        if (err instanceof ErroApiException) {
          mostrarToast(formatarMensagemErro(err.codigo, err.detalhes, err.message), 'erro');
        }
      } finally {
        setCarregandoAluno(false);
      }
    },
    [mostrarToast]
  );

  useEffect(() => {
    if (alunoId) {
      void carregarDadosAluno(alunoId);
    }
  }, [alunoId, carregarDadosAluno]);

  function aoTrocarAluno(novoId: string) {
    setAlunoId(novoId);
    setErroForm(null);
    setSearchParams({ alunoId: novoId }, { replace: true });
  }

  function limparFormulario() {
    setValor('');
    setMotivo('');
    setErroForm(null);
  }

  function solicitarConfirmacao(titulo: string, descricao: string, acao: () => Promise<void>) {
    setConfirmarOperacao({ titulo, descricao, acao });
  }

  async function aoSubmeterExtra(e: React.FormEvent) {
    e.preventDefault();
    setErroForm(null);
    const num = Number(valor);
    if (!Number.isInteger(num) || num < 1) {
      setErroForm('Informe um valor inteiro maior ou igual a 1.');
      return;
    }
    if (!motivo.trim() || motivo.trim().length > 200) {
      setErroForm('Informe o motivo (até 200 caracteres).');
      return;
    }
    if (
      tipoExtra === 'EXTRA' &&
      extrasInfo?.noTop3 &&
      extrasInfo.extrasRestantes !== null &&
      num > extrasInfo.extrasRestantes
    ) {
      setErroForm(
        formatarMensagemErro('LIMITE_EXTRAS_EXCEDIDO', {
          extrasRestantes: extrasInfo.extrasRestantes,
        })
      );
      return;
    }
    solicitarConfirmacao(
      `Conceder ${num} dracmas (${tipoExtra === 'EXTRA' ? 'Extra' : 'Desafio'})?`,
      `Motivo: ${motivo.trim()}`,
      async () => {
        await apiConcederDracmas(alunoId, {
          tipo: tipoExtra,
          valor: num,
          motivo: motivo.trim(),
        });
        mostrarToast('Dracmas concedidas.', 'sucesso');
        limparFormulario();
        await carregarDadosAluno(alunoId);
      }
    );
  }

  async function aoSubmeterSaldoInicial(e: React.FormEvent) {
    e.preventDefault();
    setErroForm(null);
    const num = Number(valor);
    if (!Number.isInteger(num) || num < 1) {
      setErroForm('Informe um valor inteiro maior ou igual a 1.');
      return;
    }
    solicitarConfirmacao(
      `Lançar saldo inicial de ${num} dracmas?`,
      'O saldo inicial normalmente é lançado uma única vez.',
      async () => {
        try {
          await apiSaldoInicial(alunoId, { valor: num });
          mostrarToast('Saldo inicial lançado.', 'sucesso');
          limparFormulario();
          await carregarDadosAluno(alunoId);
        } catch (err) {
          if (err instanceof ErroApiException && err.codigo === 'SALDO_INICIAL_JA_LANCADO') {
            setConfirmarSaldoInicial(num);
            return;
          }
          throw err;
        }
      }
    );
  }

  async function aoSubmeterAjusteOuRemocao(e: React.FormEvent, tipo: 'AJUSTE' | 'REMOCAO') {
    e.preventDefault();
    setErroForm(null);
    const num = Number(valor);
    if (!Number.isInteger(num) || num < 1) {
      setErroForm('Informe um valor inteiro maior ou igual a 1.');
      return;
    }
    if (!motivo.trim()) {
      setErroForm('Informe o motivo.');
      return;
    }
    if (tipo === 'REMOCAO' && saldo !== null && num > saldo) {
      setErroForm(`O aluno tem só ${saldo} dracmas. Remova no máximo esse valor.`);
      return;
    }
    solicitarConfirmacao(
      tipo === 'AJUSTE'
        ? `Creditar ajuste de +${num} dracmas?`
        : `Remover ${num} dracmas do saldo?`,
      `Motivo: ${motivo.trim()}`,
      async () => {
        if (tipo === 'AJUSTE') {
          await apiAjusteDracmas(alunoId, { valor: num, motivo: motivo.trim() });
          mostrarToast('Ajuste de crédito lançado.', 'sucesso');
        } else {
          await apiRemocaoDracmas(alunoId, { valor: num, motivo: motivo.trim() });
          mostrarToast('Remoção de dracmas lançada.', 'sucesso');
        }
        limparFormulario();
        await carregarDadosAluno(alunoId);
      }
    );
  }

  async function executarOperacaoConfirmada() {
    if (!confirmarOperacao) return;
    setOcupado(true);
    try {
      await confirmarOperacao.acao();
      setConfirmarOperacao(null);
    } catch (err) {
      const msg =
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO');
      setErroForm(msg);
      mostrarToast(msg, 'erro');
      setConfirmarOperacao(null);
    } finally {
      setOcupado(false);
    }
  }

  async function confirmarSegundoSaldoInicial() {
    if (confirmarSaldoInicial === null) return;
    setOcupado(true);
    try {
      await apiSaldoInicial(alunoId, { valor: confirmarSaldoInicial, confirmar: true });
      mostrarToast('Saldo inicial lançado.', 'sucesso');
      setConfirmarSaldoInicial(null);
      limparFormulario();
      await carregarDadosAluno(alunoId);
    } catch (err) {
      if (err instanceof ErroApiException) {
        mostrarToast(formatarMensagemErro(err.codigo, err.detalhes, err.message), 'erro');
      }
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        titulo="Dracmas"
        subtitulo="Conceda extras, desafios, saldo inicial, ajustes e remoções"
      />

      {carregando ? (
        <SkeletonLista quantidade={4} />
      ) : erro ? (
        <ErrorState mensagem={erro} aoTentarNovamente={carregarAlunos} />
      ) : alunos.length === 0 ? (
        <EmptyState
          icone={Users}
          titulo="Nenhum aluno ativo cadastrado"
          descricao="Cadastre pelo menos um aluno ativo para lançar extras, desafios ou ajustes de dracmas."
          acao={
            <Link to="/alunos">
              <Button>Ir para Alunos</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 flex flex-col md:flex-row md:items-end justify-between gap-4 shadow-[var(--shadow-sm)]">
            <div className="w-full md:max-w-sm">
              <Select
                label="Selecionar aluno"
                value={alunoId}
                onChange={(e) => aoTrocarAluno(e.target.value)}
                options={alunos.map((a) => ({
                  value: a.id,
                  label: `${a.nome} (@${a.nomeUsuario})`,
                }))}
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {saldo !== null && (
                <div className="rounded-[var(--radius-md)] bg-[var(--color-panel)] text-white px-4 py-2.5">
                  <p className="text-xs text-white/80">Saldo atual</p>
                  <p className="text-xl font-bold tabular-nums">
                    {formatarNumeroInteiro(saldo)} dracmas
                  </p>
                </div>
              )}

              {extrasInfo && extrasInfo.noTop3 && (
                <div className="rounded-[var(--radius-md)] border border-[var(--color-warning)] px-4 py-2.5">
                  <p className="text-xs font-semibold text-[var(--color-warning)]">
                    Aluno no Top 3
                  </p>
                  <p className="text-sm font-bold tabular-nums text-[var(--color-text)]">
                    Restam {extrasInfo.extrasRestantes ?? 0} de {extrasInfo.limite ?? 0} extras
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
              <Tabs
                value={aba}
                onValueChange={(v) => {
                  setAba(v);
                  setErroForm(null);
                }}
                tabs={[
                  { value: 'extra', label: 'Extra / Desafio' },
                  { value: 'inicial', label: 'Saldo inicial' },
                  { value: 'ajuste', label: 'Ajuste (+)' },
                  { value: 'remocao', label: 'Remoção (-)' },
                ]}
              >
                <TabContent value="extra" className="mt-4">
                  <form onSubmit={aoSubmeterExtra} className="flex flex-col gap-4">
                    <Select
                      label="Tipo"
                      value={tipoExtra}
                      onChange={(e) => setTipoExtra(e.target.value as 'EXTRA' | 'DESAFIO')}
                      options={[
                        { value: 'EXTRA', label: 'Extra (sujeito ao limite do top 3)' },
                        { value: 'DESAFIO', label: 'Desafio' },
                      ]}
                    />
                    <TextField
                      label="Quantidade de dracmas"
                      type="number"
                      min={1}
                      step={1}
                      value={valor}
                      onChange={(e) => setValor(e.target.value)}
                      required
                    />
                    <TextField
                      label="Motivo"
                      value={motivo}
                      onChange={(e) => setMotivo(e.target.value)}
                      maxLength={200}
                      required
                    />
                    {erroForm && (
                      <p role="alert" className="text-sm font-medium text-[var(--color-error)]">
                        {erroForm}
                      </p>
                    )}
                    <Button type="submit" loading={ocupado}>
                      Conceder dracmas
                    </Button>
                  </form>
                </TabContent>

                <TabContent value="inicial" className="mt-4">
                  <form onSubmit={aoSubmeterSaldoInicial} className="flex flex-col gap-4">
                    <TextField
                      label="Valor do saldo inicial"
                      type="number"
                      min={1}
                      step={1}
                      value={valor}
                      onChange={(e) => setValor(e.target.value)}
                      required
                    />
                    {erroForm && (
                      <p role="alert" className="text-sm font-medium text-[var(--color-error)]">
                        {erroForm}
                      </p>
                    )}
                    <Button type="submit" loading={ocupado}>
                      Lançar saldo inicial
                    </Button>
                  </form>
                </TabContent>

                <TabContent value="ajuste" className="mt-4">
                  <form
                    onSubmit={(e) => aoSubmeterAjusteOuRemocao(e, 'AJUSTE')}
                    className="flex flex-col gap-4"
                  >
                    <TextField
                      label="Valor do crédito"
                      type="number"
                      min={1}
                      step={1}
                      value={valor}
                      onChange={(e) => setValor(e.target.value)}
                      required
                    />
                    <TextField
                      label="Motivo do ajuste"
                      value={motivo}
                      onChange={(e) => setMotivo(e.target.value)}
                      required
                    />
                    {erroForm && (
                      <p role="alert" className="text-sm font-medium text-[var(--color-error)]">
                        {erroForm}
                      </p>
                    )}
                    <Button type="submit" loading={ocupado}>
                      Creditar ajuste
                    </Button>
                  </form>
                </TabContent>

                <TabContent value="remocao" className="mt-4">
                  <form
                    onSubmit={(e) => aoSubmeterAjusteOuRemocao(e, 'REMOCAO')}
                    className="flex flex-col gap-4"
                  >
                    <TextField
                      label="Valor a remover"
                      type="number"
                      min={1}
                      max={saldo ?? undefined}
                      step={1}
                      value={valor}
                      onChange={(e) => setValor(e.target.value)}
                      hint={
                        saldo !== null
                          ? `Saldo disponível: ${formatarNumeroInteiro(saldo)} dracmas.`
                          : 'Não pode ultrapassar o saldo atual do aluno.'
                      }
                      required
                    />
                    <TextField
                      label="Motivo da remoção"
                      value={motivo}
                      onChange={(e) => setMotivo(e.target.value)}
                      required
                    />
                    {erroForm && (
                      <p role="alert" className="text-sm font-medium text-[var(--color-error)]">
                        {erroForm}
                      </p>
                    )}
                    <Button type="submit" variant="danger" loading={ocupado}>
                      Remover dracmas
                    </Button>
                  </form>
                </TabContent>
              </Tabs>
            </div>

            <div className="lg:col-span-6 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
              <h2 className="text-base font-bold text-[var(--color-text)] mb-3">
                Últimos lançamentos
              </h2>
              {carregandoAluno ? (
                <SkeletonLista quantidade={4} />
              ) : !extrato || extrato.content.length === 0 ? (
                <EmptyState
                  compacto
                  icone={Coins}
                  titulo="Sem lançamentos recentes"
                  descricao="As movimentações de dracmas deste aluno aparecerão aqui."
                />
              ) : (
                <div>
                  {extrato.content.map((item) => (
                    <ExtratoItemRow key={item.id} item={item} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Confirmação geral */}
      <Dialog
        open={Boolean(confirmarOperacao)}
        onOpenChange={(v) => !v && setConfirmarOperacao(null)}
        title={confirmarOperacao?.titulo ?? ''}
        description={confirmarOperacao?.descricao}
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setConfirmarOperacao(null)}>
            Cancelar
          </Button>
          <Button loading={ocupado} onClick={executarOperacaoConfirmada}>
            Confirmar
          </Button>
        </div>
      </Dialog>

      {/* Confirmação de saldo inicial duplicado */}
      <Dialog
        open={confirmarSaldoInicial !== null}
        onOpenChange={(v) => !v && setConfirmarSaldoInicial(null)}
        title="Saldo inicial já lançado"
        description={formatarMensagemErro('SALDO_INICIAL_JA_LANCADO')}
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setConfirmarSaldoInicial(null)}>
            Cancelar
          </Button>
          <Button loading={ocupado} onClick={confirmarSegundoSaldoInicial}>
            Confirmar novo saldo inicial
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
