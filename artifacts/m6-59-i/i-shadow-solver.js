'use strict';
/**
 * M6-59-I — Shadow solver with adapter-controlled transitivity (no production mutation).
 * Adapted copy of production solver.js functions, but type-3 (transitivity) is read from a
 * precomputed BT3 array (only Adapter-eligible triples) instead of dynamic FC_CF_CC_Bf_2_Bt3.
 */
const path = require('path');
const REPO = path.resolve(__dirname, '../..');
const Mm = require(path.join(REPO, 'src/solver/defox/math.js')).M;
const { CON } = require(path.join(REPO, 'src/solver/defox/constraints.js'));
const { SOLVER } = require(path.join(REPO, 'src/solver/defox/solver.js'));
const flip = [[0, 1, 2], [0, 2, 1]];

function unpackAt(i, type, BT, BT3) {
  if (type === CON.T.transitivity) return BT3[i] || [];
  return (BT[i] && BT[i][type] ? BT[i][type] : []).map((k) => Mm.decode(k));
}
const SS = {
  infer: SOLVER.infer,
  propagate: (bi, a, BI, BF, BT, BT3, BA) => {
    const B = [bi]; BA[bi] = a; let idx = 0;
    while (idx < B.length) {
      const i = B[idx];
      for (const type of CON.types) {
        const TF = unpackAt(i, type, BT, BT3);
        for (const F of TF) {
          let I = SS.infer(type, F, BI, BA);
          if (I === undefined) throw new Error('undefined_inference_guard:type=' + type + ':F=' + JSON.stringify(F));
          if (I == CON.state.conflict) { for (const j of B) BA[j] = 0; return []; }
          if (!Array.isArray(I)) continue;
          for (const [j, s] of I) {
            if (BA[j] === 0) { B.push(j); BA[j] = s; }
            else if (BA[j] != s) { for (const k of B) BA[k] = 0; return []; }
          }
        }
      }
      ++idx;
    }
    return B;
  },
  get_components: (BI, BF, BT, BT3, BA) => {
    const B0 = BA.map((_, i) => i).filter((i) => BA[i] != 0);
    const GB = []; const seen = new Set();
    for (const [bi, a] of BA.entries()) {
      if (!seen.has(bi) && a === 0) {
        const stack = [bi]; seen.add(bi); let si = 0;
        while (si < stack.length) {
          const bi_ = stack[si];
          for (const type of CON.types) {
            const TF = unpackAt(bi_, type, BT, BT3);
            for (const F of TF) {
              const I = SS.infer(type, F, BI, BA);
              if (I === undefined) throw new Error('undefined_inference_guard:get_components:type=' + type);
              if (I == CON.state.dead) continue;
              const vars = CON.type_F_2_pairs(type, F).map((p) => Mm.encode_order_pair(p));
              for (const k__ of vars) {
                const bi__ = BI.get(k__);
                if (bi__ === undefined) throw new Error('missing_bi_in_component:pairs=' + JSON.stringify(F));
                if (!seen.has(bi__) && BA[bi__] === 0) { stack.push(bi__); seen.add(bi__); }
              }
            }
          }
          ++si;
        }
        GB.push(stack);
      }
    }
    GB.sort((A, B) => A.length - B.length); GB.unshift(B0); return GB;
  },
  guess_vars: (G, BI, BF, BT, BT3, BA, lim) => {
    const guesses = [], A = [], sol = G.map(() => 0); let idx = 0, backtracking = false;
    while (true) {
      if (backtracking) {
        if (guesses.length === 0) break;
        const guess = guesses.pop(); const a = BA[guess[0]];
        while (G[idx] != guess[0]) { idx--; if (idx < 0) throw new Error('guess_vars_idx_underflow'); }
        for (const i of guess) BA[i] = 0;
        if (a == 1) {
          const B = SS.propagate(G[idx], 2, BI, BF, BT, BT3, BA);
          if (B.length > 0) { guesses.push(B); backtracking = false; idx++; }
          else { guesses.push([G[idx]]); BA[G[idx]] = 2; }
        }
      } else {
        if (idx == G.length) {
          for (const [i, gi] of G.entries()) sol[i] = BA[gi];
          A.push(Mm.bit_encode(sol));
          if (A.length >= lim) return A;
          backtracking = true;
        } else {
          if (BA[G[idx]] === 0) {
            const B = SS.propagate(G[idx], 1, BI, BF, BT, BT3, BA);
            if (B.length > 0) guesses.push(B);
            else { guesses.push([G[idx]]); BA[G[idx]] = 1; backtracking = true; }
          }
          idx++;
        }
      }
    }
    return A;
  },
  initial_assignment: (BA, BF, BT, BI, BT3) => {
    const BP = BA.map(() => undefined);
    let level = new Map(), new_level = new Map();
    for (const [i, a] of BA.entries()) if (a != 0) level.set(i, a);
    let count = 0, depth = 0;
    while (level.size > 0) {
      for (const [i, a] of level) BA[i] = a;
      new_level.clear();
      for (const [i, a] of level) {
        ++count;
        for (const type of CON.types) {
          const TF = unpackAt(i, type, BT, BT3);
          for (const [ci, F] of TF.entries()) {
            let I = SS.infer(type, F, BI, BA);
            if (I === undefined) throw new Error('initial_assignment_would_throw_I_not_iterable_guard:type=' + type + ':F=' + JSON.stringify(F));
            if (I == CON.state.conflict) { const E = SS.error_faces(type, F, BF, BT, BT3, BI, BA, BP); return [type, F, E]; }
            if (I == CON.state.alive) continue;
            if (I == CON.state.dead) continue;
            for (const [i_, a_] of I) {
              const a__ = new_level.get(i_);
              if (a__ === undefined) { BP[i_] = [type, i, ci]; new_level.set(i_, a_); }
              else if (a_ != a__) { const E = SS.error_faces(type, F, BF, BT, BT3, BI, BA, BP); return [type, F, E]; }
            }
          }
        }
      }
      [level, new_level] = [new_level, level]; ++depth;
    }
    return BA;
  },
  solve: (BI, BF, BT, BT3, BA, GB, lim) => {
    const B0 = BA.map((_, i) => i).filter((i) => BA[i] != 0);
    const GA = [[Mm.bit_encode(B0.map((i) => BA[i]))]];
    for (const [i, B] of GB.entries()) {
      if (i == 0) continue;
      const A = SS.guess_vars(B, BI, BF, BT, BT3, BA, lim);
      if (A.length === 0) return i;
      GA.push(A);
    }
    return GA;
  },
  error_faces: (type, F, BF, BT, BT3, BI, BA, BP) => {
    const vars = []; for (const pair of CON.type_F_2_pairs(type, F)) vars.push(BI.get(Mm.encode_order_pair(pair)));
    const seen = new Set();
    while (vars.length > 0) {
      const i = vars.pop(); seen.add(i); const a = BA[i];
      if (a != 0) { const par = BP[i]; if (par && par.length > 0) { const [type_, bi, ci] = par; const F_ = unpackAt(bi, type_, BT, BT3)[ci]; for (const pair of CON.type_F_2_pairs(type_, F_)) { const i_ = BI.get(Mm.encode_order_pair(pair)); if (!seen.has(i_)) vars.push(i_); } } }
    }
    const Es = new Set(); for (const i of seen) if (i !== undefined) for (const f of Mm.decode(BF[i])) Es.add(f);
    return Array.from(Es).sort((a, b) => a - b);
  }
};
module.exports = { SS, unpackAt };
