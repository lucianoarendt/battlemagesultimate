// Sobe o servidor de salas (wrangler) e o cliente (vite) com um comando só. BM_PORT e BM_API_PORT trocam as portas.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const { BM_PORT = '5173', BM_API_PORT = '8787' } = process.env;
mkdirSync('apps/client/dist', { recursive: true }); // o wrangler exige que a pasta de estáticos exista
// A telemetria local do wrangler engasga com partidas em andamento e derruba conexões.
const env = { ...process.env, X_LOCAL_OBSERVABILITY: 'false' };
const run = (script, args) => spawn(process.execPath, [script, ...args], { env, stdio: ['ignore', 'inherit', 'inherit'] });
const kids = [
  run('node_modules/wrangler/bin/wrangler.js', ['dev', '-c', 'apps/server/wrangler.jsonc', '--port', BM_API_PORT, '--inspector-port', '0', '--show-interactive-dev-session=false', '--log-level', 'warn']),
  run('node_modules/vite/bin/vite.js', ['apps/client', '-c', 'apps/client/vite.config.ts', ...(process.env.BM_NO_OPEN ? [] : ['--open'])]),
];
const stop = (code = 0) => { for (const k of kids) k.kill(); process.exit(code); };
for (const k of kids) k.on('exit', (c) => stop(c ?? 0));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => stop());
console.log(`\n  BattleMages em http://localhost:${BM_PORT}\n`);
