/* eslint-disable @typescript-eslint/no-require-imports, no-undef */
const js = require('@eslint/js');
const ts = require('typescript-eslint');

module.exports = ts.config(
  { ignores: ['dist', 'dist-electron', 'release', 'docs', 'data', 'tools', 'scripts'] },
  js.configs.recommended,
  ...ts.configs.recommended,
);
