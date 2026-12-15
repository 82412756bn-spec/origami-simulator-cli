/**
 * Template Command v2
 * Generate and manage packaging box templates with material presets and SVG export
 */

const path = require('path');
const fs = require('fs');
const {
  generateTemplate,
  getAvailableTemplates,
} = require('../templates/packaging/box-templates');
const { validateTemplate } = require('../templates/packaging/validator');
const {
  MATERIALS,
  getMaterial,
  listMaterials,
  calculateMaterialFoldAngle,
  validateMaterialForBox,
} = require('../templates/packaging/materials');
const { DielineSVGExporter } = require('../utils/dieline-svg-exporter');
const { BoxBatchGenerator } = require('../utils/box-batch-generator');

/**
 * Register template command with Commander
 */
function registerTemplateCommand(program) {
  const template = program
    .command('template')
    .description('Generate and manage packaging box templates');

  // template list command
  template
    .command('list')
    .description('List all available box templates')
    .option('--format <format>', 'Output format: text, json', 'text')
    .action(async (options) => {
      await listTemplates(options);
    });

  // template materials command
  template
    .command('materials')
    .description('List all available material presets')
    .action(async () => {
      await listMaterialsCommand();
    });

  // template generate command
  template
    .command('generate <name>')
    .description('Generate a box template dieline')
    .option('-o, --output <path>', 'Output file path (default: stdout)')
    .option('-w, --width <mm>', 'Box width in mm', '100')
    .option('-h, --height <mm>', 'Box height in mm', '60')
    .option('-d, --depth <mm>', 'Box depth in mm', '30')
    .option('-t, --thickness <mm>', 'Material thickness in mm (default: 1.0)', '1.0')
    .option('-m, --material <name>', 'Use material preset (overrides thickness)')
    .option('--export-svg <path>', 'Also export as printable SVG')
    .option('--format <format>', 'Output format: fold, json', 'fold')
    .option('--validate', 'Validate generated template')
    .option('--debug', 'Enable debug output')
    .action(async (name, options) => {
      await generateBoxTemplate(name, options);
    });

  // template batch command
  template
    .command('batch <name>')
    .description('Generate multiple thickness variants for testing')
    .option('-o, --output <dir>', 'Output directory', './box-variants')
    .option('-w, --width <mm>', 'Box width in mm', '100')
    .option('-h, --height <mm>', 'Box height in mm', '60')
    .option('-d, --depth <mm>', 'Box depth in mm', '30')
    .option('--thicknesses <list>', 'Comma-separated thicknesses', '0.5,1,2,3')
    .option('--debug', 'Enable debug output')
    .action(async (name, options) => {
      await batchGenerate(name, options);
    });

  // template deliver command (2026-12-15)
  template
    .command('deliver <name>')
    .description('One-shot packaging deliverable: fold + dieline SVG/DXF/PDF + render + preview.html')
    .option('-o, --output-dir <dir>', 'Output directory', './box-deliver')
    .option('-w, --width <mm>', 'Box width in mm', '100')
    .option('-h, --height <mm>', 'Box height in mm', '60')
    .option('-d, --depth <mm>', 'Box depth in mm', '30')
    .option('-t, --thickness <mm>', 'Material thickness in mm (default: 1.0)', '1.0')
    .option('-m, --material <name>', 'Use material preset (overrides thickness)')
    .option('--title <text>', 'Title (default: template name + dimensions)')
    .option('--render-width <px>', 'Render width in px', '1200')
    .option('--render-height <px>', 'Render height in px', '900')
    .option('--no-render', 'Skip the PNG mockup render')
    .option('--json', 'Print machine-readable report as JSON')
    .option('-q, --quiet', 'Print only the output paths')
    .option('--debug', 'Enable debug output')
    .action(async (name, options) => {
      await deliverTemplate(name, options);
    });

  // template info command
  template
    .command('info <name>')
    .description('Show information about a template')
    .action(async (name, options) => {
      await templateInfo(name, options);
    });
}

/**
 * List all available templates
 */
