# Box-pleat design notes (T-066)

Notes collected while building the `src/boxpleat/` pipeline
(stick figure → packing → solving), and their implication for the
underspecified COrigami F.1.1 "pleat construction" step.

## 1. Sources

| Source | What it gives us |
|---|---|
| COrigami, arXiv:2606.26299 (Google DeepMind, 2026-06) | Pipeline: semantic stick figure → discrete rectangle packing → solving (pleats/ridges/hinges) → shaping → folding → VLM feedback. Prose only: **no code, no pseudo-code** for F.1.1. |
| BP Studio (Mu-Tsun Tsai), https://bpstudio.abstreamace.com/ | Open-source box-pleating editor, **MIT licensed**, source at https://github.com/bp-studio/box-pleating-studio |
| Lang & Tsai, *Generalized Offset Pythagorean Stretches in Box-Pleated Uniaxial Bases*, OSME 7 (2018), pp. 591-606 | The theory BP Studio's layout algorithm implements |

## 2. BP Studio core architecture (from `src/core/README.md`, `src/core/design/tasks/README.md`)

```
Tree (structure/lengths) + flap positions/sizes + stretch pattern choices
  → height → balance → structure → AABB hierarchy
  → junctions (incl. invalid junctions)
  → stretches → patterns → trace contours → pattern contours
  → graphics (final CP)
```

Key points:

- Layout is **AABB-based**: every flap/river is an axis-aligned box; junctions are
  rectangles where two flaps overlap.
- The pleat layout comes from **stretch patterns** ("Generalized Offset
  Pythagorean Stretches"), searched in
  `src/core/design/layout/pattern/` (Configuration / Partition / Device /
  Quadrant / Positioner).
- Hinge contours are **traced** from hinge segments (`src/core/design/layout/trace/`),
  not produced by filtering a dense grid (which is what COrigami F.1.1 describes).
- Optimizer (`src/client/plugins/optimizer/`, C++ → WASM): 3 stages —
  pre-solving (continuous SLSQP circle-river packing), fitting to integer grid
  (combinatorial), tidying.

## 3. Implication for our pipeline

1. COrigami F.1.1's "5-step dense-grid pleat filter" has **no public reference
   implementation**. Our two readings gave 0 vs 92 retained segments — the
   semantics cannot be settled from the prose alone.
2. BP Studio's stretch-pattern/contour approach is a **different but published**
   way to derive a box-pleated CP from a tree. Its source is MIT, so it can be
   used as a calibration oracle (valid CPs) and/or ported.
3. Open question recorded for the next step: either (a) re-read COrigami Fig. 5
   / supplementary for the missing filter details, or (b) port BP Studio's
   stretch-pattern layout onto our stick-figure + packing representation.
