# Q4 — Precedence 规范提案与独立验证

- 独立 evaluator：`reference-precedence-evaluator.js`（无 require/import，未调用 v2 / O / P evaluator）
- 170 条真实回放：baseline={"quarantine":152,"reject":18}，reference={"quarantine":152,"reject":18}，决策变化 **0**
- 合成组合回放：8 条，全部 synthetic=true
- 测试：**14/14** 通过，失败 0

## 提案状态

- C1 structural premise invalid -> reject：approved（18 条真实）
- C2 shared cause -> quarantine：approved_with_conditions（48 条真实）
- C3 derived geometry -> quarantine：approved_with_conditions（14 条真实）
- C4 causal unknown -> quarantine：approved_with_conditions（108 条真实）
- C5 independent geometry + FaceHealth conflict：**unresolved**（0 条真实，仅合成）
- C6 topology pending + FaceHealth invalid：**unresolved**（0 条真实，仅合成）
- C8 topology pending + independent geometry：**unresolved**（仅合成）

未批准的 precedence 保持 unresolved；Q4 未修改任何既有决策。
