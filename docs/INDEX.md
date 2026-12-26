# 文档索引（INDEX）— 出口统一表

> **原则**：每类事实只有一个「唯一出口」文件；其它文档只链接、不复述。
> 改了数字或状态，只改**唯一出口**那一处。`npm run docs:check` 会校验出口是否漂移。

## 唯一出口（current）

| 想知道 | 唯一出口 |
|---|---|
| **现在是什么状态**（版本 / 测试数 / 能力 / 缺口 / 技术债 / 待决策）| [STATUS.md](STATUS.md) |
| 改了什么（历史）| [CHANGELOG.md](../CHANGELOG.md) |
| 命令清单与用法 | `origami --help`（**唯一出口**）· 详解 [COMMAND-REFERENCE.md](COMMAND-REFERENCE.md) |
| 代码怎么组织（模块 / 函数）| [MODULE-MAP.md](MODULE-MAP.md) |
| 遗留缺口 | [TODO-LEGACY.md](TODO-LEGACY.md) |
| 验证纪律 / 边界（「必要条件≠验收」）| [VERIFICATION-BOUNDARIES.md](VERIFICATION-BOUNDARIES.md) |
| 分析器字段说明 | [FOLD-ANALYZER.md](FOLD-ANALYZER.md) |
| 包装线 | [PACKAGING.md](PACKAGING.md) |
| BP Studio 移植记录 | [BOXPLEAT-PORT-PLAN.md](BOXPLEAT-PORT-PLAN.md) |
| 语料健康 | [CORPUS-HEALTH.md](CORPUS-HEALTH.md) |
| 跨平台 canvas 取证 | [CANVAS-PLATFORM.md](CANVAS-PLATFORM.md) |
| agent skill 说明 | [AGENT-SKILL.md](AGENT-SKILL.md) |
| 快速上手 | [README.md](../README.md) |

## 历史快照（各带「已过时 / 快照」banner，不要再当现状读）

| 文件 | 是什么 | 状态 |
|---|---|---|
| [PROJECT.md](PROJECT.md) | 2026-11-26 v2.47.0 的项目文档 | 历史（头部已标）|
| [ARCHITECTURE.md](ARCHITECTURE.md) | 2026-04-16 的架构说明 | 历史（头部已标）|
| [TESTS.md](../TESTS.md) | 2026-11-26 的测试手册 | 历史（头部已标）|
| [RELEASE-CHECKLIST.md](RELEASE-CHECKLIST.md) | v2.47.0 发布清单 | 历史（头部已标）|
| [VERIFICATION-AGAINST-OFFICIAL.md](VERIFICATION-AGAINST-OFFICIAL.md) | v2.48.1 官方 78 例验证 | 历史 |
| [origami-simulator-cli.md](origami-simulator-cli.md) | 早期 CLI 说明 | 历史 |
| [../PACKAGING-ENHANCEMENT.md](../PACKAGING-ENHANCEMENT.md) | 包装增强 v1.5.0 | 已标过时 |
| [BOXPLEAT-DESIGN-NOTES.md](BOXPLEAT-DESIGN-NOTES.md) | BP 设计笔记 | 参考 |

## 项目外（不在本仓库，别当出口）

- 3W2H 方案：`~/下载/mp.weixin.qq.com-.../research/origami-3w2h-plan.md`（§9 已补 12-26 进度）
- DEFOX 上游源码：`~/文档/defox-source`（commit `215584b`）
- 调研仓库：`/tmp/origami-survey/`
- 记忆/日记：`~/.qwenpaw/workspaces/default/memory/`

## 维护规则

1. 新写文档前先看本表 —— 有出口就在出口改，不要新开一份复述。
2. 数字（版本 / 测试数 / 命令数 / 源码行数）**只写**在 `STATUS.md` 的「关键数字」表。
3. 别的文档要提现状 → 链接 `STATUS.md`，不写数字。
4. 文档过时：在文件头加一行 `> ⚠️ 历史快照（日期 / 版本）— 现状见 docs/STATUS.md`，并在本表「历史快照」登记。
5. 提交前跑 `npm run docs:check`。
