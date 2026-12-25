// Sobe o servidor de salas (wrangler, porta 8787) e o cliente (vite, porta 5173) com um comando só.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

mkdirSync('apps/client/dist', { recursive: true }); // o wrangler exige que a pasta de estáticos exista
const run = (script, args) => spawn(process.execPath, [script, ...args], { stdio: ['ignore', 'inherit', 'inherit'] });
const kids = [
  run('node_modules/wrangler/bin/wrangler.js', ['dev', '-c', 'apps/server/wrangler.jsonc', '--port', '8787', '--show-interactive-dev-session=false', '--log-level', 'warn']),
  run('node_modules/vite/bin/vite.js', ['apps/client', '-c', 'apps/client/vite.config.ts', ...(process.env.BM_NO_OPEN ? [] : ['--open'])]),
];
const stop = (code = 0) => { for (const k of kids) k.kill(); process.exit(code); };
for (const k of kids) k.on('exit', (c) => stop(c ?? 0));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => stop());
console.log('\n  BattleMages em http://localhost:5173\n');
