# M6-59-W — SP/SE Micro-segment Normalization & Parity Conflict Remediation Prototype

**阶段结论：`SP_SE_MICROSEGMENT_NORMALIZATION_PARTIALLY_CLOSED`**

## 1. Micro-segment 安全边界

- 检测到 micro-segment 候选：**11**
- 其中含重复 face incidence：**4**
- 严格端点等价、允许合并：**0**
- 不安全、保留原始结构 fail-closed：**11**
- 8 个 conflict core 全部关联到 unsafe micro-segment：**8/8**

合并规则不使用固定绝对长度阈值做决定；长度只是候选诊断，真正合并要求非 micro incident face sets 与 neighbor cell sets 严格一致。所有冲突 micro-segment 两端 incidence 均不同，故不合并。

## 2. 规范化候选回放

- merged vertices：**0**
- dropped segments：**0**
- lost segment incidence：**0**
- SP/SE/SF structure unchanged：**true**
- valid face boundary unchanged：**true**

## 3. 8 个 conflict faces 复核

- 规范化前：**8** 个
- 规范化后：**8** 个（1, 45, 46, 48, 58, 61, 64, 104）
- resolved：**0**
- consistent faces：**301**，consistent parity violations：**0**
- 8 个冲突保持 fail-closed；没有通过删除短 segment 或改 parity 求解器强行消除冲突。

## 4. 保持性验证

- 149 条已验证遗漏修复保持：**149/149**
- R4 20 个 real-overlap cells 保持：**20/20**
- R4 noise cells 8，误纳入 0
- 新增 true miss：**0**
- 新增 false-positive mapping：**0**
- 新增 membership 几何反驳：**0**
- 删除 membership 危险删除：**0**

## 5. 测试与冻结

- W5 unit：**10/10**
- W5 property：**10/10**
- acceptance gates：**10/10**
- invariants：**15/15**
- core_BF=132437、pending=72、quarantine=68908
- G..V 冻结目录 400 个文件 hash 未变；V/T 证据文件未变
- v2 hash 未变；P3 94,571 决策未变；src clean

## 6. 仍然 unresolved

1. 11 个 micro-segment 候选均不满足安全合并条件，8 个 conflict faces 继续 fail-closed。
2. 需要上游 planarization / SP/SE 生成阶段的顶点与 edge provenance 修复，而不是 W 原型在结果层合并。
3. 144 条 uncertain membership 保持 V 的 unresolved identity。
4. 2 条 topology pending 保留；P1-B precedence 仍 unresolved；生产接入未批准。

**W 阶段不批准生产接入。**
