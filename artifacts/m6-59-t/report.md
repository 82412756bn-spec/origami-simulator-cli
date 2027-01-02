# M6-59-T — Oracle Dispatch Decoupling & FC Mapping Remediation Prototype

**阶段结论：`CANDIDATES_VERIFIED_READ_ONLY_NOT_PRODUCTION_APPROVED`**

## 1. Geometry-only Oracle 候选

- API：`evaluateGeometryOnlyPair(polyA, polyB, cfg)`，无 FaceHealth 参数。
- method dispatch 仅由 raw polygon 的 isSimplePoly / isConvexPoly / triangulate / clip 决定。
- 170 条回放：relation **170/170**、method **170/170**、fail_closed **0**。
- 10 个 FaceHealth metadata 场景 × 170 = 1700 runs：不变 **1700/1700**。
- topology pending pair 183/233：geometry-only 得到 positive-area-overlap / exact / triangulation+clip。

结论：geometry-only 候选路径可以消除 source dispatch 的 FaceHealth 依赖，且保持 170 条原始几何结果；但只是候选，不自动进生产。

## 2. CF/FC 全边界一致性候选

- 生产 CF parity 违反：**110** edges / **157** face-edges。
- 候选：**301** consistent faces，**8** conflict faces（1, 45, 46, 48, 58, 61, 64, 104）；consistent faces 违反 **0**。
- conflict faces 保持 fail-closed，保留 production membership 并标 unresolved，不宣称闭合。
- 成员变化：added=1350，removed=3237，changed cells=3699。
- S5 的 213 条质心候选里，真实完全包含遗漏为 **149**（64 条大 cell 质心假阳性）；候选修复 **149/149**，新增 true miss **0**。
- R4：real-overlap cells **20**，candidate CF/FC 修复 **20/20**；noise cells **8** 未误纳入。
- 生产 CF 在原型运行前后未变：true。

## 3. 测试与比较

- T4 unit：**14/14**
- T4 property：**12/12**
- acceptance gates：**10/10**
- invariants：**16/16**

## 4. 基线冻结

- core_BF=132437、pending=72、quarantine=68908
- G..S 冻结目录 335 个文件 hash 未变；S 证据文件未变
- v2 hash 未变且与 P 基线一致
- P3 94,571 决策保持：reject=12534、quarantine=72837、review_required=9198、defer=2
- src clean；无 blocked 恢复；无 pending/quarantine 晋升

## 5. 仍然阻止生产接入

1. 8 个 parity conflict faces 未解决（face 1, 45, 46, 48, 58, 61, 64, 104）。
2. CF candidate 只做只读原型，未修改 production FC，2 条 topology pending 仍保留。
3. geometry-only Oracle 候选尚未获生产评审；source faceRelation 仍保留 health-dependent dispatch。
4. P1-B precedence 仍 unresolved（S4）。
5. 生产接入仍需灰度、回滚、可观测性、数据迁移、故障隔离与决策审计评审。

**T 阶段不批准生产接入。**
