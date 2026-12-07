import { useState } from 'react';

// Single-series column chart: one hue, no legend, hover tooltip, table view.
export default function BarChart({ data, format, tickFormat = format, label }) {
  const [hover, setHover] = useState(null);
  const W = 640, H = 220, padL = 52, padB = 28, padT = 12, gap = 2;
  const max = Math.max(1, ...data.map((d) => d.value));
  const step = niceStep(max / 4);
  const top = Math.ceil(max / step) * step;
  const plotW = W - padL, plotH = H - padB - padT;
  const slot = plotW / data.length;
  const bw = Math.min(56, slot * 0.6);
  const y = (v) => padT + plotH - (v / top) * plotH;
  const ticks = [];
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(v);

  return (
    <figure className="viz-root chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W} y1={y(t)} y2={y(t)} className="grid" />
            <text x={padL - 8} y={y(t) + 4} textAnchor="end" className="tick">
              {tickFormat(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = padL + i * slot + (slot - bw) / 2;
          const h = Math.max(0, y(0) - y(d.value) - gap / 2);
          return (
            <g
              key={d.label}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              tabIndex={0}
            >
              <rect x={padL + i * slot} y={padT} width={slot} height={plotH} fill="transparent" />
              {h > 0 && <path d={roundTop(x, y(0), bw, h, Math.min(4, h))} className={hover === i ? 'bar on' : 'bar'} />}
              <text x={padL + i * slot + slot / 2} y={H - 8} textAnchor="middle" className="tick">
                {d.label}
              </text>
            </g>
          );
        })}
        <line x1={padL} x2={W} y1={y(0)} y2={y(0)} className="axis" />
        {hover !== null && (
          <Tip x={padL + hover * slot + slot / 2} y={y(data[hover].value)} W={W}
               title={data[hover].full || data[hover].label} value={format(data[hover].value)} sub={data[hover].sub} />
        )}
      </svg>
      <details>
        <summary>Show as table</summary>
        <table className="mini">
          <tbody>
            {data.map((d) => (
              <tr key={d.label}><td>{d.full || d.label}</td><td className="r">{format(d.value)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

function Tip({ x, y, W, title, value, sub }) {
  const w = 150, h = sub ? 58 : 44;
  const tx = Math.min(Math.max(x - w / 2, 0), W - w);
  const ty = Math.max(0, y - h - 8);
  return (
    <g className="tip" pointerEvents="none">
      <rect x={tx} y={ty} width={w} height={h} rx={6} />
      <text x={tx + 10} y={ty + 18} className="tip-t">{title}</text>
      <text x={tx + 10} y={ty + 36} className="tip-v">{value}</text>
      {sub && <text x={tx + 10} y={ty + 51} className="tip-t">{sub}</text>}
    </g>
  );
}

function roundTop(x, base, w, h, r) {
  const t = base - h;
  return `M${x},${base} V${t + r} Q${x},${t} ${x + r},${t} H${x + w - r} Q${x + w},${t} ${x + w},${t + r} V${base} Z`;
}

function niceStep(raw) {
  const p = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  const n = raw / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}
