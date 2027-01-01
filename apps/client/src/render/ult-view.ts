import { type Mage, type MageId, type MatchState, SUMMONS, TICK_RATE, WEAVE_PERIOD, ZONES, type Zone, secs, spec } from '@bm/sim';
import { calm } from '../settings.ts';
import { type Assets, GIANTS, type SpriteMeta, blit } from './assets.ts';
import type { Camera } from './camera.ts';
import type { Lighting } from './lighting.ts';
import { mageColor } from './mage-view.ts';
import type { Particles } from './particles.ts';
import { drawTrail, drawWaiting } from './spirits.ts';
import { fracOf } from './time-view.ts';

/**
 * O espetáculo das supremas. Tudo é função do estado: a zona marcadora (`scene`) diz onde e há quanto tempo ela começou,
 * e as zonas de dano dizem o que está para cair. Quem reconecta no meio vê o quadro certo.
 */
type G = CanvasRenderingContext2D;
/** Zonas de suprema que ardem por um tempo mas já têm chamas próprias: sem contorno. */
export const BARE: ReadonlySet<string> = new Set(['dragon_fire']);
export interface Stage { g: G; assets: Assets; s: MatchState; /** Tick fracionário. */ frac: number; clock: number; cam: Camera; light: Lighting }
export interface Drawable { y: number; draw: () => void }

const TAU = Math.PI * 2, SQUASH = 0.88;
const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const ease = (v: number): number => 1 - (1 - clamp01(v)) ** 3;
const smooth = (v: number): number => { const t = clamp01(v); return t * t * (3 - 2 * t); };
/** Número "aleatório" fixo por índice. */
const pick = (i: number, k = 1): number => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

/** Zonas marcadoras e o mago de cada uma. */
const SCENES: Record<string, MageId> = { ult_dragon: 'ignara', ult_storm: 'nivea', ult_gate: 'necromante', ult_tree: 'roberson', ult_avatar: 'voltaire', ult_clock: 'cronos', ult_cupid: 'amora' };
/** Cor para a qual a luz da arena cai enquanto a suprema dura. */
const GLOOM: Record<MageId, string> = { ignara: '#a04a34', nivea: '#7d9cc8', necromante: '#40666c', roberson: '#4c6c50', voltaire: '#434c78', cronos: '#664c96', amora: '#d694bc' };

const hexes = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const blend = (a: string, b: string, k: number): string => { const [x, y] = [hexes(a), hexes(b)]; return `#${x.map((v, i) => Math.round(v + (y[i]! - v) * k).toString(16).padStart(2, '0')).join('')}`; };

/** Quem está conjurando ou com a suprema no ar, e com que força a arena escurece por causa dela. */
export function ultsOn(s: MatchState): MageId[] {
  const on = new Set<MageId>();
  for (const z of s.zones) { const k = SCENES[z.s]; if (k) on.add(k); }
  for (const m of s.mages) if (m.cast?.slot === 4) on.add(m.kind);
  return [...on];
}
export class Gloom {
  private k = 0; private color = '#ffffff';
  step(s: MatchState, dt: number): void {
    const on = ultsOn(s);
    if (on.length) { const c = on.length > 1 ? blend(GLOOM[on[0]!], GLOOM[on[1]!], 0.5) : GLOOM[on[0]!]; this.color = this.k < 0.05 ? c : blend(this.color, c, Math.min(1, dt * 5)); }
    this.k += ((on.length ? 0.72 : 0) - this.k) * Math.min(1, dt * 4);
  }
  get level(): number { return this.k; }
  ambient(base: string): string { return this.k < 0.01 ? base : blend(base, this.color, this.k); }
}

/** Desenha subindo do chão: o que ainda está enterrado não aparece. */
function rise(g: G, img: HTMLImageElement, m: SpriteMeta, frame: number, x: number, y: number, k: number, ground = 8): void {
  if (k <= 0) return;
  if (k >= 1) { blit(g, img, m, frame, x, y); return; }
  g.save(); g.beginPath(); g.rect(x - m.w, y - m.h * 2, m.w * 2, m.h * 2 + ground); g.clip();
  blit(g, img, m, frame, x, y + (1 - k) * m.ay); g.restore();
}
const oval = (g: G, x: number, y: number, r: number): void => { g.beginPath(); g.ellipse(x, y, Math.max(0, r), Math.max(0, r * SQUASH), 0, 0, TAU); };

