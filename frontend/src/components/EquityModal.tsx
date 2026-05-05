import { useEffect, useMemo } from "react";
import type { EquityPoint } from "../types";
import { dirClass, pct, yen } from "../utils/format";
import { EquityChart } from "./EquityChart";

interface Props {
  curve: EquityPoint[];
  initial: number;
  current: number;
  onClose: () => void;
}

export const EquityModal = ({ curve, initial, current, onClose }: Props) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const stats = useMemo(() => {
    if (curve.length === 0) {
      return {
        peak: current,
        trough: current,
        drawdown: 0,
        drawdownPct: 0,
        first: null as string | null,
        last: null as string | null,
        snapshots: 0,
        totalReturn: current - initial,
        totalReturnPct: ((current - initial) / initial) * 100,
      };
    }
    const values = curve.map((c) => c.total_value);
    let peak = values[0];
    let maxDD = 0;
    let maxDDPct = 0;
    for (const v of values) {
      if (v > peak) peak = v;
      const dd = peak - v;
      if (dd > maxDD) { maxDD = dd; maxDDPct = (dd / peak) * 100; }
    }
    return {
      peak: Math.max(...values),
      trough: Math.min(...values),
      drawdown: maxDD,
      drawdownPct: maxDDPct,
      first: curve[0].ts,
      last: curve[curve.length - 1].ts,
      snapshots: curve.length,
      totalReturn: current - initial,
      totalReturnPct: ((current - initial) / initial) * 100,
    };
  }, [curve, initial, current]);

  const fmtDate = (iso: string | null): string =>
    iso ? new Date(iso).toLocaleString("ja-JP", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—";

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <div className="modal-title">
              <span className="accent">[</span> EQUITY CURVE <span className="accent">]</span>
            </div>
            <div className="modal-jp">資産推移 · MY PORTFOLIO</div>
          </div>
          <div className="modal-meta">
            <span>SNAPSHOTS · {stats.snapshots}</span>
            <span>FROM {fmtDate(stats.first)}</span>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        <div className="modal-metrics">
          <div className="metric">
            <div className="metric-lbl">CURRENT · 現在</div>
            <div className="metric-val">{yen(current)}</div>
          </div>
          <div className="metric">
            <div className="metric-lbl">INITIAL · 初期</div>
            <div className="metric-val">{yen(initial)}</div>
          </div>
          <div className={`metric ${dirClass(stats.totalReturn)}`}>
            <div className="metric-lbl">RETURN · 累積</div>
            <div className={`metric-val ${dirClass(stats.totalReturn)}`}>{yen(stats.totalReturn)}</div>
            <div className={`metric-sub ${dirClass(stats.totalReturnPct)}`}>{pct(stats.totalReturnPct)}</div>
          </div>
          <div className="metric">
            <div className="metric-lbl">PEAK · 最高</div>
            <div className="metric-val">{yen(stats.peak)}</div>
          </div>
          <div className="metric">
            <div className="metric-lbl">TROUGH · 最安</div>
            <div className="metric-val">{yen(stats.trough)}</div>
          </div>
          <div className="metric">
            <div className="metric-lbl">MAX DRAWDOWN</div>
            <div className="metric-val down">{yen(-stats.drawdown)}</div>
            <div className="metric-sub down">{pct(-stats.drawdownPct)}</div>
          </div>
        </div>

        <div className="modal-chart">
          <EquityChart curve={curve} initial={initial} />
        </div>

        <div className="modal-foot">
          <span>// CLICK BACKDROP OR PRESS ESC TO CLOSE</span>
        </div>
      </div>
    </div>
  );
};
