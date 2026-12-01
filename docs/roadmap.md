# ロードマップ

## Phase 0（今）

- [x] `Weather-Contents-2D` フォルダ作成
- [x] 気象コンテンツ管理 UI を一体化入口に配置
- [x] アーキテクチャ／URL方針ドキュメント
- [ ] GitHub リポジトリ作成・初回 push
- [ ] Pages またはクラウドへの自動公開

## Phase 1

- [ ] `contents/weather` に週間天気など、現行デザインで自前実装開始
- [ ] `contents/amedas` 同様
- [ ] 管理画面のプレビューを自前パスへ切替可能に（フラグで既存URLも残す）

## Phase 2

- [ ] `server/` API（設定取得・LKG）
- [ ] `db/` スキーマ（sites / content_settings / weather_lkg）
- [ ] GitHub Actions でサーバーデプロイ

## Phase 3

- [ ] 端末を新URLへ計画的に移行
- [ ] 旧リポジトリは参照用に維持（凍結）