// ---- caminho do dragão, o mesmo das zonas de fogo
function dragonAt(z: Zone, d: number): [number, number] {
  const sp = spec(ZONES, 'dragon_fire'), step = sp.step!, off = (sp.weave ?? 0) * Math.sin(((d / step - 1) / WEAVE_PERIOD) * TAU) * clamp01((d + 200) / 260), c = Math.cos(z.a), s = Math.sin(z.a);
  return [z.x + c * d - s * off, z.y + s * d + c * off];
}
/** Distância da cabeça ao ponto de partida: passa por cada fogo no instante em que ele acende. */
const dragonHead = (sec: number): number => { const sp = spec(ZONES, 'dragon_fire'); return ((sec - sp.delay) / sp.stepDelay! + 1) * sp.step!; };

const each = (st: Stage, id: string, fn: (z: Zone, sec: number) => void): void => { for (const z of st.s.zones) if (z.s === id) fn(z, (z.t + fracOf(st.s, z.o, st.frac)) / TICK_RATE); };

/** Por baixo de todos: círculos, gelo, relógio, sombra do dragão. */
export function ultGround(st: Stage): void {
  const { g, assets, s, light, clock, cam } = st;
  for (const m of s.mages) if (m.cast?.slot === 4 && !m.ghost) sigil(st, m);
  each(st, 'ult_dragon', (z, sec) => { const head = dragonHead(sec); for (let i = 0; i < 13; i++) { const [x, y] = dragonAt(z, head - i * 27); g.globalAlpha = 0.3; g.fillStyle = '#120404'; oval(g, x, y, 34 - i * 1.8); g.fill(); } g.globalAlpha = 1; });
  each(st, 'ult_storm', (z, sec) => {
    const total = secs(spec(ZONES, 'ult_storm').delay + spec(ZONES, 'ult_storm').duration) / TICK_RATE, k = Math.min(smooth(sec / 1.2), smooth((total - sec) / 0.8));
    g.globalAlpha = 0.58 * k; g.fillStyle = '#dcf3ff'; g.fillRect(cam.x - 20, cam.y - 20, cam.w + 40, cam.h + 40);
    g.strokeStyle = '#ffffff'; g.lineWidth = 1;
    for (let cy = Math.floor(cam.y / 74); cy <= (cam.y + cam.h) / 74; cy++) for (let cx = Math.floor(cam.x / 74); cx <= (cam.x + cam.w) / 74; cx++) { // flores de gelo que crescem no chão
      const id = cx * 31 + cy * 17, x = (cx + pick(id)) * 74, y = (cy + pick(id, 2)) * 74, r = (10 + pick(id, 3) * 16) * smooth(sec * 1.4 - pick(id, 4) * 0.8);
      if (r <= 1) continue;
      g.globalAlpha = 0.9 * k; g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + pick(id, 5), ex = Math.cos(a) * r, ey = Math.sin(a) * r * SQUASH; g.moveTo(x, y); g.lineTo(x + ex, y + ey); for (const q of [-0.6, 0.6]) { g.moveTo(x + ex * 0.55, y + ey * 0.55); g.lineTo(x + ex * 0.55 + Math.cos(a + q) * r * 0.32, y + ey * 0.55 + Math.sin(a + q) * r * 0.28); } } g.stroke();
    }
    g.globalAlpha = 1; void z;
  });
  each(st, 'ult_tree', (z, sec) => {
    const total = spec(ZONES, 'ult_tree').duration, k = Math.min(1, (total - sec) / 0.6), r = 350 * ease(sec / 2);
    g.globalAlpha = 0.34 * k; g.fillStyle = '#0d1f12'; oval(g, z.x, z.y, r); g.fill();
    for (let i = 0; i < 14; i++) { // veias que correm do tronco para os anéis
      let a = (i / 14) * TAU + pick(i) * 0.3, x = z.x, y = z.y; g.beginPath(); g.moveTo(x, y);
      for (let d = 0; d < r; d += 26) { a += (pick(i, d) - 0.5) * 0.5; x += Math.cos(a) * 26; y += Math.sin(a) * 26 * SQUASH; g.lineTo(x, y); }
      g.globalAlpha = 0.8 * k; g.strokeStyle = '#1a120c'; g.lineWidth = 5; g.stroke(); g.globalAlpha = (0.45 + 0.25 * Math.sin(clock * 3 + i)) * k; g.strokeStyle = '#7dff8a'; g.lineWidth = 1; g.stroke();
    }
    g.globalAlpha = 1; light.add(z.x, z.y - 60, 220, '#5fe07a', 0.7 * k);
  });
  for (const z of s.zones) if (spec(ZONES, z.s).releases) drawTrail(g, z, z.t + fracOf(s, z.o, st.frac));
  each(st, 'ult_gate', (z, sec) => { const k = Math.min(1, sec * 3, (spec(ZONES, 'ult_gate').duration - sec) * 2); g.globalAlpha = 0.5 * k; g.fillStyle = '#0a1614'; oval(g, z.x, z.y - 26, 120 * k); g.fill(); g.globalAlpha = 1; });
  each(st, 'ult_clock', (z, sec) => {
    const img = assets.giant('cronos'); if (!img) return;
    const total = spec(ZONES, 'ult_clock').duration, hour = spec(ZONES, 'hour'), bell = spec(ZONES, 'midnight'), rung = sec >= bell.wait! + bell.delay, broken = rung && s.halt?.o !== z.o, k = ease(sec / 0.45), fade = clamp01((total - sec) / 0.5);
    const at = clamp01((sec - hour.wait! - hour.delay) / (hour.stepDelay! * (hour.count! - 1))) * (hour.count! - 1), turn = z.a + Math.floor(at) * hour.turn! + smooth((at % 1) * 1.6) * hour.turn!;
    g.save(); g.globalAlpha = 0.94 * fade; g.translate(Math.round(z.x), Math.round(z.y)); g.scale(k, k);
    blit(g, img, GIANTS.cronos['dial']!, broken ? 1 : 0, 0, 0);
    if (!broken) for (const [a, sc] of (rung ? [[-Math.PI / 2, 1], [-Math.PI / 2, 0.62]] : [[turn, 1], [-Math.PI / 2 + sec * 5, 0.62]]) as [number, number][]) { g.save(); g.scale(1, SQUASH); g.rotate(a); blit(g, img, GIANTS.cronos['big_hand']!, 0, 0, 0, 0.0001, sc); g.restore(); }
    g.restore(); light.add(z.x, z.y, 280 * k, '#a070ff', 0.55 * fade);
  });
}

