// Grava cada suprema, com um bot fugindo dela. Uso, com `npm run dev` no ar:
//   npx tsx tools/ults.ts [pasta] [magos] [url]              um GIF por mago
//   FOLHA=1 npx tsx tools/ults.ts <pasta> [magos] [url]      uma folha de quadros por mago e arena, para conferir o desenho
//   GOLPE=1 npx tsx tools/ults.ts <pasta> cronos [url]     a habilidade 1 (0 a 3) em vez da suprema
import { type Input, MAGE_IDS, MAP_IDS, type MageId, type MapId } from '@bm/sim';
import { type Page, chromium } from '@playwright/test';
import { saveGif } from './gif-encode.ts';

const [, , out = 'docs/capturas/supremas', who = '', url = 'http://localhost:5173'] = process.argv;
const mages = who ? who.split(',') as MageId[] : [...MAGE_IDS], SHEET = !!process.env['FOLHA'], SLOT = Number(process.env['GOLPE'] ?? 4), VIEW = process.env['RIVAL'] ? 1 : 0, MAPS_ON = (process.env['MAPAS']?.split(',') ?? MAP_IDS) as MapId[];
const W = SHEET ? 560 : 480, H = SHEET ? 340 : 290, FPS = SHEET ? 12.5 : 10, SECS = SHEET ? 7.6 : SLOT < 4 ? 6 : 7.4, HOME: Record<MageId, MapId> = { necromante: 'cripta', roberson: 'floresta', ignara: 'vulcao', nivea: 'gelo', voltaire: 'floresta', cronos: 'cripta', amora: 'floresta' };

/** Passa a luta quadro a quadro, com relógio próprio: não depende da velocidade da máquina. */
async function film(page: Page, id: MageId, map: MapId, raw: boolean): Promise<string[]> {
  return page.evaluate(async ({ id, map, raw, W, H, FPS, SECS, SLOT, VIEW }) => {
    const at = <T>(p: string): Promise<T> => import(p) as Promise<T>;
    const { Scene } = await at<typeof import('../apps/client/src/render/scene.ts')>('/src/render/scene.ts'), { LocalSession } = await at<typeof import('../apps/client/src/game/local-session.ts')>('/src/game/local-session.ts'), { loadAssets } = await at<typeof import('../apps/client/src/render/assets.ts')>('/src/render/assets.ts');
    const sim = await at<typeof import('@bm/sim')>('/@fs/' + location.pathname.slice(0, 0) + (await (await fetch('/src/game/local-session.ts')).text()).match(/"\/@fs\/([^"]+sim\/src\/index\.ts[^"]*)"/)![1]!);
    const canvas = document.createElement('canvas'), assets = await loadAssets(() => undefined), scene = new Scene(canvas, assets), foe = id === 'ignara' ? 'nivea' : 'ignara';
    for (const m of [id, foe] as const) { assets.mage(m); assets.giant(m); }
    await new Promise((r) => setTimeout(r, 700));
    const bot = sim.createBot(5, 'dificil'); let go = false, at0 = 0;
    const s: InstanceType<typeof LocalSession> = new LocalSession({ map, mages: [id, foe], seed: 11, names: ['', ''], viewer: VIEW as 0 | 1, sources: [
      ({ me, foe: f }) => ({ b: s.state.halt ? sim.Btn.Basic | (s.state.tick % 40 < 20 ? sim.Btn.Up : sim.Btn.Down) : !go ? 0 : s.state.tick - at0 <= 8 ? sim.SLOT_BTN[SLOT]! : SLOT === 1 && s.state.tick - at0 > 30 ? (s.state.tick - at0 === 75 ? sim.Btn.Skill1 : sim.Btn.Basic | (s.state.tick % 50 < 25 ? sim.Btn.Up : sim.Btn.Down)) : 0, a: sim.radToAim(Math.atan2(f.y - me.y, f.x - me.x)), d: Math.round(Math.hypot(f.x - me.x, f.y - me.y)) }),
      (): Input => { const i = sim.botInput(bot, s.state, 1); return { ...i, b: s.state.zones.some((z) => z.t > 0 && sim.ZONES.get(z.s)?.halts) ? 0 : i.b & 143 }; }, // só foge, menos da badalada
    ] });
    scene.show(s); let now = 1000; const tick = (sec: number): void => { for (let t = 0; t < sec; t += 1 / 50) { now += 20; scene.render(now, 0.02); } };
    tick(3.3);
    const open = ({ floresta: [430, 400], cripta: [430, 420], vulcao: [300, 250], gelo: [430, 420] } as Record<string, [number, number]>)[map]!;
    Object.assign(s.state.mages[0], { x: open[0], y: open[1], uc: 100 }); Object.assign(s.state.mages[1], { x: open[0] + 190, y: open[1] - 10 }); tick(0.5); go = true; at0 = s.state.tick;
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!, all: string[] = []; c.width = W; c.height = H; g.imageSmoothingEnabled = false;
    for (let t = 0; t < SECS; t += 1 / FPS) {
      tick(1 / FPS); g.drawImage(canvas, 0, 0, W, H);
      if (!raw) { all.push(c.toDataURL('image/png')); continue; }
      const d = g.getImageData(0, 0, W, H).data; let q = ''; for (let k = 0; k < d.length; k += 4) q += String.fromCharCode(d[k]!, d[k + 1]!, d[k + 2]!); all.push(btoa(q));
    }
    return all;
  }, { id, map, raw, W, H, FPS, SECS, SLOT, VIEW });
}

const browser = await chromium.launch({ channel: process.env['E2E_CHANNEL'] ?? 'msedge' });
await Promise.all(mages.map(async (id) => {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => console.log('ERRO', id, e.message));
  await page.addInitScript('globalThis.__name = (f) => f'); // o tsx marca funções com __name, que não existe na página
  await page.goto(url); await page.getByTestId('quick').waitFor();
  if (!SHEET) { saveGif(`${out}/${id}${SLOT < 4 ? `-${SLOT}` : ''}.gif`, await film(page, id, HOME[id], true), W, H, FPS); await page.close(); return; }
  for (const map of MAPS_ON) {
    const frames = await film(page, id, map, false), pick = (process.env['QUADROS']?.split(',').map(Number) ?? [6, 13, 18, 23, 28, 34, 42, 50, 58, 64, 72, 82]).map((i) => frames[i]!);
    const sheet = await browser.newPage({ viewport: { width: W * 3, height: H * 4 } });
    await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(3,${W}px)">${pick.map((f) => `<img src="${f}">`).join('')}`); await sheet.waitForTimeout(200);
    await sheet.screenshot({ path: `${out}/${id}-${map}${SLOT < 4 ? `-${SLOT}` : ''}${VIEW ? '-rival' : ''}.png` }); await sheet.close();
  }
  await page.close();
}));
await browser.close();
