import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart2, LineChart as LineChartIcon, Users, UserX } from 'lucide-react';
import { ErroApiException } from '../api/cliente';
import { apiEstatisticasTurma, apiListarPeriodos } from '../api/endpoints';
import type { EstatisticasTurma, Periodo } from '../api/tipos';
import { Select } from '../components/ui/FormFields';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { formatarMensagemErro } from '../mensagens';
import { formatarDataCurta, formatarNumeroInteiro, rotuloGrupoCriterio } from '../utils/formatters';

function SvgLinhaEvolucao({
  dados,
  titulo,
  vazioTitulo,
  vazioDescricao,
}: {
  dados: { rotulo: string; valor: number; detalhe: string }[];
  titulo: string;
  vazioTitulo: string;
  vazioDescricao: string;
}) {
  const tableId = useId();
  if (dados.length === 0) {
    return (
      <EmptyState
        icone={LineChartIcon}
        titulo={vazioTitulo}
        descricao={vazioDescricao}
      />
    );
  }

  const largura = 520;
  const altura = 220;
  const padL = 42;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const wUtil = largura - padL - padR;
  const hUtil = altura - padT - padB;
  const maxValor = Math.max(10, ...dados.map((d) => d.valor));

  const pontos = dados.map((d, idx) => {
    const x =
      dados.length === 1
        ? padL + wUtil / 2
        : padL + (idx / (dados.length - 1)) * wUtil;
    const y = padT + hUtil - (d.valor / maxValor) * hUtil;
    return { ...d, x, y };
  });

  const polyline = pontos.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="w-full overflow-x-auto" aria-describedby={tableId}>
      <svg
        viewBox={`0 0 ${largura} ${altura}`}
        className="w-full min-w-[320px] h-auto"
        role="img"
        aria-label={titulo}
      >
        {[0, 0.5, 1].map((f) => {
          const y = padT + hUtil - f * hUtil;
          const val = Math.round(maxValor * f);
          return (
            <g key={f}>
              <line
                x1={padL}
                y1={y}
                x2={largura - padR}
                y2={y}
                stroke="var(--color-border)"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10.5"
                fill="var(--color-text-muted)"
              >
                {val}
              </text>
            </g>
          );
        })}

        {pontos.length > 1 && (
          <polyline
            fill="none"
            stroke="var(--color-primary)"
            strokeWidth="2.5"
            points={polyline}
          />
        )}

        {pontos.map((p, idx) => (
          <g key={`${p.rotulo}-${idx}`}>
            <circle cx={p.x} cy={p.y} r="4.5" fill="var(--color-primary)">
              <title>{`${p.rotulo}: ${p.detalhe}`}</title>
            </circle>
            <text
              x={p.x}
              y={p.y - 9}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill="var(--color-text)"
            >
              {p.valor}
            </text>
            <text
              x={p.x}
              y={altura - 10}
              textAnchor="middle"
              fontSize="10.5"
              fill="var(--color-text-muted)"
            >
              {p.rotulo}
            </text>
          </g>
        ))}
      </svg>

      <table id={tableId} className="sr-only">
        <caption>{titulo}</caption>
        <tbody>
          {dados.map((d, idx) => (
            <tr key={`${d.rotulo}-${idx}`}>
              <td>{d.rotulo}</td>
              <td>{d.detalhe}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SvgBarrasHorizontais({
  itens,
  titulo,
}: {
  itens: { rotulo: string; valor: number }[];
  titulo: string;
}) {
  const tableId = useId();
  if (itens.length === 0) {
    return (
      <EmptyState
        icone={BarChart2}
        titulo="Sem dracmas por critério"
        descricao="Ainda não há critérios lançados neste período."
      />
    );
  }

  const maxValor = Math.max(10, ...itens.map((i) => i.valor));
  const largura = 520;
  const linhaH = 34;
  const altura = 16 + itens.length * linhaH;
  const inicioX = 148;
  const maxBar = 300;

  return (
    <div className="w-full overflow-x-auto" aria-describedby={tableId}>
      <svg
        viewBox={`0 0 ${largura} ${altura}`}
        className="w-full min-w-[320px] h-auto"
        role="img"
        aria-label={titulo}
      >
        {itens.map((item, idx) => {
          const y = 8 + idx * linhaH;
          const w = Math.max(4, (item.valor / maxValor) * maxBar);
          return (
            <g key={item.rotulo}>
              <text
                x={inicioX - 10}
                y={y + 16}
                textAnchor="end"
                fontSize="11.5"
                fontWeight="600"
                fill="var(--color-text)"
              >
                {item.rotulo}
              </text>
              <rect
                x={inicioX}
                y={y + 4}
                width={w}
                height={18}
                rx="4"
                fill="var(--color-secondary)"
              />
              <text
                x={inicioX + w + 8}
                y={y + 17}
                fontSize="11"
                fontWeight="700"
                fill="var(--color-text)"
              >
                {formatarNumeroInteiro(item.valor)}
              </text>
            </g>
          );
        })}
      </svg>

      <table id={tableId} className="sr-only">
        <caption>{titulo}</caption>
        <tbody>
          {itens.map((i) => (
            <tr key={i.rotulo}>
              <td>{i.rotulo}</td>
              <td>{i.valor}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function EstatisticasPage() {
  const [periodos, setPeriodos] = useState<Periodo[]>([]);
  const [periodoId, setPeriodoId] = useState('');
  const [dados, setDados] = useState<EstatisticasTurma | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const reqSeqRef = useRef(0);

  const carregar = useCallback(async () => {
    const reqId = ++reqSeqRef.current;
    setCarregando(true);
    setErro(null);
    try {
      const [perRes, estRes] = await Promise.allSettled([
        apiListarPeriodos(),
        apiEstatisticasTurma(periodoId ? { periodoId } : undefined),
      ]);

      if (reqId !== reqSeqRef.current) return;

      if (perRes.status === 'fulfilled') {
        setPeriodos(perRes.value);
      }

      if (estRes.status === 'rejected') {
        setDados(null);
        throw estRes.reason;
      }

      setDados(estRes.value);
    } catch (err) {
      if (reqId !== reqSeqRef.current) return;
      if (err instanceof ErroApiException) {
        setErro(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErro(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      if (reqId === reqSeqRef.current) {
        setCarregando(false);
      }
    }
  }, [periodoId]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const aulasFreq = dados?.frequenciaPorAula ?? [];
  const dracmasPorCriterio = dados?.dracmasPorCriterio ?? [];
  const evolucao = dados?.evolucao ?? [];
  const ausentes = dados?.ausentes ?? [];
  const inativos = dados?.inativos ?? [];

  const freqMediaPct =
    aulasFreq.length > 0
      ? aulasFreq.reduce((acc, a) => acc + (a.total > 0 ? (a.presentes / a.total) * 100 : 0), 0) /
        aulasFreq.length
      : null;

  const totalDracmasPeriodo = dracmasPorCriterio.reduce(
    (acc, item) => acc + item.dracmas,
    0
  );

  const serieFrequencia = aulasFreq.map((item) => {
    const pct = item.total > 0 ? Math.round((item.presentes / item.total) * 100) : 0;
    return {
      rotulo: formatarDataCurta(item.data),
      valor: pct,
      detalhe: `${item.presentes}/${item.total} (${pct}%)`,
    };
  });

  const serieEvolucao = evolucao.map((item) => ({
    rotulo: formatarDataCurta(item.semana),
    valor: item.dracmas,
    detalhe: `${item.dracmas} dracmas`,
  }));

  const serieCriterios = dracmasPorCriterio.map((item) => ({
    rotulo: rotuloGrupoCriterio(item.grupo),
    valor: item.dracmas,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Estatísticas da turma"
        subtitulo="Frequência por aula, dracmas por critério, evolução semanal e alunos ausentes"
      />

      {periodos.length > 0 && (
        <div className="max-w-xs">
          <Select
            label="Trimestre"
            value={periodoId}
            disabled={carregando}
            onChange={(e) => setPeriodoId(e.target.value)}
            options={[
              { value: '', label: 'Trimestre atual / Geral' },
              ...periodos.map((p) => ({ value: p.id, label: p.rotulo })),
            ]}
          />
        </div>
      )}

      {carregando ? (
        <SkeletonLista quantidade={4} />
      ) : erro ? (
        <ErrorState mensagem={erro} aoTentarNovamente={carregar} />
      ) : !dados ? (
        <EmptyState
          icone={BarChart2}
          titulo="Sem dados estatísticos ainda"
          descricao="As estatísticas aparecerão após o registro das primeiras aulas."
        />
      ) : (
        <>
          {/* KPIs */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
              <p className="text-xs font-semibold text-[var(--color-text-muted)]">
                Frequência média
              </p>
              <p className="text-2xl font-bold text-[var(--color-primary)] tabular-nums mt-1">
                {freqMediaPct !== null ? `${freqMediaPct.toFixed(1).replace('.', ',')}%` : 'n/d'}
              </p>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
              <p className="text-xs font-semibold text-[var(--color-text-muted)]">
                Aulas no recorte
              </p>
              <p className="text-2xl font-bold text-[var(--color-text)] tabular-nums mt-1">
                {formatarNumeroInteiro(aulasFreq.length)}
              </p>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
              <p className="text-xs font-semibold text-[var(--color-text-muted)]">
                Dracmas por critérios
              </p>
              <p className="text-2xl font-bold text-[var(--color-secondary)] tabular-nums mt-1">
                {formatarNumeroInteiro(totalDracmasPeriodo)}
              </p>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
              <p className="text-xs font-semibold text-[var(--color-text-muted)]">
                Ausentes / Inativos
              </p>
              <p className="text-2xl font-bold text-[var(--color-text)] tabular-nums mt-1">
                {formatarNumeroInteiro(ausentes.length)} / {formatarNumeroInteiro(inativos.length)}
              </p>
            </div>
          </section>

          {/* Gráficos SVG */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
              <h2 className="text-base font-bold text-[var(--color-text)] mb-4">
                Frequência por aula (%)
              </h2>
              <SvgLinhaEvolucao
                dados={serieFrequencia}
                titulo="Frequência por aula (%)"
                vazioTitulo="Sem registros de frequência"
                vazioDescricao="Ainda não há aulas com frequência lançada neste período."
              />
            </section>

            <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
              <h2 className="text-base font-bold text-[var(--color-text)] mb-4">
                Dracmas por critério
              </h2>
              <SvgBarrasHorizontais itens={serieCriterios} titulo="Dracmas por critério" />
            </section>
          </div>

          <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
            <h2 className="text-base font-bold text-[var(--color-text)] mb-4">
              Evolução semanal de dracmas
            </h2>
            <SvgLinhaEvolucao
              dados={serieEvolucao}
              titulo="Evolução semanal de dracmas"
              vazioTitulo="Sem evolução semanal"
              vazioDescricao="Ainda não há dracmas distribuídas por semana neste período."
            />
          </section>

          {/* Ausentes e Inativos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
                  <UserX className="w-5 h-5 text-[var(--color-warning)]" aria-hidden="true" />
                  Ausentes ({ausentes.length})
                </h2>
                <Link
                  to="/alunos"
                  className="text-xs font-semibold text-[var(--color-primary)] hover:underline"
                >
                  Ver alunos &gt;
                </Link>
              </div>
              {ausentes.length === 0 ? (
                <p className="text-sm text-[var(--color-text-muted)]">
                  Nenhum aluno com ausências consecutivas recentes.
                </p>
              ) : (
                <div className="space-y-2">
                  {ausentes.map((a) => (
                    <Link
                      key={a.alunoId}
                      to={`/alunos/${a.alunoId}`}
                      className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-[var(--color-surface-muted)] transition-colors"
                    >
                      <span className="text-sm font-semibold text-[var(--color-text)]">
                        @{a.nomeUsuario}
                      </span>
                      <span className="text-xs font-semibold text-[var(--color-warning)]">
                        Ver ficha
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
                  <Users className="w-5 h-5 text-[var(--color-text-muted)]" aria-hidden="true" />
                  Alunos inativos ({inativos.length})
                </h2>
              </div>
              {inativos.length === 0 ? (
                <p className="text-sm text-[var(--color-text-muted)]">
                  Nenhum aluno inativo no momento.
                </p>
              ) : (
                <div className="space-y-2">
                  {inativos.map((a) => (
                    <Link
                      key={a.alunoId}
                      to={`/alunos/${a.alunoId}`}
                      className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-[var(--color-surface-muted)] transition-colors"
                    >
                      <span className="text-sm font-semibold text-[var(--color-text)]">
                        @{a.nomeUsuario}
                      </span>
                      <span className="text-xs font-semibold text-[var(--color-primary)]">
                        Ver ficha
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
