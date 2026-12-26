# origami-simulator-cli

**Type**: CLI Tool / Browser Automation / Packaging Dieline Generator
**Project Path**: `/home/rayna/文档/origami-simulator-cli`
**Executable**: `origami`（或 `node src/index.js`）

## 触发条件

当用户提到以下内容时使用此技能：

- **折纸 / FOLD**："折纸模拟器"、"折痕图"、"crease pattern"、`FOLD`、Kawasaki、Maekawa、`origami-simulator-cli`、`origamisimulator.org CLI`
- **生成 / 交付**："生成折痕图"、`generate`、`deliver`、折叠动画、步骤图 / 教学图、`preview.html`
- **包装 / 刀模**："包装"、"刀模"、`dieline`、"盒型"、"box template"、"折叠纸盒"、"邮寄盒"、"披萨盒"、"飞机盒"、"圆管盒"、`DXF`、`3D mockup` / "折起 mockup"
- 需要折纸模型截图 / 导出 / 录制 / 渲染

## 能力范围（三类）

1. **FOLD 分析 / 校验**（本地、无网络）：`analyze` `kawasaki` `maekawa` `selfintersection` `mvalternation` `summary` `visualize` `validate` `diff` `merge` `stl` `obj` `fold`（本地折叠模拟）
2. **生成 + 交付**（本地）：`generate`（8 内置 pattern / 20 模板 / `--intent`）· `deliver`（`.fold` 或 `--pattern/--intent/--template` → 标准文件 + 动画 SVG + 步骤图 + 可选 mp4 + preview.html）
3. **包装线**（本地）：`template list|materials|info|generate|batch|deliver` · `dieline parse|export|validate|info` · `render`（Three.js PBR）· `bind`
4. **agent 接口**：`mcp`（JSON-RPC over stdio）· `serve`（REST 127.0.0.1:3000）

旧有的浏览器驱动命令（`list` `load` `screenshot` `simulate` `view` `export` `record` `batch` `webgl` `crane`）仍然可用（需要 Playwright Chromium）。

## 常用命令（数量/版本见 [STATUS.md](STATUS.md)；完整清单以 `origami --help` 为准）

| 命令 | 用途 | 示例 |
|---|---|---|
| `list` | 列出 27 个 preset | `list --simple` |
| `analyze <file.fold>` | 分析 FOLD（12 字段） | `analyze a.fold --validate` |
| `kawasaki <file>` / `maekawa <file>` | 严格 Kawasaki / Maekawa | `kawasaki a.fold` |
| `generate [pattern]` | 意图/模板/pattern → `.fold`+.`svg` | `generate crane -o ./out` · `generate --intent base --symmetry 4` |
| `deliver [file]` | FOLD → 动画 SVG + 步骤图 (+ mp4 + preview) | `deliver a.fold -o ./out` · `deliver --pattern crane --video` |
| `template list` / `materials` / `info` | 盒型 / 材料 / 详情 | `template list` |
| `template generate <name>` | 盒型刀模（fold + `--export-svg`） | `template generate mailer -o out.fold --export-svg out.svg --validate` |
| `template deliver <name>` | 一条命令出全套（fold + dieline svg/dxf/pdf + 平铺渲染 + 3D 折起 mockup + preview） | `template deliver mailer --output-dir ./out` |
| `dieline parse <file>` | PDF/EPS/AI/SVG/FOLD → FOLD | `dieline parse dl.svg -f fold -o out.fold` |
| `dieline export <file> -f dxf/pdf/svg/stl` | 刀模格式转换 | `dieline export out.fold -f dxf -o out.dxf` |
| `screenshot` / `record` | 浏览器截图 / 录动画 | `screenshot -o out.png --preset miura-ori` |
| `render single <model>` | Three.js PBR 渲染 | `render single a.fold -o out.png` |
| `stl <file>` | FOLD → STL | `stl a.fold -o out.stl` |
| `mcp` / `serve` | agent 接口 | `mcp` |

## 使用示例

### 折纸：生成 + 交付

```bash
# 意图 → 折痕图 + 折叠动画 + 步骤图
node src/index.js deliver --pattern crane --video --output-dir ./out
node src/index.js deliver --intent tessellation --symmetry 6 --output-dir ./out
node src/index.js deliver out/crane.fold --frames 48 --steps 5 --output-dir ./out
```

### 包装：一盒型全套交付

```bash
node src/index.js template deliver mailer --output-dir ./out
# → mailer.fold · mailer.dieline.svg · .dxf · .pdf · .render.png
#   · .folded.fold · .folded.render.png · .preview.html

node src/index.js template deliver folding-carton --material cardboard-2mm --output-dir ./out
node src/index.js template deliver tube --no-render --json
```

5 个盒型：`folding-carton`（折叠纸盒）· `mailer`（邮寄盒）· `pizza`（披萨盒）· `aircraft`（飞机盒）· `tube`（圆管盒）。
结构/公式/实测数字见 `docs/PACKAGING.md`，样例产物见 `showcase/`。

### 分析 / 校验

```bash
node src/index.js analyze a.fold --validate
node src/index.js kawasaki a.fold && node src/index.js maekawa a.fold
node src/index.js stl a.fold -o out.stl
```

### 浏览器驱动（需要 Chromium + 网络）

```bash
node src/index.js screenshot --preset miura-ori -o /tmp/miura.png
node src/index.js record --format mp4 --duration 10 --preset waterbomb -o /tmp/w.mp4
```

## 技术栈

- **运行时**: Node.js (≥18)
- **浏览器**: Playwright (Chromium)（仅浏览器驱动命令 / `--video` / `render` 用）
- **CLI 框架**: Commander.js
- **主要依赖**: three, earcut, pdf-lib, pdf-parse, ajv, playwright

## 项目文件

- `src/index.js` — CLI 入口
- `docs/PACKAGING.md` — 包装线（5 盒型结构 / 公式 / 实测数字）
- `docs/COMMAND-REFERENCE.md` — 命令参考
- `showcase/README.md` — 5 盒型 showcase（刀模 + 3D mockup）
- `examples/sample-crane.fold` — 示例 FOLD

## 限制

1. 浏览器驱动命令（screenshot/simulate/record 等）需要网络访问 origamisimulator.org；**纯本地命令**（analyze/deliver/template/dieline/stl 等）不需要网络
2. 盒型模板是**常见盒型的几何近似**（非经压痕/压切验证的量产刀模），投产前须按印刷厂要求校对
3. `tube` 无 3D 折起 mockup（曲面体）
4. 视频 / 步骤图 → 折痕图的自动解析不存在（需人工描图或另建管线）
