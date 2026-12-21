/**
 * Fold Command (v3.0.0)
 *
 * `origami fold-v3 <file.fold>` runs the **full folding pipeline**:
 *
 *   1. Read .fold file → FOLD JSON
 *   2. Validate flat-foldability: Kawasaki + Maekawa at every vertex
 *   3. Solve folding angles → FOLD simulators (kinematic + spring-mass)
 *   4. Animate → animated SVG (one file, CSS @keyframes frame cycle)
 *   5. Render teaching steps → steps SVG
 *   6. Optional: --video (Playwright screenshots + FFmpeg)
 *
 * Design notes
 * ============
 * - Geometry correctness: delegated to `FoldAnalyzer` (Kawasaki/Maekawa).
 * - Solver: same solvers as `deliver` (kinematic / spring-mass / spring-mass-cyclic).
 * - Output: identical format to `deliver` (animation SVG + steps SVG + optional mp4).
 *
 * This command is a **thin wrapper** over `deliver` with an explicit validation gate:
 * if Kawasaki fails at ANY vertex, the command prints a warning but still produces
 * SVGs (non-blocking — same as `deliver`).
 *
 * Usage:
 *   origami fold-v3 dinosaur-cp.maekawa-fixed.fold
 *   origami fold-v3 dinosaur-cp.maekawa-fixed.fold --solver kinematic --frames 48 --steps 5
 *   origami fold-v3 dinosaur-cp.maekawa-fixed.fold --video --json
 */

'use strict';

const path = require('path');
const fs = require('fs');
const { FoldAnalyzer } = require('../utils/fold-analyzer');
const { registerDeliverCommand, deliverFold } = require('./deliver');

const DEFAULTS = {
  frames: 48,
  steps: 5,
  duration: 4,
  solver: 'kinematic',
  width: 640,
  height: 640,
};

/**
 * Validate flat-foldability before delivering.
 * @param {Object} foldData - FOLD JSON
 * @returns {{pass: boolean, result: Object}}
 */
function validate(foldData) {
  const analyzer = new FoldAnalyzer(foldData);
  const result = analyzer.validateFlatFoldability();
  return {
    pass: result.passCount === result.checkedVertices,
    result,
  };
}

/**
 * Full pipeline: validate → deliver.
 * @param {Object} foldData - FOLD JSON
 * @param {string} fullPath - Input file path
 * @param {Object} options - CLI options
 * @returns {Promise<Object>} report
 */
async function runFoldPipeline(foldData, fullPath, options = {}) {
  const outputDir = path.resolve(options.outputDir || './delivered');
  const base = path.basename(fullPath).replace(/\.fold$/i, '');
  const title = options.title || base;

  // Step 1: Validate flat-foldability
  let validation = null;
  try {
    validation = validate(foldData);
  } catch (e) {
    validation = { error: e.message };
  }

  if (validation && !validation.error && !validation.pass) {
    console.warn(
      `⚠️  ${base}: Kawasaki/Maekawa validation failed — ` +
      `${validation.result.failCount} of ${validation.result.checkedVertices} vertices failed`
    );
    console.warn(
      `   Proceeding with SVG generation (non-blocking)...\n`
    );
  }

  // Step 2: Deliver (animation SVG + steps SVG + optional mp4)
  const report = await deliverFold(foldData, fullPath, {
    ...options,
    outputDir,
    title,
  });

  // Step 3: Merge validation into report
  if (validation && !validation.error) {
    report.validation = {
      totalVertices: validation.result.totalVertices,
      checkedVertices: validation.result.checkedVertices,
      skipped: validation.result.skipped,
      passCount: validation.result.passCount,
      failCount: validation.result.failCount,
      passRate: validation.result.passRate,
      pass: validation.pass,
    };
  } else if (validation && validation.error) {
    report.validation = { error: validation.error };
  }

  return report;
}

// ────────────────────────────────────────────────────────────────────────
// CLI registration
// ────────────────────────────────────────────────────────────────────────

