# 性能回归机制（M6-29 ~ M6-40）

## 入口

```
node scripts/run-perf-regression.js                        # FULL_BENCHMARK（3 轮 × rule4=0/1）
node scripts/run-perf-regression.js --mode quick           # QUICK_CHECK（1 轮，仅检查 success/tSplit/内存）
node scripts/run-perf-regression.js --no-run               # 只用已有 latest 数据，重算比较
node scripts/run-perf-regression.js --update-baseline      # 显式更新 baseline（先备份）
```

## 产物

```
artifacts/performance/
  baseline/rule4-{0,1}.json        # 稳定基线（只读）
  latest/rule4-{0,1}.json          # 本轮聚合
  latest/raw-rule4-{cfg}-r{i}.jsonl # 逐轮原始
  latest/tiered-rule4-{cfg}.json    # 分层单文件结果（ALARM/RECORD_ONLY/IGNORED/UNKNOWN）
  latest/summary.json               # compareAll + finalStatus / tierCounts / effective
  latest/regression-report.md
  baseline-history/<timestamp>/     # 旧 baseline 备份
```

## 最终状态优先级（combineStatus）

```
FAIL > ALGORITHM_CHANGE > MEMORY_WARNING
     > totalWarn (总耗时 5%)
     > tiered ALARM (仅 FULL_BENCHMARK)
     > INCOMPARABLE > UNKNOWN > PASS
```

- 旧 `perFileWarn`（15% 单文件）只出现在 `status`（legacy）里，不参与 `finalStatus`
- `effective = ALARM + RECORD_ONLY`；effective=0 → UNKNOWN（不给 PASS）

## 阈值

- 总耗时中位：+5% → WARNING（独立于单文件）
- 单文件分层：<200ms ignore · 200ms–1s record · 1s–5s 25% 需连续 2 轮· ≥5s 15% 单轮
- 内存：+10% → MEMORY_WARNING；缺失 → UNKNOWN
- success <82 → FAIL
- tSplitTotal 变化 → ALGORITHM_CHANGE
- 可比性字段（不同 → INCOMPARABLE，跳过 timing）：rounds / aggregation / corpusFingerprint / maxIter / rule4 / node / platform / arch
- 只记录：gitCommit / version / timestamp

## 内存采集（M6-41/42）

`scripts/perf-memory.js`（→ `perf-memory-worker.js`，独立进程读 VmHWM）→ `artifacts/performance/latest/memory.json`；`run-perf-regression` 在非 `--no-run` 时自动调用。

## baseline 保护

- 默认只读；`--update-baseline` 才写
- 更新前把旧 baseline 复制到 `baseline-history/<timestamp>/`
- `--no-run` 路径不会触碰 baseline

## 回滚

- 若要回退分层的正式使用：把 `combineStatus` 的 tiered ALARM 分支去掉（或将 `mode` 固定为 QUICK_CHECK），即可回到只用 totalWarn 的旧行为（旧 `compareConfig.status` 仍保留）
- baseline 恢复：从 `baseline-history/<timestamp>/rule4-{0,1}.json` 复制回 `baseline/`

## 当前基线（v2.181.0）

| 配置 | success | total ms median | tSplitTotal | tSplit2 | passes | splits |
|---|---|---|---|---|---|---|
| rule4=0 | 82 | 212818 | 4504 | 11 | 176 | 7 |
| rule4=1 | 82 | 219197 | 4681 | 12 | 179 | 7 |

memory peak (VmHWM): miura-ori 91.5 MB · reschTri(maxIter=40) 154.5 MB
