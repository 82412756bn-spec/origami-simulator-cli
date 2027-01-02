# W1 — Micro-segment 安全边界审计

- micro 候选：**11**
- 满足严格端点等价、可安全合并：**0**
- 不安全、保持原结构 fail-closed：**11**
- 含重复 face incidence 的候选：**4**
- 8 个 conflict core 关联到 unsafe micro-segment：**8/8**

每个候选都记录端点非 micro incident face sets、neighbor cell sets、SE_count、relative length 与 fail-closed 原因。合并规则不是固定长度阈值，而是严格拓扑 incidence 等价。
