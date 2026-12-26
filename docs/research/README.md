# `docs/research/` — 研究资料（增量入口）

> 新研究 / 深化已有资料 → 落在本目录（或外部 + `docs/INDEX.md` 登记）。
> `npm run docs:check` 会查：每个 `docs/research/*.md`（README 除外）必须有 `date` / `source` 的 frontmatter；
> `docs/` 下每个 md 都必须出现在 `docs/INDEX.md` 里（防孤儿）。

## 命名

`YYYY-MM-DD-slug.md`（例：`2026-12-26-defox-flat-folder-eval.md`）

## 必填 frontmatter

```markdown
---
date: 2026-12-26
source: https://github.com/keimorisue/step-folder@215584b   # 或 本地路径
status: adopted            # adopted | reference | rejected
---
```

## 怎么处置一份增量（4 步）

1. 写文件进 `docs/research/`（`date` / `source` / `status` 必填）
2. `docs/INDEX.md` 的「调研 / 项目分析」表加一行（否则孤儿检查不过）
3. 如果被采纳 → 更新 `INDEX.md`「融合情况」表 + `STATUS.md` 的能力/缺口
4. `npm run docs:check`

## status 含义

| status | 含义 | 还要做什么 |
|---|---|---|
| `adopted` | 已采纳（代码/决断用了它）| 融合表写落点 |
| `reference` | 只读参考 | — |
| `rejected` | 研究过但否决（保留结论）| 写清驳回原因 |

## 存量归档（2026-12-26，A 方案）

- 已把**核心分析文档的副本**（17 篇）归档到本目录（`YYYY-MM-DD-…`；frontmatter 的 `source:` 记着原件路径）。
- **以 repo 内副本为准**；原件在外（`~/下载/…`、`~/文档/…`）只算历史。
- 原件 → 副本对照表见 `docs/INDEX.md`「已归档副本」。
- **未搬（留外部）**：`t066-baseline-2026-12-16/`（13M 含图）· `.ai-partner/research/` 9 篇旧研究 · `memory/` · `digest/` · `/tmp/origami-survey/` 源码克隆。
