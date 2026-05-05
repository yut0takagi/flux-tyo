import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterator
from contextlib import contextmanager

DB_PATH = Path(__file__).resolve().parent.parent / "data" / "sim.db"
INITIAL_CAPITAL = 1_000_000.0


def _connect() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


@contextmanager
def get_conn() -> Iterator[sqlite3.Connection]:
    conn = _connect()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    # Imported lazily to avoid circular import at module load.
    from .cache import init_cache_schema

    with get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS account (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                cash REAL NOT NULL,
                initial_capital REAL NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS holdings (
                ticker TEXT PRIMARY KEY,
                quantity INTEGER NOT NULL,
                avg_cost REAL NOT NULL
            );

            CREATE TABLE IF NOT EXISTS transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ts TEXT NOT NULL,
                ticker TEXT NOT NULL,
                side TEXT NOT NULL CHECK (side IN ('BUY', 'SELL')),
                quantity INTEGER NOT NULL,
                price REAL NOT NULL,
                total REAL NOT NULL,
                realized_pnl REAL,
                note TEXT
            );

            CREATE TABLE IF NOT EXISTS equity_snapshots (
                ts TEXT PRIMARY KEY,
                total_value REAL NOT NULL,
                cash REAL NOT NULL,
                positions_value REAL NOT NULL
            );
            """
        )
        row = conn.execute("SELECT id FROM account WHERE id = 1").fetchone()
        if row is None:
            conn.execute(
                "INSERT INTO account (id, cash, initial_capital, created_at) VALUES (1, ?, ?, ?)",
                (INITIAL_CAPITAL, INITIAL_CAPITAL, datetime.now(timezone.utc).isoformat()),
            )

    # Persistent cache table for yfinance responses.
    init_cache_schema()


def reset_db() -> None:
    with get_conn() as conn:
        conn.executescript(
            """
            DELETE FROM holdings;
            DELETE FROM transactions;
            DELETE FROM equity_snapshots;
            """
        )
        conn.execute(
            "UPDATE account SET cash = ?, initial_capital = ?, created_at = ? WHERE id = 1",
            (INITIAL_CAPITAL, INITIAL_CAPITAL, datetime.now(timezone.utc).isoformat()),
        )