async function listTemplates(options) {
  const templates = getAvailableTemplates();

  if (options.format === 'json') {
    console.log(JSON.stringify(templates, null, 2));
  } else {
    console.log('📦 Available Box Templates:\n');

    // Group by category
    const byCategory = {};
    for (const t of templates) {
      if (!byCategory[t.category]) {
        byCategory[t.category] = [];
      }
      byCategory[t.category].push(t);
    }

    for (const [category, items] of Object.entries(byCategory)) {
      console.log(`[${category.toUpperCase()}]`);
      for (const t of items) {
        console.log(`  ${t.id.padEnd(16)} ${t.name.padEnd(16)} ${t.nameCN}`);
      }
      console.log();
    }

    console.log('Commands:');
    console.log('  origami template list                 - Show templates');
    console.log('  origami template materials            - Show material presets');
    console.log('  origami template generate <name>      - Generate single');
    console.log('  origami template batch <name>         - Generate multiple variants');
    console.log('  origami template info <name>          - Show template info');
  }
}

/**
 * List material presets
 */
async function listMaterialsCommand() {
  console.log('🧱 Material Presets:\n');
  console.log('| ID'.padEnd(22) + '| Thickness | Recommended For');
  console.log('|' + '-'.repeat(21) + '+' + '-'.repeat(11) + '+' + '-'.repeat(40));

  for (const [id, mat] of Object.entries(MATERIALS)) {
    const recommended = mat.recommended.join(', ') || 'general';
    console.log(`| ${id.padEnd(20)} | ${String(mat.thickness + 'mm').padEnd(9)} | ${recommended}`);
  }

  console.log();
  console.log('Usage: origami template generate <name> --material <id>');
  console.log('Example: origami template generate mailer --material cardboard-2mm');
}

/**
 * Generate a box template
 */