/** Círculo de runas que se abre sob quem conjura. */
function sigil({ g, clock, light, frac }: Stage, m: Mage): void {
  const c = mageColor(m.kind), left = Math.max(0, m.cast!.t - frac) / TICK_RATE, k = ease(1 - left), r = 26 + 44 * k, spin = clock * (calm() ? 0.4 : 1.6);
  g.save(); g.translate(m.x, m.y); g.scale(1, 0.6); g.strokeStyle = c; g.fillStyle = c;
  g.globalAlpha = 0.2 + 0.15 * k; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.globalAlpha = 0.95; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.lineWidth = 1; g.beginPath(); g.arc(0, 0, r * 0.78, 0, TAU); g.stroke();
  for (const [n, dir] of [[3, 1], [3, -1]] as const) { g.beginPath(); for (let i = 0; i <= n; i++) { const a = (i / n) * TAU + spin * dir + (dir < 0 ? Math.PI / 3 : 0); g.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78); } g.lineWidth = 2; g.stroke(); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU - spin * 0.5; g.save(); g.rotate(a); g.fillRect(r * 0.85, -2, r * 0.1, 4); g.restore(); }
  g.restore(); g.globalAlpha = 1;
  light.add(m.x, m.y - 20, 90 + 90 * k, c, 0.9);
}

