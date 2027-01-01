import { MAGES } from '../content/mages/index.ts';
import { SLOT_BTN, TICK_RATE, WEAVE_PERIOD, secs } from '../constants.ts';
import type { AbilityDef, Effect, ProjectileSpec, WallSpec, ZoneSpec } from '../content/types.ts';
import { TAU, aimToRad, clamp, q } from '../math.ts';
import { rand } from '../rng.ts';
import type { Mage } from '../state.ts';
import { freeSpot, hitSolid } from './collision.ts';
import { type Ctx, nextId, other, targetable } from './ctx.ts';
import { healMage } from './damage.ts';
import { echoShot } from './futures.ts';
import { applyStatus } from './status.ts';
import { glint, trail } from './story/current.ts';
import { prey } from './story/foes.ts';
import { overheard, relay } from './story/posts.ts';
import { rebuild, sweepBack, tapeCast } from './story/siren.ts';
import { gifted, owns } from './story/gifts.ts';

const MUZZLE = 18;
/** Colo: o escudo da Amora cobre também o outro mago. */
function lap(c: Ctx, owner: number, slot: number): void {
  const o = owner ? 0 : 1; if (slot !== 2 || c.s.mages[owner as 0 | 1].kind !== 'amora' || !c.s.story?.duo || !owns(c.s, 'colo') || !targetable(c.s.mages[o])) return;
  for (const e of gifted(c.s, MAGES.amora.abilities[2]!.effects)) if (e.type === 'status') applyStatus(c, o, e.status);
}

export function shootProjectile(c: Ctx, sp: ProjectileSpec, owner: number, x: number, y: number, angle: number, from?: number): void {
  const n = sp.count ?? 1, spread = sp.spread ?? 0;
  for (let i = 0; i < n; i++) {
    const a = n === 1 ? angle : angle - spread / 2 + (spread * i) / (n - 1);
    c.s.proj.push({
      id: nextId(c.s), s: sp.id, o: owner,
      x: q(x + Math.cos(a) * MUZZLE), y: q(y + Math.sin(a) * MUZZLE),
      vx: q(Math.cos(a) * sp.speed), vy: q(Math.sin(a) * sp.speed),
      t: 0, b: sp.bounce ?? 0, h: [], ...(from === undefined ? {} : { m: from }),
    });
  }
  c.ev.push({ k: 'shoot', s: sp.id, x: q(x), y: q(y), o: owner });
}

/** Em quem cai um efeito que persegue: o rival no duelo, o inimigo mais perto na história. */
export function mark(c: Ctx, owner: number, x: number, y: number): { x: number; y: number } | null {
  if (c.s.story) return prey(c, owner, x, y, 640);
  const foe = c.s.mages[other(owner)];
  return targetable(foe) ? foe : null;
}

/** `t` começa negativo para efeitos em série: cada repetição espera sua vez. */
export function addZone(c: Ctx, sp: ZoneSpec, owner: number, x: number, y: number, angle: number, wait = 0): void {
  c.s.zones.push({ id: nextId(c.s), s: sp.id, o: owner, x: q(x), y: q(y), a: q(angle), t: -wait });
}

export function castZone(c: Ctx, sp: ZoneSpec, owner: number, m: Pick<Mage, 'x' | 'y' | 'ad'>, angle: number): void {
  const foe = sp.at === 'enemy' ? mark(c, owner, m.x, m.y) : null;
  let x = m.x, y = m.y;
  if (sp.at === 'aim') {
    const d = clamp(m.ad, 0, sp.range ?? 300);
    x += Math.cos(angle) * d; y += Math.sin(angle) * d;
  } else if (foe) { x = foe.x; y = foe.y; }
  else if (sp.at === 'arena') { x = c.map.w / 2; y = c.map.h / 2; }
  if (sp.across) { angle += Math.PI / 2; x -= (Math.cos(angle) * (sp.length ?? 0)) / 2; y -= (Math.sin(angle) * (sp.length ?? 0)) / 2; }
  for (let i = 0; i < (sp.count ?? 1); i++) {
    let zx = x, zy = y;
    if (sp.step) {
      const d = sp.step * (i + 1), off = (sp.weave ?? 0) * Math.sin((i / WEAVE_PERIOD) * TAU);
      zx += Math.cos(angle) * d - Math.sin(angle) * off; zy += Math.sin(angle) * d + Math.cos(angle) * off;
      if (sp.weave && (zx < 0 || zy < 0 || zx > c.map.w || zy > c.map.h)) continue; // passou da borda: não amontoa nela
    }
    if (sp.ring) { const a = angle + ((i + 0.5) / (sp.count ?? 1)) * TAU; zx += Math.cos(a) * sp.ring; zy += Math.sin(a) * sp.ring; }
    if (sp.scatter && sp.at !== 'enemy') { // contra o rival, o espalhamento é sorteado quando o aviso aparece
      const r = Math.sqrt(rand(c.s)) * sp.scatter, a = rand(c.s) * TAU;
      zx += Math.cos(a) * r; zy += Math.sin(a) * r;
    }
    addZone(c, sp, owner, clamp(zx, 0, c.map.w), clamp(zy, 0, c.map.h), angle + (sp.turn ?? 0) * i, secs((sp.wait ?? 0) + (sp.stepDelay ?? 0) * i));
  }
}

