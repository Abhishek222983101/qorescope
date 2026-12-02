/**
 * Batches per day for one rollup, as plain bars. No smoothing and no projection: each bar is a count.
 * The last bar is today so far, drawn lighter. Every bar has a title, and the summary is in the label.
 */
export function LivenessChart({ series, className }: { series: { day: string; n: number }[]; className?: string }) {
  const W = 720;
  const H = 150;
  const pad = { l: 34, r: 8, t: 10, b: 24 };
  const max = Math.max(1, ...series.map((s) => s.n));
  const top = Math.max(1, Math.ceil(max / 5) * 5);
  const bw = (W - pad.l - pad.r) / Math.max(1, series.length);
  const total = series.reduce((n, s) => n + s.n, 0);
  const active = series.filter((s) => s.n > 0).length;
  const label = `Batches per day over the last ${series.length} days: ${total} in total, posted on ${active} of ${series.length} days. Busiest day ${max}.`;
  const y = (n: number) => pad.t + (H - pad.t - pad.b) * (1 - n / top);
  const fmt = (d: string) => `${Number(d.slice(8, 10))}/${Number(d.slice(5, 7))}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className={className}>
      {[0, top / 2, top].map((v) => (
        <g key={v}>
          <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="var(--hairline)" />
          <text x={pad.l - 6} y={y(v)} textAnchor="end" dominantBaseline="central" className="fill-muted-foreground font-mono" style={{ fontSize: 10 }}>
            {Math.round(v)}
          </text>
        </g>
      ))}
      {series.map((s, i) => {
        const h = Math.max(s.n > 0 ? 1.5 : 0, H - pad.b - y(s.n));
        const last = i === series.length - 1;
        return (
          <rect key={s.day} x={pad.l + i * bw + 1.5} y={H - pad.b - h} width={Math.max(1, bw - 3)} height={h} rx={1.5} fill="var(--foreground)" opacity={last ? 0.35 : 0.8}>
            <title>{`${s.day}: ${s.n} batch${s.n === 1 ? "" : "es"}${last ? " (today so far)" : ""}`}</title>
          </rect>
        );
      })}
      {[0, Math.floor((series.length - 1) / 2), series.length - 1].map((i) =>
        series[i] ? (
          <text key={i} x={pad.l + i * bw + bw / 2} y={H - 6} textAnchor={i === 0 ? "start" : i === series.length - 1 ? "end" : "middle"} className="fill-muted-foreground font-mono" style={{ fontSize: 10 }}>
            {fmt(series[i]!.day)}
          </text>
        ) : null,
      )}
    </svg>
  );
}
