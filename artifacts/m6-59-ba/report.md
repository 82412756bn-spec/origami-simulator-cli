# M6-59-BA — Source Constraint Semantics & Left/Right Grouping Audit

**最终结论（并存）：**

- `PRODUCTION_SWEEP_USES_INFINITE_SUPPORT_LINES`
- `SL_IS_OVERLAPPING_LINE_BUNDLE_NOT_INDEPENDENT_CONSTRAINTS`
- `FINITE_SEGMENT_NOT_EVENT_PREDICATE_AZ_DIAGNOSTIC_ONLY`
- `NO_PRODUCTION_FIX_APPROVED`

## BA1 — 生产源码语义

生产文件：`src/solver/defox/conversion.js`（commit `1b1dd328c7720790f50d4b4b08f946920e0d7dd6`，sha256 `aa005fa9ec0d8bd777b6405f7bb1d106276fb4ae432a8da8e35be8518ffc9085`）

关键源码锚点：

- **line 56-76**：`L[li]` 有限端点用于 seed Q 与 `LV[li]`；线方向/角度/距离存 `LU/LA/LD`；`VL[vi]` 记录从顶点 vi 开始的线
- **line 84**：`const SL = [[]]; // lines overlapping segment`
  → SL 明确是“重叠于 segment 的线 bundle”，不是独立约束列表
- **line 88-97**：`seg_comp` 在 near curr + 前端点 on_line + angle tie-break 下将 segment 视为相等
- **line 116-155**：有限端点 `LV[li][1]` 控制线是否越过顶点继续传播；这是 propagation/termination bookkeeping
- **line 142-143 / 169-174**：`SL[s0].push(ll)`、`SL[sj].push(li)`：多 line ID 被合并进同一 active segment 的 SL bundle
- **line 179-201**：相邻 segment pair 用 `line_intersect(V[vl], V[vl]+SCALE*SU[l], V[vr], V[vr]+SCALE*SU[r])` 求支撑线交点
  - 只检查 `point_comp(x,v)==0` 与 behind 条件
  - **没有**检查 x 是否在原始有限 `L[li]` 内
  - **没有**遍历 SL[l]/SL[r] 做有限线段 membership 检查

结论：production candidate 的几何域是**两条相邻 active segment 的无限支撑线**，不是原始有限线段内部。有限端点只通过 `LV[li][1]` 影响 line propagation，不构成候选点 membership 谓词。

## BA2 — Left/Right 分组与 SL 语义

left_line_ids / right_line_ids 来自 source context 中两个相邻 active segment 的 `SL[l]` / `SL[r]`。

- 同侧多 ID 是共线重叠线的 bundle / 替代来源
- 不是“必须同时满足的独立约束”
- 8 个 multi-line 事件全部是 left `[78]` / right `[77,76]`：
  - per-side union 下 8/8 为 BOTH
  - all-line strict 下 8/8 为 NEITHER（因为额外 collinear line 76 不包含点，而 77 包含）
- 因此 **all-line strict 是过度约束**；per-side union 更接近诊断，但也不是 production predicate。

## BA3 — AZ 结果重解释

| 问题 | 答案 |
|---|---:|
| 生成基于无限支撑线 | **是** |
| candidate 创建时强制 finite-segment membership | **否** |
| left/right line id 列表是独立约束 | **否** |
| 同侧多 ID 是 overlapping bundles | **是** |
| production 要求 per-side union finite containment | **否** |
| per-side union 比 all-line strict 更接近 | **是** |
| 22 个 AZ NEITHER 自动是 production violation | **否** |
| 11 个 AZ SURVIVOR_ONLY 证明 survivor priority | **否** |

- 22 NEITHER：exact x 在有限 source segment 的支撑线延长线上；production `line_intersect` 明确允许支撑线交点，不能仅凭 finite segment 不符合判为生产错误
- 11 SURVIVOR_ONLY：survivor 在有限端点、exact x/z 端点外；这是 finite-segment 诊断边界，不是 production candidate predicate，也不能据此提升 survivor 优先规则
- Z_ONLY = 0

## BA4 — 边界

已证明：
- production 使用 support lines 生成 intersection candidate
- SL 是 overlapping line bundle，不是独立约束
- finite endpoints 用于 propagation/termination，不是 candidate predicate
- AZ finite-segment per-side/all-line 都是诊断口径，不是 production constraint violation

未证明：
- survivor/z 语义 winner
- endpoint/extension 策略
- canonical/topology identity 政策
- 生产修复

status：

`PRODUCTION_SWEEP_SUPPORT_LINE_SEMANTICS_SL_BUNDLES_NOT_INDEPENDENT_CONSTRAINTS_FINITE_SEGMENT_NOT_EVENT_PREDICATE_NO_PRODUCTION_FIX_APPROVED`

## BA6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AZ 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 14/14

**BA 不批准生产接入或生产修复设计。**
