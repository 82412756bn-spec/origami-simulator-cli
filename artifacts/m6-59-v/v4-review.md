# V4 — 301 Consistent Faces Anchor 可信度审计

- consistent faces：**301**
- anchor 来源：T 候选按“与 production membership 最小差异”选方向，tie flip=0；因此 anchor 本身使用 production prior，不是独立 ground truth。
- 分类分布：{"anchor_supported_by_independent_geometry":233,"anchor_not_geometry_adjudicable_invalid_face":68}
- candidate 方向的决定性几何支持：**4443**
- flip 方向的支持：**0**
- spot-check 反例：**0**
- 结论：有几何证据的 face 支持 candidate 方向；无决定性证据/无效 face 仍依赖 production prior，不能把“anchored 唯一”误写成“anchor 已验证”。
