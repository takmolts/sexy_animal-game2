#!/usr/bin/env python3
"""AI生成スプライトシートをゲーム用に整える。
使い方: python3 normalize_sheet.py 入力.png --cols 5 --rows 5 --name koji_fighter_side_run --out public/assets/koji
処理: 1) 白背景なら透過化 2) 格子で切り出し 3) 各コマの不透明部分を切り抜き
      4) 全コマ共通の縮尺で 256x256 に収め、足元(最下端)を y=244、重心を x=128 に揃える
      5) 横一列のシート PNG と Phaser 用 JSON(hash形式) を出力
"""
import argparse, json, os
from PIL import Image

CELL, FOOT_Y, MARGIN = 256, 244, 8

def to_rgba_transparent(im, tol=18):
    im = im.convert("RGBA")
    px = im.load(); w, h = im.size
    corners = [px[0, 0], px[w-1, 0], px[0, h-1], px[w-1, h-1]]
    if all(c[3] == 0 for c in corners):
        return im  # すでに透過
    # 角から白っぽい背景を塗りつぶして透過にする
    from collections import deque
    seen = bytearray(w*h); q = deque([(0,0),(w-1,0),(0,h-1),(w-1,h-1)])
    def bg(c): return c[3] > 0 and min(c[:3]) >= 255 - tol
    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[y*w+x]: continue
        seen[y*w+x] = 1
        if not bg(px[x, y]): continue
        px[x, y] = (255, 255, 255, 0)
        q.extend([(x+1,y),(x-1,y),(x,y+1),(x,y-1)])
    return im

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("--cols", type=int, required=True)
    ap.add_argument("--rows", type=int, required=True); ap.add_argument("--name", required=True)
    ap.add_argument("--out", default="."); ap.add_argument("--frames", type=int, default=0)
    ap.add_argument("--max-scale", type=float, default=2.0, help="拡大しすぎてぼやけるのを防ぐ上限")
    a = ap.parse_args()
    im = to_rgba_transparent(Image.open(a.src))
    cw, ch = im.width // a.cols, im.height // a.rows
    n = a.frames or a.cols * a.rows
    crops = []
    for i in range(n):
        c, r = i % a.cols, i // a.cols
        cell = im.crop((c*cw, r*ch, (c+1)*cw, (r+1)*ch))
        bbox = cell.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
        if not bbox: raise SystemExit(f"コマ{i}が空です")
        crops.append(cell.crop(bbox))
    maxw = max(c.width for c in crops); maxh = max(c.height for c in crops)
    scale = min((CELL - 2*MARGIN) / maxw, (FOOT_Y - MARGIN) / maxh, a.max_scale)  # 全コマ共通の縮尺
    sheet = Image.new("RGBA", (CELL*n, CELL), (0,0,0,0)); frames = {}
    for i, c in enumerate(crops):
        c = c.resize((max(1, round(c.width*scale)), max(1, round(c.height*scale))), Image.LANCZOS)
        # 重心のx座標で中央揃え(走りで手足が伸びても体がぶれない)
        al = c.getchannel("A").tobytes(); w_ = c.width
        hist = [sum(al[x::w_]) for x in range(w_)]
        tot = sum(hist) or 1; cx = sum(x*v for x, v in enumerate(hist)) / tot
        x0 = round(CELL/2 - cx); y0 = FOOT_Y - c.height
        sheet.alpha_composite(c, (i*CELL + max(0, min(CELL - c.width, x0)), y0))
        frames[f"{a.name}_{i:02d}"] = {"frame": {"x": i*CELL, "y": 0, "w": CELL, "h": CELL},
            "rotated": False, "trimmed": False, "spriteSourceSize": {"x":0,"y":0,"w":CELL,"h":CELL},
            "sourceSize": {"w": CELL, "h": CELL}, "pivot": {"x": 0.5, "y": FOOT_Y/CELL}}
    os.makedirs(a.out, exist_ok=True)
    png = os.path.join(a.out, f"{a.name}.png"); sheet.save(png)
    meta = {"frames": frames, "meta": {"image": f"{a.name}.png", "size": {"w": CELL*n, "h": CELL}, "scale": "1"}}
    with open(os.path.join(a.out, f"{a.name}.json"), "w") as f: json.dump(meta, f, ensure_ascii=False, indent=1)
    print(f"{n}コマ -> {png}  縮尺 {scale:.3f}")

if __name__ == "__main__":
    main()
