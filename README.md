# 日報入力アプリ（音声入力対応）- 試作検証版

専門工事業の職人向け、スマホ音声入力で日報が作成できるWebアプリです。

## 機能

- 🎤 音声入力対応（Web Speech API）
- 👷 職人選択（前回メンバー一括選択・名前/ID検索・音声検索）
- 🏗️ 複数現場対応（移動・作業時間・休憩・作業内容）
- 📋 日報プレビュー・提出
- 📱 スマホ最適化UI

## Vercelへのデプロイ手順

### 方法1：GitHubリポジトリ経由（推奨）

1. **GitHubにリポジトリを作成**
   - https://github.com/new にアクセス
   - リポジトリ名を入力（例：`daily-report-app`）
   - 「Create repository」をクリック

2. **このフォルダをアップロード**
   - 作成したリポジトリの「Upload files」をクリック
   - このフォルダの中身をすべてドラッグ＆ドロップ
   - 「Commit changes」をクリック

3. **Vercelと連携**
   - https://vercel.com/ にアクセス（GitHubアカウントでログイン）
   - 「Add New...」→「Project」をクリック
   - 先ほどのGitHubリポジトリを選択
   - そのまま「Deploy」をクリック（設定変更不要）

4. **完了！**
   - デプロイ完了後、URLが発行されます（例：`https://daily-report-app.vercel.app`）
   - このURLをスマホのブラウザで開けばすぐに使えます

### 方法2：Vercel CLIで直接デプロイ

```bash
# Vercel CLIをインストール
npm install -g vercel

# このフォルダに移動
cd daily-report-vercel

# 依存関係をインストール
npm install

# デプロイ
vercel

# 本番デプロイ
vercel --prod
```

## スマホでの使い方

1. デプロイ後のURLをスマホのブラウザ（Chrome/Safari）で開く
2. 「ホーム画面に追加」するとアプリのように使えます
3. 🎤ボタンをタップして音声入力（「8時30分」「すぎた」など）

## 注意事項

- 音声認識にはマイクの許可が必要です
- HTTPS環境でのみ音声入力が動作します（Vercelは自動でHTTPS）
- 試作版のため、データはブラウザ内のみで保持（サーバー送信なし）
