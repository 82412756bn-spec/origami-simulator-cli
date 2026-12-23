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

## Current state

All **2208** cases match BP: configuration counts, structure summaries
and geometry digests.

| Milestone | Parity | Note |
|---|---|---|
| before v2.129.0 | 47.8% | count-only comparison (see the ILine trap) |
| v2.129.0 | 82.6% | gadget offset was never applied to its pieces |
| v2.129.1 | 100% | `hasOverlappingDevices` counted edge contact as overlap |
| v2.130.0 | 100% | harness moved into the repo (structures now compared too) |
