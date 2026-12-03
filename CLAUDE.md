# th06-moshimo-short — プロジェクトルール

縦型ショート（1080×1920・30fps）「もしも幻想郷が紅い霧に覆われ、日光が遮られたら？」の **AI検証パート** を Remotion でコード制作するリポジトリ。
東方Project『東方紅魔郷』紅霧異変の **二次創作（ファンによるパロディ）**。最後の人力パート（『東方紅魔郷：New Classic』勝手宣伝）は人間が別途作る。

## 1. 絶対に守る制約
- **原作ゲーム素材（画像・BGM・効果音・ロゴ・公式キービジュアル等）をリポジトリに入れない・使わない。** スクショ・プレイ動画以外のゲーム素材は二次創作ガイドラインで使用不可。
- 原作エンディングに触れる内容は入れない。
- 原作BGMのメロディを耳コピして使わない。BGMはオリジナルの不穏なアンビエント（コード生成）。
- キャラクターは**シルエット等の自作表現のみ**。公式絵のトレース不可。
- 確実な前提として使ってよい設定は以下のみ：
  - ある夏、紅魔館から紅い霧が発生し、幻想郷を覆って日光を遮った
  - 霧を出したのは日光が苦手な吸血鬼側の都合
  - 博麗の巫女（と魔法使い）が異変を解決しに向かう
- それ以外（気温・期間・人里の被害など）は「検証動画のもっともらしい捏造」。原作の事実のように断定しない言い回しにするか、`docs/lore_check.md` に「要確認」として載せる。
- **ナレーション音声は使わない。字幕（テロップ）のみ**で説明する。BGM・SEはコード生成。
- 「AIっぽさ」は嘲笑ではなく、本気の解説動画として作った結果にじむもの。

## 2. ディレクトリ構成
```
src/
  index.ts / Root.tsx     … Composition 登録
  scenes/                 … シーンごとの Composition（単体でプレビュー・レンダリング可能に）
  components/             … テロップ・HUD・グラフ・タイムカード・セーフゾーン表示など
  data/script.json        … 台本（シーンID・テロップ・画面説明・秒数・SE）
public/
  audio/                  … 生成したBGM/SE（scripts/ で生成）
  handmade/ad.mp4         … 人力パート（人間が置く。あれば Final に自動連結）
scripts/                  … 音声生成・レンダリング・連結用スクリプト
docs/                     … storyboard.md / lore_check.md / credits.md / setup.sh
out/                      … 成果物（ai_part.mp4, full_preview.mp4, handoff/, stems/ …）
```

## 3. レンダリング手順
- **音声は先に生成**: `python3 scripts/gen_audio.py`（`public/audio/` は生成物なので git 管理外。`out/stems/` と `out/handoff/transition_se.wav` も同時に更新される）。SEのタイミングは `src/data/audio_cues.json` が唯一の正。ミックスは −14 LUFS / −1.5 dBTP 以下に自動調整。
- GPUなし。**必ず `--gl=swangle`**（remotion.config.ts でも設定済み）。ブラウザは `--browser-executable=$CHROME_PATH`。
- `@react-three/postprocessing` は ThreeCanvas と組み合わせると透明フレームになるため**使わない**。ビネット・グレイン・グロー等は DOM/CSS オーバーレイで表現する。
- フォント：**ネットワークから読まない**（Google Fonts はレンダリング中にときどき取得失敗する）。テロップは apt の Noto Sans CJK JP Black＋黒フチ、数字・タイムカードは `public/fonts/DelaGothicOne-Regular.ttf`（漢字はフチでつぶれるので数字専用）、HUD は `public/fonts/ShareTechMono-Regular.ttf`。
- **並列数は1**（remotion.config.ts）。1つのブラウザ内でタブ並列にすると swangle で「下半分が上半分の複製」になる崩れコマが出る。速度は `scripts/render.sh` が別プロセスを `JOBS`（既定2）個並べて稼ぐ。レンダリング後は `scripts/find_glitches.py` が自動で崩れコマを検査する。
- 霧は `fogExp2`・半透明の板・ノイズテクスチャ等の軽い手法で。ボリュームレンダリング禁止。
- 速度目安：約 0.5 秒/フレーム（解像度でほぼ変わらない）。JOBS=2 で全体65秒（1950f）が約6分。
- フォアグラウンドは約10分で切れるので、長いレンダリングは**バックグラウンド実行＋ `--frames=開始-終了` で分割**し、ffmpeg で連結する。
- ブラウザは remotion.config.ts で `$CHROME_PATH` を既定にしている（remotion.media からのダウンロードはネットワーク的に不可）。
- 静止画確認: `scripts/still.sh <CompId> <frame> [out.png]`。まとめて出すときは `npx remotion bundle src/index.ts --out-dir=build` のあと `scripts/stills.sh "S02-map:80" "S05-1h-sun:100" ...`（出力は out/tmp/）
- 動画（分割レンダリング→連結→音声合成）: `scripts/render.sh <CompId> <out.mp4> [scale] [chunk]`。例 `scripts/render.sh AIPart out/ai_part.mp4 1`
- Composition: `AIPart`（AI検証パート50秒）／`FullPreview`（＋人力パートのプレースホルダー15秒）／`Final`（＋ public/handmade/ad.mp4。なければ1秒の案内画面）／シーン単体 `S01-hook` 〜 `S16-transition`
- その他: `python3 scripts/make_srt.py`（字幕）、`python3 scripts/contact_sheet.py <mp4>`（コンタクトシート）、`scripts/handoff.sh out/ai_part.mp4`（引き渡し素材）
- 最終書き出し：H.264 / yuv420p / AAC、ラウドネス −14 LUFS 前後。mp4 は合計 50MB 程度に収める（GitHub 100MB/ファイル制限）。

## 4. つなぎ目（決定：案3 画面引き型）
- S15末尾〜S16で3D映像が縮み、部屋に置かれたモニターの画面に収まって止まる。
- 画面の枠（位置・サイズ）は `src/data/handoff.json` で定義し、人力パートのプレイ映像はそこから始める。

## 5. レイアウト
- セーフゾーン（YouTube Shorts 基準）：上 290px・下 670px・左 50px・右 190px を避ける。TikTok 考慮時は左右 120px。
- 重要な文字・要素はセーフゾーン内。デバッグ用オーバーレイで確認する。
- 各シーン作成後に代表フレームを still 出力し、目視で崩れ・豆腐・はみ出しを確認してから次へ。

## 6. 進め方
- フェーズごとに報告し、フェーズ1（台本・絵コンテ）とフェーズ4（仮組み）の後は人間の確認を待つ。
- 制約に触れそうな判断は勝手に進めず確認する。
- 作業ブランチ `claude/practical-hypatia-zt0apj` にこまめにコミット＆プッシュ（日本語メッセージ可）。
