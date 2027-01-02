import { BODY_R, HURT_R, HURT_UP, TILE } from '../constants.ts';
import { MAGES } from '../content/mages/index.ts';
import { SOLIDS } from '../content/legend.ts';
import type { Terrain } from '../content/legend.ts';
import type { MapDef } from '../content/load-map.ts';
import { clamp, dist2, segDist2 } from '../math.ts';
import type { Mage, MatchState } from '../state.ts';
import { FOES } from '../content/story/foes.ts';
import { hostile } from './ctx.ts';
import { steamed } from './story/perfume.ts';

/** Objetos do mapa que ocupam espaço enquanto inteiros, com o raio. */
export const SOLID_OBJ: Partial<Record<string, number>> = { barrel: 12, crystal: 13, mirror: 15, altar: 0, door: 17, pillar: 17, gap: 17, cage: 20, hearth: 15, tank: 14, rime: 17, column: 15, source: 15, relay: 14, urn: 14, grate: 17, gear: 17, flask: 13, valve: 14, keeper: 16, hedge: 17, booth: 16 };

const ices = new WeakMap<MapDef, Int32Array>();
/** O objeto de gelo ou água nesta célula, ou -1. */
export function iceAt(map: MapDef, x: number, y: number): number {
  let at = ices.get(map);
  if (!at) { at = new Int32Array(map.cols * map.rows).fill(-1); for (const [i, o] of map.objects.entries()) if (o.k === 'sheet' || o.k === 'rotten' || o.k === 'water') at[Math.floor(o.y / TILE) * map.cols + Math.floor(o.x / TILE)] = i; ices.set(map, at); }
  return at[Math.floor(y / TILE) * map.cols + Math.floor(x / TILE)] ?? -1;
}
/** Água aberta: nenhum pé entra. Só quem boia. */
function edgeOf(s: MatchState, map: MapDef, b: { x: number; y: number }, r: number): void {
  for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const x = (Math.floor(b.x / TILE) + k + 0.5) * TILE, y = (Math.floor(b.y / TILE) + j + 0.5) * TILE, i = iceAt(map, x, y);
    if (i >= 0 && s.obj[i]!.hp <= 0) pushOut(b, x, y, r + 17);
  }
}
const afloat = (b: object): boolean => 's' in b && !!FOES[b.s as string]?.afloat;

export const terrainAt = (map: MapDef, x: number, y: number): Terrain =>
  map.terrain[Math.floor(y / TILE) * map.cols + Math.floor(x / TILE)] ?? 'floor';

export const charAt = (map: MapDef, x: number, y: number): string =>
  map.grid[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] ?? '#';

/** Um círculo toca algum sólido fixo? Devolve a normal do contato, ou null. O que voa passa por cima do abismo. */
export function hitSolid(map: MapDef, x: number, y: number, r: number, flying = false, sails = false): { nx: number; ny: number; depth: number } | null {
  const c0 = Math.floor((x - r) / TILE), c1 = Math.floor((x + r) / TILE);
  const r0 = Math.floor((y - r) / TILE), r1 = Math.floor((y + r) / TILE);
  let best: { nx: number; ny: number; depth: number } | null = null;
  for (let row = r0; row <= r1; row++) for (let col = c0; col <= c1; col++) {
    const solid = SOLIDS[map.grid[row]?.[col] ?? '#'];
    if (!solid || (flying && solid.low) || (sails && solid.deep)) continue;
    const cx = col * TILE + TILE / 2, cy = row * TILE + TILE / 2;
    let px = cx, py = cy, pr = solid.r;
    if (solid.shape === 'box') {
      px = clamp(x, cx - TILE / 2, cx + TILE / 2);
      py = clamp(y, cy - TILE / 2, cy + TILE / 2);
      pr = 0;
    }
    let dx = x - px, dy = y - py;
    let d = Math.hypot(dx, dy);
    let depth = r + pr - d;
    if (d === 0) { // centro dentro da caixa: sai pelo eixo mais curto
      dx = x - cx; dy = y - cy;
      if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0;
      if (dx === 0 && dy === 0) dy = 1;
      depth = r + TILE / 2 - Math.abs(dx + dy);
      d = Math.hypot(dx, dy);
    }
    if (depth > 0 && (!best || depth > best.depth)) best = { nx: dx / d, ny: dy / d, depth };
  }
  return best;
}

