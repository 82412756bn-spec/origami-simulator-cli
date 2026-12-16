# 包装线 Showcase（5 盒型）

> 每个目录都是 `origami template deliver <name> --output-dir showcase/<name> --render-width 480 --render-height 360`
> 的真实产物（fold · dieline SVG/DXF/PDF · 平铺渲染 · 3D 折起渲染 · preview.html）。
> 尺寸用的是 CLI 默认值（100×60×30 mm；tube = diameter 30 × height 60）。
> 结构/公式/实测数字见 [`docs/PACKAGING.md`](../docs/PACKAGING.md)。

| 盒型 | 中文 | 刀模图（SVG） | 3D 折起 mockup | 平铺渲染 | preview |
|---|---|---|---|---|---|
| `folding-carton` | 折叠纸盒（tuck-end） | [svg](folding-carton/folding-carton.dieline.svg) | ![fc](folding-carton/folding-carton.folded.render.png) | [png](folding-carton/folding-carton.render.png) | [html](folding-carton/folding-carton.preview.html) |
| `mailer` | 邮寄盒（tuck-top） | [svg](mailer/mailer.dieline.svg) | ![mailer](mailer/mailer.folded.render.png) | [png](mailer/mailer.render.png) | [html](mailer/mailer.preview.html) |
| `pizza` | 披萨盒（一体式） | [svg](pizza/pizza.dieline.svg) | ![pizza](pizza/pizza.folded.render.png) | [png](pizza/pizza.render.png) | [html](pizza/pizza.preview.html) |
| `aircraft` | 飞机盒 | [svg](aircraft/aircraft.dieline.svg) | ![aircraft](aircraft/aircraft.folded.render.png) | [png](aircraft/aircraft.render.png) | [html](aircraft/aircraft.preview.html) |
| `tube` | 圆柱管盒 | [svg](tube/tube.dieline.svg) | —（曲面体，无 3D） | [png](tube/tube.render.png) | [html](tube/tube.preview.html) |

## 每个目录里有什么

```
<name>.fold                 刀模 FOLD（机器可读；edges_assignment B/M/V）
<name>.dieline.svg          可打印刀模图（黑=切、红=M、蓝=V）
<name>.dieline.dxf          AutoCAD R12 DXF（激光/CNC）
<name>.dieline.pdf          PDF 切割图
<name>.render.png           平铺刀模 PBR 渲染
<name>.folded.fold          折起后的 3D FOLD（tube 无）
<name>.folded.render.png    3D 折起盒型 mockup（tube 无）
<name>.preview.html         本地预览页（刀模图 + 渲染 + 文件清单）
```

## 复现

```bash
origami template deliver mailer --output-dir ./out --render-width 480 --render-height 360
# 或看结构参数
origami template info mailer
```

> 注：这些盒型是**常见盒型的几何近似**（非经压痕/压切验证的量产刀模），投产前须按印刷厂要求校对。
