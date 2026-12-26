/**
 * `src/types/` — 折纸管线的共享类型（GOALS M0）
 *
 * 用法（JSDoc）：
 *   ```js
 *   // @ts-check
 *   /** @typedef {import('../types').FoldData} FoldData *\/
 *   ```
 *
 * 现状（2026-12-26）：类型层刚建。`tsconfig.json` 的 `include` 只列了
 * `src/types/**` + 两个零错误的零依赖模块（`face-orders.js` / `piece-match.js`）；
 * 全量 `src` 的 `checkJs` 基线是 **346 个错误**（记录在 docs/STATUS.md「技术债」），
 * 逐步扩大 include 修清后再把 include 变成 `src/**`。
 */
export * from './fold';
export * from './solver';
