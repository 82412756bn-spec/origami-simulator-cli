# M6-27 — v2.181.0 基准与统计

## 84 例重复基准（各 3 轮，同输入/同 maxIter）

| 配置 | 轮次总耗时 (ms) | 中位数 | tSplitTotal | tSplit2Total | repairTiesPasses | repairTiesSplits |
|---|---|---|---|---|---|---|
| DFG_RULE4=0 | 208826 / 214953 / 212818 | 212818 | 4504（三轮一致） | 11 | 176 | 7 |
| DFG_RULE4=1 | 219197 / 226067 / 218707 | 219197 | 4681（三轮一致） | 12 | 179 | 7 |

- 切分统计（tSplitTotal / tSplit2Total / passes / splits）三轮完全确定性
- 耗时波动约 ±2%

## 内存（独立进程，单模型运行后读数）

| 模型 | ms | rss MB | heap MB |
|---|---|---|---|
| miura-ori ×3 | 278 / 278 / 280 | 86 / 91 / 89 | 23 / 9 / 21 |
| reschTri maxIter=40 ×3 | 7581 / 6918 / 7664 | 120 / 123 / 133 | 30 / 41 / 11 |

注：读数为运行结束时的 `process.memoryUsage()`（非运行期峰值）；reschTri 用 maxIter=40 才能跑完（E 12128 / V 7902）。

## 未做

- 与 v2.180.0 的同环境重复对比（只有单轮历史数据）
- 运行期峰值内存（只测了结束时的读数）

## 慢 5 样本（rule4=0，按 ms 中位数）

FTpoly7, CircularPleat-antiFacet, rose, hinges, origamisimulator
