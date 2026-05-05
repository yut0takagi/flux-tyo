---
description: 投資シミュレーターの状態を確認し、必要に応じて防衛的売却を判断
---

投資シミュレーターを **監視モード** で確認します。新規買付は行いません (それは `/trade` の役目)。
ただし **アラートが上がっている場合**、Claude として状況を判断し、**損切り / 利確の SELL** を必要に応じて実行してください。

## 1. アラートと状態を取得

```bash
curl -s http://localhost:8000/api/alerts
```

レスポンス構造:
```json
{
  "checked_at": "...",
  "market_open": true|false,
  "market_status": "前場 | 後場 | 東証休場 (...)",
  "summary": {"crit": N, "warn": N, "info": N, "total": N},
  "portfolio": {"total_value": ..., "total_pnl_pct": ..., "cash_pct": ..., "holdings_count": ...},
  "alerts": [
    {"level": "crit|warn|info", "kind": "STOP_LOSS_CRIT|STOP_LOSS_WARN|TAKE_PROFIT_OPP|INTRADAY_DROP|INTRADAY_SPIKE|NEAR_52W_LOW|BELOW_52W_LOW|PORTFOLIO_DD_CRIT|PORTFOLIO_DD_WARN|CASH_BUFFER_LOW", "message": "...", "ticker": "...", "data": {...}}
  ]
}
```

## 2. 分岐

### A. アラート 0 件 (`summary.total == 0`)
1 行で OK 報告して **即停止**。例:
```
OK (前場 / 含み益 +1.2% / 5 銘柄保有 / アラートなし)
```
追加の API コールも不要。トークン節約。

### B. アラートあり (1 件以上)
以下を実施:

1. **`/api/portfolio` で詳細取得** (現在の含み損益確認)
2. アラートを `level` で分類:
   - `crit`: 即時対応検討 (損切り、ポートフォリオ全体リスク)
   - `warn`: 警戒水準。ホールド or 部分売却を検討
   - `info`: 情報のみ (利確機会など)。アクションは任意
3. 各 `crit` / `warn` 銘柄について `/api/quote/{ticker}` と `/api/news/{ticker}?limit=3` で **直近材料を確認** し、アラートが
   - 一時的なノイズ (イベント前の動き、無関係な相場全体の動き等) → ホールド
   - 構造的な悪材料 (決算ミス、ガイダンス引下げ、不祥事) → 売却検討
   と判断
4. **市場オープン中 (`market_open: true`) に限り**、判断に応じて `POST /api/sell` を実行:
   - **STOP_LOSS_CRIT** (含み損 ≤ -8%): 全数売却を強く検討。ただしファンダ健全と判断すれば一部温存も可
   - **STOP_LOSS_WARN** (-5% 〜 -8%): 通常はホールド。悪材料併発時のみ部分売却
   - **TAKE_PROFIT_OPP** (含み益 ≥ +10%): **半分利確** が無難な選択肢
   - **PORTFOLIO_DD_CRIT** (全体 ≤ -5%): 最も含み損の大きい銘柄を縮小
   - **NEAR_52W_LOW**: ファンダ次第。崩れていなければホールド
   - **CASH_BUFFER_LOW**: 売却で現金比率を回復
5. 売却 `note` には:
   - 反応したアラート種別
   - 直近の状況判断 (材料・テクニカル)
   - 残数を残す/全売却する理由
   を簡潔に substantive な日本語で記述

### C. 市場休場中 (`market_open: false`) でアラートあり
売買は **不可** (HTTP 400 で弾かれる)。
- 状態と各アラートを報告
- 立会再開時のアクションプラン (例: "明日寄付で 7974.T を半分売却") をまとめる
- 取引は実行せずに停止

## 3. 報告フォーマット

### アラート 0 件のとき
```
OK (<市場ステータス> / 含み損益 +X.XX% / N 銘柄 / アラートなし)
```
1 行で停止。

### アラートありのとき
```
## 監視レポート

- 市場: <ステータス>
- 全体: 含み損益 X.XX% / 現金比率 X.XX% / N 銘柄
- アラート: crit X / warn Y / info Z

### 個別判断
| ティッカー | アラート種別 | 判断 | アクション |
| 7203.T | STOP_LOSS_CRIT | 構造的悪材料あり | SELL 30 株 |
| ... |

### 実行
- (時刻) SELL 7203.T 30 @ ¥X — note 要約
- (アクションなし)

### 次回チェック観点
- <次のラウンドで watch すべき指標>
```

報告したら **必ず停止**。継続ループは禁止 (5 分ループの管理は外側でやる)。
