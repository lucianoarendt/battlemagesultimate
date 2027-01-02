// Gera toda a arte do jogo em apps/client/public/art. Uso: npm run art
import { mkdirSync, writeFileSync } from 'node:fs';
import { DUNGEON_IDS, MAGE_IDS, MAP_IDS, type MageId, dungeonMap } from '@bm/sim';
import { buildDisplayFont } from './display-font.ts';
import { bakeDungeon } from './dungeon-ground.ts';
import { CLASP_POSTERS } from './clasp.ts';
import { CLOCK_POSTERS as CLOCK_CAST, CLOCK_SCENES } from './clock-scenes.ts';
import { buildFont } from './font.ts';
import { COMPANY_POSTERS, COMPANY_SPRITES } from './company.ts';
import { FOE_SPRITES, POSTERS } from './foes.ts';
import { PARK_POSTERS as PARK_CAST, PARK_SCENES } from './park-scenes.ts';
import { guardSheet } from './park-guard.ts';
import { FORGE_POSTERS, FORGE_PROPS, FORGE_SHOTS, FORGE_SPRITES, bakeForge } from './forge.ts';
import { ICE_POSTERS, ICE_PROPS, ICE_SHOTS, ICE_SPRITES, bakeLake } from './frost.ts';
import { BEAR_SPRITES } from './bear.ts';
import { baronParts } from './baron.ts';
import { FX } from './fx.ts';
import { CLOCK_POSTERS, CLOCK_PROPS, CLOCK_SHOTS, CLOCK_SPRITES } from './clock.ts';
import { bakeClock } from './clock-ground.ts';
import { PARK_POSTERS, PARK_PROPS, PARK_SHOTS, PARK_SPRITES } from './park.ts';
import { LAWN_PROPS, LAWN_SHOTS } from './lawn.ts';
import { lawnFoes } from './lawn-foes.ts';
import { garden } from './lawn-map.ts';
import { bakeLawn } from './lawn-ground.ts';
import { bakePark } from './park-ground.ts';
import { TOWER_CAST } from './tower-scenes.ts';
import { TOWER_POSTERS, TOWER_PROPS, TOWER_SHOTS, TOWER_SPRITES } from './tower.ts';
import { bakeTower } from './tower-ground.ts';
import { GIANTS } from './giants.ts';
import { bakeGround, liquidSheet } from './ground.ts';
import { ICON, buildAppIcon, buildFavicon, buildIcons } from './icons.ts';
import { MAGE_ART } from './mages/index.ts';
import { ACTORS, ACT_COLS, acting } from './actors.ts';
import { AIM_OFFSETS, AIM_STEP, YAW } from './aim.ts';
import { FOOT_X, FOOT_Y, FRAME, along, lastTip, layer } from './parts.ts';
import { clockPage, lawnPage, posterPage } from './pages.ts';
import { LAWN_CAST, trim } from './lawn-cast.ts';
import { LAWN_CLOSE } from './lawn-close.ts';
import { LAWN_SCENES } from './lawn-places.ts';
import { AIMED_ANIMS, ANIMS, BIG_ANIMS, type Anim, DIRS, FPS, TURNED_ANIMS, pose } from './pose.ts';
import { PROPS, type PropSprite } from './props.ts';
import { bookcases, covers, hall } from './library.ts';
import { Img } from './raster.ts';
import { type Piece, groundPieces } from '../../apps/client/src/render/ground-pieces.ts';
import { SCENES, STACKS, WINDOWS } from './scenes.ts';
import { RELIC_IDS, RELIC_PROPS, SOUL_PROPS, relicSheet } from './souls.ts';
import { FOE_SHOTS, TOMB_PROPS } from './tomb.ts';
import { BEAST_PROPS, WOOD_POSTERS, WOOD_PROPS, WOOD_SHOTS, bakeForest } from './woods.ts';

