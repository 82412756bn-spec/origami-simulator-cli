'use strict';

/**
 * ESLint flat config — **最小集**（只保证 `npm run lint` 能跑）。
 *
 * 背景：`package.json` 长期有 `"lint": "eslint src/"` 但既没装 eslint 也没配置 →
 * 命令一直跑不了（2026-12-26 实查）。现在补：eslint devDependency + 本配置。
 *
 * 规则先不激进：src 来自 3 个来源（自写 / BP 移植 / DEFOX 移植，后两者要与上游保持一致），
 * 一上来开 recommended 会淹没在历史告警里。本文件只做**解析/语法**级检查，
 * 后续要加规则请单独提 PR 并处理告警。
 */
module.exports = [
  {
    files: ['src/**/*.js', 'scripts/*.js', 'eslint.config.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'commonjs',
      globals: {
        require: 'readonly',
        module: 'writable',
        exports: 'writable',
        process: 'readonly',
        console: 'readonly',
        Buffer: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        setInterval: 'readonly',
        clearInterval: 'readonly',
        URL: 'readonly',
        TextEncoder: 'readonly',
        TextDecoder: 'readonly',
        fetch: 'readonly',
        structuredClone: 'readonly',
        globalThis: 'readonly',
        navigator: 'readonly',
        Worker: 'readonly',
      },
    },
    rules: {
      'no-undef': 'off',
      'no-unused-vars': 'off',
      'no-empty': 'off',
      'no-cond-assign': 'off',
      'no-constant-condition': 'off',
    },
  },
];
