/**
 * sim-serve Command — 本地 OrigamiSimulator：状态检查 / 起本地静态服务器
 *
 *   origami sim-serve --check     # 看本地模拟器是否存在、当前 base URL
 *   origami sim-serve [--port n]  # 起本地静态服务器（前台，Ctrl+C 退出）
 *
 * 背景：`src/utils/local-sim.js` 会在浏览器驱动命令里自动起本地服务器（默认 8765）；
 * 这个命令是手动入口（调试 / 或给外部 Playwright 用）。
 */

'use strict';

const { hasLocalSim, getBaseUrl, startLocalSimServer, SIM_DIR } = require('../utils/local-sim');

function registerSimServeCommand(program) {
  program
    .command('sim-serve')
    .description('本地 OrigamiSimulator：--check 看状态；否则起本地静态服务器')
    .option('--check', '只打印状态（本地站是否存在、当前 base URL）')
    .option('--port <n>', '端口（默认 8765）', (v) => Number(v))
    .action(async (options) => {
      if (options.check) {
        console.log('local sim dir :', SIM_DIR);
        console.log('has local sim :', hasLocalSim());
        console.log('base URL      :', getBaseUrl());
        return;
      }
      if (!hasLocalSim()) {
        console.error(`❌ 本地模拟器不存在: ${SIM_DIR}`);
        console.error('   把 OrigamiSimulator（MIT）的静态站放到该目录（含 index.html）后重试。');
        process.exit(1);
      }
      try {
        const srv = await startLocalSimServer({ port: options.port, unref: false });
        console.log(`✅ Serving local OrigamiSimulator: ${srv.url}`);
        console.log(`   dir: ${SIM_DIR}`);
        console.log('   Ctrl+C 结束');
      } catch (e) {
        console.error(`❌ ${e.message}`);
        process.exit(1);
      }
    });
}

module.exports = { registerSimServeCommand };
