import { useEffect, useMemo, useRef, useState } from "react";
import type { EquityPoint } from "../types";
import { compactYen, formatTime } from "../utils/format";

interface Props {
  curve: EquityPoint[];
  initial: number;
}

export const EquityChart = ({ curve, initial }: Props) => {
  const ref = useRef<SVGSVGElement | null>(null);
  const [size, setSize] = useState({ w: 800, h: 300 });
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(() => {
      const r = ref.current!.getBoundingClientRect();
      setSize({ w: Math.max(320, r.width), h: Math.max(220, r.height) });
    });
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);

  const padding = { top: 24, right: 56, bottom: 28, left: 16 };
  const innerW = size.w - padding.left - padding.right;
  const innerH = size.h - padding.top - padding.bottom;

  const data = curve.length >= 2 ? curve : null;

  const calc = useMemo(() => {
    if (!data) return null;
    const values = data.map((d) => d.total_value);
    const min = Math.min(initial, ...values);
    const max = Math.max(initial, ...values);
    const span = Math.max(1, max - min);
    const pad = span * 0.08;
    const yMin = min - pad;
    const yMax = max + pad;
    const yRange = yMax - yMin;
    const xStep = innerW / Math.max(1, data.length - 1);

    const points = data.map((d, i) => ({
      x: padding.left + i * xStep,
      y: padding.top + ((yMax - d.total_value) / yRange) * innerH,
      v: d.total_value,
      ts: d.ts,
    }));
    const last = points[points.length - 1];
    const isUp = last.v >= initial;

    const pathD = points
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(" ");
    const fillD = `${pathD} L ${last.x.toFixed(1)} ${(padding.top + innerH).toFixed(1)} L ${points[0].x.toFixed(
      1
    )} ${(padding.top + innerH).toFixed(1)} Z`;
    const baselineY = padding.top + ((yMax - initial) / yRange) * innerH;

    const ticks = [yMin, yMin + (yMax - yMin) * 0.5, yMax];
    return { points, pathD, fillD, baselineY, isUp, last, yMin, yMax, ticks };
  }, [data, initial, innerW, innerH, padding.left, padding.top]);

  if (!calc) {
    return (
      <div className="chart-empty">
        <span>// AWAITING TELEMETRY DATA</span>
      </div>
    );
  }

  const colorUp = "#ff3a5e";
  const colorDown = "#29ffc6";
  const stroke = calc.isUp ? colorUp : colorDown;
  const glow = calc.isUp ? "rgba(255,58,94,0.55)" : "rgba(41,255,198,0.5)";

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!ref.current || !data) return;
    const rect = ref.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const xStep = innerW / Math.max(1, data.length - 1);
    const idx = Math.round((x - padding.left) / xStep);
    if (idx >= 0 && idx < data.length) setHoverIdx(idx);
    else setHoverIdx(null);
  };

  const hover = hoverIdx !== null ? calc.points[hoverIdx] : null;

  return (
    <div className="chart-wrap">
      <svg
        ref={ref}
        viewBox={`0 0 ${size.w} ${size.h}`}
        preserveAspectRatio="none"
        onMouseMove={onMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="eqfill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.32" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0" />
          </linearGradient>
          <filter id="eqglow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* horizontal grid */}
        {calc.ticks.map((t, i) => {
          const y = padding.top + ((calc.yMax - t) / (calc.yMax - calc.yMin)) * innerH;
          return (
            <g key={i}>
              <line
                x1={padding.left}
                x2={padding.left + innerW}
                y1={y}
                y2={y}
                stroke="rgba(60,96,160,0.18)"
                strokeDasharray="2 4"
              />
              <text
                x={size.w - padding.right + 8}
                y={y + 3}
                className="chart-axis-label"
                textAnchor="start"
              >
                {compactYen(t)}
              </text>
            </g>
          );
        })}

        {/* baseline */}
        <line
          x1={padding.left}
          x2={padding.left + innerW}
          y1={calc.baselineY}
          y2={calc.baselineY}
          stroke="#5d6781"
          strokeWidth="1"
          strokeDasharray="3 3"
          opacity="0.7"
        />
        <text
          x={size.w - padding.right + 8}
          y={calc.baselineY + 3}
          className="chart-axis-label"
          fill="#aab3c8"
        >
          BASE
        </text>

        {/* fill */}
        <path d={calc.fillD} fill="url(#eqfill)" />
        {/* line */}
        <path
          d={calc.pathD}
          fill="none"
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#eqglow)"
        />

        {/* trailing dot */}
        <circle
          cx={calc.last.x}
          cy={calc.last.y}
          r="4"
          fill={stroke}
          style={{ filter: `drop-shadow(0 0 6px ${glow})` }}
        />
        <circle cx={calc.last.x} cy={calc.last.y} r="9" fill="none" stroke={stroke} strokeWidth="0.6" opacity="0.5">
          <animate attributeName="r" from="6" to="14" dur="1.6s" repeatCount="indefinite" />
          <animate attributeName="opacity" from="0.6" to="0" dur="1.6s" repeatCount="indefinite" />
        </circle>

        {/* x-axis ticks */}
        {[0, Math.floor(calc.points.length / 2), calc.points.length - 1].map((i) => (
          <text
            key={i}
            x={calc.points[i].x}
            y={size.h - 8}
            className="chart-axis-label"
            textAnchor="middle"
          >
            {formatTime(calc.points[i].ts)}
          </text>
        ))}

        {/* hover crosshair */}
        {hover && (
          <g>
            <line
              x1={hover.x}
              x2={hover.x}
              y1={padding.top}
              y2={padding.top + innerH}
              stroke={stroke}
              strokeOpacity="0.4"
              strokeWidth="1"
              strokeDasharray="2 3"
            />
            <circle cx={hover.x} cy={hover.y} r="4" fill="#04050a" stroke={stroke} strokeWidth="1.6" />
            <g transform={`translate(${Math.min(hover.x + 12, size.w - padding.right - 100)}, ${Math.max(padding.top + 12, hover.y - 18)})`}>
              <rect width="120" height="38" fill="#0a0e1c" stroke={stroke} strokeOpacity="0.6" />
              <text x="8" y="15" className="chart-axis-label" fill="#aab3c8">
                {formatTime(hover.ts)}
              </text>
              <text
                x="8"
                y="30"
                fontFamily="Oxanium, sans-serif"
                fontSize="13"
                fontWeight="500"
                fill={stroke}
              >
                ¥{Math.round(hover.v).toLocaleString("ja-JP")}
              </text>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
};