function raiseWall(c: Ctx, sp: WallSpec, owner: number, m: Mage, angle: number): void {
  const cx = m.x + Math.cos(angle) * sp.dist, cy = m.y + Math.sin(angle) * sp.dist;
  for (let i = 0; i < sp.count; i++) {
    const off = (i - (sp.count - 1) / 2) * sp.spacing;
    const x = cx - Math.sin(angle) * off, y = cy + Math.cos(angle) * off;
    if (hitSolid(c.map, x, y, 4)) continue;
    c.s.walls.push({ id: nextId(c.s), s: sp.id, o: owner, x: q(x), y: q(y), hp: sp.hp, t: secs(sp.life) });
  }
}

function runEffect(c: Ctx, e: Effect, owner: number): void {
  const m = c.s.mages[owner as 0 | 1];
  const angle = aimToRad(m.aim);
  const cos = Math.cos(angle), sin = Math.sin(angle);
  switch (e.type) {
    case 'projectile': shootProjectile(c, e, owner, m.x, m.y, angle); break;
    case 'zone': castZone(c, e, owner, m, angle); break;
    case 'wall': raiseWall(c, e, owner, m, angle); break;
    case 'dash':
      m.dash = { s: e.id, dx: q(cos), dy: q(sin), t: 0, hit: false };
      if (e.invuln) applyStatus(c, owner, { k: 'invuln', t: e.time });
      break;
    case 'blink': {
      const p = c.s.story ? leap(c, m, angle, e.distance) : freeSpot(c.s, c.map, m.x, m.y, cos, sin, e.distance);
      c.ev.push({ k: 'blink', m: owner, x: m.x, y: m.y, x2: q(p.x), y2: q(p.y) });
      if (c.s.story) trail(c, owner, m.x, m.y, p.x, p.y);
      m.x = q(p.x); m.y = q(p.y);
      break;
    }
    case 'summon':
      for (let i = 0; i < e.count; i++) {
        const a = angle + ((i + 0.5) / e.count - 0.5) * 2.4;
        const p = freeSpot(c.s, c.map, m.x, m.y, Math.cos(a), Math.sin(a), 38);
        c.s.sums.push({ id: nextId(c.s), s: e.id, o: owner, x: q(p.x), y: q(p.y), hp: e.hp, t: secs(e.life), cd: secs(0.7), f: q(a) });
        if (e.ai === 'double') m.sw = 1;
        c.ev.push({ k: 'summon', x: q(p.x), y: q(p.y), s: e.id });
      }
      break;
    case 'status': applyStatus(c, owner, e.status); break;
    case 'heal': healMage(c, owner, e.amount); break;
    case 'rewind': {
      if (rebuild(c, owner) || relay(c, owner)) break;
      const back = Math.floor((e.seconds * TICK_RATE) / HIST_EVERY);
      const at = Math.max(0, m.hist.length / 3 - back) * 3;
      const [hx, hy, hhp] = [m.hist[at], m.hist[at + 1], m.hist[at + 2]];
      if (hx === undefined || hy === undefined || hhp === undefined) break;
      c.ev.push({ k: 'blink', m: owner, x: m.x, y: m.y, x2: hx, y2: hy });
      if (c.s.story) sweepBack(c, owner, m.x, m.y, hx, hy);
      m.x = hx; m.y = hy; m.kx = 0; m.ky = 0;
      if (hhp > m.hp) healMage(c, owner, (hhp - m.hp) * e.healRatio);
      m.hist = [];
      break;
    }
  }
}

/** Num corredor estreito, um passo um pouco torto não morre na parede: procura o rumo vizinho que vai mais longe. */
function leap(c: Ctx, m: Mage, angle: number, distance: number): { x: number; y: number } {
  let best = { x: m.x, y: m.y }, score = 0;
  for (const off of [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45]) {
    const p = freeSpot(c.s, c.map, m.x, m.y, Math.cos(angle + off), Math.sin(angle + off), distance), v = Math.hypot(p.x - m.x, p.y - m.y) - Math.abs(off) * 60;
    if (v > score) { best = p; score = v; }
  }
  return best;
}

export const HIST_EVERY = 5;
export const HIST_MAX = 16;

export const needsHistory = (abilities: readonly AbilityDef[]): boolean =>
  abilities.some((a) => a.effects.some((e) => e.type === 'rewind'));

export function releaseAbility(c: Ctx, owner: number, slot: number, ab: AbilityDef): void {
  const m = c.s.mages[owner as 0 | 1];
  m.rv = c.s.tick + secs(0.7);
  c.ev.push({ k: 'cast', m: owner, slot }); glint(c, owner); tapeCast(c, owner, slot); overheard(c, owner, slot);
  if (slot !== 0 || !ab.effects.some((e) => e.type === 'status')) m.st = m.st.filter((s) => s.k !== 'invis');
  for (const e of gifted(c.s, ab.effects)) runEffect(c, e, owner);
  lap(c, owner, slot);
  if (slot === 0) echoShot(c, owner);
}

export const SLOT_COUNT = SLOT_BTN.length;
