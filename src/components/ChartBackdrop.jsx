import React from 'react';

/**
 * Minimal background: a sparse, quiet row of thin green candlesticks sitting
 * low in the frame. No grid, axis, glow or overlays. Vector SVG (crisp at 4K),
 * deterministic, static for performance. Overall faintness via --chart-op.
 */
function ChartBackdrop() {
  const W = 2400;
  const H = 700;
  let seed = 21;
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };

  const UP = 'rgba(96, 165, 250, 0.85)';
  const DOWN = 'rgba(71, 99, 150, 0.8)';

  const top = H * 0.56;
  const bot = H * 0.9;
  const n = 34;
  const cs = [];
  let price = (top + bot) / 2;
  let vel = 0;
  for (let i = 0; i < n; i++) {
    const x = 70 + (i / (n - 1)) * (W - 140);
    if (rnd() < 0.22) vel = (rnd() - 0.5) * 22;
    vel += (rnd() - 0.5) * 6;
    vel = Math.max(-14, Math.min(14, vel));
    const open = price;
    price = Math.max(top, Math.min(bot, price + vel));
    const close = price;
    const u = close <= open;
    const bt = Math.min(open, close);
    const bb = Math.max(open, close);
    cs.push({ x, u, bt, bb, hi: bt - (3 + rnd() * 14), lo: bb + (3 + rnd() * 14) });
  }
  const bw = 7;

  return (
    <div className="chart-bg" aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height="100%">
        {cs.map((c, i) => {
          const col = c.u ? UP : DOWN;
          return (
            <g key={i}>
              <line x1={c.x} y1={c.hi} x2={c.x} y2={c.lo} stroke={col} strokeWidth="1.2" />
              <rect x={c.x - bw / 2} y={c.bt} width={bw} height={Math.max(2, c.bb - c.bt)} fill={col} rx="1.5" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default ChartBackdrop;
