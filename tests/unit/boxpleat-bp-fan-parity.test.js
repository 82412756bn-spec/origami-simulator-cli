/**
 * BP fan parity — the durable regression net for the BoxPleating Studio port.
 *
 * Runs the 23-fan × 24-permutation × 2-sign × 2-transpose corpus (2208 cases)
 * through our `Repository` and compares against `tests/parity/golden.txt`,
 * which was generated from BP Studio's own output (upstream
 * `bp-studio/box-pleating-studio`, see `tests/parity/README.md`).
 *
 * Each golden line is
 *   fan|ids|s|t|configs|structures|sha256(cfgs)[:16]
 * where `cfgs` is the order-independent digest of the configuration geometry
 * (pattern counts + normalized ridge sets) and `structures` is the
 * human-readable summary from BP's oracle (`describeFan`).
 *
 * History: before v2.130.0 this comparison compared *counts only* — the ridge
 * normalization read `l.x1` on a BP `ILine`, which is `[IPoint, IPoint]`, so
 * every ridge serialized as `NaN,NaN` on both sides. See the header of
 * `tests/parity/fanParity.js`.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { runCorpus } = require('../parity/fanParity');

const GOLDEN = path.join(__dirname, '..', 'parity', 'golden.txt');

describe('BP fan parity (2208 cases, golden from BP Studio)', () => {
  const golden = fs
    .readFileSync(GOLDEN, 'utf8')
    .trim()
    .split('\n');
  const ours = runCorpus();

  it('corpus size matches the golden', () => {
    expect(ours.length).toBe(2208);
    expect(golden.length).toBe(2208);
  });

  it('every case matches BP (configs + structures + geometry digest)', () => {
    const diffs = [];
    for (let i = 0; i < golden.length; i++) {
      if (ours[i] !== golden[i]) {
        diffs.push(`case ${i}:\n  ours  ${ours[i]}\n  golden ${golden[i]}`);
        if (diffs.length >= 10) break;
      }
    }
    expect(diffs).toEqual([]);
  });
});
