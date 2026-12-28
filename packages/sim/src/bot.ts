import { Btn, SLOT_BTN, TILE, secs } from './constants.ts';
import { MAGES } from './content/mages/index.ts';
import { MAPS } from './content/maps/index.ts';
import { PROJECTILES, SUMMONS, ZONES, spec } from './content/registry.ts';
import type { MapDef } from './content/load-map.ts';
import { ultReady } from './engine/charge.ts';
import { stilled } from './engine/ctx.ts';
import { canSwap, doublesOf, swapSlot } from './engine/futures.ts';
import { hitSolid, terrainAt } from './engine/collision.ts';
import { hasStatus } from './engine/status.ts';
import { hazardLevel, liquidAt } from './engine/world.ts';
import { dist, dist2, radToAim } from './math.ts';
import { rand } from './rng.ts';
import type { Input, Mage, MatchState } from './state.ts';
import { isHidden } from './view.ts';

export type BotLevel = 'facil' | 'normal' | 'dificil';
const LEVELS: Record<BotLevel, { think: number; aimError: number; dodge: number; lead: number; skill: number; /** Ticks até desconfiar de quem está perseguindo, entre cópias iguais. */ doubt: number }> = {
  facil: { think: 12, aimError: 0.3, dodge: 0.25, lead: 0.2, skill: 0.25, doubt: 75 },
  normal: { think: 7, aimError: 0.13, dodge: 0.65, lead: 0.7, skill: 0.6, doubt: 55 },
  dificil: { think: 4, aimError: 0.05, dodge: 0.95, lead: 1, skill: 0.95, doubt: 38 },
};

/** Memória do bot, fora do MatchState: o bot é um jogador, só produz Input. */
export interface Bot { rng: number; level: BotLevel; next: number; move: number; strafe: number; aim: number; ad: number; attack: number; seenX: number; seenY: number; /** Em quem acredita entre um mago e as cópias dele: 0 = no próprio, ou o id de uma cópia. */ guess: number; until: number }
export const createBot = (seed: number, level: BotLevel): Bot =>
  ({ rng: seed | 0, level, next: 0, move: 0, strafe: 1, aim: 0, ad: 0, attack: 0, seenX: -1, seenY: -1, guess: 0, until: 0 });

const DIRS: readonly { b: number; x: number; y: number }[] = [
  { b: 0, x: 0, y: 0 },
  { b: Btn.Right, x: 1, y: 0 }, { b: Btn.Right | Btn.Down, x: 0.71, y: 0.71 }, { b: Btn.Down, x: 0, y: 1 }, { b: Btn.Left | Btn.Down, x: -0.71, y: 0.71 },
  { b: Btn.Left, x: -1, y: 0 }, { b: Btn.Left | Btn.Up, x: -0.71, y: -0.71 }, { b: Btn.Up, x: 0, y: -1 }, { b: Btn.Right | Btn.Up, x: 0.71, y: -0.71 },
];

export function botInput(bot: Bot, s: MatchState, me: 0 | 1): Input {
  const lv = LEVELS[bot.level];
  if (s.tick >= bot.next) {
    bot.next = s.tick + lv.think + Math.floor(rand(bot) * 4);
    think(bot, s, me, lv);
  }
  return { b: bot.move | bot.attack, a: bot.aim, d: bot.ad };
}

function think(bot: Bot, s: MatchState, me: 0 | 1, lv: (typeof LEVELS)[BotLevel]): void {
  const foeIdx = me === 0 ? 1 : 0;
  const m = s.mages[me], map = MAPS[s.map], def = MAGES[m.kind];
  bot.attack = 0;
  const unseen = isHidden(s, foeIdx) || s.mages[foeIdx].dead, fake = believed(bot, s, foeIdx, unseen, lv.doubt), foe = fake ?? s.mages[foeIdx];
  const hidden = unseen && !fake;
  if (!hidden || bot.seenX < 0) { bot.seenX = foe.x; bot.seenY = foe.y; }
  const d = dist(m.x, m.y, bot.seenX, bot.seenY);
  if (rand(bot) < 0.08) bot.strafe *= -1;

  // Mira com antecipação e erro.
  const still = stilled(s, foeIdx), lead = hidden || still ? 0 : lv.lead;
  const sp0 = def.abilities[0].effects[0];
  const travel = sp0?.type === 'projectile' ? d / sp0.speed : 0.3;
  const tx = bot.seenX + foe.vx * travel * lead, ty = bot.seenY + foe.vy * travel * lead;
  const err = (rand(bot) - 0.5) * 2 * lv.aimError;
  bot.aim = radToAim(Math.atan2(ty - m.y, tx - m.x) + err);
  bot.ad = Math.round(dist(m.x, m.y, tx, ty));

  bot.move = pickMove(bot, s, me, map, d, lv.dodge, still ? STILL_RANGE : def.prefer);
  if (!hidden && s.phase === 'fight') bot.attack = pickAttack(bot, s, me, map, d, lv.skill, foe);
}

