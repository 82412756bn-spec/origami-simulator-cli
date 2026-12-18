/**
 * Dieline Parser - Parse packaging dieline files (PDF/EPS/AI) and convert to FOLD format
 *
 * Extracts cutting lines from dieline files and converts them to origami FOLD format
 * for use with OrigamiSimulator or our rendering pipeline.
 */

const fs = require('fs');
const path = require('path');
const { PDFDocument, rgb } = require('pdf-lib');

class DielineParser {
  constructor(options = {}) {
    this.options = {
      scale: options.scale || 1, // pixels to origami units
      debug: options.debug || false,
    };
    this.paths = [];
    this.boundary = null;
  }

  /**
   * Parse a dieline file (auto-detect format)
   * @param {string} filePath - Path to dieline file
   * @returns {Promise<Object>} Parsed dieline data
   */
  async parse(filePath) {
    const ext = path.extname(filePath).toLowerCase();

    switch (ext) {
      case '.pdf':
        return await this.parsePDF(filePath);
      case '.eps':
      case '.ai':
        return await this.parseEPS(filePath);
      case '.svg':
        return await this.parseSVG(filePath);
      case '.fold':
        return await this.parseFOLD(filePath);
      default:
        throw new Error(`Unsupported file format: ${ext}`);
    }
  }

  /**
   * Parse PDF dieline file
   * @param {string} filePath - Path to PDF file
   * @returns {Promise<Object>} Parsed dieline in FOLD format
   */
  async parsePDF(filePath) {
    const buffer = fs.readFileSync(filePath);
    const pdfDoc = await PDFDocument.load(buffer);

    const pages = pdfDoc.getPages();
    const results = [];

    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      const { width, height } = page.getSize();

      // Create dieline from page bounding box
      // Note: Real PDF path extraction requires pdf-parse or custom parser
      // For now, we create a box from the page dimensions
      const scale = this.options.scale || 100;
      const w = width / scale;
      const h = height / scale;

      const dieline = {
        file_spec: 1.1,
        file_creator: 'OrigamiSimulator CLI Dieline Parser',
        file_classes: ['singleModel'],
        frame_title: `Dieline Page ${i + 1}`,
        pageWidth: width,
        pageHeight: height,
        vertices_coords: [
          [0, 0, 0],
          [w, 0, 0],
          [w, h, 0],
          [0, h, 0],
        ],
        edges_vertices: [[0, 1], [1, 2], [2, 3], [3, 0]],
        faces_vertices: [[0, 1, 2, 3]],
        edges_assignment: ['B', 'B', 'B', 'B'],
        edges_foldAngle: [0, 0, 0, 0],
      };

      results.push(dieline);

      if (this.options.debug) {
        console.log(`Parsed PDF page ${i + 1}: ${width}x${height}`);
      }
    }