/** O que fica em pé na arena, ordenado com os personagens. */
export function ultBodies(st: Stage): Drawable[] {
  const { g, assets, s, frac, light, clock } = st, out: Drawable[] = [];
  const put = (y: number, draw: () => void): void => { out.push({ y, draw }); };
  const slams = s.zones.filter((z) => z.s === 'colossus_slam');
  for (const owner of [0, 1]) {
    const mine = slams.filter((z) => z.o === owner), first = mine[0], last = mine[mine.length - 1], img = assets.giant('nivea');
    if (!first || !last || !img) continue;
    const sp = spec(ZONES, 'colossus_slam'), hits = mine.map((z) => z.t + fracOf(s, z.o, frac) - secs(sp.delay)), on = hits.find((h) => h > -12 && h < 24);
    const frame = on === undefined ? 0 : on < -2 ? 1 : on < 11 ? 2 : 3, all = mine.length === (sp.count ?? 1);
    const up = all ? ease((first.t + frac) / 14) : 1, down = clamp01((secs(sp.duration) - (last.t + frac - secs(sp.delay))) / 10);
    light.add(first.x, first.y - 90, 190, '#8fe4ff', 0.8 * Math.min(up, down)); put(first.y + 4, () => rise(g, img, GIANTS.nivea['colossus']!, frame, first.x, first.y + 6, Math.min(up, smooth(down)), 14));
  }
  for (const z of s.zones) {
    const sp = spec(ZONES, z.s), t = z.t + fracOf(s, z.o, frac), on = t - secs(sp.delay), left = secs(sp.duration) - on, sec = t / TICK_RATE;
    if (t <= 0) continue;
    if (z.s === 'ice_lance') { const img = assets.giant('nivea'); if (img) put(z.y, () => { if (on < 0) { if (on > -9) blit(g, img, GIANTS.nivea['lance']!, t / 2, z.x, z.y + on * 26, 0.0001, 1.15); } else { g.globalAlpha = clamp01(left / 8); blit(g, img, GIANTS.nivea['lance_stuck']!, 0, z.x, z.y + 4); g.globalAlpha = 1; } }); }
    if (z.s === 'dragon_fire' && on >= 0) { const img = assets.giant('ignara'); if (img) for (let i = 0; i < 5; i++) { const a = i * 1.26 + z.id, r = sp.radius * (0.2 + 0.62 * pick(z.id, i)), x = z.x + Math.cos(a) * r, y = z.y + Math.sin(a) * r * SQUASH; put(y, () => blit(g, img, GIANTS.ignara['blaze']!, clock * 11 + i * 2 + z.id, x, y + 4, 0, Math.min(1, left / 14, on / 4 + 0.3) * (0.55 + 0.5 * pick(z.id, i + 9)))); } }
    if (z.s === 'giant_hand') { const img = assets.giant('necromante'); if (img && on > -9) { const f = on < -5 ? 0 : on < -2 ? 1 : on < 0 ? 2 : on < 3 ? 3 : left > 7 ? 4 : left > 3 ? 1 : 0; light.add(z.x, z.y - 40, 90, '#5fe0b0', 0.7); put(z.y + 6, () => rise(g, img, GIANTS.necromante['giant_hand']!, f, z.x, z.y + 10, on < 0 ? clamp01((on + 9) / 6) : clamp01(left / 6), 4)); } }
    if (z.s === 'grave_roots') { const img = assets.giant('roberson'); if (img && on > -4) { const f = on < 0 ? 0 : on < 2 ? 1 : on < 5 ? 2 : left > 6 ? 3 : 4; put(z.y + 6, () => { g.globalAlpha = clamp01(left / 5); blit(g, img, GIANTS.roberson['giant_root']!, f, z.x, z.y + 8, 0, 0.9); g.globalAlpha = 1; }); } }
    if (z.s === 'ult_tree') { const img = assets.giant('roberson'), hit = spec(ZONES, 'skull_tree').delay; if (img) put(z.y + 4, () => rise(g, img, GIANTS.roberson['skull_tree']!, clock * 3, z.x, z.y + 16, Math.min(ease((sec - hit + 0.35) / 0.4), smooth((sp.duration - sec) / 0.5)), 10)); }
    if (sp.releases) { const img = assets.giant('roberson'); if (img) put(z.y + 8, () => drawWaiting(g, img, z, t, clock)); }
    if (z.s === 'ult_gate') {
      const img = assets.giant('necromante'); if (!img) continue;
      const k = Math.min(ease(sec / 0.4), smooth((sp.duration - sec) / 0.5)), open = Math.round(4 * Math.min(smooth((sec - 0.3) / 0.5), clamp01((sp.duration - 0.4 - sec) / 0.5)));
      light.add(z.x, z.y - 100, 90 + open * 34, '#6fffd0', 0.75 * k); put(z.y - 22, () => rise(g, img, GIANTS.necromante['gate']!, open, z.x, z.y - 22, k, 6));
    }
  }
  return out;
}

