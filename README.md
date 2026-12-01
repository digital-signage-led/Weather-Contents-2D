# Weather-Contents-2D

気象サイネージ（アメダス・天気予報・雨雲・キキクル・WBGT・防災）を  
**気象コンテンツ管理** と一体化し、GitHub → クラウドサーバー公開に対応する新規プラットフォームです。

既存の個別プロジェクト（`アメダス-コンテンツ2D` など）の**公開URLは凍結**のまま残します。  
本リポジトリは「これから育てる本番候補」です。見た目・デザインは現行に沿います。

## 目的

1. **気象コンテンツ管理の一体化**（カテゴリ／地域／地名／横縦／プレビュー）
2. **サーバー対応**（GitHub push → 自動公開）
3. **共通データベース接続**（案件・設定・キャッシュの共有）

## 公開フロー

```
GitHub（ソース・版管理）
  ↓ push で自動公開
クラウドサーバー
  ⇅
共通データベース
```

## 起動（ローカル）

```bash
npx --yes serve -l 3300
```

- 管理: http://127.0.0.1:3300/admin.html
- 案内: http://127.0.0.1:3300/

## 構成

```
admin.html              気象コンテンツ管理（統合UI）
index.html              案内・構成説明
css/ js/                管理画面
contents/               各コンテンツ本体の置き場（今後移植・新規実装）
  amedas/
  weather/
  rain/
  kikikuru/
  wbgt/
  disaster/
server/                 サーバー公開・API メモ／将来コード
db/                     共通DBスキーマ／接続メモ
docs/                   設計・凍結ルール・ロードマップ
```

## 既存本番との関係

| 用途 | 既存フォルダ（凍結） | このリポジトリ |
|------|----------------------|----------------|
| アメダス | `アメダス-コンテンツ2D` | `contents/amedas`（これから） |
| 天気予報 | `天気予報-コンテンツ2D` | `contents/weather` |
| 雨雲 | `雨、レーダー-コンテンツ2D` | `contents/rain` |
| キキクル | `キキクル-コンテンツ2D` | `contents/kikikuru` |
| WBGT | `wbgt_2D_project` | `contents/wbgt` |
| 防災 | `防災情報-コンテンツ2D` | `contents/disaster` |
| 統合管理 | `コンテンツ2D-公開URL一覧` | `admin.html`（一体化の本体） |

当面のプレビューは既存 github.io 本番URLを参照します（デザイン不変）。  
準備ができたら `contents/` 内実装へ切り替えます。

## GitHub

予定リポジトリ名: `digital-signage-led/Weather-Contents-2D`

1. このフォルダで `git init`（済ならスキップ）
2. GitHub に空リポジトリ作成
3. `git remote add origin ...` → `git push -u origin main`
4. Pages またはクラウドへの自動デプロイを設定
