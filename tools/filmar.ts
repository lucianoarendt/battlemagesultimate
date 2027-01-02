// Filma e mede uma cinemática, plano por plano. Uso: npx tsx tools/filmar.ts <módulo em story/>#<EXPORT>[.<cena>][:<plano>] [saída.mp4|saída.png] [quadros por segundo ou, no .png, segundos entre quadros] [de] [até]
// Ex.: npx tsx tools/filmar.ts torre-cenas#CENAS.encontro cena.mp4   |   npx tsx tools/filmar.ts crona-cenas#CRONA_SHOTS.meeting:2 tira.png 0.08 3 4.2
// Sem saída, só mede. `BASE=1` esconde as legendas: é o teste da cena muda.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import type { Shot } from '../apps/client/src/ui/cine.ts';

const [, , what = 'torre-cenas#CENAS.encontro', out = '', rate = '', from = '0', to = '1e9'] = process.argv, [file = '', path = ''] = what.split('#'), [names = '', only] = path.split(':'), PORT = Number(process.env['PORT'] ?? 5179), film = out.endsWith('.mp4'), step = film ? 1 / Number(rate || 15) : Number(rate || 0.8);
const up = await fetch(`http://localhost:${PORT}/`).then(() => true, () => false), vite = up ? null : spawn('node', ['node_modules/vite/bin/vite.js', 'apps/client', '-c', 'apps/client/vite.config.ts', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const browser = await chromium.launch({ channel: process.env['E2E_CHANNEL'] ?? 'msedge' });
interface Row { secs: number; talk: number; cam: [number, number]; still: number; who: Record<string, { poses: number; idle: boolean; walk: number }> }
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.addInitScript('globalThis.__name = (f) => f');
  for (let i = 0; ; i++) try { await page.goto(`http://localhost:${PORT}/?debug`); break; } catch (e) { if (i > 40) throw e; await new Promise((r) => setTimeout(r, 250)); }
  await page.getByTestId('quick').waitFor();
  const rows = await page.evaluate(async ({ file, names, only }): Promise<Row[]> => {
    const at = <T>(p: string): Promise<T> => import(p) as Promise<T>, { bm } = window as unknown as { bm: { assets: import('../apps/client/src/render/assets.ts').Assets; frame: unknown } };
    const { Cine, paced } = await at<typeof import('../apps/client/src/ui/cine.ts')>('/src/ui/cine.ts'), { ATLAS, POSTERS, FOES, PROPS } = await at<typeof import('../apps/client/src/render/assets.ts')>('/src/render/assets.ts');
    let v = await at<unknown>(`/src/story/${file}.ts`); for (const k of names.split('.')) v = (v as Record<string, unknown>)[k];
    const all = (Array.isArray(v) ? v : [v]) as Shot[], shots = only === undefined ? all : [all[Number(only)]!];
    bm.frame = () => undefined; const MAGOS = ['necromante', 'roberson', 'ignara', 'nivea', 'voltaire', 'cronos', 'amora'] as const, need = new Set<string>(), extra = bm.assets.extra.bind(bm.assets), rows: Row[] = [], open = (l: readonly Shot[]): InstanceType<typeof Cine> => { const c = new Cine(bm.assets, l, () => undefined); document.querySelector('#ui')!.replaceChildren(c.el); return c; };
    for (const m of MAGOS) bm.assets.mage(m); while (MAGOS.some((m) => !bm.assets.mage(m))) await new Promise((r) => setTimeout(r, 40));
    (bm.assets as { extra: typeof extra }).extra = (n) => { need.add(n); return extra(n); };
    const nameOf = new Map<unknown, string>([POSTERS, FOES, PROPS, ATLAS.relogio, ATLAS.parque, ATLAS.tempestade, ATLAS.gramado].flatMap((t) => Object.entries(t).map(([k, m]) => [m, k] as const)));
    // Primeira passada: descobre as folhas. Segunda: anota quem atua, com que pose e onde.
    for (const pass of [0, 1]) for (const shot of shots) {
      const s = paced(shot), c = open([s]), log: Record<string, { set: Set<string>; anims: Set<string>; x: number[] }> = {}, cam: number[] = []; let mark = '', since = 0, still = 0, now = '', t = 0;
      const see = (id: string, pose: string, anim: string, x: number): void => { const w = log[id] ??= { set: new Set(), anims: new Set(), x: [] }; w.set.add(pose); w.anims.add(anim); w.x.push(x); if (anim !== 'idle') now += `${id}${pose}`; now += `${id}${Math.round(x / 3)}`; };
      const mage = c.mage.bind(c), sprite = c.sprite.bind(c), poster = c.poster.bind(c);
      c.mage = (k, a, f, x, y, o) => { see(k, `${a}${a === 'idle' ? '' : Math.floor(f)}${o?.dir ?? 2}${o?.flip ? 'e' : ''}`, a, x); mage(k, a, f, x, y, o); };
      c.poster = (k, f, x, y, o) => { see(`${k} (cartaz)`, `${o?.anim ?? 'idle'}`, o?.anim ?? 'idle', x); poster(k, f, x, y, o); };
      c.sprite = (sh, m, f, x, y, o) => { if (m) see(nameOf.get(m) ?? '?', `${Math.floor(f) % m.n}${o?.flip ? 'e' : ''}`, m.n > 1 ? `q${Math.floor(f) % m.n}` : 'idle', x); sprite(sh, m, f, x, y, o); };
      const own = c.g.scale.bind(c.g); let k = 1; c.g.scale = (a, b) => { if (k === 1 && now === '' && a > 0) k = a; own(a, b); };
      const dt = pass ? 1 / 12 : 0.25; for (; t < s.secs - dt; t += dt) { now = ''; k = 1; c.tick(dt); cam.push(k); if (now !== mark) { mark = now; since = t; } still = Math.max(still, t - since); }
      if (pass) rows.push({ secs: s.secs, still, cam: [cam[0] ?? 1, cam.at(-1) ?? 1], talk: (s.lines ?? []).reduce((n, [a, , b]) => n + Math.min(b, s.secs) - a, 0) / s.secs, who: Object.fromEntries(Object.entries(log).map(([id, w]) => [id, { poses: w.set.size, idle: w.anims.size === 1 && w.anims.has('idle'), walk: Math.max(...w.x) - Math.min(...w.x) }])) });
      c.drop(); if (!pass && shot === shots.at(-1)) await bm.assets.ready([...need]);
    }
    const cine = open(shots); Object.assign(window, { passo: (s: number) => { for (let t = 0; t < s - 1e-6; t += Math.min(1 / 30, s - t)) cine.tick(Math.min(1 / 30, s - t)); } }); return rows;
  }, { file, names, only });

  // ---- medidas
  console.log(`\n${what}: ${rows.length} planos, ${rows.reduce((n, r) => n + r.secs, 0).toFixed(1)} s\n`); let same = 0;
  rows.forEach((r, i) => {
    const [a, b] = r.cam, cam = Math.abs(a - b) < 0.03 ? `parada ${a.toFixed(2)}` : `${a < b ? 'aproxima' : 'afasta'} ${a.toFixed(2)}>${b.toFixed(2)}`, warn: string[] = []; same = b > a + 0.03 ? same + 1 : 0;
    const dead = Object.entries(r.who).filter(([, w]) => w.idle && w.poses === 1 && w.walk < 6).map(([id]) => id).filter((id) => ['necromante', 'roberson', 'ignara', 'nivea', 'voltaire', 'cronos', 'amora'].includes(id));
    if (dead.length && r.secs > 3) warn.push(`estátua: ${dead.join(', ')}`); if (r.still > 2.5) warn.push(`${r.still.toFixed(1)} s sem ninguém mudar de pose ou lugar`); if (r.talk > 0.85) warn.push('texto quase o tempo todo'); if (same >= 3) warn.push(`${same}º plano seguido que só aproxima`); if (r.secs > 11) warn.push('plano longo');
    console.log(`${String(only ?? i).padStart(2)}  ${r.secs.toFixed(1).padStart(4)} s  câmera ${cam.padEnd(20)} fala ${String(Math.round(r.talk * 100)).padStart(3)}%  ${warn.length ? `! ${warn.join(' · ')}` : 'ok'}`);
  });

  // ---- imagem
  if (out) {
    const total = Math.min(Number(to), rows.reduce((n, r) => n + r.secs, 0)), pics: Buffer[] = [], go = (s: number): Promise<void> => page.evaluate((s) => (window as unknown as { passo(s: number): void }).passo(s), s);
    await page.addStyleTag({ content: `.pular { display: none }${process.env['BASE'] ? '.fala, .letreiro { visibility: hidden !important }' : ''}` }); if (Number(from) > 0) await go(Number(from));
    for (let t = Number(from); t < total - 0.02; t += step) { await go(step); if (!await page.locator('.cine').count()) break; pics.push(await page.screenshot({ type: 'jpeg', quality: 88 })); }
    if (film) {
      const dir = mkdtempSync(join(tmpdir(), 'filme-')); pics.forEach((p, i) => writeFileSync(join(dir, `${String(i).padStart(5, '0')}.jpg`), p));
      const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(1 / step), '-i', join(dir, '%05d.jpg'), '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', out], { stdio: 'inherit' }); rmSync(dir, { recursive: true }); if (r.status) throw new Error('o ffmpeg falhou');
    } else {
      const cols = 4, sheet = await browser.newPage({ viewport: { width: 480 * cols, height: 270 * Math.ceil(pics.length / cols) } });
      await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},480px)">${pics.map((p) => `<img width=480 height=270 src="data:image/jpeg;base64,${p.toString('base64')}">`).join('')}`); await sheet.screenshot({ path: out });
    }
  }
} finally { await browser.close(); vite?.kill(); }
