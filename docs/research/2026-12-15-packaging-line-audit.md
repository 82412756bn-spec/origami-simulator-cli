---
date: 2026-12-15
source: ~/文档/Unbuntu_system/consulting/unbuntu-system/research/packaging-line-audit-2026-12-15.md
status: reference
---

# 包装线审计与推进（方向 A，2026-12-15）

> 背景：rayna 2026-12-15 选 **A（转包装线）**（T-067），并说「按 A 推进」。
> 本文件记录：把包装相关命令**真跑一遍**的结果、发现的坏点、已修项、以及下一步优先级。

## 1. 真跑结果（实查，不是读代码）

| 命令 | 结果 | 证据 |
|---|---|---|
| `template generate folding-carton` | 8 顶点 / 10 边 / 1 面 | — |
| `template generate aircraft` | 12 顶点 / 20 边 / 1 面 | — |
| `template generate mailer` | 12 顶点 / 14 边 / 1 面 | SVG 截图：一矩形 + 右/上两片歪 flap，**图例压住图形** |
| `template generate pizza` | 8 顶点 / 12 边 / 2 面 | — |
| `template generate tube` | 12 顶点 / 12 边 / 1 面；`box_dimensions` 里 `width=100,height=60,depth=undefined` | 参数没对上（tube 用 diameter） |
| `template materials` | 8 种材料（copy-paper…corrugated） | — |
| `dieline export … --format dxf`（对 mailer.fold） | 成功，1133 B | — |
| `dieline parse sample-dieline.svg` | **原：0 顶点 / 0 边 / 0 面**（空 FOLD）；**修后：22 V / 21 E（B9/M4/V8）** | 见 §2 |
| `render single templates/birdBase.fold` | **原：43.1 KB 全白**（整图只有一个背景色）；**修后：406.1 KB 有内容（2213 色）** | 见 §2 |
| `render single mailer.fold` | 修后 285.2 KB 有内容 | — |
| `origami deliver mailer.fold` | 跑通（48 帧、5 步、preview.html） | — |

## 2. 本轮已修（v2.60.1，commit ab42912）

### A. `render single/batch` 输出全白（严重，包装线主打能力失效）

- 根因：`commercial-renderer.js` 的 buildHtml 先 `mesh.position.sub(center)`（用**未缩放**的
  center 平移）再 `mesh.scale.setScalar(scale)`。Three.js 的 scale 是绕 mesh 原点缩放几何，
  两者不匹配 → 网格跑到 x≈-1440（相机外）→ 全背景色。
- 修法：先 scale，再 `mesh.position.set(-center.x*scale, -center.y*scale - 0.3, -center.z*scale)`；
  材质加 `side: THREE.DoubleSide`（纸是薄片）。
- 回归：新增 3 个断言（buildHtml 公式、DoubleSide、fit 数学）。

### B. `dieline parse` 读不了 SVG 刀模（我们自己的示例都读不了）

- 根因：`extractSVGPaths()` 只认 `<path d>`；`DielineSVGExporter` 输出的是
  `<line class="…">` + `<g transform="translate() scale()">` + `<style>` 里的 class stroke。
- 修法：新增 `extractSvgSegments()`（`line/polyline/polygon/rect/path` + `<g transform>` 栈
  + CSS class stroke 颜色→M/V/B 映射）+ `segmentsToFold()`（顶点去重 + `edges_assignment`）；
  旧 `<path>` 路径留作 fallback。
- 回归：parseSVG 测试 1 条（M/V/B 均 >0、顶点边数 >10）。

## 3. 发现的缺口（按优先级，2026-12-15 更新：缺口 1 首项已做）

| # | 缺口 | 证据 | 建议 |
|---|---|---|---|
| 1 | **5 个盒型模板是占位级几何**：8–12 顶点、1–2 面，不是生产刀模（真实邮寄盒有底板/四壁/盖/插舌/糊口/防尘翼） | 上面 `template generate` 实测 + mailer SVG 截图 | **最高优先**：先重做 1 个盒型（mailer 或 folding-carton），按真实刀模（FEFCO 参考）画完整展开图，判据：顶点/面覆盖、`validateTemplate`、dieline export DXF 可被 CAD 读、截图对得上 |
| 2 | `tube` 的 `box_dimensions` 字段错（depth=undefined；用 diameter 才是对的） | 上面实测 | 顺手修 |
| 3 | `dieline parse` 的 `--scale` 语义：默认 100 把坐标除以 100（100mm 变 1）；`scale` 到底是 px→mm 还是别的不清 | parseSVG 里 `x/scale` | 要么改文档要么改（谨慎） |
| 4 | 缺少「一键包装交付」：现在是 `template generate` → `dieline export dxf/pdf` → `render single` → 手动拼，无 preview.html | — | 做 `origami box`/`template deliver`（包装版 deliver：fold+svg+dxf+pdf+render+preview.html）|
| 5 | **渠道**：目前只有 GitHub repo（keywords 已有 packaging/dieline/dxf）；没有对外展示页/案例 | — | 按 A：补 README 包装小节 + 一个包装 demo |