const OUT = 'apps/client/public/art';
mkdirSync(OUT, { recursive: true });
const total = (list: readonly Anim[]): number => list.reduce((a, k) => a + ANIMS[k], 0);
// A folha da arena: primeiro o que aponta para a mira (direção x 3 ângulos), depois o que só vira o corpo, e a vitória no fim.
const COLS = 28, perAim = total(AIMED_ANIMS), perDir = total(TURNED_ANIMS), turnedAt = DIRS.length * AIM_OFFSETS.length * perAim, victoryAt = turnedAt + DIRS.length * perDir;
/** Onde fica a ponta do cajado no disparo, por mago e ângulo. */
const tips: Record<string, [number, number][]> = {};
const BIG = 3, BIG_COLS = 7, bigTotal = BIG_ANIMS.reduce((a, k) => a + ANIMS[k], 0);

/** A Nívea sozinha no lago, de testa franzida: a mesma folha da arena, sem as pontas de cajado nem o retrato. */
const MOODS: readonly (readonly [MageId, string, number])[] = [['nivea', 'nivea_brava', 1]];
for (const [id, name, mad] of [...MAGE_IDS.map((m) => [m, m, 0] as const), ...MOODS]) {
  const sheet = new Img(COLS * FRAME, Math.ceil((victoryAt + ANIMS.victory) / COLS) * FRAME);
  let i = 0;
  const put = (dir: (typeof DIRS)[number], a: Anim, f: number, aim: number | null): void => { const fr = layer(); MAGE_ART[id](fr, dir, { ...pose(a, f, aim), mad }); sheet.blit(fr, (i % COLS) * FRAME, Math.floor(i / COLS) * FRAME); i++; };
  const tip: [number, number][] = tips[id] = [];
  for (const dir of DIRS) for (const off of AIM_OFFSETS) for (const a of AIMED_ANIMS) for (let f = 0; f < ANIMS[a]; f++) { put(dir, a, f, YAW[dir] + off * AIM_STEP); if (a === 'cast' && f === 2) { const [x, y] = along(lastTip, 0, 6); tip.push([Math.round(x), Math.round(y)]); } }
  for (const dir of DIRS) for (const a of TURNED_ANIMS) for (let f = 0; f < ANIMS[a]; f++) put(dir, a, f, a === 'hurt' ? YAW[dir] : null);
  for (let f = 0; f < ANIMS.victory; f++) put('down', 'victory', f, null);
  sheet.save(`${OUT}/mage_${name}.png`);
  if (mad) continue;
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

/** Os magos das cinemáticas: o cajado fica em pé na mão, e não esticado para a mira, e cada quadro sai também no dobro da resolução, para os planos de perto. */
const actors: Record<string, { s: string; n: Record<string, number>; /** Onde começam os quadros do tamanho do jogo; os do dobro vêm antes. */ small: number }> = {};
for (const [name, { id, mad = 0, list }] of Object.entries(ACTORS)) {
  const all = list.flatMap(([a, d]) => Array.from({ length: ANIMS[a] }, (_, f) => [a, d, f] as const)), n: Record<string, number> = {}, fine = Math.ceil(all.length / ACT_COLS) * 2, sheet = new Img(ACT_COLS * 2 * FRAME, (fine + Math.ceil(all.length / (ACT_COLS * 2))) * FRAME);
  all.forEach(([a, d, f], i) => { n[`${a}${DIRS.indexOf(d)}`] ??= i; for (const s of [1, 2]) { const fr = layer(s); MAGE_ART[id](fr, d, { ...acting(id, a, d, f), mad }); if (s > 1) sheet.blit(fr, (i % ACT_COLS) * FRAME * 2, Math.floor(i / ACT_COLS) * FRAME * 2); else sheet.blit(fr, (i % (ACT_COLS * 2)) * FRAME, (fine + Math.floor(i / (ACT_COLS * 2))) * FRAME); } });
  sheet.save(`${OUT}/atua_${name}.png`); actors[name] = { s: `atua_${name}`, n, small: fine * FRAME };
}

/** Lado máximo de uma folha: todo celular aceita. */
const TALLEST = 4096;
type Meta = Record<string, { x: number; y: number; w: number; h: number; ax: number; ay: number; n: number; /** A folha, quando o conjunto se divide em várias. */ s?: string }>;
/** Empacota em prateleiras. */
function pack(set: Record<string, PropSprite>, file: string, W = 1024): Meta {
  const meta: Meta = {};
  const items = Object.entries(set).sort((a, b) => b[1].frames[0]!.h - a[1].frames[0]!.h);
  let x = 0, y = 0, shelf = 0;
  for (const [name, s] of items) {
    const { w, h } = s.frames[0]!, full = w * s.frames.length;
    if (full > W) throw new Error(`${name}: a tira de quadros tem ${full} px e não cabe na folha ${file}, de ${W}`);
    if (x + full > W) { x = 0; y += shelf; shelf = 0; }
    meta[name] = { x, y, w, h, ax: s.ax, ay: s.ay, n: s.frames.length };
    x += full; shelf = Math.max(shelf, h);
  }
  if (y + shelf > TALLEST) throw new Error(`${file}: ${y + shelf} px de altura, e há celular que só aceita ${TALLEST}. Divida em folhas, em tools/art/pages.ts`);
  const img = new Img(W, y + shelf);
  for (const [name, s] of items) s.frames.forEach((f, k) => img.blit(f, meta[name]!.x + k * f.w, meta[name]!.y));
  img.save(`${OUT}/${file}.png`);
  return meta;
}
/** Empacota em várias folhas; cada desenho leva o nome da sua. */
function packPages(set: Record<string, PropSprite>, pageOf: (name: string) => string, W: number): Meta {
  const pages = new Map<string, Record<string, PropSprite>>(), all: Meta = {};
  for (const [name, s] of Object.entries(set)) { const p = pageOf(name); pages.set(p, { ...pages.get(p), [name]: s }); }
  for (const [page, some] of pages) for (const [name, m] of Object.entries(pack(some, page, W))) all[name] = { ...m, s: page };
  return Object.fromEntries(Object.keys(set).map((name) => [name, all[name]!]));
}

const props = pack({ ...PROPS, ...TOMB_PROPS, ...WOOD_PROPS, ...SOUL_PROPS, ...BEAST_PROPS, ...RELIC_PROPS, ...FORGE_PROPS, ...ICE_PROPS, ...TOWER_PROPS, ...CLOCK_PROPS, ...PARK_PROPS }, 'props', 1152), fx = pack({ ...FX, ...FOE_SHOTS, ...WOOD_SHOTS, ...FORGE_SHOTS, ...ICE_SHOTS, ...TOWER_SHOTS, ...CLOCK_SHOTS, ...PARK_SHOTS, ...LAWN_SHOTS }, 'fx'), foes = pack({ ...FOE_SPRITES, ...COMPANY_SPRITES, ...FORGE_SPRITES, ...ICE_SPRITES, ...TOWER_SPRITES, ...CLOCK_SPRITES, ...PARK_SPRITES, ...guardSheet(1) }, 'foes', 2048), gramado_jogo = pack({ ...LAWN_PROPS, ...lawnFoes(1) }, 'gramado_jogo', 1400), ursao = pack(BEAR_SPRITES, 'ursao', 1400), barao_duelo = pack(baronParts(1), 'barao_duelo', 1400), barao = pack(baronParts(1.5), 'barao', 1400), barao_perto = pack(baronParts(3), 'barao_perto', 1400), posters = packPages({ ...POSTERS, ...COMPANY_POSTERS, ...WOOD_POSTERS, ...CLASP_POSTERS, ...FORGE_POSTERS, ...ICE_POSTERS, ...TOWER_POSTERS, ...CLOCK_POSTERS, ...PARK_POSTERS }, posterPage, 2048), relogio = packPages(CLOCK_CAST, clockPage, 2048), parque = pack(PARK_CAST, 'parque', 2048), tempestade = pack(TOWER_CAST, 'tempestade', 2048), gramado = packPages(Object.fromEntries(Object.entries({ ...LAWN_CAST, ...LAWN_CLOSE }).map(([id, p]) => [id, trim(p, (w, h) => new Img(w, h))])), lawnPage, 2048);
const giants = Object.fromEntries(MAGE_IDS.map((id) => [id, pack(GIANTS[id], `ult_${id}`, id === 'roberson' ? 1900 : 1400)]));
for (const kind of ['water', 'lava'] as const) liquidSheet(kind).save(`${OUT}/${kind}.png`);
/** Um pedaço de um chão grande. */
const cut = (from: Img, p: Piece): Img => { const out = new Img(p.w, p.h); for (let y = 0; y < p.h; y++) out.d.set(from.d.subarray(((p.y + y) * from.w + p.x) * 4, ((p.y + y) * from.w + p.x + p.w) * 4), y * p.w * 4); return out; };
for (const id of MAP_IDS) { const { ground, tide } = bakeGround(id); ground.save(`${OUT}/ground_${id}.png`); tide?.save(`${OUT}/tide_${id}.png`); }
for (const id of DUNGEON_IDS) if (id === 'ruinas' || id === 'torre') { const map = dungeonMap(id), { ground, ice } = (id === 'torre' ? bakeTower : bakeLake)(map); ground.save(`${OUT}/ground_${map}.png`); ice.save(`${OUT}/ice_${map}.png`); } else if (id === 'relogio' || id === 'parque' || id === 'gramado') { const map = dungeonMap(id); const whole = (id === 'gramado' ? bakeLawn : id === 'parque' ? bakePark : bakeClock)(map), pieces = groundPieces(map); if (!pieces) whole.save(`${OUT}/ground_${map}.png`); else for (const p of pieces) cut(whole, p).save(`${OUT}/${p.name}.png`); } else if (id === 'vulcao') { const map = dungeonMap(id), { ground, tide } = bakeForge(map); ground.save(`${OUT}/ground_${map}.png`); tide.save(`${OUT}/tide_${map}.png`); } else (id === 'floresta' ? bakeForest : bakeDungeon)(dungeonMap(id)).save(`${OUT}/ground_${dungeonMap(id)}.png`);
for (const [name, draw] of Object.entries({ ...SCENES, ...CLOCK_SCENES, ...PARK_SCENES, ...LAWN_SCENES, jardim: garden })) draw().save(`${OUT}/cena_${name}.png`);

hall().save(`${OUT}/santuario.png`); bookcases().save(`${OUT}/estantes.png`); covers().save(`${OUT}/livros.png`);
relicSheet().save(`${OUT}/relics.png`);
buildFont(`${OUT}/battlemages.ttf`); buildDisplayFont(`${OUT}/runa.otf`); buildIcons(`${OUT}/icons.png`); buildFavicon('apps/client/public/favicon.png'); for (const s of [192, 512]) buildAppIcon(`apps/client/public/icone-${s}.png`, s);

const table = (list: readonly Anim[]): Record<string, { at: number; n: number; fps: number }> => { let o = 0; return Object.fromEntries(list.map((a) => { const at = o; o += ANIMS[a]; return [a, { at, n: ANIMS[a], fps: FPS[a] }]; })); };
writeFileSync('apps/client/src/render/atlas.json', `${JSON.stringify({ frame: FRAME, footX: FOOT_X, footY: FOOT_Y, cols: COLS, icon: ICON, perAim, perDir, turnedAt, victoryAt, anims: { ...table(AIMED_ANIMS), ...table(TURNED_ANIMS), ...table(['victory']) }, aimed: AIMED_ANIMS, tips, big: { scale: BIG, cols: BIG_COLS, anims: table(BIG_ANIMS) }, props, fx, giants, foes, posters, relogio, parque, tempestade, gramado, ursao, gramado_jogo, barao_duelo, barao, barao_perto, actors: { cols: ACT_COLS, of: actors }, windows: WINDOWS, stacks: STACKS, relics: RELIC_IDS }, null, 1)}\n`);
console.log('arte pronta');
