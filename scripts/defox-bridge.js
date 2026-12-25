#!/usr/bin/env node
/**
 * defox-bridge.js — 把 DEFOX flat-folder 的 faceOrders 桥回到我们的 FOLD（含 face 映射）
 *
 * 用法：
 *   node scripts/defox-bridge.js <in.fold> [out.fold] [--solve-assign] [--json]
 *
 * 做什么：
 *   1. （可选）--solve-assign：先用 src/boxpleat/assignment 的 M/V 求解器把赋值修好
 *      （DEFOX 不解 M/V；没赋好会在 presolve 报 assign_error）
 *   2. 调 src/solver/defox 的 computeFaceOrders()（vendored DEFOX flat-folder）
 *   3. DEFOX 的 M.sort_faces() 会按面积重排 FV → 用它记录的 faceKey 把
 *      face id 映射回**输入 faces_vertices 的下标**（computeFaceOrders 里做）
 *   4. 给了 out.fold 就把 faceOrders 写进 FOLD（FOLD v1.2: [[f, g, ±1], ...]）
 *
 * 这就是 2026-12-26 试验的「bridge」脚本版：原先在 /tmp 的 harness + 手动映射。
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const { computeFaceOrders } = require(path.join(ROOT, 'src/solver/defox'));
const { solveAssignment, applyAssignment } = require(path.join(ROOT, 'src/boxpleat/assignment'));

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const files = args.filter((a) => !a.startsWith('--'));
const inFile = files[0];
const outFile = files[1];

if (!inFile) {
  console.error('usage: node scripts/defox-bridge.js <in.fold> [out.fold] [--solve-assign] [--json]');
  process.exit(2);
}

let fold = JSON.parse(fs.readFileSync(inFile, 'utf8'));

if (flags.has('--solve-assign')) {
  const res = solveAssignment(fold, { relaxUnsatisfiable: true });
  fold = applyAssignment(fold, res);
  console.log(`M/V assignment: feasible=${res.feasible} reason=${res.reason} assigned=${res.stats.edgesAssigned}/${res.stats.edgesTotal}`);
}

const r = computeFaceOrders(fold);

if (flags.has('--json')) {
  console.log(JSON.stringify({ file: inFile, ...r }, null, 2));
} else if (r.ok) {
  console.log(`ok: faceOrders ${r.faceOrders.length} entries · faces ${r.facesUsed} · solutions ${r.numSolutions}`);
  console.log('faceMap (defox -> input faces_vertices):', JSON.stringify(r.faceMap ? r.faceMap.defoxToInput : null));
  console.log('FO:', JSON.stringify(r.faceOrders));
} else {
  console.log(`FAILED at ${r.stage}: ${r.error}`, JSON.stringify({ ...r, faceOrdersRaw: undefined }));
}

if (outFile && r.ok) {
  fs.writeFileSync(outFile, JSON.stringify({ ...fold, faceOrders: r.faceOrders }, null, 2));
  console.log('wrote', outFile);
}

process.exit(r.ok ? 0 : 1);
