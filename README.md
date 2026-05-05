# FLUX // TYO

**A Tokyo-stock paper-trading simulator with a cyberpunk HUD, designed for testing whether Claude Code can act as an autonomous discretionary trader.**

![FLUX // TYO Dashboard](docs/screenshot.png)

Real-time prices and news come from yfinance (no API key). Trades are executed against a local SQLite portfolio — **no real money, no real broker connection.** Claude Code (in a separate terminal session) reads `CLAUDE.md`, calls the REST API via curl, and runs `/trade` or `/check` to operate the desk.

> ⚠️ **Disclaimer**: This is an educational simulator. It does not connect to any brokerage, execute real trades, or constitute investment advice. Use entirely at your own risk. Prices delivered by yfinance may be delayed.

---

## Features

- **132+ JP stocks** across 12 sectors (大型 / 半導 / 新興 / 娯楽 / 商社 / 消費 / 医薬 / 自動車 / 重工 / 運輸 / 不動産 / ETF)
- **Cyberpunk HUD dashboard** — single-screen cockpit (no scrolling): live tape, candle chart with MA5/25/75 + volume, watchlist, order terminal, news feed, trade ledger, equity curve modal
- **REST API** wrapping yfinance: `/api/price`, `/api/quote`, `/api/history`, `/api/news`, `/api/buy`, `/api/sell`, `/api/portfolio`, `/api/performance`, `/api/alerts`
- **TSE market hours gate** — buy/sell rejected outside 9:00–11:30 / 12:30–15:30 JST and on JP public holidays (uses `jpholiday`)
- **Persistent SQLite cache** — yfinance responses survive restarts; falls back to stale data on rate limit
- **Slash commands** for Claude Code: `/trade` (full session) and `/check` (monitoring + defensive sells)
- **Alerts engine** — stop-loss / take-profit / 52-week-low / portfolio drawdown / cash buffer

## Stack

- **Backend**: Python 3.12 · FastAPI · SQLite · yfinance · jpholiday
- **Frontend**: React 18 · TypeScript · Vite · custom SVG charts (no chart library)
- **Agent**: Claude Code via project-level CLAUDE.md and `.claude/commands/`

## Quick start

```bash
# 1. Backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# 2. Frontend (one-time build)
cd frontend && npm install && npm run build && cd ..

# 3. Run
uvicorn backend.main:app --port 8000

# 4. Open dashboard
open http://localhost:8000
```

## Have Claude Code trade for you

In a separate terminal (with [Claude Code](https://claude.com/claude-code) installed):

```bash
cd /path/to/this/repo
claude
```

Then in the Claude session:

| Command | What it does |
|---|---|
| `/trade` | Run one trading round: research universe → pick 3-6 names → execute with rationale → report |
| `/check` | Monitor existing positions; if alerts fire (stop-loss, take-profit, large drawdown), evaluate and execute defensive sells |

The model autoloads `CLAUDE.md` for project context (API spec, risk rules, candidate universe).

## API surface

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/portfolio` | Cash, holdings, unrealized P&L |
| GET | `/api/price/{ticker}` | Last price + day change |
| GET | `/api/quote/{ticker}` | Price + PE/PB/sector/market cap |
| GET | `/api/history/{ticker}?days=N` | Daily OHLCV (used by candle chart) |
| GET | `/api/news/{ticker}?limit=N` | Recent news headlines |
| GET | `/api/alerts` | Active risk/opportunity signals |
| GET | `/api/transactions?limit=N` | Trade history |
| GET | `/api/performance` | Equity curve + total return |
| POST | `/api/buy` | `{ticker, quantity, note}` |
| POST | `/api/sell` | `{ticker, quantity, note}` |
| POST | `/api/reset` | Reset portfolio to ¥1,000,000 |
| GET | `/api/cache` | Cache stats (debugging) |
| POST | `/api/cache/clear` | Wipe yfinance cache |

Tickers use yfinance JP suffix: `7203.T` (Toyota), `6758.T` (Sony), `1321.T` (Nikkei 225 ETF), etc.

## Project layout

```
backend/
  main.py        # FastAPI routes
  db.py          # SQLite schema (account / holdings / transactions / equity / yf_cache)
  cache.py       # Persistent response cache wrapper
  market.py      # TSE hours gate (jpholiday)
  prices.py      # yfinance: price / quote / history (cached)
  news.py        # yfinance news (cached)
  trading.py     # buy/sell logic, validation, transaction recording
  portfolio.py   # P&L computation, equity snapshots
  alerts.py      # Risk/opportunity signal generator
frontend/
  src/
    App.tsx
    api.ts                   # JP universe (132 tickers, 12 categories)
    components/
      TopBar / MarketTape / StatStack / CandleChart / EquityChart
      EquityModal / Watchlist / TradeTerminal / HoldingsPanel
      NewsPanel / TradeLog
data/sim.db      # auto-created, gitignored
.claude/commands/
  trade.md       # /trade slash command
  check.md       # /check slash command
CLAUDE.md        # auto-loaded project context for Claude Code
```

## Risk-management rules baked into prompts

- 1 position ≤ 40% of total portfolio
- ≥ 20% cash buffer
- 3-6 names diversified across sectors
- Every trade requires substantive Japanese rationale in `note`
- `/trade` is single-round; never loops (loops are external)

## License

MIT — see [LICENSE](LICENSE).

Acknowledgements: [yfinance](https://github.com/ranaroussi/yfinance) (Yahoo Finance scrape), [jpholiday](https://github.com/Lalcs/jpholiday) (JP holiday calendar). All trademarks belong to their respective owners.
