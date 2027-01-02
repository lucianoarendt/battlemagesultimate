import {
  AIM_STEPS, ALTAR_CHARGE, MAGES, liquidAt, terrainAt, canSwap, doublesOf, LAWN, nextDouble, type ArenaId, FLAME_LIFE, FOES, MAPS, galeLevel, MOLTEN_WALL, STORY_ALTAR, SUMMONS, CRACK_FULL, type MapId, type Mage, type SimEvent, TILE, ZONES, clamp, getStatus, hasStatus, stilled, dungeonOf, hazardLevel, inBush, iron, maxHp, secs, spec,
} from '@bm/sim';
import type { RenderState, Session } from '../game/session.ts';
import { muffle } from '../audio/synth.ts';
import { calm, settings } from '../settings.ts';
import { type Assets, FX, PROPS, blit, groundOf } from './assets.ts';
import { groundPieces } from './ground-pieces.ts';
import { Camera } from './camera.ts';
import { Strain } from '../pace.ts';
import { type FxWorld, playEvent } from './event-fx.ts';
import { Bridges, Doors, drawChain, drawFoe, drawFoeBar, drawSlash, swims } from './foe-view.ts';
import { drawSoul, drawSoulRing, drawWisp } from './soul-view.ts';
import { drawArcs, drawCountdown, drawCurrent, drawSearch, levelBeside } from './current-view.ts';
import { CLOCK_EXTRAS, clockFutures, clockGround, clockMarks, clockObject, clockSolid, drawEcho, isClock } from './clock-view.ts';
import { isPark, parkGround, parkMarks, parkObject, parkSolid } from './park-view.ts';
import { Lighting } from './lighting.ts';
import { MAP_LOOKS, look } from './looks.ts';
import { type Facing, type Gait, facing, gait } from './facing.ts';
import { type Motion, STILL, chooseShot, drawMage, mageColor, mageTint, staffTip } from './mage-view.ts';
import { Particles } from './particles.ts';
import { SPLIT, ageOf, dividing, drainWorld, drawChime, drawFuture, drawHalt, fracOf, haltLevel } from './time-view.ts';
import { BARE, Gloom, type Stage, drawReaper, ultBodies, ultFront, ultGround, ultParticles, ultSky, ultsOn } from './ult-view.ts';
import { type Fading, SPIRITS, drawFading, drawSpirit } from './spirits.ts';
import { drawZoneBody, drawZoneGround } from './zone-view.ts';
import { BEATEN, type Beaten, LAWN_EXTRAS, drawBeaten, drawLawnSolid, inDuel, isLawn, lawnAmbient, lawnBase, lawnCalm, lawnGround, lawnIce, lawnMage, lawnMarks, lawnObject, lawnSolid } from './lawn-view.ts';

type G = CanvasRenderingContext2D;
interface Solid { y: number; x: number; sprite: string; /** Quadro fixo, para o que não balança. */ frame?: number }
/** Lado de um quadro das folhas de água e lava. */
const POOL = 128;
/** Duração da chegada na arena, em segundos. */
const ARRIVE = 0.5;
const TALL: ReadonlySet<string> = new Set(['necromante', 'roberson', 'voltaire']);
interface Drawable { y: number; draw: () => void }

/** Parede sem vizinho aberto fica no escuro. */
function buried(grid: readonly string[], c: number, r: number): boolean {
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((grid[r + j]?.[c + i] ?? '#') !== '#') return false;
  return true;
}
/** Da linha 50 para baixo, a masmorra da Floresta já é a fábrica: tijolo, ferro e carvão. */
const FACTORY = 50;
const inFactory = (id: MapId, y: number): boolean => id === 'masmorra_floresta' && y >= FACTORY * TILE;
/** Na mata cercada, árvores dentro da borda, menos onde a copa taparia uma sala logo acima. */
function deepWoods(grid: readonly string[], c: number, r: number): boolean {
  if (r >= FACTORY - 1 || (c * 7919 + r * 104729) % 11 > 3) return false;
  for (let j = 1; j <= 4; j++) for (let i = -2; i <= 2; i++) if ((grid[r - j]?.[c + i] ?? '#') !== '#') return false;
  return true;
}
/** No Vulcão, cada trecho tem os próprios enfeites: casas na vila, moldes (um deles, de um rosto), lingotes e pilares da fábrica. */
function forgeSprite(ch: string, c: number, r: number): string { const vila = r < 15 && c < 45; return ch === 'T' ? (vila && c < 23 ? 'tall_vila' : r > 36 && r < 52 && c > 18 ? 'tall_fabrica' : 'tall_vulcao') : vila ? 'low_bigorna' : r > 35 && r < 51 && c > 48 ? (c === 66 && r === 37 ? 'low_rosto' : 'low_molde') : 'low_lingotes'; }
/** Enfeites do lago: a régua da Companhia, com a palavra pintada mais embaixo em cada sala, e barcos no seco, longe da água de hoje. */
const LAKE: readonly (readonly [sprite: string, col: number, row: number, frame: number])[] = [
  ['regua', 6, 2.6, 0], ['regua', 33, 2.6, 1], ['regua', 60, 2.6, 2], ['regua', 66, 28.7, 3], ['regua', 24, 28.7, 4], ['regua', 14, 27.8, 5], ['regua', 40, 45.7, 5], ['regua', 30, 62.7, 6], ['regua', 58, 58.8, 6],
  ['barco_seco', 9, 13.4, 0], ['barco_seco', 40, 3.4, 0], ['barco_seco', 52.4, 16.8, 0], ['barco_seco', 24.4, 57.2, 0], ['low_navio', 10, 63, 0], ['low_navio', 24, 74.6, 0], ['low_navio', 27, 74.8, 0], ['bloco', 40.5, 30, 1], ['bloco', 23, 38, 2], ['bloco', 13.5, 49.4, 3], ['bloco', 52, 60.6, 0],
];
/** Na Torre, cada sala tem os próprios enfeites: vidros e balcões na praça, carteiras na escola, estantes no arquivo. */
function towerSprite(c: number, r: number): string { return r >= 84 ? (c < 26 ? ((c + r) % 2 ? 'low_balcao' : 'low_vidro') : 'low_escola') : r >= 62 && c >= 52 ? 'low_arquivo' : 'low_brinquedos'; }
const isIce = (k: string): boolean => k === 'sheet' || k === 'rotten' || k === 'water';
/** Quanto dura cada ponte de raízes, em segundos, se ela arde. */
const burnsOf = (s: RenderState['s']): number => (s.story ? dungeonOf(s.story).burns ?? 0 : 0);
function solidsOf(id: MapId): Solid[] {
  const map = MAPS[id], { skin } = MAP_LOOKS[id], wall = MAP_LOOKS[id].border === 'wall', out: Solid[] = [];
  map.grid.forEach((row, r) => [...row].forEach((ch, c) => {
    const x = c * TILE + TILE / 2, y = r * TILE + TILE / 2;
    if (id === 'masmorra_vulcao' && (ch === 'T' || ch === 'o')) { out.push({ x, y: y + (ch === 'T' ? 10 : 12), sprite: forgeSprite(ch, c, r) }); return; }
    if (id === 'masmorra_gelo' && ch === 'o') { out.push({ x, y: y + 12, sprite: r < 15 ? 'bloco' : 'low_gelo', frame: (c * 7 + r) % 4 }); return; }
    if (id === 'masmorra_torre' && (ch === 'T' || ch === 'o')) { const sprite = ch === 'o' ? towerSprite(c, r) : r < 82 && r > 28 ? 'tall_cano' : 'tall_torre'; out.push({ x, y: y + (ch === 'T' ? 10 : 12), sprite, frame: (c * 7 + r * 3) % (PROPS[sprite]?.n ?? 1) }); return; }
    if (id === 'masmorra_torre' && ch === '#' && !buried(map.grid, c, r)) { out.push({ x: c * TILE, y: (r + 1) * TILE, sprite: 'border_torre' }); return; }
    if (id === 'masmorra_relogio' && (ch === 'T' || ch === 'o')) { const it = clockSolid(map.grid, ch, c, r); if (it) out.push({ x: x + it.dx, y: y + (ch === 'T' ? 10 : 12), sprite: it.sprite, frame: it.frame }); return; }
    if (id === 'masmorra_relogio' && ch === '#' && !buried(map.grid, c, r)) { out.push({ x: c * TILE, y: (r + 1) * TILE, sprite: 'border_relogio' }); return; }
    if (id === 'masmorra_gramado') { if ((ch === '#' && !buried(map.grid, c, r)) || ch === 'o') { const it = lawnSolid(map.grid, ch, c, r); if (it) out.push(it); } return; }
    if (id === 'masmorra_parque' && (ch === 'T' || ch === 'o')) { const it = parkSolid(map.grid, ch, c, r); if (it) out.push({ x: x + it.dx, y: y + it.dy, sprite: it.sprite, frame: it.frame }); return; }
    if (id === 'masmorra_parque' && ch === '#' && !buried(map.grid, c, r)) { out.push({ x: c * TILE, y: (r + 1) * TILE, sprite: 'border_parque' }); return; }
    const mill = id === 'masmorra_floresta', south = inFactory(id, y);
    if (ch === '#' && buried(map.grid, c, r)) { if (mill && deepWoods(map.grid, c, r)) out.push({ x: x + ((c * 13) % 9) - 4, y: y + 10, sprite: 'tall_floresta' }); return; }
    if (south && ch === '#') { out.push({ x: c * TILE, y: (r + 1) * TILE, sprite: 'border_fabrica' }); return; }
    if (mill && ch === 'o') { out.push({ x, y: y + 12, sprite: south ? 'carvao' : c < 46 ? 'low_floresta' : r > 16 ? 'toras' : 'toco' }); return; }
    if (south && ch === 'T') { out.push({ x, y: y + 10, sprite: 'tall_fabrica' }); return; }
    if (ch === '#') out.push(wall ? { x: c * TILE, y: (r + 1) * TILE, sprite: `border_${skin}` } : { x, y: y + 14, sprite: `border_${skin}` });
    if (ch === 'T') out.push({ x, y: y + 10, sprite: `tall_${skin}` });
    if (ch === 'K') out.push({ x, y: y + 12, sprite: 'coffin', frame: 2 });
    if (ch === 'o') out.push({ x, y: y + 12, sprite: `low_${skin}` });
  }));
  if (id === 'masmorra_relogio') for (const [sprite, c, r, frame] of CLOCK_EXTRAS) out.push({ x: c * TILE, y: r * TILE, sprite, frame });
  if (id === 'masmorra_gramado') out.push(...LAWN_EXTRAS);
  if (id === 'masmorra_gelo') for (const [sprite, c, r, frame] of LAKE) out.push({ x: c * TILE, y: r * TILE, sprite, frame });
  return out;
}