/** Este mago pode entrar na água funda agora? Só com uma pessoa no leme, e nunca no meio de uma luta de sala. */
const sailing = (s: MatchState, owner: number): boolean => { const st = s.story, m = s.mages[owner as 0 | 1] as Mage | undefined; return !!st?.duo && !!m && (st.at < 0 || !!st.lawn?.up) && !st.away && !!MAGES[m.kind].sails && (st.lead === owner || st.coop); };

/** Move um corpo e o empurra para fora de cenário, objetos e muralhas. */
export function moveBody(s: MatchState, map: MapDef, b: { x: number; y: number }, dx: number, dy: number, r: number, owner: number): void {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 8)), sails = !!s.story && b === s.mages[owner as 0 | 1] && (sailing(s, owner) || terrainAt(map, b.x, b.y) === 'deep');
  for (let i = 0; i < steps; i++) {
    b.x += dx / steps; b.y += dy / steps;
    for (let k = 0; k < 3; k++) {
      const h = hitSolid(map, b.x, b.y, r, false, sails);
      if (!h) break;
      b.x += h.nx * h.depth; b.y += h.ny * h.depth;
    }
    map.objects.forEach((o, oi) => {
      const or = SOLID_OBJ[o.k];
      if (o.k === 'gear' && s.obj[oi]!.v && 's' in b && b.s === 'skeleton') return; // a fresta só deixa passar quem não tem carne
      if (or && (s.obj[oi]?.hp ?? 0) > 0) pushOut(b, o.x, o.y, r + or);
    });
    if (s.story && !afloat(b)) edgeOf(s, map, b, Math.min(r, 14));
    for (const w of s.walls) if (hostile(s, w.o, owner)) pushOut(b, w.x, w.y, r + 10);
  }
  b.x = clamp(b.x, TILE + r, map.w - TILE - r);
  b.y = clamp(b.y, TILE + r, map.h - TILE - r);
}

function pushOut(b: { x: number; y: number }, ox: number, oy: number, min: number): void {
  const d2 = dist2(b.x, b.y, ox, oy);
  if (d2 >= min * min) return;
  const d = Math.sqrt(d2) || 0.01;
  b.x += ((b.x - ox) / d) * (min - d);
  b.y += ((b.y - oy) / d) * (min - d);
}

/** Numa dungeon, ninguém atravessa parede nem porta fechada. Abismo, sim. */
export function walled(s: MatchState, map: MapDef, fx: number, fy: number, dx: number, dy: number, distance: number): boolean {
  for (let d = 0; d <= distance; d += 8) {
    const x = fx + dx * d, y = fy + dy * d;
    if (charAt(map, x, y) === '#' || map.objects.some((o, i) => (o.k === 'door' || o.k === 'gap' || o.k === 'rime' || o.k === 'grate' || o.k === 'gear' ? s.obj[i]!.hp > 0 : o.k === 'water' && s.obj[i]!.hp <= 0) && dist2(o.x, o.y, x, y) < 20 ** 2)) return true;
  }
  return false;
}

/** Um ponto livre perto do pedido, para teleporte: recua na direção da origem até caber. */
export function freeSpot(s: MatchState, map: MapDef, fx: number, fy: number, dx: number, dy: number, distance: number): { x: number; y: number } {
  for (let d = distance; d > 0; d -= 8) {
    const x = fx + dx * d, y = fy + dy * d;
    if (x < TILE + BODY_R || y < TILE + BODY_R || x > map.w - TILE - BODY_R || y > map.h - TILE - BODY_R) continue;
    if (hitSolid(map, x, y, BODY_R)) continue;
    if (map.objects.some((o, i) => SOLID_OBJ[o.k] && (s.obj[i]?.hp ?? 0) > 0 && dist2(o.x, o.y, x, y) < (SOLID_OBJ[o.k]! + BODY_R) ** 2)) continue;
    if (s.story) { const i = iceAt(map, x, y); if (i >= 0 && s.obj[i]!.hp <= 0) continue; }
    if (s.story && steamed(s, { x, y })) continue;
    if (s.story && walled(s, map, fx, fy, dx, dy, d)) continue;
    return { x, y };
  }
  return { x: fx, y: fy };
}

/** O círculo toca o corpo do mago? A cápsula sobe do pé ao peito, igual ao sprite. */
export const touchesMage = (m: Mage, x: number, y: number, r: number): boolean =>
  segDist2(x, y, m.x, m.y - HURT_UP, m.x, m.y) <= (r + HURT_R) ** 2;
