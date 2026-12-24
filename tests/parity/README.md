# Fan parity harness (BP Studio oracle)

This directory holds the durable half of the BoxPleating Studio parity
check: the fan corpus, our side of the comparison, and the expected
output generated from BP Studio.

```
fanParity.js     corpus + our side of the comparison (normLine, describeFan, runner)
golden.txt       expected output, generated from BP Studio (2208 lines)
```

The runner is used by `tests/unit/boxpleat-bp-fan-parity.test.js`, which
asserts that every one of the 2208 cases matches.

## The corpus

23 fan layouts × 24 permutations of the flap ids × 2 signs × 2
transpose/reflect transformations = **2208 cases**. The fans are the same
as BP's `test/parity_fans.ts`; each case is a small tree of four flaps
whose overlaps must be resolved into valid origami configurations.

Each golden line is:

```
fan|ids|s|t|configs|structures|sha256(cfgs)[:16]
```

- `configs` — how many configurations the repository produced
- `structures` — a human-readable summary of each configuration
  (BP's oracle `describeFan`, ported in `fanParity.js`)
- `sha256(cfgs)` — digest of the configuration geometry: pattern counts
  plus the normalized ridge sets, **sorted** so that the comparison is
  independent of configuration ordering (an implementation detail; the
  geometry is what must match)

## ⚠️ The `ILine` trap

BP's `ILine` is `[IPoint, IPoint]` — an array of two `{x, y}` points —
**not** `{x1, y1, x2, y2}`.

An earlier version of this harness read `l.x1 / l.y1`, which is
`undefined` on an array. Every ridge therefore serialized as
`NaN,NaN` — **on both sides**, so the comparison silently degraded to
"compare counts only" and reported a meaningless ~50% parity.

Note *why* it degraded rather than failing: the comparison is a
**string** comparison (geometry → JSON → sha256 → string `===`). `"NaN,NaN"`
=== `"NaN,NaN"` is true, so the broken geometry compared as *equal*.
With a numeric `===` the same bug would have produced ~0% parity
instead, because `NaN !== NaN`.

`fanParity.js` `normLine` reads `l[0].x / l[0].y` / `l[1].x / l[1].y`.
If you ever change it, the check stops being a geometry check.

## Regenerating `golden.txt`

BP Studio's source is **not vendored** here. It is an upstream checkout
of [`bp-studio/box-pleating-studio`](https://github.com/bp-studio/box-pleating-studio)
(MIT), currently at `/tmp/bps` (v0.8.8). To regenerate:

1. Clone the upstream repo to `/tmp/bps` and check out the commit the
   port was written against.
2. Add a path alias for `shared/*` to `tsconfig.json` — BP's oracle
   imports use bare `core/...` and `shared/...` specifiers, which need
   `baseUrl`/`paths` to resolve:

   ```json
   { "compilerOptions": { "baseUrl": ".", "paths": {
       "core/*": ["./src/core/*"], "shared/*": ["./src/shared/*"] } } }
   ```

3. Run BP's oracle, which writes one JSON record per case:
   ```
   npx tsx --tsconfig tsconfig.json test/parity_fans.ts > /tmp/parity_bp.json
   ```
4. Reduce it to the golden line format:

   ```js
   const crypto = require('crypto');
   const bp = JSON.parse(require('fs').readFileSync('/tmp/parity_bp.json', 'utf8'));
   const rows = bp.map((r) => {
     const cfgs = JSON.stringify((r.cfgs || []).map((c) => ({
       p: c.patterns,
       pr: (c.patternRidges || []).slice().sort(),
       ur: (c.unionRidges || []).slice().sort(),
     })));
     return [
       r.fan, r.ids, r.s, r.t ? 1 : 0, r.configs,
       (r.structures || []).slice().sort().join(' '),
       crypto.createHash('sha256').update(cfgs).digest('hex').slice(0, 16),
     ].join('|');
   });
   require('fs').writeFileSync('tests/parity/golden.txt', rows.join('\n') + '\n');
   ```

5. Run the test: `npx jest tests/unit/boxpleat-bp-fan-parity.test.js`

Note that BP's oracle takes the repository of the **`1,2,3,4` stretch**,
not of all valid junctions (`State.$stretches.get("1,2,3,4")`). A junction
between two other flaps can belong to a different stretch, and including
it would change the joint's widths — and hence `describeFan`'s
`isMiddle`. `fanParity.js` uses `stretch.buildStretches` for the same
reason.

## History of the numbers (why they differ)

Several different numbers have been quoted for "fan parity" over this
work. They are **not** interchangeable — each was measured with a
different instrument and/or against a different code revision. This
section pins each one down, so a stale figure is never quoted as a
baseline.

| figure | measured when | instrument | code revision | meaning |
|---|---|---|---|---|
| "~50%" | before 2026-12-24 | **broken instrument**: the comparison read `l.x1` on BP's `ILine` (an array of two points), so **both** sides serialized every ridge as `NaN,NaN`. String comparison made `NaN,NaN` equal to `NaN,NaN`, so geometry compared as *equal* and the check degraded to comparing counts only. | v2.128.1 | meaningless — counts only |
| 47.8% (1056/2208) | 2026-12-24, before the harness moved into the repo | instrument **fixed** (geometry now compared), but the **old harness**: every valid junction into one Repository (no stretch grouping) and **no `describeFan`**, so its `structures` field was empty. **几何与当前 harness 完全一致**（实测 0 例不同）；structures 全空 ⇒ 逐行必不等。 | v2.128.1 | not comparable to the current harness |8) | 2026-12-24, before the harness moved into the repo | instrument **fixed** (geometry now compared), but the **old harness**: every valid junction into one Repository (no stretch grouping) and **no `describeFan`**, so its `structures` field was empty and its geometries differed on 0 cases (见 old_harness_measure.js，几何完全一致) v2.128.1 | not comparable to the current harness |
| 30.4% (672/2208) | 2026-12-24 | **current** harness + current golden | v2.128.1 | **the comparable pre-fix figure** |
| 82.6% (1824/2208) | 2026-12-24 | current harness + current golden | v2.129.0 (one root cause fixed) | intermediate |
| 100% (2208/2208) | 2026-12-24 | current harness + current golden | v2.129.1 (all root causes fixed) | current |

**"12/92" also has two meanings** — the string alone is ambiguous:

- **"12/92 as a void figure"** — the old instrument's reading; void
  because it came from the broken comparison.
- **"12/92 as measured metric B / C"** — the *current* harness's
  pre-fix measurement: 12 of 92 groups had all 24 permutations matching
  BP (and produced a single geometry digest). This is a **live,
  comparable figure** and is what the pre-fix column of the metrics
  table below refers to.

Note that the *pre-fix* harness was never committed, so its exact
behaviour is reconstructed by `scripts/old_harness_measure.js` (which
rebuilds "no stretch grouping + no `describeFan`" from the committed
harness). That reconstruction shows the old harness's geometry was in
fact **identical** to the current one; the only difference was the empty
`structures` field.

## Known gap: `pathsOverlap` vs BP's `Overlap.$test`

`hasOverlappingDevices` in `src/boxpleat/bp/configuration.js` uses
`pathsOverlap` (`src/boxpleat/bp/path.js`) where BP uses the sweep-line
`Overlap.$test`. The two agree on the cases we can check
(`tests/unit/boxpleat-bp-path-overlap.test.js`): containment in either
direction, partial crossing, edge-touch-only and disjoint.

They can still differ on **degenerate input** — three known surfaces:

1. **Self-intersecting contours** — BP's `Overlap.$test` documentation
   states that for self-intersecting input "the algorithm will always
   return true"; JS's hand-written test has no such guarantee.
2. **A vertex lying exactly on the other polygon's boundary** — JS's
   `strictlyInside` excludes boundary vertices, BP uses a sweep-line
   inside-flag.
3. **Contour orientation** — BP's `Overlap.$test` documents the
   assumption "the inputs are oriented in clockwise direction"; JS's
   `pathsOverlap` makes no such assumption. Two polygons that overlap
   but are wound in opposite directions can therefore be classified
   differently.

No such case occurs in the 2208-case corpus.

Porting BP's `Overlap.$test` is a separate piece of work (new sweep-line
port + its own tests) and was deliberately **not** done here.

