import React, { useState } from 'react';
import type { MonitoringCheck } from '../../types';

interface ResponseTimeChartProps {
  checks: MonitoringCheck[];
  height?: number;
}

export const ResponseTimeChart: React.FC<ResponseTimeChartProps> = ({ checks, height = 220 }) => {
  const [hoveredPoint, setHoveredPoint] = useState<{ x: number; y: number; check: MonitoringCheck } | null>(null);

  if (!checks || checks.length === 0) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-dim)' }}>
        No response time data available yet.
      </div>
    );
  }

  // Order checks chronological (oldest to newest for timeline plot)
  const sorted = [...checks].reverse();

  const padding = { top: 20, right: 30, bottom: 30, left: 45 };
  const width = 600; // viewBox width

  const responseTimes = sorted.map((c) => c.responseTime || 0);
  const maxMs = Math.max(...responseTimes, 100);
  const minMs = Math.min(...responseTimes, 0);

  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  const getX = (index: number) => {
    if (sorted.length === 1) return padding.left + plotWidth / 2;
    return padding.left + (index / (sorted.length - 1)) * plotWidth;
  };

  const getY = (val: number) => {
    const range = maxMs - minMs || 1;
    return padding.top + plotHeight - ((val - minMs) / range) * plotHeight;
  };

  const points = sorted.map((c, i) => `${getX(i)},${getY(c.responseTime || 0)}`).join(' ');

  // Gradient area path
  const firstX = getX(0);
  const lastX = getX(sorted.length - 1);
  const bottomY = padding.top + plotHeight;
  const areaPoints = `${firstX},${bottomY} ${points} ${lastX},${bottomY}`;

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
        <defs>
          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.4" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Y Axis Grid lines */}
        {[0, 0.5, 1].map((ratio, i) => {
          const y = padding.top + plotHeight * ratio;
          const labelVal = Math.round(maxMs - ratio * (maxMs - minMs));
          return (
            <g key={i}>
              <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="rgba(255, 255, 255, 0.06)" strokeDasharray="4 4" />
              <text x={padding.left - 8} y={y + 4} textAnchor="end" fill="var(--text-dim)" fontSize="12">
                {labelVal}ms
              </text>
            </g>
          );
        })}

        {/* Gradient Fill */}
        <polygon points={areaPoints} fill="url(#chartGradient)" />

        {/* Path Line */}
        <polyline fill="none" stroke="var(--primary)" strokeWidth="2.5" points={points} strokeLinecap="round" strokeLinejoin="round" />

        {/* Data Points */}
        {sorted.map((c, i) => {
          const cx = getX(i);
          const cy = getY(c.responseTime || 0);
          return (
            <circle
              key={c.id || i}
              cx={cx}
              cy={cy}
              r={c.isSuccess ? 4 : 5}
              fill={c.isSuccess ? 'var(--primary)' : 'var(--danger)'}
              stroke="#0f172a"
              strokeWidth="2"
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHoveredPoint({ x: cx, y: cy, check: c })}
              onMouseLeave={() => setHoveredPoint(null)}
            />
          );
        })}
      </svg>

      {/* Hover Tooltip */}
      {hoveredPoint && (
        <div
          style={{
            position: 'absolute',
            top: `${hoveredPoint.y - 45}px`,
            left: `${(hoveredPoint.x / width) * 100}%`,
            transform: 'translateX(-50%)',
            background: '#1e293b',
            border: '1px solid var(--bg-card-border)',
            padding: '6px 10px',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.75rem',
            color: 'var(--text-main)',
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
            zIndex: 10,
            boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
          }}
        >
          <div>
            <strong>{hoveredPoint.check.responseTime} ms</strong> ({hoveredPoint.check.statusCode || 'Err'})
          </div>
          <div style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>
            {new Date(hoveredPoint.check.checkedAt).toLocaleTimeString()}
          </div>
        </div>
      )}
    </div>
  );
};