/** Um bot não sabe qual é a verdadeira: escolhe uma entre as iguais e troca de palpite de tempos em tempos, ou quando ela some. */
function believed(bot: Bot, s: MatchState, foe: 0 | 1, unseen: boolean, doubt: number): Target | null {
  const all = doublesOf(s, foe);
  if (!all.length || s.halt || s.story) { bot.guess = 0; bot.until = 0; return null; }
  const ids = all.map((sm) => sm.id); if (!unseen) ids.push(0);
  if (s.tick >= bot.until || !ids.includes(bot.guess)) { bot.guess = ids[Math.floor(rand(bot) * ids.length)]!; bot.until = s.tick + doubt + Math.floor(rand(bot) * doubt); }
  const sm = all.find((x) => x.id === bot.guess), speed = sm ? spec(SUMMONS, sm.s).speed : 0;
  return sm ? { x: sm.x, y: sm.y, vx: Math.cos(sm.f) * speed, vy: Math.sin(sm.f) * speed } : null;
}
type Target = Pick<Mage, 'x' | 'y' | 'vx' | 'vy'>;

/** Com o rival parado no tempo, vale chegar perto: cada golpe conta e nenhum volta. */
const STILL_RANGE = 80;
/** Segundos até uma badalada que para o tempo, das áreas deste lado ou do outro; nulo se não há nenhuma a caminho. */
function chime(s: MatchState, me: 0 | 1, mine: boolean): { x: number; y: number; r: number; left: number } | null {
  for (const z of s.zones) { const sp = spec(ZONES, z.s), left = (secs(sp.delay) - z.t) / 30; if (sp.halts && (z.o === me) === mine && left > 0 && (mine || sp.at !== 'enemy' || z.t > 0)) return { x: z.x, y: z.y, r: sp.radius, left }; }
  return null;
}

function clearShot(map: MapDef, ax: number, ay: number, bx: number, by: number): boolean {
  const n = Math.ceil(dist(ax, ay, bx, by) / 14);
  for (let i = 1; i < n; i++) if (hitSolid(map, ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n, 5)) return false;
  return true;
}

function pickAttack(bot: Bot, s: MatchState, me: 0 | 1, map: MapDef, d: number, skill: number, foe: Target): number {
  const m = s.mages[me], ab = MAGES[m.kind].abilities;
  const clear = clearShot(map, m.x, m.y, foe.x, foe.y);
  // Sem saída a pé de um golpe grande que está para cair: gasta a mobilidade.
  if (m.cd[3] === 0 && m.mana >= ab[3].mana && rand(bot) < skill && trapped(s, me)) {
    let best = -1, bs = Infinity;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2, x = m.x + Math.cos(a) * 170, y = m.y + Math.sin(a) * 170, v = dangerAt(s, me, x, y, m.x, m.y) + (hitSolid(map, x, y, 12) || (!MAGES[m.kind].sails && terrainAt(map, x, y) === 'lava') ? 3 : 0) + rand(bot) * 0.1;
      if (v < bs) { bs = v; best = a; }
    }
    if (bs < 1) { bot.aim = radToAim(best); return SLOT_BTN[3]; }
  }
  if (canSwap(s, me) && rand(bot) < skill && (m.hp < 80 || hasStatus(m, 'root')) && (trapped(s, me) || threatened(s, me) || hasStatus(m, 'root') || d < 70)) {
    let to = null as Target | null, bs = dangerAt(s, me, m.x, m.y, m.x, m.y) + (d < 70 ? 1 : 0);
    for (const sm of doublesOf(s, me)) { const v = dangerAt(s, me, sm.x, sm.y, sm.x, sm.y) + (dist(sm.x, sm.y, foe.x, foe.y) < 90 ? 1 : 0); if (v < bs) { bs = v; to = { x: sm.x, y: sm.y, vx: 0, vy: 0 }; } }
    if (to) { bot.aim = radToAim(Math.atan2(to.y - m.y, to.x - m.x)); bot.ad = Math.round(dist(m.x, m.y, to.x, to.y)); return SLOT_BTN[swapSlot(m)]!; }
  }
  for (const slot of [4, 1, 2, 3]) {
    const a = ab[slot]!;
    if (m.cd[slot]! > 0 || m.mana < a.mana || rand(bot) > skill) continue;
    if (slot === 4 && !worthIt(bot, s, me)) continue;
    if (a.ai.use === 'area' && (chime(s, me, true)?.left ?? 0) > 1.4) continue; // guarda para segurar o rival debaixo da badalada
    const close = d < a.ai.range;
    const use =
      a.ai.use === 'area' ? close
      : a.ai.use === 'burst' || a.ai.use === 'poke' ? close && clear
      : a.ai.use === 'engage' ? close && clear && d > 60
      : a.ai.use === 'defend' ? d < 280 && (m.hp < 75 || threatened(s, me))
      : false;
    if (use) return SLOT_BTN[slot]!;
    if (a.ai.use === 'escape' && (d < 85 || (m.hp < 35 && threatened(s, me)))) {
      // Foge mirando para longe do rival.
      bot.aim = radToAim(Math.atan2(m.y - foe.y, m.x - foe.x) + (rand(bot) - 0.5) * 1.4);
      return SLOT_BTN[slot]!;
    }
  }
  return clear && d < ab[0].ai.range ? SLOT_BTN[0] : 0;
}