## 4. 建议下一步（推荐顺序）

1. **重建 1 个真实盒型模板**（mailer 或 folding-carton）—— 这是包装线的产品内核；不做这个，其他全是空壳。
2. 修 tube 的 box_dimensions 字段 + 清理 `--scale` 语义。
3. 做 `template deliver`（一次命令出 dieline fold/svg/dxf/pdf + 渲染图 + preview.html）。
4. 渠道：README 包装小节 + 一个可公开的示例（Gitee/小红书/公众号 等）。

## 5. 第二轮已完成（2026-12-15，commit 6f78842，v2.61.0）

- **folding-carton 重建为真实 tuck-end 纸盒**：13 面 / 28 顶点 / 40 边
  （4 壁 + glue tab(V) + 上下 tuck + 舌 + 4 dust 翼）；包围盒 275×150mm（默认尺寸）。
- `template generate folding-carton --validate` 通过；SVG 截图完整展开图。
- 测试 +1（box-templates 33 tests；全量 778）。
- 遗留：其余 4 个盒型（mailer/pizza/tube/aircraft）仍是占位级；tube 的
  `box_dimensions.depth=undefined` 未修；SVG 往返解析会把图例/文本框当边（未过滤）。

## 6. 第三轮已完成（2026-12-15，commit 2f76d30，v2.62.0）

- **mailer 重建为真实 tuck-top 邮寄盒**：9 面 / 20 顶点 / 28 边
  （base + 4 壁 + lid + tuck 舌 + 2 防尘翼）；bbox (W+2H) × (2H+2D+TL)＝280×292（120×80×40 输入）。
- `template generate mailer --validate` 通过；SVG 截图确认。
- 测试 +1（box-templates 34 tests；全量 779）。
- 仍余：pizza / tube / aircraft 三个占位盒型；tube depth=undefined。

## 7. 第四轮已完成（2026-12-15，commit 0d32794，v2.63.0）

- **`origami template deliver <name>`** 上线：一条命令产出
  `<name>.fold` · `<name>.dieline.svg` · `<name>.dieline.dxf` · `<name>.dieline.pdf` ·
  `<name>.render.png`（可 `--no-render`）· `<name>.preview.html`。
- 选项：`-w/-h/-d` 尺寸、`-m/--material`（覆盖厚度）、`-t/--thickness`、`--title`、
  `--render-width/--render-height`、`--no-render`、`--json`、`-q`。
- 测试 `tests/unit/template-deliver.test.js` 4 个；全量 38 suites / 783 tests 全过。
- README 中包装线描述从「不主推但也不删」改为「按方向 A 主推」。

## 8. 第五轮已完成（2026-12-15，v2.64.0）

- **pizza 重建为真实 one-piece clamshell 披萨盒**：9 面 / 20 顶点 / 28 边
  （base + 4 壁 + lid + lid-tuck + 2 lid-dust[V]）；bbox 380×720（300×300×40 输入）。
  `template generate pizza --validate` 通过，SVG 截图确认。
- **tube box_dimensions.depth 修复**（用 diameter 填充；打印不再 undefined）。
- 测试：+2（pizza 9 面断言 / tube depth 断言）→ 全量 785。
- 仍余：**aircraft 占位盒型**（12V/20E/1F）。

## 9. 第六轮已完成（2026-12-15，v2.65.0）

- **aircraft 重建为真实飞机盒**：13 面 / 28 顶点 / 40 边
  （4 壁 strip + glue(V) + 上盖/下盖 lid+tuck 舌 + 4 机翼(V)）；bbox 585×280（200×100×60 输入）。
  validate 通过 + SVG 截图确认。
