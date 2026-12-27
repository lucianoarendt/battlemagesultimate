// Compara os sete ataques básicos com mira de gente: atraso de reação, erro de mira e um alvo que se esquiva.
//   npx tsx tools/basicos.ts [lutas de 20 s por mago e distância]
// Campo aberto, distância mantida. Não substitui jogar: serve para ver se um básico fica para trás.
import { pathToFileURL } from 'node:url';
import { Btn, type Input, MAGES, MAGE_IDS, MAPS, type MageId, NO_INPUT, createMatch, radToAim, step } from '@bm/sim';

const REACT = 8, SEE = 6, LEAD = 0.7, AIM_SD = 0.06, DODGE = 0.55, SECS = 20;

/** Arena vazia, para nada além do golpe contar. */
function openField(): void {
  const m = MAPS.floresta;
  m.grid = m.grid.map((row, r) => (r === 0 || r === m.rows - 1 ? row : `#${'.'.repeat(m.cols - 2)}#`));
  m.terrain.fill('floor'); m.objects.length = 0;
}
const rng = (seed: number) => { let a = seed; return (): number => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

export interface Sample { dps: number; perMana: number; hit: number; back: number }
export function duel(kind: MageId, dist: number, seeds: number): Sample {
  let dmg = 0, back = 0, mana = 0, shots = 0, hits = 0;
  for (let seed = 1; seed <= seeds; seed++) {
    const rand = rng(seed * 7919), s = createMatch({ map: 'floresta', mages: [kind, 'roberson'], seed });
    while (s.phase === 'countdown') step(s, [NO_INPUT, NO_INPUT]);
    const [me, foe] = s.mages, x0 = s.mages[0].x = MAPS.floresta.w / 2 - dist / 2, y0 = me.y = foe.y = MAPS.floresta.h / 2; foe.x = x0 + dist;
    const past: { x: number; y: number }[] = [], plans = new Map<string, number>(), walk = [1, 1], turnAt = [0, 0], struck = new Set<string>();
    let aim: Pick<Input, 'a' | 'd'> = { a: 0, d: dist };
    for (let t = 0; t < SECS * 30; t++) {
      past.push({ x: foe.x, y: foe.y });
      const strafe = (i: 0 | 1): number => {
        const m = s.mages[i]; if (t >= turnAt[i]!) { turnAt[i] = t + 12 + Math.floor(rand() * 20); walk[i] = rand() < 0.5 ? 1 : -1; }
        if (Math.abs(m.y - y0) > 110) walk[i] = m.y > y0 ? -1 : 1;
        return walk[i]! > 0 ? Btn.Down : Btn.Up;
      };
      if (t % 5 === 0) {
        const a = past[Math.max(0, t - SEE)]!, b = past[Math.max(0, t - SEE - 5)]!, e = MAGES[kind].abilities[0].effects[0]!, fly = e.type === 'projectile' ? dist / e.speed : 0;
        const tx = a.x + (a.x - b.x) * 6 * fly * LEAD, ty = a.y + (a.y - b.y) * 6 * fly * LEAD, err = Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(6.283 * rand()) * AIM_SD;
        aim = { a: radToAim(Math.atan2(ty - me.y, tx - me.x) + err), d: Math.round(Math.hypot(tx - me.x, ty - me.y)) };
      }
      let run = strafe(1);
      for (const p of s.proj) { // vê o tiro (e a volta dele) com atraso e às vezes sai da linha
        const key = `${p.id}${p.back ? 'v' : ''}`; if (!plans.has(key)) plans.set(key, rand() < DODGE ? t + REACT : Infinity);
        const v = Math.hypot(p.vx, p.vy) || 1, along = ((foe.x - p.x) * p.vx + (foe.y - p.y) * p.vy) / v, off = ((foe.x - p.x) * -p.vy + (foe.y - p.y) * p.vx) / v;
        if (t >= plans.get(key)! && along > 0 && along / v < 0.8 && Math.abs(off) < 44) run = off * p.vx >= 0 ? Btn.Down : Btn.Up;
      }
      if (foe.x - x0 > dist + 12) run |= Btn.Left; else if (foe.x - x0 < dist - 12) run |= Btn.Right;
      const before = me.mana, regen = MAGES[kind].manaRegen / 30, was = new Map(s.proj.map((p) => [p.id, { back: !!p.back, had: p.h.includes(1) }]));
      const ev = step(s, [{ b: Btn.Basic | strafe(0), ...aim }, { ...NO_INPUT, b: run }]);
      if (me.mana < before - 1) { shots++; mana += before + regen - me.mana; }
      let got = 0; for (const e of ev) if (e.k === 'hit' && e.m === 1) got += e.dmg;
      dmg += got; let returning = false;
      for (const p of s.proj) { const w = was.get(p.id); if (p.h.includes(1) && (!w?.had || (!w.back && p.back))) { if (p.back) returning = true; else struck.add(`${p.id}`); } }
      if (returning) back += got; else if (got && !ev.some((e) => e.k === 'shoot') ) for (const id of was.keys()) if (!s.proj.some((p) => p.id === id)) struck.add(`${id}`);
      foe.hp = me.hp = 100; foe.st = foe.st.filter((x) => x.k === 'burn'); foe.kx = foe.ky = 0; foe.dead = false; s.ft = 1; me.x = x0;
    }
    hits += struck.size;
  }
  return { dps: dmg / (seeds * SECS), perMana: dmg / mana, hit: hits / shots, back: back / dmg };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  openField();
  const n = Number(process.argv[2] ?? 60), at = [150, 300, 450];
  console.log('mago'.padEnd(11), ...at.map((d) => `| ${d} px: dano/s  dano/mana  volta`.padEnd(38)));
  for (const kind of MAGE_IDS) console.log(kind.padEnd(11), ...at.map((d) => { const r = duel(kind, d, n); return `| ${r.dps.toFixed(1).padStart(13)}${r.perMana.toFixed(2).padStart(11)}${`${Math.round(r.back * 100)}%`.padStart(8)}`.padEnd(38); }));
}
