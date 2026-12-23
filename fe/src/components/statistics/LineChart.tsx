import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

export type LineChartPoint = {
  label: string;
  value: number;
};

export type LineChartThreshold = {
  value: number;
  label?: string;
  color?: string;
};

export interface LineChartProps {
  data: LineChartPoint[];
  height?: number;
  strokeColor?: string;
  threshold?: LineChartThreshold;
  thresholds?: LineChartThreshold[];
  ariaLabel?: string;
  emptyMessage?: string;
  formatValue: (value: number) => string;
  formatAxisValue?: (value: number) => string;
}

const VIEWBOX_WIDTH = 640;
const PADDING = { top: 20, right: 48, bottom: 32, left: 48 };
const TICK_COUNT = 4;

const getYAxisScale = (maxVal: number) => {
  const safeMax = Math.max(maxVal, 1);
  const roughStep = safeMax / TICK_COUNT;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const step = Math.max(1, Math.ceil(roughStep / magnitude) * magnitude);
  return { step, yMax: step * TICK_COUNT };
};

export const LineChart = ({
  data,
  height = 260,
  strokeColor = 'var(--color-primary)',
  threshold,
  thresholds,
  ariaLabel,
  emptyMessage,
  formatValue,
  formatAxisValue,
}: LineChartProps) => {
  const t = useTranslations('vendor.stock.lineChart');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const activeThresholds = useMemo(
    () => thresholds ?? (threshold ? [threshold] : []),
    [threshold, thresholds],
  );

  const chart = useMemo(() => {
    const innerWidth = VIEWBOX_WIDTH - PADDING.left - PADDING.right;
    const innerHeight = height - PADDING.top - PADDING.bottom;

    const maxData = Math.max(
      0,
      ...data.map((item) => item.value),
      ...activeThresholds.map((item) => item.value),
    );
    const { step, yMax } = getYAxisScale(maxData);
    const yTicks = Array.from({ length: TICK_COUNT + 1 }, (_, i) => i * step);

    const xFor = (i: number) =>
      data.length <= 1
        ? PADDING.left + innerWidth / 2
        : PADDING.left + (i / (data.length - 1)) * innerWidth;

    const yFor = (val: number) =>
      PADDING.top + innerHeight - (Math.max(0, val) / yMax) * innerHeight;

    const points = data.map((item, i) => ({
      ...item,
      x: xFor(i),
      y: yFor(item.value),
    }));

    const linePath = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
      .join(' ');

    const areaPath =
      points.length > 1
        ? `${linePath} L ${points[points.length - 1].x} ${PADDING.top + innerHeight} L ${points[0].x} ${PADDING.top + innerHeight} Z`
        : '';

    const labelStride = Math.max(1, Math.ceil(data.length / 6));

    return {
      innerHeight,
      yTicks,
      yFor,
      points,
      linePath,
      areaPath,
      labelStride,
    };
  }, [data, height, activeThresholds]);

  if (data.length === 0) {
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

  const hovered = hoveredIndex !== null ? chart.points[hoveredIndex] : null;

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
                strokeOpacity={0.12}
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
        {chart.areaPath && (
          <path d={chart.areaPath} fill={strokeColor} fillOpacity={0.08} />
        )}

        {/* Main line */}
        {chart.points.length > 1 && (
          <path
            d={chart.linePath}
            fill='none'
            stroke={strokeColor}
            strokeWidth={2}
            strokeLinejoin='round'
            strokeLinecap='round'
          />
        )}

        {/* X-axis labels (thinned to avoid overlap) */}
        {chart.points.map((p, i) => {
          const isLast = i === chart.points.length - 1;
          const lastX = chart.points[chart.points.length - 1]?.x ?? p.x;
          const show =
            isLast || (i % chart.labelStride === 0 && lastX - p.x >= 64);
          if (!show) return null;
          return (
            <text
              key={`${p.label}-${i}`}
              x={p.x}
              y={height - 10}
              textAnchor={i === 0 ? 'start' : isLast ? 'end' : 'middle'}
              fontSize={11}
              fill='currentColor'
              fillOpacity={0.65}
            >
              {p.label}
            </text>
          );
        })}

        {/* Data point markers + wider hover/focus hit targets */}
        {chart.points.map((p, i) => {
          const active = hoveredIndex === i;
          return (
            <g key={`pt-${i}`}>
              <circle
                cx={p.x}
                cy={p.y}
                r={active ? 5 : 3}
                fill='#fff'
                stroke={strokeColor}
                strokeWidth={2}
              />
              <line
                x1={p.x}
                x2={p.x}
                y1={p.y}
                y2={height - PADDING.bottom}
                stroke={strokeColor}
                strokeOpacity={0.12}
                strokeDasharray='5 4'
                strokeWidth={1.5}
              />
              <circle
                cx={p.x}
                cy={p.y}
                r={12}
                fill='transparent'
                tabIndex={0}
                aria-label={`${p.label}: ${formatValue(p.value)}`}
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
                onFocus={() => setHoveredIndex(i)}
                onBlur={() => setHoveredIndex(null)}
                className='cursor-pointer outline-none'
              />
            </g>
          );
        })}
      </svg>

      {hovered && (
        <div
          className='rounded-media bg-ink text-meta text-on-primary shadow-raised pointer-events-none absolute -translate-x-1/2 -translate-y-[calc(100%+10px)] px-2 py-1 whitespace-nowrap'
          style={{
            left: `${(hovered.x / VIEWBOX_WIDTH) * 100}%`,
            top: `${(hovered.y / height) * 100}%`,
          }}
        >
          <strong>{hovered.label}</strong>: {formatValue(hovered.value)}
        </div>
      )}
    </div>
  );
};
