import { TimelineVisual } from '../types';
import { fmtIntCL, fmtMoneyCL } from '../math/format';

interface MathVisualProps {
  visual: TimelineVisual;
}

function formatVal(value: number, unit: string): string {
  if (unit === '$') return fmtMoneyCL(value);
  if (unit === '°C') return `${value < 0 ? `−${Math.abs(value)}` : value} °C`;
  if (unit === 'piso') return value < 0 ? `−${Math.abs(value)}` : `${value}`;
  if (unit === 'm') return `${value < 0 ? `−${Math.abs(value)}` : value} m`;
  if (unit === 'u') return `${value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : '0'} u`;
  return fmtIntCL(value);
}

export function MathVisual({ visual }: MathVisualProps) {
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

  // Horizontal number line mode for M1 simple jumps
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
          {/* Main axis */}
          <line x1={padX - 18} y1={lineY} x2={width - padX + 18} y2={lineY} stroke="#94a3b8" strokeWidth="1.75" />
          {/* Zero tick if visible */}
          {xZero !== null && (
            <g>
              <line x1={xZero} y1={lineY - 8} x2={xZero} y2={lineY + 8} stroke="#475569" strokeWidth="1.75" />
              <text x={xZero} y={lineY + 24} textAnchor="middle" fontSize="11" fill="#475569" fontFamily="IBM Plex Mono, monospace">
                0
              </text>
            </g>
          )}
          {/* Jump arc */}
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
          {/* Start point */}
          <circle cx={x0} cy={lineY} r="5.5" fill="#ffffff" stroke="#142130" strokeWidth="2.2" />
          <text x={x0} y={lineY + 24} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#142130" fontFamily="IBM Plex Mono, monospace">
            {fmtIntCL(points[0].value)}
          </text>
          {/* End point */}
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
        {/* Zero reference line */}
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

        {/* Trajectory line */}
        <polyline
          points={polylinePts}
          fill="none"
          stroke="#0f6270"
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Points */}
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
