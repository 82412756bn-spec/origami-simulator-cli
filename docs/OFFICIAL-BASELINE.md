# 官方 25 例全量基线（A 方案）

> 生成：`node scripts/official-baseline.js`（2026-12-26）→ `benchmarks/official-25-baseline.json`
> 输入：仓库内官方原件 `origami_svgs/` 25 个 SVG（sha256 == origamisimulator.org assets）
> 转换：`~/文档/Unbuntu_system/evolution/svg_to_fold.py`（主项目转换器，25/25 成功）

## 汇总（v2.170.0：G5b 加了相对重叠阈值之后）

| 指标 | 结果 |
|---|---|
| 文件数 | 25 |
| CLI 自己的 `import`（svg→fold） | 25/25 |
| 主项目转换器 | 25/25 |
| validate 通过 | 25/25 |
| kawasaki（有检查的 17 个文件） | 全过 8 · 合计 809/891 |
| maekawa（有检查的 20 个文件） | 全过 9 · 合计 866/1383 |
| solve-mv feasible | 6/25 |
| layer-order ok | 4/25 |
| layer-order `--search` ok | 6/25 |
| pipeline PASS / FAIL | **20 / 5** |
| pipeline `--auto-solve` PASS / FAIL | 23 / 2 |

## 各门通过数（pipeline，25 个文件）

| 门 | 通过 |
|---|---|
| G1 input | 25/25 |
| G2 analyze | 20/25 |
| G3 kawasaki | 23/25 |
| G4 maekawa | 20/25 |
| G5 faces | 25/25 |
| G5b overlap | 25/25 |
| G5c faceOrders | 25/25 |
| G6 deliver | 25/25 |

## 仍有 FAIL 的文件（5/25）

| 文件 | 未过的门 | 原因（gate detail）|
|---|---|---|
| bird-base | G2 analyze, G4 maekawa | G2 analyze: checked 5 · pass 4 · fail 1 (80.0%) ｜ G4 maekawa: checked 5 · outOfTolerance 1 |
| flapping-bird | G2 analyze, G3 kawasaki, G4 maekawa | G2 analyze: checked 14 · pass 8 · fail 6 (57.1%) ｜ G3 kawasaki: checked 14 · outOfTolerance 6 ｜ G4 maekawa: checked 14 · outOfTolerance 6 |
| frog-base | G2 analyze, G3 kawasaki, G4 maekawa | G2 analyze: checked 10 · pass 8 · fail 2 (80.0%) ｜ G3 kawasaki: checked 10 · outOfTolerance 1 ｜ G4 maekawa: checked 10 · outOfTolerance 2 |
| kirigami-triangle | G2 analyze, G4 maekawa | G2 analyze: checked 130 · pass 0 · fail 130 (0.0%) ｜ G4 maekawa: checked 130 · outOfTolerance 130 |
| waterbomb-base | G2 analyze, G4 maekawa | G2 analyze: checked 1 · pass 0 · fail 1 (0.0%) ｜ G4 maekawa: checked 1 · outOfTolerance 1 |

## 逐文件

