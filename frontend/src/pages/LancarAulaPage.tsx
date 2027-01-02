import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCheck,
  Copy,
  SearchX,
  UserPlus,
  Users,
} from 'lucide-react';
import { ErroApiException } from '../api/cliente';
import {
  apiCriteriosAulaAnterior,
  apiFrequenciasDaAula,
  apiLancarCriterios,
  apiListarAulas,
  apiListarCriterios,
  apiListarVisitantes,
  apiObterAula,
  apiRegistrarVisita,
  apiSalvarFrequencias,
} from '../api/endpoints';
import type {
  Aula,
  Criterio,
  ItemFrequenciaReal,
  Situacao,
  Visitante,
} from '../api/tipos';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { Select, TextField } from '../components/ui/FormFields';
import { PageHeader } from '../components/ui/PageHeader';
import { BannerAviso, EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { StudentAttendanceCard } from '../components/ui/StudentAttendanceCard';
import { useToast } from '../components/ui/Toast';
import { formatarMensagemErro, TEXTOS_UX } from '../mensagens';
import {
  alternarCriterioComExclusividade,
  calcularResumoAula,
  dataAtualRecife,
  diaSemanaDeData,
  formatarDataCalendario,
  formatarDataCurta,
} from '../utils/formatters';

export function LancarAulaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { mostrarToast } = useToast();

  const [aulas, setAulas] = useState<Aula[]>([]);
  const [aulaAtual, setAulaAtual] = useState<Aula | null>(null);
  const [catalogoCriterios, setCatalogoCriterios] = useState<Criterio[]>([]);
  const [originais, setOriginais] = useState<ItemFrequenciaReal[]>([]);
  const [rascunho, setRascunho] = useState<ItemFrequenciaReal[]>([]);
  const [busca, setBusca] = useState('');

  const [carregandoLista, setCarregandoLista] = useState(true);
  const [carregandoAula, setCarregandoAula] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvandoFreq, setSalvandoFreq] = useState(false);
  const [salvandoCrit, setSalvandoCrit] = useState(false);

  // Avisos contextuais
  const [resumoRepeticao, setResumoRepeticao] = useState<string | null>(null);
  const [errosPorAluno, setErrosPorAluno] = useState<Record<string, string>>({});

  // Diálogos
  const [aulaPendenteTroca, setAulaPendenteTroca] = useState<string | null>(null);
  const [avisoRetirarPresenca, setAvisoRetirarPresenca] = useState<{
    alunoId: string;
    novaSituacao: Situacao;
  } | null>(null);
  const [erroSaldoInsuficiente, setErroSaldoInsuficiente] = useState<{
    mensagem: string;
  } | null>(null);
  const [perguntarEncerrarTrimestre, setPerguntarEncerrarTrimestre] = useState(false);

  // Modal Visitante da aula
  const [modalVisitante, setModalVisitante] = useState(false);
  const [visitantesExistentes, setVisitantesExistentes] = useState<Visitante[]>([]);
  const [visAlunoId, setVisAlunoId] = useState('');
  const [visModo, setVisModo] = useState<'NOVO' | 'EXISTENTE'>('NOVO');
  const [visExistenteId, setVisExistenteId] = useState('');
  const [visNovoNome, setVisNovoNome] = useState('');
  const [visNovoConvertido, setVisNovoConvertido] = useState(false);
  const [salvandoVis, setSalvandoVis] = useState(false);

  const aulaIdSelecionada = searchParams.get('aulaId') ?? '';

  const carregarBase = useCallback(async () => {
    setCarregandoLista(true);
    setErro(null);
    try {
      const hoje = dataAtualRecife();
      const [ano, mes, dia] = hoje.split('-').map(Number);
      const de = new Date(ano, mes - 3, dia).toISOString().slice(0, 10);
      const ate = new Date(ano, mes + 1, dia).toISOString().slice(0, 10);

      const [listaAulas, listaCriterios] = await Promise.all([
        apiListarAulas({ de, ate }),
        apiListarCriterios(),
      ]);
      const ativas = listaAulas
        .filter((a) => a.status === 'ATIVA')
        .sort((a, b) => b.data.localeCompare(a.data));
      setAulas(ativas);
      setCatalogoCriterios(listaCriterios);

      if (!aulaIdSelecionada && ativas.length > 0) {
        const passadasOuHoje = ativas.filter((a) => a.data <= hoje);
        const padrao = passadasOuHoje[0] ?? ativas[ativas.length - 1];
        setSearchParams({ aulaId: padrao.id }, { replace: true });
      }
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErro(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setCarregandoLista(false);
    }
  }, [aulaIdSelecionada, setSearchParams]);

  useEffect(() => {
    void carregarBase();
  }, [carregarBase]);

  const carregarAula = useCallback(async (id: string) => {
    if (!id) return;
    setCarregandoAula(true);
    setErro(null);
    setResumoRepeticao(null);
    setErrosPorAluno({});
    try {
      const [aulaObj, itens] = await Promise.all([apiObterAula(id), apiFrequenciasDaAula(id)]);
      setAulaAtual(aulaObj);
      setOriginais(itens);
      setRascunho(itens.map((i) => ({ ...i, criterios: [...i.criterios] })));
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErro(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setCarregandoAula(false);
    }
  }, []);

  useEffect(() => {
    if (aulaIdSelecionada) {
      void carregarAula(aulaIdSelecionada);
    }
  }, [aulaIdSelecionada, carregarAula]);

  const aulaCancelada = aulaAtual?.status === 'CANCELADA';

  const mapaOriginais = useMemo(
    () => new Map(originais.map((o) => [o.alunoId, o])),
    [originais]
  );

  const frequenciasAlteradas = useMemo(() => {
    return rascunho.filter((item) => {
      if (!item.situacao) return false;
      const orig = mapaOriginais.get(item.alunoId);
      return orig?.situacao !== item.situacao;
    });
  }, [rascunho, mapaOriginais]);

  const criteriosNovos = useMemo(() => {
    const lista: { alunoId: string; criterio: string }[] = [];
    for (const item of rascunho) {
      if (item.situacao !== 'P') continue;
      const orig = mapaOriginais.get(item.alunoId);
      const jaLancados = new Set(orig?.criterios ?? []);
      for (const cod of item.criterios) {
        if (!jaLancados.has(cod)) {
          lista.push({ alunoId: item.alunoId, criterio: cod });
        }
      }
    }
    return lista;
  }, [rascunho, mapaOriginais]);

  const temRascunhoNaoSalvo = frequenciasAlteradas.length > 0 || criteriosNovos.length > 0;

  useEffect(() => {
    const aoSair = (e: BeforeUnloadEvent) => {
      if (temRascunhoNaoSalvo) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', aoSair);
    return () => window.removeEventListener('beforeunload', aoSair);
  }, [temRascunhoNaoSalvo]);

  const resumo = useMemo(
    () => calcularResumoAula(rascunho, catalogoCriterios),
    [rascunho, catalogoCriterios]
  );

  const itensFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return rascunho;
    return rascunho.filter(
      (i) =>
        i.nomeUsuario.toLowerCase().includes(q) ||
        (i.nome && i.nome.toLowerCase().includes(q))
    );
  }, [rascunho, busca]);

  function aplicarSituacao(alunoId: string, novaSituacao: Situacao) {
    setErrosPorAluno((prev) => {
      if (!prev[alunoId]) return prev;
      const copy = { ...prev };
      delete copy[alunoId];
      return copy;
    });
    setRascunho((prev) =>
      prev.map((item) => {
        if (item.alunoId !== alunoId) return item;
        const orig = mapaOriginais.get(alunoId);
        return {
          ...item,
          situacao: novaSituacao,
          criterios: novaSituacao === 'P' ? item.criterios : orig?.criterios ? [] : [],
        };
      })
    );
  }

  function aoMudarSituacao(alunoId: string, novaSituacao: Situacao) {
    if (aulaCancelada) return;
    const orig = mapaOriginais.get(alunoId);
    const atual = rascunho.find((i) => i.alunoId === alunoId);
    if (
      orig?.situacao === 'P' &&
      (novaSituacao === 'F' || novaSituacao === 'FJ') &&
      atual?.situacao === 'P'
    ) {
      setAvisoRetirarPresenca({ alunoId, novaSituacao });
      return;
    }
    aplicarSituacao(alunoId, novaSituacao);
  }

  function aoAlternarCriterio(alunoId: string, codigoCriterio: string) {
    if (aulaCancelada) return;
    const itemAtual = rascunho.find((i) => i.alunoId === alunoId);
    if (itemAtual && itemAtual.situacao !== 'P') {
      setErrosPorAluno((prev) => ({
        ...prev,
        [alunoId]: formatarMensagemErro('ALUNO_NAO_PRESENTE'),
      }));
      return;
    }
    setRascunho((prev) =>
      prev.map((item) => {
        if (item.alunoId !== alunoId || item.situacao !== 'P') return item;
        const orig = mapaOriginais.get(alunoId);
        if (orig?.criterios.includes(codigoCriterio)) return item;
        return {
          ...item,
          criterios: alternarCriterioComExclusividade(
            item.criterios,
            codigoCriterio,
            catalogoCriterios
          ),
        };
      })
    );
  }

  function marcarTodosPresentes() {
    if (aulaCancelada) return;
    setRascunho((prev) =>
      prev.map((item) => (item.situacao === null ? { ...item, situacao: 'P' } : item))
    );
    mostrarToast('Alunos sem registro marcados como P.', 'sucesso');
  }

  async function repetirCriteriosAnterior() {
    if (!aulaIdSelecionada || aulaCancelada) return;
    try {
      const res = await apiCriteriosAulaAnterior(aulaIdSelecionada);
      const lista = Array.isArray(res) ? res : res.itens ?? res.alunos ?? [];
      if (lista.length === 0) {
        mostrarToast('Não há aula anterior com critérios lançados para copiar.', 'aviso');
        return;
      }
      const dataAnt = Array.isArray(res)
        ? null
        : res.dataAulaAnterior ?? res.aulaAnteriorData ?? null;
      const tipoAnt = Array.isArray(res) ? aulaAtual?.tipo ?? 'EBD' : res.tipoAula ?? aulaAtual?.tipo ?? 'EBD';

      const mapaAnterior = new Map(lista.map((x) => [x.alunoId, x.criterios]));
      let copiados = 0;
      let ausentesFora = 0;
      let tinhaJaLancados = false;

      setRascunho((prev) =>
        prev.map((item) => {
          const ant = mapaAnterior.get(item.alunoId);
          if (!ant || ant.length === 0) return item;
          if (item.situacao !== 'P') {
            ausentesFora += 1;
            return item;
          }
          const orig = new Set(mapaOriginais.get(item.alunoId)?.criterios ?? []);
          if (orig.size > 0) tinhaJaLancados = true;
          copiados += 1;
          let combinados = [...item.criterios];
          for (const cod of ant) {
            if (!orig.has(cod) && !combinados.includes(cod)) {
              combinados = alternarCriterioComExclusividade(combinados, cod, catalogoCriterios);
            }
          }
          return { ...item, criterios: combinados };
        })
      );

      const rotuloData = dataAnt ? formatarDataCurta(dataAnt) : 'anterior';
      const partesResumo = [
        `Critérios da ${tipoAnt} de ${rotuloData} copiados para ${copiados} aluno(s). Revise e salve.`,
      ];
      if (ausentesFora > 0) {
        partesResumo.push(`${ausentesFora} aluno(s) ficaram de fora por estarem ausentes hoje.`);
      }
      if (tinhaJaLancados) {
        partesResumo.push(
          'Esta aula já tem critérios lançados. Os repetidos foram mantidos, sem duplicar.'
        );
      }
      const textoFinal = partesResumo.join(' ');
      setResumoRepeticao(textoFinal);
      mostrarToast(
        `Critérios da ${tipoAnt} de ${rotuloData} copiados para ${copiados} alunos. Revise e salve.`,
        'sucesso'
      );
    } catch (err) {
      if (err instanceof ErroApiException && err.status === 404) {
        mostrarToast('Não há aula anterior com critérios lançados para copiar.', 'aviso');
      } else if (err instanceof ErroApiException) {
        mostrarToast(formatarMensagemErro(err.codigo, err.detalhes, err.message), 'erro');
      } else {
        mostrarToast('Não há aula anterior com critérios lançados para copiar.', 'aviso');
      }
    }
  }

  async function aoSalvarFrequencia(semAjusteDeDracmas = false) {
    if (!aulaIdSelecionada || frequenciasAlteradas.length === 0 || aulaCancelada) return;
    setSalvandoFreq(true);
    const itensPayload = frequenciasAlteradas.map((i) => ({
      alunoId: i.alunoId,
      situacao: i.situacao as Situacao,
      ...(semAjusteDeDracmas ? { semAjusteDeDracmas: true } : {}),
    }));

    try {
      await apiSalvarFrequencias(aulaIdSelecionada, { itens: itensPayload });
      mostrarToast(
        criteriosNovos.length === 0
          ? 'Aula registrada. Os alunos já foram avisados das dracmas.'
          : 'Frequência salva! Agora clique em "Salvar critérios".',
        'sucesso'
      );
      setErroSaldoInsuficiente(null);
      await carregarAula(aulaIdSelecionada);
      if (aulaAtual?.ultimaDoTrimestre) {
        setPerguntarEncerrarTrimestre(true);
      }
    } catch (err) {
      if (err instanceof ErroApiException && err.codigo === 'SALDO_INSUFICIENTE') {
        setErroSaldoInsuficiente({
          mensagem: formatarMensagemErro(err.codigo, err.detalhes, err.message),
        });
      } else if (err instanceof ErroApiException) {
        mostrarToast(formatarMensagemErro(err.codigo, err.detalhes, err.message), 'erro');
      } else {
        mostrarToast(formatarMensagemErro('ERRO_INTERNO'), 'erro');
      }
    } finally {
      setSalvandoFreq(false);
    }
  }

  async function aoSalvarCriterios() {
    if (!aulaIdSelecionada || criteriosNovos.length === 0 || aulaCancelada) return;
    setSalvandoCrit(true);
    setErrosPorAluno({});
    try {
      await apiLancarCriterios(aulaIdSelecionada, { lancamentos: criteriosNovos });
      mostrarToast('Aula registrada. Os alunos já foram avisados das dracmas.', 'sucesso');
      await carregarAula(aulaIdSelecionada);
      if (aulaAtual?.ultimaDoTrimestre) {
        setPerguntarEncerrarTrimestre(true);
      }
    } catch (err) {
      if (err instanceof ErroApiException) {
        const msg = formatarMensagemErro(err.codigo, err.detalhes, err.message);
        const alunoErroId =
          typeof err.detalhes?.alunoId === 'string' ? err.detalhes.alunoId : null;
        if (alunoErroId) {
          setErrosPorAluno({ [alunoErroId]: msg });
        }
        if (err.codigo === 'CRITERIO_DUPLICADO') {
          mostrarToast(msg, 'aviso');
          await carregarAula(aulaIdSelecionada);
        } else {
          mostrarToast(msg, 'erro');
        }
      } else {
        mostrarToast(formatarMensagemErro('ERRO_INTERNO'), 'erro');
      }
    } finally {
      setSalvandoCrit(false);
    }
  }

  async function abrirModalVisitante() {
    setModalVisitante(true);
    if (rascunho.length > 0 && !visAlunoId) {
      setVisAlunoId(rascunho[0].alunoId);
    }
    try {
      const res = await apiListarVisitantes({ page: 0, size: 100 });
      setVisitantesExistentes(res.content);
      if (res.content.length > 0 && !visExistenteId) {
        setVisExistenteId(res.content[0].id);
      }
    } catch {
      // Lista opcional
    }
  }

  async function aoRegistrarVisitaNaAula(e: React.FormEvent) {
    e.preventDefault();
    if (!aulaIdSelecionada || !visAlunoId) return;
    if (visModo === 'NOVO' && !visNovoNome.trim()) {
      mostrarToast('Informe o nome do visitante.', 'erro');
      return;
    }
    setSalvandoVis(true);
    try {
      const res = await apiRegistrarVisita({
        aulaId: aulaIdSelecionada,
        alunoId: visAlunoId,
        ...(visModo === 'EXISTENTE'
          ? { visitanteId: visExistenteId }
          : { novoVisitante: { nome: visNovoNome.trim(), convertido: visNovoConvertido } }),
      });
      if (res.creditouDracmas) {
        mostrarToast(`Visita registrada: +${res.dracmas} dracmas para quem trouxe.`, 'sucesso');
      } else {
        mostrarToast(
          'Visita registrada (sem crédito de dracmas pois o aluno já trouxe visitante neste trimestre).',
          'aviso'
        );
      }
      if (res.decisaoPendenteId) {
        mostrarToast('3ª visita atingida! Decisão pendente criada na tela de Visitantes.', 'aviso');
      }
      setModalVisitante(false);
      setVisNovoNome('');
      setVisNovoConvertido(false);
    } catch (err) {
      if (err instanceof ErroApiException) {
        mostrarToast(formatarMensagemErro(err.codigo, err.detalhes, err.message), 'erro');
      } else {
        mostrarToast(formatarMensagemErro('ERRO_INTERNO'), 'erro');
      }
    } finally {
      setSalvandoVis(false);
    }
  }

  function trocarAulaSelecionada(novoId: string) {
    if (temRascunhoNaoSalvo) {
      setAulaPendenteTroca(novoId);
      return;
    }
    setSearchParams({ aulaId: novoId });
  }

  return (
    <div className="pb-28">
      <PageHeader
        titulo="Lançar aula"
        subtitulo={
          aulaAtual
            ? `${aulaAtual.tipo} · ${diaSemanaDeData(aulaAtual.data)} ${formatarDataCalendario(aulaAtual.data)}`
            : 'Selecione uma aula'
        }
        acoes={
          aulaAtual && !aulaCancelada ? (
            <Button variant="outline" size="sm" onClick={abrirModalVisitante}>
              <UserPlus className="w-4 h-4" />
              Visitante da aula
            </Button>
          ) : undefined
        }
      />

      {carregandoLista ? (
        <SkeletonLista quantidade={5} />
      ) : erro ? (
        <ErrorState mensagem={erro} aoTentarNovamente={carregarBase} />
      ) : aulas.length === 0 ? (
        <EmptyState
          icone={CalendarPlus}
          titulo="Nenhuma aula disponível"
          descricao="Crie ou gere aulas no calendário para lançar frequência e critérios."
          acao={<Button onClick={() => navigate('/calendario')}>Ir para o calendário</Button>}
        />
      ) : (
        <>
          {aulaCancelada && (
            <BannerAviso
              tipo="erro"
              titulo="Aula cancelada"
              descricao={formatarMensagemErro('AULA_CANCELADA')}
              className="mb-4"
            />
          )}

          <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 mb-5 flex flex-col gap-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Select
                label="Aula"
                value={aulaIdSelecionada}
                onChange={(e) => trocarAulaSelecionada(e.target.value)}
                options={aulas.map((a) => ({
                  value: a.id,
                  label: `${a.tipo} · ${formatarDataCalendario(a.data)}${a.ultimaDoTrimestre ? ' (Última)' : ''}`,
                }))}
              />

              <TextField
                label="Buscar aluno na lista"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Filtrar por nome ou @usuário"
              />
            </div>

            {!aulaCancelada && (
              <div className="flex flex-wrap gap-2 pt-1">
                <Button size="sm" variant="outline" onClick={marcarTodosPresentes}>
                  <CheckCheck className="w-4 h-4" />
                  Marcar todos P
                </Button>
                <Button size="sm" variant="outline" onClick={repetirCriteriosAnterior}>
                  <Copy className="w-4 h-4" />
                  Repetir critérios da aula anterior
                </Button>
              </div>
            )}

            {resumoRepeticao && (
              <BannerAviso tipo="info" titulo="Critérios copiados" descricao={resumoRepeticao} />
            )}
          </div>

          {carregandoAula ? (
            <SkeletonLista quantidade={6} />
          ) : itensFiltrados.length === 0 ? (
            <EmptyState
              icone={busca.trim() ? SearchX : Users}
              titulo={
                busca.trim()
                  ? 'Nenhum aluno encontrado na busca'
                  : 'Nenhum aluno ativo para esta aula'
              }
              descricao={
                busca.trim()
                  ? `Não há alunos correspondentes a "${busca.trim()}".`
                  : 'Cadastre alunos ativos para registrar frequência nesta aula.'
              }
              acao={
                busca.trim() ? (
                  <Button variant="outline" onClick={() => setBusca('')}>
                    Limpar busca
                  </Button>
                ) : (
                  <Button variant="outline" onClick={() => navigate('/alunos')}>
                    Ir para Alunos
                  </Button>
                )
              }
            />
          ) : (
            <>
              {/* Celular: Cartões */}
              <div className="md:hidden flex flex-col gap-3">
                {itensFiltrados.map((item) => {
                  const orig = mapaOriginais.get(item.alunoId);
                  return (
                    <StudentAttendanceCard
                      key={item.alunoId}
                      item={item}
                      criteriosCatalogo={catalogoCriterios}
                      criteriosJaLancados={new Set(orig?.criterios ?? [])}
                      erroLinha={errosPorAluno[item.alunoId] ?? null}
                      onMudarSituacao={aoMudarSituacao}
                      onAlternarCriterio={aoAlternarCriterio}
                      modo="card"
                    />
                  );
                })}
              </div>

              {/* PC: Tabela */}
              <div className="hidden md:block rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-muted)]/60 text-xs font-semibold text-[var(--color-text-muted)]">
                      <th className="py-3 px-3">Aluno</th>
                      <th className="py-3 px-3">Situação</th>
                      <th className="py-3 px-3">Critérios</th>
                      <th className="py-3 px-3 text-right">Dracmas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {itensFiltrados.map((item) => {
                      const orig = mapaOriginais.get(item.alunoId);
                      return (
                        <StudentAttendanceCard
                          key={item.alunoId}
                          item={item}
                          criteriosCatalogo={catalogoCriterios}
                          criteriosJaLancados={new Set(orig?.criterios ?? [])}
                          erroLinha={errosPorAluno[item.alunoId] ?? null}
                          onMudarSituacao={aoMudarSituacao}
                          onAlternarCriterio={aoAlternarCriterio}
                          modo="linha"
                        />
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}

      {/* Rodapé fixo com resumo e ações */}
      {aulaAtual && !aulaCancelada && (
        <div className="fixed bottom-0 left-0 lg:left-64 right-0 z-30 border-t border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur-md px-4 py-3 shadow-[var(--shadow-md)]">
          <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm font-semibold text-[var(--color-text)] tabular-nums">
              Resumo: {resumo.p} P · {resumo.f} F · {resumo.fj} FJ · {resumo.totalDracmas} dracmas
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                loading={salvandoFreq}
                disabled={frequenciasAlteradas.length === 0}
                onClick={() => aoSalvarFrequencia(false)}
              >
                Salvar frequência ({frequenciasAlteradas.length})
              </Button>
              <Button
                loading={salvandoCrit}
                disabled={criteriosNovos.length === 0}
                onClick={aoSalvarCriterios}
              >
                Salvar critérios ({criteriosNovos.length})
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Diálogo: rascunho não salvo ao trocar aula */}
      <Dialog
        open={Boolean(aulaPendenteTroca)}
        onOpenChange={(v) => !v && setAulaPendenteTroca(null)}
        title="Sair sem salvar?"
        description={TEXTOS_UX.rascunhoNaoSalvo}
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setAulaPendenteTroca(null)}>
            Continuar aqui
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (aulaPendenteTroca) {
                const proximoId = aulaPendenteTroca;
                setAulaPendenteTroca(null);
                setSearchParams({ aulaId: proximoId });
              }
            }}
          >
            Trocar de aula
          </Button>
        </div>
      </Dialog>

      {/* Diálogo: confirmar troca P -> F/FJ */}
      <Dialog
        open={Boolean(avisoRetirarPresenca)}
        onOpenChange={(v) => !v && setAvisoRetirarPresenca(null)}
        title="Retirar presença?"
        description="A presença e os critérios deste aluno nesta aula serão retirados."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setAvisoRetirarPresenca(null)}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (avisoRetirarPresenca) {
                aplicarSituacao(avisoRetirarPresenca.alunoId, avisoRetirarPresenca.novaSituacao);
                setAvisoRetirarPresenca(null);
              }
            }}
          >
            Confirmar alteração
          </Button>
        </div>
      </Dialog>

      {/* Diálogo: SALDO_INSUFICIENTE ao retirar presença */}
      <Dialog
        open={Boolean(erroSaldoInsuficiente)}
        onOpenChange={(v) => !v && setErroSaldoInsuficiente(null)}
        title="Saldo insuficiente para estorno"
        description={erroSaldoInsuficiente?.mensagem}
      >
        <div className="flex items-start gap-2.5 text-sm text-[var(--color-text-muted)] mb-4">
          <AlertTriangle className="w-5 h-5 text-[var(--color-warning)] shrink-0" />
          <p>
            Você pode corrigir a frequência sem mexer nas dracmas agora e remover o valor à parte
            na tela de Dracmas.
          </p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={() => setErroSaldoInsuficiente(null)}>
            Cancelar
          </Button>
          <Button loading={salvandoFreq} onClick={() => aoSalvarFrequencia(true)}>
            Corrigir sem ajuste e remover dracmas à parte
          </Button>
        </div>
      </Dialog>

      {/* Diálogo: Última aula do trimestre */}
      <Dialog
        open={perguntarEncerrarTrimestre}
        onOpenChange={setPerguntarEncerrarTrimestre}
        title="Última aula do trimestre"
        description="Esta aula está marcada como a última do trimestre. Quer encerrar o trimestre agora?"
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setPerguntarEncerrarTrimestre(false)}>
            Depois
          </Button>
          <Button
            onClick={() => {
              setPerguntarEncerrarTrimestre(false);
              navigate('/periodos');
            }}
          >
            Ir para Períodos
          </Button>
        </div>
      </Dialog>

      {/* Modal: Visitante da aula */}
      <Dialog
        open={modalVisitante}
        onOpenChange={setModalVisitante}
        title="Registrar visitante na aula"
      >
        <form onSubmit={aoRegistrarVisitaNaAula} className="flex flex-col gap-4">
          <Select
            label="Aluno que trouxe o visitante"
            value={visAlunoId}
            onChange={(e) => setVisAlunoId(e.target.value)}
            options={rascunho.map((a) => ({
              value: a.alunoId,
              label: a.nome ? `${a.nome} (@${a.nomeUsuario})` : `@${a.nomeUsuario}`,
            }))}
          />

          <Select
            label="Tipo de visitante"
            value={visModo}
            onChange={(e) => setVisModo(e.target.value as 'NOVO' | 'EXISTENTE')}
            options={[
              { value: 'NOVO', label: 'Novo visitante' },
              { value: 'EXISTENTE', label: 'Visitante já cadastrado' },
            ]}
          />

          {visModo === 'NOVO' ? (
            <>
              <TextField
                label="Nome do visitante"
                value={visNovoNome}
                onChange={(e) => setVisNovoNome(e.target.value)}
                required
              />
              <label className="flex items-center gap-2 min-h-[44px] text-sm font-medium text-[var(--color-text)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={visNovoConvertido}
                  onChange={(e) => setVisNovoConvertido(e.target.checked)}
                  className="w-5 h-5"
                />
                <span>Visitante convertido</span>
              </label>
            </>
          ) : (
            <Select
              label="Visitante"
              value={visExistenteId}
              onChange={(e) => setVisExistenteId(e.target.value)}
              options={
                visitantesExistentes.length > 0
                  ? visitantesExistentes.map((v) => ({
                      value: v.id,
                      label: `${v.nome} (${v.visitasNoTrimestre} visitas no trim.)`,
                    }))
                  : [{ value: '', label: 'Nenhum visitante cadastrado' }]
              }
            />
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalVisitante(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={salvandoVis}>
              Registrar visita
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
