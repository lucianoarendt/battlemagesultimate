import { BODY_R, MAX_MANA, SLOT_BTN, StoryBtn, TILE, secs } from '../../constants.ts';
import { DUNGEONS } from '../../content/story/index.ts';
import type { DungeonDef } from '../../content/story/types.ts';
import { dist2, q } from '../../math.ts';
import type { Input, StoryBeat, StoryState } from '../../state.ts';
import { freeSpot, hitSolid, terrainAt } from '../collision.ts';
import { type Ctx, mageDef, other } from '../ctx.ts';
import { swapSlot } from '../futures.ts';
import { applyStatus } from '../status.ts';
import { leftAt, staying } from './posts.ts';
import { onIsland } from './perfume.ts';
import { lightFuse } from './forge.ts';
import { strikeFoe } from './foes.ts';
import { keepsFaith, maxHp, swapMana, swapShield, wakes } from './gifts.ts';
import { plainInputs } from './duel.ts';
import { borrow } from './lawn.ts';
import { LOST_AFTER, partnerInput } from './partner.ts';
import { stepWisp } from './wisp.ts';

/** Dois magos em campo: quem controla quem, quedas e voltas, e a barca. */
const beat = (c: Ctx, e: StoryBeat, v = 0): void => { c.ev.push({ k: 'story', e, v }); };
const FAR = 600;
const standing = (c: Ctx, i: 0 | 1): boolean => !c.s.mages[i].dead;

/** Quem recebe cada comando. A primeira pessoa conduz `lead`; o outro fica com a segunda pessoa ou com a IA. */
export function storyInputs(c: Ctx, inputs: readonly [Readonly<Input>, Readonly<Input>]): readonly [Readonly<Input>, Readonly<Input>] {
  const st = c.s.story!, [one, two] = inputs;
  st.coop = !!(two.b & StoryBtn.Here);
  const stage = st.lawn?.stage, alone = !!stage && stage !== 'salas' && stage !== 'encaixes';
  if (alone) { if (stage === 'duelo' || stage === 'mais' || (stage === 'volta' && st.lawn!.duel?.human)) delete st.wisp; else stepWisp(c, two); return plainInputs(c, one, two); }
  const swap = !!((one.b | two.b) & StoryBtn.Swap);
  if (swap && !st.held) trade(c, st);
  st.held = swap;
  if (st.away && st.coop) rattle(c, two);
  stepWisp(c, two);
  const mate = other(st.lead), out: [Input, Input] = [{ ...one }, { ...one }];
  out[mate] = !st.duo || st.away ? { b: 0, a: c.s.mages[mate].aim, d: 0 } : st.coop ? { ...two } : partnerInput(c, mate);
  if (stage === 'encaixes') out[0].b = borrow(c, out[0]);
  // O herói da história só usa as magias que já lembrou; o mago salvo lembra de todas.
  out[0].b = SLOT_BTN.reduce((b, bit, slot) => (st.known.includes(slot) ? b : b & ~bit), out[0].b);
  for (const k of st.lawn?.locks ?? []) out[k.m].b &= ~SLOT_BTN[k.slot]!;
  // Quebrado o pêndulo, ela não vê mais nada adiante: a Miragem se apaga até o fim da luta.
  if (st.clock?.part === 3) for (const i of [0, 1] as const) if (swapSlot(c.s.mages[i]) >= 0) out[i].b &= ~SLOT_BTN[swapSlot(c.s.mages[i])]!;
  return out;
}
/** Troca de mago. Não vale com o outro caído, preso ou a bordo. */
export function canTrade(st: StoryState, down: boolean, ghost: boolean): boolean { return st.duo && !st.away && !down && !ghost; }
function trade(c: Ctx, st: StoryState): void {
  const to = other(st.lead), m = c.s.mages[to];
  if (!canTrade(st, m.dead, !!m.ghost) || c.s.mages[st.lead].ghost) return;
  if (!st.coop) leftAt(c, st.lead);
  st.lead = to; st.lost = 0; if (st.lawn) st.lawn.stay[to] = -1;
  m.mana = q(Math.min(MAX_MANA, m.mana + swapMana(c.s)));
  if (swapShield(c.s)) applyStatus(c, to, { k: 'shield', t: 3, v: swapShield(c.s) });
  if (keepsFaith(c.s)) applyStatus(c, to, { k: 'power', t: 4, v: 0.45 });
  beat(c, 'swap', to);
}
/** Preso na caldeira, quem joga com ele bate na chapa por dentro. */
function rattle(c: Ctx, i: Readonly<Input>): void {
  const boss = c.s.sums.find((sm) => sm.e && sm.hp > 0);
  if (boss && i.b & SLOT_BTN[0] && c.s.tick % secs(0.5) === 0) strikeFoe(c, boss, { dmg: 5, src: 1, x: boss.x, y: boss.y, inside: true });
}

/** O mago salvo entra em campo. */
export function join(c: Ctx, x: number, y: number): void {
  const st = c.s.story!, m = c.s.mages[1], p = freeSpot(c.s, c.map, x, y + 40, 0, -1, 8);
  Object.assign(m, { x: q(p.x), y: q(p.y), hp: maxHp(c.s), mana: 200, dead: false, ghost: false, an: 'none', st: [], kx: 0, ky: 0, cast: null, dash: null, uc: Math.max(m.uc, c.s.mages[0].uc) });
  st.duo = true; st.away = false; st.down = [0, 0];
}

