// Dano médio de uma suprema contra quem tenta escapar dela: um alvo com reflexo de gente, em campo aberto, e os bots nas quatro arenas. Uso: npx tsx tools/suprema.ts [mago] [lutas por caso] [pasta do sim]
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type * as Sim from '../packages/sim/src/index.ts';

const [, , id = 'roberson', n = '12', dir = 'packages/sim/src'] = process.argv;
const sim = await import(pathToFileURL(resolve(dir, 'index.ts')).href) as typeof Sim, { Btn, MAGE_IDS, MAPS, MAP_IDS, radToAim, step, createBot, botInput } = sim;
const out: Record<string, Record<string, string>> = {};
for (const level of ['normal', 'dificil'] as const) for (const d of [150, 260]) {
  const by: Record<string, number> = {}; let sum = 0, casts = 0, none = 0, full = 0;
  for (const map of MAP_IDS) for (const foe of MAGE_IDS) for (let i = 0; i < Number(n); i++) {
    if (foe === id) continue;
    const s = sim.createMatch({ map, mages: [id as Sim.MageId, foe], seed: i * 31 + 7 }), bot = createBot(i + 3, level); while (s.phase === 'countdown') step(s, [{ b: 0, a: 0, d: 0 }, { b: 0, a: 0, d: 0 }]);
    const [me, him] = s.mages, a = i * 2.4, x = MAPS[map].w / 2, y = MAPS[map].h / 2; Object.assign(me, { x, y, uc: 100 }); const p = { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.8 }; Object.assign(him, p);
    for (let t = 0; t < 270; t++) {
      const aim = { a: radToAim(Math.atan2(him.y - me.y, him.x - me.x)), d: Math.round(Math.hypot(him.x - me.x, him.y - me.y)) }, run = botInput(bot, s, 1);
      const ev = step(s, [{ b: t < 5 ? Btn.Ult : 0, ...aim }, { ...run, b: run.b & 143 }]); // só anda e foge
      for (const e of ev) if (e.k === 'hit' && e.m === 1) by[e.dmg.toFixed(0)] = (by[e.dmg.toFixed(0)] ?? 0) + 1;
      him.hp = me.hp = 100; him.dead = me.dead = false; s.ft = 1;
    }
    casts++; sum += me.ud; if (!me.ud) none++; if (me.ud >= 59) full++;
  }
  out[`${level} ${d} px`] = { danoMedio: (sum / casts).toFixed(1), erraTudo: `${Math.round((100 * none) / casts)}%`, chegaAoTeto: `${Math.round((100 * full) / casts)}%`, golpesPorDano: JSON.stringify(by) };
}
// Gente: mesmo atraso e mesma chance de esquiva de tools/basicos.ts, para áreas e para tiros.
const REACT = 8, DODGE = 0.55, field = MAPS.floresta, still = { b: 0, a: 0, d: 0 }, DIRS = [1, 2, 4, 8, 5, 9, 6, 10];
field.grid = field.grid.map((row, r) => (r === 0 || r === field.rows - 1 ? row : `#${'.'.repeat(field.cols - 2)}#`)); field.terrain.fill('floor'); field.objects.length = 0;
for (const d of [150, 260]) {
  const by: Record<string, number> = {}; let sum = 0, casts = 0, none = 0, full = 0;
  for (let i = 1; i <= Number(n) * 40; i++) {
    let seed = i * 7919; const rand = (): number => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const s = sim.createMatch({ map: 'floresta', mages: [id as Sim.MageId, 'voltaire'], seed: i }); while (s.phase === 'countdown') step(s, [still, still]);
    const [me, him] = s.mages, plans = new Map<string, number>(); Object.assign(me, { x: field.w / 2 - d / 2, y: field.h / 2, uc: 100 }); Object.assign(him, { x: field.w / 2 + d / 2, y: field.h / 2 }); let walk = 1, turn = 0;
    for (let t = 0; t < 270; t++) {
      if (t >= turn) { turn = t + 12 + Math.floor(rand() * 20); walk = DIRS[Math.floor(rand() * 8)]!; }
      const saw = (key: string): boolean => { if (!plans.has(key)) plans.set(key, rand() < DODGE ? t + REACT : Infinity); return t >= plans.get(key)!; }; let run = walk, risk = 0; const push = { x: 0, y: 0 };
      for (const z of s.zones) {
        const sp = sim.ZONES.get(z.s)!, left = sp.delay * 30 - z.t; if (z.o !== 0 || sp.scene || z.t <= 0 || (left <= 0 && !sp.every) || (!sp.damage && !sp.halts)) continue;
        let ox = him.x - z.x, oy = him.y - z.y;const r = sp.radius + 16;
        if (sp.length) { const c = Math.cos(z.a), q = Math.sin(z.a), along = ox * c + oy * q; if (along < -10 || along > sp.length + 10) continue; const side = -ox * q + oy * c; ox = -q * side; oy = c * side; }
        const away = Math.hypot(ox, oy) || 1; if (away < r && saw(`z${z.id}`)) { risk++; push.x += ox / away; push.y += oy / away; }
      }
      for (const p of s.proj) {
        if (p.o !== 0) continue; const v = Math.hypot(p.vx, p.vy) || 1, rx = him.x - p.x, ry = him.y - p.y, along = (rx * p.vx + ry * p.vy) / v, off = (-rx * p.vy + ry * p.vx) / v;
        if (along > 0 && along / v < 0.8 && Math.abs(off) < 44 && saw(`p${p.id}`)) { risk++; const q = off >= 0 ? 1 : -1; push.x += (-p.vy / v) * q; push.y += (p.vx / v) * q; }
      }
      if (risk) run = (push.x > 0.35 ? Btn.Right : push.x < -0.35 ? Btn.Left : 0) | (push.y > 0.35 ? Btn.Down : push.y < -0.35 ? Btn.Up : 0) || walk;
      const aim = { a: radToAim(Math.atan2(him.y - me.y, him.x - me.x)), d: Math.round(Math.hypot(him.x - me.x, him.y - me.y)) };
      for (const e of step(s, [{ b: t < 5 ? Btn.Ult : 0, ...aim }, { ...still, b: run }])) if (e.k === 'hit' && e.m === 1) by[e.dmg.toFixed(0)] = (by[e.dmg.toFixed(0)] ?? 0) + 1;
      him.hp = me.hp = 100; him.dead = me.dead = false; s.ft = 1;
    }
    casts++; sum += me.ud; if (!me.ud) none++; if (me.ud >= 59) full++;
  }
  out[`gente ${d} px`] = { danoMedio: (sum / casts).toFixed(1), erraTudo: `${Math.round((100 * none) / casts)}%`, chegaAoTeto: `${Math.round((100 * full) / casts)}%`, golpesPorDano: JSON.stringify(by) };
}
console.table(out);
