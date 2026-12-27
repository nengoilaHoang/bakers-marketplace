import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

export type LineChartPoint = {
  date: string;
  value: number;
};

export type LineChartLine = {
  legend: string;
  color?: string;
  points: LineChartPoint[];
};

export type LineChartThreshold = {
  value: number;
  label?: string;
  color?: string;
};

export interface LineChartProps {
  data: LineChartLine[];
  height?: number;
  strokeColor?: string;
  thresholds?: LineChartThreshold[];
  ariaLabel?: string;
  emptyMessage?: string;
  formatValue: (value: number) => string;
  formatAxisValue?: (value: number) => string;
  formatDate?: (date: number | string) => string;
}

const VIEWBOX_WIDTH = 640;
const PADDING = { top: 20, right: 48, bottom: 32, left: 48 };
const TICK_COUNT = 4;

const getYAxisScale = (maxVal: number) => {
  const safeMax = Math.max(maxVal, 1);
  const roughStep = Math.max(safeMax / TICK_COUNT, 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const step = Math.max(1, Math.ceil(roughStep / magnitude) * magnitude);
  return { step, yMax: step * TICK_COUNT };
};

const getYAxisBounds = (minVal: number, maxVal: number) => {
  if (minVal >= 0) {
    const { step, yMax } = getYAxisScale(maxVal);
    return {
      yMin: 0,
      yMax,
      yTicks: Array.from({ length: TICK_COUNT + 1 }, (_, i) => i * step),
    };
  }
  const { step } = getYAxisScale(maxVal - minVal);
  const minTick = Math.floor(minVal / step);
  const maxTick = Math.max(0, Math.ceil(maxVal / step));
  const yMin = minTick * step;
  const yMax = Math.max(yMin + step, maxTick * step);
  const tickCount = Math.round((yMax - yMin) / step);
  return {
    yMin,
    yMax,
    yTicks: Array.from({ length: tickCount + 1 }, (_, i) => yMin + i * step),
  };
};

export const LineChart = ({
  data,
  height = 260,
  strokeColor = 'var(--color-primary)',
  thresholds,
  ariaLabel,
  emptyMessage,
  formatValue,
  formatAxisValue,
  formatDate = (d) => String(d),
}: LineChartProps) => {
  const t = useTranslations('vendor.stock.lineChart');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const activeThresholds = useMemo(() => thresholds ?? [], [thresholds]);

  const chart = useMemo(() => {
    const innerWidth = VIEWBOX_WIDTH - PADDING.left - PADDING.right;
    const innerHeight = Math.max(height - PADDING.top - PADDING.bottom, 1);

    const allPoints = data.flatMap((line) => line.points);
    const minData = Math.min(
      0,
      ...allPoints.map((pt) => pt.value),
      ...activeThresholds.map((item) => item.value),
    );
    const maxData = Math.max(
      0,
      ...allPoints.map((pt) => pt.value),
      ...activeThresholds.map((item) => item.value),
    );
    const { yMin, yMax, yTicks } = getYAxisBounds(minData, maxData);

    const maxPointCount = Math.max(
      0,
      ...data.map((line) => line.points.length),
    );
    const labelStride = Math.max(1, Math.ceil(maxPointCount / 6));

    const xFor = (i: number, count: number) =>
      count <= 1
        ? PADDING.left + innerWidth / 2
        : PADDING.left + (i / (count - 1)) * innerWidth;

    const yFor = (val: number) =>
      PADDING.top + innerHeight - ((val - yMin) / (yMax - yMin)) * innerHeight;
    const zeroY = yFor(0);

    const lines = data.map((line, lineIdx) => {
      const count = line.points.length;
      const color = line.color ?? strokeColor;
      const points = line.points.map((pt, i) => ({
        x: xFor(i, count),
        y: yFor(pt.value),
        value: pt.value,
        date: pt.date,
      }));

      const linePath = points
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
        .join(' ');

      const areaPath =
        points.length > 1
          ? `${linePath} L ${points.at(-1)!.x} ${zeroY} L ${points[0]!.x} ${zeroY} Z`
          : '';

      return {
        key: `${line.legend}-${lineIdx}`,
        legend: line.legend,
        color,
        points,
        linePath,
        areaPath,
      };
    });

    const xTicks = Array.from({ length: maxPointCount }, (_, i) => {
      const referenceLine =
        lines.find((l) => l.points.length === maxPointCount) ?? lines[0];
      const pt = referenceLine?.points[i];
      if (!pt) return null;
      return {
        index: i,
        x: pt.x,
        label: formatDate(pt.date),
      };
    }).filter((tick): tick is NonNullable<typeof tick> => tick !== null);

    return {
      innerHeight,
      yTicks,
      yFor,
      xTicks,
      labelStride,
      lines,
    };
  }, [data, height, strokeColor, activeThresholds, formatDate]);

  const hovered = useMemo(() => {
    if (hoveredIndex === null) return null;

    const items = chart.lines.flatMap((line) => {
      const pt = line.points[hoveredIndex];
      return pt ? [{ point: pt, label: line.legend, color: line.color }] : [];
    });

    if (items.length === 0) return null;

    const anchor = items[0]!.point;
    return {
      x: anchor.x,
      y: anchor.y,
      dateLabel: formatDate(anchor.date),
      items,
    };
  }, [hoveredIndex, chart, formatDate]);

  if (data.length === 0 || chart.lines.every((l) => l.points.length === 0)) {
    return (
      <div
        style={{
          height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: 0.7,
          fontSize: 14,
        }}
      >
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className='relative w-full'>
      <svg
        viewBox={`0 0 ${VIEWBOX_WIDTH} ${height}`}
        width='100%'
        role='img'
        aria-label={ariaLabel ?? t('ariaLabel')}
        className='block h-auto w-full overflow-visible'
      >
        {/* Horizontal gridlines and Y-axis labels */}
        {chart.yTicks.map((tick) => {
          const y = chart.yFor(tick);
          return (
            <g key={tick}>
              <line
                x1={PADDING.left}
                x2={VIEWBOX_WIDTH - PADDING.right}
                y1={y}
                y2={y}
                stroke='currentColor'
                strokeOpacity={tick === 0 ? 0.28 : 0.12}
              />
              <text
                x={PADDING.left - 8}
                y={y + 4}
                textAnchor='end'
                fontSize={11}
                fill='currentColor'
                fillOpacity={0.65}
              >
                {(formatAxisValue ?? formatValue)(tick)}
              </text>
            </g>
          );
        })}

        {/* Threshold lines */}
        {activeThresholds.map((item, idx) => {
          const y = chart.yFor(item.value);
          const color = item.color ?? 'var(--color-danger)';
          return (
            <g key={`threshold-${idx}-${item.value}`}>
              <line
                x1={PADDING.left}
                x2={VIEWBOX_WIDTH - PADDING.right}
                y1={y}
                y2={y}
                stroke={color}
                strokeDasharray='5 4'
                strokeWidth={1.5}
              />
              <text
                x={VIEWBOX_WIDTH - PADDING.right + 8}
                y={y + 4}
                textAnchor='start'
                fontSize={11}
                fill={color}
              >
                {item.label && (
                  <title>
                    {item.label} ({formatValue(item.value)})
                  </title>
                )}
                {(formatAxisValue ?? formatValue)(item.value)}
              </text>
            </g>
          );
        })}

        {/* Subtle fill under line */}
        {chart.lines.map(
          (line) =>
            line.areaPath && (
              <path
                key={`${line.key}-area`}
                d={line.areaPath}
                fill={line.color}
                fillOpacity={0.08}
              />
            ),
        )}

        {/* Main line */}
        {chart.lines.map(
          (line) =>
            line.linePath && (
              <path
                key={`${line.key}-line`}
                d={line.linePath}
                fill='none'
                stroke={line.color}
                strokeWidth={2}
                strokeLinejoin='round'
                strokeLinecap='round'
              />
            ),
        )}

        {/* X-axis labels (thinned to avoid overlap) */}
        {chart.xTicks.map((tick, idx) => {
          const isFirst = idx === 0;
          const isLast = idx === chart.xTicks.length - 1;
          const lastX = chart.xTicks.at(-1)?.x ?? tick.x;
          const show =
            isFirst ||
            isLast ||
            (tick.index % chart.labelStride === 0 && lastX - tick.x >= 64);

          if (!show) return null;

          return (
            <text
              key={`x-${tick.index}`}
              x={tick.x}
              y={height - 10}
              textAnchor={isFirst ? 'start' : isLast ? 'end' : 'middle'}
              fontSize={11}
              fill='currentColor'
              fillOpacity={0.65}
            >
              {tick.label}
            </text>
          );
        })}

        {/* Data point markers + wider hover/focus hit targets */}
        {chart.lines.map((line, lineIdx) =>
          line.points.map((p, i) => {
            const active = hoveredIndex === i;
            const highestPointY = Math.min(
              ...chart.lines.flatMap((l) =>
                l.points[i] ? [l.points[i]!.y] : [],
              ),
            );

            return (
              <g key={`${line.key}-pt-${i}`}>
                {lineIdx === 0 && (
                  <>
                    <line
                      x1={p.x}
                      x2={p.x}
                      y1={highestPointY}
                      y2={height - PADDING.bottom}
                      stroke={p.y === highestPointY ? line.color : strokeColor}
                      strokeOpacity={active ? 0.35 : 0.12}
                      strokeDasharray='5 4'
                      strokeWidth={1.5}
                      pointerEvents='none'
                    />
                    <line
                      x1={p.x}
                      x2={p.x}
                      y1={highestPointY}
                      y2={height - PADDING.bottom}
                      stroke='transparent'
                      strokeWidth={12}
                      aria-label={`${line.legend} (${formatDate(p.date)}): ${formatValue(p.value)}`}
                      onMouseEnter={() => setHoveredIndex(i)}
                      onMouseLeave={() => setHoveredIndex(null)}
                      onFocus={() => setHoveredIndex(i)}
                      onBlur={() => setHoveredIndex(null)}
                      className='cursor-pointer outline-none'
                    />
                  </>
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={active ? 5 : 3}
                  fill='#fff'
                  stroke={line.color}
                  strokeWidth={2}
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={12}
                  fill='transparent'
                  tabIndex={0}
                  aria-label={`${line.legend} (${formatDate(p.date)}): ${formatValue(p.value)}`}
                  onMouseEnter={() => setHoveredIndex(i)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onFocus={() => setHoveredIndex(i)}
                  onBlur={() => setHoveredIndex(null)}
                  className='cursor-pointer outline-none'
                />
              </g>
            );
          }),
        )}
      </svg>

      {hovered && (
        <div
          className='rounded-media bg-ink text-meta text-on-primary shadow-raised pointer-events-none absolute -translate-x-1/2 -translate-y-[calc(100%+10px)] px-2 py-1 whitespace-nowrap'
          style={{
            left: `${(hovered.x / VIEWBOX_WIDTH) * 100}%`,
            top: `${(hovered.y / height) * 100}%`,
          }}
        >
          <div className='opacity-75'>{hovered.dateLabel}</div>
          {hovered.items.map((item, idx) => (
            <div key={`${item.label}-${idx}`}>
              <strong>{item.label}</strong>: {formatValue(item.point.value)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
