import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  CalendarRange,
  ChevronDown,
  List,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  apiAtualizarEvento,
  apiCalendario,
  apiCancelarAula,
  apiCriarAula,
  apiCriarEvento,
  apiGerarAulas,
  apiMarcarUltimaDoTrimestre,
  apiRealocarAula,
  apiRemoverAula,
  apiRemoverEvento,
} from '../api/endpoints';
import type { Aula, CalendarioMes, Evento, TipoAula } from '../api/tipos';
import { ErroApiException } from '../api/cliente';
import { useAuth } from '../context/AuthContext';
import {
  dataAtualRecife,
  deslocarMes,
  formatarDataCalendario,
  mesAtualRecife,
} from '../utils/formatters';
import {
  filtrarItensCalendario,
  formatarNomeAtividade,
  obterCategoriasEventos,
} from '../utils/calendarioHelpers';
import { Button } from '../components/ui/Button';
import { CalendarListView } from '../components/ui/CalendarListView';
import { DayPanel } from '../components/ui/DayPanel';
import { Dialog } from '../components/ui/Dialog';
import { Select, TextArea, TextField } from '../components/ui/FormFields';
import { MonthCalendar } from '../components/ui/MonthCalendar';
import { ErrorState } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';

type ModoVisualizacao = 'GRADE' | 'LISTA';

const CAL_DIALOG_CLASSES =
  'cal-scope !bg-[var(--cal-surface)] !border-[var(--cal-border-subtle)] !text-[var(--cal-text)] [&_h2]:!text-[var(--cal-text)] [&>div:first-child_p]:!text-[var(--cal-text-secondary)] [&_label]:!text-[var(--cal-text)] [&_input]:!bg-[var(--cal-surface-elevated)] [&_input]:!border-[var(--cal-border-subtle)] [&_input]:!text-[var(--cal-text)] [&_textarea]:!bg-[var(--cal-surface-elevated)] [&_textarea]:!border-[var(--cal-border-subtle)] [&_textarea]:!text-[var(--cal-text)] [&_select]:!bg-[var(--cal-surface-elevated)] [&_select]:!border-[var(--cal-border-subtle)] [&_select]:!text-[var(--cal-text)]';

function CalendarioSkeleton() {
  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start"
      aria-label="Carregando calendário…"
      aria-busy="true"
    >
      <div className="lg:col-span-8 rounded-[18px] bg-[var(--cal-surface)] border border-[var(--cal-border-subtle)] p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="space-y-2">
            <div className="h-7 w-44 rounded-[8px] ebd-skeleton" />
            <div className="h-3.5 w-28 rounded-[5px] ebd-skeleton" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-10 w-16 rounded-[10px] ebd-skeleton" />
            <div className="h-10 w-24 rounded-[10px] ebd-skeleton" />
          </div>
        </div>
        <div className="grid grid-cols-7 gap-2 mb-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-4 rounded ebd-skeleton" />
          ))}
        </div>
        <div className="grid grid-cols-7 gap-2 rounded-[14px] bg-[var(--cal-board-bg)] p-2">
          {Array.from({ length: 35 }).map((_, i) => (
            <div
              key={i}
              className="min-h-[58px] sm:min-h-[96px] lg:min-h-[108px] rounded-[10px] sm:rounded-[12px] ebd-skeleton"
            />
          ))}
        </div>
      </div>
      <div className="lg:col-span-4 rounded-[18px] bg-[var(--cal-surface)] border border-[var(--cal-border-subtle)] p-4 sm:p-5 space-y-4">
        <div className="h-11 rounded-[10px] ebd-skeleton" />
        <div className="space-y-2 pb-4 border-b border-[var(--cal-border-subtle)]">
          <div className="h-3.5 w-24 rounded ebd-skeleton" />
          <div className="h-6 w-48 rounded ebd-skeleton" />
          <div className="h-3.5 w-32 rounded ebd-skeleton" />
        </div>
        <div className="h-28 rounded-[14px] ebd-skeleton" />
        <div className="h-20 rounded-[14px] ebd-skeleton" />
      </div>
    </div>
  );
}