/** Blocos do mapa com líquido à vista. O chão é vazado até uma célula além da margem. */
function poolsOf(id: MapId, ice: ReadonlyMap<number, number>): Set<string> {
  const { terrain, cols } = MAPS[id], out = new Set<string>();
  terrain.forEach((t, i) => {
    if (t !== 'water' && t !== 'deep' && t !== 'lava' && t !== 'tide' && !ice.has(i)) return;
    const c = i % cols, r = Math.floor(i / cols);
    for (const dc of [-1, 1]) for (const dr of [-1, 1]) out.add(`${Math.floor(((c + dc) * TILE) / POOL) * POOL},${Math.floor(((r + dr) * TILE) / POOL) * POOL}`);
  });
  return out;
}

/** Desenha uma partida. Não altera nada nela. */
export class Scene {
  readonly cam = new Camera();
  readonly ps = new Particles();
  private readonly g: G;
  private readonly strain = new Strain();
  /** Pontos de CSS por ponto do mundo. */
  private zoom = 1;
  private readonly light = new Lighting();
  private readonly gloom = new Gloom();
  private readonly canvas: HTMLCanvasElement;
  private readonly assets: Assets;
  private session: Session | null = null;
  private map: MapId | null = null;
  private solids: Solid[] = [];
  private fx: FxWorld;
  private lastPos: [number, number][] = [[0, 0], [0, 0]];
  private moving: [number, number] = [0, 0];
  /** Para onde cada um está desenhado e como anda: guardados para não tremer nas fronteiras. */
  private readonly face: [Facing | null, Facing | null] = [null, null];
  private readonly vel: [[number, number], [number, number]] = [[0, 0], [0, 0]];
  private readonly step: [Gait, Gait] = ['walk', 'walk'];
  /** Tiros que acabaram de sair: nascem na ponta do cajado e alcançam a posição verdadeira. */
  private readonly born = new Map<number, { dx: number; dy: number; t: number }>();
  private torches: [number, number][] = [];
  /** Célula do mapa para objeto de gelo, no lago. */
  private readonly ice = new Map<number, number>();
  /** Blocos em que o líquido aparece, fora os da beira do mapa. No resto ele ficaria debaixo do chão. */
  private pools: ReadonlySet<string> = new Set();
  private readonly doors = new Doors();
  private readonly bridges = new Bridges();
  /** Balanço da arena. Para junto com o tempo; `live` nunca para. */
  private clock = 0;
  private live = 0;
  /** Segundos desde que os dois começaram a chegar pelas laterais; nulo quando já estão no lugar. */
  private coming: number | null = null;
  /** Quanto a barca do Roberson deita na curva. */
  private readonly heel: [number, number] = [0, 0];
  onEvent: (e: SimEvent) => void = () => undefined;
  /** Quem mira com o controle não tem cursor: ganha uma marca no chão, na distância escolhida. */
  readonly reticle: [boolean, boolean] = [false, false];

  constructor(canvas: HTMLCanvasElement, assets: Assets) {
    this.canvas = canvas; this.assets = assets; this.g = canvas.getContext('2d', { alpha: false })!;
    this.fx = { ps: this.ps, cam: this.cam, shots: [], flashes: [], bounce: new Map(), viewer: null, muzzle: () => null };
    const fit = (): void => this.resize();
    addEventListener('resize', fit); fit();
  }

  /** Versão curta da entrada, no fim da contagem. É só desenho: a posição na partida não muda. */
  arrive(): void { this.coming = calm() ? null : 0; }

  show(session: Session | null, wholeMap: MapId | null = null): void {
    this.session = session; this.map = null; muffle(false); this.ps.hold(false); this.coming = null; this.ps.clear(); this.cam.reset(); this.beaten = [];
    this.fx.shots = []; this.fx.flashes = []; this.fx.viewer = session?.viewer ?? null; this.face[0] = this.face[1] = null; this.born.clear();
    this.cam.wide = 0; this.cam.fit = wholeMap ? { w: MAPS[wholeMap].w, h: MAPS[wholeMap].h + 30 } : null;
    this.resize(); this.heat();
  }
  /** Abre, aos poucos, as folhas de quem está em campo. */
  heat(): void { this.cold = this.session ? this.assets.cast() : []; }
  /** Folhas que ainda não foram pintadas nesta luta. */
  private cold: HTMLImageElement[] = [];
  /** O navegador só abre uma imagem de verdade na primeira vez que a pinta, e isso trava um quadro. Aqui é um ponto de cada folha, uma por quadro, ainda na contagem e debaixo do chão. */
  private warm(g: G): void { const img = this.cold.pop(); if (img) g.drawImage(img, 0, 0, 1, 1, 0, 0, 1, 1); }

  /** A arena é pintada na resolução do pixel art. Quem amplia é o navegador, que faz isso por muito menos do que um segundo desenho em tela cheia. */
  private resize(): void {
    const { canvas, cam } = this, dpr = Math.min(3, devicePixelRatio || 1);
    cam.resize(Math.round(innerWidth * dpr), Math.round(innerHeight * dpr)); this.zoom = cam.scale / dpr;
    canvas.width = Math.ceil(cam.w * cam.grain); canvas.height = Math.ceil(cam.h * cam.grain);
    // Por transformação, e não por largura: o tamanho em CSS é arredondado e entortaria uma coluna de pontos.
    canvas.style.width = `${canvas.width}px`; canvas.style.height = `${canvas.height}px`; canvas.style.transform = `scale(${this.zoom / cam.grain})`;
    canvas.style.imageRendering = Number.isInteger(cam.scale) ? '' : 'auto';
  }

  /** Ponto da tela (CSS px) para o mundo. */
  toWorld(x: number, y: number): { x: number; y: number } { return { x: x / this.zoom + this.cam.x, y: y / this.zoom + this.cam.y }; }
  toScreen(x: number, y: number): { x: number; y: number } { return { x: (x - this.cam.x) * this.zoom, y: (y - this.cam.y) * this.zoom }; }

  render(now: number, dt: number): RenderState | null {
    const rs = this.session?.frame(now);
    if (!rs || !this.session) return null;
    const { s } = rs;
    if (this.map !== s.map) this.setMap(s.map);
    this.live += dt; if (!s.halt) this.clock += dt;
    muffle(!!s.halt); this.ps.hold(!!s.halt);
    if (this.coming !== null && ((this.coming += dt) >= ARRIVE || s.phase !== 'countdown')) { this.coming = null; s.mages.forEach((m) => this.ps.burst(m.x, m.y, { n: 16, c: ['#ffffff', mageColor(m.kind)], speed: 90, life: 0.5, z: 2, glow: true })); this.cam.shake(0.12); }
    this.fx.viewer = this.session.viewer;
    this.aimCamera(rs, dt);
    if (this.strain.tired(!!this.cam.wide && !this.cam.soft, dt)) { this.cam.soft = true; this.resize(); }
    s.mages.forEach((m, i) => { this.face[i] = facing(m.aim, this.face[i]); });
    this.fx.muzzle = (o, x, y) => this.muzzle(s, o, x, y);
    for (const e of this.session.drain()) { playEvent(e, s, this.fx); this.onEvent(e); if (e.k === 'foedeath' && (e.s === 'vigia' || e.s === 'cobrador')) this.beaten.push({ kind: e.s, x: e.x, y: e.y, t: 0 }); }
    if (this.beaten.length) { for (const b of this.beaten) b.t += dt; this.beaten = this.beaten.filter((b) => b.t < BEATEN); }
    this.track(rs, dt); this.doors.step(s, dt); this.bridges.step(s, this.clock);
    this.ps.update(dt);
    if (!s.halt) this.weather(s.map, dt, galeLevel(s)); this.gloom.step(s, dt); ultParticles(s, this.ps, dt);

    const g = this.g, { cam } = this;
    g.imageSmoothingEnabled = cam.grain < 1;
    g.setTransform(cam.grain, 0, 0, cam.grain, 0, 0);
    this.warm(g);
    g.fillStyle = inFactory(s.map, cam.y + cam.h) ? '#1d1a20' : MAP_LOOKS[s.map].back; g.fillRect(0, 0, cam.w, cam.h);
    g.translate(-cam.ox, -cam.oy);
    this.drawGround(g, rs);
    this.drawSorted(g, rs);
    this.ps.draw(g, cam, false);
    for (const f of this.fx.flashes) this.light.add(f.x, f.y, f.r, f.c, f.t / f.life);
    this.fx.flashes = this.fx.flashes.filter((f) => (f.t -= dt) > 0);
    g.setTransform(cam.grain, 0, 0, cam.grain, 0, 0);
    this.light.apply(g, cam, s.story?.dark ? '#1c1a34' : this.gloom.ambient(inFactory(s.map, cam.y + cam.h / 2) ? '#8b7c86' : isLawn(s) ? lawnAmbient(s, cam.x + cam.w / 2, cam.y + cam.h / 2) : MAP_LOOKS[s.map].ambient));
    const still = haltLevel(s, rs.time % 1); if (still) drainWorld(g, cam, still);
    g.translate(-cam.ox, -cam.oy);
    if (still) this.drawLively(g, rs);
    this.ps.draw(g, cam, true); ultFront(this.stage(rs));
    this.drawBars(g, rs);
    this.ps.drawLabels(g);
    return rs;
  }

