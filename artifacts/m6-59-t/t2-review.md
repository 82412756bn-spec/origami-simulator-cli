# T2 — CF/FC Full-boundary Consistency Remediation Prototype

- 原型只读：production CF 未变（true）。
- parity 约束：CF[v] = CF[u] XOR SF_map(e)。
- 生产 CF：violating_edges=110，violating_face_edges=157。
- 候选：consistent faces=301，conflict faces=8（1,45,46,48,58,61,64,104），consistent face violations=0。
- 成员变化：added=1350，removed=3237，changed cells=3699。
- 真实完全包含遗漏：**149**（S5 的 213 条质心候选含 64 条大 cell 质心假阳性），修复 **149/149**，新增 true miss **0**。
- R4 support：real overlap cells=20，candidate CF/FC 修复=20/20；noise cells=8，误纳入=0。
- 冲突 face 保持 fail-closed，不宣称解决。
