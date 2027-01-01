import { Btn, LAWN, WHEEL_R, ahead, grilleOpen, weight, type DungeonId, FOES, MAPS, type Input, type MatchState, type SimEvent, type StorySave, SOLIDS, STORY_ALTAR, aground, TILE, StoryBtn, TANK_R, createDungeon, dungeonOf, hazardLevel, PROJECTILES, bending, iron, lidded, plating, rushLane, radToAim, spec, steer, step, overloaded, ZONES, secs } from '../src/index.ts';
import { segDist2 } from '../src/math.ts';

type P = { x: number; y: number };
const ROBERSON = 1;
/** Células por onde dá para andar agora. Com Passo Sombrio, o abismo conta como passagem. */
function flow(s: MatchState, to: P, dream = false): Int32Array {
  const map = MAPS[s.map], d = new Int32Array(map.cols * map.rows).fill(-1), shut = new Set<number>();
  map.objects.forEach((o, i) => { if ((o.k === 'door' || o.k === 'pillar' || o.k === 'barrel' || o.k === 'crystal' || o.k === 'gap' || o.k === 'grate' || o.k === 'gear' || o.k === 'cage' || o.k === 'hearth' || o.k === 'tank' || o.k === 'flask' || o.k === 'hedge') && s.obj[i]!.hp > 0) shut.add(Math.floor(o.y / TILE) * map.cols + Math.floor(o.x / TILE)); });
  map.objects.forEach((o) => { if (o.k === 'source' || o.k === 'relay' || o.k === 'urn' || o.k === 'valve' || o.k === 'keeper' || o.k === 'booth') shut.add(Math.floor(o.y / TILE) * map.cols + Math.floor(o.x / TILE)); });
  if (!dream) map.objects.forEach((o, i) => { const hp = s.obj[i]!.hp; if ((o.k === 'rime' || o.k === 'column' || o.k === 'mirror') ? hp > 0 : (o.k === 'sheet' || o.k === 'rotten' || o.k === 'water') && hp <= 0) shut.add(Math.floor(o.y / TILE) * map.cols + Math.floor(o.x / TILE)); });
  const start = Math.floor(to.y / TILE) * map.cols + Math.floor(to.x / TILE), list = [start]; d[start] = 0;
  for (let h = 0; h < list.length; h++) {
    const at = list[h]!, c = at % map.cols, r = Math.floor(at / map.cols);
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const n = (r + dr) * map.cols + c + dc, ch = map.grid[r + dr]?.[c + dc] ?? '#', solid = SOLIDS[ch];
      if ((ch === 'L' || ch === '-') && s.story!.lead !== ROBERSON) continue; // na barca, a lava é caminho
      if (d[n] !== -1 || shut.has(n) || (solid && !(solid.deep ? s.story!.lead === ROBERSON && (s.story!.at < 0 || (!!s.story!.lawn?.up && s.mages[1].kind === 'roberson')) : solid.low && s.story!.known.includes(3)))) continue;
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
    if (s.story!.lawn) for (const [i, o] of MAPS[s.map].objects.entries()) if (o.k === 'hedge' && s.obj[i]!.hp > 0 && segDist2(o.x, o.y, m.x, m.y, to.x, to.y) < 22 ** 2) return false;
    for (const o of MAPS[s.map].objects) if (o.k === 'source' && segDist2(o.x, o.y, m.x, m.y, to.x, to.y) < 24 ** 2) return false;
    return true;
  }

  /** Nada sólido no caminho: nem parede, nem pedra e, para quem anda, nem abismo. */
  private clear(s: MatchState, to: P, walk: boolean): boolean {
    const m = s.mages[s.story!.lead], n = Math.ceil(Math.hypot(to.x - m.x, to.y - m.y) / 12);
    for (let i = 1; i < n; i++) { const o = SOLIDS[MAPS[s.map].grid[Math.floor((m.y + ((to.y - m.y) * i) / n) / TILE)]?.[Math.floor((m.x + ((to.x - m.x) * i) / n) / TILE)] ?? '#']; if (o && (walk || !(o.low || o.deep))) return false; }
    return this.sees(s, to);
  }

  /** Próximo lugar para ir quando não há inimigos. */
  private next(s: MatchState): P {
    const me = s.mages[s.story!.lead];
    const st = s.story!, def = dungeonOf(st), map = MAPS[s.map];
    if (st.offer) return st.offer[(s.rng >>> 0) % st.offer.length]!;
    const here = st.at >= 0 ? dungeonOf(st).rooms[st.at]! : null;
    if (here?.plates && !here.keeper) return map.objects.filter((o) => o.k === 'plate' && o.y > here.rect[1] * TILE && o.y < (here.rect[1] + here.rect[3]) * TILE).sort((a, b) => a.x - b.x)[1]!;
    const seen = (o: P): number => def.rooms.findIndex((r) => o.x > r.rect[0] * TILE && o.x < (r.rect[0] + r.rect[2]) * TILE && o.y > r.rect[1] * TILE && o.y < (r.rect[1] + r.rect[3]) * TILE);
    for (const [i, o] of map.objects.entries()) {
      const room = st.rooms[seen(o)], ob = s.obj[i]!;
      if (o.k === 'altar' && room === 1 && ob.v < STORY_ALTAR) return o;
      if (room === 2 && ((o.k === 'fire' && ob.v === 0) || (o.k === 'rune' && ob.hp > 0 && me.hp < 60) || (o.k === 'letter' && ob.hp > 0 && def.rooms[seen(o)]!.paper !== 'placa'))) return o;
    }
    const k = st.rooms.findIndex((r, i) => r !== 2 && !(st.lawn && def.rooms[i]!.id === this.skip)), [a, b, w, h] = def.rooms[k]!.rect;
    const spot = def.rooms[k]!.relic?.at; if (def.burns && spot) return { x: (spot[0] + 0.5) * TILE, y: (spot[1] + 0.5) * TILE };
    return { x: (a + w / 2) * TILE, y: (b + h / 2) * TILE + 20 };
  }

  /** Passagens que pedem o outro mago, e a couraça do chefe. */
  private puzzle(s: MatchState, foe: MatchState['sums'][number] | undefined): Input | null {
    const st = s.story!, m = s.mages[st.lead], mate = s.mages[st.lead === 0 ? 1 : 0];
    if (st.lawn) return this.lawn(s, foe);
    if (dungeonOf(st).chapter === 7) return this.park(s, foe);
    if (!st.duo || st.away) return null;
    if (dungeonOf(st).chapter === 6) return this.siren(s, foe);
    const lead = (want: 0 | 1): Input | null => (st.lead === want || mate.dead || mate.ghost ? null : { b: s.tick % 2 ? StoryBtn.Swap : 0, a: m.aim, d: 100 });
    const at = (to: P): Pick<Input, 'a' | 'd'> => ({ a: radToAim(Math.atan2(to.y - m.y, to.x - m.x)), d: Math.hypot(to.x - m.x, to.y - m.y) });
    if (foe) {
      const p = plating(foe), ready = s.mages[ROBERSON].cd[1]! <= 0 && !s.mages[ROBERSON].dead;
      if (p === 'shut' && ready && foe.e!.inv <= 0) return lead(ROBERSON) ?? (Math.hypot(foe.x - m.x, foe.y - m.y) < 320 ? { b: Btn.Skill1, ...at(foe) } : null);
      if (FOES[foe.s]!.dynamo) return this.dynamo(s, foe, (w) => (m.cast ? null : lead(w)));
      return m.cast ? null : lead(FOES[foe.s]!.ship && foe.e!.phase < 3 ? 1 : 0);
    }
    if (st.offer && dungeonOf(st).chapter < 5) return null;
    if (st.at >= 0 && !st.offer && dungeonOf(st).rooms[st.at]!.relays) return this.wire(s, lead);
    if (st.at >= 0 && !st.offer) return lead(0);
    const to = this.next(s), f = flow(s, to), cell = (p: P): number => Math.floor(p.y / TILE) * MAPS[s.map].cols + Math.floor(p.x / TILE);
    if (f[cell(m)]! >= 0) return null;
    const swap = lead(ROBERSON); if (swap) return swap;
    if (dungeonOf(st).chapter >= 4) return this.thaw(s, to) ?? null;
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
  /** Relés: com as placas pesadas (ou sem placas), o Voltaire atira no relé apagado mais perto. */
  private wire(s: MatchState, lead: (want: 0 | 1) => Input | null): Input | null {
    const st = s.story!, map = MAPS[s.map], room = dungeonOf(st).rooms[st.at]!, [a, b, w, h] = room.rect;
    const here = (k: string): number[] => map.objects.flatMap((o, i) => (o.k === k && o.x > a * TILE && o.x < (a + w) * TILE && o.y > b * TILE && o.y < (b + h) * TILE ? [i] : []));
    if (room.plates && here('plate').some((i) => !s.obj[i]!.v)) { this.goto = { x: (a + w / 2) * TILE, y: (b + h / 2) * TILE + 40 }; return lead(0); }
    const m = s.mages[st.lead], i = here('relay').filter((k) => s.obj[k]!.v <= 0).sort((p, q) => Math.hypot(map.objects[p]!.x - m.x, map.objects[p]!.y - m.y) - Math.hypot(map.objects[q]!.x - m.x, map.objects[q]!.y - m.y))[0];
    return i === undefined ? null : lead(1) ?? this.shoot(s, map.objects[i]!, 330);
  }
  /** O Relógio: segura a alavanca e deixa o eco segurar por ele, reergue a ponte, prende a roldana e freia a engrenagem. */
  private siren(s: MatchState, foe: MatchState['sums'][number] | undefined): Input | null {
    const st = s.story!, map = MAPS[s.map], t = st.turn, m = s.mages[st.lead], mate = s.mages[st.lead === 0 ? 1 : 0], r = st.at >= 0 ? dungeonOf(st).rooms[st.at]! : null;
    const lead = (want: 0 | 1): Input | null => (st.lead === want || mate.dead || mate.ghost || m.cast ? null : { b: s.tick % 2 ? StoryBtn.Swap : 0, a: m.aim, d: 100 });
    const at = (to: P): Pick<Input, 'a' | 'd'> => ({ a: radToAim(Math.atan2(to.y - m.y, to.x - m.x)), d: Math.hypot(to.x - m.x, to.y - m.y) }), far = (to: P): number => Math.hypot(to.x - m.x, to.y - m.y);
    if (!r || !t) return lead(0);
    const [a, b, w, h] = r.rect, all = (k: string): number[] => map.objects.flatMap((o, i) => (o.k === k && o.x > a * TILE && o.x < (a + w) * TILE && o.y > b * TILE && o.y < (b + h) * TILE ? [i] : [])), mid = (q: readonly number[]): P => ({ x: (q[0]! + q[2]! / 2) * TILE, y: (q[1]! + q[3]! / 2) * TILE });
    if (st.clock?.exit) { const left = all('lever').filter((i) => !s.obj[i]!.v), done = all('lever').find((i) => s.obj[i]!.v); this.goto = left[0] === undefined ? null : map.objects[left[0]]!; return done === undefined ? null : lead(s.obj[done]!.v === 1 ? 1 : 0); }
    if (foe) return lead(0);
    if (st.offer || t.off) return lead(0);
    const won = st.wave >= r.waves.length, lever = all('lever')[0], stump = all('stump')[0], pulley = all('pulley')[0], gears = all('gear');
    if (won && lever !== undefined && r.reach) { this.goto = t.kept.includes(lever) ? mid(r.reach) : map.objects[lever]!; return lead(0); }
    if (stump !== undefined && r.arena && (st.wave === 0 || m.y > map.objects[stump]!.y - 5.2 * TILE)) {
      if (s.obj[stump]!.v) { this.goto = mid(r.arena); return null; }
      const swap = lead(1); if (swap) return swap; const o = map.objects[stump]!; if (far(o) < 60) return { b: s.tick % 6 < 3 ? Btn.Move : 0, ...at(o) }; this.goto = o; return null;
    }
    if (won && pulley !== undefined && r.reach) {
      if (s.obj[pulley]!.v) { this.goto = mid(r.reach); return null; }
      const swap = lead(1); if (swap) return swap; const o = map.objects[pulley]!; if (far(o) > 180) { this.goto = o; return null; }
      return { b: t.len - t.t < secs(2.5) && s.tick % 6 < 3 ? Btn.Skill2 : 0, ...at(o) };
    }
    if (won && gears.length) {
      const g = map.objects[gears[Math.floor(gears.length / 2)]!]!, near = { x: g.x, y: g.y + 100 }; if (far(near) > 40) { this.goto = near; return null; }
      if (st.lead === 1 && s.mages[1].cd[2]! <= 0) return { b: s.tick % 6 < 3 ? Btn.Skill2 : 0, ...at(g) };
      return lead(s.mages[1].cd[2]! <= 0 ? 1 : 0) ?? { b: s.tick % 6 < 3 ? Btn.Skill1 : 0, ...at(g) };
    }
    return lead(0);
  }
  /** O Parque: quebra o frasco quando há dois ou mais em volta dele, e resolve o guarda da porta. */
  private park(s: MatchState, foe: MatchState['sums'][number] | undefined): Input | null {
    const st = s.story!, map = MAPS[s.map], m = s.mages[st.lead], mate = s.mages[st.lead === 0 ? 1 : 0], r = st.at >= 0 ? dungeonOf(st).rooms[st.at]! : null;
    const lead = (want: 0 | 1): Input | null => (!st.duo || st.lead === want || mate.dead || mate.ghost || m.cast ? null : { b: s.tick % 2 ? StoryBtn.Swap : 0, a: m.aim, d: 100 });
    if (!r) return lead(0);
    const [a, b, w, h] = r.rect, all = (k: string): number[] => map.objects.flatMap((o, i) => (o.k === k && o.x > a * TILE && o.x < (a + w) * TILE && o.y > b * TILE && o.y < (b + h) * TILE ? [i] : []));
    if (st.hug && foe) {
      const h = st.hug, bear = s.sums.find((f) => FOES[f.s]?.hugs); if (!bear) return null;
      const aim = (o: P): Pick<Input, 'a' | 'd'> => ({ a: radToAim(Math.atan2(o.y - m.y, o.x - m.x)), d: Math.hypot(o.x - m.x, o.y - m.y) });
      if (h.part === 3) return { b: dirBits((bear.x - m.x) / 100, (bear.y - m.y) / 100), ...aim(bear) };
      if (bending(s)) { const swap = lead(1); if (swap) return swap; if (st.lead === 1) return { b: (s.tick % 8 < 4 ? Btn.Skill1 : 0) | (Math.hypot(bear.x - m.x, bear.y - m.y) > 230 ? Btn.Up : 0), ...aim(bear) }; }
      return lead(0);
    }
    if (foe) {
      const jar = all('flask').map((i) => ({ o: map.objects[i]!, up: s.obj[i]!.hp > 0 })).find(({ o, up }) => up && Math.hypot(o.x - m.x, o.y - m.y) > 125 && s.sums.filter((f) => f.e && Math.hypot(f.x - o.x, f.y - o.y) < 90).length > 1);
      return jar ? this.shoot(s, jar.o, 330) ?? lead(0) : lead(0);
    }
    const beside = (o: P): P => ({ x: o.x, y: o.y + (o.y > (b + h / 2) * TILE ? -90 : 70) });
    if (st.door) {
      const k = all('keeper')[0]!, v = s.obj[k]!.v;
      if (v === 2) { const o = map.objects[k]!, swap = lead(1); if (swap) return swap; const near = this.shoot(s, o, 200); if (!near) { this.goto = beside(o); return null; } return { ...near, b: s.tick % 8 < 4 ? Btn.Skill1 : 0 }; }
      if (r.keeper === 'valve') { const o = map.objects[all('valve')[0]!]!, hit = lead(0) ?? this.shoot(s, o, 300); if (!hit) this.goto = beside(o); return hit; }
      this.goto = map.objects[all('plate')[0]!]!; return lead(0);
    }
    if (!st.offer && st.wave === 0 && r.arena) this.goto = { x: (r.arena[0] + r.arena[2] / 2) * TILE, y: (r.arena[1] + r.arena[3] / 2 + 0.6) * TILE };
    return lead(0);
  }
  /** O Gramado: por qual das duas salas não passar; se vai atrás dos postos; e quanto fica num encaixe, em segundos. */
  skip = 'ensaio'; posts = true; stays = 6;
  private hold: P | null = null; private save = false; private total = 0; private since = 0; private seen: number[] = []; private side = 1; private shot = 0;
  private lawn(s: MatchState, foe: MatchState['sums'][number] | undefined): Input | null {
    const st = s.story!, l = st.lawn!, map = MAPS[s.map], m = s.mages[st.lead], mate = s.mages[st.lead === 0 ? 1 : 0], r = st.at >= 0 ? dungeonOf(st).rooms[st.at]! : null;
    const far = (o: P): number => Math.hypot(o.x - m.x, o.y - m.y), at = (o: P): Pick<Input, 'a' | 'd'> => ({ a: radToAim(Math.atan2(o.y - m.y, o.x - m.x)), d: far(o) }), go = (o: P): Input => ({ b: far(o) < 6 ? 0 : dirBits((o.x - m.x) / far(o), (o.y - m.y) / far(o)), ...at(o) });
    const lead = (want: 0 | 1): Input | null => (!st.duo || st.lead === want || mate.dead || mate.ghost || m.cast ? null : { b: s.tick % 2 ? StoryBtn.Swap : 0, a: m.aim, d: 100 });
    if (l.stage === 'roda') return l.ring!.parts.some((p) => p.seen) ? { b: Btn.Right, a: 0, d: 9 } : go(l.ring!.parts[2]!);
    if (l.stage === 'duelo') return this.duel(s);
    if (l.stage === 'mais') return far(s.mages[1]) > 40 ? go(s.mages[1]) : { b: 0, a: 0, d: 0 };
    if (l.stage === 'volta') return far(s.mages[1]) > 48 ? go(s.mages[1]) : go(ahead(m));
    if (l.stage === 'metade') return { b: 0, a: 0, d: 0 };
    if (l.stage === 'encaixes' && l.baron) {
      const b = l.baron; if (b.mode === 'espera') { this.hold = LAWN.trims; return null; }
      this.save = !grilleOpen(b) && m.mana < 170; if (!this.posts) return null;
      if (b.mode === 'aviso' || b.mode === 'anda' || (b.mode === 'preso' && b.t < secs(this.stays))) this.hold = LAWN.sockets[b.to]!;
      else if (b.mode === 'engata') this.hold = LAWN.center;
      if (grilleOpen(b)) this.hold ??= LAWN.center;
      return null;
    }
    if (!r) { if (!l.latch && st.rooms.at(-2) === 2) { const d = dungeonOf(st).doors.find((x) => x.latch)!.cells[1]!; this.goto = { x: (d[0] + 0.5) * TILE, y: (d[1] + 0.5) * TILE }; } return lead(0); }
    if (foe) {
      // Quinze segundos sem ferir ninguém: anda um pouco ao acaso, como faria qualquer pessoa.
      const all = s.sums.reduce((n, f) => n + (f.e ? f.hp : 0), 0); if (all !== this.total) { this.total = all; this.since = s.tick; }
      const idle = s.tick - this.since; if (idle > secs(15) && idle % secs(4) < secs(1.5)) { const a = (Math.floor(idle / secs(4)) + this.beat) * 2.4; return { b: dirBits(Math.cos(a), Math.sin(a)) | (idle % 20 < 10 ? Btn.Basic : 0), ...at(foe) }; }
      const free = this.posts && r.steam?.map((p) => ({ x: (p.wheel[0] + 0.5) * TILE, y: (p.wheel[1] + 0.5) * TILE })).filter((w) => !(weight(s, w) & 1) || far(w) < WHEEL_R).sort((a, b) => far(a) - far(b))[0];
      const pest = s.sums.some((f) => f.e && ((FOES[f.s]!.prunes && Math.hypot(f.x - m.x, f.y - m.y) < 130) || f.e.stool));
      if (free && !pest && s.sums.some((f) => f.e && FOES[f.s]!.mans)) this.hold = free;
      return lead(0);
    }
    if (st.offer || !l.up) return lead(0);
    const [a, b, w, h] = r.rect, one = (k: string): number => map.objects.findIndex((o) => o.k === k && o.x > a * TILE && o.x < (a + w) * TILE && o.y > b * TILE && o.y < (b + h) * TILE), swap = lead(1); if (swap) return swap; if (st.lead !== 1) return null;
    const post = map.objects[one('post')]!; this.goto = post;
    if (!l.way) {
      const booth = one('booth'), bell = one('relay'), stump = one('stump');
      if (booth >= 0) { const o = map.objects[booth]!, near = this.shoot(s, o, 200); return near ? { ...near, b: s.tick % 8 < 4 ? Btn.Skill1 : 0 } : null; }
      if (bell >= 0) return this.shoot(s, map.objects[bell]!, 300);
      if (stump >= 0) { const o = map.objects[stump]!; if (far(o) < 60) return { b: s.tick % 6 < 3 ? Btn.Move : 0, ...at(o) }; this.goto = o; return null; }
    }
    const f = flow(s, post), here = Math.floor(m.y / TILE) * map.cols + Math.floor(m.x / TILE); return f[here]! >= 0 ? null : this.thaw(s, post);
  }
  /** O duelo, por uma pessoa: vê tudo com atraso, erra um pouco e atira quando dá. */
  private duel(s: MatchState): Input {
    const me = s.mages[0], foe = s.mages[1], k = this.seen; k.push(foe.x, foe.y, foe.vx, foe.vy); if (k.length > this.lag * 4) k.splice(0, k.length - this.lag * 4);
    const [fx, fy, fvx, fvy] = k as [number, number, number, number], d = Math.hypot(fx - me.x, fy - me.y) || 1, [gx, gy, gw, gh] = LAWN.green, r = (n: number): number => { const v = Math.sin((s.tick + this.beat) * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
    if (s.tick % 6 === 0 || s.proj.some((p) => p.o === 1 && p.t === this.lag)) {
      if (r(1) < 0.09) this.side *= -1; let best = -Infinity;
      for (let i = 0; i < 9; i++) {
        const a = (i * Math.PI) / 4, x = i === 8 ? 0 : Math.cos(a), y = i === 8 ? 0 : Math.sin(a), px = me.x + x * 56, py = me.y + y * 56; let v = r(i + 3) * 0.3;
        if (px < gx + 24 || py < gy + 24 || px > gx + gw - 24 || py > gy + gh - 24) v -= 2.5;
        v -= Math.abs(Math.hypot(px - fx, py - fy) - 235) / 70; v += ((-(fy - me.y) * x + (fx - me.x) * y) / d) * this.side * 0.7;
        for (const p of s.proj) { if (p.o === 0 || p.t < this.lag) continue; const t = ((me.x - p.x) * p.vx + (me.y - p.y) * p.vy) / (p.vx ** 2 + p.vy ** 2); if (t > 0 && t < 0.9 && (px - p.x - p.vx * t) ** 2 + (py - 8 - p.y - p.vy * t) ** 2 < 32 ** 2) v -= 2.6; }
        if (v > best) { best = v; this.bits = dirBits(x, y); }
      }
    }
    const t = (d / spec(PROJECTILES, 'orbe_duelo').speed + 0.1) * 0.75, fire = s.tick >= this.shot && me.mana >= 60; if (fire) this.shot = s.tick + secs(0.55 + r(20) * 0.95);
    return { b: this.bits | (fire ? Btn.Basic : 0), a: radToAim(Math.atan2(fy + fvy * t - me.y, fx + fvx * t - me.x) + (r(21) - 0.5) * this.miss), d };
  }
  private goto: P | null = null;
  /** Mira num alvo parado; longe demais ou sem vista, anda até ele antes. */
  private shoot(s: MatchState, to: P, reach: number): Input | null {
    const m = s.mages[s.story!.lead], d = Math.hypot(to.x - m.x, to.y - m.y);
    if (d > reach || !this.clear(s, to, false)) { this.goto = { x: to.x, y: to.y + 125 }; return null; }
    const [vx, vy] = steer(MAPS[s.map], s.ft, m.x, m.y, 0, 0, s);
    return { b: (s.tick % 12 < 8 ? Btn.Basic : 0) | dirBits(vx, vy), a: radToAim(Math.atan2(to.y - m.y, to.x - m.x)), d };
  }
  /** O Dínamo: acende o relé com um, a urna com o outro, e bate enquanto ele está sobrecarregado. */
  private dynamo(s: MatchState, foe: MatchState['sums'][number], lead: (want: 0 | 1) => Input | null): Input | null {
    const map = MAPS[s.map], m = s.mages[s.story!.lead], e = foe.e!; this.lure = null;
    if (e.phase !== 1 || overloaded(foe) || (e.cool ?? 0) > 0 || e.inv > 0) return null;
    const dark = map.objects.map((o, i) => ({ o, i })).filter(({ o, i }) => (o.k === 'relay' || o.k === 'urn') && Math.floor(o.y / TILE) < 26 && s.obj[i]!.v <= 0).sort((a, b) => Math.hypot(a.o.x - m.x, a.o.y - m.y) - Math.hypot(b.o.x - m.x, b.o.y - m.y))[0]; if (!dark) return null;
    const swap = lead(dark.o.k === 'relay' ? 1 : 0); if (swap) return swap;
    this.lure = dark.o; return null;
  }
  private lure: P | null = null;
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
    const foes = s.sums.filter((f) => f.e && f.e.rise <= 0 && !FOES[f.s]!.tape && !lidded(f) && !s.story!.clock?.exit).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y)), foe = foes.find((f) => f.s === 'laco') ?? foes[0];
    this.bud = null; this.dream = false; this.goto = null; this.hold = null; this.save = false; this.lure = null;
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
    if (foe && FOES[foe.s]!.dynamo && foe.e!.phase === 1 && !overloaded(foe)) b &= ~(Btn.Basic | Btn.Skill1 | Btn.Skill2 | Btn.Ult);
    const lure = this.lure as P | null;
    if (lure) { const mid = { x: MAPS[s.map].w * 0.4375, y: 13 * TILE }, l = Math.hypot(lure.x - m.x, lure.y - m.y) || 1; const near = l < 400 ? mid : lure, k = Math.hypot(near.x - m.x, near.y - m.y) || 1; if (k > 90) { vx = vx * 0.3 + ((near.x - m.x) / k) * 0.9; vy = vy * 0.3 + ((near.y - m.y) / k) * 0.9; } if (l < 440) { a = radToAim(Math.atan2(lure.y - m.y, lure.x - m.x)); b = (b & ~(Btn.Skill1 | Btn.Skill2 | Btn.Ult)) | Btn.Basic; } }
    if (lake?.nova) b |= Btn.Skill1; else if (lake) b &= ~Btn.Skill1;
    const blind = !!foe && (!this.sees(s, foe) || (dungeonOf(s.story!).chapter === 5 && d > 200 && !FOES[foe.s]!.flies && !FOES[foe.s]!.boss && !this.clear(s, foe, true)));
    const hold = this.hold as P | null;
    if (!foe || blind || hold) {
      vx = 0; vy = 0;
      const to = hold ?? foe ?? this.goto ?? this.bud ?? this.next(s), key = `${Math.round(to.x)},${Math.round(to.y)},${s.story!.rooms.join('')}${s.story!.lead}`;
      if (key !== this.goal || s.tick % 60 === 0) { this.field = flow(s, to, this.dream); this.goal = key; }
      const f = this.field!, c = Math.floor(m.x / TILE), r = Math.floor(m.y / TILE);
      let best = Infinity, tc = c, tr = r;
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const v = f[(r + y) * map.cols + c + x] ?? -1; if (v < 0 || (x && y && ((f[r * map.cols + c + x] ?? -1) < 0 || (f[(r + y) * map.cols + c] ?? -1) < 0))) continue; if (v < best) { best = v; tc = c + x; tr = r + y; } }
      const gx = best === 0 ? to.x : (tc + 0.5) * TILE, gy = best === 0 ? to.y : (tr + 0.5) * TILE, l = Math.hypot(gx - m.x, gy - m.y);
      if (l > 4 && !(hold && s.story!.lawn?.baron && Math.hypot(to.x - m.x, to.y - m.y) < 34)) { vx = (gx - m.x) / l; vy = (gy - m.y) / l; }
      if (map.grid[tr]?.[tc] === ':') { b |= Btn.Move; a = radToAim(Math.atan2(gy - m.y, gx - m.x)); }
      if (hazardLevel(map, 'spikes', s.ft + 12) && map.grid[tr]?.[tc] === '^' && map.grid[r]?.[c] !== '^') { vx = 0; vy = 0; }
    }
    if (this.save as boolean) b &= ~(Btn.Basic | Btn.Skill1 | Btn.Skill2 | Btn.Ult); // guarda a mana para o peito aberto
    // Foge do que já está avisado há `lag` ticks.
    for (const z of s.zones) {
      const sp = spec(ZONES, z.s); if (z.o < 2 && z.o >= 0) continue;
      if (z.t < this.lag || z.t > secs(sp.delay + (sp.length || s.story!.lawn ? sp.duration : 0)) + 4 || sp.scene) continue;
      let px = z.x, py = z.y;
      if (sp.length) { const t = Math.max(0, Math.min(z.l ?? sp.length, (m.x - z.x) * Math.cos(z.a) + (m.y - z.y) * Math.sin(z.a))); px += Math.cos(z.a) * t; py += Math.sin(z.a) * t; }
      const l = Math.hypot(m.x - px, m.y - py) || 1;
      if (l < sp.radius + 30) { vx += ((m.x - px) / l) * 3; vy += ((m.y - py) / l) * 3; if (l < sp.radius && sp.damage >= 12 && !hold) b |= Btn.Move; }
    }
    for (const f of foes) {
      const z = rushLane(f); if (!z) continue;
      const t = Math.max(0, Math.min(z.length, (m.x - z.x) * Math.cos(z.a) + (m.y - z.y) * Math.sin(z.a))), px = z.x + Math.cos(z.a) * t, py = z.y + Math.sin(z.a) * t, l = Math.hypot(m.x - px, m.y - py) || 1;
      if (l < z.radius + 34) { vx += ((m.x - px) / l) * 4; vy += ((m.y - py) / l) * 4; }
    }
    for (const p of s.proj) if ((p.o === 2 || (s.story!.lawn && p.o >= 100)) && p.t > this.lag / 2) { const l = Math.hypot(m.x - p.x, m.y - p.y); if (l < 130 && (m.x - p.x) * p.vx + (m.y - p.y) * p.vy > 0) { const side = Math.sign((m.x - p.x) * p.vy - (m.y - p.y) * p.vx) || 1, v = Math.hypot(p.vx, p.vy); vx += (p.vy / v) * side * 1.6; vy -= (p.vx / v) * side * 1.6; } }
    if (foe || map.grid[Math.floor(m.y / TILE)]?.[Math.floor(m.x / TILE)] !== '^') [vx, vy] = steer(map, s.ft, m.x, m.y, vx, vy, s);
    if (s.tick % 4 === 0 || !foe || blind || hold) { const l = Math.hypot(vx, vy); this.bits = l > 0.3 ? dirBits(vx / l, vy / l) : 0; }
    return { b: b | this.bits, a, d };
  }
}
export interface Run { s: MatchState; deaths: { room: string; at: number }[]; seconds: number; hpAt: Record<string, number>; lost: Record<string, number>; stuck: boolean }
/** Joga até o fim, voltando da fogueira a cada morte. */
export function playThrough(seed: number, opts: { dungeon?: DungeonId; lag?: number; miss?: number; boons?: Record<string, number>; maxDeaths?: number; minutes?: number; save?: StorySave; /** Como joga o Gramado. */ lawn?: { skip?: string; posts?: boolean; stays?: number }; onTick?: (s: MatchState, ev: SimEvent[]) => void } = {}): Run {
  const fresh = (k: number): Autopilot => Object.assign(new Autopilot(opts.lag, opts.miss, k), opts.lawn ?? {}); let pilot = fresh(seed); const deaths: Run['deaths'] = [], hpAt: Record<string, number> = {}, lost: Record<string, number> = {};
  const dungeon = opts.dungeon ?? 'cripta';
  let s = createDungeon({ dungeon, seed, boons: opts.boons ?? {}, ...(opts.save ? { save: opts.save } : {}) }), ticks = 0;
  const def = dungeonOf(s.story!);
  while (ticks++ < (opts.minutes ?? 25) * 1800) {
    const ev = step(s, [pilot.input(s), { b: 0, a: 0, d: 0 }]); opts.onTick?.(s, ev);
    for (const e of ev) if (e.k === 'hit') { const id = def.rooms[s.story!.at]?.id ?? 'fora'; lost[id] = Math.round((lost[id] ?? 0) + e.dmg); }
    for (const e of ev) if (e.k === 'story' && e.e === 'clear') hpAt[def.rooms[e.v]!.id] = Math.round(s.mages[0].hp);
    if (s.story!.over === 'vitoria') return { s, deaths, seconds: ticks / 30, hpAt, lost, stuck: false };
    if (s.story!.over === 'morte') {
      deaths.push({ room: def.rooms[Math.max(0, s.story!.at)]!.id, at: Math.round(ticks / 30) });
      if (deaths.length > (opts.maxDeaths ?? 12)) return { s, deaths, seconds: ticks / 30, hpAt, lost, stuck: false };
      pilot = fresh(seed + deaths.length * 101);
      s = createDungeon({ dungeon, seed: seed + deaths.length * 101, boons: opts.boons ?? {}, save: s.story!.save });
    }
  }
  return { s, deaths, seconds: ticks / 30, hpAt, lost, stuck: true };
}
