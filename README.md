# Quizlet Link → TSV

公開されているQuizlet学習セットのページから、用語・定義の2列のTSVファイルを作る小規模な変換ツールです。HTMLの入力画面とJavaScriptのAPIで構成しています。

## 実装していること

- URLのホスト名を検査し、対象をQuizletドメインへ限定
- ページ内のJSONデータから用語と定義を抽出
- セル内のタブ・改行を整形し、ファイル名を生成
- 取得・解析に失敗した場合のエラーメッセージ表示

ログイン用Cookieやアクセストークンを利用する仕組みはありません。非公開セットの取得やセキュリティーチェックの回避は対象外です。

## デプロイ手順（既存メモ）

1. ZIPを展開して、フォルダの中身をGitHubリポジトリへアップロード
2. Vercelで「Add New → Project」
3. GitHubリポジトリを選択
4. Framework Presetは **Other**
5. Build Command・Output Directoryは空欄のまま
6. Deploy

`index.html` が画面、`api/convert.js` がVercel Functionです。

## ローカル確認

Vercel CLIを入れてから実行します。

```bash
npx vercel dev
```

## 制限

- 公開されているQuizletセット向けです。
- QuizletのCloudflare・ボット対策により取得できない場合があります。
- Quizletのページ構造が変更されると修正が必要になる場合があります。
- 利用する教材の権利とQuizletの利用条件を確認して使用してください。

## 構成と検証範囲

- `index.html`：URL入力、API呼び出し、TSVダウンロード
- `api/convert.js`：ページ取得・データ抽出・TSV生成
- `vercel.json`：配置設定

2026-11-05、外部通信を置き換えた自作fixtureで、GET拒否・空URL拒否・対象外ホスト拒否・TSV生成の4件を検証しました。実サイトへの取得テストは行っていません。

ページ構造とホスティング側のAPI仕様に依存する試作です。公開デモで現在も取得できることや、Vercel上の実行互換性は未確認です。既存のデプロイ手順は動作保証ではありません。応募の主作品ではなく、データ変換の小規模な実装例として位置付けています。

## ライセンス

現時点でオープンソースライセンスは設定していません。
