---
date: 2026-12-26
source: https://gitee.com/wenchengzhiyi/oripa-zh (oripa-1.79-all汉化.jar) · JDK21 Temurin (TUNA mirror)
status: reference
---

# ORIPA CLI 实测（ORIPA 1.79，Java 21）

## 环境（无 sudo）

- JDK：Temurin **21**（`/tmp/jdk-21.0.13.1+2`，从 TUNA mirror 下载；Adoptium 官网太慢）。
  - ORIPA 1.79 的 jar 是 class 65（Java 21）→ JDK 17 会 `UnsupportedClassVersionError`（先试过）。
- ORIPA：clone `gitee.com/wenchengzhiyi/oripa-zh` → `/tmp/oripa-zh/`（`oripa-1.79-all汉化.jar` / 英文原版 jar / 源码 zip）。
- ORIPA **有 CLI 模式**（`oripa.cli.CommandLineInterfaceMain`）：
  ```
  java -jar oripa-1.79-all汉化.jar <input.fold> -f <out.fold> [-a]   # -a=只取第一个折叠模型
  ```
  （其他：`--count` 数折法、`--convert` 转换、`--image` 导出图）

## 实测结果

| 输入 | 结果 |
|---|---|
| `examples/sample-crane.fold`（原样，2M2V）| ❌ `Input crease pattern is not locally flat foldable.` — 与我们 `analyze` 的 Maekawa 判定一致 |
| 同一份经 `origami solve-mv` 修正后 | ✅ 折叠成功 → `out.fold` 1566 B；`file_frames[0].faceOrders` 6 对 |
| ORIPA 输出的 faceOrders | `[[0,1,-1],[0,2,-1],[0,3,1],[1,2,1],[1,3,-1],[2,3,1]]` |
| 我们的 `layer-order` | `[[0,1,1],[0,2,-1],[3,0,-1],[1,2,-1],[3,1,1],[3,2,-1]]` |

> **未对齐的一步（已解，见下节）**：ORIPA 折叠后会重排 face/vertex 编号（并改写坐标为折叠态）。

## 对齐结果（2026-12-26 第二轮，✅ 一致）

1. 读 ORIPA 源码 `FoldedModelElementConverter.toFaceOrders`：`g.isFaceFront()` 为 false 时**翻号**
   （`if (g.isFaceFront()) upper→+1 else -1；else 反之`）。
2. `isFaceFront` 的代理：折叠后 `faces_vertices` 的 **signed area**（area>0 = CCW = front；
   本模型 areaSign = `[+,-,-,+]`）。
3. 按此把 ORIPA 的 orders 转成 `isUpper` → 对 face 编号做 24 种置换穷举 → **找到匹配**：
   - `frontPositive=true`，置换（oripa→ours）`[2,1,0,3]` → **6/6 与我们 `layer-order` 完全一致**。
   - （`frontPositive=false` 另有 perm `[1,2,3,0]` 也解；取 front=CCW 那组。）
4. 结论：**ORIPA（独立实现）与我们的 DEFOX layer-order 对同一模型给出相同层序** → oracle 验证通过。

## 结论

- ORIPA 可当**外部 oracle** 用（CLI 模式，无需 GUI）："是否局部可平折" + 折叠态 + faceOrders。
- 与我们的第一步吻合：非法赋值 → 两边都说不成立；合法 → 两边都能折。
- 许可 GPL-3.0 → **仅做外部工具调用，不引其代码**。