| 文件 | V/E/F | kawasaki | maekawa | solve-mv | layer-order | pipeline |
|---|---|---|---|---|---|---|
| airplane | 20/29/22 | 0/0 | 0/1 | ok | folded-state:vf-undefined | PASS |
| bird-base | 12/20/16 | 4/4 | 4/4 | ok | presolve:assign-error | FAIL |
| bistable-curved | 17/16/11 | 0/0 | 0/0 | infeasible-vertices:23 | ok | PASS |
| boat-base | 14/19/14 | 4/4 | 6/6 | infeasible-vertices:2 | ok | PASS |
| cranes | 74/88/60 | 4/5 | 5/5 | infeasible-vertices:92 | folded-state:vf-undefined | PASS |
| flapping-bird | 23/32/27 | 7/7 | 7/7 | infeasible-vertices:16 | constraints:Cannot read properties of undefined (reading '1') | FAIL |
| flat-crane | 64/133/118 | 42/42 | 42/42 | infeasible-vertices:47 | presolve:assign-error | PASS |
| flower-tower | 419/576/563 | 137/151 | 153/153 | infeasible-vertices:428 | folded-state:vf-undefined | PASS |
| frog-base | 29/44/33 | 8/9 | 12/13 | infeasible-vertices:9 | folded-state:vf-undefined | FAIL |
| huffman-extruded | 522/405/264 | 0/0 | 0/112 | infeasible-vertices:350 | folded-state:vf-undefined | PASS |
| hypar | 97/282/244 | 44/44 | 44/44 | infeasible-vertices:2 | folded-state:vf-undefined | PASS |
| kirigami-triangle | 291/846/564 | 0/0 | 0/148 | infeasible-vertices:139 | folded-state:vf-undefined | FAIL |
| lang-cardinal | 252/243/155 | 4/10 | 12/16 | infeasible-vertices:295 | folded-state:vf-undefined | PASS |
| lang-honeycomb | 821/1320/985 | 322/340 | 304/502 | infeasible-vertices:865 | folded-state:vf-undefined | PASS |
| lang-orchid | 330/234/115 | 0/4 | 10/17 | infeasible-vertices:325 | folded-state:vf-undefined | PASS |
| leafy-opus | 402/418/375 | 17/20 | 13/36 | infeasible-vertices:374 | folded-state:vf-undefined | PASS |
| miura-ori | 182/315/232 | 132/132 | 132/132 | infeasible-vertices:69 | folded-state:vf-undefined | PASS |
| polygami-cross | 144/278/266 | 64/96 | 96/100 | infeasible-vertices:36 | constraints:Cannot read properties of undefined (reading '2') | PASS |
| popup-simple | 97/111/92 | 0/0 | 0/0 | ok | presolve:assign-error | PASS |
| rotating-star | 163/168/100 | 0/3 | 3/4 | infeasible-vertices:149 | folded-state:vf-undefined | PASS |
| shell14 | 1155/2254/1446 | 0/0 | 0/0 | infeasible-vertices:1286 | folded-state:vf-undefined | PASS |
| square-base | 8/7/5 | 0/0 | 0/0 | ok | ok | PASS |
| square-twist | 16/24/19 | 4/4 | 4/4 | infeasible-vertices:3 | ok | PASS |
| waterbomb-base | 8/8/4 | 0/0 | 0/0 | ok | presolve:assign-error | FAIL |
| waterbomb | 171/183/141 | 16/16 | 19/37 | infeasible-vertices:280 | folded-state:vf-undefined | PASS |

## 怎么用（对比）

```bash
node scripts/official-baseline.js --compare benchmarks/official-25-baseline.json
```

会打印各指标的前后差值、变化了的文件与 pipeline 结论变化。

## 历史：v2.152.0 的基线（faces 规范化之前）

| 指标 | v2.152.0（规范前） | v2.153.0（规范后） |
|---|---|---|
| 主项目转换器 | 25/25 | 25/25 |
| G2 analyze | 23/25 | 20/25 |
| G3 kawasaki | 24/25 | 23/25 |
| G4 maekawa | 23/25 | 20/25 |
| validate | 25/25 | 25/25 |
| G5 faces | 0/25 | 25/25 |
| G5b overlap | 7/25 | 24/25 |
| layer-order ok | 0/25（全 face-edge-missing） | 3/25 |
| **pipeline PASS** | **0/25** | **19/25** |

> 修复：`src/utils/normalize-faces.js`（pipeline / layer-order 读入时，faces 不一致 → splitCrossings → splitEdgesAtVertices → extractPlanarFaces 重建面）。

## 已知缺口（基线里读出来的）

- `origami import`：25/25（v2.154.0，通用 SVG 解析：<line>/<polyline>/<polygon>/<rect>/<path> + CSS class 颜色）
- 剩余 5 个 pipeline FAIL：全是 kawasaki/maekawa 几何违例（bird-base · flapping-bird · frog-base · kirigami-triangle · waterbomb-base）
  （v2.170.0 前还有 flower-tower 的 G5b 17 处「重叠」= 浮点噪声，已消）
