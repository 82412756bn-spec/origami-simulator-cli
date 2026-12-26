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

> **未对齐的一步**：ORIPA 折叠后会重排 face/vertex 编号（并改写坐标为折叠态），so 两边 face id 不是同一套；
> 直接比较符号会出现不一致（ORIPA 的 s 语义也待确认）。→ **同一模型映射后的 faceOrders 对照，下一步**。

## 结论

- ORIPA 可当**外部 oracle** 用（CLI 模式，无需 GUI）："是否局部可平折" + 折叠态 + faceOrders。
- 与我们的第一步吻合：非法赋值 → 两边都说不成立；合法 → 两边都能折。
- 许可 GPL-3.0 → **仅做外部工具调用，不引其代码**。
