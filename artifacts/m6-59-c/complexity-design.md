# M6-59-C · 复杂度与稀疏化设计（transitivity / oracle / validation）

> 设计评审；不修改生产代码。下文数字来自 M6-59-A/B 汇总（已验证数据）；预算/阈值是**设计建议（未实测校准）**。

## 1. 已知规模（已验证）

33 个 CF-reachable 例（`M6-59-A/B`）：
- cells 68,049；BF(`EF_SP_SE_CP_CF_2_BF`) 161,220；ExF 约束 223,385；ExE 约束 42,536；双 cell segment 136,099。
- **transitivity 原始三元组 19,406,122**；变量 161,220（160,960 个变量至少有一个三元组）。
- 集中度：
  | 样本 | 原始三元组 | 说明 |
  |---|---:|---|
  | `Kirigami_honeycombKiri` | **10,398,300** | 1 个 cell 含 276 面 → BF 37,950；每变量 274 个 f3 → 10.4M；ExF=0 |
  | `Origami_hypar` | 2,352,105 | |
  | `Tessellations_miura-ori` | 1,719,684 | |
  | `Tessellations_FTpoly7` | 1,203,421 | |
  | `Origami_6ptHypar-anti` | 1,100,233 | |
  | `Tessellations_miura_sharpangle` | 1,005,366 | |
  | `Origami_Moosers...` | 742,722 | |
  | 其他 26 例合计 | ~0.8M | |
- 估算（未实测）：若把 19.4M 三元组物化成裸数组（3×4B）约 230MB；JS 对象/嵌套数组可能 GB 级。**结论：禁止一次性物化。**

## 2. 约束：transitivity 的 lazy 设计

现有实现已经走按需路径（优点）：
- `unpack_cons`（`solver.js:118-121`）在 `type==transitivity` 时调用 `FC_CF_CC_Bf_2_Bt3`（`conversion.js:768-793`），只对**当前正在传播/分组的变量** `[f1,f2]` 生成 f3，并用 `CC`（`FC_BF_BI_BT_2_CC`, `729-766`）剪枝。
- 设计保留此"**按变量懒展开**"，并补充：
  1. **稀疏索引**：`FC[f]` 存为排序数组 + 可选 bitset（cells 总数 68,049 时 bitset 8.5KB/面；按样本取短数组更省）。`FC[f1]∩FC[f2]` 用双指针或 bitset AND；`CF[c]` 同法。
  2. **cache**：以 `(f1,f2,CF_version,CC_version)` 为 key 缓存 `FC_CF_CC_Bf_2_Bt3` 的结果（数组/Set）；CF 或 CC 改变时 `CF_version++` 失效。
  3. **增量传播**：只对 BA 新赋值变量触发的约束邻域展开（现有 `propagate` 已 BFS 传播）；transitivity 展开结果挂到变量缓存，不重复计算；`get_components` 只对访问到的变量展开。
  4. **上限与降级（建议参数，需校准）**：
     - `maxTriplesPerVariable`（如默认 4,096；honeycombKiri 的 274 在合理范围，但如果 CF card 上千需设保护）；
     - `maxLazyExpansionsPerRun`（如 2e6）与 `maxCacheEntries`（如 2e6）；
     - 达上限时**不静默截断**：写入 `complexity_exceeded` 诊断，明确该变量/约束不完整（供上层选择放弃或分块），不要返回错误解。
     - 设计上不预先强制这些数字；先用基准测量后定。
  5. **保留 CC 剪枝**：`CC`（taco-tortilla 连通分量）与 transitivity 的结果过滤逻辑直接复用；验证其对 `honeycombKiri` 这种超密 cell 是否显著（该例 taco-tortilla 0 → CC 剪枝为 0，transitivity 不减少 → 需 `maxTriplesPerVariable`/按需展开保护）。
  6. **按需验证几何前提**：对 transitivity 三元组若要到 geometric oracle 验证三对 FaceRelation，必须 lazy per visited triple，不能预扫 19.4M；如成本高，可先保持 cell-triple + 记录 `oracle_validated:false` 作为过渡状态（未验证假设标注）。

复杂度上界（设计）：`O(Σ_{visited vars} |FC[f1]∩FC[f2]| × |⋃CF[c]|)`，而非全局 `O(F^3)`；命中缓存后 O(1) 取用。

## 3. BF / Geometry Oracle 的候选与判定成本

- 33 例 BF/CF2 候选总计数约 161k；但更一般的样本（如 shell14 1326 面、FTpoly7 11157 cells）若不借助空间索引，全量 `F²` 可能达百万级（shell14 878k pair，FTpoly7 47.6k pair；其它最大案例 4k+ 面需估算）。
- 设计：
  1. **candidate generation**：bbox 空间网格（cell size ≈ scale/64~scale/128）或 R-tree；只对 bbox 相交 pair 调 oracle；缓存 `(faceA, faceB)` 结果；每条 pair 回填 provenance。
  2. **exact-first**：凸-凸 O(n+m)；非凸先三角化（一次性缓存三角形）；非简单面直接标 `ambiguous` 不进入面积裁剪（避免最贵且不可靠路径）。
  3. **预算**：记录 `oracle_calls`, `cache_hits`, `ambiguous_count`, `exact_count`；对单例设置软上限并在超出时报告（不静默降级）。
  4. 预期成本：33 例候选 ~161k 次 oracle 调用；单次凸裁剪 ~微秒级；非凸三角剖分只对少数面。**估算，未基准**。

## 4. CF / FC 校验成本

- 现在 68,049 cells + 161k BF 候选；若对每个 `(cell,face)` 做 oracle 会昂贵（cells×card）；建议：
  1. **R1/R2**（CF↔FC 互反、无 undefined）：O(Σ|CF|)，低成本，必须全量。
  2. **R5 对偶一致性**：O(dual segments=136,099)，低成本，全量 + 归因字段（self-intersect/sliver/SE_len>1/...）。
  3. **R3**（CF 项几何对齐）和 **R4**（几何 true pair 覆盖）：先做**候选级**：只对 BF/quarantine candidates 与 CF 声称的 pair 做 oracle/采样校验；不要在 68k cells 全量做精确多边形裁剪（成本高、非必要）。对 anomalous cells（sliver/路径依赖）优先复核。
  4. 全量点覆盖校验（B2 的 `cell_covers_point_but_CF_misses_one_face` 方法）：只对 geometry-true candidate pair 做，采样点数固定低（16），成本可控。
- 预期成本：33 例 ~161k candidate pair oracle + 136k dual checks，可接受（**估算，需基准**）。

## 5. 内存与输出

- 不把 19.4M 三元组写入 artifact；只写聚合 + 抽样/逐变量按需 trace。
- provenance cache 上限用 LRU（例如 1e5–1e6 条），超限落盘/重算。
- `BF/BI` 备用 legacy 对照集合（BF_BFS/BF_CF2）可在诊断模式保留两份 Set（161k 级，内存可控）；生产设计只保留一个 BF + quarantine。

## 6. 验收/基准建议（后续实现的判据）
1. `honeycombKiri`：不物化 > 10.4M 三元组；lazy 展开在 `get_components/solve` 中只覆盖实际访问变量；内存/时间可测量并低于现基线（需 M6-60 基准）。
2. 33 例：`exact/oracle` 调用计数、ambiguous 比例、候选召回（B1 8 对 + FTpoly7 15285 true pair 等）可复算；lazy transitivity 的 cache 命中率、峰值内存与 `maxTriples` 触发计数输出。
3. 所有上限触发必须出现在报告/诊断里，不允许静默截断。
