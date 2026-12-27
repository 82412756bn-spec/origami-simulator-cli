/**
 * 面片（faces）重叠检测
 *
 * 背景：下游折叠模拟假定面片是纸的划分（互不重叠），重叠会让层序/厚度计算失真。
 */
const { detectFaceOverlaps } = require('../../src/utils/face-overlap');

describe('面片重叠检测', () => {
  test('两个完全重合的面 → 判为重叠', () => {
    const fold = {
      vertices_coords: [[0, 0], [1, 0], [1, 1], [0, 1]],
      faces_vertices: [[0, 1, 2, 3], [0, 1, 2, 3]],
    };
    const r = detectFaceOverlaps(fold);
    expect(r.faces).toBe(2);
    expect(r.overlaps.length).toBe(1);
    expect(r.ok).toBe(false);
  });

  test('两个相邻不重叠的面 → 通过', () => {
    const fold = {
      vertices_coords: [[0, 0], [1, 0], [1, 1], [0, 1], [2, 0], [2, 1]],
      faces_vertices: [[0, 1, 2, 3], [1, 4, 5, 2]],
    };
    const r = detectFaceOverlaps(fold);
    expect(r.overlaps.length).toBe(0);
    expect(r.ok).toBe(true);
  });

  test('没有 faces → 不报错', () => {
    const r = detectFaceOverlaps({ vertices_coords: [[0, 0], [1, 1]], faces_vertices: [] });
    expect(r.faces).toBe(0);
    expect(r.ok).toBe(true);
  });

  test('浮点噪声 sliver（重叠面积/面面积 ≈ 1e-14）→ 不算重叠（v2.170.0 相对阈值）', () => {
    // 两个 1000×1000 的方块，只差 1e-11（重叠面积 1e-8）→ 之前 minOverlapArea=1e-9 会误判
    const fold = {
      vertices_coords: [[0, 0], [1000, 0], [1000, 1000], [0, 1000],
        [1000 - 1e-11, 0], [2000, 0], [2000, 1000], [1000 - 1e-11, 1000]],
      faces_vertices: [[0, 1, 2, 3], [4, 5, 6, 7]],
    };
    const r = detectFaceOverlaps(fold);
    expect(r.overlaps.length).toBe(0);
    expect(r.ok).toBe(true);
  });

  test('真重叠（面积 1e-3 / 1e0 = 1e-3，远大于相对阈值）→ 仍判重叠', () => {
    const fold = {
      vertices_coords: [[0, 0], [1, 0], [1, 1], [0, 1], [0.999, 0], [2, 0], [2, 1], [0.999, 1]],
      faces_vertices: [[0, 1, 2, 3], [4, 5, 6, 7]],
    };
    const r = detectFaceOverlaps(fold);
    expect(r.overlaps.length).toBe(1);
    expect(r.ok).toBe(false);
  });
});
