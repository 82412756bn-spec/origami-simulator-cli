# M6-59-BR — Sweep-Context Exact-X Reconstruction & Adapter Contract Closure

**最终结论：**

- `SWEEP_CONTEXT_EXACT_X_RECONSTRUCTED_86_OF_86`
- `EXACT_X_NO_GAPS`
- `C4_FIXTURE_ONLY_INPUT_CONTRACT_CLOSED`
- `NO_PRODUCTION_FIX_APPROVED`

## BR1/BR2 — 完整 Sweep Context 重建

独立运行 production-equivalent sweep replay，在目标 seq 捕获：

- support_1：anchor = sweep V[vl]、direction = SU[l]、angle SA[l]、distance SD[l]
- support_2：anchor = V[vr]、direction = SU[r]、angle SA[r]、distance SD[r]
- SCALE、left/right line ids、segment vertices

从 support_1/support_2/scale 独立重建 exact-x：

| 指标 | 结果 |
|---|---:|
| target contexts | **86** |
| reconstructed exact_x | **86/86** |
| unresolved gaps | **0** |
| 与 AY source_exact_x 精确匹配 | **86/86** |
| max reconstructed vs AY distance | **0** |
| 与 BP fixture source_exact_x 匹配 | **86/86** |
| left line ids 匹配 | **86/86** |
| right line ids 匹配 | **86/86** |

BQ 的 raw-L line pair 不可复现问题得到解释：

- BQ 使用原始 L 端点弦线求交
- 实际 sweep support line 是 **经过当前 sweep vertex 的 V/SU/SA/SD 支撑线 + SCALE 延伸**
- 两者不是同一计算对象；在完整 sweep context 下 exact-x 可以 86/86 独立重建，不需要 AY/BP 标签补齐

## BR4 — C4 Adapter Input Contract Closure

C4 显式声明输入：

- `survivor_coord`
- `z_coord`
- `source_exact_x`

禁止输入：

- AY3 `survivor_closer_to_exact_x` / `z_closer_to_exact_x`
- winner / correct / approved

fixture-only adapter 规则：

- 比较 survivor/z 到 source_exact_x 的欧氏距离
- 更近者被选中
- 相等 => TIE unresolved

结果：

| 指标 | 结果 |
|---|---:|
| outputs | SURVIVOR **47** / Z **39** |
| ties | **0** |
| 与 BP C4 输出逐事件一致 | **86/86** |
| 与 AY derived flags 逐事件一致 | **86/86** |
| 使用未声明 AY flags | **否** |

C4 contract closure 成功；输出仍为 hypothetical candidate output，不是 winner。

## BR5 — 边界

已证明：
- exact-x 在完整 sweep support context 下 86/86 可独立重建，无 gap
- C4 只需 fixture 三个字段即可复现 BP C4 47/39 输出
- C4 不再需要隐藏 AY 派生字段
- 无 winner/correct/approved 泄漏

仍需保留：
- exact-x 不是 raw-L-only 特征，必须保留 sweep context 来源链
- C4 仍是假设候选，无语义 winner
- 其他候选语义仍缺 policy 参数/批准
- 生产实现继续冻结

status：

`SWEEP_CONTEXT_EXACT_X_RECONSTRUCTED_86_OF_86_C4_INPUT_CONTRACT_CLOSED_NO_PRODUCTION_FIX_APPROVED`

## BR6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..BQ 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 15/15
- BM winner baseline 保留：NO_PROVEN_SEMANTIC_WINNER

**BR 不批准生产接入或生产修复设计。**
