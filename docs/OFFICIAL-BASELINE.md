# 官方 25 例全量基线（A 方案）

> 生成：`node scripts/official-baseline.js`（2026-12-26）→ `benchmarks/official-25-baseline.json`
> 输入：仓库内官方原件 `origami_svgs/` 25 个 SVG（sha256 == origamisimulator.org assets）
> 转换：`~/文档/Unbuntu_system/evolution/svg_to_fold.py`（主项目转换器，25/25 成功）

## 汇总

| 指标 | 结果 |
|---|---|
| 文件数 | 25 |
| CLI 自己的 `import`（svg→fold） | 8/25 |
| 主项目转换器 | 25/25 |
| validate 通过 | 25/25 |
| kawasaki（有检查的 17 个文件） | 全过 8 · 合计 809/891 |
| maekawa（有检查的 20 个文件） | 全过 9 · 合计 866/1383 |
| solve-mv feasible | 4/25 |
| layer-order ok | 0/25 |
| pipeline PASS / FAIL | 0 / 25 |

## 各门通过数（pipeline，25 个文件）

| 门 | 通过 |
|---|---|
| G1 input | 25/25 |
| G2 analyze | 23/25 |
| G3 kawasaki | 24/25 |
| G4 maekawa | 23/25 |
| G5 faces | 0/25 |
| G5b overlap | 7/25 |
| G5c faceOrders | 25/25 |
| G6 deliver | 25/25 |

## 逐文件

| 文件 | V/E/F | kawasaki | maekawa | solve-mv | layer-order | pipeline |
|---|---|---|---|---|---|---|
| airplane | 20/29/22 | 0/0 | 0/1 | infeasible-vertices:1 | import:face-edge-missing | FAIL |
| bird-base | 12/20/16 | 4/4 | 4/4 | ok | import:face-edge-missing | FAIL |
| bistable-curved | 17/16/11 | 0/0 | 0/0 | infeasible-vertices:1 | import:face-edge-missing | FAIL |
| boat-base | 14/19/14 | 4/4 | 6/6 | infeasible-vertices:4 | import:face-edge-missing | FAIL |
| cranes | 74/88/60 | 4/5 | 5/5 | infeasible-vertices:44 | import:face-edge-missing | FAIL |
| flapping-bird | 23/32/27 | 7/7 | 7/7 | infeasible-vertices:10 | import:face-edge-missing | FAIL |
| flat-crane | 64/133/118 | 42/42 | 42/42 | infeasible-vertices:47 | import:face-edge-missing | FAIL |
| flower-tower | 419/576/563 | 137/151 | 153/153 | infeasible-vertices:335 | import:face-edge-missing | FAIL |
| frog-base | 29/44/33 | 8/9 | 12/13 | infeasible-vertices:13 | import:face-edge-missing | FAIL |
| huffman-extruded | 522/405/264 | 0/0 | 0/112 | infeasible-vertices:172 | import:face-edge-missing | FAIL |
| hypar | 97/282/244 | 44/44 | 44/44 | infeasible-vertices:2 | import:face-edge-missing | FAIL |
| kirigami-triangle | 291/846/564 | 0/0 | 0/148 | infeasible-vertices:157 | import:face-edge-missing | FAIL |
| lang-cardinal | 252/243/155 | 4/10 | 12/16 | infeasible-vertices:121 | import:face-edge-missing | FAIL |
| lang-honeycomb | 821/1320/985 | 322/340 | 304/502 | infeasible-vertices:582 | import:face-edge-missing | FAIL |
| lang-orchid | 330/234/115 | 0/4 | 10/17 | infeasible-vertices:69 | import:face-edge-missing | FAIL |
| leafy-opus | 402/418/375 | 17/20 | 13/36 | infeasible-vertices:313 | import:face-edge-missing | FAIL |
| miura-ori | 182/315/232 | 132/132 | 132/132 | infeasible-vertices:69 | import:face-edge-missing | FAIL |
| polygami-cross | 144/278/266 | 64/96 | 96/100 | infeasible-vertices:36 | import:face-edge-missing | FAIL |
| popup-simple | 97/111/92 | 0/0 | 0/0 | ok | import:face-edge-missing | FAIL |
| rotating-star | 163/168/100 | 0/3 | 3/4 | infeasible-vertices:140 | import:face-edge-missing | FAIL |
| shell14 | 1155/2254/1446 | 0/0 | 0/0 | infeasible-vertices:1064 | import:face-edge-missing | FAIL |
| square-base | 8/7/5 | 0/0 | 0/0 | ok | import:face-edge-missing | FAIL |
| square-twist | 16/24/19 | 4/4 | 4/4 | infeasible-vertices:3 | import:face-edge-missing | FAIL |
| waterbomb-base | 8/8/4 | 0/0 | 0/0 | ok | import:face-edge-missing | FAIL |
| waterbomb | 171/183/141 | 16/16 | 19/37 | infeasible-vertices:134 | import:face-edge-missing | FAIL |

## 怎么用（对比）

```bash
node scripts/official-baseline.js --compare benchmarks/official-25-baseline.json
```

会打印各指标的前后差值、变化了的文件与 pipeline 结论变化。

## 已知缺口（基线里读出来的）

- `origami import` 对官方 SVG 只成 8/25（其余报 `no crease paths found in svg`）—— 转换器口径与官方 SVG 的 polyline 语法不兼容
- `layer-order` 25/25 卡在 `import:face-edge-missing`
- `pipeline` 0/25 PASS；最集中的失败门是 G5 faces（0/25 通过）