export function CalendarioPage() {
  const { usuario } = useAuth();
  const { mostrarToast } = useToast();
  const navigate = useNavigate();

  const ehProfessor = usuario?.perfil === 'PROFESSOR';
  const hojeIso = useMemo(() => dataAtualRecife(), []);

  const [mes, setMes] = useState<string>(() => mesAtualRecife());
  const [calendario, setCalendario] = useState<CalendarioMes | null>(null);
  const [diaSelecionado, setDiaSelecionado] = useState<string>(() => dataAtualRecife());
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<unknown>(null);
  const [ocupado, setOcupado] = useState(false);

  // Barra de ferramentas (busca, categoria existente e alternância grade/lista)
  const [busca, setBusca] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('');
  const [modoVisualizacao, setModoVisualizacao] = useState<ModoVisualizacao>('GRADE');

  // Modais do professor
  const [modalGerar, setModalGerar] = useState(false);
  const [gerarInicio, setGerarInicio] = useState(`${mesAtualRecife()}-01`);
  const [gerarFim, setGerarFim] = useState(`${mesAtualRecife()}-28`);

  const [modalNovaAula, setModalNovaAula] = useState(false);
  const [novaAulaTipo, setNovaAulaTipo] = useState<TipoAula>('EBD');

  const [aulaRealocar, setAulaRealocar] = useState<Aula | null>(null);
  const [novaDataRealocar, setNovaDataRealocar] = useState('');

  const [aulaCancelar, setAulaCancelar] = useState<Aula | null>(null);
  const [aulaRemover, setAulaRemover] = useState<Aula | null>(null);

  const [modalEvento, setModalEvento] = useState<{ aberto: boolean; editando: Evento | null }>({
    aberto: false,
    editando: null,
  });
  const [evTitulo, setEvTitulo] = useState('');
  const [evDescricao, setEvDescricao] = useState('');
  const [evCategoria, setEvCategoria] = useState('');
  const [evCor, setEvCor] = useState('#6c5ce7');

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const dados = await apiCalendario(mes);
      setCalendario(dados);
    } catch (err) {
      setErro(err);
    } finally {
      setCarregando(false);
    }
  }, [mes]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const categoriasDisponiveis = useMemo(
    () => obterCategoriasEventos(calendario?.eventos ?? []),
    [calendario?.eventos]
  );

  useEffect(() => {
    if (categoriaFiltro && !categoriasDisponiveis.includes(categoriaFiltro)) {
      setCategoriaFiltro('');
    }
  }, [categoriaFiltro, categoriasDisponiveis]);

  const filtrando = Boolean(busca.trim() || categoriaFiltro);

  const itensFiltrados = useMemo(
    () =>
      filtrarItensCalendario(
        calendario?.aulas ?? [],
        calendario?.eventos ?? [],
        'TODOS',
        busca,
        categoriaFiltro
      ),
    [calendario?.aulas, calendario?.eventos, busca, categoriaFiltro]
  );

  function aoMudarMes(delta: number) {
    const proximo = deslocarMes(mes, delta);
    setMes(proximo);
    setDiaSelecionado(proximo === hojeIso.slice(0, 7) ? hojeIso : `${proximo}-01`);
  }

  function aoIrParaHoje() {
    const mesHoje = hojeIso.slice(0, 7);
    if (mes !== mesHoje) {
      setMes(mesHoje);
    }
    setDiaSelecionado(hojeIso);
  }

  function aoSelecionarDia(dataIso: string, mesDoDia?: string) {
    if (mesDoDia && mesDoDia !== mes) {
      setMes(mesDoDia);
    }
    setDiaSelecionado(dataIso);
  }

  function limparFiltros() {
    setBusca('');
    setCategoriaFiltro('');
  }

  function tratarErro(err: unknown) {
    if (err instanceof ErroApiException) {
      mostrarToast(
        err.message,
        'erro',
        err.codigo === 'SEM_PERIODO_PARA_DATA'
          ? { rotulo: 'Cadastrar em Períodos', para: '/periodos' }
          : undefined
      );
    } else {
      mostrarToast('Algo deu errado do nosso lado. Tente de novo em instantes.', 'erro');
    }
  }

  async function aoGerarAulas(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    try {
      const res = await apiGerarAulas({ inicio: gerarInicio, fim: gerarFim });
      mostrarToast(`${res?.criadas ?? 0} aulas geradas.`);
      setModalGerar(false);
      await carregar();
    } catch (err) {
      tratarErro(err);
    } finally {
      setOcupado(false);
    }
  }

  async function aoCriarAula(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    try {
      await apiCriarAula({ tipo: novaAulaTipo, data: diaSelecionado });
      mostrarToast('Aula criada.');
      setModalNovaAula(false);
      await carregar();
    } catch (err) {
      tratarErro(err);
    } finally {
      setOcupado(false);
    }
  }

  async function aoCancelarAula() {
    if (!aulaCancelar) return;
    setOcupado(true);
    try {
      await apiCancelarAula(aulaCancelar.id);
      mostrarToast('Aula cancelada.');
      setAulaCancelar(null);
      await carregar();
    } catch (err) {
      tratarErro(err);
    } finally {
      setOcupado(false);
    }
  }

  async function aoRealocarAula(e: React.FormEvent) {
    e.preventDefault();
    if (!aulaRealocar) return;
    setOcupado(true);
    try {
      await apiRealocarAula(aulaRealocar.id, novaDataRealocar);
      mostrarToast('Aula realocada.');
      setAulaRealocar(null);
      await carregar();
    } catch (err) {
      tratarErro(err);
    } finally {
      setOcupado(false);
    }
  }

  async function aoAlternarUltima(aula: Aula) {
    setOcupado(true);
    try {
      await apiMarcarUltimaDoTrimestre(aula.id, !aula.ultimaDoTrimestre);
      mostrarToast(
        !aula.ultimaDoTrimestre
          ? 'Marcada como última aula do trimestre.'
          : 'Marcação removida.'
      );
      await carregar();
    } catch (err) {
      tratarErro(err);
    } finally {
      setOcupado(false);
    }
  }

  async function aoRemoverAula() {
    if (!aulaRemover) return;
    setOcupado(true);
    try {
      await apiRemoverAula(aulaRemover.id);
      mostrarToast('Aula removida.');
      setAulaRemover(null);
      await carregar();
    } catch (err) {
      tratarErro(err);
    } finally {
      setOcupado(false);
    }
  }

  function abrirCriarEvento() {
    setEvTitulo('');
    setEvDescricao('');
    setEvCategoria('');
    setEvCor('#6c5ce7');
    setModalEvento({ aberto: true, editando: null });
  }

  function abrirEditarEvento(ev: Evento) {
    setEvTitulo(ev.titulo);
    setEvDescricao(ev.descricao ?? '');
    setEvCategoria(ev.categoria ?? '');
    setEvCor(ev.cor ?? '#6c5ce7');
    setModalEvento({ aberto: true, editando: ev });
  }

  async function aoSalvarEvento(e: React.FormEvent) {
    e.preventDefault();
    if (!evTitulo.trim()) {
      mostrarToast('Informe o título do evento.', 'erro');
      return;
    }
    setOcupado(true);
    try {
      if (modalEvento.editando) {
        await apiAtualizarEvento(modalEvento.editando.id, {
          titulo: evTitulo.trim(),
          data: modalEvento.editando.data,
          descricao: evDescricao.trim() || null,
          categoria: evCategoria.trim() || null,
          cor: evCor || null,
        });
        mostrarToast('Evento atualizado.');
      } else {
        await apiCriarEvento({
          titulo: evTitulo.trim(),
          data: diaSelecionado,
          descricao: evDescricao.trim() || null,
          categoria: evCategoria.trim() || null,
          cor: evCor || null,
        });
        mostrarToast('Evento criado.');
      }
      setModalEvento({ aberto: false, editando: null });
      await carregar();
    } catch (err) {
      tratarErro(err);
    } finally {
      setOcupado(false);
    }
  }

  async function aoRemoverEvento(ev: Evento) {
    setOcupado(true);
    try {
      await apiRemoverEvento(ev.id);
      mostrarToast('Evento removido.');
      await carregar();
    } catch (err) {
      tratarErro(err);
    } finally {
      setOcupado(false);
    }
  }

  const aulasDoDia = itensFiltrados.aulas.filter((a) => a.data === diaSelecionado);
  const eventosDoDia = itensFiltrados.eventos.filter((e) => e.data === diaSelecionado);

  const erroMensagem =
    erro instanceof ErroApiException
      ? erro.message
      : erro
        ? 'Algo deu errado do nosso lado. Tente de novo em instantes.'
        : '';

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Cabeçalho principal */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.025em] leading-[1.15] text-[var(--cal-text)]">
            Calendário
          </h1>
          <p className="text-[13px] sm:text-[14px] text-[var(--cal-text-secondary)] mt-1 leading-relaxed">
            EBD, Culto de Doutrina e eventos da juventude
          </p>
        </div>

        {ehProfessor && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/periodos')}
              className="!rounded-[10px] !border-[var(--cal-border-subtle)] !bg-[var(--cal-surface)] !text-[var(--cal-text)] hover:!border-[var(--cal-accent-primary)]/50 hover:!text-[var(--cal-accent-text)] whitespace-nowrap"
            >
              <CalendarRange className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Trimestres</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setModalGerar(true)}
              className="!rounded-[10px] !border-[var(--cal-border-subtle)] !bg-[var(--cal-surface)] !text-[var(--cal-text)] hover:!border-[var(--cal-accent-primary)]/50 hover:!text-[var(--cal-accent-text)] whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Gerar aulas</span>
            </Button>
            <Button
              size="sm"
              onClick={abrirCriarEvento}
              className="!rounded-[10px] !bg-[var(--cal-accent-primary)] hover:!bg-[var(--cal-accent-primary-hover)] !text-[var(--cal-on-primary)] whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Novo evento</span>
            </Button>
          </div>
        )}
      </header>

      {/* Barra de ferramentas moderna (pesquisa + categoria + grade/lista) */}
      <div
        role="region"
        aria-label="Pesquisa e visualização do calendário"
        className="ebd-cal-toolbar flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 rounded-[14px] bg-[var(--cal-surface)] border border-[var(--cal-border-subtle)] shadow-[var(--cal-shadow-card)] p-2.5 sm:p-3 transition-colors duration-150"
      >
        {/* Campo de busca */}
        <div className="relative flex items-center flex-1 min-w-0">
          <Search
            className="w-4 h-4 text-[var(--cal-text-subtle)] absolute left-3 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar aula ou evento…"
            aria-label="Buscar aula ou evento"
            className="min-h-[44px] sm:min-h-[40px] w-full rounded-[10px] border border-[var(--cal-border-subtle)] bg-[var(--cal-surface-elevated)] pl-9 pr-10 text-[14px] text-[var(--cal-text)] placeholder:text-[var(--cal-text-subtle)] focus:border-[var(--cal-accent-primary)] focus:outline-none transition-colors duration-150"
          />
          {busca && (
            <button
              type="button"
              onClick={() => setBusca('')}
              aria-label="Limpar busca"
              className="absolute right-0 min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center rounded-[10px] text-[var(--cal-text-secondary)] hover:text-[var(--cal-text)] transition-colors duration-150 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Controles laterais: filtro de categoria (quando houver), limpar e modo Grade/Lista */}
        <div className="flex flex-col sm:flex-row sm:flex-nowrap items-stretch sm:items-center gap-2 shrink-0">
          {categoriasDisponiveis.length > 0 && (
            <div className="relative flex items-center sm:min-w-[190px]">
              <select
                value={categoriaFiltro}
                onChange={(e) => setCategoriaFiltro(e.target.value)}
                aria-label="Filtrar por categoria de evento"
                className="appearance-none w-full min-h-[44px] sm:min-h-[40px] rounded-[10px] border border-[var(--cal-border-subtle)] bg-[var(--cal-surface-elevated)] pl-3.5 pr-9 text-[13px] font-medium text-[var(--cal-text)] focus:border-[var(--cal-accent-primary)] focus:outline-none transition-colors duration-150 cursor-pointer"
              >
                <option value="">Todas as categorias</option>
                {categoriasDisponiveis.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-4 h-4 text-[var(--cal-text-secondary)] pointer-events-none absolute right-3"
                aria-hidden="true"
              />
            </div>
          )}

          {filtrando && (
            <button
              type="button"
              onClick={limparFiltros}
              aria-label="Limpar filtros"
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-3 rounded-[10px] text-[13px] font-medium text-[var(--cal-text-secondary)] hover:text-[var(--cal-accent-text)] hover:bg-[var(--cal-surface-elevated)] transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Limpar</span>
            </button>
          )}

          <div
            role="group"
            aria-label="Modo de visualização"
            className="grid grid-cols-2 sm:inline-flex items-center gap-1 rounded-[10px] bg-[var(--cal-surface-elevated)] p-1 shrink-0"
          >
            <button
              type="button"
              onClick={() => setModoVisualizacao('GRADE')}
              aria-pressed={modoVisualizacao === 'GRADE'}
              aria-label="Visualizar em grade"
              className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[34px] px-3 rounded-[8px] text-[13px] font-semibold transition-[background-color,color,box-shadow] duration-150 cursor-pointer whitespace-nowrap ${
                modoVisualizacao === 'GRADE'
                  ? 'bg-[var(--cal-surface)] text-[var(--cal-text)] shadow-[var(--cal-shadow-cell)]'
                  : 'text-[var(--cal-text-secondary)] hover:text-[var(--cal-text)]'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Grade</span>
            </button>
            <button
              type="button"
              onClick={() => setModoVisualizacao('LISTA')}
              aria-pressed={modoVisualizacao === 'LISTA'}
              aria-label="Visualizar em lista"
              className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[34px] px-3 rounded-[8px] text-[13px] font-semibold transition-[background-color,color,box-shadow] duration-150 cursor-pointer whitespace-nowrap ${
                modoVisualizacao === 'LISTA'
                  ? 'bg-[var(--cal-surface)] text-[var(--cal-text)] shadow-[var(--cal-shadow-cell)]'
                  : 'text-[var(--cal-text-secondary)] hover:text-[var(--cal-text)]'
              }`}
            >
              <List className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Lista</span>
            </button>
          </div>
        </div>
      </div>

      {/* Área principal: Grade/Lista mensal + Painel lateral (Dia selecionado / Próximos) */}
      {carregando ? (
        <CalendarioSkeleton />
      ) : erro ? (
        <ErrorState mensagem={erroMensagem} aoTentarNovamente={carregar} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
          <div className="lg:col-span-8 min-w-0">
            {modoVisualizacao === 'GRADE' ? (
              <MonthCalendar
                mes={mes}
                aulas={itensFiltrados.aulas}
                eventos={itensFiltrados.eventos}
                diaSelecionado={diaSelecionado}
                hojeIso={hojeIso}
                filtrando={filtrando}
                onSelecionarDia={aoSelecionarDia}
                onMudarMes={aoMudarMes}
                onIrParaHoje={aoIrParaHoje}
              />
            ) : (
              <CalendarListView
                mes={mes}
                aulas={itensFiltrados.aulas}
                eventos={itensFiltrados.eventos}
                diaSelecionado={diaSelecionado}
                hojeIso={hojeIso}
                filtrando={filtrando}
                onSelecionarDia={aoSelecionarDia}
                onMudarMes={aoMudarMes}
                onIrParaHoje={aoIrParaHoje}
                onLimparFiltros={limparFiltros}
              />
            )}
          </div>

          <div className="lg:col-span-4 min-w-0 lg:sticky lg:top-20">
            <DayPanel
              dataIso={diaSelecionado}
              aulas={aulasDoDia}
              eventos={eventosDoDia}
              todasAulasMes={calendario?.aulas ?? []}
              todosEventosMes={calendario?.eventos ?? []}
              ehProfessor={ehProfessor}
              ocupado={ocupado}
              hojeIso={hojeIso}
              onSelecionarData={aoSelecionarDia}
              onCriarAula={() => setModalNovaAula(true)}
              onCriarEvento={abrirCriarEvento}
              onLancarAula={(a) => navigate(`/aulas/lancar?aulaId=${a.id}`)}
              onCancelarAula={(a) => setAulaCancelar(a)}
              onRealocarAula={(a) => {
                setAulaRealocar(a);
                setNovaDataRealocar(a.data);
              }}
              onAlternarUltima={aoAlternarUltima}
              onRemoverAula={(a) => setAulaRemover(a)}
              onEditarEvento={abrirEditarEvento}
              onRemoverEvento={aoRemoverEvento}
            />
          </div>
        </div>
      )}

      {/* Modal Gerar Aulas */}
      <Dialog
        open={modalGerar}
        onOpenChange={setModalGerar}
        title="Gerar aulas padrão"
        description="Cria registros de EBD e Culto de Doutrina dentro do intervalo escolhido."
        contentClassName={CAL_DIALOG_CLASSES}
      >
        <form onSubmit={aoGerarAulas} className="flex flex-col gap-4">
          <TextField
            label="Data inicial"
            type="date"
            value={gerarInicio}
            onChange={(e) => setGerarInicio(e.target.value)}
            required
          />
          <TextField
            label="Data final"
            type="date"
            value={gerarFim}
            onChange={(e) => setGerarFim(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setModalGerar(false)}
              className="!rounded-[10px] !border-[var(--cal-border-subtle)] !bg-[var(--cal-surface-elevated)] !text-[var(--cal-text)]"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              loading={ocupado}
              className="!rounded-[10px] !bg-[var(--cal-accent-primary)] hover:!bg-[var(--cal-accent-primary-hover)] !text-[var(--cal-on-primary)]"
            >
              Gerar
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal Nova Aula */}
      <Dialog
        open={modalNovaAula}
        onOpenChange={setModalNovaAula}
        title={`Nova aula em ${formatarDataCalendario(diaSelecionado)}`}
        contentClassName={CAL_DIALOG_CLASSES}
      >
        <form onSubmit={aoCriarAula} className="flex flex-col gap-4">
          <Select
            label="Tipo de atividade"
            value={novaAulaTipo}
            onChange={(e) => setNovaAulaTipo(e.target.value as TipoAula)}
            options={[
              { value: 'EBD', label: formatarNomeAtividade('EBD') },
              { value: 'DOUTRINA', label: formatarNomeAtividade('DOUTRINA') },
            ]}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setModalNovaAula(false)}
              className="!rounded-[10px] !border-[var(--cal-border-subtle)] !bg-[var(--cal-surface-elevated)] !text-[var(--cal-text)]"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              loading={ocupado}
              className="!rounded-[10px] !bg-[var(--cal-accent-primary)] hover:!bg-[var(--cal-accent-primary-hover)] !text-[var(--cal-on-primary)]"
            >
              Criar aula
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal Realocar Aula */}
      <Dialog
        open={Boolean(aulaRealocar)}
        onOpenChange={(v) => !v && setAulaRealocar(null)}
        title="Realocar aula"
        description="A nova data precisa pertencer ao mesmo trimestre."
        contentClassName={CAL_DIALOG_CLASSES}
      >
        <form onSubmit={aoRealocarAula} className="flex flex-col gap-4">
          <TextField
            label="Nova data"
            type="date"
            value={novaDataRealocar}
            onChange={(e) => setNovaDataRealocar(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setAulaRealocar(null)}
              className="!rounded-[10px] !border-[var(--cal-border-subtle)] !bg-[var(--cal-surface-elevated)] !text-[var(--cal-text)]"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              loading={ocupado}
              className="!rounded-[10px] !bg-[var(--cal-accent-primary)] hover:!bg-[var(--cal-accent-primary-hover)] !text-[var(--cal-on-primary)]"
            >
              Salvar nova data
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Confirmar Cancelar Aula */}
      <Dialog
        open={Boolean(aulaCancelar)}
        onOpenChange={(v) => !v && setAulaCancelar(null)}
        title="Cancelar aula?"
        description="A aula permanece no histórico marcada como cancelada e não recebe lançamentos."
        contentClassName={CAL_DIALOG_CLASSES}
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button
            variant="outline"
            onClick={() => setAulaCancelar(null)}
            className="!rounded-[10px] !border-[var(--cal-border-subtle)] !bg-[var(--cal-surface-elevated)] !text-[var(--cal-text)]"
          >
            Voltar
          </Button>
          <Button variant="danger" loading={ocupado} onClick={aoCancelarAula} className="!rounded-[10px]">
            Confirmar cancelamento
          </Button>
        </div>
      </Dialog>

      {/* Confirmar Remover Aula */}
      <Dialog
        open={Boolean(aulaRemover)}
        onOpenChange={(v) => !v && setAulaRemover(null)}
        title="Remover aula?"
        description="Só é possível remover aulas sem registros de frequência ou critérios."
        contentClassName={CAL_DIALOG_CLASSES}
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button
            variant="outline"
            onClick={() => setAulaRemover(null)}
            className="!rounded-[10px] !border-[var(--cal-border-subtle)] !bg-[var(--cal-surface-elevated)] !text-[var(--cal-text)]"
          >
            Voltar
          </Button>
          <Button variant="danger" loading={ocupado} onClick={aoRemoverAula} className="!rounded-[10px]">
            Remover
          </Button>
        </div>
      </Dialog>

      {/* Modal Criar / Editar Evento */}
      <Dialog
        open={modalEvento.aberto}
        onOpenChange={(v) => setModalEvento((s) => ({ ...s, aberto: v }))}
        title={
          modalEvento.editando
            ? 'Editar evento'
            : `Novo evento em ${formatarDataCalendario(diaSelecionado)}`
        }
        contentClassName={CAL_DIALOG_CLASSES}
      >
        <form onSubmit={aoSalvarEvento} className="flex flex-col gap-4">
          <TextField
            label="Título"
            value={evTitulo}
            onChange={(e) => setEvTitulo(e.target.value)}
            required
          />
          <TextField
            label="Categoria (opcional)"
            value={evCategoria}
            onChange={(e) => setEvCategoria(e.target.value)}
            placeholder="ex: Culto Jovem, Passeio"
          />
          <TextArea
            label="Descrição (opcional)"
            value={evDescricao}
            onChange={(e) => setEvDescricao(e.target.value)}
          />
          <TextField
            label="Cor do marcador"
            type="color"
            value={evCor}
            onChange={(e) => setEvCor(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setModalEvento({ aberto: false, editando: null })}
              className="!rounded-[10px] !border-[var(--cal-border-subtle)] !bg-[var(--cal-surface-elevated)] !text-[var(--cal-text)]"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              loading={ocupado}
              className="!rounded-[10px] !bg-[var(--cal-accent-primary)] hover:!bg-[var(--cal-accent-primary-hover)] !text-[var(--cal-on-primary)]"
            >
              Salvar evento
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
