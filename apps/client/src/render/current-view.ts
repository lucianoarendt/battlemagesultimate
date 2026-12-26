import { FOES, LIT, MAPS, type MatchState, PULSE, TILE, copperAt, dungeonOf, hotLines, liveCells } from '@bm/sim';
import { type Assets, PROPS, blit } from './assets.ts';
import type { Camera } from './camera.ts';
import { FACE, arcOf } from './dinamo.ts';
import type { Lighting } from './lighting.ts';

/** A corrente da Torre, vista: o cobre avisa em âmbar e acende em azul, o gelo corta, e no escuro o Dínamo procura o que brilha. */
type G = CanvasRenderingContext2D;
export interface CurrentStage { g: G; assets: Assets; s: MatchState; clock: number; cam: Camera; light: Lighting }
const AMBER = '#ffb04a', CYAN = '#6fd0ff';
const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
const railOf = (s: MatchState): { x: number; y: number; r: number; flat: number } | null => { const r = s.story && dungeonOf(s.story).rooms.find((n) => n.rail)?.rail; return r ? { x: r.at[0] * TILE, y: r.at[1] * TILE, r: r.r * TILE, flat: r.flat } : null; };

/** Nível da corrente encostada neste objeto: serve para a bobina de onde ela sai. */
export function levelBeside(s: MatchState, x: number, y: number): 0 | 1 | 2 {
  let lvl: 0 | 1 | 2 = 0; for (const [a, b] of SIDES) { const i = copperAt(MAPS[s.map], x + a * TILE, y + b * TILE), v = i < 0 ? 0 : liveCells(s).get(i) ?? 0; if (v > lvl) lvl = v; } return lvl;
}