  /** Ponta do cajado do dono, se o tiro nasceu junto dele (e não de um cogumelo, espelho ou miragem). */
  private muzzle(s: RenderState['s'], owner: number, x: number, y: number): [number, number] | null {
    const m = s.mages[owner as 0 | 1] as Mage | undefined;
    if (!m || (owner === 1 && s.story?.wisp)) return null; // a fagulha sai da própria Vela
    let at: { x: number; y: number } | null = null, f: Facing | null = null, near = 44; // a dona ou a cópia dela que estiver mais perto de onde o tiro nasceu
    if (!m.ghost) { near = Math.hypot(m.x - x, m.y - y); at = m; f = this.face[owner as 0 | 1]; }
    for (const sm of doublesOf(s, owner)) { const d = Math.hypot(sm.x - x, sm.y - y); if (d < near) { near = d; at = sm; f = this.pose(s, sm).face; } }
    if (!at || !f || near > 44) return null;
    const [dx, dy] = staffTip(m.kind, f); return [at.x + dx, at.y + dy];
  }
  /** Uma cópia olha para onde a dona aponta e anda com as mesmas pernas. */
  private pose(s: RenderState['s'], sm: RenderState['s']['sums'][number]): { aim: number; face: Facing; motion: Motion } {
    const o = s.mages[sm.o as 0 | 1], a = (o.aim / 512) * Math.PI, aim = ((Math.round((Math.atan2(o.y + Math.sin(a) * o.ad - sm.y, o.x + Math.cos(a) * o.ad - sm.x) / Math.PI) * 512) % 1024) + 1024) % 1024;
    return { aim, face: facing(aim), motion: { moving: true, ...gait(Math.cos(sm.f), Math.sin(sm.f), aim) } };
  }
  private motion(m: Mage, i: 0 | 1): Motion {
    if (this.moving[i] <= 24) return STILL;
    const g = gait(this.vel[i][0], this.vel[i][1], m.aim, this.step[i]); this.step[i] = g.gait;
    return { moving: true, ...g };
  }

  /** Quem não parou volta por cima do véu cinza, com as próprias cores. */
  private drawLively(g: G, rs: RenderState): void {
    const { s, time } = rs, list: Drawable[] = [];
    s.mages.forEach((m, i) => { if (!m.ghost && !stilled(s, i)) list.push({ y: m.y, draw: () => this.drawOneMage(g, rs, i as 0 | 1, true) }); });
    for (const sm of s.sums) if (!stilled(s, sm.o)) list.push({ y: sm.y, draw: () => this.drawSummon(g, rs, sm) });
    list.push(...this.shots.filter((d) => !stilled(s, d.o)));
    list.sort((a, b) => a.y - b.y); for (const d of list) d.draw();
    drawHalt(g, s, time % 1, this.cam, this.session!.viewer);
  }

  private setMap(id: MapId): void {
    this.ice.clear(); MAPS[id].objects.forEach((o, i) => { if (isIce(o.k)) this.ice.set(Math.floor(o.y / TILE) * MAPS[id].cols + Math.floor(o.x / TILE), i); });
    this.pools = poolsOf(id, this.ice);
    this.map = id; this.solids = solidsOf(id); this.torches = []; this.doors.reset(); this.bridges.reset();
    // Numa dungeon as tochas ficam nas paredes do fundo de cada sala.
    if (id === 'masmorra_cripta') MAPS[id].grid.forEach((row, r, grid) => [...row].forEach((ch, c) => { if (ch === '#' && c % 5 === 2 && '.' === grid[r + 1]?.[c] && grid[r + 1]![c - 1] === '.' && grid[r + 1]![c + 1] === '.') this.torches.push([c * TILE + 16, (r + 1) * TILE + 4]); }));
    if (MAP_LOOKS[id].torches) { const m = MAPS[id]; for (let c = 3; c < m.cols - 2; c += 5) this.torches.push([c * TILE + 16, TILE + 4], [c * TILE + 16, (m.rows - 1) * TILE + 6]); }
  }

  /** Canto da tela por onde as almas entram, fixado quando a oferta começa. */
  private gate: { x: number; y: number } | null = null;

  private aimCamera({ s }: RenderState, dt: number): void {
    const v = this.session!.viewer, map = MAPS[s.map];
    let x: number, y: number;
    if (v === null) { x = (s.mages[0].x + s.mages[1].x) / 2; y = (s.mages[0].y + s.mages[1].y) / 2; }
    else { const m = s.mages[v], a = (m.aim / 1024) * Math.PI * 2, d = Math.min(m.ad, 260) * 0.24; x = m.x + Math.cos(a) * d; y = m.y + Math.sin(a) * d; }
    const foe = v === null ? null : s.mages[v === 0 ? 1 : 0]; // com uma suprema no ar, a vista se inclina para onde ela está
    if (foe && !foe.ghost && !s.story && !dividing(s, v === 0 ? 1 : 0)) { const me = s.mages[v!], k = this.gloom.level * 0.38, d = Math.hypot(foe.x - me.x, foe.y - me.y) || 1, by = Math.min(d, 270) * k / d; x += (foe.x - me.x) * by; y += (foe.y - me.y) * by; }
    const boss = s.sums.find((sm) => sm.e && FOES[sm.s]!.boss); // o chefe puxa a vista para caber na tela
    const wide = boss?.s === 'cronometro' ? 480 : boss?.s === 'ursao' ? 600 : inDuel(s) ? 480 : s.story?.lawn?.ring ? 480 : boss?.s === 'barao' ? 430 : 0;
    // No Ursão, a tela tem de mostrar o rosto e os dois braços.
    if (wide !== this.cam.wide) { const { cam } = this, w = cam.w, hh = cam.h; cam.wide = wide; this.resize(); cam.x += (w - cam.w) / 2; cam.y += (hh - cam.h) / 2; }
    const knot = s.sums.find((sm) => sm.s === 'laco' && sm.hp > 0); // o laço nasce no fundo da sala, e é nele que se bate
    if (knot && v !== null) { x += clamp(knot.x - s.mages[v].x, -260, 260) * 0.32; y += clamp(knot.y - s.mages[v].y, 0, 300) * 0.75; }
    else if (boss && v !== null) { x += clamp(boss.x - s.mages[v].x, -260, 260) * 0.32; y += clamp(boss.y - (boss.s === 'ursao' ? 170 : 90) - s.mages[v].y, wide ? -300 : -210, 210) * (wide ? 0.6 : 0.44); y = Math.max(y, s.mages[v].y + 14 - this.cam.h * 0.29); } // mas o mago nunca desce até a barra de magias
    if (boss && v === null) { x += clamp(boss.x - x, -260, 260) * 0.3; y += clamp(boss.y - 90 - y, -210, 210) * 0.4; }
    const ring = s.story?.lawn?.ring; if (ring) { x = ring.x; y = ring.y - 88; } // na recusa cabem o Barão em cima e as cinco luzes
    if (inDuel(s)) { const [gx, gy, gw, gh] = LAWN.green; x = gx + gw / 2; y = gy + gh / 2 + 6; } // o duelo inteiro cabe na tela, como cabia em 2017
    const court = s.story?.offer?.[1]; if (court && court.v < 0) x += (court.x - x) * 0.4; // e durante o cortejo olha para as almas
    this.cam.follow(x, y, map.w, map.h + (s.story ? 90 : 0), dt, settings.shake, boss?.s === 'dinamo' ? 76 : wide ? 110 : 0); // eles são altos, e a arena encosta na beira do mapa
  }

  /** Espíritos no ar, para o corpo se desfazer onde cada um sumiu. */
  private readonly beasts = new Map<number, Fading>();
  private fading: Fading[] = [];
  /** A barca em água ou lava: duas ondas que abrem atrás da proa, respingo alto e espuma. */
  private surf(s: RenderState['s'], m: Mage, i: number, dt: number): void {
    const t = terrainAt(MAPS[s.map], m.x, m.y), hot = t === 'lava' || t === 'tide', c = hot ? ['#fff4c4', '#ffd76b', '#ff8a33', '#c8401a'] : ['#ffffff', '#d8f5fd', '#8ccbe6', '#4f97c4'];
    const fast = this.moving[i]! > 60, [vx, vy] = this.vel[i]!, a = Math.atan2(vy, vx);
    if (!fast) { if (Math.random() < dt * 2) this.ps.ring(m.x, m.y + 4, 14, 34, c[1]!, 0.8, 1); return; }
    for (const side of [-1, 1]) if (Math.random() < dt * (m.dash ? 90 : 42)) this.ps.burst(m.x + Math.cos(a) * 16, m.y + 4 + Math.sin(a) * 12, { n: m.dash ? 3 : 2, c, speed: m.dash ? 170 : 105, angle: a + side * 2.25, arc: 0.3, up: m.dash ? 120 : 70, g: 300, life: 0.55, z: 2, size: 3, glow: hot });
    if (Math.random() < dt * 3.5) this.ps.ring(m.x - Math.cos(a) * 18, m.y + 5 - Math.sin(a) * 12, 8, 24, c[1]!, 0.45, 1);
  }
  /** Quem está andando de verdade (vale para o rival interpolado também) e o que isso levanta do chão. */
  private track({ s, time }: RenderState, dt: number): void {
    s.mages.forEach((m, i) => {
      const [px, py] = this.lastPos[i]!, surfing = MAGES[m.kind].sails && this.moving[i]! > 60 && !m.dead && liquidAt(s, MAPS[s.map], m.x, m.y), turn = surfing ? -0.13 + Math.sin(this.clock * 9) * 0.03 : m.kind === 'roberson' && !m.dead ? clamp((m.y - py) / Math.max(dt, 0.004) / 900, -0.14, 0.14) : 0, v = Math.hypot(m.x - px, m.y - py) / Math.max(dt, 0.004);
      this.lastPos[i] = [m.x, m.y]; this.heel[i] = this.heel[i]! * 0.86 + turn * 0.14;
      this.moving[i] = this.moving[i]! * 0.7 + (v > 900 ? 0 : v) * 0.3;
      if (v < 900) { const w = this.vel[i]!, q = Math.max(dt, 0.004); w[0] = w[0] * 0.75 + ((m.x - px) / q) * 0.25; w[1] = w[1] * 0.75 + ((m.y - py) / q) * 0.25; }
      if (m.ghost || m.dead) return;
      const c = mageColor(m.kind);
      if (this.moving[i]! > 60 && Math.random() < dt * 9) this.ps.burst(m.x, m.y, { n: 1, c: MAP_LOOKS[s.map].dust, speed: 14, life: 0.4, z: 1 });
      const wet = MAGES[m.kind].sails && !m.dead && liquidAt(s, MAPS[s.map], m.x, m.y);
      if (wet) this.surf(s, m, i, dt);
      if (m.kind === 'roberson' && !wet && this.moving[i]! > 40) this.ps.burst(m.x, m.y + 2, { n: m.dash ? 5 : 1, c: ['#eafff6', '#8df5c8', '#4fd6a0'], speed: m.dash ? 80 : 16, up: m.dash ? 60 : 8, life: 0.55, z: 1, glow: true, spread: 16 }); // rastro da barca
      if (m.dash) this.ps.burst(m.x, m.y, { n: 3, c: ['#ffffff', c], speed: 30, life: 0.4, z: 10, glow: true, spread: 8 });
      if (hasStatus(m, 'burn') && Math.random() < dt * 24) this.ps.burst(m.x, m.y, { n: 1, c: look('fireball').c, speed: 12, up: 60, life: 0.5, z: 14, glow: true, spread: 8 });
      if (hasStatus(m, 'power') && Math.random() < dt * 20) this.ps.burst(m.x, m.y, { n: 1, c: ['#fff2c0', '#ffc04a'], speed: 8, up: 70, life: 0.6, z: 2, glow: true, spread: 12 });
      if (hasStatus(m, 'regen') && Math.random() < dt * 10) this.ps.burst(m.x, m.y, { n: 1, c: ['#7dff9a'], speed: 8, up: 50, life: 0.6, z: 4 });
    });
    const flying = new Set(s.proj.map((p) => p.id));
    for (const id of this.born.keys()) if (!flying.has(id)) this.born.delete(id);
    for (const p of s.proj) { const b = this.born.get(p.id); if (b) { b.t += dt; continue; } const at = this.muzzle(s, p.o, p.x, p.y); this.born.set(p.id, at ? { dx: at[0] - p.x, dy: at[1] - (p.y - 18), t: 0 } : { dx: 0, dy: 0, t: 1 }); }
    for (const [id, f] of this.beasts) if (!flying.has(id)) { this.beasts.delete(id); this.fading.push(f); }
    for (const f of this.fading) f.age += dt; this.fading = this.fading.filter((f) => f.age < 0.45);
    for (const p of s.proj) if (SPIRITS[p.s]) this.beasts.set(p.id, { s: p.s, x: p.x, y: p.y, vx: p.vx, vy: p.vy, age: 0 });
    for (const p of s.proj) if (Math.random() < dt * 45) this.ps.burst(p.x, p.y, { n: 1, c: look(p.s).c, speed: 12, life: 0.35, z: 18, glow: p.s !== 'wooden_arrow', spread: 3 });
    for (const z of s.zones) {
      const sp = spec(ZONES, z.s), on = z.t - secs(sp.delay);
      if (on < 0 || !sp.every || sp.at === 'arena') continue;
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * sp.radius, x = z.x + Math.cos(a) * r, y = z.y + Math.sin(a) * r * 0.88;
      if (Math.random() < dt * sp.radius * 0.35) this.ps.burst(x, y, { n: 1, c: look(z.s).c, speed: 8, up: 40, life: 0.7, z: 2, glow: true });
    }
    for (const sh of this.fx.shots) sh.t += dt;
    this.fx.shots = this.fx.shots.filter((x) => x.t < x.life);
    for (const [k, t] of this.fx.bounce) if (t - dt <= 0) this.fx.bounce.delete(k); else this.fx.bounce.set(k, t - dt);
    const tide = hazardLevel(MAPS[s.map], 'tide', s.ft);
    if (tide === 1 && Math.floor(time) % 10 === 0) this.cam.shake(0.05);
  }

