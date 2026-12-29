# M6-46 Vf 传播失败根因诊断（只读，84 例）

输入：M6-44 修复后的 84 个 FOLD（/tmp/fix84），与 M6-45 诊断一致。

## 根因矩阵（62 vf-undefined）

| 类别 | 文件数 |
|---|---:|
| A dangling（有未覆盖顶点） | 45（其中 44 带 deg-1） |
| B face_graph（未覆盖=0 但 undefVf>0：面图不连通） | 13 |
| C downstream（undefVf=0，后续阶段所致） | 4 |

## A. 悬挂结构（45 例）

- 45/45 的未覆盖子图是森林（is_tree=true）
- tree-branch: 39 · bridging（某个未覆盖分量附着 >=2 个顶点）: 6
- 在 44 个含 deg-1 的案例中：**33 例 = 纯单附着点悬挂树**；6 例 bridging；5 例另有「无附着点」的未覆盖分量

## B. 面图连通性（13 例）

- 13/13 face_components > 1（按共享边建面邻接图 → 不连通）
- 13/13 存在「仅共享顶点、不共享边」的面接触（vertex_only_contact > 0）
- 5/13 顶点-边图本身也不连通（ve_components > 1）
- 每个文件的面图分量与顶点/边集合见 face-connectivity.json

## C. 后续阶段失败（4 例，undefVf 在裸 V_FV_EV_EA_2_Vf_Ff 为 0）

| 文件 | 首次产生 vf-undefined 的阶段 | 细节 |
|---|---|---|
| Curved/curvedcrease2 | IO 导入的「全 B 边面过滤」 | F 48→47，undefVf 2 |
| Polygami/polygamiCross | 同上 | F 105→104，undefVf 4 |
| Tessellations/langWedgeDoubleFaced | 同上 | F 231→230，undefVf 19 |
| Kirigami/miyamotoTower | normalizeFaces | F 121→144、E 272→292，undefVf 3 |

## 回答

1. 44 个含 deg-1 的案例中：**33** 属于纯悬挂支路（单附着点树）；6 是 bridging；5 另有非附着分量。
2. 悬挂结构连接「不同有效面区域」的：**6**（bridging，附着 >=2 个顶点）。
3. 13 个面图不连通案例中，**13/13** 存在共享顶点但不共享边（另 5 例顶点-边图也不连通）。
4. 4 个 undefVf=0 案例：3 例在 IO 导入的 B 边界面过滤（丢 1 个面）；1 例（miyamotoTower）在 normalizeFaces 之后。
5. 最明确、可验证的修复路径：C 组（IO 的 B 边界面过滤 / normalizeFaces）—— 规则单一、可加测试；其次是 B 组（面图仅共享顶点，需要面重建/拓扑化）；A 组（悬挂树）需要剪枝策略。
