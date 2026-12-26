/**
 * 共享类型：求解器结果（GOALS M0 — `src/types/` 接口层）
 *
 * 对应实现：
 *   - `src/boxpleat/assignment.js` → solveAssignment（solve-mv）
 *   - `src/solver/defox/index.js`  → computeFaceOrders / inferFaceOrders（layer-order）
 *   - `src/utils/face-orders.js`   → analyzeFaceOrders（G5c）
 */

/** M/V 赋值求解结果（solveAssignment 的返回） */
export interface AssignmentResult {
  feasible: boolean;
  reason: string;
  /** 每条边的赋值：'M' | 'V' | 'F' | 'B' | 'U' */
  assignments?: string[];
  edgeValues?: number[];
  vertices?: unknown[];
  infeasibleVertices: { vertex: number; reason: string }[];
  selfCheck?: unknown[];
  stats: {
    verticesTotal: number;
    constrainedVertices: number;
    infeasibleVertices: number;
    edgesTotal: number;
    edgesAssigned: number;
    nodes: number;
  };
}

/** FOLD v1.2 faceOrders 的自洽检查结果（analyzeFaceOrders） */
export interface FaceOrdersCheck {
  invalid: number;
  self: number;
  conflict: number;
  cycle: boolean;
  pairs: number;
}

/** computeFaceOrders 的成功返回 */
export interface FaceOrdersOk {
  ok: true;
  /** [[f,g,s]]，face id 为**输入 faces_vertices 下标**（useRemap 时）*/
  faceOrders: FaceOrder[];
  faceOrdersRaw?: FaceOrder[];
  faceMap?: { defoxToInput: number[] } | null;
  unmapped?: number | null;
  facesUsed: number;
  numSolutions: string;
  perComponentSolutions: number[];
  components: number;
}

/** computeFaceOrders 的失败返回（分阶段） */
export interface FaceOrdersErr {
  ok: false;
  stage: 'import' | 'folded-state' | 'cell' | 'constraints' | 'presolve' | 'solve' | 'input';
  error: string;
  detail?: string;
  undefVf?: number;
  constraint?: string;
  faces?: number[];
  conflict?: unknown;
  component?: unknown;
}

export type FaceOrdersResult = FaceOrdersOk | FaceOrdersErr;

/** pipeline 的一个门 */
export interface PipelineGate {
  name: string;
  ok: boolean;
  detail: string;
}
