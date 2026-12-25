import js from '@eslint/js';
import ts from 'typescript-eslint';

const only = (files, message, ...group) => ({ files, rules: { 'no-restricted-imports': ['error', { patterns: [{ group, message }] }] } });
const ban = (...names) => names.map((name) => ({ name, message: 'A simulação é determinística: use o rng e o tick do estado.' }));

export default ts.config(
  { ignores: ['**/dist/**', '**/.wrangler/**', '.reference/**', 'test-results/**', 'apps/client/src/render/atlas.json'] },
  js.configs.recommended,
  ...ts.configs.strict,
  { rules: { '@typescript-eslint/no-non-null-assertion': 'off', '@typescript-eslint/no-invalid-void-type': 'off', 'no-undef': 'off', eqeqeq: 'error', 'no-restricted-syntax': ['error', { selector: 'TSEnumDeclaration', message: 'Use união de literais.' }] } },
  { files: ['packages/**/*.ts', 'apps/**/*.ts'], rules: { '@typescript-eslint/explicit-module-boundary-types': 'error' } },
  // As fronteiras do projeto, conferidas por máquina.
  { files: ['packages/sim/src/**'], rules: { 'no-restricted-globals': ['error', ...ban('Date', 'performance', 'window', 'document', 'setTimeout', 'setInterval', 'fetch')], 'no-restricted-properties': ['error', { object: 'Math', property: 'random', message: 'Use o rng do estado.' }] } },
  only(['packages/sim/src/**'], 'A simulação não importa ninguém.', '@bm/*', 'node:*'),
  only(['packages/protocol/src/**'], 'O protocolo só conhece a simulação.', '@bm/server*', '@bm/client*', 'node:*'),
  only(['apps/server/src/room.ts', 'apps/server/src/input-queue.ts', 'apps/server/src/rate-limit.ts'], 'Regra da sala fica sem Cloudflare, para dar para testar.', 'cloudflare:*'),
);
