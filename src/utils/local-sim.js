/**
 * local-sim — 本地 OrigamiSimulator（把 origamisimulator.org 那套静态站搬到本机）
 * =============================================================================
 *
 * 背景：`BASE_URL` 原来硬编码 `https://origamisimulator.org/` —— 浏览器驱动命令（load/screenshot/
 * simulate/view/export/record/batch/config）都要联网，而且线上 goto 常卡 60s 超时。
 *
 * 方案（全部本地化）：
 *   - 把 OrigamiSimulator（MIT，Amanda Ghassaei）的静态站放到 `~/.origami/simulator/`
 *     （`index.html` + `js/` + `dependencies/` + `assets/` …；已去掉 Google Analytics gtag）。
 *   - 本模块在需要时起一个本地静态 HTTP 服务器（默认 127.0.0.1:8765），`getBaseUrl()` 返回它的 URL。
 *   - 找不到本地站 → 回落到 `https://origamisimulator.org/`（旧行为）。
 *   - 环境变量覆盖：`ORIGAMI_SIM_BASE`（直接用给定 URL）· `ORIGAMI_SIM_DIR`（本地站目录）·
 *     `ORIGAMI_SIM_PORT`（本地端口，默认 8765）。
 *
 * 用法：`--browser` 命令的 launch 前调 `await ensureLocalSimServer()`（若 getBaseUrl() 是本地地址）。
 */

'use strict';

const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const DEFAULT_BASE_URL = 'https://origamisimulator.org/';
const SIM_DIR = process.env.ORIGAMI_SIM_DIR || path.join(os.homedir(), '.origami', 'simulator');
const SIM_PORT = Number(process.env.ORIGAMI_SIM_PORT || 8765);

const LOCAL_URL = `http://127.0.0.1:${SIM_PORT}/`;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif',
  '.json': 'application/json', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
  '.stl': 'application/octet-stream', '.ico': 'image/x-icon',
};

let _server = null;
let _starting = null;

/** 本地模拟器是否存在（看 index.html） */
function hasLocalSim() {
  return fs.existsSync(path.join(SIM_DIR, 'index.html'));
}

/**
 * 当前用的 base URL（同步）。
 * 优先级：ORIGAMI_SIM_BASE 环境变量 → 本地站（若存在）→ 官方线上。
 */
function getBaseUrl() {
  if (process.env.ORIGAMI_SIM_BASE) {
    return process.env.ORIGAMI_SIM_BASE.endsWith('/') ? process.env.ORIGAMI_SIM_BASE : process.env.ORIGAMI_SIM_BASE + '/';
  }
  if (hasLocalSim()) return LOCAL_URL;
  return DEFAULT_BASE_URL;
}

/** 是否在用本地站 */
function isLocal() {
  return getBaseUrl() === LOCAL_URL;
}

function _handle(req, res) {
  const u = decodeURIComponent((req.url || '/').split('?')[0]);
  let fp = path.join(SIM_DIR, u === '/' ? 'index.html' : u);
  if (!fp.startsWith(SIM_DIR)) { res.statusCode = 403; return res.end('forbidden'); }
  fs.stat(fp, (err, st) => {
    if (!err && st.isDirectory()) fp = path.join(fp, 'index.html');
    fs.readFile(fp, (e2, data) => {
      if (e2) { res.statusCode = 404; return res.end('not found'); }
      res.setHeader('Content-Type', MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream');
      res.end(data);
    });
  });
}

/**
 * 起一个本地静态服务器（可指定端口）。
 * @param {{port?:number, unref?:boolean}} [opts]
 * @returns {Promise<{url:string, port:number, close:Function}>}
 */
function startLocalSimServer(opts = {}) {
  const port = opts.port === undefined ? SIM_PORT : Number(opts.port);
  const unref = opts.unref !== false;
  return new Promise((resolve, reject) => {
    const server = http.createServer(_handle);
    server.on('error', (e) => reject(e));
    server.listen(port, '127.0.0.1', () => {
      if (unref) server.unref();
      resolve({ url: `http://127.0.0.1:${port}/`, port, close: () => { try { server.close(); } catch (_) {} } });
    });
  });
}

/**
 * 若在用本地站，且服务器还没起 —— 起来（幂等）。
 * @returns {Promise<string>} base URL
 */
function ensureLocalSimServer() {
  if (!isLocal()) return Promise.resolve(getBaseUrl());
  if (_server) return Promise.resolve(LOCAL_URL);
  if (_starting) return _starting;
  _starting = startLocalSimServer({ port: SIM_PORT, unref: true })
    .then((srv) => { _server = srv; _starting = null; return LOCAL_URL; })
    .catch(() => { _server = null; _starting = null; return LOCAL_URL; });
  return _starting;
}

function stopLocalSimServer() {
  if (_server && typeof _server.close === 'function') _server.close();
  _server = null;
  _starting = null;
}

module.exports = {
  DEFAULT_BASE_URL, LOCAL_URL, SIM_DIR, SIM_PORT,
  hasLocalSim, getBaseUrl, isLocal, ensureLocalSimServer, startLocalSimServer, stopLocalSimServer,
};