- layer-order 仍 21/25 失败：folded-state:vf-undefined ×15 · presolve:assign-error ×4 · constraints:Cannot read properties of unde ×2
- Step 3 诊断：剩余 6 FAIL 里 2 个是 M/V 赋值（bird-base · waterbomb-base → `pipeline --auto-solve` 后 PASS）；4 个是几何级 Kawasaki 违例（flapping-bird 6 顶点 · frog-base 1 · flower-tower 73 · kirigami-triangle 130 顶点全 Maekawa 违例）
- 已修（v2.157.0）：square-twist `--auto-solve` 的 G5c cyclic → autoSolve 在把 FO 交给门之前先过 `analyzeFaceOrders`；不自洽就按「没拿到 FO」记（autoSolve.faceOrders.ok=false, stage=validate）→ pipeline 回到 PASS，auto-solve PASS 20→21/25
- 4 个几何级 FAIL（flapping-bird · frog-base · flower-tower · kirigami-triangle）的结论：违例顶点全部是 normalize 拆交点新建的顶点（官方 FOLD 无这些顶点，如 flappingBird 官方 23V/32E，Kawasaki 7/7 过）；对比测过「只做 T-split 不拆交点」→ 只有 10/25 OK（vs 拆交点 19/25）→ 维持拆交点，记为数据/规范化取舍，不软化判据


## 确定性 / 稳定性（Step 4）

```bash
node scripts/official-baseline.js --twice
```

同一基线连跑两次，去掉 `generatedAt` 与临时路径后逐字段比对。

实测（2026-12-26）：**DETERMINISM OK — 两次基线除 generatedAt / 临时路径外完全一致（25 rows）**

## layer-order 失败根因（2026-12-26 调查）

现状：`layer-order` **4/25** ok；加 `--search`（换 M/V 赋值重试）→ **6/25**（救回 bird-base tried=11 · waterbomb-base tried=1）。

| 类 | 数量 | 根因 / 实测 |
|---|---:|---|
| `vf-undefined` | 15 | faces 未覆盖全部顶点（多为 deg-1 悬挂点，如 cranes 22 个未覆盖 / 19 deg-1）→ rebuildFaces 只救 1 个；迭代 rebuild 可把覆盖降到 0，但会撞下一道墙（cell:precision-error / presolve assign-error / constraints）|
| `presolve:assign-error` | 4 | DEFOX `taco-tortilla` 冲突（flat-crane: `faces:[49,48,64] conflict:[6,9,42]`）—— Kawasaki 42/42 · Maekawa 42/42 都过，但 DEFOX 的额外层序约束仍不满足 |
| `constraints` 崩 | 2 | `add_constraint` 里 `BI.get(pair)` 为 undefined → 读 `undefined[type]` 抛错（flapping-bird / polygami-cross）；临时跳过 → 变 presolve assign-error（不解决）|

其他试过：`dedupeVertices`（eps 1e-3 / 1e-2 / 0.05 / 0.1）+ rebuild → 仍是这三类之一（cranes eps 0.01 → presolve assign-error）；
DEFOX 的 constraints 阶段错误对象里带 `stack` 字段（前 6 行）便于以后定位

### cell:precision-error 调查（2026-12-26，A 选项）

对象：cranes（iter2 rebuild 后）· lang-cardinal（iter3 后）等。

- 给 `X.L_eps_2_V_EV_EL` 打日志（cranes iter2）：从 eps 1.9e-5 一路降到 1.1e-12，**每一次都 V=0**
  → 不是 eps 选得不对，而是 `L_eps_2_V_EV_EL` 末尾 `if (T.length != 0) return [[],[],[]]`（线段扫描有残留）
- 不是「微小边」：cranes iter2 有 5 条 <1e-3 的边（min 1.49e-4），按 minLen 0.001/0.01/0.05/0.2 丢边
  → 0.001 仍 precision-error，更大的阈值退回到 vf-undefined；`dedupeVertices` eps 1e-3..0.1 亦无效
- 不是「非相邻共线重叠」：复算 classifySegmentPair → 非相邻 collinear-overlap = **0**
  （56 个 collinear-overlap 全是共享端点的相邻共线边 —— 直线被细分，属正常）
- 结论：**根因未定**（在 DEFOX `L_eps_2_V_EV_EL` 的扫描残留里）；下一步需在 T 树上打日志看残留的是哪条线

### T 树残留（precision-error 续，2026-12-26）

