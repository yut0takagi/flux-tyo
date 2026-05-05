from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import db as dbmod
from . import cache as cachemod
from .alerts import compute_alerts
from .news import get_news
from .portfolio import (
    get_equity_curve,
    get_portfolio,
    get_transactions,
    snapshot_equity,
)
from .prices import PriceError, get_history, get_price_with_change, get_quote
from .trading import TradeError, buy, sell

FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"

app = FastAPI(title="Claude Code Investment Simulator", version="0.1.0")


@app.on_event("startup")
def _startup() -> None:
    dbmod.init_db()
    try:
        snapshot_equity()
    except Exception:
        pass


class TradeRequest(BaseModel):
    ticker: str = Field(..., min_length=1)
    quantity: int = Field(..., gt=0)
    note: str | None = None


@app.get("/api/portfolio")
def api_portfolio() -> dict[str, Any]:
    return get_portfolio()


@app.get("/api/price/{ticker}")
def api_price(ticker: str) -> dict[str, Any]:
    try:
        return get_price_with_change(ticker)
    except PriceError as e:
        raise HTTPException(status_code=502, detail=str(e))


@app.get("/api/quote/{ticker}")
def api_quote(ticker: str) -> dict[str, Any]:
    try:
        return get_quote(ticker)
    except PriceError as e:
        raise HTTPException(status_code=502, detail=str(e))


@app.get("/api/history/{ticker}")
def api_history(ticker: str, days: int = Query(30, ge=1, le=1825)) -> dict[str, Any]:
    try:
        return {"ticker": ticker.upper(), "days": days, "bars": get_history(ticker, days)}
    except PriceError as e:
        raise HTTPException(status_code=502, detail=str(e))


@app.get("/api/news/{ticker}")
def api_news(ticker: str, limit: int = Query(10, ge=1, le=50)) -> dict[str, Any]:
    return {"ticker": ticker.upper(), "items": get_news(ticker, limit)}


@app.post("/api/buy")
def api_buy(req: TradeRequest) -> dict[str, Any]:
    try:
        result = buy(req.ticker, req.quantity, req.note)
    except TradeError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except PriceError as e:
        raise HTTPException(status_code=502, detail=str(e))
    snapshot_equity()
    return result


@app.post("/api/sell")
def api_sell(req: TradeRequest) -> dict[str, Any]:
    try:
        result = sell(req.ticker, req.quantity, req.note)
    except TradeError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except PriceError as e:
        raise HTTPException(status_code=502, detail=str(e))
    snapshot_equity()
    return result


@app.get("/api/transactions")
def api_transactions(limit: int = Query(200, ge=1, le=2000)) -> dict[str, Any]:
    return {"items": get_transactions(limit)}


@app.get("/api/performance")
def api_performance() -> dict[str, Any]:
    p = get_portfolio()
    return {
        "initial_capital": p["initial_capital"],
        "total_value": p["total_value"],
        "total_pnl": p["total_pnl"],
        "total_pnl_pct": p["total_pnl_pct"],
        "equity_curve": get_equity_curve(),
    }


@app.post("/api/reset")
def api_reset() -> dict[str, Any]:
    dbmod.reset_db()
    snapshot_equity()
    return {"ok": True, "initial_capital": dbmod.INITIAL_CAPITAL}


@app.post("/api/snapshot")
def api_snapshot() -> dict[str, Any]:
    snapshot_equity()
    return {"ok": True}


@app.get("/api/alerts")
def api_alerts() -> dict[str, Any]:
    return compute_alerts()


@app.get("/api/cache")
def api_cache_stats() -> dict[str, Any]:
    return cachemod.cache_stats()


@app.post("/api/cache/clear")
def api_cache_clear() -> dict[str, Any]:
    return {"deleted": cachemod.cache_clear()}


# Static frontend (Vite build output)
if (FRONTEND_DIST / "assets").exists():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")


@app.get("/")
def index() -> Any:
    idx = FRONTEND_DIST / "index.html"
    if idx.exists():
        return FileResponse(idx)
    return JSONResponse(
        {"detail": "frontend not built — run `cd frontend && npm install && npm run build`"},
        status_code=503,
    )