  private weather(id: MapId, dt: number, gale: 0 | 1 | 2): void {
    const { cam, ps } = this;
    if (gale) for (let i = 0; i < (gale === 2 ? 4 : 1); i++) if (Math.random() < dt * 40) ps.burst(cam.x + Math.random() * cam.w, cam.y + Math.random() * cam.h * 0.8, { n: 1, c: Math.random() < 0.3 ? ['#8a8e98', '#5c6068'] : ['#ffffff', '#cfe2ee'], speed: gale === 2 ? 420 : 170, angle: Math.PI / 2, arc: 0.12, life: 0.7, z: 20, drag: 0, size: gale === 2 ? 3 : 2 });
    const w = inFactory(id, cam.y + cam.h / 2) ? 'brasa' : MAP_LOOKS[id].weather, x = cam.x + Math.random() * cam.w, y = cam.y + Math.random() * cam.h;
    const rate = { polen: 5, poeira: 5, brasa: 16, neve: 42 }[w];
    if (Math.random() > dt * rate) return;
    if (w === 'polen') ps.burst(x, y, { n: 1, c: Math.random() < 0.3 ? ['#b4e68c', '#51aa4c'] : ['#fff6c0', '#e8d98a'], speed: 22, angle: 0.4, arc: 1, life: 2.6, z: 30, drag: 0.1, up: -8 });
    if (w === 'poeira') ps.burst(x, y, { n: 1, c: Math.random() < 0.25 ? ['#8cf0cf', '#3fbf9a', '#1c6b58'] : ['#8a83a8', '#625c80'], speed: 10, life: 2.4, z: 20, drag: 0.1, up: 12, glow: true });
    if (w === 'brasa') ps.burst(x, y, { n: 1, c: ['#ffd76b', '#ff9a3d', '#b3261a'], speed: 22, angle: -0.6, arc: 1.2, life: 1.8, z: 4, drag: 0.1, up: 42, glow: true });
    if (w === 'neve') ps.burst(x, y, { n: 1, c: id === 'masmorra_gelo' && Math.random() < 0.4 ? ['#7c828e', '#5a606c'] : ['#ffffff'], speed: 45, angle: 2.4, arc: 0.6, life: 1.9, z: 60, drag: 0.05, up: -40 });
  }

