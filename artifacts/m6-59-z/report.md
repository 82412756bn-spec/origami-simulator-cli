# M6-59-Z — Parity Constraint Semantics Proof & Minimal Counterexample Isolation

**最终结论（并存）：**

- `PARITY_CONSTRAINT_CONTRACT_PARTIALLY_ESTABLISHED`
- `PARITY_CONSTRAINT_EQUIVALENCE_VERIFIED_WITH_LIMITATIONS`
- `INDEPENDENT_PARITY_ORACLE_VERIFIED`
- `PARITY_SEMANTICS_UNRESOLVED_FAIL_CLOSED`
- `PRODUCTION_PARITY_MODEL_NOT_PROVEN`

## 必须回答的 9 个问题

1. **parity constraint 的数学对象是什么？**  
   对每个 face f，constraint 是一条边方程：`CF_v(f) = CF_u(f) XOR tau_e(f)`；cycle 上 XOR 必须为 0，XOR=1 是奇环矛盾。constraint 是独立语义对象 H，不等同于 SP segment、SE source 或 SF_map entry。

2. **SP segment 与 parity constraint 是否存在一一对应关系？**  
   当前生产按 SP segment 产生一个 constraint（22,448 条），但 Z1 证明这只是一条实现映射，不是已证明的语义一一对应；多条 SE 来源、多边界可能性使 SP→constraint 关系 unresolved。

3. **哪些重复来源可以证明等价，哪些不能？**  
   只有在 cell adjacency、face toggle set 与 boundary identity 同时有证明（或同一 source constraint identity）时才能证明 parity constraint 等价；几何重合、相同 SF union、相同 cell pair、相同 toggle set 均只是必要条件，不足以证明。

4. **face toggle set 相同是否足以证明约束可去重？**  
   不。相同 toggle set 但不同 boundary identity / 不同来源边界时仍不能去重；Z3 的反例与 case 结果明确标记 unknown。

5. **原 8 个 conflict 中，哪些是已证明的数学矛盾，哪些仍取决于语义前提？**  
   8 个 conflict 在 parity graph 上都有 XOR=1 数学矛盾（mathematical_contradiction_established=true）；但 topology interpretation established=false。3 个 len-2（face 1,48,58）为 duplicate_representation_suspected，5 个 len-3（face 45,46,61,64,104）为 aggregation_semantics_ambiguous。没有 conflict 被独立证明为真实几何矛盾。

6. **X 的 20 个与 Y Model B 的 4 个新增冲突分别意味着什么？**  
   X20 来自 11 个 micro segment 拆成 SE leaves 后产生 parallel leaf toggle conflicts；Y Model B 的 4 个（10,13,18,19）来自拆分全部 SE>1 段（包括非 micro 聚合）后的额外 parallel conflicts。它们都是不同 constraint representation 的产物，不能合并成“28 个生产冲突”。

7. **A–E 哪些模型具备充分语义依据？**  
   没有。A 是 baseline 未证明；B 被拒（multiplicity inflation）；C 被拒（incidence collapse）；D fail-closed 未获边界等价证明；E 是 fail-closed ambiguity reference，不是生产修复。结论：PARITY_SEMANTICS_UNRESOLVED_FAIL_CLOSED。

8. **哪些约束必须继续 fail-closed？**  
   原 8 conflicts、X20、Y B4、A 中 2 个 ambiguous cell pairs / 4 条 constraints、144 V unresolved、2 条 topology pending、所有 boundary identity 未证明的 constraints，以及 unsnapped geometry 不可逆部分。

9. **是否已经具备设计生产修复方案所需的数学和拓扑证据？**  
   不具备。数学 XOR oracle 已独立验证，但 topological boundary equivalence/provenance 语义尚未建立；不能设计生产修复，更不能批准生产接入。

## 关键验证结果

- Z2：20 个 minimal fixtures，expected outcomes 全部匹配独立 oracle。
- Z3：9 组等价关系；topological boundary equivalence 明确 unresolved。
- Z4：独立 oracle 检测 2/3/4/6 环、奇偶环、parallel edges、unresolved fail-closed；全部测试通过。
- Z5：生产 A oracle conflict=8、consistent=301；原 8、X20、B4 均有 cycle provenance；一致 faces 301；ambiguous pairs=2 / constraints=4。
- Z6：A–E 重评无模型获批。
- Z7：149/R4/noise8/144 V/2 pending 保持；core_BF=132437、pending=72、quarantine=68908；P3 决策未变；G..Y 冻结未变；v2 未变；src clean。
- tests：unit 28/28；property 24/24；gates 10/10；invariants 19/19。

**Z 阶段不批准生产接入。**