给 DEFOX 的 `L_eps_2_V_EV_EL` 加了诊断（env `DEFOX_DEBUG_T=1` 时，在 `T.length != 0` 分支把 T 里残留的
段倒出来：`{si, ep:[vi, null], SA, SL, v0}`）。cranes iter2 实测：**残留几十段**（10 / 31 / 23 / 5 / 36 …），都是
`ep:[vi, null]`（插入了但没被端点关闭的段）。

看坐标：残留顶点成簇，彼此距离 ~**1e-3**（例：`829.447017` 与 `829.447708`），角度差 ~1e-5 —— 就是
normalize 拆交点时产生的「近重复顶点 + 极窄 sliver」。DEFOX 的扫描在 eps 3.7e-5（= d/4，d=min line length 1.49e-4）
下关不掉这些 sliver → 残留 → `precision-error`。

- 已试：dedupeVertices（eps 1e-3 / 1e-2 / 0.05 / 0.1）+ rebuild → 换一个错误（presolve assign-error / vf-undefined）
- 未解：要解决得在 normalize 阶段把「交点落在近邻顶点」的情况合并/吸附（或干脆不拆这种交点）—— 属于几何规范化策略变更

### 近邻顶点吸附实验（2026-12-26，未成功）

按「T 树残留 = 近重复顶点 sliver」的线索试了 snap 合并：

流程 A（normalize → snap(eps) → extractPlanarFaces → computeFaceOrders）：
cranes / lang-cardinal 所有 eps（1e-3 / 3e-3 / 1e-2 / 3e-2 / 0.1）都变成 `folded-state:vf-undefined`（合并后顶点没被面覆盖）。

流程 B（normalize → snap(eps) → rebuildFaces ×3 → computeFaceOrders）：

| 文件 | eps 1e-3 | 3e-3 | 1e-2 | 3e-2 | 0.1 |
|---|---|---|---|---|---|
| cranes | cell:precision-error | 同 | 同 | 同 | 同 |
| lang-cardinal | precision-error | 同 | constraints 崩 | precision-error | precision-error |
| miura-ori | constraints 崩 | 同 | 同 | 同 | 同 |
| flower-tower | constraints 崩 | 同 | 同 | 同 | 同 |

结论：单纯 snap 不解决（cranes 所有 eps 仍 precision-error）——
snap 之后 rebuildFaces 会重新 T-split，又造出近邻点；下一步要改的是「拆交点时跳过/吸附落在近邻顶点的交点」而不是事后 snap。

## 扩展到官方 77 / 84 例（v2.164.0）

`scripts/official-baseline.js --corpus <dir>` 现在接受嵌套目录的任意官方 SVG 集：
- 77 例：`~/文档/Unbuntu_system/goods/origami-examples`（站点的 77 个 SVG 副本）→ `benchmarks/official-77-baseline.json`
- 84 例：`~/.origami/simulator/assets`（OrigamiSimulator 仓库 assets 的 84 个 SVG，含 `doc/`）→ `benchmarks/official-84-baseline.json`

| 指标 | 25 例（origami_svgs，基线 A） | **77 例** | **84 例** |
|---|---:|---:|---:|
| CLI import | 25/25 | 77/77 | 84/84 |
| 主项目转换器 | 25/25 | 77/77 | 84/84 |
| validate | 25/25 | 77/77 | 84/84 |
| kawasaki 合计通过 | 809/891 | 7913/9307（22 文件全过） | 8823/10562（21 文件全过） |
| maekawa 合计通过 | 866/1383 | 10201/11651（19 文件全过） | 11506/13231（21 文件全过） |
| solve-mv feasible | 6/25 | 15/77 | 14/84 |
| layer-order ok | 4/25 | 11/77 | 11/84 |
| layer-order --search ok | 6/25 | 14/77 | 13/84 |
| **pipeline PASS** | 20/25 | 70/77 | 76/84 |
| pipeline --auto-solve PASS | 23/25 | 73/77 | 79/84 |

