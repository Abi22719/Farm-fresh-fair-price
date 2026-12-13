export default function ReferencePriceChart({ historicalPrices = [], title = '6-Month Price Trend' }) {
  if (!historicalPrices || historicalPrices.length === 0) {
    return null;
  }

  const width = 560;
  const height = 200;
  const padLeft = 44;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 30;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const allVals = historicalPrices.flatMap((p) => [
    Number(p.avgMarketPrice || 0),
    Number(p.avgFarmPrice || 0),
  ]);
  const maxVal = Math.max(...allVals, 1);
  const yMax = Math.ceil(maxVal * 1.15);

  const mapPoints = (key) =>
    historicalPrices.map((d, idx) => {
      const x =
        historicalPrices.length > 1
          ? padLeft + (idx / (historicalPrices.length - 1)) * innerW
          : padLeft + innerW / 2;
      const y = padTop + innerH - (Number(d[key] || 0) / yMax) * innerH;
      return { x, y, label: d.month, val: Number(d[key] || 0) };
    });

  const marketPts = mapPoints('avgMarketPrice');
  const farmPts = mapPoints('avgFarmPrice');

  const toPath = (pts) => pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const yTicks = [0, 0.33, 0.66, 1].map((t) => ({
    val: (yMax * t).toFixed(1),
    y: padTop + innerH - t * innerH,
  }));

  return (
    <div className="bg-[#F6FAF7] rounded-2xl border border-[#DCE8E0] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h4 className="font-display font-bold text-sm text-[#143627]">{title}</h4>
        <div className="flex items-center gap-4 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 text-[#526B5D]">
            <span className="w-3 h-0.5 bg-[#8FA69A] inline-block" />
            Reference Market
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#1B4332]">
            <span className="w-3 h-0.5 bg-[#1B4332] inline-block" />
            Direct Farm Price
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
        {yTicks.map((t, i) => (
          <g key={i}>
            <line
              x1={padLeft}
              y1={t.y}
              x2={width - padRight}
              y2={t.y}
              stroke="#DCE8E0"
              strokeDasharray="3 3"
            />
            <text x={padLeft - 6} y={t.y + 4} textAnchor="end" fontSize="10" fill="#5B7265">
              ${t.val}
            </text>
          </g>
        ))}

        <path
          d={toPath(marketPts)}
          fill="none"
          stroke="#8FA69A"
          strokeWidth="2.5"
          strokeDasharray="5 4"
        />
        <path
          d={toPath(farmPts)}
          fill="none"
          stroke="#1B4332"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {marketPts.map((pt) => (
          <circle key={`m-${pt.label}`} cx={pt.x} cy={pt.y} r="3.5" fill="#8FA69A" />
        ))}
        {farmPts.map((pt) => (
          <g key={`f-${pt.label}`}>
            <circle cx={pt.x} cy={pt.y} r="4.5" fill="#1B4332" stroke="#FFF" strokeWidth="1.5" />
            <text x={pt.x} y={height - 8} textAnchor="middle" fontSize="10" fill="#4B6356">
              {pt.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