    return results.length === 1 ? results[0] : results;
  }

  /**
   * Parse EPS/AI file (PostScript based)
   * @param {string} filePath - Path to EPS/AI file
   * @returns {Promise<Object>} Parsed dieline in FOLD format
   */
  async parseEPS(filePath) {
    const content = fs.readFileSync(filePath, 'utf-8');

    // Extract bounding box
    const bboxMatch = content.match(/%%BoundingBox:\s*(-?\d+)\s+(-?\d+)\s+(-?\d+)\s+(-?\d+)/);

    let width, height, minX, minY;

    if (bboxMatch) {
      minX = parseInt(bboxMatch[1]);
      minY = parseInt(bboxMatch[2]);
      const maxX = parseInt(bboxMatch[3]);
      const maxY = parseInt(bboxMatch[4]);
      width = maxX - minX;
      height = maxY - minY;
    } else {
      // Default to A4 size
      width = 595;
      height = 842;
      minX = 0;
      minY = 0;
    }

    // Extract path commands (M, L, C, Z)
    const pathCommands = this.extractPathCommands(content);

    if (this.options.debug) {
      console.log(`Parsed EPS: ${width}x${height}, ${pathCommands.length} path commands`);
    }

    // Generate FOLD structure from paths
    return this.commandsToFold(pathCommands, width, height);
  }

  /**
   * Parse SVG file
   * @param {string} filePath - Path to SVG file
   * @returns {Promise<Object>} Parsed dieline in FOLD format
   */
  async parseSVG(filePath) {
    const content = fs.readFileSync(filePath, 'utf-8');

    // Extract viewBox
    const viewBoxMatch = content.match(/viewBox=["']([^"']+)["']/);
    let width = 100;
    let height = 100;

    if (viewBoxMatch) {
      const parts = viewBoxMatch[1].split(/\s+/);
      width = parseFloat(parts[2]);
      height = parseFloat(parts[3]);
    } else {
      // Try to get width/height attributes
      const widthMatch = content.match(/width=["']([^"']+)["']/);
      const heightMatch = content.match(/height=["']([^"']+)["']/);
      if (widthMatch) width = parseFloat(widthMatch[1]);
      if (heightMatch) height = parseFloat(heightMatch[1]);
    }

    // Extract drawing primitives with transforms + colour→assignment (2026-12-15)
    const segments = this.extractSvgSegments(content);
    if (segments.length > 0) {
      if (this.options.debug) {
        console.log(`Parsed SVG: ${width}x${height}, ${segments.length} segments`);
      }
      return this.segmentsToFold(segments, width, height);
    }

    // Fallback: legacy `<path d>`-only extractor
    const paths = this.extractSVGPaths(content);

    if (this.options.debug) {
      console.log(`Parsed SVG: ${width}x${height}, ${paths.length} paths (legacy fallback)`);
    }

    // Convert SVG paths to FOLD
    return this.svgPathsToFold(paths, width, height);
  }

  /**
   * Parse existing FOLD file
   * @param {string} filePath - Path to FOLD file
   * @returns {Promise<Object>} FOLD data
   */
  async parseFOLD(filePath) {
    const content = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(content);
  }

  /**
   * Generate box vertices from dimensions
   * @param {number} width - Box width
   * @param {number} height - Box height
   * @returns {Array} Array of [x, y, z] coordinates
   */
  generateBoxVertices(width, height) {
    // Scale down for origami coordinates
    const scale = this.options.scale;
    const w = width / scale;
    const h = height / scale;

    return [
      [0, 0, 0],
      [w, 0, 0],
      [w, h, 0],
      [0, h, 0],
    ];
  }

  /**
   * Extract path commands from PostScript content
   * @param {string} content - EPS/PS content
   * @returns {Array} Array of path command objects
   */
  extractPathCommands(content) {
    const commands = [];

    // Match moveto, lineto, curveto, closepath
    const movetoRegex = /([\d.\-]+)\s+([\d.\-]+)\s+m/g;
    const linetoRegex = /([\d.\-]+)\s+([\d.\-]+)\s+l/g;
    const curvetoRegex = /([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s+c/g;
    const closepathRegex = /h/g;

    let match;

    while ((match = movetoRegex.exec(content)) !== null) {
      commands.push({ type: 'M', x: parseFloat(match[1]), y: parseFloat(match[2]) });
    }

    while ((match = linetoRegex.exec(content)) !== null) {
      commands.push({ type: 'L', x: parseFloat(match[1]), y: parseFloat(match[2]) });
    }

    while ((match = curvetoRegex.exec(content)) !== null) {
      commands.push({
        type: 'C',
        x1: parseFloat(match[1]),
        y1: parseFloat(match[2]),
        x2: parseFloat(match[3]),
        y2: parseFloat(match[4]),
        x: parseFloat(match[5]),
        y: parseFloat(match[6])
      });
    }

    while ((match = closepathRegex.exec(content)) !== null) {
      commands.push({ type: 'Z' });
    }

    return commands;
  }

  /**
   * Extract path elements from SVG content
   * @param {string} content - SVG content
   * @returns {Array} Array of path d attribute strings
   */
  extractSVGPaths(content) {
    const paths = [];
    const pathRegex = /<path[^>]+d=["']([^"']+)["']/g;
    let match;

    while ((match = pathRegex.exec(content)) !== null) {
      paths.push(match[1]);
    }

    return paths;
  }

  /**
   * Extract SVG drawing primitives with their fold assignment (2026-12-15).
   *
   * The original extractSVGPaths() only read `<path d="…">` and ignored
   * `<line>` / `<polyline>` / `<polygon>` / `<rect>`, CSS class strokes and
   * `<g transform>` — so our own generated `sample-dieline.svg` parsed to
   * 0 vertices. This walks the SVG tags with a transform stack and maps
   * stroke colour / class name to B / M / V.
   *
   * @param {string} content - SVG content
   * @returns {Array} segments [{x1,y1,x2,y2,assignment}]
   */
  extractSvgSegments(content) {
    // Skip the exporter's own legend block (id="legend") — it is annotation,
    // not part of the dieline geometry (2026-12-15 round-trip fix).
    content = content.replace(/<g\b[^>]*\bid=["']legend["'][^>]*>[\s\S]*?<\/g>/gi, '');

    // 1) CSS class -> stroke colour
    const classColors = {};
    const styleBlock = content.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
    if (styleBlock) {
      const re = /\.([A-Za-z0-9_-]+)\s*\{([^}]*)\}/g;
      let m;
      while ((m = re.exec(styleBlock[1])) !== null) {
        const sm = m[2].match(/stroke\s*:\s*([^;]+)/i);
        if (sm) classColors[m[1]] = sm[1].trim().toLowerCase();
      }
    }

    const classify = (color, cls) => {
      const s = `${color || ''} ${cls || ''}`.toLowerCase();
      if (s.includes('mountain') || s.includes('#ff0000') || s.includes('#cc0000') || /\bred\b/.test(s)) return 'M';
      if (s.includes('valley') || s.includes('#0066cc') || s.includes('#0000ff') || /\bblue\b/.test(s)) return 'V';
      // hue-based fallback for real-world dielines (2026-12-18):
      // e.g. triapackaging fold #0077cc (blue→V), truepack fold #1F6FEB, safe #11A34A (green→skip)
      const m = /#([0-9a-f]{6})/i.exec(s);
      if (m) {
        const r = parseInt(m[1].slice(0, 2), 16), g = parseInt(m[1].slice(2, 4), 16), b = parseInt(m[1].slice(4, 6), 16);
        if (b > r + 30 && b >= g) return 'V';
        if (r > b + 30 && r >= g) return 'M';
        if (g > r + 30 && g > b) return 'SKIP';
      }
      return 'B';
    };

    // matrix [a,b,c,d,e,f]
    const mul = (m1, m2) => {
      const [a1, b1, c1, d1, e1, f1] = m1;
      const [a2, b2, c2, d2, e2, f2] = m2;
      return [
        a1 * a2 + c1 * b2, b1 * a2 + d1 * b2,
        a1 * c2 + c1 * d2, b1 * c2 + d1 * d2,
        a1 * e2 + c1 * f2 + e1, b1 * e2 + d1 * f2 + f1,
      ];
    };
    const parseTransform = (str) => {
      let m = [1, 0, 0, 1, 0, 0];
      if (!str) return m;
      const re = /(translate|scale|matrix)\s*\(([^)]*)\)/g;
      let t;
      while ((t = re.exec(str)) !== null) {
        const args = t[2].split(/[\s,]+/).filter(Boolean).map(Number);
        let n;
        if (t[1] === 'translate') {
          n = [1, 0, 0, 1, args[0] || 0, args[1] || 0];
        } else if (t[1] === 'scale') {
          const sx = args[0] === undefined ? 1 : args[0];
          const sy = args[1] === undefined ? sx : args[1];
          n = [sx, 0, 0, sy, 0, 0];
        } else {
          n = [args[0] || 1, args[1] || 0, args[2] || 0, args[3] || 1, args[4] || 0, args[5] || 0];
        }
        m = mul(m, n);
      }
      return m;
    };

    const segments = [];
    const stack = [[1, 0, 0, 1, 0, 0]];
    const tagRe = /<(\/)?(g|line|polyline|polygon|path|rect)\b([^>]*)>/gi;
    const getAttr = (attrs, name) => {
      const r = attrs.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*["']([^"']*)["']`, 'i'));
      return r ? r[1] : null;
    };
    const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

    let tm;
    while ((tm = tagRe.exec(content)) !== null) {
      const closing = !!tm[1];
      const tag = tm[2].toLowerCase();
      const attrs = tm[3] || '';

      if (tag === 'g') {
        if (closing) {
          if (stack.length > 1) stack.pop();
        } else {
          stack.push(mul(stack[stack.length - 1], parseTransform(getAttr(attrs, 'transform'))));
        }
        continue;
      }
      if (closing) continue;

      const mat = stack[stack.length - 1];
      const cls = getAttr(attrs, 'class');
      let stroke = getAttr(attrs, 'stroke');
      const styleAttr = getAttr(attrs, 'style');
      if (!stroke && styleAttr) {
        const sm = styleAttr.match(/stroke\s*:\s*([^;]+)/i);
        if (sm) stroke = sm[1].trim();
      }
      if (!stroke && cls) stroke = classColors[cls] || null;
      const color = (stroke || '').toLowerCase();

      // Invisible / un-stroked shapes (backgrounds, fills) are not dieline edges.
      if (color === 'none' || (!color && !cls)) continue;
      const as = classify(color, cls);
      if (as === 'SKIP') continue; // safe-zone / non-crease line (green)

      if (tag === 'line') {
        const p1 = apply(mat, Number(getAttr(attrs, 'x1') || 0), Number(getAttr(attrs, 'y1') || 0));
        const p2 = apply(mat, Number(getAttr(attrs, 'x2') || 0), Number(getAttr(attrs, 'y2') || 0));
        segments.push({ x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], assignment: as });
      } else if (tag === 'polyline' || tag === 'polygon') {
        const nums = (getAttr(attrs, 'points') || '').trim().split(/[\s,]+/).filter(Boolean).map(Number);
        const P = [];
        for (let i = 0; i + 1 < nums.length; i += 2) P.push(apply(mat, nums[i], nums[i + 1]));
        for (let i = 0; i + 1 < P.length; i++) {
          segments.push({ x1: P[i][0], y1: P[i][1], x2: P[i + 1][0], y2: P[i + 1][1], assignment: as });
        }
        if (tag === 'polygon' && P.length > 2) {
          const a = P[P.length - 1], b = P[0];
          segments.push({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], assignment: as });
        }
      } else if (tag === 'rect') {
        const rawW = getAttr(attrs, 'width');
        const rawH = getAttr(attrs, 'height');
        if (!rawW || !rawH || /%$/.test(rawW) || /%$/.test(rawH)) continue;
        const rx = Number(getAttr(attrs, 'x') || 0), ry = Number(getAttr(attrs, 'y') || 0);
        const rw = Number(rawW), rh = Number(rawH);
        const P = [[rx, ry], [rx + rw, ry], [rx + rw, ry + rh], [rx, ry + rh]]
          .map(([x, y]) => apply(mat, x, y));
        for (let i = 0; i < 4; i++) {
          const a = P[i], b = P[(i + 1) % 4];
          segments.push({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], assignment: as });
        }
      } else if (tag === 'path') {
        const d = getAttr(attrs, 'd');
        if (!d) continue;
        const cmds = this.parseSVGPath(d);
        let prev = null;
        for (const c of cmds) {
          if (c.type === 'Z' || c.x === undefined) continue;
          const p = apply(mat, c.x, c.y);
          if (prev) segments.push({ x1: prev[0], y1: prev[1], x2: p[0], y2: p[1], assignment: as });
          prev = p;
        }
      }
    }

    return segments;
  }

  /**
   * Convert extracted segments to FOLD (dedupe vertices + edges + assignments)
   */
  segmentsToFold(segments, width, height) {
    const scale = this.options.scale || 100;
    const vertexMap = new Map();
    const vertices = [];
    const edges = [];
    const assignments = [];
    const seen = new Set();

    const idxOf = (x, y) => {
      const k = `${Math.round(x * 1000) / 1000},${Math.round(y * 1000) / 1000}`;
      if (!vertexMap.has(k)) {
        vertexMap.set(k, vertices.length);
        vertices.push([x / scale, y / scale, 0]);
      }
      return vertexMap.get(k);
    };

    for (const s of segments) {
      const a = idxOf(s.x1, s.y1);
      const b = idxOf(s.x2, s.y2);
      if (a === b) continue;
      const ek = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (seen.has(ek)) continue;
      seen.add(ek);
      edges.push([a, b]);
      assignments.push(s.assignment || 'B');
    }

    let faces;
    try {
      const { extractPlanarFaces } = require('./crease-pattern-normalizer');
      const planar = extractPlanarFaces({ vertices_coords: vertices, edges_vertices: edges });
      faces = (planar && planar.length) ? planar : this.edgesToFaces(edges);
    } catch (_) {
      faces = this.edgesToFaces(edges);
    }

    return {
      file_spec: 1.1,
      file_creator: 'OrigamiSimulator CLI Dieline Parser',
      file_classes: ['singleModel'],
      frame_title: 'SVG Dieline',
      vertices_coords: vertices,
      edges_vertices: edges,
      faces_vertices: faces,
      edges_assignment: assignments,
      edges_foldAngle: edges.map(() => 0),
    };
  }

  /**
   * Convert SVG path data to FOLD format
   * @param {Array} paths - Array of SVG path d attributes
   * @param {number} width - SVG width
   * @param {number} height - SVG height
   * @returns {Object} FOLD format object
   */
  svgPathsToFold(paths, width, height) {
    const vertices = [];
    const edges = [];
    const scale = this.options.scale || 100;

    // Simple approach: create vertices from path coordinates
    let vertexIndex = 0;
    const vertexMap = new Map();

    for (const pathData of paths) {
      const commands = this.parseSVGPath(pathData);

      for (const cmd of commands) {
        const key = `${cmd.x},${cmd.y}`;

        if (!vertexMap.has(key)) {
          vertexMap.set(key, vertexIndex++);
          vertices.push([cmd.x / scale, cmd.y / scale, 0]);
        }
      }
    }

    // Build edges from sequential vertices
    let prevIndex = null;
    for (const pathData of paths) {
      const commands = this.parseSVGPath(pathData);

      prevIndex = null;
      for (const cmd of commands) {
        const key = `${cmd.x},${cmd.y}`;
        const currentIndex = vertexMap.get(key);

        if (prevIndex !== null && currentIndex !== prevIndex) {
          edges.push([prevIndex, currentIndex]);
        }
        prevIndex = currentIndex;
      }
    }

    // Create faces from edges (simple triangulation)
    const faces = this.edgesToFaces(edges);

    return {
      file_spec: 1.1,
      file_creator: 'OrigamiSimulator CLI Dieline Parser',
      file_classes: ['singleModel'],
      frame_title: 'SVG Dieline',
      vertices_coords: vertices,
      edges_vertices: edges,
      faces_vertices: faces,
      edges_assignment: edges.map(() => 'B'),
      edges_foldAngle: edges.map(() => 0),
    };
  }

  /**
   * Parse SVG path data into commands
   * @param {string} pathData - SVG path d attribute
   * @returns {Array} Array of command objects
   */
  parseSVGPath(pathData) {
    const commands = [];
    const tokens = pathData.trim().split(/(?=[MmLlHhVvCcSsQqTtAaZz])/);

    let currentX = 0;
    let currentY = 0;

    for (const token of tokens) {
      const type = token[0];
      const args = token.slice(1).trim().split(/[\s,]+/).map(parseFloat).filter(n => !isNaN(n));

      switch (type) {
        case 'M':
          currentX = args[0];
          currentY = args[1];
          commands.push({ type: 'M', x: currentX, y: currentY });
          break;
        case 'm':
          currentX += args[0];
          currentY += args[1];
          commands.push({ type: 'M', x: currentX, y: currentY });
          break;
        case 'L':
          currentX = args[0];
          currentY = args[1];
          commands.push({ type: 'L', x: currentX, y: currentY });
          break;
        case 'l':
          currentX += args[0];
          currentY += args[1];
          commands.push({ type: 'L', x: currentX, y: currentY });
          break;
        case 'H':
          currentX = args[0];
          commands.push({ type: 'L', x: currentX, y: currentY });
          break;
        case 'h':
          currentX += args[0];
          commands.push({ type: 'L', x: currentX, y: currentY });
          break;
        case 'V':
          currentY = args[0];
          commands.push({ type: 'L', x: currentX, y: currentY });
          break;
        case 'v':
          currentY += args[0];
          commands.push({ type: 'L', x: currentX, y: currentY });
          break;
        case 'C':
          commands.push({ type: 'C', x1: args[0], y1: args[1], x2: args[2], y2: args[3], x: args[4], y: args[5] });
          currentX = args[4];
          currentY = args[5];
          break;
        case 'c':
          commands.push({ type: 'C', x1: currentX + args[0], y1: currentY + args[1], x2: currentX + args[2], y2: currentY + args[3], x: currentX + args[4], y: currentY + args[5] });
          currentX += args[4];
          currentY += args[5];
          break;
        case 'Z':
        case 'z':
          commands.push({ type: 'Z' });
          break;
      }
    }

    return commands;
  }

  /**
   * Convert path commands to FOLD format
   * @param {Array} commands - Path commands
   * @param {number} width - Bounding box width
   * @param {number} height - Bounding box height
   * @returns {Object} FOLD format object
   */
  commandsToFold(commands, width, height) {
    const scale = this.options.scale || 100;

    // Extract unique vertices
    const vertexSet = new Map();
    let vertexIndex = 0;

    for (const cmd of commands) {
      if (cmd.x !== undefined && cmd.y !== undefined) {
        const key = `${Math.round(cmd.x)},${Math.round(cmd.y)}`;
        if (!vertexSet.has(key)) {
          vertexSet.set(key, vertexIndex++);
        }
      }
    }

    const vertices = [];
    for (const [key, idx] of vertexSet) {
      const [x, y] = key.split(',').map(parseFloat);
      vertices[idx] = [x / scale, y / scale, 0];
    }

    // Build edges from sequential commands
    const edges = [];
    let prevVertex = null;

    for (const cmd of commands) {
      if (cmd.x !== undefined && cmd.y !== undefined) {
        const key = `${Math.round(cmd.x)},${Math.round(cmd.y)}`;
        const currentVertex = vertexSet.get(key);

        if (prevVertex !== null && currentVertex !== prevVertex) {
          edges.push([prevVertex, currentVertex]);
        }
        prevVertex = currentVertex;
      } else if (cmd.type === 'Z') {
        prevVertex = null; // Reset for closed paths
      }
    }

    // Create faces
    const faces = this.edgesToFaces(edges);

    return {
      file_spec: 1.1,
      file_creator: 'OrigamiSimulator CLI Dieline Parser',
      file_classes: ['singleModel'],
      frame_title: 'EPS Dieline',
      vertices_coords: vertices,
      edges_vertices: edges,
      faces_vertices: faces,
      edges_assignment: edges.map(() => 'B'),
      edges_foldAngle: edges.map(() => 0),
    };
  }

  /**
   * Convert edges to faces using simple ear triangulation
   * @param {Array} edges - Array of edge vertex pairs
   * @returns {Array} Array of face vertex arrays
   */
  edgesToFaces(edges) {
    // Simple approach: create one face from all vertices if they're a loop
    if (edges.length < 3) {
      return [];
    }

    // Build adjacency list
    const adjacency = new Map();
    for (const [a, b] of edges) {
      if (!adjacency.has(a)) adjacency.set(a, new Set());
      if (!adjacency.has(b)) adjacency.set(b, new Set());
      adjacency.get(a).add(b);
      adjacency.get(b).add(a);
    }

    // Find the outer cycle using BFS
    const visited = new Set();
    const cycle = [];

    if (edges.length > 0) {
      let start = edges[0][0];
      let current = start;

      do {
        cycle.push(current);
        visited.add(current);

        const neighbors = adjacency.get(current) || new Set();
        let next = null;
        for (const neighbor of neighbors) {
          if (!visited.has(neighbor)) {
            next = neighbor;
            break;
          }
        }
        current = next;
      } while (current !== null && current !== start && cycle.length < edges.length);
    }

    return cycle.length >= 3 ? [cycle] : [];
  }

  /**
   * Export dieline to FOLD format
   * @param {string} outputPath - Output file path
   * @param {Object} foldData - FOLD format data
   */
  exportToFold(outputPath, foldData) {
    const json = JSON.stringify(foldData, null, 2);
    fs.writeFileSync(outputPath, json);

    if (this.options.debug) {
      console.log(`Exported FOLD: ${outputPath}`);
    }
  }

  /**
   * Export dieline to SVG format
   * @param {string} outputPath - Output file path
   * @param {Object} foldData - FOLD format data
   */
  exportToSVG(outputPath, foldData) {
    const { vertices_coords, edges_vertices } = foldData;

    let paths = '';
    for (const [start, end] of edges_vertices) {
      const [x1, y1] = vertices_coords[start];
      const [x2, y2] = vertices_coords[end];
      paths += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="black" stroke-width="0.5"/>`;
    }

    // viewBox from the real bounding box (was hard-coded 0 0 100 100 → large coords clipped)
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [x, y] of vertices_coords) {
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    if (!isFinite(minX)) { minX = 0; minY = 0; maxX = 100; maxY = 100; }
    const pad = Math.max(1, Math.round(Math.max(maxX - minX, maxY - minY) * 0.01));
    const vbW = Math.max(1, maxX - minX + 2 * pad), vbH = Math.max(1, maxY - minY + 2 * pad);
    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX - pad} ${minY - pad} ${vbW} ${vbH}">
  ${paths}
</svg>`;

    fs.writeFileSync(outputPath, svg);

    if (this.options.debug) {
      console.log(`Exported SVG: ${outputPath}`);
    }
  }

  /**
   * Validate that a file is a supported dieline format
   * @param {string} filePath - Path to file
   * @returns {boolean} True if valid dieline file
   */
  static isValidDielineFile(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    return ['.pdf', '.eps', '.ai', '.svg', '.fold'].includes(ext);
  }
}

module.exports = DielineParser;
module.exports.DielineParser = DielineParser;