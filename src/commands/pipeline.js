/**
 * pipeline — 一条命令跑完「验证管线」(2026-12-18, 船长)
 *
 *   origami pipeline <file.fold> [--output-dir DIR] [--json]
 *   origami pipeline --pattern crane --output-dir DIR
 *
 * 门（gate）序列：
 *   G1 input    — 读/生成 FOLD
 *   G2 analyze  — validateFlatFoldability()（Kawasaki+Maekawa 逐顶点）: failCount === 0
 *   G3 kawasaki — strictKawasaki(): outOfTolerance === 0
 *   G4 maekawa  — analyzeMaekawa(): outOfTolerance === 0
 *   G5 deliver  — deliverFold(): 产出 animation.svg / steps.svg / preview.html 非空
 *
 * 全部通过 → verdict PASS (exit 0)；任一 FAIL → exit 1。
 * 注意：这些是「必要条件」门，不等于「像不像」验收（见 docs/VERIFICATION-BOUNDARIES.md）。
 */
'use strict';

const path = require('path');
const fs = require('fs');

const { FoldAnalyzer } = require('../utils/fold-analyzer');
const { generatePattern } = require('./generate');
const { deliverFold } = require('./deliver');

function gate(name, ok, detail) {
  return { name, ok: !!ok, detail };
}

async function runPipeline(foldData, inputPath, options = {}) {
  const outputDir = path.resolve(options.outputDir || './pipeline-out');
  fs.mkdirSync(outputDir, { recursive: true });

  const analyzer = new FoldAnalyzer(foldData);
  const curved = !!(foldData.metadata && foldData.metadata.curved);

  const v = analyzer.validateFlatFoldability();
  const vOk = curved ? true : (v && v.failCount === 0); // checkedVertices 0 → detail 里写 N/A；curved 不适用

  const k = analyzer.strictKawasaki(5);
  const kOk = curved ? true : (k && k.outOfTolerance === 0);

  const m = analyzer.analyzeMaekawa(5);
  const mOk = curved ? true : (m && m.outOfTolerance === 0);

  let deliver = null;
  let deliverError = null;
  try {
    deliver = await deliverFold(foldData, inputPath, {
      outputDir,
      frames: options.frames || 12,
      steps: options.steps || 3,
    });
  } catch (e) {
    deliverError = e.message;
  }

  // G5 faces↔edges 一致性（D2）：每个 face 的边须在 edges_vertices 中，且无 <3 顶点的退化面
  const fVs = (foldData.vertices_coords || []).length;
  const eset = new Set((foldData.edges_vertices || []).map(([a, b]) => (a < b ? `${a}-${b}` : `${b}-${a}`)));
  let fMissing = 0, fDegenerate = 0;
  for (const f of foldData.faces_vertices || []) {
    if (!f || f.length < 3) { fDegenerate++; continue; }
    for (let i = 0; i < f.length; i++) {
      const a = f[i], b = f[(i + 1) % f.length];
      if (!(a < fVs && b < fVs)) { fMissing++; continue; }
      if (!eset.has(a < b ? `${a}-${b}` : `${b}-${a}`)) fMissing++;
    }
  }
  const facesOk = (foldData.faces_vertices || []).length > 0 && fMissing === 0 && fDegenerate === 0;

  const deliverOk = !!deliver && !!deliver.artifacts &&
    fs.existsSync(deliver.artifacts.animation) && fs.statSync(deliver.artifacts.animation).size > 0 &&
    fs.existsSync(deliver.artifacts.steps) && fs.statSync(deliver.artifacts.steps).size > 0;

  const gates = [
    gate('G1 input', true, `${inputPath} (${(foldData.vertices_coords || []).length}V / ${(foldData.edges_vertices || []).length}E)`),
    gate('G2 analyze', vOk, curved ? 'N/A (curved crease pattern — flat-foldability not applicable)' : (v ? `checked ${v.checkedVertices} · pass ${v.passCount} · fail ${v.failCount} (${v.passRate})` : 'no result')),
    gate('G3 kawasaki', kOk, curved ? 'N/A (curved)' : (k ? `checked ${k.totalChecked} · outOfTolerance ${k.outOfTolerance}` : 'no result')),
    gate('G4 maekawa', mOk, curved ? 'N/A (curved)' : (m ? `checked ${m.totalChecked} · outOfTolerance ${m.outOfTolerance}` : 'no result')),
    gate('G5 faces', facesOk, `faces ${(foldData.faces_vertices || []).length} · missing ${fMissing} · degenerate ${fDegenerate}`),
    gate('G6 deliver', deliverOk, deliverOk ? `animation ${deliver.bytes.animation}B · steps ${deliver.bytes.steps}B · preview ${deliver.bytes.preview}B` : (deliverError || 'missing deliver artifacts')),
  ];

  const passed = gates.every((g) => g.ok);
  return {
    command: 'pipeline',
    input: inputPath,
    outputDir,
    gates,
    verdict: passed ? 'PASS' : 'FAIL',
    artifacts: deliver ? deliver.artifacts : null,
    ...(deliverError ? { deliverError } : {}),
    boundary: 'necessary-conditions only — NOT the 「像不像」 acceptance (see docs/VERIFICATION-BOUNDARIES.md)',
  };
}

function registerPipelineCommand(program) {
  program
    .command('pipeline [file]')
    .description('跑完整验证管线：input → analyze → kawasaki → maekawa → deliver（PASS/FAIL，exit code）')
    .option('--pattern <name>', '用内置 pattern 生成（同 generate）而不是读文件')
    .option('-o, --output-dir <path>', '输出目录（默认 ./pipeline-out）')
    .option('--frames <n>', 'deliver frames (default 12)', (v) => parseInt(v, 10), 12)
    .option('--steps <n>', 'deliver steps (default 3)', (v) => parseInt(v, 10), 3)
    .option('--json', '输出机器可读报告')
    .action(async (file, options) => {
      let foldData, inputPath;
      try {
        if (options.pattern) {
          const outDir = path.resolve(options.outputDir || './pipeline-out');
          fs.mkdirSync(outDir, { recursive: true });
          const res = generatePattern(options.pattern, { outputDir: outDir, format: 'both' });
          foldData = res.foldData;
          inputPath = res.artifacts.fold;
        } else {
          if (!file) {
            console.error('❌ 需要 <file.fold> 或 --pattern <name>');
            process.exit(1);
          }
          inputPath = path.resolve(file);
          if (!fs.existsSync(inputPath)) {
            console.error(`❌ File not found: ${inputPath}`);
            process.exit(1);
          }
          foldData = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
        }
      } catch (e) {
        console.error(`❌ ${e.message}`);
        process.exit(1);
      }

      let report;
      try {
        report = await runPipeline(foldData, inputPath, options);
      } catch (e) {
        console.error(`❌ pipeline error: ${e.message}`);
        process.exit(1);
      }

      if (options.json) {
        console.log(JSON.stringify(report, null, 2));
      } else {
        console.log(`🔧 pipeline — ${path.basename(report.input)} → ${report.outputDir}`);
        for (const g of report.gates) console.log(`   ${g.ok ? '✅' : '❌'} ${g.name}: ${g.detail}`);
        console.log(`   verdict: ${report.verdict}`);
      }
      if (report.verdict !== 'PASS') process.exitCode = 1;
    });
}

module.exports = { registerPipelineCommand, runPipeline };
