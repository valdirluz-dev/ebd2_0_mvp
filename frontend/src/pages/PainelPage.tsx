import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BarChart2,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Coins,
  FileCheck2,
  Package,
  ShoppingBag,
  Sliders,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import { ErroApiException } from '../api/cliente';
import {
  apiDecisoesVisitantes,
  apiEstatisticasTurma,
  apiListarAulas,
  apiListarJustificativas,
  apiListarPedidos,
} from '../api/endpoints';
import type { Aula, EstatisticasTurma } from '../api/tipos';
import { Button } from '../components/ui/Button';
import { PageHeader } from '../components/ui/PageHeader';
import { ErrorState, SkeletonLista } from '../components/ui/States';
import { formatarMensagemErro, TEXTOS_UX } from '../mensagens';
import { dataAtualRecife, formatarDataCalendario } from '../utils/formatters';

export function PainelPage() {
  const [justificativasPendentes, setJustificativasPendentes] = useState(0);
  const [pedidosPendentes, setPedidosPendentes] = useState(0);
  const [decisoesPendentes, setDecisoesPendentes] = useState(0);
  const [estatisticas, setEstatisticas] = useState<EstatisticasTurma | null>(null);
  const [proximaAula, setProximaAula] = useState<Aula | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const hoje = dataAtualRecife();
      const [ano, mes] = hoje.split('-').map(Number);
      const daquiDoisMeses = new Date(ano, mes + 1, 28).toISOString().slice(0, 10);

      const [justRes, pedRes, decRes, estRes, aulasRes] = await Promise.allSettled([
        apiListarJustificativas({ status: 'PENDENTE', page: 0, size: 1 }),
        apiListarPedidos({ status: 'FEITO', page: 0, size: 1 }),
        apiDecisoesVisitantes(),
        apiEstatisticasTurma(),
        apiListarAulas({ de: hoje, ate: daquiDoisMeses }),
      ]);

      // Se todas falharem, reporta erro
      if (
        justRes.status === 'rejected' &&
        pedRes.status === 'rejected' &&
        decRes.status === 'rejected' &&
        aulasRes.status === 'rejected'
      ) {
        const err = justRes.reason;
        throw err;
      }

      if (justRes.status === 'fulfilled') setJustificativasPendentes(justRes.value.totalElements ?? 0);
      if (pedRes.status === 'fulfilled') setPedidosPendentes(pedRes.value.totalElements ?? 0);
      if (decRes.status === 'fulfilled') setDecisoesPendentes(decRes.value.length);
      if (estRes.status === 'fulfilled') setEstatisticas(estRes.value);
      if (aulasRes.status === 'fulfilled') {
        const ativas = aulasRes.value
          .filter((a) => a.status === 'ATIVA')
          .sort((a, b) => a.data.localeCompare(b.data));
        setProximaAula(ativas[0] ?? null);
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
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const ausentesRecentes = estatisticas?.ausentes?.length ?? 0;
  const totalPendencias =
    justificativasPendentes + pedidosPendentes + decisoesPendentes + ausentesRecentes;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        titulo="Painel do professor"
        subtitulo="Resumo de pendências e atalhos rápidos"
        acoes={
          <Link to="/aulas/lancar">
            <Button>
              <ClipboardCheck className="w-4 h-4" />
              Lançar aula
            </Button>
          </Link>
        }
      />

      {carregando ? (
        <SkeletonLista quantidade={3} />
      ) : erro ? (
        <ErrorState mensagem={erro} aoTentarNovamente={carregar} />
      ) : (
        <>
          {totalPendencias === 0 && (
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-success)] bg-[var(--badge-success-bg)] text-[var(--badge-success-text)] px-4 py-3.5 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <p className="text-sm font-semibold">{TEXTOS_UX.vazioPainel}</p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              to="/justificativas"
              className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 hover:bg-[var(--color-surface-muted)] transition-colors shadow-[var(--shadow-sm)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[var(--color-text-muted)]">
                  Justificativas
                </span>
                <FileCheck2 className="w-5 h-5 text-[var(--color-primary)]" aria-hidden="true" />
              </div>
              <p className="text-3xl font-bold tabular-nums text-[var(--color-text)] mt-2">
                {justificativasPendentes}
              </p>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">Pendentes de decisão</p>
            </Link>

            <Link
              to="/pedidos"
              className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 hover:bg-[var(--color-surface-muted)] transition-colors shadow-[var(--shadow-sm)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[var(--color-text-muted)]">
                  Pedidos a comprar
                </span>
                <ShoppingBag className="w-5 h-5 text-[var(--color-secondary)]" aria-hidden="true" />
              </div>
              <p className="text-3xl font-bold tabular-nums text-[var(--color-text)] mt-2">
                {pedidosPendentes}
              </p>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">Aguardando compra</p>
            </Link>

            <Link
              to="/visitantes"
              className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 hover:bg-[var(--color-surface-muted)] transition-colors shadow-[var(--shadow-sm)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[var(--color-text-muted)]">
                  Visitantes (3ª visita)
                </span>
                <UserPlus className="w-5 h-5 text-[var(--color-primary)]" aria-hidden="true" />
              </div>
              <p className="text-3xl font-bold tabular-nums text-[var(--color-text)] mt-2">
                {decisoesPendentes}
              </p>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">Decisões em aberto</p>
            </Link>

            <Link
              to={proximaAula ? `/aulas/lancar?aulaId=${proximaAula.id}` : '/calendario'}
              className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 hover:bg-[var(--color-surface-muted)] transition-colors shadow-[var(--shadow-sm)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[var(--color-text-muted)]">
                  Próxima aula
                </span>
                <Calendar className="w-5 h-5 text-[var(--color-primary)]" aria-hidden="true" />
              </div>
              <p className="text-lg font-bold tabular-nums text-[var(--color-text)] mt-2">
                {proximaAula
                  ? `${proximaAula.tipo} · ${formatarDataCalendario(proximaAula.data)}`
                  : 'Nenhuma agendada'}
              </p>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">
                {proximaAula ? 'Toque para lançar' : 'Abrir calendário'}
              </p>
            </Link>
          </div>

          {estatisticas && ausentesRecentes > 0 && (
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
                  <UserX className="w-5 h-5 text-[var(--color-warning)]" aria-hidden="true" />
                  Ausentes recentes ({ausentesRecentes})
                </h2>
                <Link
                  to="/estatisticas"
                  className="text-xs font-semibold text-[var(--color-primary)] hover:underline"
                >
                  Ver estatísticas da turma &gt;
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {estatisticas.ausentes?.slice(0, 6).map((a) => (
                  <Link
                    key={a.alunoId}
                    to={`/alunos/${a.alunoId}`}
                    className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)]/50 px-3 py-2.5 flex items-center justify-between gap-2 hover:bg-[var(--color-surface-muted)] transition-colors"
                  >
                    <span className="text-sm font-semibold text-[var(--color-text)] truncate">
                      @{a.nomeUsuario}
                    </span>
                    <span className="text-xs font-bold text-[var(--color-warning)] shrink-0">
                      Ver ficha
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="text-lg font-bold text-[var(--color-text)] mb-3">Atalhos</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <AtalhoCard to="/alunos" titulo="Alunos" Icone={Users} />
              <AtalhoCard to="/dracmas" titulo="Dracmas" Icone={Coins} />
              <AtalhoCard to="/pedidos" titulo="Pedidos" Icone={ShoppingBag} />
              <AtalhoCard to="/premiacao" titulo="Premiação" Icone={Award} />
              <AtalhoCard to="/produtos" titulo="Produtos" Icone={Package} />
              <AtalhoCard to="/badges" titulo="Badges" Icone={Award} />
              <AtalhoCard to="/materiais/gerenciar" titulo="Materiais" Icone={BookOpen} />
              <AtalhoCard to="/estatisticas" titulo="Estatísticas" Icone={BarChart2} />
              <AtalhoCard to="/configuracoes" titulo="Configurações" Icone={Sliders} />
              <AtalhoCard to="/periodos" titulo="Períodos" Icone={Calendar} />
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function AtalhoCard({
  to,
  titulo,
  Icone,
}: {
  to: string;
  titulo: string;
  Icone: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Link
      to={to}
      className="min-h-[84px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex flex-col justify-between hover:bg-[var(--color-surface-muted)] transition-colors shadow-[var(--shadow-sm)]"
    >
      <Icone className="w-5 h-5 text-[var(--color-primary)]" aria-hidden="true" />
      <span className="text-sm font-semibold text-[var(--color-text)]">{titulo}</span>
    </Link>
  );
}
