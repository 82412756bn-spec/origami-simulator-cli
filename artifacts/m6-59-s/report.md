# M6-59-S — Oracle Independence & Precedence Re-adjudication

**阶段结论：`ORACLE_INDEPENDENCE_PARTIALLY_CLOSED`**

## 最终报告必须回答的七个问题

1. **170 条 independent exact pair 有多少经过独立 Oracle 重算后仍成立？**  
   **170/170**。独立 geometry-only Oracle（不使用 FaceHealth 参数、自身 triangulate/clip）全部重算为 exact non-positive：boundary-touch 67 条、disjoint 103 条；source method 与独立 method 一致 170/170。

2. **有多少条 method dispatch 仍受 FaceHealth 影响？**  
   **170/170**。S1 源码确认 faceRelation 使用 health.simple/health.convex 分派 method，并使用 health.validity 做短路/降级；S3 反事实扰动显示 170/170 在 simple_false 等场景发生 method dispatch 变化。因此 S2 主分类 170/170 为 `exact_but_health_dependent_dispatch`。

3. **有多少条 geometry result 真正不受 FaceHealth 影响？**  
   - 独立 geometry-only Oracle：**170/170** 不变（不接收 FaceHealth 输入）。
   - source faceRelation 删除 FaceHealth（传 null，回退到 raw geometry）：**170/170** 几何结果不变。
   - 但任意改变 health metadata（simple/convex/validity）：**170/170** 出现 relation 差异，**170/170** 出现 method 差异。  
   所以：真正独立的 geometry-only 路径 170/170；当前 source dispatch 路径不是 0-dependency。

4. **P1-B 是否有充分依据批准某种 precedence？**  
   **没有。** 170/170 独立几何事实已确认，但 source Oracle dispatch 仍 health-dependent，且策略层不能以基线 quarantine 当作规范正确性。S4 的 A/B 均 unresolved；C 只保留双层表达；D 因生产独立 Oracle 未批准而 eligible=0。P1-B 保持 **unresolved**。

5. **topology pending 的 FC mapping omission 是否找到完整根因？**  
   **找到。** `conversion.js:467-542` 的 CF BFS 按最后一次父路径覆写 `CF[cj]`（line 529），未对所有边界 segment 的 SF_map 做一致性收敛；FC 仅从 CF 聚合（lines 534-540）。cell 7414 / face 233 为最小反例：边界 SF_map 含 233、质心在 face 233 内，但 CF[7414] 与 FC[233] 均缺 233。

6. **是否存在其他同类 FC 映射遗漏？**  
   **存在。** 在 Tessellations_FTpoly7.fold 同一案例中按同一判据（质心在 valid face 内、边界 SF_map 含该 face、CF 缺该 face）检出 **213** 条同类遗漏，涉及 **54** 个 face；face 233 有 **40** 条。S5 只做只读审计与修复提案，未修改生产 FC。

7. **哪些问题仍然阻止生产接入？**  
   - source faceRelation method dispatch 依赖 health.simple/health.convex（170/170）；
   - E-lib health-shortcut 与 D3 exact proof 标注不一致，geometry input 可被跳过；
   - 尚无生产批准的 geometry-only Oracle 路径；
   - FC 映射遗漏根因未修复，2 条 topology pending 保留，R4 certificate 不可写入生产；
   - P1-B precedence 未批准，P1-A topology pending+FaceHealth 仍零样本 unresolved；
   - 生产接入仍缺灰度、回滚、可观测性、数据迁移、故障隔离与决策审计评审。

## 冻结与基线

- core_BF=132437、pending=72、quarantine=68908
- G..R 冻结目录 300 个文件 hash 未变；R 证据文件未变
- v2 hash 未变且与 P 基线一致
- P3 94,571 决策保持：reject=12534、quarantine=72837、review_required=9198、defer=2
- src clean；无 blocked 恢复；无 pending/quarantine 晋升
- S6 unit 10/10、property 12/12 通过
- acceptance gates 10/10

**S 阶段不批准生产接入。**
