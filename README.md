# あのコージ

[index.html](index.html)(単体版)を保存してブラウザで開くと、オフラインで遊べます。画面は縦長です。スマホではWeb配信版を推奨します。ファイルと配信サイトのセーブはブラウザの保存先が異なります。

## 氷上パズル

5章20面。盤面をスワイプするか、方向ボタン・矢印キーで床を傾けます。すべての★を通って GO に止まるとクリアです。◎では必ず停止し、木箱も同時に滑ります。コージか箱が⚡に止まると扉が開きます。Zで一手戻せます。ヒントは2段階です。最短手数は幅優先探索で求め、自己ベストを端末に保存します。全ステージを最初から選べます。

従来の10種とランキングは面選択の「クラシック 10種」から遊べます。本編の手数はランキングに送信しません。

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
- npm run build で dist/ にビルドします。配信には使わず、npm run offline の材料になります。
- Vite の入口は dev.html です(npm run dev で開きます)。index.html は配信用の単体版で、npm run offline でビルド後に再作成します。
- npm run validate:levels は G1・G7 の正解順、G2 の最大値、G3 の歩行者を除く退出経路、G5 の解答、G6 の弾道、G8 の攻略経路、G10 の見本線と線なしの結果を検証します。G4・G9 は資源量の計算を検査し、操作を再生するテストは含みません。

## ランキング

sexy_animal の server.py(`/sexy_animal/api/`)に記録します。miniapp-games と同じく、名前を作ると token が返り、セーブデータに残ります。API と集計の内容は sexy_animal の `api.py` にあります。

- http(s) で配信したときだけ、ページからの相対パス `../api/` に送ります。別の場所にあるときは `.env.local` の `VITE_API_BASE` で指定します。
- file:// で開いたオフライン版と、サーバーにつながらないときは、ローカルの自己ベストを表示します。未送信の記録は次につながったときに送ります。
- 得点はブラウザで計算した値を送ります。サーバーは範囲だけ確認し、リプレイの再計算はしません(`src/core/submission.ts` の検証はテスト用に残しています)。
- ローカル確認: `npm run offline` のあと、sexy_animal で `python3 server.py --port 8000 --prefix /sexy_animal --db data/dev.db` を実行し、http://127.0.0.1:8000/sexy_animal/sexy_animal-game2/ を開きます。

実装範囲と差分は [docs/decisions.md](docs/decisions.md) にあります。公開前には仕様書に従ってモデル本人の許諾をご確認ください。
