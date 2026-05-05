from datetime import datetime, timezone
from typing import Any

from .db import get_conn
from .prices import get_last_price, PriceError


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_portfolio() -> dict[str, Any]:
    with get_conn() as conn:
        acc = conn.execute(
            "SELECT cash, initial_capital, created_at FROM account WHERE id = 1"
        ).fetchone()
        rows = conn.execute(
            "SELECT ticker, quantity, avg_cost FROM holdings WHERE quantity > 0 ORDER BY ticker"
        ).fetchall()

    cash = float(acc["cash"])
    initial = float(acc["initial_capital"])
    holdings: list[dict[str, Any]] = []
    positions_value = 0.0

    for r in rows:
        ticker = r["ticker"]
        qty = int(r["quantity"])
        avg = float(r["avg_cost"])
        try:
            price = get_last_price(ticker)
            price_error = None
        except PriceError as e:
            price = avg  # fallback so totals stay sensible
            price_error = str(e)
        market_value = price * qty
        cost_basis = avg * qty
        unrealized = market_value - cost_basis
        unrealized_pct = (unrealized / cost_basis * 100.0) if cost_basis > 0 else None
        positions_value += market_value
        holdings.append(
            {
                "ticker": ticker,
                "quantity": qty,
                "avg_cost": avg,
                "current_price": price,
                "market_value": market_value,
                "cost_basis": cost_basis,
                "unrealized_pnl": unrealized,
                "unrealized_pct": unrealized_pct,
                "price_error": price_error,
            }
        )

    total_value = cash + positions_value
    total_pnl = total_value - initial
    total_pct = (total_pnl / initial * 100.0) if initial > 0 else None

    return {
        "cash": cash,
        "initial_capital": initial,
        "positions_value": positions_value,
        "total_value": total_value,
        "total_pnl": total_pnl,
        "total_pnl_pct": total_pct,
        "holdings": holdings,
        "created_at": acc["created_at"],
    }


def snapshot_equity() -> None:
    p = get_portfolio()
    with get_conn() as conn:
        conn.execute(
            "INSERT OR REPLACE INTO equity_snapshots (ts, total_value, cash, positions_value) VALUES (?, ?, ?, ?)",
            (_now_iso(), p["total_value"], p["cash"], p["positions_value"]),
        )


def get_equity_curve(limit: int = 500) -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT ts, total_value, cash, positions_value FROM equity_snapshots ORDER BY ts ASC LIMIT ?",
            (max(1, min(int(limit), 5000)),),
        ).fetchall()
    return [dict(r) for r in rows]


def get_transactions(limit: int = 200) -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, ts, ticker, side, quantity, price, total, realized_pnl, note "
            "FROM transactions ORDER BY id DESC LIMIT ?",
            (max(1, min(int(limit), 2000)),),
        ).fetchall()
    return [dict(r) for r in rows]
