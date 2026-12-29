# 项目现状（STATUS）— 唯一出口

> **本文件是「现在是什么状态」的唯一出口**（最后更新 2026-12-26，v2.137.5）。
> 其它文档**不再复述**版本号 / 测试数 / 能力清单 —— 一律链到这里。
> 历史变更看 [CHANGELOG](../CHANGELOG.md)；文档导航看 [INDEX.md](INDEX.md)。
> 校验：`npm run docs:check`（`scripts/doc-check.js`）会比对下面机器表与磁盘。

## 关键数字（machine-checked）

| 键 | 值 |
|---|---:|
| version | 2.181.0 |
| commands | 49 |
| srcFiles | 175 |
| srcLines | 46208 |
| unitSuites | 111 |
| unitTests | 1194 |

- `commands` = `origami --help` 的顶层命令数；`srcFiles/srcLines` = `src/**/*.js` 实测
- `unitSuites/unitTests` = 2026-12-26 `npx jest --testPathIgnorePatterns tests/e2e tests/playwright`
- e2e（本地 sim）：22/22 通过；离线 `E2E_OFFLINE=1` 时 11 passed / 9 skipped（网络用例）
- 覆盖率（v2.148.2，unit）：Statements 69.13% · Branches 59.2% · Functions 76.57% · Lines 69.88%
- git：最新 tag `v2.148.1`（HEAD 见 `git log`）

## 一句话

**「从想法到教程」的端到端折纸管线**：
`INPUT（想法→CP）→ SOLVER（M/V → 层序 → 折叠态）→ 验证门 → OUTPUT（3D 动画 / 教程）`。

现状：验证 / 交付 / 模拟 已成熟；SOLVER 于 12-26 刚补两块（M/V 赋值、faceOrders）；
**仍缺：Akitaya 全局面重叠 CSP（→ backlog）**；INPUT 导入 / 3D 成片 / 三段串联 已落（v2.138–v2.147）。

## 已落地的能力

| 块 | 命令（详见 `origami --help` / [COMMAND-REFERENCE](COMMAND-REFERENCE.md)） |
|---|---|
| FOLD 工具链 | `analyze` `summary` `visualize` `validate` `kawasaki` `maekawa` `selfintersection` `mvalternation` `batch-analyze` `diff` `merge` `v2detect|v2validate|v2upgrade|v2downgrade` |
| 求解 | `solve-mv`（M/V 赋值，v2.137.0）· `layer-order`（faceOrders，DEFOX flat-folder，v2.137.4）· `fold`（kinematic / PBD / GPU-PBD）|
| 验证门 | `pipeline` — **8 门**：G1 · G2 · G3 · G4 · G5 · G5b · **G5c faceOrders** · G6 |
| 生成 | `generate`（8 预设）· `template` · `dieline` |
| 输入 | `import`（`.svg` / `.cp` → FOLD，v2.138.0）|
| 检索 | `piece-match`（轮廓 → 最像的折纸形状；OrigamiPieceFinder 移植，2026-12-26）|
| 编辑 | `cp new/line/bisector/finalize`（最小 CP 编辑器：画折线 → 自动 CP → .fold，v2.143.0）|
| 交付/出图 | `deliver`（animation.svg/steps.svg/**steps.md**/preview.html/mp4）· `render` · `webgl` · `crane` · `stl` · `obj` · `bind` · `likeness` |
| 浏览器 | `load` `list` `presets` `screenshot` `simulate` `view` `export` `record` `batch` `verify` `config` · `remote-verify` — **默认走本地 OrigamiSimulator**（`~/.origami/simulator` + 本地静态服 · `sim-serve` 命令 · `ORIGAMI_SIM_BASE/DIR/PORT` env）|
| 包装线 | `template`（5 盒型）· `dieline`（DXF/PDF/SVG）· `render` · `bind` |
| 接口 | `serve`（REST）· `mcp`（MCP stdio）|

## 缺口（TOP）

