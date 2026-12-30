import React, { useState } from 'react';
import { RevenuePoint } from '../../services/analytics.service.js';
import { formatCurrency } from '../../utils/formatters';

interface RevenueChartProps {
  data: RevenuePoint[];
  loading?: boolean;
}

export const RevenueChart: React.FC<RevenueChartProps> = ({ data, loading }) => {
  const [hoveredPoint, setHoveredPoint] = useState<RevenuePoint | null>(null);

  if (loading) {
    return (
      <div className="h-64 flex items-center justify-center bg-[var(--color-surface)] rounded-xl animate-pulse">
        <span className="text-[var(--color-text-muted)] font-medium">Loading sales trend...</span>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center bg-[var(--color-surface)] rounded-xl">
        <span className="text-[var(--color-text-muted)] font-medium">No sales data recorded for this period</span>
      </div>
    );
  }

  const maxRevenue = Math.max(...data.map((d) => d.revenue), 100);
  const chartHeight = 200;
  const chartWidth = 600;
  const padding = 40;

  const getX = (index: number) => {
    if (data.length === 1) return chartWidth / 2;
    return padding + (index / (data.length - 1)) * (chartWidth - padding * 2);
  };

  const getY = (value: number) => {
    return chartHeight - padding - (value / maxRevenue) * (chartHeight - padding * 2);
  };

  const points = data
    .map((d, i) => `${getX(i)},${getY(d.revenue)}`)
    .join(' ');

  const areaPoints = `${getX(0)},${chartHeight - padding} ${points} ${getX(data.length - 1)},${chartHeight - padding}`;

  return (
    <div className="relative bg-[var(--color-surface)] rounded-xl shadow-sm border border-[var(--color-border)] p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-[var(--color-text)]">Revenue &amp; Sales Trend</h3>
          <p className="text-xs text-[var(--color-text-muted)]">Aggregated revenue performance over time</p>
        </div>
        {hoveredPoint && (
          <div className="text-right text-xs bg-[var(--color-primary-light)] border border-[var(--color-border)] px-3 py-1.5 rounded-lg">
            <span className="font-medium text-[var(--color-text-muted)]">{hoveredPoint.date}: </span>
            <span className="font-bold text-[var(--color-link)]">{formatCurrency(hoveredPoint.revenue)}</span>
            <span className="text-[var(--color-text-muted)] ml-2">({hoveredPoint.orders} orders)</span>
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full h-56 overflow-visible"
        >
          <defs>
            <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
            const y = chartHeight - padding - ratio * (chartHeight - padding * 2);
            const val = Math.round(maxRevenue * ratio);
            return (
              <g key={i}>
                <line
                  x1={padding}
                  y1={y}
                  x2={chartWidth - padding}
                  y2={y}
                  stroke="#334155"
                  strokeDasharray="4 4"
                />
                <text
                  x={padding - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#94a3b8"
                  fontSize="11"
                >
                  ${val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                </text>
              </g>
            );
          })}

          {/* Area Fill */}
          <polygon points={areaPoints} fill="url(#revenueGradient)" />

          {/* Line Path */}
          <polyline
            fill="none"
            stroke="#4f46e5"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
          />

          {/* Interactive Data Points */}
          {data.map((d, i) => {
            const cx = getX(i);
            const cy = getY(d.revenue);
            const isHovered = hoveredPoint?.date === d.date;

            return (
              <g key={i} className="cursor-pointer">
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered ? 6 : 4}
                  fill={isHovered ? '#4338ca' : '#6366f1'}
                  stroke="#0f172a"
                  strokeWidth="2"
                  onMouseEnter={() => setHoveredPoint(d)}
                  onMouseLeave={() => setHoveredPoint(null)}
                />
                {/* X-axis date labels for every Nth point */}
                {(data.length <= 10 || i % Math.ceil(data.length / 7) === 0) && (
                  <text
                    x={cx}
                    y={chartHeight - 12}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="10"
                  >
                    {d.date.slice(5)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
