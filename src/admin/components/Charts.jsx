import { useEffect, useMemo, useRef, useState } from 'react';
import { money } from '../format';

function niceMax(v) {
  if (v <= 0) return 4;
  const step = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 2.5, 4, 5, 8, 10]) {
    if (m * step >= v) return m * step;
  }
  return 10 * step;
}

function smoothPath(points) {
  if (points.length < 2) return '';
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i - 1] || points[i];
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const [x3, y3] = points[i + 2] || points[i + 1];
    const lo = Math.min(y1, y2);
    const hi = Math.max(y1, y2);
    const clamp = (v) => Math.min(hi, Math.max(lo, v));
    const c1x = x1 + (x2 - x0) / 6;
    const c1y = clamp(y1 + (y2 - y0) / 6);
    const c2x = x2 - (x3 - x1) / 6;
    const c2y = clamp(y2 - (y3 - y1) / 6);
    d += ` C${c1x},${c1y} ${c2x},${c2y} ${x2},${y2}`;
  }
  return d;
}

function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

export function LineChart({ labels, series, height = 340 }) {
  const [hover, setHover] = useState(null);
  const [ref, measured] = useWidth();
  const W = Math.max(280, measured || 600);
  const H = height;
  const pad = { l: 64, r: 16, t: 56, b: 40 };
  const max = useMemo(() => niceMax(Math.max(0, ...series.flatMap((s) => s.data))), [series]);
  const ticks = 4;
  const x = (i) => pad.l + (labels.length === 1 ? 0 : (i * (W - pad.l - pad.r)) / (labels.length - 1));
  const y = (v) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const step = Math.max(1, Math.ceil(labels.length / Math.max(2, Math.floor((W - pad.l) / 44))));

  return (
    <div className="a-chart" ref={ref}>
      <div className="a-chart__legend">
        {series.map((s) => <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>)}
      </div>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={series.map((s) => s.name).join(', ')} onMouseLeave={() => setHover(null)}>
        {Array.from({ length: ticks + 1 }, (_, i) => {
          const v = (max / ticks) * i;
          return (
            <g key={i}>
              <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} className="a-chart__grid" />
              <text x={pad.l - 10} y={y(v) + 4} textAnchor="end" className="a-chart__tick">${Math.round(v)}</text>
            </g>
          );
        })}
        {labels.map((l, i) => (
          <g key={l}>
            <line x1={x(i)} x2={x(i)} y1={pad.t} y2={H - pad.b} className="a-chart__grid" />
            {i % step === 0 && <text x={x(i)} y={H - pad.b + 24} textAnchor="middle" className="a-chart__tick">{String(l).slice(0, 3)}</text>}
          </g>
        ))}
        {series.map((s) => (
          <path key={s.name} d={smoothPath(s.data.map((v, i) => [x(i), y(v)]))} fill="none" stroke={s.color} strokeWidth="4" strokeLinecap="round" />
        ))}
        {labels.map((l, i) => (
          <rect key={`h${l}`} x={x(i) - (W - pad.l - pad.r) / labels.length / 2} y={pad.t} width={(W - pad.l - pad.r) / labels.length} height={H - pad.t - pad.b} fill="transparent" onMouseEnter={() => setHover(i)} />
        ))}
        {hover != null && (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke="#b6c2d9" strokeDasharray="4 4" />
            {series.map((s) => <circle key={s.name} cx={x(hover)} cy={y(s.data[hover])} r="6" fill="#fff" stroke={s.color} strokeWidth="3" />)}
          </g>
        )}
      </svg>
      {hover != null && (
        <div className="a-chart__tip" style={{ left: `${(x(hover) / W) * 100}%` }}>
          <strong>{labels[hover]}</strong>
          {series.map((s) => <span key={s.name}><i style={{ background: s.color }} />{s.name}: {money(s.data[hover])}</span>)}
        </div>
      )}
    </div>
  );
}

export function DonutChart({ parts, total, label }) {
  const r = 70;
  const c = 2 * Math.PI * r;
  const sum = parts.reduce((n, p) => n + p.value, 0) || 1;
  let offset = 0;
  return (
    <div className="a-donut">
      <svg viewBox="0 0 200 200" role="img" aria-label={`${total} ${label}`}>
        <g transform="rotate(-90 100 100)">
          {parts.map((p) => {
            const len = (p.value / sum) * c;
            const el = <circle key={p.label} cx="100" cy="100" r={r} fill="none" stroke={p.color} strokeWidth="36" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} />;
            offset += len;
            return el;
          })}
        </g>
        <circle cx="100" cy="100" r="52" fill="#fff" />
        <text x="100" y="98" textAnchor="middle" className="a-donut__total">{total}</text>
        <text x="100" y="118" textAnchor="middle" className="a-donut__label">{label.split(' ')[0]}</text>
        <text x="100" y="134" textAnchor="middle" className="a-donut__label">{label.split(' ').slice(1).join(' ')}</text>
      </svg>
      <ul className="a-donut__legend">
        {parts.map((p) => <li key={p.label} style={{ color: p.color }}><i style={{ background: p.color }} />{p.label} ({p.value})</li>)}
      </ul>
    </div>
  );
}
