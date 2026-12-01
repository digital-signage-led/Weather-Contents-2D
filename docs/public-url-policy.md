# 公開URL方針

## 凍結（既存）

次の本番パス・必須クエリは変更しない。

| コンテンツ | ベース | 必須クエリ例 |
|------------|--------|----------------|
| アメダス | `led-amedas-signage/` | `prefecture` / `content` / `point` / `city` |
| 天気予報 | `led-weather-signage/` | `region` / `content`（縦は `orient=portrait`） |
| 雨雲 | `led-rain-radar-signage/` | `prefecture` / `content` |
| キキクル | `Cursor/キキクル-コンテンツ2D/` | `pref` |
| WBGT | `Cursor/wbgt_2D_project/` | `site_id` など |
| 防災 | `led-disaster-signage/` | 既存どおり |

## 本リポジトリ

- 入口: `/admin.html`（気象コンテンツ管理）
- 将来の自前コンテンツ: `/contents/<category>/`
- 既存URLからの切替は、端末側の明示更新後に行う（自動破壊しない）
