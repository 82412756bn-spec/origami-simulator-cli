# Performance Regression 稳定版发布说明（M6-43 封版）

## 锚点

| 项 | 值 |
|---|---|
| 性能比较器锚点 | `bb52702` |
| 生产算法 | v2.181.0 / `22ae18f` |
| baseline | v2.181.0 FULL_BENCHMARK 3 轮 |
| 测试 | 见 [STATUS.md](STATUS.md)（unitSuites/unitTests）· doc-check ✅ |

建议标签：**perf-regression v1.0**（稳定版；无自动 tag / push）

## 入口

```
node scripts/run-perf-regression.js                 # FULL_BENCHMARK：3 轮 × rule4=0/1
node scripts/run-perf-regression.js --mode quick    # QUICK_CHECK：1 轮，仅 success/tSplit/内存
node scripts/run-perf-regression.js --no-run        # 只读：用已有 latest 重算比较
node scripts/run-perf-regression.js --update-baseline   # 显式更新 baseline（先备份）
```

## 基线（v2.181.0）

| 配置 | success | total ms median | tSplitTotal | tSplit2 | passes | splits |
|---|---|---|---|---|---|---|
| rule4=0 | 82 | 212818 | 4504 | 11 | 176 | 7 |
| rule4=1 | 82 | 219197 | 4681 | 12 | 179 | 7 |

memory (VmHWM): miura-ori 91.5 MB · reschTriTessellation_maxIter40 154.5 MB

## 阈值

- 总耗时中位：+5% → WARNING
- 单文件分层：<200ms ignore · 200ms–1s record-only · 1s–5s 25% 需连续 2 轮 · ≥5s 15% 单轮
- 内存 +10% → MEMORY_WARNING；缺失 → UNKNOWN
- success < 82 → FAIL；tSplitTotal 变化 → ALGORITHM_CHANGE
- 可比性字段（不同 → INCOMPARABLE，跳过 timing）：rounds / aggregation / corpusFingerprint / maxIter / rule4 / node / platform / arch
- 只记录：gitCommit / version / timestamp

## 状态优先级

```
FAIL > ALGORITHM_CHANGE > MEMORY_WARNING
     > totalWarn(5%) > tiered ALARM(FULL) > INCOMPARABLE > UNKNOWN > PASS
```

effective = ALARM + RECORD_ONLY；effective=0 → UNKNOWN

## M6-40 ~ M6-42 关键验证

- M6-40：正式入口接入 tiered；FULL_BENCHMARK 跑通（rule4=0 final UNKNOWN 因 memory 未采集、rule4=1 WARNING）
- M6-41：两个 ALARM 复核 → 5 轮中位 +4.5% / −6.1%（单轮噪声）；memory UNKNOWN 根因修复（perf-memory.js → latest/memory.json）
- M6-42：FULL_BENCHMARK 验证 memory 闭环：memory {miura 89, reschTri 150} vs 91.5/154.5（−2.7%/−2.9%）；UNKNOWN memory = 0；rule4=0 PASS、rule4=1 WARNING（tiered ALARM 1）

## 已知限制

1. `package.json` scripts 未登记 perf 入口（目前直接用 `node scripts/run-perf-regression.js`）
2. 退出码：`run-perf-regression` 不按 finalStatus 设 exit code（只有 runner 失败 exit 1）；CI 需读 `summary.json`
3. memory 只覆盖 2 个关键模型（miura-ori、reschTri maxIter=40）
4. 单文件分层阈值 1s–5s 桶样本少（2 个），25% 为暂定工程值
5. 阈值与 INCOMPARABLE 规则为工程经验值，非统计置信区间

## 回滚

- 回到「只用 totalWarn」：在 `combineStatus` 中禁用 tiered ALARM 分支（或用 `--mode quick`）——旧 `compareConfig.status` 保留
- baseline 恢复：`artifacts/performance/baseline-history/<timestamp>/rule4-{0,1}.json` → `baseline/`
