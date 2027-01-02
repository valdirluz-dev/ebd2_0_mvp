import React, { useId } from 'react';
import type { CriterioDesempenhoItem } from '../../api/tipos';
import { rotuloGrupoCriterio } from '../../utils/formatters';

interface RadarChartCardProps {
  criterios: CriterioDesempenhoItem[];
  titulo?: string;
  subtitulo?: string;
}

function pontoPolar(cx: number, cy: number, raio: number, indice: number, total: number) {
  const angulo = -Math.PI / 2 + (indice * 2 * Math.PI) / total;
  return {
    x: cx + raio * Math.cos(angulo),
    y: cy + raio * Math.sin(angulo),
  };
}

export function RadarChartCard({
  criterios,
  titulo = 'Teia de critérios: você × média da turma',
}: RadarChartCardProps) {
  const tableId = useId();

  if (!criterios || criterios.length === 0) {
    return null;
  }

  const total = criterios.length;
  const cx = 190;
  const cy = 155;
  const maxRaio = 100;
  const maxValor = Math.max(
    10,
    ...criterios.flatMap((c) => [c.pontosAluno, c.mediaTurma])
  );
  const niveis = [0.25, 0.5, 0.75, 1];

  const poligonoPara = (valores: number[]) =>
    valores
      .map((v, i) => {
        const ratio = Math.max(0, Math.min(1, v / maxValor));
        const p = pontoPolar(cx, cy, maxRaio * ratio, i, total);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ');

  const pontosAlunoPoly = poligonoPara(criterios.map((c) => c.pontosAluno));
  const pontosMediaPoly = poligonoPara(criterios.map((c) => c.mediaTurma));

  return (
    <section className="ebd-card ebd-chart-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 className="text-lg font-semibold text-[var(--color-text)]">{titulo}</h2>
        <div className="flex items-center gap-4 text-xs text-[var(--color-text-muted)]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-primary)]">
            <span className="inline-block w-4 h-0.5 bg-[var(--color-primary)]" aria-hidden="true" />
            Aluno
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-text-muted)]">
            <span
              className="inline-block w-4 h-0 border-t-2 border-dashed border-[var(--color-text-muted)]"
              aria-hidden="true"
            />
            Média da turma
          </span>
        </div>
      </div>

      <div className="w-full flex justify-center" aria-describedby={tableId}>
        <svg
          viewBox="0 0 380 310"
          className="w-full max-w-[420px] h-auto overflow-visible"
          role="img"
          aria-label={titulo}
        >
          {/* Grade concêntrica */}
          {niveis.map((lvl) => {
            const pts = criterios
              .map((_, i) => {
                const p = pontoPolar(cx, cy, maxRaio * lvl, i, total);
                return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
              })
              .join(' ');
            return (
              <polygon
                key={lvl}
                points={pts}
                fill="none"
                stroke="var(--color-border)"
                strokeWidth="1"
              />
            );
          })}

          {/* Eixos radiais + rótulos */}
          {criterios.map((c, i) => {
            const outer = pontoPolar(cx, cy, maxRaio, i, total);
            const labelPos = pontoPolar(cx, cy, maxRaio + 22, i, total);
            const cos = Math.cos(-Math.PI / 2 + (i * 2 * Math.PI) / total);
            const textAnchor =
              Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end';
            const rotulo = rotuloGrupoCriterio(c.grupo);

            return (
              <g key={c.grupo}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={outer.x}
                  y2={outer.y}
                  stroke="var(--color-border)"
                  strokeWidth="1"
                />
                <text
                  x={labelPos.x}
                  y={labelPos.y}
                  textAnchor={textAnchor}
                  dominantBaseline="central"
                  fontSize="11"
                  fontWeight="600"
                  fill="var(--color-text)"
                >
                  {rotulo}
                </text>
              </g>
            );
          })}

          {/* Polígono média da turma */}
          <polygon
            points={pontosMediaPoly}
            fill="none"
            stroke="var(--color-text-muted)"
            strokeWidth="2"
            strokeDasharray="5 4"
          />

          {/* Polígono do aluno */}
          <polygon
            points={pontosAlunoPoly}
            fill="var(--color-primary)"
            fillOpacity="0.2"
            stroke="var(--color-primary)"
            strokeWidth="2.5"
          />

          {/* Pontos do aluno */}
          {criterios.map((c, i) => {
            const ratio = Math.max(0, Math.min(1, c.pontosAluno / maxValor));
            const p = pontoPolar(cx, cy, maxRaio * ratio, i, total);
            return (
              <circle
                key={c.grupo}
                cx={p.x}
                cy={p.y}
                r="3.5"
                fill="var(--color-primary)"
              >
                <title>
                  {rotuloGrupoCriterio(c.grupo)}: {c.pontosAluno} pts (média {c.mediaTurma})
                </title>
              </circle>
            );
          })}
        </svg>
      </div>

      {/* Tabela oculta para leitores de tela (08_2 §2 / §4.2) */}
      <table id={tableId} className="sr-only">
        <caption>Valores dos critérios de desempenho</caption>
        <thead>
          <tr>
            <th>Critério</th>
            <th>Aluno</th>
            <th>Média da turma</th>
          </tr>
        </thead>
        <tbody>
          {criterios.map((c) => (
            <tr key={c.grupo}>
              <td>{rotuloGrupoCriterio(c.grupo)}</td>
              <td>{c.pontosAluno}</td>
              <td>{c.mediaTurma}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function BarComparisonSvgCard({
  criterios,
  titulo = 'Comparativo por critério (pontos)',
}: RadarChartCardProps) {
  const tableId = useId();
  if (!criterios || criterios.length === 0) {
    return null;
  }

  const maxValor = Math.max(
    10,
    ...criterios.flatMap((c) => [c.pontosAluno, c.mediaTurma])
  );
  const largura = 520;
  const alturaBarra = 36;
  const topo = 14;
  const altura = topo + criterios.length * alturaBarra + 12;
  const inicioBarra = 145;
  const larguraBarraMax = 290;

  return (
    <section className="ebd-card ebd-chart-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 className="text-lg font-semibold text-[var(--color-text)]">{titulo}</h2>
        <div className="flex items-center gap-4 text-xs text-[var(--color-text-muted)]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-primary)]">
            <span className="inline-block w-3 h-2.5 rounded-xs bg-[var(--color-primary)]" aria-hidden="true" />
            Aluno
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-text-muted)]">
            <span className="inline-block w-3 h-2.5 rounded-xs bg-[var(--color-secondary)]" aria-hidden="true" />
            Média
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto" aria-describedby={tableId}>
        <svg
          viewBox={`0 0 ${largura} ${altura}`}
          className="w-full min-w-[340px] h-auto"
          role="img"
          aria-label={titulo}
        >
          {criterios.map((c, idx) => {
            const y = topo + idx * alturaBarra;
            const wAluno = Math.max(2, (c.pontosAluno / maxValor) * larguraBarraMax);
            const wMedia = Math.max(2, (c.mediaTurma / maxValor) * larguraBarraMax);
            return (
              <g key={c.grupo}>
                <text
                  x={inicioBarra - 10}
                  y={y + 15}
                  textAnchor="end"
                  fontSize="11.5"
                  fontWeight="600"
                  fill="var(--color-text)"
                >
                  {rotuloGrupoCriterio(c.grupo)}
                </text>
                <rect
                  x={inicioBarra}
                  y={y + 2}
                  width={wAluno}
                  height={10}
                  rx="3"
                  fill="var(--color-primary)"
                />
                <text
                  x={inicioBarra + wAluno + 6}
                  y={y + 10}
                  fontSize="10.5"
                  fontWeight="600"
                  fill="var(--color-text)"
                >
                  {c.pontosAluno}
                </text>
                <rect
                  x={inicioBarra}
                  y={y + 15}
                  width={wMedia}
                  height={8}
                  rx="3"
                  fill="var(--color-secondary)"
                  fillOpacity="0.8"
                />
                <text
                  x={inicioBarra + wMedia + 6}
                  y={y + 22}
                  fontSize="10"
                  fill="var(--color-text-muted)"
                >
                  {c.mediaTurma}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <table id={tableId} className="sr-only">
        <caption>Comparativo por critério</caption>
        <thead>
          <tr>
            <th>Critério</th>
            <th>Aluno</th>
            <th>Média da turma</th>
          </tr>
        </thead>
        <tbody>
          {criterios.map((c) => (
            <tr key={c.grupo}>
              <td>{rotuloGrupoCriterio(c.grupo)}</td>
              <td>{c.pontosAluno}</td>
              <td>{c.mediaTurma}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