  private drawGround(g: G, { s, time }: RenderState): void {
    const { cam, assets, light } = this, map = MAPS[s.map];
    const joined = map.terrain, wet = joined.includes('water') || joined.includes('deep') || this.ice.size > 0, hot = joined.includes('lava') || joined.includes('tide');
    if (wet || hot) {
      const img = hot ? assets.lava : assets.water, pool = assets.water, f = Math.floor(this.clock * (hot ? 6 : 9)) % 12;
      const S = img.height;
      for (let y = Math.floor(cam.oy / S) * S; y < cam.oy + cam.h; y += S) for (let x = Math.floor(cam.ox / S) * S; x < cam.ox + cam.w; x += S) if (this.pools.has(`${x},${y}`) || x < 0 || y < 0 || x + S > map.w || y + S > map.h) g.drawImage(img, f * S, 0, S, S, x, y, S, S);
      // Onde há fogo e água, a água só aparece nas próprias células.
      if (hot && wet) { const P = pool.height, q = Math.floor(this.clock * 9) % 12; map.terrain.forEach((t, i) => { if (t !== 'water') return; const x = (i % map.cols) * TILE, y = Math.floor(i / map.cols) * TILE; if (cam.sees(x, y, 40)) g.drawImage(pool, q * P + (x % P), y % P, TILE, TILE, x, y, TILE, TILE); }); }
    }
    const tideImg = assets.tide[s.map as ArenaId] ?? (map.mechanics.some((m) => m.type === 'tide') ? assets.extra(`tide_${s.map}`) : null), lvl = hazardLevel(map, 'tide', s.ft);
    if (tideImg) {
      const now = lvl === 2 ? 0 : lvl === 1 ? 0.72 + 0.2 * Math.sin(this.clock * 14) : 1;
      this.tideAlpha += (now - this.tideAlpha) * 0.12;
      if (this.tideAlpha > 0.02) { g.globalAlpha = this.tideAlpha; g.drawImage(tideImg, 0, 0); g.globalAlpha = 1; }
    }
    const pieces = groundPieces(s.map), ground = pieces ? null : groundOf(assets, s.map); if (ground) g.drawImage(ground, 0, 0);
    if (isLawn(s)) lawnBase(g);
    if (pieces) for (const p of pieces) if (p.x < cam.ox + cam.w && p.y < cam.oy + cam.h && p.x + p.w > cam.ox && p.y + p.h > cam.oy) { const img = assets.extra(p.name); if (img) g.drawImage(img, p.x, p.y); }
    if (hot) map.terrain.forEach((t, i) => { if ((t === 'lava' || t === 'deep' || (t === 'tide' && lvl === 2)) && (i % map.cols + Math.floor(i / map.cols)) % 2 === 0) light.add((i % map.cols) * TILE + 16, Math.floor(i / map.cols) * TILE + 16, 62, '#ff6a1a', 0.42 + 0.08 * Math.sin(this.clock * 3 + i)); });
    const spikes = hazardLevel(map, 'spikes', s.ft);
    const press = s.map === 'masmorra_vulcao';
    map.terrain.forEach((t, i) => {
      const x = (i % map.cols) * TILE + 16, y = Math.floor(i / map.cols) * TILE + (press ? 16 : 18); if (t === 'floor' || !cam.sees(x, y, 60)) return;
      if (t === 'spikes') blit(g, assets.props, PROPS[press ? 'prensa' : 'spikes']!, spikes, x, y);
      if (t === 'east' || t === 'west') { g.save(); g.translate(x, y); if (t === 'west') g.scale(-1, 1); blit(g, assets.props, PROPS['esteira']!, Math.floor(this.clock * 10) % 4, 0, 0); g.restore(); }
    });
    this.drawIce(g, s); if (s.story) drawCurrent(this.stage({ s, time }));
    this.ps.drawGround(g);
    const tower = s.map === 'masmorra_torre', steps = isClock(s); if (steps) clockGround(this.stage({ s, time })); const park = isPark(s); if (park) parkGround(this.stage({ s, time })); const lawn = isLawn(s); if (lawn) lawnGround(this.stage({ s, time }));
    map.objects.forEach((o, i) => {
      const st = s.obj[i]!;
      if (o.k === 'relay' || o.k === 'urn') drawCountdown(this.stage({ s, time }), i, o.x, o.y);
      if (o.k === 'gap') { const f = this.bridges.frame(i, this.clock); if (f >= 0 && cam.sees(o.x, o.y, 40)) { blit(g, assets.props, PROPS[steps ? 'degrau' : tower || park || lawn ? 'estrado' : 'ponte']!, tower || steps || park || lawn ? 0 : f, o.x, o.y + (tower || steps || park || lawn ? (3 - f) * 5 : 0)); this.burning(g, s, o, i); } }
      if (o.k === 'plate') { blit(g, assets.props, PROPS['placa']!, st.v ? 1 : 0, o.x, o.y); light.add(o.x, o.y, st.v ? 90 : 54, st.v ? '#c8ff9a' : '#ffb04a', 0.6); }
      if (o.k === 'rune') {
        blit(g, assets.props, PROPS['rune']!, 0, o.x, o.y + 4);
        if (st.hp > 0) { const c = ['#ff6a78', '#69b0ff', '#ffc04a'][st.v]!; light.add(o.x, o.y - 10, 46, c, 0.8); blit(g, assets.props, PROPS['runeicon']!, st.v, o.x, o.y - 6 + Math.sin(this.clock * 3) * 2.5); }
      }
      if (o.k === 'altar') {
        blit(g, assets.props, PROPS['altar']!, 0, o.x, o.y);
        const ready = !!s.story || s.tick >= st.t, k = Math.abs(st.v) / (s.story ? STORY_ALTAR : ALTAR_CHARGE);
        if (ready) light.add(o.x, o.y, 60 + k * 60, '#4fe0b0', 0.4 + k * 0.6);
        g.strokeStyle = ready ? '#8cf0cf' : '#443f5e'; g.lineWidth = 2; g.beginPath(); g.ellipse(o.x, o.y - 4, 20, 10, 0, 0, Math.PI * 2); g.stroke();
        if (k > 0) { g.strokeStyle = mageColor(s.mages[st.v > 0 ? 0 : 1].kind); g.lineWidth = 4; g.beginPath(); g.ellipse(o.x, o.y - 4, 28, 14, 0, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); g.stroke(); }
      }
    });
    s.story?.offer?.forEach((o) => drawSoulRing(g, o));
    ultGround(this.stage({ s, time }));
    const v = this.session!.viewer;
    this.warnings(g, s, time);
    // Mira do próprio jogador
    if (s.phase === 'fight') s.mages.forEach((m, i) => { if ((v === null || v === i) && !m.dead) this.drawAim(g, m, v !== null); if ((v === null || v === i) && !m.dead && this.reticle[i as 0 | 1]) this.drawReticle(g, m, i as 0 | 1); });
  }
  /** O gelo por cima da água, célula por célula: rachado conforme o peso, ou aberto, com a borda viva em volta do buraco. */
  private drawIce(g: G, s: RenderState['s']): void {
    if (!this.ice.size) return;
    const lawn = isLawn(s), sheet = lawn ? null : this.assets.extra(`ice_${s.map}`), { cam } = this, map = MAPS[s.map]; if (!sheet && !lawn) return;
    // O gelo inteiro vai em faixas: um desenho por trecho contínuo, e não um por célula.
    const whole = (at: number): boolean => { const i = this.ice.get(at); return i !== undefined && s.obj[i]!.hp > 0; }, c0 = Math.max(0, Math.floor(cam.ox / TILE)), c1 = Math.min(map.cols, Math.ceil((cam.ox + cam.w) / TILE)), r1 = Math.min(map.rows, Math.ceil((cam.oy + cam.h) / TILE));
    for (let r = Math.max(0, Math.floor(cam.oy / TILE)); r < r1; r++) for (let c = c0; c < c1; c++) { if (!whole(r * map.cols + c)) continue; const from = c; while (c < c1 && whole(r * map.cols + c)) c++; const x = from * TILE, y = r * TILE, w = (c - from) * TILE; if (sheet) g.drawImage(sheet, x, y, w, TILE, x, y, w, TILE); else for (let q = 0; q < w; q += TILE) lawnIce(g, x + q, y, r * 31 + from + q / TILE); }
    for (const [at, i] of this.ice) {
      const x = (at % map.cols) * TILE, y = Math.floor(at / map.cols) * TILE; if (!cam.sees(x + 16, y + 16, 30)) continue;
      const ob = s.obj[i]!, k = map.objects[i]!.k;
      if (ob.hp > 0) {
        const v = k === 'rotten' && ob.v ? 0.62 : ob.v / CRACK_FULL; if (v > 0.12) blit(g, this.assets.props, PROPS['trinca']!, Math.min(3, Math.floor(v * 4)), x + 16, y + 16);
        const left = k === 'water' ? (ob.t - s.tick) / 30 : 9; if (left < 2 && Math.floor(this.clock * 7) % 2) { g.globalAlpha = 0.35; g.fillStyle = '#1c4468'; g.fillRect(x, y, TILE, TILE); g.globalAlpha = 1; } // o chão emprestado avisa antes de sumir
        continue;
      }
      if (k === 'water' && !s.tick) continue;
      const solid = (d: number): boolean => { const n = this.ice.get(at + d); return n !== undefined && s.obj[n]!.hp > 0; };
      for (const [d, ax, ay, w, h] of [[-map.cols, 0, 0, TILE, 5], [map.cols, 0, TILE - 2, TILE, 2], [-1, 0, 0, 3, TILE], [1, TILE - 3, 0, 3, TILE]] as const) if (solid(d)) { g.fillStyle = d === -map.cols ? '#4f97c4' : '#d8f5fd'; g.fillRect(x + ax, y + ay, w, h); if (d === -map.cols) { g.fillStyle = '#f2fbff'; g.fillRect(x, y, TILE, 2); } }
    }
  }
  private tideAlpha = 1;
  /** Os vigias e cobradores vencidos, sentados. */
  private beaten: Beaten[] = [];
  /** As raízes da ponte pegam fogo: quanto menos tempo, mais chamas. */
  private burning(g: G, s: RenderState['s'], o: { x: number; y: number }, i: number): void {
    const burns = burnsOf(s); if (!burns) return;
    const root = MAPS[s.map].objects.findIndex((b, k) => b.k === 'sprout' && s.obj[k]!.hp <= 0 && Math.hypot(b.x - o.x, b.y - o.y) < 9 * TILE); if (root < 0) return;
    const left = (s.obj[root]!.t - s.tick) / secs(burns), k = clamp(1.15 - left, 0, 1); if (((i * 7919) % 100) / 100 > k) return;
    blit(g, this.assets.fx, FX['flame']!, (this.clock * 12 + i) % 6, o.x + ((i * 13) % 13) - 6, o.y + 4, 0, 0.6 + k * 0.6); this.light.add(o.x, o.y, 50, '#ff8a3a', 0.5 * k);
  }
  /** O sino enche a sala: atrás de cada parede ou pilar fica uma sombra onde ele não chega. */
  private lee(g: G, s: RenderState['s'], z: { x: number; y: number }, k: number): void {
    const hide = [...s.walls.map((w) => ({ x: w.x, y: w.y, r: 17 })), ...MAPS[s.map].objects.filter((o, i) => o.k === 'pillar' && s.obj[i]!.hp > 0).map((o) => ({ x: o.x, y: o.y, r: 24 }))];
    g.fillStyle = '#9fe0ff'; g.globalAlpha = 0.16 + 0.14 * k + 0.05 * Math.sin(this.clock * 9); g.beginPath(); // um caminho só: sombras que se cruzam não somam
    for (const o of hide) { const d = Math.hypot(o.x - z.x, o.y - z.y); if (d < o.r + 8 || d > 560) continue; const a = Math.atan2(o.y - z.y, o.x - z.x), w = Math.asin(Math.min(0.9, o.r / d)), far = Math.min(560, d + 150); g.moveTo(z.x + Math.cos(a - w) * d, z.y + Math.sin(a - w) * d); g.lineTo(z.x + Math.cos(a - w) * far, z.y + Math.sin(a - w) * far); g.lineTo(z.x + Math.cos(a + w) * far, z.y + Math.sin(a + w) * far); g.lineTo(z.x + Math.cos(a + w) * d, z.y + Math.sin(a + w) * d); g.closePath(); }
    g.fill(); g.globalAlpha = 1;
  }
  private stage({ s, time }: Pick<RenderState, 's' | 'time'>): Stage { return { g: this.g, assets: this.assets, s, frac: time % 1, clock: this.clock, cam: this.cam, light: this.light }; }
  private warnings(g: G, s: RenderState['s'], time: number, pending = false): void {
    const v = this.session!.viewer;
    for (const z of s.zones) { const sp = spec(ZONES, z.s), d = secs(sp.delay); if (sp.echo && z.t > 0 && z.t < d) this.lee(g, s, z, z.t / d); }
    if (s.story?.dark) for (const z of s.zones) { const sp = spec(ZONES, z.s); if (z.t <= secs(sp.delay) && z.t > 0) for (let d = 0; d <= (sp.length ?? 0); d += 70) this.light.add(z.x + Math.cos(z.a) * d, z.y + Math.sin(z.a) * d, sp.length ? 60 : sp.radius * 1.5, '#ff8a5a', 0.7); } // no escuro, o aviso é a própria luz
    for (const z of s.zones) if (!pending || z.t <= secs(spec(ZONES, z.s).delay)) drawZoneGround(g, z, z.t + fracOf(s, z.o, time % 1), v === null || s.story ? z.o >= 0 : z.o === v, this.light);
    drawChime(g, s, time % 1, (o) => (v === null || s.story ? o >= 0 : o === v));
  }

  /** No chão, só para quem joga: um arco curto com uma ponta e, com mouse, os pontos até o alvo. */
  private drawReticle(g: G, m: Mage, i: 0 | 1): void {
    const a = (m.aim / AIM_STEPS) * Math.PI * 2, x = Math.round(m.x + Math.cos(a) * m.ad), y = Math.round(m.y + Math.sin(a) * m.ad);
    for (const [c, k] of [['#07060d', 1], [i === 0 ? '#86ccff' : '#ff8fa8', 0]] as const) { g.fillStyle = c; for (const [dx, dy] of [[-11, 0], [6, 0], [0, -10], [0, 6]] as const) { const w = dx ? 6 : 3, hh = dx ? 3 : 5; g.fillRect(x + dx - (dx ? 0 : 1) - k, y + dy - (dx ? 1 : 0) - k, w + k * 2, hh + k * 2); } }
  }
  private drawAim(g: G, m: Mage, dots: boolean): void {
    const a = (m.aim / 1024) * Math.PI * 2, at = (q: number, d: number): [number, number] => [m.x + Math.cos(q) * d, m.y + Math.sin(q) * d * 0.62];
    g.strokeStyle = mageColor(m.kind); g.globalAlpha = 0.6; g.lineWidth = 2;
    g.beginPath(); for (let q = -0.5; q <= 0.51; q += 0.125) g.lineTo(...at(a + q, 25)); g.stroke();
    g.beginPath(); g.moveTo(...at(a - 0.16, 28)); g.lineTo(...at(a, 35)); g.lineTo(...at(a + 0.16, 28)); g.closePath(); g.fillStyle = mageColor(m.kind); g.fill(); g.globalAlpha = 1;
    if (!dots) return;
    g.fillStyle = mageColor(m.kind); g.globalAlpha = 0.4;
    for (let d = 46; d < Math.min(110, Math.max(40, m.ad)); d += 10) g.fillRect(Math.round(m.x + Math.cos(a) * d) - 1, Math.round(m.y - 12 + Math.sin(a) * d) - 1, 2, 2);
    g.globalAlpha = 1;
  }

