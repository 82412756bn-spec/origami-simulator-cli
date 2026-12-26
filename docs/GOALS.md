# 目标与验收（GOALS）— 「有没有偏离目标」的对照表

> 来源：3W2H 方案（`~/下载/mp.weixin.qq.com-…/research/origami-3w2h-plan.md` §1–§5）+ 12-26 现状。
> **唯一出口**：目标是什么、做到哪一步 → 只看本文件。`STATUS.md` 的「缺口」引用本表的 `id`。
> 每次开发前后对照本表的 `status`；`npm run docs:check` 会校验 status 取值（`done|partial|todo`）。

## 顶层目标

**从「想法」到「可视化教程」的端到端折纸管线**：
`INPUT（想法→CP）→ SOLVER（M/V → 层序 → 折叠态）→ 验证门 → OUTPUT（3D 动画 / 教程）`。

## 交付物 × 验收判据

| id | 交付物 | 验收判据 | 现状（2026-12-26） | status |
|---|---|---|---|---|
| **G-INPUT** | 轻量 CP 编辑器（画折线 → 自动 CP → 导出 .fold）| 能画 4 顶点以上 CP · 自动角平分线 · 导出 .fold（ORIPA 可读）· Jest ≥80% | `origami cp new/line/bisector/finalize`（v2.143.0，CLI 版最小编辑器）：正方形→加线（吸附/新顶点）→ 角平分线（射线求交+切边）→ finalize 出面 → .fold；无 GUI · **ORIPA 可读 ✅**（ORIPA CLI 实测 fold 通过）· 覆盖率 Stmts 93.57% / Lines 100% / Funcs 100% / Branch 71.11% | done |
| **G-SOLVER-MV** | M/V 赋值（山/谷）| CP → M/V，Maekawa / Kawasaki 验证通过 | `origami solve-mv`（v2.137.0）· 7 样本 5/7 · 仅局部必要条件 | done |
| **G-SOLVER-FO** | 层序 faceOrders | CP（合法几何+M/V）→ faceOrders；`inferFaceOrders` 可校验 | `origami layer-order`（v2.137.4/5；DEFOX flat-folder vendor）| done |
| **G-SOLVER-GLOBAL** | 全局面重叠 CSP（Akitaya）| 多面全局重叠通过（不是 2D 两两面检测）| `src/solver/global-flatfold.js`（v2.140.0）：DFS 枚举本地合法 M/V → DEFOX faceOrders CSP 当判据（`layer-order --search` / `pipeline --search`）；crane 第 5 解通过（FO 120）；**无 Akitaya 多项式算法**（指数搜索）| partial |
| **G-OUTPUT-FOLD** | 3D 折叠动画 | 折叠态 → 3D 网格渲染 + 刚性变换动画 | `fold`（kinematic/PBD/GPU）· `webgl --frames` · `fold --animate` · **`pipeline --three`**（`<name>.3d.html`，v2.139.0）；无 `src/output/` | done |
| **G-OUTPUT-DELIVER** | 视频帧导出 + 分步解说稿 | GIF/视频帧导出 · 分步解说稿（文字+图解）· 解说出图 | `deliver` → animation.svg / steps.svg / **steps.md（文字解说，v2.148.0）** / preview.html / mp4；`record` 出 mp4 | done |
| **G-PIPELINE** | 三段串联 `input.fold → output/` | `node pipeline.js input.fold` 全链路跑通 · 端到端测试通过 | **`origami pipeline <svg|cp|fold> --auto-solve --three`**（v2.139.0）：import → solve-mv/layer-order → deliver + 3D HTML；`src/output/` 未建 | done |

