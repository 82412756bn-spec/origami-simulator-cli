# M6-28 — v2.180.0 vs v2.181.0 同环境对照 + 峰值内存

## 84 例重复基准（每版本每配置 3 轮，同机同输入）

| 配置 | 版本 | 三轮总耗时 (ms) | 中位数 | tSplitTotal 中位 |
|---|---|---|---|---|
| DFG_RULE4=0 | v2.180.0 | 205300 / 210622 / 210775 | **210,622** | 4742 |
| DFG_RULE4=0 | v2.181.0 | 208826 / 214953 / 212818 | **212,818** | 4504 |
| DFG_RULE4=1 | v2.180.0 | 219541 / 228045 / 226479 | **226,479** | 4922 |
| DFG_RULE4=1 | v2.181.0 | 219197 / 226067 / 218707 | **219,197** | 4681 |

- rule4=0：v2.181 中位稍慢（+1.0%），tSplitTotal −5.0%
- rule4=1：v2.181 中位稍快（−3.2%），tSplitTotal −4.9%
- 两者都是 ±2~3% 噪声范围内 → **没有明确的整体耗时差异**

## 逐文件（中位耗时）变化最大的

rule4=0 变慢 top5: FTpoly7 +2638ms, huffmanExdentedBoxes +1272, helloworld +832, reschTri +361, triPerfTess +131
rule4=0 变快 top5: 6ptHypar-anti −1095, origamisimulator −832, reschBarbell −495, rose −442, hinges −149
rule4=1 变快 top5: FTpoly7 −3661, helloworld −1276, origamisimulator −1276, hinges −845, reschBarbell −684
rule4=1 变慢 top5: rose +846, huffmanExdentedBoxes +532, CircularPleat-antiFacet +379, reschTri +331, triangulations +166

## 峰值内存（VmHWM，/proc/self/status，独立进程各 2 次）

| 模型 | v2.181 | v2.180 |
|---|---|---|
| miura-ori | 92 / 91 MB | 88 / 86 MB |
| reschTri (maxIter=40) | 154 / 155 MB | 156 / 153 MB |

（结束时的 RSS：miura ~84–90 MB；reschTri ~125–129 MB）