/** Um tick da dupla. Devolve false quando não sobrou ninguém de pé. */
export function stepDuo(c: Ctx): boolean {
  const st = c.s.story!;
  if (!st.duo || st.away) return standing(c, st.sunk ? 1 : 0);
  for (const i of [0, 1] as const) {
    const m = c.s.mages[i], o = other(i);
    if (!m.dead) { st.down[i] = 0; continue; }
    if (!st.down[i]) { st.down[i] = secs(wakes(c.s).wait); beat(c, 'down', i); st.fell = true; if (!standing(c, o)) return false; if (c.s.mages[o].ghost) { c.s.mages[o].ghost = false; ashore(c, st, o); } }
    if (st.lead === i && !st.coop) { st.lead = o; st.lost = 0; beat(c, 'swap', o); }
    if (--st.down[i] > 0) continue;
    m.dead = false; m.an = 'none'; m.hp = q(maxHp(c.s) * wakes(c.s).hp); beside(c, i, o); applyStatus(c, i, { k: 'invuln', t: 1.5 });
    beat(c, 'back', i);
  }
  if (!standing(c, 0) && !standing(c, 1)) return false;
  sail(c, st); keepUp(c, st);
  return true;
}
export function beside(c: Ctx, i: 0 | 1, o: 0 | 1): void {
  const m = c.s.mages[i], to = c.s.mages[o];
  let at = { x: to.x, y: to.y };
  for (const a of [Math.PI, 0, Math.PI / 2, -Math.PI / 2]) { const p = freeSpot(c.s, c.map, to.x, to.y, Math.cos(a), Math.sin(a), 40); if (p.x !== to.x || p.y !== to.y) { at = p; break; } }
  Object.assign(m, { x: q(at.x), y: q(at.y), kx: 0, ky: 0, vx: 0, vy: 0, dash: null });
  c.s.story!.lost = 0;
}
function ashore(c: Ctx, st: StoryState, i: 0 | 1): void { if (terrainAt(c.map, c.s.mages[i].x, c.s.mages[i].y) === 'deep') { c.s.mages[i].x = st.bank.x; c.s.mages[i].y = st.bank.y; } }

/** Na água funda, quem navega leva o outro a bordo; em terra firme, ele desce. */
function sail(c: Ctx, st: StoryState): void {
  const i = c.s.mages.findIndex((m) => mageDef(m).sails) as 0 | 1, m = c.s.mages[i], mate = c.s.mages[other(i)];
  if (i < 0 || m.dead) return;
  const afloat = terrainAt(c.map, m.x, m.y) === 'deep';
  if (afloat && !mate.dead) {
    if (!mate.ghost) { mate.ghost = true; mate.cast = null; mate.dash = null; beat(c, 'board', i); }
    mate.x = m.x; mate.y = m.y;
  } else if (!afloat) {
    if (!hitSolid(c.map, m.x, m.y, BODY_R)) st.bank = { x: m.x, y: m.y };
    if (mate.ghost && !mate.dead) { mate.ghost = false; beside(c, other(i), i); beat(c, 'land', i); }
  }
}
/** Quem fica para trás reaparece ao lado de quem lidera, em vez de travar numa quina ou do outro lado do barranco. */
function keepUp(c: Ctx, st: StoryState): void {
  const i = other(st.lead), m = c.s.mages[i], lead = c.s.mages[st.lead];
  if (m.dead || m.ghost || lead.dead || lead.ghost || onIsland(c.s, lead) || staying(c.s, i)) return;
  const d = dist2(m.x, m.y, lead.x, lead.y);
  st.lost = d > 100 ** 2 && Math.hypot(m.vx, m.vy) > 0 && !c.s.sums.some((sm) => sm.e) ? st.lost + 1 : 0;
  const slow = !st.coop && st.lost > LOST_AFTER * (d > 260 ** 2 ? 1 : 2.5);
  if (d < FAR ** 2 && !slow) return;
  const from = { x: m.x, y: m.y };
  beside(c, i, st.lead);
  c.ev.push({ k: 'blink', m: i, ...from, x2: m.x, y2: m.y });
}

/** Raízes de quem joga acordam um broto: ele estende a ponte sobre o barranco mais próximo. */
export function sproutAt(c: Ctx, x: number, y: number, r: number): void {
  c.map.objects.forEach((o, i) => {
    if (o.k !== 'sprout' || !c.s.obj[i]!.hp || dist2(o.x, o.y, x, y) > (r + 22) ** 2) return;
    c.s.obj[i]!.hp = 0; span(c, i); const { burns } = DUNGEONS[c.s.story!.dungeon] as DungeonDef; if (burns) lightFuse(c, i, burns); beat(c, 'bridge', i);
  });
}
const REACH = 9 * TILE;
/** Os vãos que um broto cobre somem de uma vez: a ponte é larga o bastante para os dois. */
export function span(c: Pick<Ctx, 's' | 'map'>, i: number): void {
  const o = c.map.objects[i]!;
  c.map.objects.forEach((g, k) => { if (g.k === 'gap' && dist2(g.x, g.y, o.x, o.y) < REACH ** 2) c.s.obj[k]!.hp = 0; });
}
