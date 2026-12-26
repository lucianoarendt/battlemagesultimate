// Gera toda a arte do jogo em apps/client/public/art. Uso: npm run art
import { mkdirSync, writeFileSync } from 'node:fs';
import { MAGE_IDS, MAP_IDS } from '@bm/sim';
import { buildDisplayFont } from './display-font.ts';
import { buildFont } from './font.ts';
import { FX } from './fx.ts';
import { bakeGround, liquidSheet } from './ground.ts';
import { ICON, buildFavicon, buildIcons } from './icons.ts';
import { MAGE_ART } from './mages/index.ts';
import { FOOT_X, FOOT_Y, FRAME, layer } from './parts.ts';
import { ANIMS, ARENA_ANIMS, BIG_ANIMS, type Anim, DIRS, FPS, pose } from './pose.ts';
import { PROPS, type PropSprite } from './props.ts';
import { Img } from './raster.ts';

const OUT = 'apps/client/public/art';
mkdirSync(OUT, { recursive: true });
const anims = ARENA_ANIMS;
const COLS = 14, perDir = anims.reduce((a, k) => a + ANIMS[k], 0);
const BIG = 3, BIG_COLS = 7, bigTotal = BIG_ANIMS.reduce((a, k) => a + ANIMS[k], 0);

for (const id of MAGE_IDS) {
  const sheet = new Img(COLS * FRAME, Math.ceil((perDir * DIRS.length) / COLS) * FRAME);
  let i = 0;
  for (const dir of DIRS) for (const a of anims) for (let f = 0; f < ANIMS[a]; f++, i++) {
    const fr = layer();
    MAGE_ART[id](fr, dir, pose(a, f));
    sheet.blit(fr, (i % COLS) * FRAME, Math.floor(i / COLS) * FRAME);
  }
  sheet.save(`${OUT}/mage_${id}.png`);
  // Retrato grande, de frente: as mesmas funções em resolução tripla
  const big = new Img(BIG_COLS * FRAME, Math.ceil(bigTotal / BIG_COLS) * FRAME, BIG);
  let b = 0;
  for (const a of BIG_ANIMS) for (let f = 0; f < ANIMS[a]; f++, b++) {
    const fr = layer(BIG);
    MAGE_ART[id](fr, a === 'enter' && f < 5 ? 'side' : 'down', pose(a, f));
    big.blit(fr, (b % BIG_COLS) * FRAME * BIG, Math.floor(b / BIG_COLS) * FRAME * BIG);
  }
  big.save(`${OUT}/big_${id}.png`);
}

/** Empacota em prateleiras. */
function pack(set: Record<string, PropSprite>, file: string): Record<string, { x: number; y: number; w: number; h: number; ax: number; ay: number; n: number }> {
  const W = 1024, meta: ReturnType<typeof pack> = {};
  const items = Object.entries(set).sort((a, b) => b[1].frames[0]!.h - a[1].frames[0]!.h);
  let x = 0, y = 0, shelf = 0;
  for (const [name, s] of items) {
    const { w, h } = s.frames[0]!, full = w * s.frames.length;
    if (x + full > W) { x = 0; y += shelf; shelf = 0; }
    meta[name] = { x, y, w, h, ax: s.ax, ay: s.ay, n: s.frames.length };
    x += full; shelf = Math.max(shelf, h);
  }
  const img = new Img(W, y + shelf);
  for (const [name, s] of items) s.frames.forEach((f, k) => img.blit(f, meta[name]!.x + k * f.w, meta[name]!.y));
  img.save(`${OUT}/${file}.png`);
  return meta;
}

const props = pack(PROPS, 'props'), fx = pack(FX, 'fx');
for (const kind of ['water', 'lava'] as const) liquidSheet(kind).save(`${OUT}/${kind}.png`);
for (const id of MAP_IDS) { const { ground, tide } = bakeGround(id); ground.save(`${OUT}/ground_${id}.png`); tide?.save(`${OUT}/tide_${id}.png`); }

buildFont(`${OUT}/battlemages.ttf`); buildDisplayFont(`${OUT}/runa.otf`); buildIcons(`${OUT}/icons.png`); buildFavicon('apps/client/public/favicon.png');

const table = (list: readonly Anim[]): Record<string, { at: number; n: number; fps: number }> => { let o = 0; return Object.fromEntries(list.map((a) => { const at = o; o += ANIMS[a]; return [a, { at, n: ANIMS[a], fps: FPS[a] }]; })); };
writeFileSync('apps/client/src/render/atlas.json', `${JSON.stringify({ frame: FRAME, footX: FOOT_X, footY: FOOT_Y, cols: COLS, perDir, icon: ICON, dirs: DIRS, anims: table(anims), big: { scale: BIG, cols: BIG_COLS, anims: table(BIG_ANIMS) }, props, fx }, null, 1)}\n`);
console.log('arte pronta');
