---
date: 2026-12-18
source: ~/文档/Unbuntu_system/consulting/unbuntu-system/research/packaging-window-2026-12-18.md
status: reference
---

# 梯度 1 · 包装线需求验证窗（14 天）

- **Day 0**：2026-12-18
- **Day 14**：2027-01-01（到期结账；照 12-10 证伪窗口径）
- 依据：`origami-vision-decision-2026-12-18.md` §4 梯度1；T-074
- 前置事实：12-10 折纸线证伪窗结论 =「信息不足」→ 12-15 选 A（转包装线）；12-16 包装线「暂缓」（T-070，无真实客户）；2026-12-18 起重新开窗

## 判据（四条，任一成立 = 通过 / 全 0 = 停线）

| # | 判据 | 怎么量 | 2026-12-17 基线 |
|---|---|---|---|
| ① | **真实样例 / 真实客户** ≥1 | rayna 提供：真实客户 / 真实刀模 PDF·EPS·SVG | 0 |
| ② | **非本人 issue** 提及 packaging / dieline / box template ≥1 | GitHub Issues 搜索 | 0（repo issues_total=0） |
| ③ | **非本人调用** ≥5（MCP/REST packaging 相关） | ~/.origami/signals（mcp.jsonl / rest.jsonl） | 0 |
| ④ | **非本人下游 artifact** ≥1（别人拿我们产物去用） | GitHub 外搜（可选） | 0 |

> 注：① 是**只有 rayna 能提供**的；②③④ 我可以每天看（现有每日 09:00 cron `7fddb969` 写 `~/.origami/signals/daily.jsonl`，字段 issues_total / nonowner_calls / artifact_leads / stars / forks / prs / distribution_tag）。

## 到期结论（二选一，照 12-10 的模板）
- **任一判据成立** → 包装线继续（按 T-070：真实客户 PDF 刀模时做 `dieline parse` PDF 线稿解析，升最高优先）
- **Day14 全 0** → 按 T-070 停线（包装线归档；同 12-10 结论写法：「信息不足」）

## 基线数字（实查 2026-12-17 daily.jsonl）
- issues_total 0 · issues_asking 0 · nonowner_calls 0 · artifact_leads 0 · stars 1（本人自打）· forks 0 · prs 0 · distribution_tag v2.68.0
- generate_calls 45（builtin 33 / template 10 / intent 2）→ 仍是验证性调用

## 备注
- 这个窗口与 12-10 折纸窗是**同一套判据口径**（只换对象：从折纸线 → 包装线）。
- 每日采集已有（cron `7fddb969` 09:00）——不另开 cron。
