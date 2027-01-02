# M6-59-AN — Source Line Alias/Substitution Provenance & Incidence Semantics Proof

**最终结论（并存）：**

- `SOURCE_LINE_174_175_COLLINEAR_CONSECUTIVE_EDGES_PROVEN`
- `TOKEN_VS_FINAL_SE_MISMATCH_EXPLAINED`
- `NO_TRUE_LINE_ALIAS_MAP`
- `INCIDENCE_SEMANTICS_PROVEN`
- `SURVIVOR_AND_MULTI_P_GAPS_UNRESOLVED_FAIL_CLOSED`

## AN1 — 174/175/214 几何关系

- line174 EV endpoints [91,115]；line175 EV endpoints [59,91]；共享 original EV vertex **91**
- 174/175 相对 determinant = 3.9367640576685275e-16（共线）
- 174/175 EF faces 均 [28,37]
- shared EV vertex91 无精确 P vertex（nearest P10956 distance 0.5065776987223839）
- i174∩214：t=0.1394167（inside line174 segment）
- i175∩214：t=1.0464722（**beyond line175 endpoint**，位于共线延伸进入 line174）
- 两个精确交点距离 = 2.24996563280965e-11（约 0.00073 eps）

## AN2 — Raw events 与 final SE/P incidence

- 相关 raw events：**7**
  - left[175] right[214]：4 events → target canonical 11261 → finalP **11006**（3 个）+ target canonical 11503 → finalP **11007**（1 个）
  - left[174] right[214] / left[214] right[174]：2 events → target canonical 11503 → finalP **11007** + 1 个 skip_behind_within_eps
- P11006/P11007 incident SE lines 均为 **[174,214]**，不含175
- line175 仍在 **16** 个 SP segments 中出现；line174 在 **9** 个 SP segments 中出现
- overlap segment **21669** SE = [174,175]
- token I:175|214 来自 active SL left/right line sets，不是 final SE pair

## AN3 — Alias 原因分类

classification：**collinear_consecutive_original_edges_plus_infinite_line_on_line_sweep_token_mismatch**

- input topology：174/175 是不同 original EV edges，共享 vertex91，共线、同 EF faces；**无 input alias map**
- line normalization：L 保留两者原始端点，均独立存在
- geometry planarize：175/214 交点位于 line175 endpoint 外、line174 延长线上；sweep 产生两个 canonical vertices 11261/11503
- incidence construction：最终 segment SE 在共享 vertex 后属于 line174，故 P incidence 记174/214；line175 在自身16段及 overlap 段保留
- **global 175→174 alias map 被明确禁止**：会抹掉原始 edge/vertex identity，并与 line175 16段及 SE[174,175] overlap 段矛盾

## AN4 — Incidence semantics proof

- original line identity：174/175 distinct，both preserved in SE
- token source semantics：active sweep line-set pair I:175|214，基于 infinite-line on_line 扩展
- final SE semantics：按 clipped segment coverage 分配 line174（或 overlap [174,175]）
- production P incidence：P11006/P11007 无175是 segment coverage 结果，不是 renaming
- **incidence_semantics_proven_no_alias_map**

## AN5 — Remaining unresolved

- raw 175/214 与174/214 为什么产生两个 snap vertices 11261/11503（AM multi-P mapping）
- survivor selection between P11006/P11007 未解决
- intersection event identity → production P identity bridge 仍 partial
- multi-P topological equivalence 未证明

status：**LINE_ALIAS_RESOLVED_AS_SWEEP_TOKEN_INCIDENCE_MISMATCH_NO_ALIAS_MAP_FAIL_CLOSED_FOR_SURVIVOR**

## AN6 — 回归与冻结

- 149/149；R4 20/20；noise 8 排除；V144；2 topology pending；original8/X20/B4 保持
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策保持；G..AM 冻结未变；v2 未变；src clean
- unit 22/22；property 20/20；gates 10/10；invariants 19/19

**AN 阶段不批准生产接入或生产修复设计。**
