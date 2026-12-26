/**
 * Unit tests for src/utils/face-orders.js — faceOrders 自洽检查
 *
 * 判据：invalid / self / conflict / cycle 四类各能抓到。
 */

'use strict';

const { analyzeFaceOrders, faceOrdersToLayers } = require('../../src/utils/face-orders');

describe('analyzeFaceOrders — faceOrders 自洽检查', () => {
  test('valid: 一条顺序链 → 全 0 / 无环', () => {
    const r = analyzeFaceOrders([[0, 1, 1], [1, 2, 1], [0, 2, 1]], 3);
    expect(r).toMatchObject({ invalid: 0, self: 0, conflict: 0, cycle: false });
    expect(r.pairs).toBe(3);
  });

  test('invalid: 面 id 越界 / 符号非法 / 非 3 元组', () => {
    const r = analyzeFaceOrders([[0, 99, 1], [0, 1, 5], [0, 1]], 3);
    expect(r.invalid).toBe(3);
  });

  test('self: f === g', () => {
    const r = analyzeFaceOrders([[1, 1, 1]], 3);
    expect(r.self).toBe(1);
  });

  test('conflict: 同一对同时被断言 上/下', () => {
    const r = analyzeFaceOrders([[0, 1, 1], [0, 1, -1]], 3);
    expect(r.conflict).toBe(1);
  });

  test('cycle: 传递性矛盾 0>1>2>0', () => {
    const r = analyzeFaceOrders([[0, 1, 1], [1, 2, 1], [2, 0, 1]], 3);
    expect(r.cycle).toBe(true);
    expect(r.conflict).toBe(0);
  });

  test('s = 0（未知）不参与图；空/缺失不崩', () => {
    expect(analyzeFaceOrders([[0, 1, 0]], 3)).toMatchObject({ invalid: 0, cycle: false, pairs: 0 });
    expect(analyzeFaceOrders(undefined, 3)).toMatchObject({ invalid: 0, cycle: false });
  });
});

describe('faceOrdersToLayers — FOLD v1.2 faceOrders → 每面层号', () => {
  test('sample-crane 全序 2>0>3>1 → 1:1 / 3:2 / 0:3 / 2:4', () => {
    const fo = [[0, 1, 1], [0, 2, -1], [3, 0, -1], [1, 2, -1], [3, 1, 1], [3, 2, -1]];
    const l = faceOrdersToLayers(fo, 4);
    expect(l[1]).toBe(1);
    expect(l[3]).toBe(2);
    expect(l[0]).toBe(3);
    expect(l[2]).toBe(4);
  });

  test('无约束 → 全 1；有环 → null', () => {
    expect(faceOrdersToLayers([], 3)).toEqual([1, 1, 1]);
    expect(faceOrdersToLayers([[0, 1, 1], [1, 2, 1], [2, 0, 1]], 3)).toBeNull();
  });
});