/** Guarda a suprema para quando ela rende: rival preso, conjurando ou ferido, ou a própria vida por um fio. */
function worthIt(bot: Bot, s: MatchState, me: 0 | 1): boolean {
  const m = s.mages[me], foe = s.mages[me === 0 ? 1 : 0];
  if (!ultReady(m) || foe.hp < 12) return false;
  const open = foe.cast !== null || foe.cd[3]! > 0 || (['stun', 'root', 'slow', 'charm'] as const).some((k) => hasStatus(foe, k));
  return rand(bot) < (open || m.hp < 45 ? 0.6 : 0.08);
}

/** Debaixo de um aviso inimigo que cai em menos tempo do que leva para sair andando. */
function trapped(s: MatchState, me: 0 | 1): boolean {
  const m = s.mages[me];
  return s.zones.some((z) => {
    const sp = spec(ZONES, z.s), left = (secs(sp.delay) - z.t) / 30;
    if (z.o === me || sp.scene || sp.at === 'arena' || z.t < 0 || left < 0.05 || left > 0.45 || (sp.damage < 14 && !sp.halts) || sp.length) return false;
    const out = sp.radius + 6 - dist(m.x, m.y, z.x, z.y);
    return out > left * 130;
  });
}

function threatened(s: MatchState, me: 0 | 1): boolean {
  const m = s.mages[me];
  return s.proj.some((p) => p.o !== me && dist2(p.x, p.y, m.x, m.y) < 130 ** 2 && (m.x - p.x) * p.vx + (m.y - p.y) * p.vy > 0);
}

/** Pontua as 9 direções olhando para onde o passo leva em ~0,35 s. */
function pickMove(bot: Bot, s: MatchState, me: 0 | 1, map: MapDef, d: number, dodge: number, prefer: number): number {
  const m = s.mages[me];
  const sails = !!MAGES[m.kind].sails, goal = findGoal(s, me, map, bot);
  const path = goal ?? (clearShot(map, m.x, m.y, bot.seenX, bot.seenY) ? null : { x: bot.seenX, y: bot.seenY });
  const toward = path ? nextStep(map, s, m.x, m.y, path.x, path.y, sails) : null;
  const bell = chime(s, me, false), out = bell ? bell.r + 24 - dist(m.x, m.y, bell.x, bell.y) : 0;
  let best = 0, bs = -Infinity;
  for (const dir of DIRS) {
    const reach = 58, x = m.x + dir.x * reach, y = m.y + dir.y * reach;
    let score = rand(bot) * 0.25 - (dir.b === 0 ? 0.3 : 0);
    if (hitSolid(map, x, y, 12) || hitSolid(map, m.x + dir.x * 26, m.y + dir.y * 26, 12)) score -= 3;
    for (const step of [0.4, 1]) {
      const g = terrainAt(map, m.x + dir.x * reach * step, m.y + dir.y * reach * step);
      if ((!sails && (g === 'lava' || (g === 'tide' && hazardLevel(map, 'tide', s.ft) > 0))) || (g === 'spikes' && hazardLevel(map, 'spikes', s.ft) > 0)) score -= 4;
    }
    if (sails && liquidAt(s, map, x, y)) score += 0.45; // na água e na lava ele corre mais, e na lava ninguém vem atrás
    if (toward) score += ((toward.x - m.x) * dir.x + (toward.y - m.y) * dir.y) / 16;
    else {
      const nd = dist(x, y, bot.seenX, bot.seenY);
      score -= Math.abs(nd - prefer) / 60;
      if (d > 0) score += ((-(bot.seenY - m.y) * dir.x + (bot.seenX - m.x) * dir.y) / d) * bot.strafe * 0.7;
    }
    if (bell && out > -40) score += ((dist(x, y, bell.x, bell.y) - dist(m.x, m.y, bell.x, bell.y)) / 58) * dodge * (bell.left < out / 130 + 0.8 ? 5 : 1.5);
    score -= dangerAt(s, me, x, y, m.x, m.y) * dodge * 3;
    if (score > bs) { bs = score; best = dir.b; }
  }
  return best;
}

