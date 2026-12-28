# `src/solver/defox/` — DEFOX flat-folder（vendored，MIT）

## 来源 / 许可

- 上游：**DEFOX / step-folder** — https://github.com/keimorisue/step-folder
  - 目录：`src/flatfolder/`（MIT © 2022 Jason S. Ku，见同目录 `LICENSE`）
  - 本仓库 clone 的 commit：`215584b`（`Text location options`）
- DEFOX 是 **Line-Folder**（Jason S. Ku）的分支，flat-folder 算法源自 **Flat-Folder**（同一个作者）。
- 许可：MIT —— 保留 `LICENSE`（原样拷贝），允许修改/再分发。

## 这里的 9 个文件

| 文件 | 原本 | 说明 |
|---|---|---|
| `math.js` | ESM | 向量/工具（`M`） |
| `note.js` | ESM | 日志占位（`NOTE`，`document` 已 guard） |
| `constraints.js` | ESM | 4 类约束表 + 预计算（`CON`） |
| `avl.js` | ESM | AVL 树（sweep 用） |
| `parallel.js` | ESM | worker 消息（`PAR`；本仓库未用） |
| `solver.js` | ESM | 3-state CSP 求解（`SOLVER`） |
| `conversion.js` | ESM | 几何/拓扑/cell 图/约束构建（`X`） |
| `svg.js` | ESM | SVG 小工具（`SVG`；io.js 引用） |
| `io.js` | ESM | FOLD 读入（`IO`） |

**唯一改动**：ESM → CJS 机械转换（`import { X } from "./y.js"` → `const { X } = require('./y.js')`；
`export const X =` → `const X =` + 末尾 `module.exports = { X }`）。**逻辑一行没改**。
原 `compute.js`（worker 入口）没有 vendor —— 它的 7 步 actions 由 `index.js` 重新编排。

> 2026-12-26：原先还 vendor 了 `nath.js` / `solver2.js`（DEFOX UI 层的 `SOL2`），但**没接线**
> （没有任何生产代码 require）→ 已删除（同 `defox-ui-helpers.test.js`）。要回来看 git 历史。

## 对外 API

```js
const { computeFaceOrders, inferFaceOrders, faceOrdersToBA0 } = require('./src/solver/defox');
const r = computeFaceOrders(foldData, { side: true, limit: Infinity });
// ok:true  → { faceOrders: [[f, g, ±1], ...], faceMap, numSolutions, ... }
// ok:false → { stage: 'import'|'folded-state'|'cell'|'constraints'|'presolve'|'solve', error, ... }

const v = inferFaceOrders(foldData, partialFaceOrders);   // 部分 FO → CSP 校验/补全
// ok:true  → { faceOrders, numSolutions, ... } ; 矛盾 → { ok:false, stage:'presolve', error:'assign-error' }
```

## 重要行为 / 坑（实测于 2026-12-26）

1. **`M.sort_faces()` 原地按面积降序重排 `faces_vertices`** → DEFOX 输出的 face id 不是输入的下标。
   `computeFaceOrders` 用 faceKey（顶点集合）把 face id **映射回输入 `faces_vertices` 下标**，并返回 `faceMap.defoxToInput`。
2. **输入必须「完整」**：`faces_vertices` 要覆盖所有顶点（否则 `Vf` 有 undefined → `folded-state` 失败）。
   没有 `faces_vertices` 时 DEFOX 会自己按边构面（`X.V_EV_2_VV_FV`），编号是它自己的。
3. **它不解 M/V**：`edges_assignment` 是输入。M/V 不合法 → presolve `assign-error`（带约束类型 + 面号）。
   先跑 `origami solve-mv` 再跑 `origami layer-order`。
4. **F（facet / 黄）线会打崩它**：官方 flat-crane.svg 带 4 条 F 线 → `add_constraint` 里 `BI.get(...)` 为 undefined
   （DEFOX 源码留了 `debugger;`）→ 抛错。剥掉 F 线后同一份 CP 跑通（FO 1069 条）。本模块将 `constraints` 阶段异常
   包成 `{ok:false, stage:'constraints'}`。
5. **`side`**（`+`/`-`）：DEFOX 的「哪一面朝上」开关（`flip_EA` / `flip_Y`）。默认 `true`。
6. **输出语义**：`[f, g, s]`，`s = +1` 表示 f 在 g 上面、`-1` 在下面（与 FOLD v1.2 `faceOrders` 一致；
   `X.edges_Ff_2_FO` 用 `Ff[f2]` 定符号）。

## 许可文本

见同目录 `LICENSE`（原样，未改）。

## 本地补丁（偏离上游）

- **v2.149.0** — `conversion.js` 的 `V_FV_2_VV` 两个 `while` 循环加 visited guard：
  malformed faces（朝向不一致）→ next/prev 图成环 → 原版会无限 `push`（V8 fatal invalid size error）。
- **v2.176.0** — `scripts/defox-revendor.js` 的 `LOCAL_PATCHES` 会在重转后**自动重打**本地补丁（DEFOX_DEBUG_T 诊断 + V_FV_2_VV visited guard）；dry-run 9/9 same。
- **v2.178.0** — `L_eps_2_V_EV_EL` 的 `seg_comp`：加 `if (si === sj) return 0;` 与 `pi != null`（原 `pi != undefined` 对 `null` 为 false）→ 恢复自反性（self-compare = 0）。⚠️ 也在 `LOCAL_PATCHES` 之外（未纳入 revendor）—— 重转时需重打。
- `DEFOX_DEBUG_T=1`：`L_eps_2_V_EV_EL` 的 `T.length != 0` 分支倒出残留段（诊断用，env 开关）。