function registerFoldV3Command(program) {
  program
    .command('fold-v3 [file]')
    .description('Full folding pipeline: validate → animate → deliver (animation SVG + steps SVG + optional mp4)')
    .option('-o, --output-dir <path>', 'Output directory (default: ./delivered)')
    .option('--frames <n>', 'Animation frames (default: 48)', (v) => parseInt(v, 10), DEFAULTS.frames)
    .option('--steps <n>', 'Teaching steps (default: 5)', (v) => parseInt(v, 10), DEFAULTS.steps)
    .option('--duration <seconds>', 'Animation duration in seconds (default: 4)', (v) => parseFloat(v), DEFAULTS.duration)
    .option('--solver <solver>', 'Fold solver: kinematic | spring-mass | spring-mass-cyclic', DEFAULTS.solver)
    .option('--width <px>', 'Canvas width (default: 640)', (v) => parseInt(v, 10), DEFAULTS.width)
    .option('--height <px>', 'Canvas height (default: 640)', (v) => parseInt(v, 10), DEFAULTS.height)
    .option('--angle <degrees>', 'Fold angle in degrees (default: 90)', (v) => parseFloat(v), DEFAULTS.angle)
    .option('--title <text>', 'Title (default: input file basename)')
    .option('--video', 'Also render an mp4 (Playwright screenshots + FFmpeg)')
    .option('--json', 'Print machine-readable report as JSON')
    .option('-q, --quiet', 'Print only the output paths')
    .addHelpText('after', `
Usage:
  origami fold-v3 <file.fold>                    validate + animate + deliver
  origami fold-v3 <file.fold> --solver kinematic use kinematic solver
  origami fold-v3 <file.fold> --video            also produce MP4
  origami fold-v3 <file.fold> --json             JSON report

Examples:
  origami fold-v3 src/boxpleat/bp/dinosaur-cp.maekawa-fixed.fold
  origami fold-v3 out/crane.fold --solver spring-mass --video --output-dir ./delivered
`)
    .action(async (file, options) => {
      if (!file) {
        console.error('❌ 缺少输入：请提供一个 .fold 文件');
        console.error('   用法: origami fold-v3 <file.fold>');
        process.exit(1);
      }

      const fullPath = path.resolve(file);

      if (!fs.existsSync(fullPath)) {
        console.error(`❌ File not found: ${file}`);
        process.exit(1);
      }

      if (path.extname(fullPath).toLowerCase() !== '.fold') {
        console.error(`❌ Unsupported file format: ${path.extname(fullPath) || '(none)'}`);
        console.error('   Supported: .fold');
        process.exit(1);
      }

      let foldData;
      try {
        foldData = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      } catch (e) {
        console.error(`❌ Failed to parse FOLD JSON: ${e.message}`);
        if (options.debug) console.error(e.stack);
        process.exit(1);
      }

      if (!Array.isArray(foldData.vertices_coords) || !Array.isArray(foldData.edges_vertices)) {
        console.error('❌ Not a FOLD file: missing vertices_coords / edges_vertices');
        process.exit(1);
      }

      let report;
      try {
        report = await runFoldPipeline(foldData, fullPath, options);
      } catch (e) {
        console.error(`❌ ${e.message}`);
        if (options.debug) console.error(e.stack);
        process.exit(1);
      }

      if (options.json) {
        console.log(JSON.stringify(report, null, 2));
      } else if (options.quiet) {
        console.log(report.artifacts.animation);
        console.log(report.artifacts.steps);
        if (report.artifacts.video) console.log(report.artifacts.video);
        if (report.artifacts.preview) console.log(report.artifacts.preview);
      } else {
        const v = report.validation;
        console.log(`📦 fold-v3 — ${path.basename(report.input)}`);
        if (v && !v.error) {
          const status = v.pass ? '✅' : '⚠️';
          console.log(`   ${status} 可平折必要条件: ${v.passCount}/${v.checkedVertices} 个顶点通过 (${v.passRate})`);
          if (!v.pass && v.failCount > 0) {
            console.log(`   ⚠️ ${v.failCount} 个顶点验证失败（继续生成 SVG）`);
          }
        }
        console.log(`   ${report.frames} frames · ${report.steps} steps · ${report.solver} · ${report.durationSeconds}s`);
        console.log(`   🎬 animation SVG: ${report.artifacts.animation}  (${report.bytes.animation} B)`);
        console.log(`   🧭 steps SVG:     ${report.artifacts.steps}  (${report.bytes.steps} B)`);
        if (report.artifacts.video) {
          console.log(`   🎞️  video MP4:     ${report.artifacts.video}  (${report.bytes.video} B, ${report.video.fps} fps)`);
        } else if (report.videoError) {
          console.error(`   ⚠️  video failed: ${report.videoError}`);
        }
        console.log(`   🖼️  preview HTML:  ${report.artifacts.preview}  (${report.bytes.preview} B)`);
      }

      if (report.videoError) process.exitCode = 1;
    });
}

module.exports = {
  registerFoldV3Command,
  validate,
  runFoldPipeline,
  DEFAULTS,
};
