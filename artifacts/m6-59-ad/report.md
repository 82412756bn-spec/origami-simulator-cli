# M6-59-AD — Production-Semantics-Calibrated Arrangement & Topology Re-adjudication

**最终结论（并存）：**

- `POINT_COMP_NON_TRANSITIVITY_RISK_CONFIRMED`
- `CALIBRATED_ARRANGEMENT_REPRODUCES_PRODUCTION_SP_SE`
- `AB_DIFFERENTIAL_ELIMINATED_BY_CALIBRATION`
- `CALIBRATED_MATCHING_DOES_NOT_PROVE_TOPOLOGY`
- `TOPOLOGY_BOUNDARY_UNRESOLVED_FAIL_CLOSED`

## AD1 — point_comp 排序一致性风险

形式反例（eps box）：

- A=(0,0)，B=(0.9eps,0)，C=(1.8eps,0)
- point_comp(A,B)=0，point_comp(B,C)=0，但 point_comp(A,C)=-1
- 因此 `point_comp` 的相等关系不传递，**不满足 strict weak ordering**

结论：比较器在 eps 容差链上不具备全局排序一致性；AVL/Q 顺序可能依赖插入/树形。实际 case 中 11006/11007 的 |dx|>eps、|dy|<eps，比较器按 x 确定（11006<11007），未观察到生产 bug，但不能把 comparator 理想化为 exact-t 全序。

## AD2 — calibrated arrangement

按 AC 确认的生产语义重新校准：

- on_line：infinite-line distance < eps，无 t∈[0,1] 限制
- point_comp：eps 字典序 y/x
- 使用生产 active-segment sweep 语义

结果：

- P/SP/SE 与生产完全一致：**true/true/true**
- leaf/geometric：22,560 / 22,489
- incidence 分类：SP/SE exact、SF union exact、face boundary exact、cell adjacency exact（对匹配 cell）
- calibrated cells 11,156 vs production 11,157：**1 个 production cell key 未重建**，明确记录，不隐藏

## AD3 — AB differential 复核

- missing production SP：**0**
- extra independent segments：**0**
- cell mismatch：**0**
- AB 的 24/4/2 差异在 calibrated arrangement 中全部消除
- 注意：消除差异说明独立原型与生产语义对齐，不等于证明生产拓扑语义正确

## AD4 — 拓扑重新裁决

- micro 11 全部存在：**11/11**
- calibrated boundary identity：same_boundary_proven=**0**（仍然 unresolved）
- calibrated parity oracle：
  - conflict faces：**8**（与 production A 一致：1,45,46,48,58,61,64,104）
  - consistent faces：**301**
  - original 8 分类仍为 production_representation_duplicate 或 production_boundary_aggregation_ambiguous
  - independent_topological_contradiction：**0**
- 结论：calibrated matching **不能**证明原 8 个 parity conflicts 是真实几何矛盾；boundary identity 仍未证明，继续 fail-closed。

## AD5 — calibrated incidence

- SP/SE structure：exact_match
- SF union：exact_match
- face boundary signatures：exact_match
- cell adjacency：exact_match（所有匹配 cells）
- 1 production cell key not reconstructed（11157 vs11156）

## AD6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AC 冻结未变；v2 未变；src clean
- unit 22/22；property 22/22；gates 10/10；invariants 20/20

**AD 阶段不批准生产接入或生产修复设计。**
