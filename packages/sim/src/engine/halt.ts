import { HURT_R, secs } from '../constants.ts';
import type { ZoneSpec } from '../content/types.ts';
import { q } from '../math.ts';
import type { Zone } from '../state.ts';
import { type Ctx, hostile, stilled, targetable } from './ctx.ts';
import { hurtMage } from './damage.ts';
import { hasStatus } from './status.ts';
import { foeDef, standing, strikeFoe } from './story/foes.ts';

/**
 * Tempo parado. A badalada precisa pegar pelo menos um inimigo; então param todos eles, tudo que é deles e o cenário,
 * inclusive o relógio da rodada. Quem está fora da área, no ar ou invulnerável escapa. O dano espera e cai de uma vez no fim.
 */
export function stopTime(c: Ctx, z: Zone, sp: ZoneSpec, inside: (at: { x: number; y: number }, r: number) => boolean): void {
  const o = z.o;
  if ((o !== 0 && o !== 1) || c.s.halt || c.s.phase !== 'fight' || c.s.mages[o].dead) return;
  const caught = c.s.mages.some((m, i) => hostile(c.s, o, i) && targetable(m) && !hasStatus(m, 'air') && !hasStatus(m, 'invuln') && inside(m, HURT_R))
    || c.s.sums.some((sm) => standing(sm) && sm.e.rise <= 0 && sm.e.inv <= 0 && inside(sm, foeDef(sm).radius));
  c.ev.push({ k: 'halt', m: o, x: z.x, y: z.y, e: caught ? 'stop' : 'miss' });
  if (!caught) return;
  const t = secs(sp.halts!);
  c.s.halt = { o, s: sp.id, at: c.s.tick, t, pile: [{ dmg: 0, n: 0 }, { dmg: 0, n: 0 }], foes: [] };
  for (const i of [0, 1] as const) if (stilled(c.s, i)) c.s.mages[i].rv = Math.max(c.s.mages[i].rv, c.s.tick + t + 1); // parado, não há como se esconder
}

/** Um tick de tempo parado, no lugar dos passos do cenário. Se a dona cai, o relógio volta na hora. */
export function holdTime(c: Ctx): void {
  const h = c.s.halt;
  if (!h) return;
  // Prazos marcados em ticks absolutos andam junto, para nada vencer durante a parada.
  for (const o of c.s.obj) if (o.t > c.s.tick && o.t < Number.MAX_SAFE_INTEGER) o.t++;
  if (c.s.story?.spot) c.s.story.spot.t++;
  c.s.story?.rods?.forEach((r) => { r.t++; });
  if (--h.t <= 0 || c.s.mages[h.o].dead) release(c);
}

function release(c: Ctx): void {
  const h = c.s.halt!, held = ([0, 1] as const).filter((i) => stilled(c.s, i));
  delete c.s.halt;
  for (const i of held) c.s.mages[i].at += c.s.tick - h.at; // a animação continua do quadro em que parou
  c.ev.push({ k: 'halt', m: h.o, x: c.s.mages[h.o].x, y: c.s.mages[h.o].y, e: 'go' });
  // Conta como dano da suprema, então respeita o teto dela.
  for (const i of held) { const m = c.s.mages[i]; hurtMage(c, i, h.pile[i].dmg, { x: m.x, y: m.y, src: h.o, s: h.s, settled: true }); }
  for (const { id, b } of h.foes) { const sm = c.s.sums.find((x) => x.id === id); if (sm) strikeFoe(c, sm, b); }
}

/** Guarda um golpe em mago parado. */
export function pend(c: Ctx, i: 0 | 1, dmg: number, x: number, y: number): void {
  const p = c.s.halt!.pile[i];
  p.dmg = q(p.dmg + dmg); p.n++;
  c.ev.push({ k: 'pend', x: q(x), y: q(y), dmg });
}