/** Ceifador: flutua até o rival e gira a foice no tempo do aviso que marcou no chão. */
export function drawReaper(st: Stage, sm: MatchState['sums'][number]): void {
  const { g, assets, s, light } = st, img = assets.giant('necromante'); if (!img) return;
  const sp = spec(SUMMONS, sm.s), swing = s.zones.find((z) => z.s === sp.strike?.id && z.o === sm.o), on = swing ? swing.t + st.frac - secs(sp.strike!.delay) : null;
  const age = secs(sp.life) - sm.t, frame = on === null ? Math.floor(st.clock * 6) % 4 : on < -3 ? 4 : on < 1 ? 5 : 6;
  light.add(sm.x, sm.y - 60, 110, '#5fe0b0', 0.75);
  g.save(); g.translate(Math.round(sm.x), Math.round(sm.y)); g.globalAlpha = 0.95 * clamp01(age / 12) * clamp01(sm.t / 10); if (Math.cos(sm.f) < 0) g.scale(-1, 1);
  blit(g, img, GIANTS.necromante['reaper']!, frame, 0, 0); g.restore();
}

/** Por cima da arena: dragão, nuvens, avatar, Cupido, neve ao vento. Os magos e os tiros são redesenhados depois. */
export function ultSky(st: Stage): boolean {
  const { g, assets, s, light, cam, clock } = st; let any = false;
  each(st, 'ult_dragon', (z, sec) => {
    any = true; const img = assets.giant('ignara'); if (!img) return;
    const head = dragonHead(sec), M = GIANTS.ignara, GAP = 27, N = 15, LIFT = 30;
    const at = (d: number): [number, number, number] => { const [x, y] = dragonAt(z, d), [x2, y2] = dragonAt(z, d + 8); return [x, y - LIFT, Math.atan2(y2 - y, x2 - x)]; };
    const part = (m: SpriteMeta, f: number, [x, y, a]: [number, number, number], sc: number): void => { const flip = Math.cos(a) < 0; g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(Math.round((a / Math.PI) * 24) / 24 * Math.PI); g.scale(sc, flip ? -sc : sc); blit(g, img, m, f, 0, 0); g.restore(); };
    const wing = (d: number, far: boolean): void => { const [x, y, a] = at(d), flip = Math.cos(a) < 0; g.save(); g.translate(Math.round(x), Math.round(y - 8)); g.scale(flip ? -1 : 1, 1); g.rotate((far ? -0.5 : 0.1) + Math.sin(a) * (flip ? -0.25 : 0.25)); if (far) g.globalAlpha = 0.85; blit(g, img, M['dragon_wing']!, clock * 9 + (far ? 1 : 0), 0, 0, 0.0001, far ? 0.95 : 1.15); g.restore(); };
    const tail = at(head - N * GAP); part(M['dragon_tail']!, clock * 8, tail, 1);
    for (let i = N; i > 0; i--) { if (i === 4) wing(head - 4 * GAP, true); part(M['dragon_body']!, clock * 8 + i, at(head - i * GAP), 1.08 - (i / N) * 0.62); if (i === 3) wing(head - 3.6 * GAP, false); }
    part(M['dragon_head']!, clock * 9, at(head), 1.18);
    for (let i = 0; i < N; i += 4) { const [x, y] = at(head - i * GAP); light.add(x, y, i ? 130 : 210, '#ff8a3a', i ? 0.7 : 1); }
  });
  each(st, 'ult_avatar', (_z, sec) => {
    any = true; const img = assets.giant('voltaire'), total = spec(ZONES, 'ult_avatar').duration, k = Math.min(smooth(sec / 0.7), smooth((total - sec) / 0.7));
    const x = cam.x + cam.w / 2 + Math.sin(clock * 0.7) * 8, y = cam.y + 20 + 80 * k;
    clouds(st, k);
    const last = s.zones.find((z) => z.s === 'judgment' && z.t > 0);
    if (img) { g.globalAlpha = 0.74 * k; blit(g, img, GIANTS.voltaire['avatar']!, last ? 2 : Math.floor(clock * 4) % 2, x, y); g.globalAlpha = 1; }
    light.add(x, y, 170, '#8fa8ff', 0.6 * k); light.add(x, y - 36, 60, '#ffe95e', 0.9 * k);
  });
  each(st, 'ult_cupid', (z, sec) => {
    any = true; const img = assets.giant('amora'), sp = spec(ZONES, 'ult_cupid'), k = Math.min(ease(sec / 0.5), smooth((sp.duration - sec) / 0.6)); if (!img) return;
    const x = z.x, y = z.y - 128 - (1 - k) * 160 + Math.sin(clock * 2.4) * 4, drop = s.zones.find((q) => q.s === 'giant_heart' && q.o === z.o);
    g.globalAlpha = 0.95 * k; blit(g, img, GIANTS.amora['cupid']!, clock * 7, x, y); light.add(x, y, 150, '#ff9cc4', 0.8 * k);
    if (drop && drop.t <= 0) { const grow = clamp01(1 + (drop.t + st.frac) / secs(spec(ZONES, 'giant_heart').wait!)); blit(g, img, GIANTS.amora['giant_heart']!, clock * 5, x + Math.cos(z.a) * 96, y + 40 + Math.sin(clock * 3) * 5, 0.0001, 0.15 + 0.55 * grow); }
    g.globalAlpha = 1;
  });
  each(st, 'giant_heart', (z) => {
    const img = assets.giant('amora'), sp = spec(ZONES, 'giant_heart'), t = z.t + st.frac, on = t - secs(sp.delay); if (!img || t <= 0 || on >= 0) return; any = true;
    const y = z.y - (on < -5 ? 150 - 66 * smooth(t / 26) : (-on / 5) * 84), sc = 0.75 + 0.55 * smooth(t / 10);
    g.globalAlpha = on < -7 ? 0.8 : 0.95; blit(g, img, GIANTS.amora['giant_heart']!, clock * 6, z.x, y, 0.0001, sc); g.globalAlpha = 1; light.add(z.x, y - 60, 170, '#ff7aa8', 0.9);
  });
  each(st, 'ult_storm', () => { any = true; });
  return any;
}

