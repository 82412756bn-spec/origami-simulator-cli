# R3 — 14 条 Derived Geometry 依赖链

- 总数：**14**
- derived chain 确认：**14**
- 存在独立 exact pair：**14**
- 无环：true

## 依赖链

raw geometry input -> polygonHealth (isoperimetric ratio) -> degenerate-sliver -> G4/E-lib health-shortcut relation degenerate-contact -> policy evidence。G4/E-lib 的派生 pair 确实使用 FaceHealth 作为几何 proof 输入；D3 oracle 则先算 exact geometry 再降级关系，proof 仍标 exact，存在实现层证明标注差异。

同一 constraint 另有一个 exact geometry pair 两端均为 valid face，不涉及 sliver face，可作为独立 Oracle 候选。
