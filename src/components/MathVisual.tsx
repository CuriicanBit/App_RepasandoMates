import {
  BarChartVisual,
  DataStripVisual,
  ExerciseVisual,
  FrequencyTableVisual,
  PercentBarVisual,
  ProportionBarsVisual,
  TimelineVisual,
} from '../types';
import { fmtDecimalCL, fmtIntCL, fmtMoneyCL } from '../math/format';

interface MathVisualProps {
  visual: ExerciseVisual;
}

function formatVal(value: number, unit: string): string {
  if (unit === '$') return fmtMoneyCL(value);
  if (unit === '°C') return `${value < 0 ? `−${Math.abs(value)}` : value} °C`;
  if (unit === 'piso') return value < 0 ? `−${Math.abs(value)}` : `${value}`;
  if (unit === 'm') return `${value < 0 ? `−${Math.abs(value)}` : value} m`;
  if (unit === 'u') return `${value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : '0'} u`;
  return fmtIntCL(value);
}

function BarChartView({ visual }: { visual: BarChartVisual }) {
  const maxVal = Math.max(...visual.bars.map((b) => b.value), 1);
  const width = 620;
  const height = 210;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 28;
  const padBottom = 52;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const slotW = plotW / Math.max(1, visual.bars.length);
  const barW = Math.min(68, slotW * 0.56);

  return (
    <div className="rounded-xl border border-border-hairline bg-surface-subtle/50 p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <span className="font-semibold text-ink">{visual.title}</span>
        {visual.unit && <span>Unidad: {visual.unit}</span>}
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto"
        role="img"
        aria-label={visual.title}
      >
        {/* Horizontal guide lines */}
        {[0, 0.5, 1].map((frac) => {
          const y = padTop + plotH - frac * plotH;
          const labelVal = Math.round(frac * maxVal);
          return (
            <g key={frac}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke={frac === 0 ? '#64748b' : '#cbd5e1'}
                strokeWidth={frac === 0 ? '1.5' : '1'}
                strokeDasharray={frac === 0 ? undefined : '4 4'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#4b5e71"
                fontFamily="IBM Plex Mono, monospace"
              >
                {visual.unit === '$' ? fmtMoneyCL(labelVal) : fmtIntCL(labelVal)}
              </text>
            </g>
          );
        })}

        {visual.bars.map((bar, idx) => {
          const barH = Math.max(2, (bar.value / maxVal) * plotH);
          const x = padLeft + idx * slotW + (slotW - barW) / 2;
          const y = padTop + plotH - barH;
          const fill = bar.highlight ? '#0f7652' : '#0f6270';
          return (
            <g key={`${bar.label}-${idx}`}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx="5"
                fill={fill}
              />
              <text
                x={x + barW / 2}
                y={y - 8}
                textAnchor="middle"
                fontSize="12"
                fontWeight="600"
                fill="#142130"
                fontFamily="IBM Plex Mono, monospace"
              >
                {visual.unit === '$' ? fmtMoneyCL(bar.value) : fmtIntCL(bar.value)}
              </text>
              <text
                x={x + barW / 2}
                y={height - 26}
                textAnchor="middle"
                fontSize="11.5"
                fill="#142130"
              >
                {bar.label.length > 14 ? `${bar.label.slice(0, 13)}…` : bar.label}
              </text>
            </g>
          );
        })}
      </svg>
      {visual.note && (
        <p className="mt-1 text-xs text-ink-muted">{visual.note}</p>
      )}
    </div>
  );
}

function ProportionBarsView({ visual }: { visual: ProportionBarsVisual }) {
  const totalParts = visual.segments.reduce((acc, s) => acc + s.parts, 0) || 1;
  const palette = ['#0f6270', '#0f7652', '#9a580a'];

  return (
    <div className="mt-4 rounded-xl border border-border-hairline bg-surface-subtle/50 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <span className="font-semibold text-ink">{visual.title}</span>
        {visual.totalLabel && (
          <span className="math-expr text-ink font-medium">{visual.totalLabel}</span>
        )}
      </div>

      {/* Stacked visual bar divided into exact parts */}
      <div className="flex w-full overflow-hidden rounded-lg border border-border-hairline bg-surface h-10">
        {visual.segments.map((seg, idx) => {
          const pct = (seg.parts / totalParts) * 100;
          return (
            <div
              key={`${seg.label}-${idx}`}
              style={{ width: `${pct}%`, backgroundColor: palette[idx % palette.length] }}
              className="flex items-center justify-center text-xs font-semibold text-white border-r border-white/40 last:border-r-0 px-1 truncate"
              title={`${seg.label}: ${seg.parts} parte(s)`}
            >
              {seg.parts} {seg.parts === 1 ? 'parte' : 'partes'}
            </div>
          );
        })}
      </div>

      <div className="grid gap-2 sm:grid-cols-3 text-xs">
        {visual.segments.map((seg, idx) => (
          <div
            key={`${seg.label}-leg-${idx}`}
            className="flex items-center justify-between gap-2 rounded-lg bg-surface border border-border-hairline px-3 py-2"
          >
            <span className="flex items-center gap-2 text-ink font-medium truncate">
              <span
                className="h-2.5 w-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: palette[idx % palette.length] }}
                aria-hidden="true"
              />
              {seg.label}
            </span>
            <span className="math-expr font-semibold text-ink shrink-0">
              {seg.valueLabel ?? (seg.value !== undefined ? fmtMoneyCL(seg.value) : `${seg.parts}`)}
            </span>
          </div>
        ))}
      </div>
      <p className="text-xs text-ink-muted">
        Total de partes iguales: <strong className="math-expr text-ink">{totalParts}</strong>
      </p>
    </div>
  );
}

function PercentBarView({ visual }: { visual: PercentBarVisual }) {
  const clamped = Math.max(0, Math.min(100, visual.percent));
  const rest = Math.max(0, Math.round((100 - clamped) * 100) / 100);

  return (
    <div className="mt-4 rounded-xl border border-border-hairline bg-surface-subtle/50 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <span className="font-semibold text-ink">{visual.title}</span>
        <span className="math-expr text-ink font-medium">{visual.totalLabel}</span>
      </div>

      <div className="space-y-1.5">
        <div className="flex w-full overflow-hidden rounded-lg border border-border-hairline bg-surface h-9">
          <div
            style={{ width: `${clamped}%` }}
            className="bg-accent flex items-center justify-center text-xs font-semibold text-white transition-all px-1 truncate"
          >
            {clamped >= 14 ? `${fmtDecimalCL(clamped)}%` : ''}
          </div>
          <div className="flex-1 bg-surface-subtle flex items-center justify-center text-xs font-medium text-ink-muted px-1 truncate">
            {rest >= 18 ? `${fmtDecimalCL(rest)}%` : ''}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-accent">{visual.partLabel}</span>
          {visual.secondaryLabel && (
            <span className="text-ink-muted">{visual.secondaryLabel}</span>
          )}
        </div>
      </div>
    </div>
  );
}

function FrequencyTableView({ visual }: { visual: FrequencyTableVisual }) {
  return (
    <div className="rounded-xl border border-border-hairline bg-surface-subtle/40 p-4 space-y-2.5">
      <p className="text-xs font-semibold text-ink">{visual.title}</p>
      <div className="overflow-x-auto rounded-lg border border-border-hairline bg-surface">
        <table className="w-full min-w-[380px] text-left text-sm">
          <thead>
            <tr className="border-b border-border-hairline bg-surface-subtle/80 text-xs font-semibold text-ink-muted">
              {visual.headers.map((h, i) => (
                <th
                  key={h}
                  className={`px-3.5 py-2.5 ${i > 0 ? 'text-right' : ''}`}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-hairline">
            {visual.rows.map((row, rIdx) => (
              <tr key={rIdx} className="text-ink">
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={`px-3.5 py-2.5 ${
                      cIdx > 0 ? 'text-right math-expr tabular-nums' : 'font-medium'
                    }`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {visual.totalRow && (
            <tfoot>
              <tr className="border-t-2 border-border-hairline bg-surface-subtle/60 font-semibold text-ink">
                {visual.totalRow.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={`px-3.5 py-2.5 ${
                      cIdx > 0 ? 'text-right math-expr tabular-nums' : ''
                    }`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {visual.footnote && (
        <p className="text-xs text-ink-muted">{visual.footnote}</p>
      )}
    </div>
  );
}

function DataStripView({ visual }: { visual: DataStripVisual }) {
  const sorted = [...visual.values].sort((a, b) => a - b);
  const n = sorted.length;
  const midLow = Math.floor((n - 1) / 2);
  const midHigh = Math.ceil((n - 1) / 2);

  return (
    <div className="mt-4 rounded-xl border border-border-hairline bg-surface-subtle/50 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <span className="font-semibold text-ink">{visual.title}</span>
        <span>Ordenados de menor a mayor ({n} datos)</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {sorted.map((v, idx) => {
          const isMiddle = visual.showStats && (idx === midLow || idx === midHigh);
          const isMode = visual.showStats && visual.mode?.includes(v);
          return (
            <div
              key={`${v}-${idx}`}
              className={`rounded-lg border px-3 py-2 text-center min-w-[52px] ${
                isMiddle
                  ? 'border-accent bg-accent-soft text-accent font-bold'
                  : isMode
                  ? 'border-success/50 bg-success-soft text-success font-semibold'
                  : 'border-border-hairline bg-surface text-ink font-medium'
              }`}
            >
              <p className="math-expr text-sm tabular-nums">
                {visual.unit === '$' ? fmtMoneyCL(v) : fmtDecimalCL(v)}
              </p>
              {isMiddle && (
                <p className="text-[10px] font-semibold text-accent">centro</p>
              )}
              {!isMiddle && isMode && (
                <p className="text-[10px] font-semibold text-success">se repite</p>
              )}
            </div>
          );
        })}
      </div>

      {visual.showStats && (
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-ink-muted pt-1">
          {visual.mean !== undefined && (
            <span>
              Media: <strong className="math-expr text-ink">{visual.unit === '$' ? fmtMoneyCL(visual.mean) : fmtDecimalCL(visual.mean)}</strong>
            </span>
          )}
          {visual.median !== undefined && (
            <span>
              Mediana: <strong className="math-expr text-accent">{visual.unit === '$' ? fmtMoneyCL(visual.median) : fmtDecimalCL(visual.median)}</strong>
            </span>
          )}
          {visual.mode && visual.mode.length > 0 && (
            <span>
              Moda: <strong className="math-expr text-success">{visual.mode.map((m) => (visual.unit === '$' ? fmtMoneyCL(m) : fmtDecimalCL(m))).join(', ')}</strong>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function TimelineView({ visual }: { visual: TimelineVisual }) {
  const { points, unit, type } = visual;
  if (!points || points.length === 0) return null;

  const vals = points.map((p) => p.value);
  const rawMin = visual.min ?? Math.min(...vals, 0);
  const rawMax = visual.max ?? Math.max(...vals, 0);
  const span = Math.max(1, rawMax - rawMin);

  const width = 620;
  const height = 165;
  const padX = 48;
  const padTop = 30;
  const padBottom = 38;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const toY = (v: number) => padTop + plotH - ((v - rawMin) / span) * plotH;
  const zeroVisible = rawMin <= 0 && rawMax >= 0;
  const zeroY = toY(0);

  if (type === 'number_line' && points.length === 2) {
    const lineY = 74;
    const toX = (v: number) => padX + ((v - rawMin) / span) * plotW;
    const x0 = toX(points[0].value);
    const x1 = toX(points[1].value);
    const xZero = zeroVisible ? toX(0) : null;
    const midX = (x0 + x1) / 2;
    const delta = points[1].value - points[0].value;

    return (
      <div className="mt-4 rounded-lg border border-border-hairline bg-surface-subtle/60 p-4">
        <div className="mb-2 flex items-center justify-between text-xs text-ink-muted">
          <span className="font-medium text-ink">Visualización en recta numérica</span>
          <span className="math-expr">
            Desplazamiento: {delta >= 0 ? `+${delta}` : `−${Math.abs(delta)}`}
          </span>
        </div>
        <svg viewBox={`0 0 ${width} 120`} className="w-full h-auto" role="img" aria-label="Recta numérica mostrando el desplazamiento entre el valor inicial y el resultado">
          <line x1={padX - 18} y1={lineY} x2={width - padX + 18} y2={lineY} stroke="#94a3b8" strokeWidth="1.75" />
          {xZero !== null && (
            <g>
              <line x1={xZero} y1={lineY - 8} x2={xZero} y2={lineY + 8} stroke="#475569" strokeWidth="1.75" />
              <text x={xZero} y={lineY + 24} textAnchor="middle" fontSize="11" fill="#475569" fontFamily="IBM Plex Mono, monospace">
                0
              </text>
            </g>
          )}
          <path
            d={`M ${x0} ${lineY - 4} Q ${midX} ${lineY - 46} ${x1} ${lineY - 6}`}
            fill="none"
            stroke="#0f6270"
            strokeWidth="2.2"
            strokeDasharray="4 3"
          />
          <text
            x={midX}
            y={lineY - 34}
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="600"
            fill="#0f6270"
            fontFamily="IBM Plex Mono, monospace"
          >
            {delta >= 0 ? `+${delta}` : `−${Math.abs(delta)}`}
          </text>
          <circle cx={x0} cy={lineY} r="5.5" fill="#ffffff" stroke="#142130" strokeWidth="2.2" />
          <text x={x0} y={lineY + 24} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#142130" fontFamily="IBM Plex Mono, monospace">
            {fmtIntCL(points[0].value)}
          </text>
          <circle cx={x1} cy={lineY} r="6.5" fill="#0f6270" />
          <text x={x1} y={lineY + 40} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#0f6270" fontFamily="IBM Plex Mono, monospace">
            {fmtIntCL(points[1].value)} (Final)
          </text>
        </svg>
      </div>
    );
  }

  const labelTitle =
    type === 'thermometer'
      ? 'Evolución de la temperatura'
      : type === 'money'
      ? 'Evolución del saldo bancario'
      : type === 'elevator'
      ? 'Recorrido vertical del ascensor'
      : type === 'diver'
      ? 'Profundidad respecto del nivel del mar'
      : 'Evolución del stock respecto de lo requerido';

  const zeroLabel =
    type === 'diver'
      ? 'Nivel del mar (0 m)'
      : type === 'elevator'
      ? 'Planta baja (0)'
      : type === 'money'
      ? '$0'
      : type === 'stock'
      ? 'Meta (0 u)'
      : '0 °C';

  const stepX = points.length > 1 ? plotW / (points.length - 1) : 0;
  const coords = points.map((p, i) => ({
    ...p,
    x: points.length > 1 ? padX + i * stepX : width / 2,
    y: toY(p.value),
  }));

  const polylinePts = coords.map((c) => `${c.x},${c.y}`).join(' ');

  return (
    <div className="mt-4 rounded-lg border border-border-hairline bg-surface-subtle/60 p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <span className="font-medium text-ink">{labelTitle}</span>
        <span>Referencia: {zeroLabel}</span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto"
        role="img"
        aria-label={labelTitle}
      >
        {zeroVisible && (
          <g>
            <line
              x1={padX - 18}
              y1={zeroY}
              x2={width - padX + 18}
              y2={zeroY}
              stroke="#94a3b8"
              strokeWidth="1.25"
              strokeDasharray="4 4"
            />
            <text
              x={padX - 22}
              y={zeroY + 4}
              textAnchor="end"
              fontSize="10"
              fill="#475569"
              fontFamily="IBM Plex Mono, monospace"
            >
              0
            </text>
          </g>
        )}

        <polyline
          points={polylinePts}
          fill="none"
          stroke="#0f6270"
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {coords.map((c, idx) => {
          const isNeg = c.value < 0;
          const isLast = idx === coords.length - 1;
          const dotFill = isLast ? (isNeg ? '#b42318' : '#0f7652') : '#0f6270';
          const valueY = c.y < padTop + 14 ? c.y + 18 : c.y - 11;
          return (
            <g key={`${c.label}-${idx}`}>
              <circle
                cx={c.x}
                cy={c.y}
                r={isLast ? 6 : 4.75}
                fill={dotFill}
                stroke="#ffffff"
                strokeWidth="2"
              />
              <text
                x={c.x}
                y={valueY}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill={isNeg ? '#b42318' : '#142130'}
                fontFamily="IBM Plex Mono, monospace"
              >
                {formatVal(c.value, unit)}
              </text>
              <text
                x={c.x}
                y={height - 14}
                textAnchor="middle"
                fontSize="11"
                fill="#4b5e71"
              >
                {c.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function MathVisual({ visual }: MathVisualProps) {
  if (visual.type === 'bar_chart') return <BarChartView visual={visual} />;
  if (visual.type === 'proportion_bars') return <ProportionBarsView visual={visual} />;
  if (visual.type === 'percent_bar') return <PercentBarView visual={visual} />;
  if (visual.type === 'frequency_table') return <FrequencyTableView visual={visual} />;
  if (visual.type === 'data_strip') return <DataStripView visual={visual} />;
  return <TimelineView visual={visual} />;
}
