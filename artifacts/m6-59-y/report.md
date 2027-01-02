# M6-59-Y — Parity Aggregation Semantics & Provenance-complete Planarization Replay

**最终子结论（并存）：**

- `PARITY_AGGREGATION_SEMANTICS_PARTIALLY_CONFIRMED`
- `PROVENANCE_COMPLETE_REPLAY_VERIFIED_WITH_LIMITATIONS`
- `PARITY_SEMANTICS_AMBIGUOUS_FAIL_CLOSED`
- `UPSTREAM_PLANARIZE_PROVENANCE_INCOMPLETE`

## 最终报告必须回答的 8 个问题

1. **当前 production parity 实际按什么对象计数？**  
   按 **SP segment** 计数：每个 SP segment 产生一个 cell-adjacency parity constraint，toggle face set 来自 SF_map 的 unique face union（SF_map 重复项按 boolean 折叠）。22448 条 constraint；8 conflict faces；301 consistent faces。

2. **28 条 SE edge 在 11 个 SP segment 中分别如何聚合？**  
   Y1 已逐 segment 记录 A–F 数量：原始 SE edge 数、unique geometric edge 数、unique face incidence 数、unique cell adjacency 数、按模型 toggle 数、duplicate source 数。28 条 SE edge 聚合到 11 个 SP segment；union EF faces 与 SF_map unique 一致 11/11；duplicate face incidence segments = 3455,17403,22217,22225。

3. **原 8 个冲突是否由重复 toggle、真实拓扑矛盾，或二者共同造成？**  
   **二者共同相关，但不能归结为字面重复条目。** 3 个 len-2 parallel boundary conflicts（face 1,48,58）是同一 cell adjacency 上多段不同 toggle；5 个 len-3 cycle（face 45,46,61,64,104）是跨 3 个 cell pair 的奇环。重复 SF_map 条目本身在 boolean parity 中不增加 toggle；但其上游原因是 micro-segment 聚合了多条不同 EF incidence 的 SE line。

4. **新增 20 个冲突为什么出现？**  
   X3 只拆分 11 micro segment 为 28 leaves：同一 snapped cell pair 上出现多个 parallel leaf constraints，face 只在部分 leaf 的 EF incidence 中出现 → 新增 parallel toggle conflicts。Model B 拆分全部 SE>1 段产生 32 conflicts（原 8 + 24 新增；比 X3 多 10,13,18,19）。

5. **哪种 aggregation model 有独立几何和拓扑证据支持？**  
   没有模型获得生产批准：
   - A current：baseline only，8 conflicts；
   - B raw SE multiplicity：22517 constraints，32 conflicts，multiplicity inflation，rejected；
   - C unique face-incidence cell-pair union：22288 constraints，8 conflicts，incidence collapse 无证明，rejected；
   - D unique topological boundary：22290 constraints，8 conflicts，2 ambiguous cell pairs/4 constraints，等价性无证明，fail-closed；
   - E fail-closed ambiguity：22448 constraints，8 conflicts，2 ambiguous pairs/4 constraints，保留原始并标 ambiguous，安全审计 reference。

6. **provenance-complete replay 是否能复现原生产 SP/SE/SF？**  
   **能。** Instrumented replay 与生产完全一致：P/SP/SE equal=true，eps_i=22 一致，22489 SP/SE。完整记录 endpoint snap 1630、intersection candidates 22628、on_line calls 56587/hits 23008、SL merges 69、redundant SP merges 2、snap clusters 11906、clipped intervals 22560/22560。

7. **是否能证明任何 parity 修复不会丢失真实 incidence？**  
   不能。B 保留 incidence 但放大重复约束并增加冲突；C 通过合并丢失 per-segment incidence；D 对 parallel boundary 等价性无证明；E 只能 fail-closed 保留 ambiguous。没有模型可证明修复不丢真实 incidence 并消除冲突。

8. **哪些问题仍然必须 fail-closed？**  
   8 个原 conflict faces、20 个 X exposed conflict faces（以及 Model B 额外 4 个）、D/E 标记的 2 ambiguous cell pairs / 4 constraints、144 条 V unresolved membership、2 条 topology pending、unsnapped geometry 不可逆部分、P1-B precedence 和所有生产接入。

## 回归与冻结

- original 8 conflicts：true
- X exposed 20：20
- consistent faces：301
- 149 修复保持：149/149
- R4 20 real-overlap 保持：20/20；noise 8 未误纳入：0
- 144 V unresolved 保持：true
- 2 topology pending 保留
- core_BF=132437、pending=72、quarantine=68908
- P3 94,571 决策不变：reject=12534、quarantine=72837、review_required=9198、defer=2
- G..X 冻结目录 hash 未变；X 冻结证据未变；v2 hash 未变；src clean
- unit 19/19；property 18/18；gates 10/10；invariants 16/16

**Y 阶段不批准生产接入。**