function dangerAt(s: MatchState, me: 0 | 1, x: number, y: number, mx: number, my: number): number {
  let danger = 0;
  for (const p of s.proj) {
    if (p.o === me) continue;
    const r = spec(PROJECTILES, p.s).radius + 16, v2 = p.vx * p.vx + p.vy * p.vy || 1;
    const t = ((mx - p.x) * p.vx + (my - p.y) * p.vy) / v2;
    if (t < 0 || t > 0.9) continue;
    if (dist2(x, y, p.x + p.vx * t, p.y + p.vy * t) < r * r) danger += 1;
  }
  for (const z of s.zones) {
    const sp = spec(ZONES, z.s);
    if (z.o === me || z.t < 0 || z.t > secs(sp.delay + (sp.every ? sp.duration : 0))) continue;
    if (sp.length) {
      const px = x - z.x, py = y - z.y, along = px * Math.cos(z.a) + py * Math.sin(z.a);
      if (along > -10 && along < sp.length && Math.abs(-px * Math.sin(z.a) + py * Math.cos(z.a)) < sp.radius + 16) danger += 1;
    } else if (dist2(x, y, z.x, z.y) < (sp.radius + 12) ** 2) danger += sp.damage >= 14 || sp.halts ? 1.3 : 0.8;
  }
  return danger;
}

/** Runa ativa ou altar livre que valha o desvio. */
function findGoal(s: MatchState, me: 0 | 1, map: MapDef, bot: Bot): { x: number; y: number } | null {
  if (bot.level === 'facil') return null;
  const m = s.mages[me];
  let best: { x: number; y: number } | null = null, bd = m.hp < 50 ? 520 : 300;
  map.objects.forEach((o, i) => {
    const st = s.obj[i]!;
    const useful = (o.k === 'rune' && st.hp > 0 && (st.v !== 0 || m.hp < 85)) || (o.k === 'altar' && s.tick >= st.t);
    const d = dist(m.x, m.y, o.x, o.y);
    if (useful && d < bd && (o.k !== 'altar' || d > 20)) { bd = d; best = o; }
  });
  return best;
}

/** Busca em largura na grade; devolve o centro da próxima casa. */
function nextStep(map: MapDef, s: MatchState, fx: number, fy: number, tx: number, ty: number, sails: boolean): { x: number; y: number } | null {
  const cell = (x: number, y: number): number => Math.floor(y / TILE) * map.cols + Math.floor(x / TILE);
  const from = cell(fx, fy), to = cell(tx, ty);
  if (from === to) return { x: tx, y: ty };
  const blocked = (i: number): boolean => {
    const ch = map.grid[Math.floor(i / map.cols)]?.[i % map.cols] ?? '#';
    return '#ToBCX'.includes(ch) || (!sails && (ch === 'L' || (ch === '-' && hazardLevel(map, 'tide', s.ft) > 0)));
  };
  const prev = new Map<number, number>([[to, to]]);
  const queue = [to];
  for (let h = 0; h < queue.length; h++) {
    const cur = queue[h]!;
    for (const n of [cur + 1, cur - 1, cur + map.cols, cur - map.cols]) {
      if (prev.has(n)) continue;
      if (n === from) return { x: (cur % map.cols) * TILE + TILE / 2, y: Math.floor(cur / map.cols) * TILE + TILE / 2 };
      if (blocked(n)) continue;
      prev.set(n, cur);
      queue.push(n);
    }
  }
  return null;
}
