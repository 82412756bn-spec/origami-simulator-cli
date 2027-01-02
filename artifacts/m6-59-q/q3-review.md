# Q3 — Topology Pending + FaceHealth 零样本

- 真实 topology pending 记录：**2**（Tessellations_FTpoly7.fold 两条 ExF）
- 真实 topology pending + FaceHealth invalid 共现：**0**
- 真实 FaceHealth only：**72783**
- 合成组合：**8**，全部显式标记 synthetic=true

## 产生条件

两条 topology pending 的 required pair 均为 positive-area-overlap 且 proof=exact，缺失证据是 cell_support_absent（CF/BF cell support 缺失），不是几何不可判。

## 结论

零样本事实必须保留。合成测试只验证“双状态可共存、无证据丢失、fail-safe 动作”，**不构成真实数据上的 precedence 批准**。topology_pending + FaceHealth invalid 的 precedence 仍为 unresolved。
