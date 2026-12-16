# 包装线（方向 A，2026-12-15 起）

> 5 个盒型模板全部重建为**真实结构**（不再是占位几何）；
> 一条命令可出全套交付物：刀模 FOLD / 可打印 SVG / DXF（激光 CNC）/ PDF / PNG 渲染 / preview.html。
> 审计与决策记录：`consulting/unbuntu-system/research/packaging-line-audit-2026-12-15.md`（主项目）。

## 盒型一览（默认尺寸下的实测数字）

| 模板 | 中文 | 参数语义 | 面 | 顶点 | 边 | 包围盒公式 | 默认 bbox |
|---|---|---|---|---|---|---|---|
| `folding-carton` | 折叠纸盒（tuck-end） | W,H,D（W×H 正面，D 侧宽） | 13 | 28 | 40 | `(2W+2D+G) × (H+2D+2TL)` | 275×150 |
| `mailer` | 邮寄盒（tuck-top） | W,H,D（H 墙高，D 底深） | 9 | 20 | 28 | `(W+2H) × (2H+2D+TL)` | 280×292 |
| `pizza` | 披萨盒（一体式） | `width`=W、`height`=D（底深）、`depth`=H（墙高） | 9 | 20 | 28 | `(W+2H) × (2D+2H+TL)` | 380×720（300×300×40 输入） |
| `aircraft` | 飞机盒 | W,H,D | 13 | 28 | 40 | `(WW+2W+2D+G) × (H+2D+2TL)` | 585×280（200×100×60 输入） |
| `tube` | 圆柱管盒 | `diameter`=D、`height`=H | 26 | 76 | 101 | `(πD+G) × (H+D)` | 109.25×150（D=30,H=120） |

### 各盒型的尺寸参数

- `folding-carton`: `G=clamp(D/2,8,20)` · `TL=max(6,D/2)` · `F=max(8,D*0.55)` · `TC=min(W*0.08,D*0.3)`
- `mailer`: `TL=max(10,H*0.65)` · `TC=min(W*0.06,TL*0.3)` · `FD=max(8,min(D,H*0.6))`
- `pizza`: `TL=max(10,H)` · `ST=max(8,min(D,H*0.6))`
- `aircraft`: `G=clamp(D/2,8,20)` · `TL=max(10,D/2)` · `TC=min(W*0.06,TL*0.3)` · `WW=max(8,H*0.45)`
- `tube`: `G=clamp(D/2,8,20)` · `FH=D/2` · `taper=segW*0.18`（segW=πD/12）

## 边的语义

- `edges_assignment`: `B` 切割（外轮廓），`M` 山折，`V` 谷折
- `edges_foldAngle`：`calculateFoldAngle(t, type)` → `±(180 − min(t*3, 30))`（t=0 → ±180）
  - 共享边 → 折线；外轮廓 → B。各盒型的 V 折线在对应生成器注释里写明。
- `dieline_parts` 字段给出每个面的名字（如 `lid-dust-left` / `top-wing-right`）。

## CLI 用法

```bash
# 看有什么
origami template list
origami template materials
origami template info mailer

# 生成单个刀模
origami template generate folding-carton -w 100 -h 60 -d 30 \
  -o out/folding-carton.fold --export-svg out/folding-carton.svg --validate

# 一次出全套交付物（fold + dieline svg + dxf + pdf + render.png + preview.html）
origami template deliver mailer --output-dir ./out
origami template deliver folding-carton --material cardboard-2mm --output-dir ./out
origami template deliver tube -w 100 -h 120 -d 30 --no-render --json

# 刀模文件转格式（PDF/EPS/AI/SVG/FOLD → fold/svg/dxf/pdf/stl）
origami dieline export <file> -f dxf -o out.dxf
```

`template deliver` 产物：`<name>.fold` · `<name>.dieline.svg` · `<name>.dieline.dxf` ·
`<name>.dieline.pdf` · `<name>.render.png`（平铺刀模渲染）·
`<name>.folded.fold` + `<name>.folded.render.png`（**3D 折起盒型 mockup**）·
`<name>.preview.html`。

## 3D 折起盒型 mockup（v2.67.0）

`template deliver` 默认还会把刀模**折成 3D 盒型**再渲染一张图：

- `src/utils/box-fold.js` 的 `foldBoxTo3D(dieline)`：面绕向归一（正面积）→ 折线统一同向（M）→
  `FoldSimulator` 折 90°。
- 实测折起 bbox（X×Y×Z；**轴的语义随模板 root face 不同**：folding-carton / aircraft / mailer 的 base 在 XY 平面（Z=折起高），pizza 的 base 在 XZ 平面（Y=墙高、Z=底深））：
  - folding-carton 100×60×30 → 100×60×30
  - mailer 120×80×40 → 120×40×80
  - pizza 300×300×40 → 300×40×300
  - aircraft 200×100×60 → 200×100×60
- `tube` 不支持（圆柱曲面，`foldBoxTo3D` 会跳过；只有平铺渲染）。
- `--no-render` 时 folded 也跳过。

## 已知限制（诚实边界）

- 这些模板是**常见盒型的几何近似**，不是经压痕/压切验证的量产刀模；投产前须按印刷厂要求校对。
- `render.png` 是**平铺刀模**的 PBR 渲染；3D 折起版是 `folded.render.png`（`tube` 无 3D）。
- `dieline parse/export` 的 `--scale` 现在是**坐标除数、默认 1**（保留输入单位；要缩 100 倍才传 `--scale 100`）；2.67.2 起。
- 往返 `dieline.svg` → `dieline parse`：顶点/边/赋值（M/V/B）已可一致还原（图例块 `id="legend"` 会跳过）；
  但 `faces_vertices` 不还原（parse 只重建 1 个大面），需要面请用原 `.fold`。
- `tube` 的 body 用直线近似周长（πD）；折入翼为 12 片梯形，非行业标准的具体牙数。

## 相关源码

- `src/templates/packaging/box-templates.js` — 5 个生成器（v3，2026-12-15 重建）
- `src/commands/template.js` — `template generate|batch|deliver|list|materials|info`
- `src/utils/dieline-svg-exporter.js` · `dieline-dxf-exporter.js` · `dieline-pdf-exporter.js`
- `src/utils/commercial-renderer.js` — PBR 渲染（2026-12-15 修了全白 bug）
- `tests/unit/box-templates.test.js` · `template-deliver.test.js` · `dieline-svg-exporter.test.js`
