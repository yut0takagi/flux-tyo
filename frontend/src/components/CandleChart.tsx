import { useEffect, useMemo, useRef, useState } from "react";
import { api, DEFAULT_UNIVERSE } from "../api";
import type { Bar } from "../types";

const RANGES: { label: string; days: number }[] = [
  { label: "1M", days: 30 },
  { label: "3M", days: 90 },
  { label: "6M", days: 180 },
  { label: "1Y", days: 365 },
];

const ma = (values: number[], period: number): (number | null)[] =>
  values.map((_, i) => {
    if (i < period - 1) return null;
    const slice = values.slice(i - period + 1, i + 1);
    return slice.reduce((a, b) => a + b, 0) / period;
  });

const compactJP = (n: number): string => {
  if (n >= 1e8) return `${(n / 1e8).toFixed(1)}億`;
  if (n >= 1e4) return `${(n / 1e4).toFixed(1)}万`;
  return Math.round(n).toLocaleString("ja-JP");
};

export const CandleChart = ({ ticker }: { ticker: string }) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 800, h: 380 });
  const [days, setDays] = useState(60);
  const [bars, setBars] = useState<Bar[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!wrapRef.current) return;
    const ro = new ResizeObserver(() => {
      const r = wrapRef.current!.getBoundingClientRect();
      setSize({ w: Math.max(360, r.width), h: Math.max(320, r.height) });
    });
    ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!ticker) { setBars([]); return; }
    let cancelled = false;
    setLoading(true);
    setError(null);
    api.history(ticker, days)
      .then((d) => { if (!cancelled) setBars(d.bars || []); })
      .catch((e) => { if (!cancelled) { setError((e as Error).message); setBars([]); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [ticker, days]);

  const padding = { top: 14, right: 64, bottom: 56, left: 12 };
  const innerW = size.w - padding.left - padding.right;
  const totalH = size.h - padding.top - padding.bottom;
  const candleH = Math.floor(totalH * 0.74);
  const volH = totalH - candleH - 10;

  const calc = useMemo(() => {
    const valid = bars.filter(
      (b) =>
        b.high !== null && b.low !== null && b.open !== null && b.close !== null
    );
    if (valid.length === 0) return null;

    const yMax = Math.max(...valid.map((b) => b.high!));
    const yMin = Math.min(...valid.map((b) => b.low!));
    const pad = (yMax - yMin) * 0.06 || 1;
    const yyMax = yMax + pad;
    const yyMin = yMin - pad;
    const yRange = yyMax - yyMin;

    const slotW = innerW / valid.length;
    const bodyW = Math.max(2, slotW * 0.62);
    const candleY0 = padding.top;
    const candleY1 = padding.top + candleH;

    const closes = valid.map((b) => b.close!);
    const ma5 = ma(closes, 5);
    const ma25 = ma(closes, 25);
    const ma75 = ma(closes, 75);

    const candles = valid.map((b, i) => {
      const cx = padding.left + i * slotW + slotW / 2;
      const yHigh = candleY0 + ((yyMax - b.high!) / yRange) * candleH;
      const yLow = candleY0 + ((yyMax - b.low!) / yRange) * candleH;
      const yOpen = candleY0 + ((yyMax - b.open!) / yRange) * candleH;
      const yClose = candleY0 + ((yyMax - b.close!) / yRange) * candleH;
      const isUp = b.close! >= b.open!;
      const bodyTop = Math.min(yOpen, yClose);
      const bodyHeight = Math.max(1, Math.abs(yClose - yOpen));
      return {
        ...b,
        i,
        cx,
        yHigh,
        yLow,
        yOpen,
        yClose,
        isUp,
        bodyTop,
        bodyHeight,
      };
    });

    // Volume scaling
    const volMax = Math.max(...valid.map((b) => b.volume ?? 0)) || 1;
    const volBarsY0 = candleY1 + 10;
    const volBars = valid.map((b, i) => {
      const cx = padding.left + i * slotW + slotW / 2;
      const v = b.volume ?? 0;
      const h = (v / volMax) * volH;
      return {
        cx,
        x: cx - bodyW / 2,
        y: volBarsY0 + (volH - h),
        w: bodyW,
        h,
        isUp: b.close! >= b.open!,
      };
    });

    // MA polylines
    const maPoints = (arr: (number | null)[]) =>
      arr
        .map((v, i) => {
          if (v === null) return null;
          const cx = padding.left + i * slotW + slotW / 2;
          const cy = candleY0 + ((yyMax - v) / yRange) * candleH;
          return `${cx.toFixed(1)},${cy.toFixed(1)}`;
        })
        .filter((p): p is string => p !== null)
        .join(" ");

    const yTicks = [yyMin, yyMin + yRange / 4, yyMin + yRange / 2, yyMin + (yRange * 3) / 4, yyMax];

    return {
      candles,
      volBars,
      ma5: maPoints(ma5),
      ma25: maPoints(ma25),
      ma75: maPoints(ma75),
      yyMin,
      yyMax,
      yRange,
      slotW,
      bodyW,
      candleY0,
      candleY1,
      volBarsY0,
      yTicks,
      volMax,
    };
  }, [bars, innerW, candleH, volH, padding.top, padding.left]);

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!wrapRef.current || !calc) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const idx = Math.floor((x - padding.left) / calc.slotW);
    if (idx >= 0 && idx < calc.candles.length) setHoverIdx(idx);
    else setHoverIdx(null);
  };

  const security = DEFAULT_UNIVERSE.find((u) => u.ticker === ticker);
  const hover = hoverIdx !== null && calc ? calc.candles[hoverIdx] : null;

  return (
    <div className="candle">
      <div className="candle-head">
        <div className="candle-title">
          <span className="candle-tk">{ticker.replace(".T", "")}</span>
          {security && <span className="candle-name">{security.name}</span>}
        </div>
        <div className="candle-ranges">
          {RANGES.map((r) => (
            <button
              key={r.label}
              className={`range-btn ${days === r.days ? "active" : ""}`}
              onClick={() => setDays(r.days)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {loading && bars.length === 0 && (
        <div className="empty-state"><span>// FETCHING OHLC…</span></div>
      )}
      {error && bars.length === 0 && (
        <div className="empty-state"><span style={{ color: "var(--up)" }}>// ERROR · {error}</span></div>
      )}
      {!loading && !error && bars.length === 0 && ticker && (
        <div className="empty-state"><span>// NO DATA</span></div>
      )}

      <div className="candle-wrap" ref={wrapRef}>
        {calc && (
          <svg
            viewBox={`0 0 ${size.w} ${size.h}`}
            preserveAspectRatio="none"
            onMouseMove={onMove}
            onMouseLeave={() => setHoverIdx(null)}
          >
            <defs>
              <filter id="cgl" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="0.6" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* horizontal grid for price */}
            {calc.yTicks.map((t, i) => {
              const y = calc.candleY0 + ((calc.yyMax - t) / calc.yRange) * candleH;
              return (
                <g key={`h-${i}`}>
                  <line
                    x1={padding.left}
                    x2={padding.left + innerW}
                    y1={y}
                    y2={y}
                    stroke="rgba(60,96,160,0.14)"
                    strokeDasharray="2 4"
                  />
                  <text
                    x={size.w - padding.right + 8}
                    y={y + 3}
                    className="chart-axis-label"
                    fill="#aab3c8"
                  >
                    ¥{Math.round(t).toLocaleString("ja-JP")}
                  </text>
                </g>
              );
            })}

            {/* MA lines (under candles) */}
            {calc.ma75 && (
              <polyline points={calc.ma75} fill="none" stroke="#b87bff" strokeWidth="1" opacity="0.6" />
            )}
            {calc.ma25 && (
              <polyline points={calc.ma25} fill="none" stroke="#ffd23f" strokeWidth="1" opacity="0.85" />
            )}
            {calc.ma5 && (
              <polyline points={calc.ma5} fill="none" stroke="#29d4ff" strokeWidth="1" opacity="0.85" />
            )}

            {/* candles */}
            {calc.candles.map((c) => {
              const color = c.isUp ? "#ff3a5e" : "#29ffc6";
              const dim = hoverIdx !== null && hoverIdx !== c.i ? 0.55 : 1;
              return (
                <g key={c.i} opacity={dim}>
                  {/* wick */}
                  <line
                    x1={c.cx}
                    x2={c.cx}
                    y1={c.yHigh}
                    y2={c.yLow}
                    stroke={color}
                    strokeWidth="1"
                  />
                  {/* body */}
                  <rect
                    x={c.cx - calc.bodyW / 2}
                    y={c.bodyTop}
                    width={calc.bodyW}
                    height={c.bodyHeight}
                    fill={color}
                    fillOpacity={c.isUp ? 0.95 : 0.95}
                    stroke={color}
                    strokeWidth="0.6"
                    filter="url(#cgl)"
                  />
                </g>
              );
            })}

            {/* volume divider */}
            <line
              x1={padding.left}
              x2={padding.left + innerW}
              y1={calc.candleY1 + 4}
              y2={calc.candleY1 + 4}
              stroke="rgba(60,96,160,0.3)"
              strokeWidth="1"
            />
            <text
              x={size.w - padding.right + 8}
              y={calc.candleY1 + 16}
              className="chart-axis-label"
              fill="#67708a"
            >
              VOL
            </text>

            {/* volume bars */}
            {calc.volBars.map((v, i) => (
              <rect
                key={`v-${i}`}
                x={v.x}
                y={v.y}
                width={v.w}
                height={Math.max(0.5, v.h)}
                fill={v.isUp ? "#ff3a5e" : "#29ffc6"}
                fillOpacity={hoverIdx !== null && hoverIdx !== i ? 0.25 : 0.45}
              />
            ))}

            {/* x-axis date labels (3 evenly spaced) */}
            {[0, Math.floor(calc.candles.length / 2), calc.candles.length - 1].map((i) => (
              <text
                key={`xa-${i}`}
                x={calc.candles[i].cx}
                y={size.h - 32}
                className="chart-axis-label"
                textAnchor="middle"
                fill="#67708a"
              >
                {calc.candles[i].date.slice(5)}
              </text>
            ))}

            {/* MA legend */}
            <g transform={`translate(${padding.left + 8}, ${padding.top + 14})`}>
              <text x="0" y="0" className="chart-axis-label" fill="#29d4ff">MA5</text>
              <text x="34" y="0" className="chart-axis-label" fill="#ffd23f">MA25</text>
              <text x="72" y="0" className="chart-axis-label" fill="#b87bff">MA75</text>
            </g>

            {/* hover crosshair + tooltip */}
            {hover && (
              <g>
                <line
                  x1={hover.cx}
                  x2={hover.cx}
                  y1={padding.top}
                  y2={size.h - padding.bottom}
                  stroke="#aab3c8"
                  strokeOpacity="0.4"
                  strokeWidth="0.8"
                  strokeDasharray="2 3"
                />
                <g
                  transform={`translate(${Math.min(hover.cx + 10, size.w - padding.right - 170)}, ${padding.top + 4})`}
                >
                  <rect
                    width="160"
                    height="106"
                    fill="#0a0e1c"
                    stroke={hover.isUp ? "#ff3a5e" : "#29ffc6"}
                    strokeOpacity="0.7"
                  />
                  <text x="10" y="14" className="chart-axis-label" fill="#aab3c8">
                    {hover.date}
                  </text>
                  <g fontFamily="JetBrains Mono, monospace" fontSize="10.5" fill="#e8eef7">
                    <text x="10" y="32">O ¥{hover.open!.toLocaleString("ja-JP")}</text>
                    <text x="10" y="48" fill="#ff3a5e">H ¥{hover.high!.toLocaleString("ja-JP")}</text>
                    <text x="10" y="64" fill="#29ffc6">L ¥{hover.low!.toLocaleString("ja-JP")}</text>
                    <text x="10" y="80">C ¥{hover.close!.toLocaleString("ja-JP")}</text>
                    <text x="10" y="98" fill="#67708a">V {compactJP(hover.volume ?? 0)}</text>
                  </g>
                </g>
              </g>
            )}
          </svg>
        )}
      </div>
    </div>
  );
};
