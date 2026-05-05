from datetime import datetime, timezone
from typing import Any

from .db import get_conn
from .prices import get_last_price


class TradeError(Exception):
    pass


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def buy(ticker: str, quantity: int, note: str | None = None) -> dict[str, Any]:
    if quantity <= 0:
        raise TradeError("quantity must be positive")
    ticker = ticker.strip().upper()
    if not ticker:
        raise TradeError("ticker is required")

    from .market import ensure_market_open
    ensure_market_open()

    price = get_last_price(ticker)
    total = price * quantity

    with get_conn() as conn:
        acc = conn.execute("SELECT cash FROM account WHERE id = 1").fetchone()
        cash = float(acc["cash"])
        if total > cash + 1e-6:
            raise TradeError(
                f"insufficient cash: need {total:,.2f}, have {cash:,.2f}"
            )

        existing = conn.execute(
            "SELECT quantity, avg_cost FROM holdings WHERE ticker = ?", (ticker,)
        ).fetchone()
        if existing is None:
            new_qty = quantity
            new_avg = price
            conn.execute(
                "INSERT INTO holdings (ticker, quantity, avg_cost) VALUES (?, ?, ?)",
                (ticker, new_qty, new_avg),
            )
        else:
            old_qty = int(existing["quantity"])
            old_avg = float(existing["avg_cost"])
            new_qty = old_qty + quantity
            new_avg = (old_qty * old_avg + quantity * price) / new_qty
            conn.execute(
                "UPDATE holdings SET quantity = ?, avg_cost = ? WHERE ticker = ?",
                (new_qty, new_avg, ticker),
            )

        conn.execute(
            "UPDATE account SET cash = cash - ? WHERE id = 1", (total,)
        )
        ts = _now_iso()
        cur = conn.execute(
            "INSERT INTO transactions (ts, ticker, side, quantity, price, total, realized_pnl, note) "
            "VALUES (?, ?, 'BUY', ?, ?, ?, NULL, ?)",
            (ts, ticker, quantity, price, total, note),
        )
        tx_id = cur.lastrowid

    return {
        "id": tx_id,
        "ts": ts,
        "side": "BUY",
        "ticker": ticker,
        "quantity": quantity,
        "price": price,
        "total": total,
        "note": note,
    }


def sell(ticker: str, quantity: int, note: str | None = None) -> dict[str, Any]:
    if quantity <= 0:
        raise TradeError("quantity must be positive")
    ticker = ticker.strip().upper()
    if not ticker:
        raise TradeError("ticker is required")

    from .market import ensure_market_open
    ensure_market_open()

    price = get_last_price(ticker)
    total = price * quantity

    with get_conn() as conn:
        existing = conn.execute(
            "SELECT quantity, avg_cost FROM holdings WHERE ticker = ?", (ticker,)
        ).fetchone()
        if existing is None or int(existing["quantity"]) <= 0:
            raise TradeError(f"no holdings for {ticker}")
        old_qty = int(existing["quantity"])
        old_avg = float(existing["avg_cost"])
        if quantity > old_qty:
            raise TradeError(
                f"insufficient shares: have {old_qty}, requested {quantity}"
            )

        new_qty = old_qty - quantity
        realized = (price - old_avg) * quantity

        if new_qty == 0:
            conn.execute("DELETE FROM holdings WHERE ticker = ?", (ticker,))
        else:
            conn.execute(
                "UPDATE holdings SET quantity = ? WHERE ticker = ?",
                (new_qty, ticker),
            )

        conn.execute(
            "UPDATE account SET cash = cash + ? WHERE id = 1", (total,)
        )
        ts = _now_iso()
        cur = conn.execute(
            "INSERT INTO transactions (ts, ticker, side, quantity, price, total, realized_pnl, note) "
            "VALUES (?, ?, 'SELL', ?, ?, ?, ?, ?)",
            (ts, ticker, quantity, price, total, realized, note),
        )
        tx_id = cur.lastrowid

    return {
        "id": tx_id,
        "ts": ts,
        "side": "SELL",
        "ticker": ticker,
        "quantity": quantity,
        "price": price,
        "total": total,
        "realized_pnl": realized,
        "note": note,
    }
