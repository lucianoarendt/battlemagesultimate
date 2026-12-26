import { Btn, type DungeonId, FOES, MAPS, type Input, type MatchState, SOLIDS, STORY_ALTAR, aground, TILE, StoryBtn, TANK_R, createDungeon, dungeonOf, hazardLevel, iron, plating, rushLane, radToAim, spec, steer, step, ZONES, secs } from '../src/index.ts';

type P = { x: number; y: number };
const ROBERSON = 1;
/** Células por onde dá para andar agora. Com Passo Sombrio, o abismo conta como passagem. */
function flow(s: MatchState, to: P, dream = false): Int32Array {
  const map = MAPS[s.map], d = new Int32Array(map.cols * map.rows).fill(-1), shut = new Set<number>();
  map.objects.forEach((o, i) => { if ((o.k === 'door' || o.k === 'pillar' || o.k === 'barrel' || o.k === 'crystal' || o.k === 'gap' || o.k === 'cage' || o.k === 'hearth' || o.k === 'tank') && s.obj[i]!.hp > 0) shut.add(Math.floor(o.y / TILE) * map.cols + Math.floor(o.x / TILE)); });
  if (!dream) map.objects.forEach((o, i) => { const hp = s.obj[i]!.hp; if ((o.k === 'rime' || o.k === 'column' || o.k === 'mirror') ? hp > 0 : (o.k === 'sheet' || o.k === 'rotten' || o.k === 'water') && hp <= 0) shut.add(Math.floor(o.y / TILE) * map.cols + Math.floor(o.x / TILE)); });
  const start = Math.floor(to.y / TILE) * map.cols + Math.floor(to.x / TILE), list = [start]; d[start] = 0;
  for (let h = 0; h < list.length; h++) {
    const at = list[h]!, c = at % map.cols, r = Math.floor(at / map.cols);
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const n = (r + dr) * map.cols + c + dc, ch = map.grid[r + dr]?.[c + dc] ?? '#', solid = SOLIDS[ch];
      if (ch === 'L' || ch === '-') continue;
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
    if (here?.plates) return map.objects.filter((o) => o.k === 'plate' && o.y > here.rect[1] * TILE && o.y < (here.rect[1] + here.rect[3]) * TILE).sort((a, b) => a.x - b.x)[1]!;
    const seen = (o: P): number => def.rooms.findIndex((r) => o.x > r.rect[0] * TILE && o.x < (r.rect[0] + r.rect[2]) * TILE && o.y > r.rect[1] * TILE && o.y < (r.rect[1] + r.rect[3]) * TILE);
    for (const [i, o] of map.objects.entries()) {
      const room = st.rooms[seen(o)], ob = s.obj[i]!;
      if (o.k === 'altar' && room === 1 && ob.v < STORY_ALTAR) return o;
      if (room === 2 && ((o.k === 'fire' && ob.v === 0) || (o.k === 'rune' && ob.hp > 0 && me.hp < 60) || (o.k === 'letter' && ob.hp > 0))) return o;
    }
    const k = st.rooms.findIndex((r) => r !== 2), [a, b, w, h] = def.rooms[k]!.rect;
    const spot = def.rooms[k]!.relic?.at; if (def.burns && spot) return { x: (spot[0] + 0.5) * TILE, y: (spot[1] + 0.5) * TILE };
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
      return m.cast ? null : lead(FOES[foe.s]!.ship && foe.e!.phase < 3 ? 1 : 0);
    }
    if (st.offer) return null;
    if (st.at >= 0) return lead(0);
    const to = this.next(s), f = flow(s, to), cell = (p: P): number => Math.floor(p.y / TILE) * MAPS[s.map].cols + Math.floor(p.x / TILE);
    if (f[cell(m)]! >= 0) return null;
    const swap = lead(ROBERSON); if (swap) return swap;
    if (dungeonOf(st).chapter === 4) return this.thaw(s, to) ?? null;
    const bud = MAPS[s.map].objects.filter((o, i) => o.k === 'sprout' && s.obj[i]!.hp > 0).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
    if (!bud) return null;
    if (Math.hypot(bud.x - m.x, bud.y - m.y) < (dungeonOf(st).burns ? 150 : 300) && this.sees(s, bud) && MAPS[s.map].grid[Math.floor(m.y / TILE)]?.[Math.floor(m.x / TILE)] !== 'v') return { b: Btn.Skill1, ...at(bud) };
    this.bud = bud; return null;
  }
  /** O que barra o caminho nas Ruínas: gelo sujo pede a Ignara, água pede a Nívea. Mira no primeiro obstáculo da rota. */
  private thaw(s: MatchState, to: P): Input | null {
    const m = s.mages[s.story!.lead], map = MAPS[s.map], f = flow(s, to, true); let c = Math.floor(m.x / TILE), r = Math.floor(m.y / TILE);
    for (let n = 0; n < 60; n++) {
      let best = f[r * map.cols + c]!; let nc = c, nr = r;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const v = f[(r + dr) * map.cols + c + dc] ?? -1; if (v >= 0 && v < best) { best = v; nc = c + dc; nr = r + dr; } }
      if (nc === c && nr === r) return null;
      c = nc; r = nr;
      const o = map.objects.findIndex((q, i) => Math.floor(q.x / TILE) === c && Math.floor(q.y / TILE) === r && (q.k === 'rime' ? s.obj[i]!.hp > 0 : q.k === 'water' && s.obj[i]!.hp <= 0)); if (o < 0) continue;
      const q = map.objects[o]!, d = Math.hypot(q.x - m.x, q.y - m.y);
      if (d < 200 && this.sees(s, q)) return { b: s.tick % 12 < 8 ? Btn.Basic : 0, a: radToAim(Math.atan2(q.y - m.y, q.x - m.x)), d };
      this.bud = q; this.dream = true; return null;
    }
    return null;
  }
  private dream = false;
  /** O navio: ergue colunas com a Nívea e fica atrás de uma; sem o Necromante, chega perto e congela a água em volta do casco. */
  private lake(s: MatchState, foe: MatchState['sums'][number] | undefined): { shoot?: P; go?: P; nova?: boolean } | null {
    if (!foe || !FOES[foe.s]!.ship || foe.e!.phase > 2 || aground(foe)) return null;
    const st = s.story!, m = s.mages[st.lead], map = MAPS[s.map], dd = Math.hypot(foe.x - m.x, foe.y - m.y);
    if (foe.e!.phase === 2) return (foe.e!.cool ?? 0) <= 0 && m.cd[1]! <= 0 ? { go: foe, nova: dd < 125 } : null;
    const cols = map.objects.map((o, i) => ({ o, up: s.obj[i]!.hp > 0 })).filter((x) => x.o.k === 'column' && Math.hypot(x.o.x - foe.x, x.o.y - foe.y) > 120).sort((a, b) => Math.hypot(a.o.x - m.x, a.o.y - m.y) - Math.hypot(b.o.x - m.x, b.o.y - m.y)), near = cols[0]; if (!near) return null;
    const l = Math.hypot(near.o.x - foe.x, near.o.y - foe.y), go = { x: near.o.x + ((near.o.x - foe.x) / l) * 58, y: near.o.y + ((near.o.y - foe.y) / l) * 58 };
    return near.up || Math.hypot(near.o.x - m.x, near.o.y - m.y) > 260 ? { go } : { go, shoot: near.o };
  }
  private bud: P | null = null;
  /** Ferro: com ele em brasa e um tonel por perto, atira no tonel; frio, deixa a Ignara esquentar e atrai para a água. */
  private smith(s: MatchState, foe: MatchState['sums'][number] | undefined): { shoot?: P; go?: P } | null {
    const st = s.story!, m = s.mages[st.lead], map = MAPS[s.map], live = (k: string): P[] => map.objects.filter((o, i) => o.k === k && (k === 'hearth' ? s.obj[i]!.v === 0 : s.obj[i]!.hp > 0));
    if (st.ember) { const near = live('hearth').sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0]; return { go: st.ember.carry ? st.ember : near ?? st.ember }; }
    if (!foe || !iron(foe)) return null;
    const boss = FOES[foe.s]!.boss, tanks = live('tank').sort((a, b) => Math.hypot(a.x - foe.x, a.y - foe.y) - Math.hypot(b.x - foe.x, b.y - foe.y)), t = tanks[0]; if (!t) return null;
    const d = Math.hypot(t.x - foe.x, t.y - foe.y);
    if (iron(foe) === 'hot' && d < TANK_R + FOES[foe.s]!.radius - 10 && this.sees(s, t) && (!boss || foe.e!.phase < 3)) return { shoot: t };
    if (!boss || foe.e!.phase > 1) return null;
    const l = Math.hypot(t.x - foe.x, t.y - foe.y) || 1; return { go: { x: t.x + ((t.x - foe.x) / l) * 90, y: t.y + ((t.y - foe.y) / l) * 90 } };
  }

  input(s: MatchState): Input {
    const m = s.mages[s.story!.lead], map = MAPS[s.map];
    const foes = s.sums.filter((f) => f.e && f.e.rise <= 0).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y)), foe = foes[0];
    this.bud = null; this.dream = false;
    const trick = this.puzzle(s, foe); if (trick) return trick;
    let b = 0, a = m.aim, d = 200, vx = 0, vy = 0;
    if (!foe && s.story!.at >= 0 && dungeonOf(s.story!).rooms[s.story!.at]!.plates) b |= Btn.Skill1;
    const lake = this.lake(s, foe), forge = lake ?? this.smith(s, foe);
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
    if (forge?.go) { const l = Math.hypot(forge.go.x - m.x, forge.go.y - m.y) || 1; if (l > 14) { const w = s.story!.ember ? 1.7 : 0.9; vx = vx * 0.4 + ((forge.go.x - m.x) / l) * w; vy = vy * 0.4 + ((forge.go.y - m.y) / l) * w; } }
    if (forge?.shoot) { a = radToAim(Math.atan2(forge.shoot.y - m.y, forge.shoot.x - m.x)); b = (b & ~(Btn.Skill1 | Btn.Skill2)) | Btn.Basic; }
    if (lake?.nova) b |= Btn.Skill1; else if (lake) b &= ~Btn.Skill1;
    const blind = !!foe && !this.sees(s, foe);
    if (!foe || blind) {
      vx = 0; vy = 0;
      const to = foe ?? this.bud ?? this.next(s), key = `${Math.round(to.x)},${Math.round(to.y)},${s.story!.rooms.join('')}${s.story!.lead}`;
      if (key !== this.goal || s.tick % 60 === 0) { this.field = flow(s, to, this.dream); this.goal = key; }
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
    if (foe || map.grid[Math.floor(m.y / TILE)]?.[Math.floor(m.x / TILE)] !== '^') [vx, vy] = steer(map, s.ft, m.x, m.y, vx, vy);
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