/** A geada que fecha a borda da tela. Não se mexe, então é pintada uma vez por tamanho de vista. */
const rim = document.createElement('canvas'); rim.width = 0;
function frost(w: number, h: number): HTMLCanvasElement {
  if (rim.width === w && rim.height === h) return rim;
  rim.width = w; rim.height = h; const g = rim.getContext('2d')!, edge = g.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, w * 0.6); edge.addColorStop(0, '#eefaff00'); edge.addColorStop(1, '#eefaffcc');
  g.fillStyle = edge; g.fillRect(0, 0, w, h); return rim;
}

/** Neve ao vento, na frente de tudo e já sem sombra. Rala perto dos magos, para ninguém sumir nela. */
export function ultFront(st: Stage): void {
  const { g, cam, clock, s } = st;
  each(st, 'ult_storm', (z, sec) => {
    const sp = spec(ZONES, 'ult_storm'), k = Math.min(smooth(sec / 0.9), smooth((sp.delay + sp.duration - sec) / 0.8)), slow = calm(), c = Math.cos(z.a), q = Math.sin(z.a) * 0.7 + 0.3, W = cam.w + 240, H = cam.h + 240;
    const wrap = (v: number, o: number, size: number): number => o - 120 + (((v - o) % size) + size) % size, near = (x: number, y: number): number => clamp01(Math.min(...s.mages.map((m) => (m.ghost ? 999 : Math.hypot(m.x - x, m.y - 26 - y)))) / 70 - 0.35);
    g.fillStyle = '#e8f8ff'; g.strokeStyle = '#ffffff'; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { // lufadas: faixas longas e translúcidas
      const v = (slow ? 60 : 210) + pick(i, 11) * 130, x = wrap(pick(i, 12) * W + c * clock * v, cam.x, W), y = wrap(pick(i, 13) * H + q * clock * v, cam.y, H);
      g.save(); g.translate(x, y); g.rotate(Math.atan2(q, c)); for (const [w, h, a] of [[190, 26, 0.1], [130, 15, 0.13], [70, 7, 0.16]] as const) { g.globalAlpha = a * k; g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, TAU); g.fill(); } g.restore();
    }
    for (let i = 0; i < (slow ? 50 : 230); i++) {
      const big = i % 7 === 0, v = (300 + pick(i) * 380) * (slow ? 0.25 : 1) * (big ? 1.3 : 1), x = wrap(pick(i, 2) * W + c * clock * v, cam.x, W), y = wrap(pick(i, 3) * H + q * clock * v + Math.sin(clock * 3 + i) * 8, cam.y, H), a = near(x, y) * k;
      if (a <= 0.02) continue;
      if (i % 3 === 1) { const len = 14 + pick(i, 4) * 34; g.globalAlpha = a * (0.3 + pick(i, 5) * 0.4); g.lineWidth = i % 2 ? 1 : 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - c * len, y - q * len); g.stroke(); } else { const r = big ? 5 : i % 2 ? 3 : 2; g.globalAlpha = a * 0.9; g.fillStyle = '#ffffff'; g.fillRect(Math.round(x), Math.round(y), r, r); if (big) { g.fillRect(Math.round(x) + 1, Math.round(y) - 1, r - 2, r + 2); g.fillRect(Math.round(x) - 1, Math.round(y) + 1, r + 2, r - 2); } }
    }
    g.globalAlpha = 0.55 * k; g.drawImage(frost(cam.w, cam.h), cam.ox, cam.oy); g.globalAlpha = 1; g.lineCap = 'butt';
  });
}

