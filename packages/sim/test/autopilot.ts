import { Btn, type DungeonId, FOES, MAPS, type Input, type MatchState, SOLIDS, STORY_ALTAR, TILE, StoryBtn, createDungeon, dungeonOf, hazardLevel, plating, rushLane, radToAim, spec, step, ZONES, secs } from '../src/index.ts';

type P = { x: number; y: number };
const ROBERSON = 1;
/** Células por onde dá para andar agora. Com Passo Sombrio, o abismo conta como passagem. */
function flow(s: MatchState, to: P): Int32Array {
  const map = MAPS[s.map], d = new Int32Array(map.cols * map.rows).fill(-1), shut = new Set<number>();
  map.objects.forEach((o, i) => { if ((o.k === 'door' || o.k === 'pillar' || o.k === 'barrel' || o.k === 'crystal' || o.k === 'gap' || o.k === 'cage') && s.obj[i]!.hp > 0) shut.add(Math.floor(o.y / TILE) * map.cols + Math.floor(o.x / TILE)); });
  const start = Math.floor(to.y / TILE) * map.cols + Math.floor(to.x / TILE), list = [start]; d[start] = 0;
  for (let h = 0; h < list.length; h++) {
    const at = list[h]!, c = at % map.cols, r = Math.floor(at / map.cols);
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const n = (r + dr) * map.cols + c + dc, ch = map.grid[r + dr]?.[c + dc] ?? '#', solid = SOLIDS[ch];
      if (d[n] !== -1 || shut.has(n) || (solid && !(solid.deep ? s.story!.lead === ROBERSON && s.story!.at < 0 : solid.low && s.story!.known.includes(3)))) continue;
      d[n] = d[at]! + 1; list.push(n);
    }
  }
  return d;
}
const dirBits = (dx: number, dy: number): number => (dx > 0.38 ? Btn.Right : dx < -0.38 ? Btn.Left : 0) | (dy > 0.38 ? Btn.Down : dy < -0.38 ? Btn.Up : 0);

/** Joga a dungeon sozinho: um jogador mediano, que demora `lag` ticks para reagir e erra um pouco a mira. */
export class Autopilot {
  private field: Int32Array | null = null; private goal = ''; private bits = 0; private readonly lag: number; private readonly miss: number;
  /** Cada piloto tem o seu ritmo: sem isto, toda tentativa repetiria a mesma dança e a medida valeria por uma só. */
  private readonly beat: number; private readonly turn: number;
  constructor(lag = 11, miss = 0.2, seed = 0) { const r = (k: number): number => { const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }; this.lag = lag; this.miss = miss; this.beat = Math.floor(r(1) * 997); this.turn = seed ? 48 + Math.floor(r(2) * 50) : 70; }

  private sees(s: MatchState, to: P): boolean {
    const m = s.mages[s.story!.lead], n = Math.ceil(Math.hypot(to.x - m.x, to.y - m.y) / 16);
    for (let i = 1; i < n; i++) if (MAPS[s.map].grid[Math.floor((m.y + ((to.y - m.y) * i) / n) / TILE)]?.[Math.floor((m.x + ((to.x - m.x) * i) / n) / TILE)] === '#') return false;
    return true;
  }

  /** Próximo lugar para ir quando não há inimigos. */
  private next(s: MatchState): P {
    const me = s.mages[s.story!.lead];
    const st = s.story!, def = dungeonOf(st), map = MAPS[s.map];
    if (st.offer) return st.offer[(s.rng >>> 0) % st.offer.length]!;
    const here = st.at >= 0 ? dungeonOf(st).rooms[st.at]! : null;
    if (here?.plates) return map.objects.filter((o) => o.k === 'plate').sort((a, b) => a.x - b.x)[1]!;
    const seen = (o: P): number => def.rooms.findIndex((r) => o.x > r.rect[0] * TILE && o.x < (r.rect[0] + r.rect[2]) * TILE && o.y > r.rect[1] * TILE && o.y < (r.rect[1] + r.rect[3]) * TILE);
    for (const [i, o] of map.objects.entries()) {
      const room = st.rooms[seen(o)], ob = s.obj[i]!;
      if (o.k === 'altar' && room === 1 && ob.v < STORY_ALTAR) return o;
      if (room === 2 && ((o.k === 'fire' && ob.v === 0) || (o.k === 'rune' && ob.hp > 0 && me.hp < 60) || (o.k === 'letter' && ob.hp > 0))) return o;
    }
    const k = st.rooms.findIndex((r) => r !== 2), [a, b, w, h] = def.rooms[k]!.rect;
    return { x: (a + w / 2) * TILE, y: (b + h / 2) * TILE + 20 };
  }