async function generateBoxTemplate(name, options) {
  try {
    let material = null;
    let thickness = parseFloat(options.thickness) || 1.0;

    // Apply material preset if specified
    if (options.material) {
      try {
        material = getMaterial(options.material);
        thickness = material.thickness;

        // Check material compatibility
        const compatibility = validateMaterialForBox(material, name);
        if (!compatibility.suitable && options.debug) {
          console.warn(`⚠️  ${compatibility.warning}`);
          if (compatibility.suggestion) {
            console.warn(`   Suggestion: --material ${compatibility.suggestion}`);
          }
        }
      } catch (err) {
        console.error(`❌ ${err.message}`);
        process.exit(1);
      }
    }

    const dimensions = {
      width: parseFloat(options.width) || 100,
      height: parseFloat(options.height) || 60,
      depth: parseFloat(options.depth) || 30,
      thickness,
    };

    if (options.debug) {
      console.log(`Generating template: ${name}`);
      console.log(`Dimensions: ${dimensions.width}×${dimensions.height}×${dimensions.depth}mm`);
      console.log(`Material: ${material ? options.material + ' (preset)' : 'custom'}`);
      console.log(`Thickness: ${thickness}mm`);
    }

    // Generate dieline
    const dieline = generateTemplate(name, dimensions);

    // Validate if requested
    if (options.validate) {
      const validation = validateTemplate({
        name,
        type: dieline.box_type,
        dimensions,
        dieline,
      });

      if (!validation.valid) {
        console.error('❌ Validation failed:');
        validation.errors.forEach(e => console.error(`   - ${e}`));
        process.exit(1);
      }

      if (validation.warnings.length > 0) {
        validation.warnings.forEach(w => console.warn(`⚠️  ${w}`));
      }

      console.log('✅ Template validated successfully');
    }

    // Output FOLD/JSON
    if (options.output) {
      fs.writeFileSync(options.output, JSON.stringify(dieline, null, 2));
      console.log(`✅ Generated: ${options.output}`);
      console.log(`   Template: ${dieline.frame_title}`);
      console.log(`   Dimensions: ${dieline.box_dimensions.width}×${dieline.box_dimensions.height}×${dieline.box_dimensions.depth}mm`);
      console.log(`   Thickness: ${dieline.thickness}mm${material ? ' (' + options.material + ')' : ''}`);
      console.log(`   Vertices: ${dieline.vertices_coords.length}`);
      console.log(`   Edges: ${dieline.edges_vertices.length}`);
      console.log(`   Faces: ${dieline.faces_vertices.length}`);

      // Show fold angle summary
      const mAngle = dieline.edges_foldAngle.filter((a, i) => dieline.edges_assignment[i] === 'M')[0] || 0;
      const vAngle = dieline.edges_foldAngle.filter((a, i) => dieline.edges_assignment[i] === 'V')[0] || 0;
      console.log(`   Fold Angles: Mountain ${mAngle}°, Valley ${vAngle}°`);

      // Export SVG if requested
      if (options.exportSvg) {
        const exporter = new DielineSVGExporter({ debug: options.debug });
        const svg = exporter.export(dieline);
        fs.writeFileSync(options.exportSvg, svg);
        console.log(`   📄 SVG: ${options.exportSvg}`);
      }
    } else {
      // Output to stdout
      console.log(JSON.stringify(dieline, null, 2));
    }

  } catch (error) {
    console.error(`❌ Error generating template: ${error.message}`);
    if (options.debug) {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

/**
 * Batch generate multiple thickness variants
 */
async function batchGenerate(name, options) {
  try {
    const thicknesses = options.thicknesses
      ? options.thicknesses.split(',').map(t => parseFloat(t.trim()))
      : [0.5, 1, 2, 3];

    const dimensions = {
      width: parseFloat(options.width) || 100,
      height: parseFloat(options.height) || 60,
      depth: parseFloat(options.depth) || 30,
    };

    const generator = new BoxBatchGenerator({
      outputDir: options.output,
      debug: options.debug,
    });

    console.log(`📦 Batch generating ${name} with ${thicknesses.length} thickness variants...`);
    console.log(`   Output: ${options.output}`);

    const results = generator.generateThicknessVariants(name, dimensions, thicknesses);

    console.log(`\n✅ Generated ${results.length} variants:`);
    console.log();
    console.log('| Thickness | Vertices | Edges | Path |');
    console.log('|-----------|----------|-------|------|');
    for (const r of results) {
      console.log(`| ${r.thickness}mm | ${r.vertices} | ${r.edges} | ${r.path} |`);
    }
  } catch (error) {
    console.error(`❌ Error in batch generation: ${error.message}`);
    if (options.debug) {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

/**
 * Show template information
 */
async function templateInfo(name, options) {
  const templates = getAvailableTemplates();
  const template = templates.find(t => t.id === name.toLowerCase());

  if (!template) {
    console.error(`❌ Unknown template: ${name}`);
    console.log(`\nAvailable templates:`);
    templates.forEach(t => console.log(`  - ${t.id}: ${t.name} (${t.nameCN})`));
    process.exit(1);
  }

  console.log(`📦 Template: ${template.name}`);
  console.log(`   ID: ${template.id}`);
  console.log(`   Chinese: ${template.nameCN}`);
  console.log(`   Category: ${template.category}`);
  console.log();
  console.log(`Usage: origami template generate ${template.id} --width <mm> --height <mm> --depth <mm> [--material <id>|--thickness <mm>]`);
  console.log();
  console.log(`Examples:`);
  console.log(`  origami template generate ${template.id} --width 100 --height 60 --depth 30 --material cardboard-1mm`);
  console.log(`  origami template generate ${template.id} --width 100 --height 60 --depth 30 --thickness 2.0`);
  console.log(`  origami template generate ${template.id} --width 100 --height 60 --depth 30 --export-svg output.svg`);
}


/**
 * Render material preset mapping: template-material id → CommercialRenderer id
 */
function renderMaterialFor(materialId) {
  const map = {
    'copy-paper': 'coated-paper',
    'cardboard-1mm': 'cardboard',
    'cardboard-2mm': 'cardboard',
    'cardboard-3mm': 'cardboard',
    'kraft-paper': 'kraft-paper',
    'corrugated': 'corrugated',
    'folding-cart': 'matte-cardboard',
    'tissue-paper': 'coated-paper',
  };
  return map[materialId] || 'cardboard';
}

function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildTemplatePreviewHtml(info) {
  const { title, dims, parts, edgeCounts, artifacts, bytes, material, thickness } = info;
  const meta = [
    `${dims.width}×${dims.height}×${dims.depth} mm`,
    `t=${thickness}mm` + (material ? ` (${material})` : ''),
    parts && parts.length ? `${parts.length} parts` : null,
    edgeCounts ? `B ${edgeCounts.B || 0} · M ${edgeCounts.M || 0} · V ${edgeCounts.V || 0}` : null,
  ].filter(Boolean).map((t) => `<span class="pill">${escHtml(t)}</span>`).join('\n      ');

  const imgSection =
    (artifacts.render
      ? `<section class="card wide"><h2>平铺刀模渲染 <span class="hint">${escHtml(path.basename(artifacts.render))}</span></h2><img class="art" src="${escHtml(path.basename(artifacts.render))}" alt="dieline render"></section>`
      : '') +
    (artifacts.foldedRender
      ? `<section class="card wide"><h2>3D 折起 mockup <span class="hint">${escHtml(path.basename(artifacts.foldedRender))}</span></h2><img class="art" src="${escHtml(path.basename(artifacts.foldedRender))}" alt="folded box mockup"></section>`
      : '');
  const list = Object.entries(artifacts)
    .filter(([, f]) => Boolean(f))
    .map(([k, f]) => `<li><span class="k">${escHtml(k)}</span><a href="${escHtml(path.basename(f))}">${escHtml(path.basename(f))}</a><span class="sz">${bytes && bytes[k] ? `${bytes[k]} B` : ''}</span></li>`)
    .join('\n      ');

  return `<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escHtml(title)} — origami template deliver</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 28px 20px 48px; background: #f5f7fa; color: #1b2430;
         font: 15px/1.5 system-ui, -apple-system, "Segoe UI", "Noto Sans SC", sans-serif; }
  header { max-width: 1040px; margin: 0 auto 20px; }
  h1 { margin: 0 0 8px; font-size: 24px; }
  .meta { display: flex; flex-wrap: wrap; gap: 8px; }
  .pill { background: #e8eef6; border: 1px solid #d5dfea; color: #3b4656; border-radius: 999px; padding: 3px 10px; font-size: 12px; }
  main { max-width: 1040px; margin: 0 auto; display: grid; gap: 16px; }
  .card { background: #fff; border: 1px solid #dfe5ec; border-radius: 12px; padding: 14px 16px 16px; }
  h2 { margin: 0 0 10px; font-size: 15px; font-weight: 600; }
  .hint { font-weight: 400; color: #8491a4; font-size: 12px; font-family: ui-monospace, monospace; }
  .art { display: block; width: 100%; height: auto; border-radius: 8px; border: 1px solid #eef1f5; background: #fff; }
  ul.files { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
  ul.files li { display: flex; gap: 10px; align-items: baseline; font-size: 13px; }
  .k { width: 72px; color: #6b7684; }
  .sz { color: #8b96a6; font-variant-numeric: tabular-nums; font-size: 12px; }
  a { color: #1f4f9a; text-decoration: none; }
</style>
</head>
<body>
<header>
  <h1>${escHtml(title)}</h1>
  <div class="meta">
      ${meta}
  </div>
</header>
<main>
  <section class="card"><h2>刀模图 <span class="hint">${escHtml(path.basename(artifacts.svg))}</span></h2><img class="art" src="${escHtml(path.basename(artifacts.svg))}" alt="dieline"></section>
  ${imgSection}
  <section class="card wide"><h2>文件</h2><ul class="files">
      ${list}
  </ul></section>
</main>
</body>
</html>
`;
}

async function deliverTemplate(name, options) {
  try {
    let material = null;
    let thickness = parseFloat(options.thickness) || 1.0;
    if (options.material) {
      material = getMaterial(options.material);
      thickness = material.thickness;
    }
    const dims = {
      width: parseFloat(options.width) || 100,
      height: parseFloat(options.height) || 60,
      depth: parseFloat(options.depth) || 30,
    };
    const dieline = generateTemplate(name, { ...dims, thickness });

    const outDir = path.resolve(options.outputDir || './box-deliver');
    fs.mkdirSync(outDir, { recursive: true });
    const base = name;
    const out = (suffix) => path.join(outDir, `${base}${suffix}`);

    const artifacts = { fold: null, svg: null, dxf: null, pdf: null, render: null, folded: null, foldedRender: null, preview: null };
    const bytes = {};

    // 1) FOLD dieline
    const foldPath = out('.fold');
    const foldText = JSON.stringify(dieline, null, 2);
    fs.writeFileSync(foldPath, foldText, 'utf8');
    artifacts.fold = foldPath;
    bytes.fold = Buffer.byteLength(foldText, 'utf8');

    // 2) Printable dieline SVG
    const { DielineSVGExporter } = require('../utils/dieline-svg-exporter');
    const svgText = new DielineSVGExporter({ debug: options.debug }).export(dieline);
    const svgPath = out('.dieline.svg');
    fs.writeFileSync(svgPath, svgText, 'utf8');
    artifacts.svg = svgPath;
    bytes.svg = Buffer.byteLength(svgText, 'utf8');

    // 3) DXF (laser / CNC)
    const { DielineDXFExporter } = require('../utils/dieline-dxf-exporter');
    const dxfText = new DielineDXFExporter({ debug: options.debug }).export(dieline);
    const dxfPath = out('.dieline.dxf');
    fs.writeFileSync(dxfPath, dxfText, 'utf8');
    artifacts.dxf = dxfPath;
    bytes.dxf = Buffer.byteLength(dxfText, 'utf8');

    // 4) PDF cut sheet
    const { DielinePDFExporter } = require('../utils/dieline-pdf-exporter');
    const pdfExporter = new DielinePDFExporter({ title: dieline.frame_title || name, debug: options.debug });
    const pdfBytes = await pdfExporter.export(dieline);
    const pdfPath = out('.dieline.pdf');
    fs.writeFileSync(pdfPath, Buffer.from(pdfBytes));
    artifacts.pdf = pdfPath;
    bytes.pdf = fs.statSync(pdfPath).size;

    // 5) optional PNG mockup render
    let renderError = null;
    if (options.render !== false) {
      try {
        const { CommercialRenderer } = require('../utils/commercial-renderer');
        const renderPath = out('.render.png');
        const r = new CommercialRenderer({
          width: parseInt(options.renderWidth, 10) || 1200,
          height: parseInt(options.renderHeight, 10) || 900,
          material: renderMaterialFor(options.material),
          hdri: 'studio',
          angle: '45',
          format: 'png',
          outputPath: renderPath,
          debug: !!options.debug,
        });
        const res = await r.render(dieline);
        if (res && res.success) {
          artifacts.render = renderPath;
          bytes.render = fs.statSync(renderPath).size;
        } else {
          renderError = (res && res.error) || 'unknown render error';
        }
      } catch (e) {
        renderError = e.message;
      }
    }

    // 5b) 3D folded box mockup (winding-normalized + all-crease-up → closed box)
    let foldedError = null;
    if (options.render !== false) {
      try {
        const { foldBoxTo3D, supports3DBox } = require('../utils/box-fold');
        if (supports3DBox(dieline)) {
          const folded = foldBoxTo3D(dieline, { angle: 90 });
          const foldedPath = out('.folded.fold');
          fs.writeFileSync(foldedPath, JSON.stringify(folded, null, 2), 'utf8');
          artifacts.folded = foldedPath;
          bytes.folded = fs.statSync(foldedPath).size;

          const { CommercialRenderer } = require('../utils/commercial-renderer');
          const foldedRenderPath = out('.folded.render.png');
          const r2 = new CommercialRenderer({
            width: parseInt(options.renderWidth, 10) || 1200,
            height: parseInt(options.renderHeight, 10) || 900,
            material: renderMaterialFor(options.material),
            hdri: 'studio',
            angle: '45',
            format: 'png',
            outputPath: foldedRenderPath,
            debug: !!options.debug,
          });
          const res2 = await r2.render(folded);
          if (res2 && res2.success) {
            artifacts.foldedRender = foldedRenderPath;
            bytes.foldedRender = fs.statSync(foldedRenderPath).size;
          } else {
            foldedError = (res2 && res2.error) || 'unknown folded render error';
          }
        }
      } catch (e) {
        foldedError = e.message;
      }
    }

    // 6) preview.html
    const edgeCounts = { B: 0, M: 0, V: 0 };
    for (const a of dieline.edges_assignment || []) edgeCounts[a] = (edgeCounts[a] || 0) + 1;
    const title = options.title || `${name} ${dims.width}×${dims.height}×${dims.depth}mm`;
    const previewPath = out('.preview.html');
    const previewHtml = buildTemplatePreviewHtml({
      title, dims, parts: dieline.dieline_parts || null, edgeCounts,
      artifacts: { ...artifacts, preview: previewPath },
      bytes: { ...bytes },
      material: options.material || null,
      thickness,
    });
    fs.writeFileSync(previewPath, previewHtml, 'utf8');
    artifacts.preview = previewPath;
    bytes.preview = Buffer.byteLength(previewHtml, 'utf8');

    const report = {
      command: 'template-deliver',
      template: name,
      title,
      dimensions: dims,
      material: options.material || null,
      thickness,
      parts: dieline.dieline_parts || null,
      edgeCounts,
      artifacts,
      bytes,
      ...(renderError ? { renderError } : {}),
      ...(foldedError ? { foldedError } : {}),
    };

    if (options.json) {
      console.log(JSON.stringify(report, null, 2));
    } else if (options.quiet) {
      const order = ['fold', 'svg', 'dxf', 'pdf', 'render', 'folded', 'foldedRender', 'preview'];
      for (const k of order) if (artifacts[k]) console.log(artifacts[k]);
    } else {
      console.log(`📦 template deliver — ${name} (${dims.width}×${dims.height}×${dims.depth}mm, t=${thickness}mm${material ? ' ' + options.material : ''})`);
      console.log(`   parts: ${(dieline.dieline_parts || []).length} · edges: B ${edgeCounts.B} / M ${edgeCounts.M} / V ${edgeCounts.V}`);
      console.log(`   📄 fold:        ${artifacts.fold}  (${bytes.fold} B)`);
      console.log(`   🖼️  dieline svg: ${artifacts.svg}  (${bytes.svg} B)`);
      console.log(`   ✂️  dxf:         ${artifacts.dxf}  (${bytes.dxf} B)`);
      console.log(`   📘 pdf:         ${artifacts.pdf}  (${bytes.pdf} B)`);
      if (artifacts.render) console.log(`   🎬 render:      ${artifacts.render}  (${bytes.render} B)`);
      else if (renderError) console.error(`   ⚠️  render failed: ${renderError}`);
      if (artifacts.folded) console.log(`   📦 folded:      ${artifacts.folded}  (${bytes.folded} B)`);
      if (artifacts.foldedRender) console.log(`   🧊 folded png:  ${artifacts.foldedRender}  (${bytes.foldedRender} B)`);
      else if (foldedError) console.error(`   ⚠️  folded mockup failed: ${foldedError}`);
      console.log(`   🖼️  preview:     ${artifacts.preview}  (${bytes.preview} B)`);
    }
    if (renderError) process.exitCode = 1;
  } catch (error) {
    console.error(`❌ Error in template deliver: ${error.message}`);
    if (options.debug) console.error(error.stack);
    process.exit(1);
  }
}

module.exports = { registerTemplateCommand };

module.exports.registerTemplateCommand = registerTemplateCommand;
