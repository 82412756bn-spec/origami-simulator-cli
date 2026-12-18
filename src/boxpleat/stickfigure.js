'use strict';

/**
 * Box-pleat design input: COrigami-style "semantic stick figure".
 *
 * A stick figure is a tree:
 *   - nodes  = joints
 *   - sticks = edges, each with a length (grid units) + azimuth/elevation (deg)
 *
 * Leaf edge (one endpoint has degree 1)  -> flap  (terminal appendage)
 * Internal edge                          -> river (structural connector)
 *
 * Reference: COrigami, arXiv:2606.26299 §3.1 (Stick figure generation)
 * 

 * Pure logic, no I/O. See grid-size.js for the E.1 grid-size heuristic.
 */

class StickFigure {
  constructor(def) {
    if (!def || typeof def !== 'object') {
      throw new Error('stick figure definition must be an object');
    }
    this.name = def.name || 'unnamed';
    this.unit = def.unit || 'grid';
    this.symmetry = def.symmetry !== false;
    this.root = def.root || null;
    this.nodes = (def.nodes || []).map((n) => (typeof n === 'string' ? n : n.id));
    this.sticks = (def.sticks || []).map((s, i) => ({
      id: s.id || `s${i}`,
      from: s.from,
      to: s.to,
      length: s.length,
      azimuth: s.azimuth === undefined ? 0 : s.azimuth,
      elevation: s.elevation === undefined ? 0 : s.elevation,
    }));
  }

  static fromJSON(obj) {
    return new StickFigure(obj);
  }

  /** Adjacency: node -> stick indices */
  adjacency() {
    const adj = new Map();
    for (const n of this.nodes) adj.set(n, []);
    for (const s of this.sticks) {
      if (!adj.has(s.from) || !adj.has(s.to)) continue;
      adj.get(s.from).push(s);
      adj.get(s.to).push(s);
    }
    return adj;
  }

  /**
   * Validate tree structure. Returns {ok, errors}.
   * Checks: node refs exist, no self loops, no duplicate stick ids,
   * sticks === nodes-1, connected, acyclic (implicit via connected + edges=v-1).
   */
  validate() {
    const errors = [];
    if (this.nodes.length === 0) errors.push('no nodes');
    const nodeSet = new Set(this.nodes);
    if (nodeSet.size !== this.nodes.length) errors.push('duplicate node ids');

    const ids = new Set();
    for (const s of this.sticks) {
      if (ids.has(s.id)) errors.push(`duplicate stick id: ${s.id}`);
      ids.add(s.id);
      if (!nodeSet.has(s.from)) errors.push(`stick ${s.id}: unknown from node ${s.from}`);
      if (!nodeSet.has(s.to)) errors.push(`stick ${s.id}: unknown to node ${s.to}`);
      if (s.from === s.to) errors.push(`stick ${s.id}: self loop`);
      if (!(typeof s.length === 'number') || !(s.length > 0)) {
        errors.push(`stick ${s.id}: length must be a positive number`);
      }
    }
    if (this.root && !nodeSet.has(this.root)) {
      errors.push(`root ${this.root} is not a node`);
    }

    if (errors.length === 0) {
      if (this.sticks.length !== this.nodes.length - 1) {
        errors.push(
          `tree must have nodes-1 sticks, got ${this.sticks.length} sticks / ${this.nodes.length} nodes`
        );
      }
      // connectivity
      const adj = this.adjacency();
      const seen = new Set([this.nodes[0]]);
      const stack = [this.nodes[0]];
      while (stack.length) {
        const n = stack.pop();
        for (const s of adj.get(n)) {
          const other = s.from === n ? s.to : s.from;
          if (!seen.has(other)) {
            seen.add(other);
            stack.push(other);
          }
        }
      }
      if (seen.size !== this.nodes.length) {
        errors.push(`not connected: ${seen.size}/${this.nodes.length} nodes reachable`);
      }
    }
    return { ok: errors.length === 0, errors };
  }

  /**
   * Classify every stick as 'flap' (leaf edge) or 'river' (internal edge).
   * Returns a new stick list with .type and .leafNode.
   */
  classify() {
    const degree = new Map();
    for (const n of this.nodes) degree.set(n, 0);
    for (const s of this.sticks) {
      degree.set(s.from, (degree.get(s.from) || 0) + 1);
      degree.set(s.to, (degree.get(s.to) || 0) + 1);
    }
    return this.sticks.map((s) => {
      const dFrom = degree.get(s.from);
      const dTo = degree.get(s.to);
      if (dFrom === 1 || dTo === 1) {
        const leafNode = dFrom === 1 ? s.from : s.to;
        return { ...s, type: 'flap', leafNode };
      }
      return { ...s, type: 'river' };
    });
  }

  /** Basic structural stats */
  stats() {
    const cls = this.classify();
    const flaps = cls.filter((s) => s.type === 'flap');
    const rivers = cls.filter((s) => s.type === 'river');
    return {
      name: this.name,
      nodes: this.nodes.length,
      sticks: this.sticks.length,
      flaps: flaps.length,
      rivers: rivers.length,
      flapLengths: flaps.map((s) => s.length),
    };
  }

  /**
   * Tree diameter, weighted by stick length (longest path in the tree).
   * Used by COrigami E.1 as a lower bound for grid size.
   */
  diameter() {
    if (this.nodes.length <= 1) return 0;
    const adj = this.adjacency();
    const farFrom = (start) => {
      const dist = new Map([[start, 0]]);
      const stack = [start];
      let best = start;
      let bestD = 0;
      while (stack.length) {
        const n = stack.pop();
        for (const s of adj.get(n)) {
          const other = s.from === n ? s.to : s.from;
          if (!dist.has(other)) {
            const d = dist.get(n) + s.length;
            dist.set(other, d);
            if (d > bestD) {
              bestD = d;
              best = other;
            }
            stack.push(other);
          }
        }
      }
      return { node: best, dist: bestD };
    };
    // double sweep works for trees with positive weights
    const a = farFrom(this.nodes[0]);
    const b = farFrom(a.node);
    return b.dist;
  }
}

module.exports = { StickFigure };