  /** Passagens que pedem o outro mago, e a couraça do chefe. */
  private puzzle(s: MatchState, foe: MatchState['sums'][number] | undefined): Input | null {
    const st = s.story!, m = s.mages[st.lead], mate = s.mages[st.lead === 0 ? 1 : 0];
    if (!st.duo || st.away) return null;
    const lead = (want: 0 | 1): Input | null => (st.lead === want || mate.dead || mate.ghost ? null : { b: s.tick % 2 ? StoryBtn.Swap : 0, a: m.aim, d: 100 });
    const at = (to: P): Pick<Input, 'a' | 'd'> => ({ a: radToAim(Math.atan2(to.y - m.y, to.x - m.x)), d: Math.hypot(to.x - m.x, to.y - m.y) });
    if (foe) {
      const p = plating(foe), ready = s.mages[ROBERSON].cd[1]! <= 0 && !s.mages[ROBERSON].dead;
      if (p === 'shut' && ready && foe.e!.inv <= 0) return lead(ROBERSON) ?? (Math.hypot(foe.x - m.x, foe.y - m.y) < 320 ? { b: Btn.Skill1, ...at(foe) } : null);
      return m.cast ? null : lead(0);
    }
    if (st.offer) return null;
    if (st.at >= 0) return lead(0);
    const to = this.next(s), f = flow(s, to), cell = (p: P): number => Math.floor(p.y / TILE) * MAPS[s.map].cols + Math.floor(p.x / TILE);
    if (f[cell(m)]! >= 0) return null;
    const swap = lead(ROBERSON); if (swap) return swap;
    const bud = MAPS[s.map].objects.filter((o, i) => o.k === 'sprout' && s.obj[i]!.hp > 0).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
    if (!bud) return null;
    if (Math.hypot(bud.x - m.x, bud.y - m.y) < 300 && this.sees(s, bud)) return { b: Btn.Skill1, ...at(bud) };
    this.bud = bud; return null;
  }
  private bud: P | null = null;

