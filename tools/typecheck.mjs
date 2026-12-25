// Confere os tipos de cada pacote em paralelo.
import { spawn } from 'node:child_process';
const dirs = ['packages/sim', 'packages/protocol', 'apps/server', 'apps/client', 'tools', 'e2e'];
const codes = await Promise.all(dirs.map((d) => new Promise((ok) => spawn(process.execPath, ['node_modules/typescript/bin/tsc', '-p', d], { stdio: 'inherit' }).on('exit', ok))));
process.exit(codes.some(Boolean) ? 1 : 0);
