import { type MatchState, RELICS, SOUL_FULL, SOUL_RISE, type Soul, TICK_RATE } from '@bm/sim';
import { type Assets, PROPS, blit } from './assets.ts';
import type { Lighting } from './lighting.ts';

type G = CanvasRenderingContext2D;
/** Quem vem prestar homenagem em cada dungeon, e a luz que trazem. */
const COURT = { cripta: { who: ['alma_dama', 'alma_cavaleiro', 'alma_monge'], c: '#6fb7ff' }, floresta: { who: ['alma_raposa', 'alma_carvalho', 'alma_cervo'], c: '#6fe0b0' }, vulcao: { who: ['chama_vela', 'chama_lareira', 'chama_brasa'], c: '#ff9a3d' } } as const;
const BREATH = 4, STAND = 0, BOW = 1, KNEEL = 2, PROSTRATE = 3;
/** No Vulcão, o quarto gesto das chamas é bater na bigorna: a relíquia nasce ali, na frente de quem vai levá-la. */
const FORGE = 'vulcao';
/** Altura das mãos de quem está de joelhos. */
const HANDS = 46;
/** O cortejo, em segundos desde a oferta: cada uma sai do canto um pouco depois da outra; prostram-se juntas. */
const LAG = 0.28, TRIP = 1.7, BOWS = 2.4, DOWN = 2.65, UP = 3.85, LIFT = 4.0, END = SOUL_RISE / TICK_RATE;
export const relicGlow = (id: string): string => (RELICS[id]!.rare ? '#ffc04a' : '#6fb7ff');
const ease = (k: number): number => 1 - (1 - k) ** 3;

/** Lugar da alma aos `t` segundos: uma curva larga do canto da tela até o ponto dela, ondulando como fumaça. */
function along(from: { x: number; y: number }, soul: Soul, i: number, t: number): { x: number; y: number } {
  const k = ease(Math.min(1, Math.max(0, (t - i * LAG) / TRIP))), w = 1 - k, mx = soul.x, my = from.y + (soul.y - from.y) * 0.25;
  return { x: w * w * from.x + 2 * w * k * mx + k * k * soul.x + Math.sin(t * 5 + i * 2) * 9 * w, y: w * w * from.y + 2 * w * k * my + k * k * soul.y + Math.cos(t * 4 + i) * 7 * w };
}
/** Uma alma do cortejo: entra pelo canto `from`, prostra-se diante do herói e ergue a relíquia. */
export function drawSoul(g: G, assets: Assets, light: Lighting, s: MatchState, soul: Soul, i: number, clock: number, from: { x: number; y: number }): void {
  const t = soul.v < 0 ? END + soul.v / TICK_RATE : END, k = Math.max(0, soul.v) / SOUL_FULL, c = relicGlow(soul.id), court = COURT[s.story!.dungeon as keyof typeof COURT] ?? COURT.cripta, sheet = PROPS[court.who[i % 3]!]!, hero = s.mages[s.story!.lead];
  const forges = s.story!.dungeon === FORGE, beat = forges && t >= DOWN && t < UP;
  const pose = t < BOWS ? STAND : t < DOWN ? BOW : t < UP ? PROSTRATE : KNEEL, left = hero.x < soul.x - 10;
  const put = (at: { x: number; y: number }, alpha: number): void => {
    if (alpha <= 0) return;
    g.save(); g.globalAlpha = alpha; g.translate(Math.round(at.x), Math.round(at.y)); if (left) g.scale(-1, 1);
    blit(g, assets.props, sheet, pose * BREATH + Math.floor(clock * (beat ? 9 : 4) + i) % (beat ? 3 : BREATH), 0, 0); g.restore();
  };
  const here = along(from, soul, i, t), age = t - i * LAG;
  if (age <= 0) return;
  if (age < TRIP + 0.4) for (let n = 5; n > 0; n--) put(along(from, soul, i, t - n * 0.07), 0.3 * (1 - n / 6) * Math.min(1, (TRIP + 0.4 - age) / 0.4)); // rastro de fumaça
  light.add(here.x, here.y - 24, 74 + k * 40, court.c, 0.8);
  put(here, 0.88 * Math.min(1, age / 0.3));
  if (beat) { const q = (t - DOWN) / (UP - DOWN), sx = soul.x + (left ? -17 : 17), sy = soul.y - 13; light.add(sx, sy, 60 + 30 * q, '#ffd76b', 0.9); g.save(); g.globalAlpha = 0.35 + q * 0.65; blit(g, assets.props, PROPS[`reliquia_${soul.id}`]!, 0, sx, sy - 6 * q, 0, 0.3 + q * 0.6); g.restore(); }
  if (t < LIFT) return;
  const up = Math.min(1, (t - LIFT) / (END - LIFT)), hy = soul.y - HANDS * (0.4 + 0.6 * ease(up)) - 12 + Math.sin(clock * 2.4 + i * 1.3) * 2.5 - k * 6;
  light.add(soul.x, hy, (54 + k * 46) * up, c, 0.95);
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (0.16 + k * 0.3) * up; g.fillStyle = c; for (const r of [22, 15]) { g.beginPath(); g.arc(soul.x, hy, r + k * 6, 0, Math.PI * 2); g.fill(); } g.restore();
  g.save(); g.globalAlpha = up; blit(g, assets.props, PROPS[`reliquia_${soul.id}`]!, 0, soul.x, hy); g.restore();
}
/** Anel no chão que se fecha enquanto o herói fica ao lado dela. */
export function drawSoulRing(g: G, soul: Soul): void {
  if (soul.v < 0) return;
  g.lineWidth = 2; g.strokeStyle = relicGlow(soul.id); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(soul.x, soul.y + 2, 26, 12, 0, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
  if (soul.v > 0) { g.lineWidth = 4; g.beginPath(); g.ellipse(soul.x, soul.y + 2, 32, 15, 0, -Math.PI / 2, -Math.PI / 2 + (soul.v / SOUL_FULL) * Math.PI * 2); g.stroke(); }
}