/** Teto de nuvens que se fecha na parte de cima da tela. */
function clouds({ g, cam, clock }: Stage, k: number): void {
  for (const [row, c, a] of [[0, '#10162a', 0.85], [1, '#1c2542', 0.7], [2, '#2f3c64', 0.5]] as const) {
    g.fillStyle = c; g.globalAlpha = a * k; g.beginPath();
    for (let i = -1; i <= 13; i++) { const x = cam.x + (i / 12) * (cam.w + 80) - 40 + Math.sin(clock * 0.5 + i + row) * 10, r = 46 + pick(i + 2, row) * 30; g.moveTo(x + r, cam.y); g.arc(x, cam.y - 6 + (2 - row) * 16 - (1 - k) * 60, r, 0, TAU); }
    g.fill();
  }
  g.globalAlpha = 1;
}

/** Faíscas, folhas e cinzas de cada suprema. */
export function ultParticles(s: MatchState, ps: Particles, dt: number): void {
  const rate = calm() ? 0.35 : 1, often = (n: number): boolean => Math.random() < dt * n * rate, r = (n: number): number => (Math.random() - 0.5) * 2 * n;
  for (const m of s.mages) if (m.cast?.slot === 4 && !m.ghost && often(60)) { const a = Math.random() * TAU; ps.burst(m.x + Math.cos(a) * 60, m.y + Math.sin(a) * 36, { n: 1, c: ['#ffffff', mageColor(m.kind)], speed: 110, angle: a + Math.PI, arc: 0.2, up: 60, life: 0.55, z: 2, glow: true, size: 3 }); }
  for (const z of s.zones) {
    const sec = z.t / TICK_RATE;
    if (z.s === 'ult_dragon') { const h = dragonHead(sec), [x, y] = dragonAt(z, h + 40); if (often(70)) ps.burst(x, y, { n: 4, c: ['#fffbe0', '#ffd76b', '#ff8a33', '#b3261a'], speed: 240, angle: z.a, arc: 0.7, life: 0.5, z: 34, glow: true, size: 4 }); if (often(50)) { const [bx, by] = dragonAt(z, h - Math.random() * 380); ps.burst(bx, by, { n: 2, c: ['#ffd76b', '#ff8a33', '#7a1719'], speed: 40, up: 50, life: 0.9, z: 30, glow: true, size: 3, spread: 20 }); } }
    if (z.s === 'ult_tree' && often(24)) ps.burst(z.x + r(260), z.y + r(200), { n: 1, c: ['#d8ffc8', '#7dff8a', '#1f6a30'], speed: 14, up: 50, life: 1.6, z: 2, glow: true });
    if (z.s === 'ult_gate' && often(30)) ps.burst(z.x + r(40), z.y - 24, { n: 1, c: ['#d0ffe4', '#5fe0b0', '#24544c'], speed: 60, up: 40, life: 1.2, z: 20 + Math.random() * 90, glow: true, size: 3 });
    if (z.s === 'ult_clock' && often(30)) { const a = Math.random() * TAU; ps.burst(z.x + Math.cos(a) * 215, z.y + Math.sin(a) * 190, { n: 1, c: ['#fff7cf', '#ffdd7a', '#d59bff'], speed: 16, up: 90, life: 1.1, z: 0, glow: true }); }
    if (z.s === 'ult_cupid' && often(26)) ps.burst(z.x + r(80), z.y - 110 + r(40), { n: 1, c: ['#ffffff', '#ffd0e2', '#ff7aa8'], speed: 26, life: 1.3, z: 20, up: -10, glow: true, size: 3 });
  }
}
