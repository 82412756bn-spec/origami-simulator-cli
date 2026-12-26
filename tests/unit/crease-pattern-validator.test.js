/**
 * Unit tests for `src/utils/crease-pattern-validator.js`
 * （之前 0.35% 覆盖 → 补基础用例）
 */
'use strict';

const fs = require('fs');
const path = require('path');
const CreasePatternValidator = require('../../src/utils/crease-pattern-validator');

const CRANE = JSON.parse(fs.readFileSync(path.join(__dirname, '../../examples/sample-crane.fold'), 'utf8'));

describe('crease-pattern-validator · validate()', () => {
  test('sample-crane 通过（valid:true, 0 errors），summary 数字对', () => {
    const v = new CreasePatternValidator();
    const r = v.validate(CRANE);
    expect(r.valid).toBe(true);
    expect(r.errors).toHaveLength(0);
    expect(r.summary.vertices).toBe(5);
    expect(r.summary.edges).toBe(8);
    expect(r.summary.faces).toBe(4);
    expect(r.summary.mountainFolds).toBe(2);
    expect(r.summary.valleyFolds).toBe(2);
    expect(r.summary.boundaryEdges).toBe(4);
  });

  test('validateFormat：空对象 → 多个「缺少必需字段」', () => {
    const v = new CreasePatternValidator();
    v.validateFormat({});
    expect(v.errors.length).toBeGreaterThanOrEqual(4);
    expect(v.errors.join('\n')).toMatch(/缺少必需字段/);
  });
});

describe('crease-pattern-validator · faceOrders / edgeOrders', () => {
  const base = { faces_vertices: [[0, 1, 2], [1, 2, 3]], edges_vertices: [[0, 1], [1, 2], [2, 0]] };

  test('valid faceOrders → 记 warning（不 error）', () => {
    const v = new CreasePatternValidator();
    v.validateFaceOrders({ ...base, faceOrders: [[0, 1, 1]] });
    expect(v.errors).toHaveLength(0);
    expect(v.warnings.join('\n')).toMatch(/1 个有效层级关系/);
  });

  test('invalid faceOrders（面 id 越界 / 层值非法）→ error', () => {
    const v = new CreasePatternValidator();
    v.validateFaceOrders({ ...base, faceOrders: [[0, 999, 1], [0, 1, 5]] });
    expect(v.errors.length).toBeGreaterThanOrEqual(2);
    expect(v.errors.join('\n')).toMatch(/无效面ID|层级值无效/);
  });

  test('faceOrders 但没有 faces_vertices → warning', () => {
    const v = new CreasePatternValidator();
    v.validateFaceOrders({ faceOrders: [[0, 1, 1]] });
    expect(v.errors).toHaveLength(0);
    expect(v.warnings.join('\n')).toMatch(/没有 faces_vertices/);
  });

  test('edgeOrders：valid 通过、invalid 报 error', () => {
    const v1 = new CreasePatternValidator();
    v1.validateEdgeOrders({ ...base, edgeOrders: [[0, 1, 1]] });
    expect(v1.errors).toHaveLength(0);
    expect(v1.warnings.join('\n')).toMatch(/有效/);

    const v2 = new CreasePatternValidator();
    v2.validateEdgeOrders({ ...base, edgeOrders: [[0, 999, 1]] });
    expect(v2.errors.length).toBeGreaterThanOrEqual(1);
    expect(v2.errors.join('\n')).toMatch(/无效边ID/);
  });
});

describe('crease-pattern-validator · theorem / report', () => {
  test('Maekawa / Kawasaki 在 sample-crane 上 0 error', () => {
    const v = new CreasePatternValidator();
    v.validateMaekawaTheorem(CRANE);
    v.validateKawasakiTheorem(CRANE);
    expect(v.errors).toHaveLength(0);
  });

  test('getSummary / generateReport 有内容', () => {
    const v = new CreasePatternValidator();
    const s = v.getSummary(CRANE);
    expect(s.vertices).toBe(5);
    const rep = v.generateReport(CRANE);
    expect(typeof rep).toBe('string');
    expect(rep.length).toBeGreaterThan(10);
  });
});