## Current state

All **2208** cases match BP: configuration counts, structure summaries
and geometry digests.

## Provenance of `golden.txt`

`golden.txt` was **generated by BP Studio's side**, not by us — it is the
upstream output, reduced to the line format above. Specifically:

- Upstream: `bp-studio/box-pleating-studio`, commit
  `44e77d444dad0e892fb878c787b71c77841d0eea` (v0.8.8), MIT.
- Oracle: `test/parity_fans.ts` in that checkout, run as
  `npx tsx --tsconfig tsconfig.oracle.json test/parity_fans.ts`
  (its `core/...` / `shared/...` bare imports need `baseUrl` + `paths`).
- The oracle's 2208 JSON records carry `cfgs[].patternRidges` /
  `unionRidges` (the **geometry**) and `structures`; those were reduced
  to the golden line format.

**This repository does not contain BP's source.** Regenerating
`golden.txt` therefore requires an external checkout of the upstream
repo at the commit above. The golden file itself is committed, so the
*check* runs offline and forever — only *regeneration* needs the
upstream tree. `tests/unit/boxpleat-bp-fan-parity.test.js` asserts the
golden file's sha256 and size, so a silent edit to the baseline cannot
pass unnoticed.

All numbers below use the **same** measurement: this harness + the golden
file, against the code revision named. (Earlier numbers quoted elsewhere
under a *different* harness — one that did not group junctions into
stretches — are not comparable; see the table's note column.)

| Milestone | Parity (current harness + current golden) | Note |
|---|---|---|
| v2.128.1 (before the fixes) | 30.4% (672/2208) | see the group structure below |
| v2.129.0 | 82.6% (1824/2208) | gadget offset was never applied to its pieces |
| v2.129.1 | **100% (2208/2208)** | `hasOverlappingDevices` counted edge contact as overlap |
| v2.130.0 | 100% (2208/2208) | harness moved into the repo (structures now compared too) |

Figures from other instruments (the broken one, the old un-committed
harness) are listed in *History of the numbers* above — do not mix them
with this table.

> **Earlier intermediate numbers (47.8% / 82.6% / 12/92) are void.** They
> came either from the degenerate instrument (geometry serialized as
> `NaN,NaN`) or from the older harness that did not group junctions into
> stretches. Only the rows above are comparable.

### Group structure of the pre-fix run

A *group* is one `(fan, sign, transpose)` cell, containing the 24
permutations of the flap ids. With the pre-fix code (v2.128.1) and this
harness, against the same BP golden:

| group outcome | groups | cases |
|---|---|---|
| all 24 permutations match BP | 12 | 12 × 24 = 288 |
| 6 of 24 permutations match BP | 64 | 64 × 6 = 384 |
| 0 of 24 permutations match BP | 16 | 16 × 24 = 384 |
| **total** | **92** | **672 / 2208 = 30.4%** |

The 12 fully-matching groups are exactly the fans that are unaffected by
the id permutation (F01, F09, F16). The 64 partial groups are the fans
whose result depended on whether the center-flap node came first in the
id order — the symptom that was misread as an "enumeration gap".

### The three metrics

`scripts/metric_check.js` measures this. It prints the sha256 of both the
harness and the golden file it used, so a measurement can be tied to
specific file content — and so the pre-fix and post-fix runs can be
shown to use the *same* harness.

| metric | definition | pre-fix | post-fix |
|---|---|---|---|
| **A** | cases matching the BP golden | 672/2208 = 30.4% | 2208/2208 = 100% |
| **B** | groups whose 24 permutations **all** match BP | 12/92 | 92/92 |
| **C** | groups whose 24 permutations yield **one** geometry digest | 12/92 (80 groups multi-valued) | **92/92 (0 multi-valued)** |

**Metric C is the strict permutation-invariance test.** After the fixes,
all 92 groups collapse to a *single* geometry digest — the output no
longer depends on the order the flaps were handed in at all. Before the
fixes, 80 groups still produced several different digests, i.e. the
output still depended on the input order. That is also the rigorous
form of "F01/F09/F16 are unaffected by the permutation": they are exactly
the 12 groups whose metric C was already 1.

Reproduce:

```sh
node scripts/metric_check.js                    # current tree
git worktree add --detach /tmp/t088_base 77888ef
mkdir -p /tmp/t088_base/tests && cp -r tests/parity /tmp/t088_base/tests/
node scripts/metric_check.js /tmp/t088_base    # pre-fix tree
```