  private shots: (Drawable & { o: number })[] = [];
  private drawSorted(g: G, rs: RenderState): void {
    const { s, time } = rs, { assets, cam, light } = this, list: Drawable[] = [], map = MAPS[s.map];
    const v = this.session!.viewer;
    for (const o of this.solids) if (cam.sees(o.x, o.y, 100)) list.push({ y: o.y, draw: () => (o.sprite.startsWith('gr_') ? drawLawnSolid(g, assets, o, this.clock) : blit(g, assets.props, PROPS[o.sprite]!, o.frame ?? this.clock * 2.4 + o.x * 0.01, o.x, o.y)) });
    const late = (y: number, draw: () => void): void => { list.push({ y, draw }); };
    if (isClock(s)) { for (const o of this.solids) if ((o.sprite === 'tall_relogio' || (o.sprite === 'low_mesa' && o.frame)) && cam.sees(o.x, o.y, 160)) light.add(o.x, o.y - (o.frame ? 34 : 78), o.frame ? 70 : 180, '#ffc870', 0.85); clockFutures(this.stage(rs), time, late); clockMarks(this.stage(rs), late); }
    if (isPark(s)) { parkMarks(this.stage(rs), late); for (const o of this.solids) if (cam.sees(o.x, o.y, 160)) { if (o.sprite === 'tall_parque') light.add(o.x, o.y - 84, 150, '#ffb0c8', 0.8); if (o.sprite === 'casinha_parque') light.add(o.x, o.y - 30, 230, '#ffc890', 0.9); } }
    if (isLawn(s)) { lawnMarks(this.stage(rs), late); for (const o of this.solids) if (cam.sees(o.x, o.y, 160)) { if (o.sprite === 'gr_parede' && (o.frame === 4 || o.frame === 5)) light.add(o.x + 16, o.y - 16, o.frame === 4 ? 104 : 60, '#ffc070', o.frame === 4 ? 0.85 : 0.5); if (o.sprite === 'gr_caldeira') light.add(o.x, o.y - 30, 190 + Math.sin(this.clock * 7) * 8, '#ff8a3a', 0.95); if (o.sprite === 'gr_poste') light.add(o.x + 12, o.y - 50, 120, '#ffc070', 0.85); } for (const b of this.beaten) list.push({ y: b.y, draw: () => drawBeaten(g, assets, b) }); }
    for (const [x, y] of this.torches) { light.add(x, y - 24, 92 + Math.sin(this.clock * 11 + x) * 5, '#ff9a4a', 0.85); if (cam.sees(x, y)) list.push({ y: y + 1, draw: () => blit(g, assets.props, PROPS['torch']!, this.clock * 10 + x, x, y) }); }
    map.objects.forEach((o, i) => {
      const st = s.obj[i]!, up = st.hp > 0;
      if (!cam.sees(o.x, o.y, 80)) return;
      const put = (name: string, frame: number, dy = 0, alpha = 1): void => { list.push({ y: o.y + dy, draw: () => { g.globalAlpha = alpha; blit(g, assets.props, PROPS[name]!, frame, o.x, o.y + dy); g.globalAlpha = 1; } }); };
      if (isClock(s) && clockObject(this.stage(rs), o, i, this.doors.frame(i), put, late)) return;
      if (isLawn(s) && lawnObject(this.stage(rs), o, i, this.doors.frame(i), late)) return;
      if (isPark(s) && parkObject(this.stage(rs), o, i, this.doors.frame(i), put, late)) return;
      if (o.k === 'bush') {
        const inside = v !== null && Math.hypot(s.mages[v].x - o.x, s.mages[v].y - o.y) < 40;
        if (up) put(`bush_${MAP_LOOKS[s.map].skin}`, this.clock * 4 + i, 16, inside ? 0.55 : 1); else put('stump', 0, 10);
      }
      if (o.k === 'barrel' && up) { put('barrel', this.clock * 8 + i, 9); light.add(o.x, o.y - 10, 34, '#ff7a2a', 0.45); }
      if (o.k === 'crystal' && up) { put('crystal', this.clock * 7 + i, 10); light.add(o.x, o.y - 14, 56, '#4a8bea', 0.7); }
      if (o.k === 'mirror') { put('mirror', this.clock * 5 + i, 12); light.add(o.x, o.y - 20, 50, '#b8ecfb', 0.5); }
      if (o.k === 'mushroom') { const b = this.fx.bounce.get(i); put('mushroom', b === undefined ? 0 : 1 + Math.min(4, Math.floor((0.4 - b) / 0.08)), 10); }
      if (o.k === 'portal') { put('portal', this.clock * 10, 14); light.add(o.x, o.y - 14, 76, '#7a4aff', 0.8); }
      if (o.k === 'sprout') { put('broto', (up ? 0 : 4) + (Math.floor(this.clock * 4) % 4), 8); light.add(o.x, o.y - 16, up ? 70 + Math.sin(this.clock * 3) * 14 : 100, '#c8ff9a', 0.8); }
      if (o.k === 'hearth') { put('forno', st.v ? 4 : Math.floor(this.clock * 9 + i) % 4, 14); if (!st.v) light.add(o.x, o.y - 14, 120 + Math.sin(this.clock * 8 + i) * 8, '#ff8a3a', 0.9); }
      if (o.k === 'tank') { put('tonel', up ? Math.floor(this.clock * 2 + i) % 2 : 2, 13); if (up) light.add(o.x, o.y - 18, 48, '#4aa8cc', 0.5); }
      if (o.k === 'rime' && up) { put('rima', i % 2, 14); light.add(o.x, o.y - 16, 40, '#9fd0f0', 0.35); }
      if (o.k === 'column') { put('coluna', up ? (s.tick > st.t - 45 ? 2 + (Math.floor(this.clock * 8) % 2) : 4) : 0, 14); light.add(o.x, o.y - 20, up ? 90 : 40, '#9fe8ff', up ? 0.8 : 0.4); }
      if (o.k === 'source') { const lvl = levelBeside(s, o.x, o.y); put('fonte', lvl * 2 + (Math.floor(this.clock * (lvl ? 12 : 3)) % 2), 12); light.add(o.x, o.y - 34, lvl === 2 ? 130 : lvl ? 80 : 44, lvl === 1 ? '#ffb04a' : '#6fd0ff', lvl ? 0.9 : 0.4); }
      if (o.k === 'relay') { put('rele', st.v > 0 ? 1 + (Math.floor(this.clock * 10) % 3) : 0, 12); light.add(o.x, o.y - 26, st.v > 0 ? 130 : 60 + 8 * Math.sin(this.clock * 4), '#ffe95e', st.v > 0 ? 0.95 : 0.55); }
      if (o.k === 'urn') { put('urna', st.v > 0 ? 1 + (Math.floor(this.clock * 10) % 6) : 0, 12); light.add(o.x, o.y - 26, st.v > 0 ? 130 : 60 + 8 * Math.sin(this.clock * 4), '#6fb7ff', st.v > 0 ? 0.95 : 0.55); }
      if (o.k === 'cage' && s.map === 'masmorra_torre') { // ninguém o prendeu: ele está de pé na ponta do para-raios, de costas
        const who = dungeonOf(s.story!).ally!, hum = Math.floor(this.clock * 9) % 11 === 0; put('pararaio', up && hum ? 1 : 0, 14);
        if (up) list.push({ y: o.y + 14.1, draw: () => drawMage(g, assets, who, { anim: 'idle', frame: Math.floor(this.clock * 3) % 4, dir: 4, off: 0, flip: false }, o.x, o.y - 84) }); light.add(o.x, o.y - 90, up ? 190 : 80, '#ffe95e', hum ? 1 : 0.75); return;
      }
      if (o.k === 'cage' && s.map === 'masmorra_gelo') { // duas cadeiras; numa delas, a Nívea dentro do gelo
        const who = dungeonOf(s.story!).ally!; put('duas_cadeiras', up ? 0 : 1, 14);
        if (up) { list.push({ y: o.y + 14.1, draw: () => drawMage(g, assets, who, { anim: 'idle', frame: Math.floor(this.clock * 2) % 4, dir: 0, off: 0, flip: false }, o.x, o.y + 6) }); list.push({ y: o.y + 14.2, draw: () => blit(g, assets.props, PROPS['gelo_nivea']!, 0, o.x, o.y + 14) }); }
        light.add(o.x, o.y - 30, up ? 200 : 90, '#9fe8ff', 0.9); return;
      }
      if (o.k === 'cage' && s.map === 'masmorra_vulcao') { // a fornalha-mãe está aberta; quem está lá dentro fica porque quer
        const who = dungeonOf(s.story!).ally!; put('fornalha_mae', 0, 14);
        if (up) list.push({ y: o.y + 14.1, draw: () => drawMage(g, assets, who, { anim: 'idle', frame: Math.floor(this.clock * 6) % 4, dir: 0, off: 0, flip: false }, o.x, o.y + 8) });
        list.push({ y: o.y + 14.2, draw: () => blit(g, assets.props, PROPS['fornalha_porta']!, up ? 0 : 1, o.x, o.y + 14) }); light.add(o.x, o.y - 40, up ? 230 : 120, '#ff8a3a', 0.95); return;
      }
      if (o.k === 'cage') { put('jaula', 0, 10); if (up) list.push({ y: o.y + 10.1, draw: () => { const kind = s.mages[1].kind; drawMage(g, assets, kind, { anim: 'idle', frame: Math.floor(this.clock * 5) % 4, dir: 0, off: 0, flip: false }, o.x, o.y + 6); } }); list.push({ y: o.y + 10.2, draw: () => blit(g, assets.props, PROPS['jaula_grade']!, up ? 0 : 1, o.x, o.y + 10) }); if (up) light.add(o.x, o.y - 40, 110, '#7dff8a', 0.7); }
      if (o.k === 'door') put(s.map === 'masmorra_floresta' && !inFactory(s.map, o.y) ? 'gate_lenha' : 'gate_bars', this.doors.frame(i), 14);
      if (o.k === 'fire') { put('soul_fire', st.v > 0 ? 1 + (this.clock * 10) % 6 : 0, 8); if (st.v > 0) light.add(o.x, o.y - 24, 190 + Math.sin(this.clock * 9) * 8, '#5aa0ff', 0.95); }
      if (o.k === 'pillar') put(s.map !== 'masmorra_cripta' ? 'pilar_ferro' : 'boss_pillar', up ? 0 : 1, 14);
      if (o.k === 'letter' && up) { put('letter', this.clock * 5, 4); light.add(o.x, o.y - 8, 46, '#ff8ab4', 0.7); }
    });
    const offer = s.story?.offer;
    if (!offer) this.gate = null;
    else { const { x, y, w } = this.cam, from = (this.gate ??= { x: offer[0]!.x < x + w / 2 ? x + w + 30 : x - 30, y: y - 10 }); offer.forEach((o, i) => list.push({ y: o.y, draw: () => drawSoul(g, assets, light, s, o, i, this.clock, from) })); }
    for (const w of s.walls) if (w.s === MOLTEN_WALL.id) { const age = secs(MOLTEN_WALL.life) - w.t; if (age < 90) light.add(w.x, w.y - 8, 56, '#ff7a2a', 0.8 * (1 - age / 90)); list.push({ y: w.y + 8, draw: () => blit(g, assets.props, PROPS['muro_fundido']!, age < 20 ? 0 : age < 70 ? 1 : 2, w.x, w.y + 9) }); }
    for (const w of s.walls) if (w.s !== MOLTEN_WALL.id) { const age = secs(5) - w.t; list.push({ y: w.y + 8, draw: () => blit(g, assets.props, PROPS['thorn']!, w.t < 6 ? 0 : age < 3 ? 0 : age < 6 ? 1 : age < 9 ? 2 : 3 + (Math.floor(time / 9 + w.id) % 2 && w.hp < 14 ? 1 : 0), w.x, w.y + 8) }); }
    for (const z of s.zones) if (cam.sees(z.x, z.y, 160)) list.push({ y: z.y + 1, draw: () => drawZoneBody(g, assets, z, z.t + fracOf(s, z.o, time % 1)) });
    for (const sh of this.fx.shots) list.push({ y: sh.y + (sh.chain && Math.sin(sh.slash!) < 0 ? -3 : 2), draw: () => (sh.chain ? drawChain(g, assets, sh.x, sh.y, sh.slash!, sh.t / sh.life, sh.chain.length, sh.chain.turn, sh.chain.hot, sh.chain.hook) : sh.slash === undefined ? blit(g, assets.fx, FX[sh.fx]!, (sh.t / sh.life) * 6, sh.x, sh.y + 6) : drawSlash(g, sh.fx, sh.x, sh.y, sh.slash, sh.t / sh.life)) });
    list.push(...ultBodies(this.stage(rs)));
    for (const sm of s.sums) list.push({ y: sm.y, draw: () => this.drawSummon(g, rs, sm) });
    for (const r of s.story?.rods ?? []) { list.push({ y: r.y, draw: () => blit(g, assets.fx, FX['estaca']!, 1, r.x, r.y) }); light.add(r.x, r.y - 40, 60, '#ffe08a', 0.7); }
    if (s.map === 'masmorra_torre') list.push({ y: 1e6, draw: () => { drawArcs(this.stage(rs)); drawSearch(this.stage(rs)); } });
    const em = s.story?.ember; if (em) list.push({ y: em.y, draw: () => this.drawEmber(g, s, em) });
    // A bordo: quem não navega vai de pé na popa, atrás do barqueiro.
    if (s.story?.duo && !s.story.away) s.mages.forEach((m, i) => { const pilot = s.mages[i === 0 ? 1 : 0]; if (m.ghost && !m.dead) list.push({ y: pilot.y - 1, draw: () => { const f = this.face[i as 0 | 1] ?? facing(m.aim); drawMage(g, assets, m.kind, chooseShot(s, i as 0 | 1, m, time, f, STILL), pilot.x - (Math.cos((pilot.aim / 512) * Math.PI) < 0 ? -15 : 15), pilot.y - 9); } }); });
    s.mages.forEach((m, i) => { if (!m.ghost) list.push({ y: m.y, draw: () => this.drawOneMage(g, rs, i as 0 | 1) }); });
    const wisp = s.story?.wisp; if (wisp) { light.add(wisp.x, wisp.y - 34, 120 + Math.sin(this.clock * 11) * 6, '#6fb7ff', 0.9); list.push({ y: wisp.y + 1, draw: () => drawWisp(g, assets, wisp, this.clock) }); }
    const shots: (Drawable & { o: number })[] = this.shots = [], den = assets.giant('roberson');
    if (den) for (const f of this.fading) list.push({ y: f.y + 6, draw: () => drawFading(g, den, f) });
    for (const p of s.proj) {
      const lk = look(p.s), meta = FX[lk.sprite ?? p.s];
      light.add(p.x, p.y - 18, p.s === 'static_orb' ? 110 : 58, lk.light, 0.9);
      if (SPIRITS[p.s]) { if (den && cam.sees(p.x, p.y, 90)) shots.push({ y: p.y + 6, o: p.o, draw: () => { this.shadow(g, p.x, p.y + 6, SPIRITS[p.s]!.shade, 0.25); drawSpirit(g, den, p, p.t + fracOf(s, p.o, time % 1)); } }); continue; }
      if (meta && cam.sees(p.x, p.y)) shots.push({ y: p.y + 4, o: p.o, draw: () => {
        this.shadow(g, p.x, p.y, 6, 0.25);
        // Rotação em 32 passos: gira sem o sprite cintilar
        const rot = lk.spin ? 0 : (Math.round((Math.atan2(p.vy, p.vx) / Math.PI) * 16) / 16) * Math.PI;
        const b = this.born.get(p.id), k = b ? Math.max(0, 1 - b.t / 0.14) : 0;
        blit(g, assets.fx, meta, (stilled(s, p.o) ? this.clock : this.live) * 14 + p.id, p.x + (b?.dx ?? 0) * k, p.y - 18 + (b?.dy ?? 0) * k, rot || 0.0001);
      } });
    }
    list.push(...shots); list.sort((a, b) => a.y - b.y);
    for (const d of list) d.draw();
    // Com uma suprema no ar, avisos, magos e tiros voltam por cima: o espetáculo não esconde a luta.
    const sky = ultSky(this.stage(rs));
    if (!sky && !ultsOn(s).length && !s.zones.some((z) => BARE.has(z.s))) return;
    this.warnings(g, s, time, true);
    s.mages.forEach((m, i) => { if (!m.ghost) { this.drawOneMage(g, rs, i as 0 | 1, true); light.add(m.x, m.y - 24, 84, '#ffffff', 0.5 * this.gloom.level); } });
    for (const d of shots) d.draw();
  }

