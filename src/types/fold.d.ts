/**
 * 共享类型：FOLD 文件（GOALS M0 — `src/types/` 接口层）
 *
 * 字段来源：FOLD v1.0–1.2 规范（origami.fold / file_spec）＋本仓库实际读写的位置：
 *   - `vertices_coords` / `edges_vertices` / `faces_vertices`：fold-analyzer、crease-pattern-2d、defox IO
 *   - `edges_assignment`：'B' | 'M' | 'V' | 'F' | 'U'（isBorderEdge / enumerateVertexPatterns）
 *   - `edges_foldAngle`：度数（±180 山／谷；0 平）
 *   - `faceOrders`：FOLD v1.2，`[[f, g, s]]`（layer-order 写；pickFaceOrders 读）
 *   - `face_orders`：本仓库 analyzer 的旧字段名——**逐面整数层号数组**（不是 FOLD 规范的 faceOrders）
 *   - `vertices_edges`：FOLD v1.2 邻接表
 */

/** 顶点坐标：2D 或 3D */
export type Point2 = [number, number];
export type Point3 = [number, number, number];
export type Point = Point2 | Point3;

/** FOLD v1.2 faceOrders 一步：s=+1 f 在 g 上；-1 f 在 g 下；0 未知 */
export type FaceOrder = [number, number, -1 | 0 | 1];

/** 边赋值 */
export type EdgeAssignment = 'B' | 'M' | 'V' | 'F' | 'U';

export interface FoldData {
  file_spec?: string;
  file_creator?: string;
  file_classes?: string[];
  vertices_coords?: Point[];
  edges_vertices?: [number, number][];
  edges_assignment?: EdgeAssignment[];
  edges_foldAngle?: number[];
  faces_vertices?: number[][];
  /** FOLD v1.2 面层序（layer-order 写；`[[f,g,s]]`） */
  faceOrders?: FaceOrder[];
  /** 旧字段：逐面整数层号（fold-analyzer analyzeLayers 原读这个）*/
  face_orders?: number[];
  vertices_edges?: number[][];
  metadata?: Record<string, unknown>;
  [key: string]: unknown;
}

/** 顶点坐标表 + 边表 → 拓扑 */
export interface CreasePattern {
  vertices_coords: Point[];
  edges_vertices: [number, number][];
  edges_assignment?: EdgeAssignment[];
  faces_vertices?: number[][];
}

/** 折叠态（3D 坐标，FOLD 的 folding frame） */
export interface FoldedState extends CreasePattern {
  /** 顶点 3D 坐标（z 为层深） */
  vertices_coords: Point3[];
}