1. **INPUT**：✅ 导入 v2.138.0（`import`：.svg/.cp → FOLD）· ✅ 最小 CP 编辑器 v2.143.0（`origami cp new/line/bisector/finalize`）；缺 GUI 编辑器 / ORIPA 实测
2. **Akitaya 全局面重叠 CSP**：`layer-order` 只解「给了 M/V + 合法几何」的层序 → **backlog（12-26 船长裁，不做；触发条件=大图搜索爆炸）**
3. **dinosaur-cp 36 个不可行顶点**：27 奇度 + 9 Kawasaki — 设计层；已试自动补线（17/27 有「到已有顶点的补线」）→ 加边后 36→31/32 但 Kawasaki 9→17/21 冒出来 → 自动补线不够，要重画设计 → **冻结（12-26 船长裁，expected-fail fixture）**
4. **F 线**：官方 flat-crane 带 4 条 F → DEFOX 失败 → ✅ v2.141.0 有解：`layer-order --drop-f`（dropFacetEdges 删 F 边 + 重建面）→ FO 1069
5. **OUTPUT 3D / 三段串联**：`src/output/` / `src/input/` 未建（`src/types/` 已建 v2.138.0）；`pipeline` 已有 `--auto-solve` / `--three`（v2.139.0）
6. ~~pipeline 未接 `solve-mv` / `layer-order`~~ → ✅ 已接：`pipeline --auto-solve`（v2.137.15）
7. **generate crane → layer-order 仍不通过**：T-split 后面覆盖 13/13，但 DEFOX `presolve: assign-error (taco-tortilla)` ——
   该 M/V 赋值不是全局可平折（`--auto-solve` 的 `autoSolve.faceOrders.ok=false`）；
   ✅ v2.140.0 起有解：`--search` 枚举本地合法赋值 → 第 5 解通过（FO 120）

## 技术债（TOP）

- **P0**：~~faceOrders 无独立 oracle~~ → ✅ ORIPA 对照一致（v2.145.1，见 docs/research/2026-12-26-oripa-cli-verification.md）
- **P1**：e2e **22/22** 通过（本地 sim，72s；含新增 `pipeline-chain` 2 条全链）；`E2E_OFFLINE=1` 11 passed / 9 skipped· 文档 `docs/PROJECT.md` / `ARCHITECTURE.md` / `TESTS.md` / `COMMAND-REFERENCE.md` 部分为 11-26 快照（已在头部标注）· ✅ **TS 类型层**（v2.145.4）：全量 src `checkJs` **0 errors**（`tsconfig include = src/**` · `npm run typecheck` 全绿）
- **P2**：~~`computeJunctions`「点 flaps 返回 0」~~ → 未复现（dinosaur 点 flap 布局 6 junction / 4 valid；threeFlap 点 flap 测试 3 valid）· vendor 手转 → `scripts/defox-revendor.js` 可重放并自动重打本地补丁（dry-run 9/9 same，v2.176.0）

## 待决策阻塞

| # | 事项 |
|---|---|
| 1 | 12 周路线重排（`src/types` 已建 v2.138.0；`src/input` / `src/output` 未建）|
| 2 | ~~Akitaya CSP 做不做~~ → 12-26 船长裁：backlog（不做）|
| 3 | ~~dinosaur-cp 36 顶点处置~~ → 12-26 船长裁：冻结（expected-fail）|
| 5 | 发布线：tag `v2.143.0` / v2.145.4 已建；后续发版节奏（T-087 blocked）|
| 6 | ~~第二 oracle~~ → ✅ v2.145.1 ORIPA 对照一致 |

## 相关出口

| 想知道 | 去哪 |
|---|---|
| 目标/验收（有没有偏离）| [GOALS.md](GOALS.md) |
| 研究资料（增量入口）| [research/README.md](research/README.md) |
| 历史变更 | [CHANGELOG.md](../CHANGELOG.md) |
| 命令用法 | `origami --help` · [COMMAND-REFERENCE.md](COMMAND-REFERENCE.md) |
| 代码怎么组织 | [MODULE-MAP.md](MODULE-MAP.md) |
| 遗留缺口 | [TODO-LEGACY.md](TODO-LEGACY.md) |
| 验证纪律 | [VERIFICATION-BOUNDARIES.md](VERIFICATION-BOUNDARIES.md) |
| 文档导航 | [INDEX.md](INDEX.md) |