/** No chão, por baixo de quem anda. */
export function drawCurrent({ g, assets, s, clock, cam, light }: CurrentStage): void {
  const map = MAPS[s.map], live = liveCells(s), rail = railOf(s), beat = Math.floor(clock * 14), pulse = (s.ft % PULSE.every) / PULSE.every;
  map.objects.forEach((o, i) => {
    if ((o.k !== 'wire' && o.k !== 'puddle') || !cam.sees(o.x, o.y, 40)) return;
    const st = s.obj[i]!, cold = st.t - s.tick, lvl = live.get(i) ?? 0;
    if (cold > 0) { if (cold > 40 || Math.floor(clock * 8) % 2) blit(g, assets.props, PROPS['capa_gelo']!, o.k === 'puddle' ? 1 : 0, o.x, o.y); return; }
    if (!lvl) return;
    const c = lvl === 2 ? CYAN : AMBER, near = rail ? Math.hypot(o.x - rail.x, (o.y - rail.y) / rail.flat) : 0, round = rail && Math.abs(near - rail.r) < 40;
    if ((o.x / TILE + o.y / TILE) % 2 < 1 || o.k === 'wire') light.add(o.x, o.y, lvl === 2 ? 62 : 40, c, lvl === 2 ? 0.8 : 0.45 + 0.25 * Math.sin(clock * 22));
    if (o.k === 'puddle') {
      g.globalAlpha = lvl === 2 ? 0.42 + 0.12 * Math.sin(clock * 40 + i) : 0.16 + 0.14 * Math.sin(clock * 22); g.fillStyle = c; g.beginPath(); g.ellipse(o.x, o.y, 18, 17, 0, 0, 7); g.fill(); g.globalAlpha = 1;
      if (lvl === 2 && (i + beat) % 2) { const a = (i * 2.4 + beat) % 6.28; arcOf(g, [o.x - Math.cos(a) * 15, o.y - Math.sin(a) * 12], [o.x + Math.cos(a) * 15, o.y + Math.sin(a) * 12], beat + i, 6, 0.9); }
      return;
    }
    if (round && rail) { // um pedaço do trilho redondo do topo
      const a = Math.atan2((o.y - rail.y) / rail.flat, o.x - rail.x), w = 0.1; g.strokeStyle = c; for (const [lw, al] of [[14, 0.25], [4, 0.9]] as const) { g.globalAlpha = al; g.lineWidth = lw; g.beginPath(); g.ellipse(rail.x, rail.y, rail.r, rail.r * rail.flat, 0, a - w, a + w); g.stroke(); } g.globalAlpha = 1;
      if (lvl === 2) arcOf(g, [rail.x + Math.cos(a - w) * rail.r, rail.y + Math.sin(a - w) * rail.r * rail.flat], [rail.x + Math.cos(a + w) * rail.r, rail.y + Math.sin(a + w) * rail.r * rail.flat], beat + i, 8, 1); return;
    }
    for (const [a, b] of SIDES) {
      const n = copperAt(map, o.x + a * TILE, o.y + b * TILE); if (n < 0 || !live.has(n)) continue; const ex = o.x + a * TILE / 2, ey = o.y + b * TILE / 2;
      g.strokeStyle = c; g.globalAlpha = lvl === 2 ? 0.35 : 0.3 + 0.2 * Math.sin(clock * 22); g.lineWidth = lvl === 2 ? 12 : 7; g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(ex, ey); g.stroke(); g.globalAlpha = 1;
      if (lvl === 2) arcOf(g, [o.x, o.y], [ex, ey], beat + i * 3 + a, 6, 1); else { g.lineWidth = 2; g.setLineDash([4, 5]); g.lineDashOffset = -pulse * 90; g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(ex, ey); g.stroke(); g.setLineDash([]); }
    }
  });
}
/** Arcos entre bobinas e entre hastes fincadas: por cima do chão, na altura do peito. */
export function drawArcs({ g, s, clock, cam, light }: CurrentStage): void {
  const beat = Math.floor(clock * 15);
  for (const [n, l] of hotLines(s).entries()) {
    if (!cam.sees((l.ax + l.bx) / 2, (l.ay + l.by) / 2, 300)) continue; const lift = 26;
    if (l.lvl === 1) { g.globalAlpha = 0.4; g.strokeStyle = '#0a0610'; g.lineWidth = 5; g.beginPath(); g.moveTo(l.ax, l.ay + 6); g.lineTo(l.bx, l.by + 6); g.stroke(); g.globalAlpha = 0.65 + 0.3 * Math.sin(clock * 24); g.strokeStyle = AMBER; g.lineWidth = 2; g.setLineDash([7, 5]); g.lineDashOffset = -clock * 60; g.beginPath(); g.moveTo(l.ax, l.ay + 6); g.lineTo(l.bx, l.by + 6); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    else for (let i = 0; i < 2; i++) arcOf(g, [l.ax, l.ay - lift], [l.bx, l.by - lift], beat + i * 17 + n * 5, 15 - i * 6, 2.2 - i);
    for (const q of [0.1, 0.5, 0.9]) light.add(l.ax + (l.bx - l.ax) * q, l.ay + (l.by - l.ay) * q - 10, l.lvl === 2 ? 110 : 50, l.lvl === 2 ? CYAN : AMBER, l.lvl === 2 ? 0.95 : 0.5);
  }
}
/** Relé e urna do topo ficam acesos por pouco tempo: um anel conta quanto falta. */
export function drawCountdown({ g, s }: CurrentStage, i: number, x: number, y: number): void {
  const st = s.obj[i]!; if (st.v <= 0 || st.t <= 0) return; const k = Math.max(0, (st.t - s.tick) / LIT);
  g.lineWidth = 4; g.strokeStyle = '#0a0610'; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(x, y + 6, 26, 12, 0, 0, 7); g.stroke(); g.globalAlpha = 1; g.strokeStyle = k < 0.3 ? '#ff8a6a' : '#ffe95e'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y + 6, 26, 12, 0, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); g.stroke();
}
/** No escuro, um facho sai do vidro do Dínamo e fica onde a última magia brilhou. */
export function drawSearch({ g, s, clock, light }: CurrentStage): void {
  const st = s.story; if (!st?.dark || !st.spot) return; const boss = s.sums.find((x) => x.e && FOES[x.s]!.dynamo); if (!boss) return;
  const age = (s.tick - st.spot.t) / 30, k = Math.max(0.35, 1 - age * 0.25), fx = boss.x + FACE[0], fy = boss.y + FACE[1], { x, y } = st.spot;
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#ffe95e'; for (const [w, a] of [[62, 0.07], [40, 0.09]] as const) { g.globalAlpha = a * k; g.beginPath(); g.moveTo(fx - 20, fy); g.lineTo(fx + 20, fy); g.lineTo(x + w, y); g.lineTo(x - w, y); g.fill(); } g.restore();
  g.globalAlpha = 0.7 * k; g.strokeStyle = '#ffe95e'; g.lineWidth = 2; g.setLineDash([10, 7]); g.lineDashOffset = clock * 30; g.beginPath(); g.ellipse(x, y, 58, 50, 0, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  light.add(x, y, 120, '#ffe95e', 0.85 * k); light.add(fx, fy, 90, '#ffe95e', 0.9);
}
