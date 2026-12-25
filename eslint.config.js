const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

const OFFLINE = 'The app is fully offline (CLAUDE.md hard rules). Changing that needs an ADR in docs/decisions/.';

module.exports = defineConfig([
  expo,
  { ignores: ['.claude/**', 'dist/**', '.expo/**'] },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/**/__tests__/**'],
    rules: {
      'no-restricted-globals': ['error', ...['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource'].map((name) => ({ name, message: OFFLINE }))],
      'no-restricted-properties': ['error', ...['fetch', 'XMLHttpRequest', 'WebSocket'].map((property) => ({ object: 'globalThis', property, message: OFFLINE }))],
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='allowFontScaling'] > JSXExpressionContainer > Literal[value=false]",
          message: 'Text must follow the pilot\'s system text size (CLAUDE.md hard rules).',
        },
      ],
      'max-lines': ['error', { max: 600 }],
    },
  },
]);