77 例 FAIL（7）：Bases/birdBase · Bases/frogBase · Bases/waterbombBase · Kirigami/auxetic_triangle ·
Origami/flappingBird · Tessellations/langWedgeDoubleFaced · Tessellations/reschBarbell
（v2.174.0：`Curved/Treble_Clef` · `Curved/wavy_pleats` 已 PASS —— curved 1D 无闭合面 → G5 faces N/A；deliver 静态帧）
（v2.173.0：`Curved/Crossing_curves` 已 PASS —— 那 1 处「重叠」是 nested 面孔洞，不是 overlap）
（v2.170.0：`Tessellations/FTpoly7` 已 PASS —— 原来 17 处「重叠」是浮点噪声）

**v2.174.0 后 84 例 FAIL（8）** = 77 例那 7 个 + `doc/hinges`（G2/G3 FAIL）。
84 例 vs 77 例（不是包含关系）：assets 独有 10 个（`doc/` 6 · `needsCollisions/` 2 · `Tessellations/` 2）· goods 独有 3 个（`miura_v3` · `test_bird_base_v5` · `test_miura_v5`）→ 交集 74。84 比 77 多出 `doc/hinges`（G2/G3 FAIL）一个 FAIL（`doc/cuts` v2.170.0 后 PASS）。

### 拆交点近邻顶点阈值实验（v2.165.0，未成功）

实现：`splitCreasesAtCrossings(foldData, { nearVertexTolerance })`（`normalizeFaces(foldData, options)` 透传）。
交点落在已有顶点（原顶点 + 已新建）该距离内 → 直接用那个顶点，不新建。默认 0（行为不变）。

cranes 实测（55 crossings，交点距最近顶点 1.49e-4 … 1.44e-3）：

| tol | 结果（normalize → rebuild×4） |
|---|---|
| 0（=现状） | vf-undefined（不进 rebuild 时）/ precision-error（rebuild 后） |
| 1e-3 · 2e-3 | cell:precision-error |
| 5e-3 | cell:Cannot read properties of undefined |
| 1e-2 | folded-state:vf-undefined |
| 3e-2 | presolve:assign-error |

另查 77/84 里 precision-error 的 5(+1) 个文件（Polygami/polygami · Squaremaze/cross · helloworld ·
origamisimulator · Tessellations/reschBarbell · needsCollisions/byu solar driven）：**crossings = 0**，
normalize 只是重算面（tSplits 0）→ **与拆交点无关**（另一条路径）；也没有 non-adjacent collinear-overlap。

结论：near-vertex 阈值没有解决问题；precision-error 至少两条路径：
① cranes 型（拆交点 sliver）· ② grid 型（无 crossings，extractPlanarFaces 重算面后仍残留）。

### precision-error 第二条路径（crossings=0，2026-12-26 调查）

对象：Polygami/polygami（2056V / 4134E / 3901F → normalize 后 2079F）。

- 无 crossings（0）· tSplits 0 → normalize 只是 extractPlanarFaces 重算面；重算后仍 `cell:precision-error`
- 无微小边（minEdge 3.53）· 无重复坐标 · 面内无共线连续顶点 · 无 non-adjacent collinear-overlap
- 打 `DEFOX_DEBUG_T=1` 日志：T 残留 **47 / 38 / 18 / 28 / 29 / 108 / 152 / 238 / 301 / … / 0** 段（很多），全 `ep:[vi,null]`
- 残段 v0 坐标仍是 **~1e-3 近重复簇**（例 `271.7650146484375` vs `271.76597595214844`；
  `275.2970275878906` vs `275.29705810546875`）→ 同源 sliver，只是来源不是拆交点
  （转换器 `round(x,2)` 把近邻坐标分成了两个顶点: 271.765 → 271.76 · 271.76598 → 271.77）
- 结论：两条路径**同源** —— DEFOX 的 arrangement 对 ~1e-3 的 sliver 敏感；
  要修得在「转换器/规范化」阶段做坐标量化（或合并近邻），不是 DEFOX 侧

### 坐标量化（round 2 位）实验（v2.167.0，未成功）

在 normalize 后加一步 `quantizeVertices(decimals)`：坐标 round 到 N 位小数 → 同 key 合并顶点 → 重映射边 → rebuildFaces → computeFaceOrders。

| 文件 | decimals 2 | decimals 1 |
|---|---|---|
| cranes（25） | V 129→89 · vf-undefined | V 70 · presolve:assign-error |
| polygami（77） | V 2056（没变）· precision-error | V 2056 · constraints 崩 |
| cross（77） | V 484 · constraints 崩 | V 484 · precision-error |

