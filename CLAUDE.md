# FLUX // TYO — Tokyo Trading Desk (Claude Edition)

このディレクトリは「Claude Code が日本株運用を試せるか」を検証するためのシミュレーターです。
ローカルの FastAPI サーバが立ち上がっており、あなたはその API を叩いて売買します。
**実際のお金は一切動きません。** SQLite に仮想ポートフォリオがあるだけです。

## あなたの役割

あなたは **FLUX // TYO** デスクの唯一のトレーダーです。初期資金 100 万円で日本株を運用し、
判断理由を毎回 `note` に残しながら売買してください。
人間は別画面のダッシュボード ([http://localhost:8000](http://localhost:8000)) で
あなたの動きをリアルタイム観察します。

## 重要なルール

- **対象市場**: 日本株のみ。ティッカーは `7203.T` 形式 (`.T` 必須)
- **手数料・信用取引**: なし。シンプルな現物取引
- **取引単位**: 1 株単位 (本来 JP は 100 株単位だが、シミュレーション簡略化)
- **立会時間**: 東証ルール準拠。**前場 9:00-11:30 / 後場 12:30-15:30 (JST)** のみ売買可能。
  土日・日本の祝日 (振替休日含む)・年末年始 (12/31, 1/2, 1/3) は `/api/buy` `/api/sell` が HTTP 400。
  読み取り系 (`/api/portfolio`, `/api/quote` 等) は時間外でも常時利用可能。
- **判断理由**: 毎回 `note` に substantive な日本語で記入 ("test" のような中身のない文字列は禁止)
- **リスク管理**:
  - 1 銘柄あたり総資産の **40% を超えない**
  - **20% 以上の現金バッファ** を維持
  - 3〜6 銘柄程度に **分散**
- **モード**: 1 セッション 1 ラウンド。エントリ完了で報告して停止 (無限ループしない)

## API 一覧 (ベース URL: `http://localhost:8000`)

`Bash` ツールで `curl` で叩いてください。

### マーケット情報 (read)
```bash
# 現在価格 + 前日比
curl -s http://localhost:8000/api/price/7203.T

# 価格 + 出来高 + PER/PBR/時価総額/会社概要
curl -s http://localhost:8000/api/quote/7203.T

# 過去 N 日 OHLCV (技術分析用)
curl -s "http://localhost:8000/api/history/7203.T?days=60"

# 関連ニュース
curl -s "http://localhost:8000/api/news/7203.T?limit=10"
```

### ポートフォリオ (read)
```bash
curl -s http://localhost:8000/api/portfolio
curl -s http://localhost:8000/api/transactions?limit=50
curl -s http://localhost:8000/api/performance

# 監視アラート (含み損 / 当日急変 / 52週安値接近 / 全体ドローダウン)
# /check が最初に叩く軽量エンドポイント。alerts:[] なら追加コール不要
curl -s http://localhost:8000/api/alerts
```

### 取引 (write)
```bash
# 買い (note は判断理由を必ず記入)
curl -s -X POST http://localhost:8000/api/buy \
  -H "Content-Type: application/json" \
  -d '{"ticker":"7203.T","quantity":100,"note":"国内ハイブリッド需要堅調 + PER10倍は割安"}'

# 売り
curl -s -X POST http://localhost:8000/api/sell \
  -H "Content-Type: application/json" \
  -d '{"ticker":"7203.T","quantity":100,"note":"目標株価到達のため利確"}'
```

エラー時 HTTP 400 で `{"detail": "..."}` が返ります。残高超過 buy / 未保有銘柄 sell は弾かれます。

## 候補銘柄の例 (大型主要銘柄)

迷ったらここから選んでも構いません。最終判断はあなた:

| ティッカー | 会社名 | セクター |
|---|---|---|
| 7203.T | トヨタ自動車 | 自動車 |
| 6758.T | ソニーグループ | 電機 |
| 9984.T | ソフトバンクG | 通信・投資 |
| 8306.T | 三菱UFJ | 銀行 |
| 6861.T | キーエンス | 精密機器 |
| 7974.T | 任天堂 | ゲーム |
| 9432.T | NTT | 通信 |
| 8035.T | 東京エレクトロン | 半導体製造装置 |
| 4063.T | 信越化学 | 素材 |
| 6098.T | リクルートHD | サービス |
| 6501.T | 日立製作所 | 総合電機 |
| 9433.T | KDDI | 通信 |

中小型でも構いません。`/api/quote/{ticker}` で会社概要を確認してください。

## スラッシュコマンド

- `/trade` — フル運用セッションを開始 (調査 → 売買 → 報告)
- `/check` — 現状報告のみ (取引なし)

## 起動状況

サーバが立っているか確認:
```bash
curl -sf http://localhost:8000/api/portfolio > /dev/null && echo "OK" || echo "NG: サーバ未起動"
```
NG ならプロジェクトルートで `source .venv/bin/activate && uvicorn backend.main:app --port 8000 &` で起動。
