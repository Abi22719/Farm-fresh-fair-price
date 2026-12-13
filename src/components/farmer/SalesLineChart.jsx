import { useState } from 'react';
import { TrendingUp } from 'lucide-react';

export default function SalesLineChart({ data = [] }) {
  const [metric, setMetric] = useState('revenue'); // 'revenue' | 'orders'
  const [hoverIdx, setHoverIdx] = useState(null);

  const width = 640;
  const height = 240;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 34;

  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const values = data.map((d) => (metric === 'revenue' ? Number(d.revenue || 0) : Number(d.orders || 0)));
  const maxVal = Math.max(...values, metric === 'revenue' ? 20 : 4);
  const yMax = Math.ceil(maxVal * 1.15);

  const points = data.map((d, idx) => {
    const x =
      data.length > 1
        ? padLeft + (idx / (data.length - 1)) * innerW
        : padLeft + innerW / 2;
    const val = metric === 'revenue' ? Number(d.revenue || 0) : Number(d.orders || 0);
    const y = padTop + innerH - (val / yMax) * innerH;
    return { x, y, val, label: d.label, revenue: d.revenue, orders: d.orders };
  });

  const polylinePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath =
    points.length > 0
      ? `${polylinePath} L ${points[points.length - 1].x} ${padTop + innerH} L ${points[0].x} ${padTop + innerH} Z`
      : '';

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    value: Math.round(yMax * t),
    y: padTop + innerH - t * innerH,
  }));

  const activePoint = hoverIdx !== null ? points[hoverIdx] : null;

  return (
    <div className="bg-white rounded-2xl border border-[#DCE8E0] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
            <TrendingUp className="w-4 h-4" />
            <span>6-Month Performance</span>
          </div>
          <h3 className="font-display font-bold text-lg text-[#143627]">
            Monthly Sales Overview
          </h3>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#F6FAF7] border border-[#DCE8E0]">
          <button
            type="button"
            onClick={() => setMetric('revenue')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              metric === 'revenue'
                ? 'bg-[#1B4332] text-white'
                : 'text-[#4B6356] hover:text-[#143627]'
            }`}
          >
            Earnings ($)
          </button>
          <button
            type="button"
            onClick={() => setMetric('orders')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              metric === 'orders'
                ? 'bg-[#1B4332] text-white'
                : 'text-[#4B6356] hover:text-[#143627]'
            }`}
          >
            Orders
          </button>
        </div>
      </div>

      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-56 sm:h-64 overflow-visible"
          role="img"
          aria-label="Monthly sales line chart"
        >
          <defs>
            <linearGradient id="salesAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B4332" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#1B4332" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Y Labels */}
          {yTicks.map((tick, i) => (
            <g key={i}>
              <line
                x1={padLeft}
                y1={tick.y}
                x2={width - padRight}
                y2={tick.y}
                stroke="#E6EFE9"
                strokeDasharray="4 4"
              />
              <text
                x={padLeft - 8}
                y={tick.y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#5B7265"
              >
                {metric === 'revenue' ? `$${tick.value}` : tick.value}
              </text>
            </g>
          ))}

          {/* Area Fill */}
          {areaPath && <path d={areaPath} fill="url(#salesAreaGrad)" />}

          {/* Line Path */}
          {polylinePath && (
            <path
              d={polylinePath}
              fill="none"
              stroke="#1B4332"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Data Points & X Labels */}
          {points.map((pt, idx) => (
            <g
              key={pt.label}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer"
            >
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoverIdx === idx ? 7 : 5}
                fill={hoverIdx === idx ? '#2D6A4F' : '#1B4332'}
                stroke="#FFFFFF"
                strokeWidth="2.5"
              />
              <text
                x={pt.x}
                y={height - 10}
                textAnchor="middle"
                fontSize="11"
                fontWeight={hoverIdx === idx ? '700' : '500'}
                fill="#4B6356"
              >
                {pt.label}
              </text>
              {/* Invisible wider hit target */}
              <circle cx={pt.x} cy={pt.y} r="18" fill="transparent" />
            </g>
          ))}

          {/* Hover Tooltip */}
          {activePoint && (
            <g transform={`translate(${Math.min(Math.max(activePoint.x - 56, 8), width - 122)}, ${Math.max(activePoint.y - 54, 4)})`}>
              <rect
                width="114"
                height="42"
                rx="10"
                fill="#143627"
                opacity="0.96"
              />
              <text x="57" y="17" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">
                {activePoint.label}
              </text>
              <text x="57" y="33" textAnchor="middle" fontSize="11" fill="#95D5B2">
                ${Number(activePoint.revenue || 0).toFixed(2)} • {activePoint.orders} ord
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