注：polygami 的输入顶点本来就是转换器 round(2 位) 的产物，再量化不改变任何东西（V 仍 2056）——
前面看到的 1e-3 近邻坐标（271.7650146484375 vs 271.76597595214844）是 DEFOX 扫描过程里
**交点被算出后 push 进 V 的点**，不是输入顶点 → 事后对输入做量化管不到它们。
→ 量化这条路也不通；下一步只能从 DEFOX 的 arrangement（`L_eps_2_V_EV_EL`）本身想办法。

## v2.170.0：G5b 相对重叠阈值（flower-tower / FTpoly7 / doc/cuts 修好）

- 现象：flower-tower（25）· Tessellations/FTpoly7（77）· doc/cuts（84）G5b 报 17/17/1 处重叠；
  Crossing_curves（77）报 1 处重叠
- 诊断：
  - flower-tower / FTpoly7：17 处重叠面积 1.4e-9…7.5e-9，**面面积 ~1e6** → 相对比例 1.7e-15…2.7e-12
    → 纯浮点噪声（之前只看绝对阈值 minOverlapArea=1e-9，刚好放过）
  - Crossing_curves：1 处重叠 area 5509 = 较小面的 **100%**（小面整个落在另一面里）→ 真重叠，仍 FAIL
- 修：`detectFaceOverlaps` 加 **相对阈值** `relativeOverlapEpsilon`（默认 1e-10）：
  只有 `overlapArea > 1e-9` **且** `overlapArea / min(faceAreaA, faceAreaB) > 1e-10` 才算重叠
  （噪声实测最大 2.65e-12 → 1e-10 留 ~38 倍余量；真重叠 1e-3 或 1.0 远大于它）
- 结果：pipeline PASS 25例 19→20 · 77例 66→67 · 84例 71→73；auto-solve 21→22 / 67→68 / 72→74

## v2.171.0：奇数度广义 Maekawa（solve-mv 支持奇数价顶点）

- 问题：`boxpleat/assignment.js` 的 `enumerateVertexPatterns` 对奇数度顶点直接判
  `odd-degree-maekawa-unsatisfiable` → `solve-mv` 对这些顶点一律标 infeasible
  （kirigami-triangle 有 139 个奇数度顶点 → solve-mv infeasible:139 → 全图 maekawa 0/130 过）
- 但 FoldAnalyzer 的 `analyzeMaekawa` 对奇数价用的就是广义 Maekawa |M−V|=1（kawasaki test 已锁）→ 两边口径不一致
- 修：`enumerateVertexPatterns` 奇数度改为 targets = (d+1)/2、（d−1)/2（Kawasaki 只在偶数度查）；
  self-check 也改成奇数度期望 |M−V|=1
- 结果：kirigami-triangle solve-mv **feasible: true**（maekawa 270 checked 0 violation，kawasaki 131 checked 0 violation）
  · `pipeline --auto-solve` PASS
- 基线：solve-mv feasible 25例 5→6 · 77例 14→15 · 84例 13→14；
  auto-solve PASS 22→23 / 68→69 / 74→75（pipeline 默认 PASS 不变 20/67/73）
- ⚠️ 副作用：`layer-order --search` 变慢（奇数度顶点现在有 patterns → 搜索空间变大）——
  77 例基线整跑从 ~10 min 变 ~42 min（2516s）

## v2.172.0：layer-order 默认 --limit=1 + --search 时间预算

- 现象：77 例基线整跑 2516s（当时误记为「奇数度 Maekawa 的副作用」）；实测定位：
  `layer-order` 自己在某些大图上卡死——honeycombKiri 单跑 >260s（`computeFaceOrders` 默认 `limit=Infinity` = 枚举全部解）
  · `layer-order --search` 在 polygami 上 130s 超时（limitSolutions=200 × 每个解都调 computeFaceOrders）