> 2026-12-26：新增 `piece-match`（轮廓 → 最像的折纸形状，OrigamiPieceFinder 移植）→ 属 G-INPUT 的「检索」路径，**G-INPUT 仍是 todo**（不是 CP 编辑器）。
> 2026-12-26：新增 `import`（`.svg` / `.cp` → FOLD，v2.138.0）→ G-INPUT 的「导入」子项 ✅；**CP 编辑器仍未做，G-INPUT 依旧 todo**。
> 2026-12-26（v2.139.0）：`pipeline` 接受 `.svg` / `.cp` 输入 + `--three` 出 3D HTML → **G-PIPELINE `todo → partial`**；G-OUTPUT-FOLD 加 `--three`。
> 2026-12-26（v2.140.0）：**G-SOLVER-GLOBAL `todo → partial`** —— `global-flatfold` 搜索：本地合法 M/V 赋值 → DEFOX faceOrders CSP；crane 第 5 解通过；`layer-order --search` / `pipeline --search`。
> 2026-12-26（v2.143.0）：**G-INPUT `todo → partial`** —— 最小 CP 编辑器 `origami cp new/line/bisector/finalize`（画线 → 角平分线 → finalize 出面 → .fold）；无 GUI。
> 2026-12-26（v2.148.0）：**G-* 定档** —— G-INPUT · G-SOLVER-MV · G-SOLVER-FO · G-OUTPUT-FOLD · G-OUTPUT-DELIVER · G-PIPELINE → **done**；G-SOLVER-GLOBAL 仍 partial（Akitaya → backlog）。
>   G-OUTPUT-DELIVER 补 `deliver` 的**文字解说稿 `steps.md`**（与 steps.svg 同批 stepIndices；按 |z| 折叠深度 / 离面顶点写每步）。

### 验收两级（12-25 方针）

- **MVP** = M1（INPUT 端演示）+ M3（OUTPUT 端演示）可演示
- **完整版** = M4 端到端 `input.fold → output/`

## 里程碑（原计划 12-25 起 12 周；日期是否重排 → 待决策）

> **12-26 重排**：原 12 周计划（12-25 起）已严重超前 —— 7 个 G-* 全 partial 以上、M0 done、全链 e2e 通过。
> 压成「1–2 周收口」：M1/M4 达标；M2 剩 Akitaya → **backlog（不做）**；M3 剩 3D 成片 → `--three` 3D html（含 frames 动画）+ `--video` mp4。

| 里程碑 | 日期 | 标准 | status |
|---|---|---|---|
| M0 | 2026-12-29 | 接口定义完成（`src/types/`）| done（v2.138.0）|
| M1 | 2026-12-26 | INPUT 端 MVP | done（v2.146.1：import + cp 编辑器 + ORIPA 可读 + coverage 93.57/100）|
| M2 | 2027-01-29 | SOLVER 完成（CP → 折叠态 → 验证）| partial（Akitaya → backlog）|
| M3 | 2027-02-12 | OUTPUT 端 MVP | partial（deliver/webgl/render/record/--three/--video）|
| M4 | 2026-12-26 | 端到端全链路 | done（e2e `pipeline-chain`：fold + svg 两种输入 → PASS）|

> **Akitaya CSP（G-SOLVER-GLOBAL 剩余）→ backlog**（12-26 船长裁）：现有 global-flatfold 枚举搜索已能回答「是否存在全局可平折赋值」；Akitaya 多项式算法没有下游需求；触发条件 = 大图搜索爆炸。
> **dinosaur-cp 36 顶点 → 冻结**（12-26 船长裁）：根因是 COrigami packing 与 BP junction 模型不兼容（12-19 记）；标 expected-fail fixture；重做需 BP circle-packing layout。

## 怎么用它对照「有没有偏离」

1. **每动一个开发点**：先看它对应本表哪一行 `id`；对不上任何一行 = 要么补目标，要么不做。
2. **改 `status`**：要带证据（测试/命令输出；判据纪律见 [VERIFICATION-BOUNDARIES.md](VERIFICATION-BOUNDARIES.md)：必要条件通过 ≠ 达标）。
3. **偏离信号**：① 长期做与所有 `G-*` 无关的事；② 把 `partial` 说成 `done` 而没有可复现判据。
4. 改完 → 同步 `STATUS.md` 的「缺口」→ 跑 `npm run docs:check`。
