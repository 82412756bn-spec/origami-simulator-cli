/**
 * intent — 意图识别（2026-12-16）
 *
 *   origami intent "千纸鹤"
 *   origami intent "折纸教程：天鹅" --json
 *
 * 把一段中文/英文文字（参考资料标题、描述…）→ 识别出 {family, motif} → 对应模板。
 * 未识别（未知词 / motif 无候选）→ 明确报「不支持」并列出可选模板（exit 1）。
 */
'use strict';

const { recognizeIntent } = require('../utils/intent-recognize');

function registerIntentCommand(program) {
  program
    .command('intent')
    .description('从一段文字/参考资料标题识别意图 (family + motif → template)')
    .argument('<text>', '意图文本（中文/英文皆可）')
    .option('--json', 'Output JSON report')
    .action((text, options) => {
      const r = recognizeIntent(text);
      if (options.json) {
        console.log(JSON.stringify(r, null, 2));
      } else if (r.ok) {
        console.log(`🔎 intent: "${text}"`);
        console.log(`   family=${r.family} · motif=${r.motif} → template=${r.template}`);
        if (r.candidates) console.log(`   candidates: ${r.candidates.join(', ')}`);
      } else {
        console.error(`❌ 未识别: "${text}"`);
        console.error(`   ${r.reason}`);
        if (/** @type {any} */ (r).candidateTemplates) console.error(`   可选模板: ${/** @type {any} */ (r).candidateTemplates.join(', ')}`);
        if (r.supported) console.error(`   支持的族: ${r.supported.join(', ')}`);
      }
      if (!r.ok) process.exitCode = 1;
    });
}

module.exports = { registerIntentCommand };
