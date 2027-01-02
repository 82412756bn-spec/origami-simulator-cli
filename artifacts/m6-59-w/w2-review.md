# W2 — SP/SE 规范化候选回放

- 候选 micro segments：11
- safe candidates：**0**
- merged vertices：**0**，dropped segments：**0**
- lost segment incidence：**0**
- SP/SE/SF structure unchanged：**true**
- valid face boundary unchanged：**true**（signature c6c8ffc3c700528b…）

结论：当前 11 个 micro 候选均不满足严格端点 face/neighbor incidence 等价，候选规范化保持原结构并 fail-closed；不通过删 segment 或固定阈值合并顶点来换取 parity 通过。
