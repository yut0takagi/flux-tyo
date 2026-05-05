"""Holding-level and portfolio-level alert computation.

Pure read-only — used by /api/alerts and the /check command to surface
"yabai" conditions for Claude to evaluate.
"""
from datetime import datetime
from typing import Any

from .market import JST, market_status
from .portfolio import get_portfolio
from .prices import PriceError, get_quote

# Alert thresholds (percentage points unless noted)
STOP_LOSS_CRIT = -8.0      # unrealized_pct ≤ -8% → 損切り強く検討
STOP_LOSS_WARN = -5.0      # unrealized_pct ≤ -5% → 警戒
TAKE_PROFIT = 10.0         # unrealized_pct ≥ +10% → 利確検討
INTRADAY_DROP = -3.0       # 当日変動 ≤ -3% → 急落
INTRADAY_SPIKE = 3.0       # 当日変動 ≥ +3% → 急騰
NEAR_52W_LOW_PCT = 2.0     # 52週安値から +2% 以内 → 底接近
PORTFOLIO_DD_WARN = -3.0
PORTFOLIO_DD_CRIT = -5.0
CASH_BUFFER_FLOOR = 20.0   # 現金比率 < 20% でルール違反

LEVEL_CRIT = "crit"
LEVEL_WARN = "warn"
LEVEL_INFO = "info"


def _alert(level: str, kind: str, message: str, ticker: str | None = None, **data: Any) -> dict[str, Any]:
    a = {"level": level, "kind": kind, "message": message}
    if ticker:
        a["ticker"] = ticker
    if data:
        a["data"] = data
    return a


def compute_alerts() -> dict[str, Any]:
    p = get_portfolio()
    is_open, status_msg = market_status()

    alerts: list[dict[str, Any]] = []

    cash_pct = (p["cash"] / p["total_value"] * 100.0) if p["total_value"] > 0 else 0.0
    if p["holdings"] and cash_pct < CASH_BUFFER_FLOOR:
        alerts.append(_alert(
            LEVEL_WARN, "CASH_BUFFER_LOW",
            f"現金バッファ {cash_pct:.1f}% < 20% (リスク管理ルール違反)",
            cash_pct=round(cash_pct, 2),
        ))

    pnl_pct = p["total_pnl_pct"] or 0.0
    if pnl_pct <= PORTFOLIO_DD_CRIT:
        alerts.append(_alert(
            LEVEL_CRIT, "PORTFOLIO_DD_CRIT",
            f"ポートフォリオ全体 {pnl_pct:+.2f}% (≤ {PORTFOLIO_DD_CRIT:.0f}%) — 全体リスク見直し検討",
            pnl_pct=round(pnl_pct, 2),
        ))
    elif pnl_pct <= PORTFOLIO_DD_WARN:
        alerts.append(_alert(
            LEVEL_WARN, "PORTFOLIO_DD_WARN",
            f"ポートフォリオ全体 {pnl_pct:+.2f}% — 含み損拡大に注意",
            pnl_pct=round(pnl_pct, 2),
        ))

    for h in p["holdings"]:
        ticker = h["ticker"]

        try:
            q = get_quote(ticker)
        except PriceError:
            q = {}

        change_pct = q.get("change_pct")
        f52_low = q.get("fifty_two_week_low")
        current = h.get("current_price")
        unr_pct = h.get("unrealized_pct")

        if unr_pct is not None:
            if unr_pct <= STOP_LOSS_CRIT:
                alerts.append(_alert(
                    LEVEL_CRIT, "STOP_LOSS_CRIT",
                    f"{ticker}: 含み損 {unr_pct:+.2f}% (≤ {STOP_LOSS_CRIT:.0f}%) — 損切り検討",
                    ticker=ticker, unrealized_pct=round(unr_pct, 2),
                ))
            elif unr_pct <= STOP_LOSS_WARN:
                alerts.append(_alert(
                    LEVEL_WARN, "STOP_LOSS_WARN",
                    f"{ticker}: 含み損 {unr_pct:+.2f}% — 警戒水準",
                    ticker=ticker, unrealized_pct=round(unr_pct, 2),
                ))
            elif unr_pct >= TAKE_PROFIT:
                alerts.append(_alert(
                    LEVEL_INFO, "TAKE_PROFIT_OPP",
                    f"{ticker}: 含み益 {unr_pct:+.2f}% (≥ +{TAKE_PROFIT:.0f}%) — 部分利確検討余地",
                    ticker=ticker, unrealized_pct=round(unr_pct, 2),
                ))

        if change_pct is not None:
            if change_pct <= INTRADAY_DROP:
                alerts.append(_alert(
                    LEVEL_WARN, "INTRADAY_DROP",
                    f"{ticker}: 当日 {change_pct:+.2f}% (≤ {INTRADAY_DROP:.0f}%) — 急落",
                    ticker=ticker, change_pct=round(change_pct, 2),
                ))
            elif change_pct >= INTRADAY_SPIKE:
                alerts.append(_alert(
                    LEVEL_INFO, "INTRADAY_SPIKE",
                    f"{ticker}: 当日 {change_pct:+.2f}% (≥ +{INTRADAY_SPIKE:.0f}%) — 急騰",
                    ticker=ticker, change_pct=round(change_pct, 2),
                ))

        if current and f52_low and f52_low > 0:
            margin_pct = (current / f52_low - 1) * 100.0
            if margin_pct <= NEAR_52W_LOW_PCT:
                if margin_pct < 0:
                    alerts.append(_alert(
                        LEVEL_CRIT, "BELOW_52W_LOW",
                        f"{ticker}: 52週安値 ¥{f52_low:.0f} を {abs(margin_pct):.2f}% 下回る — 新安値更新",
                        ticker=ticker, fifty_two_week_low=f52_low, margin_pct=round(margin_pct, 2),
                    ))
                else:
                    alerts.append(_alert(
                        LEVEL_WARN, "NEAR_52W_LOW",
                        f"{ticker}: 52週安値 ¥{f52_low:.0f} まで +{margin_pct:.2f}% — 安値接近",
                        ticker=ticker, fifty_two_week_low=f52_low, margin_pct=round(margin_pct, 2),
                    ))

    crit_count = sum(1 for a in alerts if a["level"] == LEVEL_CRIT)
    warn_count = sum(1 for a in alerts if a["level"] == LEVEL_WARN)
    info_count = sum(1 for a in alerts if a["level"] == LEVEL_INFO)

    return {
        "checked_at": datetime.now(JST).isoformat(),
        "market_open": is_open,
        "market_status": status_msg,
        "summary": {
            "crit": crit_count,
            "warn": warn_count,
            "info": info_count,
            "total": len(alerts),
        },
        "portfolio": {
            "total_value": p["total_value"],
            "total_pnl_pct": round(pnl_pct, 2),
            "cash_pct": round(cash_pct, 2),
            "holdings_count": len(p["holdings"]),
        },
        "alerts": alerts,
    }