  input(s: MatchState): Input {
    const m = s.mages[s.story!.lead], map = MAPS[s.map];
    const foes = s.sums.filter((f) => f.e && f.e.rise <= 0).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y)), foe = foes[0];
    this.bud = null;
    const trick = this.puzzle(s, foe); if (trick) return trick;
    let b = 0, a = m.aim, d = 200, vx = 0, vy = 0;
    if (!foe && s.story!.at >= 0 && dungeonOf(s.story!).rooms[s.story!.at]!.plates) b |= Btn.Skill1;
    if (foe) {
      const dx = foe.x - m.x, dy = foe.y - m.y, dd = Math.hypot(dx, dy) || 1;
      a = radToAim(Math.atan2(dy, dx) + Math.sin((s.tick + this.beat) * 0.37) * this.miss); d = dd;
      if (s.tick % 45 < 28) b |= Btn.Basic;
      if (dd < 260) b |= Btn.Skill2;
      if (foes.length > 1 || FOES[foe.s]?.boss) b |= Btn.Skill1 | Btn.Ult;
      const want = FOES[foe.s]?.boss ? 250 : 170, side = Math.floor((s.tick + this.beat) / this.turn) % 2 ? 1 : -1;
      const pull = dd > want + 40 ? 1 : dd < want ? -1.2 : 0;
      if (FOES[foe.s]!.shield) { const back = Math.sin(Math.atan2(m.y - foe.y, m.x - foe.x) - foe.f); vx -= (dy / dd) * -Math.sign(back || 1) * 0.6; vy += (dx / dd) * -Math.sign(back || 1) * 0.6; if (s.sums.some((o) => !o.e) === false) b |= Btn.Skill1; }
      vx += (dx / dd) * pull - (dy / dd) * side * 0.8; vy += (dy / dd) * pull + (dx / dd) * side * 0.8;
    }
    const blind = !!foe && !this.sees(s, foe);
    if (!foe || blind) {
      vx = 0; vy = 0;
      const to = foe ?? this.bud ?? this.next(s), key = `${Math.round(to.x)},${Math.round(to.y)},${s.story!.rooms.join('')}${s.story!.lead}`;
      if (key !== this.goal || s.tick % 60 === 0) { this.field = flow(s, to); this.goal = key; }
      const f = this.field!, c = Math.floor(m.x / TILE), r = Math.floor(m.y / TILE);
      let best = Infinity, tc = c, tr = r;
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const v = f[(r + y) * map.cols + c + x] ?? -1; if (v < 0 || (x && y && ((f[r * map.cols + c + x] ?? -1) < 0 || (f[(r + y) * map.cols + c] ?? -1) < 0))) continue; if (v < best) { best = v; tc = c + x; tr = r + y; } }
      const gx = best === 0 ? to.x : (tc + 0.5) * TILE, gy = best === 0 ? to.y : (tr + 0.5) * TILE, l = Math.hypot(gx - m.x, gy - m.y);
      if (l > 4) { vx = (gx - m.x) / l; vy = (gy - m.y) / l; }
      if (map.grid[tr]?.[tc] === ':') { b |= Btn.Move; a = radToAim(Math.atan2(gy - m.y, gx - m.x)); }
      if (hazardLevel(map, 'spikes', s.ft + 12) && map.grid[tr]?.[tc] === '^' && map.grid[r]?.[c] !== '^') { vx = 0; vy = 0; }
    }
    // Foge do que já está avisado há `lag` ticks.
    for (const z of s.zones) {
      const sp = spec(ZONES, z.s); if (z.o < 2 && z.o >= 0) continue;
      if (z.t < this.lag || z.t > secs(sp.delay) + 4 || sp.scene) continue;
      let px = z.x, py = z.y;
      if (sp.length) { const t = Math.max(0, Math.min(sp.length, (m.x - z.x) * Math.cos(z.a) + (m.y - z.y) * Math.sin(z.a))); px += Math.cos(z.a) * t; py += Math.sin(z.a) * t; }
      const l = Math.hypot(m.x - px, m.y - py) || 1;
      if (l < sp.radius + 30) { vx += ((m.x - px) / l) * 3; vy += ((m.y - py) / l) * 3; if (l < sp.radius && sp.damage >= 12) b |= Btn.Move; }
    }
    for (const f of foes) {
      const z = rushLane(f); if (!z) continue;
      const t = Math.max(0, Math.min(z.length, (m.x - z.x) * Math.cos(z.a) + (m.y - z.y) * Math.sin(z.a))), px = z.x + Math.cos(z.a) * t, py = z.y + Math.sin(z.a) * t, l = Math.hypot(m.x - px, m.y - py) || 1;
      if (l < z.radius + 34) { vx += ((m.x - px) / l) * 4; vy += ((m.y - py) / l) * 4; }
    }
    for (const p of s.proj) if (p.o === 2 && p.t > this.lag / 2) { const l = Math.hypot(m.x - p.x, m.y - p.y); if (l < 130 && (m.x - p.x) * p.vx + (m.y - p.y) * p.vy > 0) { const side = Math.sign((m.x - p.x) * p.vy - (m.y - p.y) * p.vx) || 1, v = Math.hypot(p.vx, p.vy); vx += (p.vy / v) * side * 1.6; vy -= (p.vx / v) * side * 1.6; } }
    if (s.tick % 4 === 0 || !foe || blind) { const l = Math.hypot(vx, vy); this.bits = l > 0.3 ? dirBits(vx / l, vy / l) : 0; }
    return { b: b | this.bits, a, d };
  }
}
export interface Run { s: MatchState; deaths: { room: string; at: number }[]; seconds: number; hpAt: Record<string, number>; lost: Record<string, number>; stuck: boolean }
/** Joga até o fim, voltando da fogueira a cada morte. */
export function playThrough(seed: number, opts: { dungeon?: DungeonId; lag?: number; miss?: number; boons?: Record<string, number>; maxDeaths?: number; minutes?: number } = {}): Run {
  let pilot = new Autopilot(opts.lag, opts.miss, seed); const deaths: Run['deaths'] = [], hpAt: Record<string, number> = {}, lost: Record<string, number> = {};
  const dungeon = opts.dungeon ?? 'cripta';
  let s = createDungeon({ dungeon, seed, boons: opts.boons ?? {} }), ticks = 0;
  const def = dungeonOf(s.story!);
  while (ticks++ < (opts.minutes ?? 25) * 1800) {
    const ev = step(s, [pilot.input(s), { b: 0, a: 0, d: 0 }]);
    for (const e of ev) if (e.k === 'hit') { const id = def.rooms[s.story!.at]?.id ?? 'fora'; lost[id] = Math.round((lost[id] ?? 0) + e.dmg); }
    for (const e of ev) if (e.k === 'story' && e.e === 'clear') hpAt[def.rooms[e.v]!.id] = Math.round(s.mages[0].hp);
    if (s.story!.over === 'vitoria') return { s, deaths, seconds: ticks / 30, hpAt, lost, stuck: false };
    if (s.story!.over === 'morte') {
      deaths.push({ room: def.rooms[Math.max(0, s.story!.at)]!.id, at: Math.round(ticks / 30) });
      if (deaths.length > (opts.maxDeaths ?? 12)) return { s, deaths, seconds: ticks / 30, hpAt, lost, stuck: false };
      pilot = new Autopilot(opts.lag, opts.miss, seed + deaths.length * 101);
      s = createDungeon({ dungeon, seed: seed + deaths.length * 101, boons: opts.boons ?? {}, save: s.story!.save });
    }
  }
  return { s, deaths, seconds: ticks / 30, hpAt, lost, stuck: true };
}
