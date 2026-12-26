/**
 * remote-verify — verify a .fold/.svg by actually loading it into origamisimulator.org
 * (headless Chromium via Playwright; no local install of the simulator needed).
 *
 * What it does:
 *   1. open https://origamisimulator.org/
 *   2. upload the file via the hidden <input type=file>
 *   3. if the SVG import dialog appears → click "Import SVG" (default tolerance 3, curves off)
 *   4. read the page text / dialogs and report whether Origami Simulator accepted the file
 *      (catches "Some objects found with the following stroke colors…",
 *       "No valid geometry found in SVG…", "Invalid FOLD file…", stuck dialog…)
 *   5. optional CDP screenshot (bypasses Playwright's font-load wait)
 *
 * Exit code: 0 accepted · 1 rejected / error
 */
'use strict';

const path = require('path');
const fs = require('fs');

const { getBaseUrl, ensureLocalSimServer } = require('../utils/local-sim');
const BASE_URL = getBaseUrl();

const ERROR_PATTERNS = [
  'Some objects found with the following stroke colors',
  'No valid geometry found in SVG',
  'Invalid FOLD file',
  'be sure to ungroup all and remove all clipping masks',
];

async function verifyRemote(filePath, options = {}) {
  const { chromium } = require('playwright');
  const timeout = Number(options.timeout) || 120000;
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();
  await ensureLocalSimServer();
  await page.setViewportSize({ width: 1400, height: 900 });

  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(String(e.message || e)));

  try {
    try {
      await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout });
    } catch (e) {
      console.warn('⚠️  page load timeout (continuing): ' + String(e.message || e).slice(0, 120));
    }
    await page.waitForTimeout(4000);

    const input = await page.$('input[type=file]');
    if (!input) {
      return { ok: false, stage: 'upload', error: 'no <input type=file> on origamisimulator.org', file: filePath };
    }
    await input.setInputFiles(filePath);
    await page.waitForTimeout(1500);

    // SVG import settings dialog → accept defaults
    let importClicked = false;
    const importBtn = page.locator('button:has-text("Import SVG")');
    if (await importBtn.count() > 0) {
      await importBtn.first().click();
      importClicked = true;
    }
    await page.waitForTimeout(4000);

    const text = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
    let error = null;
    for (const p of ERROR_PATTERNS) {
      if (text.includes(p)) { error = p; break; }
    }
    // any visible dialog with the import settings still there = stuck
    if (!error) {
      const stuck = await page.evaluate(() => {
        const ds = [...document.querySelectorAll('.modal, [role=dialog]')];
        return ds.some((e) => { const el = /** @type {any} */ (e); return el.offsetParent !== null && /SVG IMPORT SETTINGS/i.test(el.innerText || ''); });
      });
      if (stuck) error = 'SVG IMPORT SETTINGS dialog did not complete';
    }

    let screenshot = null;
    if (options.screenshot) {
      try {
        const client = await context.newCDPSession(page);
        const shot = await client.send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(options.screenshot, Buffer.from(shot.data, 'base64'));
        screenshot = options.screenshot;
      } catch (e) {
        // non-fatal
      }
    }

    return {
      ok: !error,
      file: filePath,
      importClicked,
      ...(error ? { error } : {}),
      ...(screenshot ? { screenshot } : {}),
    };
  } finally {
    await browser.close();
  }
}

function registerRemoteVerifyCommand(program) {
  program
    .command('remote-verify')
    .description('Verify a .fold/.svg by actually loading it into origamisimulator.org (headless browser)')
    .argument('<file>', 'File to verify (.fold or .svg)')
    .option('--screenshot <path>', 'save a screenshot (CDP) after import')
    .option('--timeout <ms>', 'page load timeout in ms (default 120000)', '120000')
    .option('--json', 'Output JSON report')
    .action(async (file, options) => {
      const filePath = path.resolve(file);
      if (!fs.existsSync(filePath)) {
        console.error(`❌ File not found: ${filePath}`);
        process.exit(1);
      }
      const ext = path.extname(filePath).toLowerCase();
      if (ext !== '.fold' && ext !== '.svg') {
        console.error(`❌ Unsupported file format: ${ext} (supported: .fold, .svg)`);
        process.exit(1);
      }

      let result;
      try {
        result = await verifyRemote(filePath, options);
      } catch (e) {
        console.error(`❌ remote-verify error: ${e.message}`);
        process.exit(1);
      }

      if (options.json) {
        console.log(JSON.stringify(result, null, 2));
      } else if (result.ok) {
        console.log(`✅ Origami Simulator accepted: ${filePath}${result.importClicked ? ' (SVG import dialog clicked)' : ''}`);
        if (result.screenshot) console.log(`   📷 screenshot: ${result.screenshot}`);
      } else {
        console.error(`❌ Origami Simulator rejected: ${filePath}`);
        console.error(`   reason: ${result.error}`);
        if (result.screenshot) console.error(`   📷 screenshot: ${result.screenshot}`);
      }
      if (!result.ok) process.exitCode = 1;
    });
}

module.exports = { registerRemoteVerifyCommand, verifyRemote };
