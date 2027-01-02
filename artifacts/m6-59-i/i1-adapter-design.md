# I1 — Shadow Transitivity Adapter 设计

> 影子实现设计；不修改 production constraints/conversion/solver。机读契约：`i1-adapter-contract.json`。

## 1. 边界与定位

Adapter 位于 **production transitivity triple 生成（`FC_CF_CC_Bf_2_Bt3`）与 Shadow Solver 输入之间**：

```
FC∩CF triple 生成 (保留原始 F=[f1,f2,f3]、source variable)
        ↓
Shadow Transitivity Adapter
  - 查询 3 个 pair 的 G/C/V/R 状态（core_BF / V_topology_pending / quarantine / not_variable / unknown）
  - 检查 Shadow BI 映射存在性
        ├─ eligible → 生成完整 Shadow BT3 transitivity entry（三 pair 全 core+BI）
        └─ blocked  → 结构化记录（不进入 solver；不补造 BI）
        ↓
Shadow Solver (仅消费 eligible)
```

Adapter 不改变几何事实（G）、不改 CF/FC、不改 BF/BI 成员、不扩大变量域。

## 2. Triple 输入 schema

| 字段 | 说明 |
|---|---|
| `triple_id` | `source_case|sorted(A,B,C)`（canonical triple key） |
| `source_case` | 案例文件名 |
| `source_faces` / `faces` | `[A,B,C]`（原始顺序保存在 `original_order`） |
| `required_pairs` | `[A,B]`,`[B,C]`,`[C,A]`（来自 `constraints.js:22` transitivity pair_maps） |
| `source` | `FC∩CF` |
| `provenance` | variable_key/f3/generator |
| `original_order` | 原始 `[f1,f2,f3]` |

Pair 状态查询接口：
`ctx.getPairState(a,b) -> { v_state, relation, proof, reason, bi_has, health? }`
其中 `v_state ∈ {core_BF, V_topology_pending, quarantine, not_variable, unknown, invalid}`。

## 3. 互斥状态与优先级

优先级（命中即互斥）：
1. `blocked_invalid_triple` — faces 非 3 个/不唯一/非非负整数
2. `blocked_contract_error` — pair 状态 `core_BF` 但 `bi_has=false`（状态/BI 映射矛盾）
3. `blocked_pending` — 任一 pair `V_topology_pending`
4. `blocked_quarantine` — 任一 pair `quarantine`（记录每个 pair 的 reason）
5. `blocked_missing_pair` — 任一 pair `unknown/not_variable`（保留其 relation 作为诊断）
6. `eligible` — 三个 pair 均 `core_BF` 且 `bi_has=true`

`diagnosis_tags` 保留所有观察到的类别（多标签），但 `status` 互斥。

## 4. 去重与 provenance

- 原始出现次数（raw_triples）与唯一 triple（canonical key）**分开统计**：`raw_triples = eligible_triples + blocked_triples` 恒等使用 occurrence 口径。
- 同一 triple 不同 `original_order`/不同 source variable 合并到一个 unique 记录；保留 `occurrences`、`source_variables`、`first_original_order`。
- 生成 Shadow BT 时每个 eligible unique triple 绑定到 3 个 pair 变量；blocked 不生成任何 constraint。
- 输出字段：`triple_id, source_case, faces, original_order, source, required_pairs[], status, blocked_pairs[], diagnosis_tags[]`。

## 5. 不做的事
- 不把 quarantine/pending 写入 BI（不改变量域）
- 不把 blocked triple 转为默认赋值或无约束
- 不因 solver 预算过滤/丢弃 triple
- 不改变 G/H 基线或生产 baseline
