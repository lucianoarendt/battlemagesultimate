import { type MatchState, RELICS, SOUL_FULL, type Soul } from '@bm/sim';
import { type Assets, PROPS, blit } from './assets.ts';
import type { Lighting } from './lighting.ts';

type G = CanvasRenderingContext2D;
const WHO = ['alma_dama', 'alma_cavaleiro', 'alma_monge'], BREATH = 4;
/** Altura das mãos em cada pose: de pé, curvada, ajoelhada. */
const HANDS = [58, 55, 46];
/** Quanto mais salas o rei vence, mais fundo elas se curvam. */
export const soulPose = (s: MatchState): number => Math.min(2, Math.max(0, s.story!.given.length - 1));
export const soulHands = (s: MatchState): number => HANDS[soulPose(s)]!;
export const relicGlow = (id: string): string => (RELICS[id]!.rare ? '#ffc04a' : '#6fb7ff');

/** Uma alma que saiu do chão, com a relíquia flutuando sobre as mãos. */
export function drawSoul(g: G, assets: Assets, light: Lighting, s: MatchState, soul: Soul, i: number, clock: number): void {
  const pose = soulPose(s), up = Math.min(1, Math.max(0, 1 + soul.v / 40)), k = Math.max(0, soul.v) / SOUL_FULL, c = relicGlow(soul.id), x = soul.x, y = soul.y;
  light.add(x, y - 24, 70 * up + k * 40, '#6fb7ff', 0.75);
  g.save(); g.globalAlpha = 0.86 * up; g.beginPath(); g.rect(x - 40, y - 110, 80, 118); g.clip();
  blit(g, assets.props, PROPS[WHO[i % 3]!]!, pose * BREATH + Math.floor(clock * 4 + i) % BREATH, x, y + Math.round((1 - up) ** 1.4 * 50)); g.restore();
  if (up < 1) return;
  const hy = y - soulHands(s) - 12 + Math.sin(clock * 2.4 + i * 1.3) * 2.5 - k * 6;
  light.add(x, hy, 54 + k * 46, c, 0.95);
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.16 + k * 0.3; g.fillStyle = c; for (const r of [22, 15]) { g.beginPath(); g.arc(x, hy, r + k * 6, 0, Math.PI * 2); g.fill(); } g.restore();
  blit(g, assets.props, PROPS[`reliquia_${soul.id}`]!, 0, x, hy);
}
/** Anel no chão que se fecha enquanto o herói fica ao lado dela. */
export function drawSoulRing(g: G, soul: Soul): void {
  if (soul.v < 0) return;
  g.lineWidth = 2; g.strokeStyle = relicGlow(soul.id); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(soul.x, soul.y + 2, 26, 12, 0, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
  if (soul.v > 0) { g.lineWidth = 4; g.beginPath(); g.ellipse(soul.x, soul.y + 2, 32, 15, 0, -Math.PI / 2, -Math.PI / 2 + (soul.v / SOUL_FULL) * Math.PI * 2); g.stroke(); }
}