  /** A Ignara sem fogo, sentada nas próprias cinzas, e a chama que o herói leva até ela nas mãos. */
  private drawEmber(g: G, s: RenderState['s'], em: NonNullable<NonNullable<RenderState['s']['story']>['ember']>): void {
    const { assets, light } = this, hero = s.mages[0], who = dungeonOf(s.story!).ally!, cold = 1 - em.got / 3; this.shadow(g, em.x, em.y, 14);
    drawMage(g, assets, who, { anim: 'idle', frame: Math.floor(this.clock * 3) % 4, dir: 0, off: 0, flip: false }, em.x, em.y, 1, { color: '#39415c', k: cold * 0.35, gray: cold });
    light.add(em.x, em.y - 20, 60 + em.got * 40, em.got ? '#ff9a4a' : '#8fb4e0', 0.8);
    for (let i = 0; i < 3; i++) { const x = em.x - 14 + i * 14, y = em.y - 56; if (i < em.got) blit(g, assets.fx, FX['flame']!, (this.clock * 10 + i * 2) % 6, x, y + 8, 0, 0.6); else { g.strokeStyle = '#ffb04a'; g.globalAlpha = 0.6; g.lineWidth = 1; g.strokeRect(x - 3, y - 2, 6, 6); g.globalAlpha = 1; } }
    if (em.carry) { g.strokeStyle = '#ffd76b'; g.lineWidth = 2; g.globalAlpha = 0.6 + 0.3 * Math.sin(this.clock * 8); g.beginPath(); g.ellipse(em.x, em.y, 46, 40, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
    if (!em.carry || hero.dead) return;
    const k = em.carry.t / FLAME_LIFE; light.add(hero.x, hero.y - 40, 70 + 110 * k, '#ff9a3d', 0.95);
    blit(g, assets.fx, FX['flame']!, (this.clock * 12) % 6, hero.x + 4, hero.y - 44, 0, 0.45 + k * 0.85);
  }

  private shadow(g: G, x: number, y: number, r: number, k = 0.35): void {
    g.globalAlpha = k; g.fillStyle = '#05030a'; g.beginPath(); g.ellipse(Math.round(x), Math.round(y), r, r * 0.45, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
  }

  private drawSummon(g: G, rs: RenderState, sm: RenderState['s']['sums'][number]): void {
    if (sm.tp !== undefined) { this.shadow(g, sm.x, sm.y, 10); drawEcho(this.stage(rs), sm, rs.time); return; }
    if (sm.s === 'reaper') { this.shadow(g, sm.x, sm.y, 22); drawReaper(this.stage(rs), sm); return; }
    if (sm.e) { const boss = FOES[sm.s]!.boss, wet = FOES[sm.s]!.ship || swims(rs.s, sm); if (!wet) this.shadow(g, sm.x, sm.y, sm.s === 'barao' ? 32 : boss ? 74 : FOES[sm.s]!.radius + (FOES[sm.s]!.big ? 16 : 2), boss ? 0.5 : 0.35); drawFoe(g, this.assets, sm, rs.s, stilled(rs.s, sm.o) ? rs.s.halt!.at : rs.time); if (boss) this.light.add(sm.x, sm.y - 80, 150, sm.s === 'dinamo' ? (rs.s.story?.dark ? '#3a4a7a' : '#8fd8ff') : sm.s === 'quebra_gelo' ? '#ffb070' : sm.e.phase > 1 || sm.s !== 'carcereiro' ? '#ff6a3a' : '#4fd6c8', 0.7); else if (FOES[sm.s]!.big) this.light.add(sm.x, sm.y - 34, 96, '#ff9a4a', 0.6); if (iron(sm) === 'hot') this.light.add(sm.x, sm.y - 20, boss ? 190 : 70, '#ff7a2a', 0.8); return; }
    if (spec(SUMMONS, sm.s).ai === 'double') { this.drawDouble(g, rs, sm); return; }
    this.shadow(g, sm.x, sm.y, 10);
    if (spec(SUMMONS, sm.s).ai === 'decoy') {
      const o = rs.s.mages[sm.o as 0 | 1], aim = Math.round((sm.f / (Math.PI * 2)) * 1024);
      const shot = chooseShot({ ...rs.s, phase: 'fight' }, 0, { ...o, dead: false, dash: null, st: [], an: 'none', aim }, rs.time + sm.id * 5, facing(aim), { ...STILL, moving: true });
      drawMage(g, this.assets, o.kind, shot, sm.x, sm.y, 0.7, { color: '#d59bff', k: 0.45 });
      return;
    }
    const age = secs(9) - sm.t, flip = Math.cos(sm.f) < 0;
    g.save(); g.translate(Math.round(sm.x), Math.round(sm.y)); if (flip) g.scale(-1, 1);
    if (age < 15) blit(g, this.assets.fx, FX['skeleton_rise']!, Math.min(4, age / 3), 0, 0); else blit(g, this.assets.fx, FX['skeleton_walk']!, (stilled(rs.s, sm.o) ? rs.s.halt!.at : rs.time) / 3 + sm.id, 0, 0);
    g.restore();
  }

  /** Quem é a dona só aparece para ela mesma. Para o rival, cópia e dona têm o mesmo corpo, luz, sombra, pose e barra. */
  private drawDouble(g: G, rs: RenderState, sm: RenderState['s']['sums'][number]): void {
    const { s } = rs, i = sm.o as 0 | 1, o = s.mages[i], own = this.session!.viewer === i || !!s.story, { aim, face, motion } = this.pose(s, sm);
    const casting = !o.ghost && (o.an === 'cast' || o.an === 'skill' || o.an === 'ult');
    const shot = chooseShot({ ...s, phase: 'fight' }, i, { ...o, dead: false, dash: null, st: [], an: casting ? o.an : 'none', aim }, casting ? rs.mageTime[i] : rs.time + sm.id * 5, face, motion);
    // Sai de dentro dela e, até a separação acabar, fica tão apagada quanto ela.
    const age = ageOf(sm.t, spec(SUMMONS, sm.s).life) + (rs.time % 1) / 30, k = o.ghost || calm() ? 1 : Math.min(1, age / 0.3), e = 1 - (1 - k) ** 3;
    const x = k === 1 ? sm.x : o.x + (sm.x - o.x) * e, y = k === 1 ? sm.y : o.y + (sm.y - o.y) * e, bright = o.cast && !o.ghost;
    this.shadow(g, x, y, 15);
    if (!own) this.light.add(x, y - 24, bright ? 110 : 64, mageColor(o.kind), bright ? 0.9 : 0.35);
    if (own && canSwap(s, i) && nextDouble(s, i) === sm) { // com quem ela troca se apertar de novo
      g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(1, 0.5); g.strokeStyle = '#ffdd7a'; g.lineWidth = 3; g.globalAlpha = 0.95; const r = 28 + (calm() ? 0 : Math.sin(this.live * 7) * 2);
      for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(0, 0, r, q * (Math.PI / 2) + 0.35, q * (Math.PI / 2) + 1.22); g.stroke(); } g.restore(); g.globalAlpha = 1;
    }
    drawFuture(g, this.assets, o.kind, shot, x, y, this.live, sm.id, own ? 0.55 : age < SPLIT || (this.session!.viewer === null && hasStatus(o, 'invis')) ? 0.5 : 1);
    if (!own && !o.ghost) this.shieldOf(g, o, x, y);
  }
  private shieldOf(g: G, m: Mage, x: number, y: number): void {
    if (!hasStatus(m, 'shield')) return;
    g.strokeStyle = '#d8f5fd'; g.fillStyle = '#8ccbe6'; g.globalAlpha = 0.22 + 0.08 * Math.sin(this.clock * 6); g.beginPath(); g.ellipse(x, y - 24, 25, 33, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 0.85; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1;
  }

  /** `again`: segunda passada, por cima de uma suprema, sem repetir sombra e luz. */
  private drawOneMage(g: G, rs: RenderState, i: 0 | 1, again = false): void {
    const { s } = rs, m = s.mages[i], held = stilled(s, i), time = held ? s.halt!.at : rs.mageTime[i], v = this.session!.viewer, { light } = this;
    const air = getStatus(m, 'air'), lift = air ? Math.sin((1 - air.t / secs(0.55)) * Math.PI) * 34 : 0;
    const shot = chooseShot(s, i, m, time, this.face[i] ?? facing(m.aim), held ? STILL : this.motion(m, i)); if (s.story?.sunk) shot.mad = true;
    if (isLawn(s) && i === 1) { if (again) return; const st = this.stage(rs), go = Math.hypot(this.vel[1][0], this.vel[1][1]); if (s.story!.lawn && ['duelo', 'mais', 'volta', 'cais'].includes(s.story!.lawn.stage)) { this.shadow(g, m.x, m.y, 15); if (lawnMage(st, 1, m.x, m.y, go)) { this.shieldOf(g, m, m.x, m.y); return; } } }
    const hidden = hasStatus(m, 'invis') || (v !== null && i === v && inBush(s, i));
    if (this.coming !== null) {
      const k = 1 - (1 - this.coming / ARRIVE) ** 3, side = i === 0 ? -1 : 1, x = m.x + side * 230 * (1 - k), run = { anim: 'dash', frame: Math.floor(this.clock * 14) % 4, dir: 2, off: 0, flip: side > 0 } as const;
      for (let q = 3; q > 0; q--) drawMage(g, this.assets, m.kind, run, x + side * q * 22 * (1 - k), m.y, 0.4 - q * 0.09, { color: mageColor(m.kind), k: 0.8 });
      this.shadow(g, x, m.y, 15); drawMage(g, this.assets, m.kind, run, x, m.y, Math.min(1, k * 2)); return;
    }
    if (!again) this.shadow(g, m.x, m.y, 15 - lift * 0.15);
    if (!again) light.add(m.x, m.y - 24, m.cast ? 110 : 64, mageColor(m.kind), m.cast ? 0.9 : 0.35);
    if (!again && s.story) light.add(m.x, m.y - 20, s.story.dark ? 120 : 210, '#8f86c8', s.story.dark ? 0.4 : 0.55); // numa masmorra escura, quem joga enxerga em volta de si
    if (m.dash || shot.anim === 'dash') for (let k = 3; k > 0; k--) drawMage(g, this.assets, m.kind, shot, m.x - (m.dash?.dx ?? 0) * k * 13, m.y - (m.dash?.dy ?? 0) * k * 13, 0.32 - k * 0.07, { color: mageColor(m.kind), k: 0.7 });
    if (dividing(s, i) && !m.dash && !m.dead) drawFuture(g, this.assets, m.kind, shot, m.x, m.y - lift, this.live, i + 1, hidden ? 0.5 : 1);
    else drawMage(g, this.assets, m.kind, shot, m.x, m.y - lift, hidden ? 0.5 : 1, mageTint(m, held ? time + 3 : time), 1, Math.abs(this.heel[i]) > 0.02 ? this.heel[i] * (shot.flip ? -1 : 1) : 0);
    this.shieldOf(g, m, m.x, m.y);
    if (hasStatus(m, 'root')) blit(g, this.assets.fx, FX['roots']!, 4, m.x, m.y + 4, 0, 0.6);
    if (hasStatus(m, 'charm')) for (let k = 0; k < 3; k++) { const a = this.clock * 4 + k * 2.09; blit(g, this.assets.fx, FX['love_heart']!, 0, m.x + Math.cos(a) * 18, m.y - 56 + Math.sin(a) * 6, 0.0001, 0.6); }
    if (hasStatus(m, 'stun')) { g.globalAlpha = 0.55; g.fillStyle = '#b8ecfb'; g.beginPath(); g.moveTo(m.x - 19, m.y + 3); g.lineTo(m.x - 21, m.y - 30); g.lineTo(m.x - 6, m.y - 56); g.lineTo(m.x + 9, m.y - 52); g.lineTo(m.x + 21, m.y - 26); g.lineTo(m.x + 17, m.y + 4); g.closePath(); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.stroke(); g.globalAlpha = 1; }
  }

  /** Vida e mana embaixo dos pés e o nome em cima, como no jogo original. */
  private drawBars(g: G, { s }: RenderState): void {
    if (this.coming !== null) return; // os dois ainda estão deslizando para o lugar
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = '10px BattleMages';
    for (const sm of s.sums) if (sm.e) drawFoeBar(g, sm);
    s.mages.forEach((m, i) => {
      if (m.ghost || m.dead || s.phase === 'matchEnd') return;
      const v = this.session!.viewer;
      if (v !== null && i !== v && !s.story && hasStatus(m, 'invis')) return;
      if (i === 1 && lawnCalm(s)) return; this.drawBar(g, s, i, m.x, m.y);
    });
    // As cópias do rival mostram a vida, a mana e o nome dela. As próprias ficam sem, para a dona se achar.
    for (const sm of s.sums) {
      const i = sm.o as 0 | 1, v = this.session!.viewer;
      if (s.story || sm.e || v === i || spec(SUMMONS, sm.s).ai !== 'double' || s.phase === 'matchEnd') continue;
      if (v !== null && ageOf(sm.t, spec(SUMMONS, sm.s).life) < SPLIT) continue; // ela também está sem barra nesse começo
      this.drawBar(g, s, i, sm.x, sm.y);
    }
  }
  private drawBar(g: G, s: RenderState['s'], i: number, mx: number, my: number): void {
      const m = s.mages[i as 0 | 1], v = this.session!.viewer, x = Math.round(mx) - 17, y = Math.round(my) + 8;
      g.fillStyle = '#140b12'; g.fillRect(x - 1, y - 1, 36, 9);
      g.fillStyle = '#e0303a'; g.fillRect(x, y, Math.ceil(34 * clamp(m.hp / maxHp(s), 0, 1)), 4);
      const sh = getStatus(m, 'shield'); if (sh) { g.fillStyle = '#d8f5fd'; g.fillRect(x, y, Math.ceil(34 * clamp(sh.v / 100, 0, 1)), 2); }
      g.fillStyle = '#3f7fe0'; g.fillRect(x, y + 5, Math.ceil(34 * clamp(m.mana / 200, 0, 1)), 2);
      const name = s.story ? '' : this.session!.names[i]!;
      g.fillStyle = '#140b12'; for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]] as const) g.fillText(name, Math.round(mx) + dx, Math.round(my) - (TALL.has(m.kind) ? 79 : 66) + dy);
      g.fillStyle = v === null || i === v ? '#ffffff' : '#ffb0a8'; g.fillText(name, Math.round(mx), Math.round(my) - (TALL.has(m.kind) ? 79 : 66));
  }
}