- 修：
  1. `layer-order` 默认 `--limit 1`（只要首解）；`pipeline --auto-solve` / `global-flatfold` 的 `computeFaceOrders` 也都传 `limit:1`
     → honeycombKiri `layer-order` 260s+ → **8.8s**（`limit=1` 结果 ok，37950 条 faceOrders）
  2. `findFlatFoldableAssignment` 加 `timeLimitMs`（0=不限）；`layer-order --search` 默认 **30s** 预算（新选项 `--search-time <sec>`）；
     `pipeline --search` 也传 30s → 超时返回 `reason:'time-limit'`（`inconclusive:true`）而不是无限跑
- 效果：77 例基线 **2516s → 1189s**（19.8min）；84 例 1492s；25 例 411s
- 结果变化（顺带）：auto-solve PASS 77 例 69→**70** · 84 例 75→**76**（`limit:1` 让一些 DEFOX 解能算出来）
- 更正：上一版把「--search 变慢」归因于奇数度 Maekawa 修（v2.171.0）——**归因错了**，实为 `limit=Infinity` + 无时间预算（与奇数度无关）

## v2.173.0：nested 面（face-with-hole）不算 overlap —— Crossing_curves 通过

- 现象：`Curved/Crossing_curves`（77/84）G5b 报 1 处重叠：面 46（4 顶点方块，area 5509）**整个落在**面 27（35 顶点，area 29335）里
- 诊断：该图有 2 个连通分量（主 176 顶点 + 孤立 4 顶点方块，来自 SVG 里一个红色旋转 rect）→
  `extractPlanarFaces` 只产简单多边形（无「面内打洞」表示）→ 大面把小块区域盖住 → 双算
- 修：`detectFaceOverlaps` 把「交集面积 ≈ 较小面面积（≥99.9999%）且两面面积差 >1%」（= 完全包含）归到 `nested`，
  **不算 overlap**；`overlaps` 语义不变（完全重合的两个面仍算 overlap —— 面积一样，不满足 >1% 条件）
  · G5b gate detail：`0 overlaps · all faces non-intersecting · nested 1 (face-with-hole; 不算 overlap)`
- 结果：`Curved/Crossing_curves` pipeline FAIL → **PASS**；77 例 67→**68** · 84 例 73→**74**；
  auto-solve 70→71 / 76→77

## v2.174.0：curved 1D（无闭合面）→ G5 faces N/A + deliver 静态帧

- 对象：`Curved/Treble_Clef`（241V/241E，全 deg2 · 1 个 deg4）· `Curved/wavy_pleats`（74V/74E）—— 曲线折痕采样出的 1D 折线，
  `extractPlanarFaces` 给 0 个面 → G5 faces 失败 + G6 deliver 抛 `Cannot simulate: FOLD has no faces_vertices`
- 修：
  1. `pipeline` G5 faces：`curved && facesCount === 0` → **N/A**（与 G2–G4 的 curved N/A 同一口径）；detail `N/A (curved: 无闭合面 · faces 0)`
  2. `deliver` 的 `makeFrameFn`：`faces_vertices` 空 → 返回「静态帧」（每帧同一张平面图，不做折叠模拟）→ animation/steps/preview 照出
- 结果：两个文件 pipeline FAIL → **PASS**；77 例 68→**70** · 84 例 74→**76**；auto-solve 71→73 / 77→79

## P1/P2 二次尝试（v2.177.0，无果）

| 尝试 | 对象 | 结果 |
|---|---|---|
| `side=false` 走另一面 | polygami · Squaremaze/cross | 仍 `cell:precision-error` |
| 全 eps 扫描（i=3..40）| polygami | 每个 eps 的 arrangement 都 V=0 |
| 抖动 Vf（±1e-12 … ±1e-4）| polygami | P 仍 0 |
| rebuildFaces → solve-mv → computeFaceOrders | 15 个 vf-undefined 文件 | 没有新的 ok（换到另一类错） |
| presolve assign-error → solve-mv → 重试 | bird-base · flat-crane · popup-simple · waterbomb-base | 只有 waterbomb-base OK（--search 本来就能救）|

结论：P1（precision-error）与 P2（layer-order 剩余）在这一轮没有可推进的入口；
记录的失败路径到此为止：若还想动，只剩改 vendored `L_eps_2_V_EV_EL` 的 arrangement 本身（高风险），
或改变 `pipeline` 的 gate 语义（如 G2–G4 失败时自动回退 solve-mv）—— 需要 rayna 裁定。