- 测试：+1（改旧断言 + 新断言）→ 全量 786。
- **更正**：上轮说 aircraft 是「最后一个占位盒型」不准确——**tube 仍是占位**（12 边形圆环），
  只修了 box_dimensions.depth。现在 5 盒型里 4 个已真实（folding-carton / mailer / pizza / aircraft），
  **剩 tube**。

## 10. 第七轮已完成（2026-12-15，commit 3a1c4ba，v2.66.0）— 5/5 盒型全部真实

- **tube 重建**：圆柱管盒 26 面 / 76 顶点 / 101 边（body 周长 πD + glue(V) + 上下各 12 梯形翼(M)）
  bbox (πD+G)×(H+D)；D=30/H=120 → 109.25×150；validate + SVG 截图确认。
- **DielineSVGExporter 垂直适配修复**：availableHeight 少扣 50（translate 偏移）+20（文本行）→
  高刀模不再被裁底；新增回归断言。
- 测试：+2 → 38 suites / 788 tests。
- 状态：**5/5 占位盒型归零**（folding-carton / mailer / pizza / aircraft / tube 全真实）。

## 11. 第八轮（2026-12-15）

- 端到端验收：5 盒型 × `template deliver --no-render` 全过（fold/svg/dxf/pdf/preview 齐全）；
  tube 带渲染也过（29,296 B render.png）。
- 新增 `docs/PACKAGING.md`（5 盒型的参数公式、面/顶点/边、包围盒、边语义、CLI 用法、限制）。
- `tests/unit/template-deliver.test.js` 加「5 盒型全量」1 条 → 38 suites / 789 tests。
- README 指向 docs/PACKAGING.md。

## 12. 第九轮（2026-12-15，v2.67.0）— 3D 折起盒型 mockup

- 新增 `src/utils/box-fold.js`：`foldBoxTo3D()`（面绕向归一 + 折线统一同向 + FoldSimulator 90°）。
  实测折起 bbox：fc 100×60×30、mailer 120×40×80、pizza 300×40×300、aircraft 200×100×60；
  tube 不支持（曲面）。
- 修 FoldSimulator 的 **旋转绕点 bug**：`R*T(-mid)*T(mid)=R`（绕原点）→ 改为 `T(mid)*R*T(-mid)`。
- `template deliver` 新增 `<name>.folded.fold` + `<name>.folded.render.png`；preview.html 加「3D 折起 mockup」区块。
- 测试：+8（box-fold 6 / fold-simulator 1 / template-deliver tube-skip 1）→ 39 suites / 797 tests。
- 已肉眼核验：mailer / aircraft folded.render.png 是闭合盒子。

## 13. 第十轮（2026-12-15，v2.67.1）— 往返一致性修复

- `DielineSVGExporter` 图例 `<g id="legend">`；`DielineParser` 扫描前剥掉该块。
- 实测往返 mailer：parse 导出 SVG → 20V/28E，assignment M6/B20/V2 与原始 fold 完全一致（此前多 7E/10V）。
- 残留：faces_vertices 不还原（解析只重建 1 面）。
- 测试 +1 → 39 suites / 798 tests；v2.67.0 已发布，本 commit 本地未推。

## 14. 第十一轮（2026-12-15）— 渠道：showcase + 仓库元数据

- `showcase/`：5 盒型 × template deliver 实产（dieline SVG/DXF/PDF · render.png ·
  folded.fold · folded.render.png · preview.html）+ `showcase/README.md` 图库；
  不进 npm 包（files 白名单外）→ 466.3 kB / 123 files。
- README 加 showcase 链接 + mailer 3D 图。
- GitHub repo：description 从 "CLI tool for OrigamiSimulator.org…" → 包装/折纸双线描述；
  topics 从 [] → 11 个（origami, packaging, dieline, box-template, fold-format, dxf, stl, cli, mcp, 3d-mockup, paper-folding）。
- push `8259e21..b8275e5` → master（含 v2.67.1 与 showcase）。tag v2.67.1 未建。

## 15. 第十二轮（2026-12-15，v2.67.2）

- `dieline parse/export --scale` 默认 100→1（保留输入单位）；help 文本写明 divisor 语义。
  parse sample-dieline.svg 第一点 x 由 0.7 恢复为 70；新增 CLI 断言。
- 全量测试 39 suites / 799 tests。
- 尝试更新 `.claude/skills/SKILL.md`（把包装线命令写进 agent skill）被治理层拦：
  `Write` 审批超时 + governance reason "Claude config/memory may contain API key" → 未改，留待人工。
- commit 56f13d4，已 push master；tag v2.67.2 未建。
