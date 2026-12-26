/**
 * intent-recognize.js —— 意图识别前端 (2026-12-16)
 *
 * 输入一句自然语言 / 参考资料标题 → 识别 {family, motif} 供 `generate --intent` 使用。
 * 词表是**手工**的（官方 corpus 英文名 + 常用中文别名）；未命中返回 ok:false + 候选。
 */
'use strict';

const { loadFamilies, mapIntent, resolveFamily } = require('./intent-map');

// keyword (lowercase) → { family, motif }
/** @type {Array<[string, {family:string, motif:string}]>} */
const LEXICON = [
  ['千纸鹤', { family: 'Origami', motif: 'flat_crane' }],
  ['纸鹤', { family: 'Origami', motif: 'flat_crane' }],
  ['鹤', { family: 'Origami', motif: 'flat_crane' }],
  ['crane', { family: 'Origami', motif: 'flat_crane' }],
  ['天鹅', { family: 'Origami', motif: 'flappingBird' }],
  ['swan', { family: 'Origami', motif: 'flappingBird' }],
  ['扑翼鸟', { family: 'Origami', motif: 'flappingBird' }],
  ['flappingbird', { family: 'Origami', motif: 'flappingBird' }],
  ['三浦', { family: 'Tessellations', motif: 'miura-ori' }],
  ['miura', { family: 'Tessellations', motif: 'miura-ori' }],
  ['水弹', { family: 'Bases', motif: 'waterbombBase' }],
  ['waterbomb', { family: 'Bases', motif: 'waterbombBase' }],
  ['鸟基', { family: 'Bases', motif: 'birdBase' }],
  ['birdbase', { family: 'Bases', motif: 'birdBase' }],
  ['方形基', { family: 'Bases', motif: 'squareBase' }],
  ['squareBase'.toLowerCase(), { family: 'Bases', motif: 'squareBase' }],
  ['风车', { family: 'Bases', motif: 'pinwheelBase' }],
  ['pinwheel', { family: 'Bases', motif: 'pinwheelBase' }],
  // 已知不支持（有词条但无模板 → ok:false, reason:'unsupported'）
  ['恐龙', { family: 'Origami', motif: 'dinosaur' }],
  ['dinosaur', { family: 'Origami', motif: 'dinosaur' }],
  ['虎', { family: 'Origami', motif: 'tiger' }],
  ['老虎', { family: 'Origami', motif: 'tiger' }],
  ['tiger', { family: 'Origami', motif: 'tiger' }],
];

/**
 * Recognize an intent from free text.
 * @returns {{ok:boolean, family?:string, motif?:string, template?:string,
 *            reason?:string, candidates?:string[], supported?:Object, candidateTemplates?:string[], plan?:any}}
 */
function recognizeIntent(text, families = loadFamilies()) {
  const s = String(text || '').toLowerCase();
  if (!s.trim()) return { ok: false, reason: 'empty text' };

  let found = null;
  for (const [kw, target] of LEXICON) {
    if (s.includes(kw)) { found = target; break; }
  }
  if (!found) {
    // also try matching any official example name directly
    const fams = families.families || {};
    for (const [fam, v] of Object.entries(fams)) {
      for (const ex of v.examples || []) {
        if (s.includes(String(ex).toLowerCase())) {
          found = { family: fam, motif: ex };
          break;
        }
      }
      if (found) break;
    }
  }
  if (!found) {
    return { ok: false, reason: 'no keyword matched', supported: Object.keys(families.families || {}) };
  }

  const family = resolveFamily(found.family) || found.family;
  const f = (families.families || {})[family];
  if (!f) return { ok: false, reason: `unknown family ${found.family}`, supported: Object.keys(families.families || {}) };

  const plan = mapIntent({ family, motif: found.motif }, families);
  if (!plan.ok) {
    return { ok: false, family, motif: found.motif, reason: /** @type {any} */ (plan).reason, supported: /** @type {any} */ (plan).supported };
  }
  const missed = plan.plan && plan.plan.motifMissed;
  if (missed) {
    return {
      ok: false, family, motif: found.motif, candidateTemplates: f.candidate_templates,
      reason: `motif "${found.motif}" 不在该族候选模板里（支持：${(f.candidate_templates || []).join(', ')}）`,
    };
  }
  return {
    ok: true, family, motif: found.motif,
    template: plan.plan.template, plan: plan.plan,
    candidates: (f.candidate_templates || []),
  };
}

module.exports = { recognizeIntent, LEXICON };
