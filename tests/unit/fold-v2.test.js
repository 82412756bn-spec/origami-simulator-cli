/**
 * Unit tests for `src/utils/fold-v2.js`（FOLD v2.0 extension：detect/validate/upgrade/downgrade）
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { FoldV2, formatValidationResult, formatSummary } = require('../../src/utils/fold-v2');

const CRANE = JSON.parse(fs.readFileSync(path.join(__dirname, '../../examples/sample-crane.fold'), 'utf8'));

describe('FoldV2 · detect / extensions', () => {
  test('detect: 1.1 / 1.2 / 2.0', () => {
    expect(FoldV2.detect({ file_spec: 1.1 })).toEqual({ version: '1.1', isV2: false });
    expect(FoldV2.detect({ file_spec: 1.2 }).version).toBe('1.2');
    expect(FoldV2.detect({ file_spec: 2.0 })).toEqual({ version: '2.0', isV2: true });
  });

  test('isV2 / hasV2Extensions', () => {
    expect(FoldV2.isV2({ file_spec: 2.0 })).toBe(true);
    expect(FoldV2.isV2(CRANE)).toBe(false);
    expect(FoldV2.hasV2Extensions({ faces_color: [] })).toBe(true);
    expect(FoldV2.hasV2Extensions(CRANE)).toBe(false);
  });
});

describe('FoldV2 · upgrade / validate / downgrade', () => {
  test('upgrade → v2 且 validate 通过；downgrade → 1.1 且无 v2 字段', () => {
    const up = FoldV2.upgrade(CRANE);
    expect(up.file_spec).toBe(2);
    expect(FoldV2.isV2(up)).toBe(true);
    expect(FoldV2.validate(up).valid).toBe(true);

    const dn = FoldV2.downgrade(up);
    expect(dn.file_spec).toBe(1.1);
    expect(dn.faces_color).toBeUndefined();
  });
});

describe('FoldV2 · summary / defaults / formatters', () => {
  test('summary + formatValidationResult + formatSummary', () => {
    const up = FoldV2.upgrade(CRANE);
    const s = FoldV2.summary(up);
    expect(s.version).toBe('2.0');
    expect(typeof formatValidationResult(FoldV2.validate(up))).toBe('string');
    expect(formatSummary(up)).toMatch(/FOLD Format/);
  });

  test('defaults 返回含 file_spec 的默认对象', () => {
    expect(FoldV2.defaults(CRANE).file_spec).toBe(1.1);
  });
});
