# O2 — N2 Precedence 独立验证审计

> 产物：`o2-precedence-test-matrix.json`（14 cases，14/14 pass）、`o2-precedence-counterexamples.jsonl`（2 条 precedence 缺少 N2 明确规范依据的 counterexample）。

## 1. 测试矩阵（reference vs v2 分别独立计算）

| # | 组合 | 预期 | reference | v2 | N2/ N1 依据 |
|---|---|---|---|---|---|
| 1 | independent premise invalid + FaceHealth invalid | reject | reject | reject | N2 A 明确 |
| 2 | generic premise_invalid + FaceHealth invalid（无独立证据） | quarantine | quarantine | quarantine | N2 C 明确 |
| 3 | premise valid + FaceHealth invalid | quarantine | quarantine | quarantine | N2 B 明确 |
| 4 | topology pending + FaceHealth invalid | defer | defer | defer | **N2 未明确 defer vs quarantine 优先；仅实现 precedence**（flag spec ambiguity） |
| 5 | independent geometry false + FaceHealth invalid | quarantine | quarantine | quarantine | N2 health 规则；**组合未单独定义**（flag spec ambiguity） |
| 6 | derived geometry + FaceHealth invalid | quarantine | quarantine | quarantine | N2 D 明确 |
| 7 | shared underlying cause | quarantine | quarantine | quarantine | N2 E 明确 |
| 8 | causal unknown | quarantine + causal_unknown | quarantine | quarantine | N2 F 明确 |
| 9 | ambiguous + FaceHealth valid | review_required | review_required | review_required | N1 P2-REV-01/M4 |
| 10 | strict-inside | review_required | review_required | review_required | N1 P2-REV-02 |
| 11 | eps-sensitive | review_required | review_required | review_required | N1 P2-REV-01/K3 |
| 12 | all exact | admit_candidate | admit_candidate | admit_candidate | N1 P2-ADM-01（影子候选） |
| 13 | unknown label + other | review_required | review_required | review_required | N1 fail-closed |
| 14 | missing provenance | review_required | review_required | review_required | N1 fail-closed |

## 2. Precedence 语义审查结论
- 13/14 组合有明确 N1/N2 规范依据；**2 个组合（#4 topology+FaceHealth、#5 independent geometry+FaceHealth）precedence 只有实现约定，N2 未显式定义** → 已写入 `o2-precedence-counterexamples.jsonl`，标记 policy_spec_gap，不宣布已批准。
- reference 与 v2 在 14/14 决策一致（独立实现），但一致不等于 precedence 已被 N2 批准（#4/#5 仍保留 spec gap）。
- 冲突组合互斥性检查：同一输入匹配多规则时按 `independent premise > topology > FaceHealth > independent geometry > ambiguous/eps > strict-inside > admit_candidate` 解析；所有 14 用例均产生确定单决策。
