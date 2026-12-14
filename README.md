# あのコージ

[anokoji.html](anokoji.html) を保存してブラウザで開くと、オフラインで遊べます。画面は縦長です。スマホではWeb配信版を推奨します。ファイルと配信サイトのセーブはブラウザの保存先が異なります。

## 開発

Node.js 22以降とnpmを使用します。

```sh
npm ci
npm run dev
npm test
npm run validate:levels
npm run offline
```

- 開発サーバーのURLはターミナルに表示されます。
- npm run build で dist/ にWeb配信用のファイルができます。サイトのルートで配信してください。
- npm run offline でビルド後に単体版の anokoji.html を再作成します。オフライン版の生成時はSupabase環境変数を外してください。
- npm run validate:levels は G1・G7 の正解順、G2 の最大値、G3 の歩行者を除く退出経路、G5 の解答、G6 の弾道、G8 の攻略経路、G10 の見本線と線なしの結果を検証します。G4・G9 は資源量の計算を検査し、操作を再生するテストは含みません。

## ランキングを接続する場合

接続先がない場合はローカルの自己ベストが表示されます。外部への公開やデータベース変更は行っていません。

1. Supabaseプロジェクトで匿名ログインを有効にします。
2. 新規DBに supabase/migrations/001_game.sql を適用し、supabase/functions の set-nickname と submit-score をデプロイします。関数から参照する src 内の共通ロジックもバンドルに含めてください。
3. .env.local に VITE_SUPABASE_URL と VITE_SUPABASE_ANON_KEY を設定して再ビルドします。service role キーはサーバー側だけで管理します。
4. 公開前に別のブラウザプロファイルを使い、匿名ログイン、送信、順位、オフラインからの再送とRLSを確認してください。実サーバー上では未検証です。

実装範囲と差分は [docs/decisions.md](docs/decisions.md) にあります。公開前には仕様書に従ってモデル本人の許諾をご確認ください。
