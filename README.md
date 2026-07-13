# Quizlet Link → TSV

## デプロイ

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
