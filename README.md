<div align="center">

# `FLUX // TYO`

### ◆ Tokyo Trading Desk ◆ Claude Edition ◆

*A cyberpunk HUD for letting Claude Code paper-trade Japanese equities — autonomously.*

![FLUX // TYO Dashboard](docs/screenshot.png)

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square)](LICENSE)
[![Python 3.12](https://img.shields.io/badge/python-3.12-blue.svg?style=flat-square)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React 18](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![SQLite](https://img.shields.io/badge/SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white)](https://sqlite.org/)

</div>

---

> [!WARNING]
>
> ## ⚠️ EDUCATIONAL SIMULATION ONLY · 教育目的のシミュレーションです
>
> This software is a **paper-trading simulator**. It does **NOT** connect to any brokerage, does **NOT** execute real-world trades, and does **NOT** constitute investment advice. Market data delivered by yfinance may be delayed, inaccurate, or wrong.
>
> **The authors and contributors accept no liability for any financial outcome — gains or losses — that you incur from using, copying, modifying, or being inspired by this software. You assume full responsibility for any decision you make.**
>
> **本ソフトウェアは仮想取引のシミュレーターです。実際の証券会社との接続も、現実の売買執行も、投資助言も一切行いません。yfinance の価格データは遅延・不正確・誤りを含む可能性があります。**
>
> **本ソフトウェアの使用・複製・改変・参考によって生じる一切の金銭的結果 (利益・損失を問わず) について、作者および貢献者は責任を負いません。すべての判断・結果はあなた自身の責任となります。**

---

## ━━━ The Pitch ━━━

**「Claude Code は投資判断ができるのか?」** — 本当に AI に任せて勝てるのか、を試すための観測装置 (オブザーバトリー) です。

Claude Code は別ターミナルで起動し、`/trade` 一発で 100 万円の仮想ポートフォリオを運用します。yfinance でリアル株価・ニュース・ファンダを読み、判断理由を必ず日本語で残しながら 3〜6 銘柄に分散して建玉。あなたはブラウザのコックピットで、テープが流れ・ローソクが伸び・取引帳が増えていく様子を **黙って観察するだけ** です。

> 結果には責任を持たない。 — でも観察するのは面白い。

---

## ━━━ Highlights ━━━


|                             |                                                                                         |
| --------------------------- | --------------------------------------------------------------------------------------- |
| 🎴 **Cockpit HUD**          | 画面遷移ゼロ・スクロール無し。深宇宙ダーク + ネオンコーラル/シアンの単一ビュー                                               |
| 📈 **Custom SVG Charts**    | Chart.js も Recharts も使わない、フル自作 SVG ローソク足 (MA5/25/75 + 出来高 + クロスヘア)                      |
| 🇯🇵 **132 JP Stocks**      | 12 セクター (大型 / 半導 / 新興 / 娯楽 / 商社 / 消費 / 医薬 / 自動車 / 重工 / 運輸 / 不動産 / ETF)                  |
| 🤖 **Claude Native**        | `CLAUDE.md` で自動コンテキスト、`/trade` `/check` のスラッシュコマンドで起動                                   |
| 🚦 **TSE Market Gate**      | 前場 9:00–11:30 / 後場 12:30–15:30 JST のみ売買可 (祝日・年末年始は `jpholiday` で自動判定)                   |
| 🛡 **Stale-on-Error Cache** | yfinance のレート制限を喰らっても、SQLite に貯めた前回値を返してダッシュボードは死なない                                    |
| 🎯 **Risk Alerts**          | 含み損 / 急騰急落 / 52 週安値接近 / 全体ドローダウン / 現金不足 を自動検出                                           |
| 🎨 **No AI Slop**           | Inter/Roboto 禁止、Bootstrap 禁止、purple-on-white 禁止。Oxanium + JetBrains Mono + Noto Sans JP |


---

## ━━━ Quickstart ━━━

```bash
# 1. clone
git clone https://github.com/<you>/flux-tyo.git && cd flux-tyo

# 2. backend
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

# 3. frontend (one-time build)
cd frontend && npm install && npm run build && cd ..

# 4. fly
uvicorn backend.main:app --port 8000

# 5. open the desk
open http://localhost:8000
```

---

## ━━━ Have Claude Trade for You ━━━

**Prereq**: [Claude Code](https://claude.com/claude-code) installed.

**In a separate terminal:**

```bash
cd flux-tyo
claude         # auto-loads CLAUDE.md
```

**Then:**


| Slash Command | What it does                                                          |
| ------------- | --------------------------------------------------------------------- |
| `/trade`      | フル運用ラウンド: 候補 5〜10 選定 → 3〜5 深掘り → 3〜6 銘柄に分散 buy → 投資仮説とリスクを報告 → **停止** |
| `/check`      | 監視モード: アラート 0 なら 1 行 OK 報告。アラート発火時のみ判断・部分売却                           |


Claude is bound by the rules in `CLAUDE.md`:

> 1 銘柄 ≤ 40% / 現金バッファ ≥ 20% / 3〜6 銘柄分散 / 判断理由 (note) は実質的内容必須 / 1 セッション 1 ラウンドで停止

---

## ━━━ API Reference ━━━

ベース URL: `http://localhost:8000`

### 📊 Market Data (read)

```http
GET /api/price/{ticker}                  # 直近価格 + 前日比
GET /api/quote/{ticker}                  # PER/PBR/時価総額/会社概要
GET /api/history/{ticker}?days=60        # 日足 OHLCV
GET /api/news/{ticker}?limit=10          # ニュース見出し
```

### 💼 Portfolio (read)

```http
GET /api/portfolio                       # 現金 / 保有銘柄 / 含み損益
GET /api/transactions?limit=50           # 取引履歴
GET /api/performance                     # エクイティカーブ + 騰落率
GET /api/alerts                          # リスクシグナル
```

### ⚡ Trading (write — 立会時間外は HTTP 400)

```http
POST /api/buy   {"ticker":"7203.T","quantity":100,"note":"判断理由..."}
POST /api/sell  {"ticker":"7203.T","quantity":100,"note":"判断理由..."}
POST /api/reset                          # ポートフォリオを 100 万円に戻す
```

### 🛠 Ops

```http
GET  /api/cache                          # キャッシュ件数 / 最古最新 fetched_at
POST /api/cache/clear                    # 全キャッシュクリア
POST /api/snapshot                       # エクイティスナップショット記録
```

---

## ━━━ Architecture ━━━

```
                     ┌─────────────────┐
                     │   Claude Code   │  ← /trade /check
                     │   (separate)    │     reads CLAUDE.md
                     └────────┬────────┘
                              │ curl
                              ▼
┌────────────────────────────────────────────────────────────┐
│                      FastAPI :8000                         │
│   ┌──────┐  ┌──────┐  ┌─────────┐  ┌────────┐  ┌────────┐  │
│   │trades│  │market│  │portfolio│  │ alerts │  │  cache │  │
│   └───┬──┘  └──┬───┘  └────┬────┘  └───┬────┘  └────┬───┘  │
│       │        │           │           │            │      │
│       ▼        ▼           ▼           ▼            ▼      │
│   ┌──────────────────────────────────────────────────────┐ │
│   │               SQLite  (data/sim.db)                  │ │
│   │   account · holdings · transactions · equity_*       │ │
│   │   yf_cache  ← persistent yfinance response cache     │ │
│   └──────────────────────────────────────────────────────┘ │
│                              ▲                             │
│                              │ stale-on-error fallback     │
│                     ┌────────┴───────┐                     │
│                     │   yfinance     │  (no API key)       │
│                     └────────────────┘                     │
└────────────────────────────────────────────────────────────┘
                              ▲
                              │  /api/* + static
                              │
                     ┌────────┴────────┐
                     │  React + Vite   │  ← single-screen cockpit
                     │  TypeScript     │     custom SVG charts
                     └─────────────────┘
```

---

## ━━━ Tech Stack ━━━


| Layer       | Choice                                             | Why                   |
| ----------- | -------------------------------------------------- | --------------------- |
| API         | FastAPI                                            | 型安全 / 自動 OpenAPI / 軽量 |
| DB          | SQLite                                             | ファイル 1 個・運用フリー        |
| Market Data | [yfinance](https://github.com/ranaroussi/yfinance) | API キー不要              |
| Holiday     | [jpholiday](https://github.com/Lalcs/jpholiday)    | 祝日・振替休日対応             |
| Frontend    | React 18 + Vite + TypeScript                       | 標準・速い・型               |
| Charts      | **自作 SVG**                                         | Chart.js を載せると重い・没個性  |
| Fonts       | Oxanium / JetBrains Mono / Noto Sans JP            | "AI スロップ" font 撲滅     |


---

## ━━━ Project Layout ━━━

```
backend/
├─ main.py        FastAPI routes
├─ db.py          SQLite schema (account / holdings / transactions / equity_* / yf_cache)
├─ cache.py       Persistent response cache wrapper (stale-on-error)
├─ market.py      TSE hours gate (jpholiday)
├─ prices.py      yfinance: price / quote / history (cached)
├─ news.py        yfinance news (cached)
├─ trading.py     buy / sell logic, validation, transaction recording
├─ portfolio.py   P&L computation, equity snapshots
└─ alerts.py      Risk / opportunity signal generator
frontend/
└─ src/
   ├─ App.tsx
   ├─ api.ts                       (132 ティッカー × 12 カテゴリ)
   ├─ styles.css                   (HUD CSS — variables + cyberpunk palette)
   └─ components/
      TopBar / MarketTape / StatStack / CandleChart / EquityChart
      EquityModal / Watchlist / TradeTerminal / HoldingsPanel
      NewsPanel / TradeLog
.claude/commands/
├─ trade.md       /trade slash command
└─ check.md       /check slash command
CLAUDE.md         Auto-loaded project context for Claude Code
data/sim.db       Auto-created · gitignored
```

---

## ━━━ License ━━━

MIT — see [LICENSE](LICENSE).

Built with [yfinance](https://github.com/ranaroussi/yfinance), [jpholiday](https://github.com/Lalcs/jpholiday), and [Claude Code](https://claude.com/claude-code).
All trademarks belong to their respective owners.

<div align="center">

`▲ ─── ─── ─── ─── ─── ─── ─── ─── ─── ─── ─── ─── ─── ─── ▲`

**FLUX // TYO** · Tokyo Trading Desk · *for the ones who watch the tape.*

</div>