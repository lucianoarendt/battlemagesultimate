import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { type Plugin, defineConfig } from 'vite';

const { BM_PORT = '5173', BM_API_PORT = '8787' } = process.env;
const api = { target: `http://127.0.0.1:${BM_API_PORT}`, ws: true };

/** Escreve no `sw.js` a lista do que o celular guarda para jogar sem internet, e uma versão que só muda quando algum arquivo muda. */
const offline = (): Plugin => ({
  name: 'sem-internet', apply: 'build',
  writeBundle({ dir }) {
    const sw = join(dir!, 'sw.js'), sum = createHash('sha256');
    const files = readdirSync(dir!, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)).filter((f) => f !== sw).sort();
    for (const f of files) sum.update(relative(dir!, f)).update(readFileSync(f));
    const urls = files.map((f) => `/${relative(dir!, f).replaceAll('\\', '/')}`).map((u) => (u === '/index.html' ? '/' : u));
    writeFileSync(sw, readFileSync(sw, 'utf8').replace("'__VERSAO__'", JSON.stringify(sum.digest('hex').slice(0, 12))).replace("['__ARQUIVOS__']", JSON.stringify(urls)));
  },
});

export default defineConfig({
  root: import.meta.dirname,
  plugins: [offline()],
  server: { port: Number(BM_PORT), strictPort: true, proxy: { '/api': api } },
  build: { target: 'es2022', chunkSizeWarningLimit: 800 },
});
