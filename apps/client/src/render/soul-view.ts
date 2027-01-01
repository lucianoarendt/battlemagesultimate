import { type MatchState, RELICS, SOUL_FULL, SOUL_RISE, type Soul, TICK_RATE, WISP, type Wisp, secs } from '@bm/sim';
import { type Assets, PROPS, blit } from './assets.ts';
import { lawnShowcase } from './lawn-view.ts';
import type { Lighting } from './lighting.ts';

type G = CanvasRenderingContext2D;
/** Quem vem prestar homenagem em cada dungeon, e a luz que trazem. */
const COURT = { cripta: { who: ['alma_dama', 'alma_cavaleiro', 'alma_monge'], c: '#6fb7ff' }, floresta: { who: ['alma_raposa', 'alma_carvalho', 'alma_cervo'], c: '#6fe0b0' }, vulcao: { who: ['chama_vela', 'chama_lareira', 'chama_brasa'], c: '#ff9a3d' }, ruinas: { who: ['bloco_assobio', 'bloco_briga', 'bloco_casaco'], c: '#9fe8ff' }, torre: { who: ['lampada_escuro', 'lampada_mar', 'lampada_mestre'], c: '#ffe95e' }, parque: { who: ['frasco_manha', 'frasco_tarde', 'frasco_noite'], c: '#ffb0c8' }, relogio: { who: ['bolso_pai', 'bolso_noiva', 'bolso_aprendiz'], c: '#ffc870' } } as const;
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
  if (s.story!.dungeon === 'gramado') { lawnShowcase(g, assets, light, soul, i, clock); return; }
  if (s.story!.dungeon === 'ruinas') { keepsake(g, assets, light, soul, i, clock, t, k, court.c); return; }
  if (s.story!.dungeon === 'torre') { question(g, assets, light, soul, i, clock, t, k, court.c); return; }
  if (s.story!.dungeon === 'parque') { phial(g, assets, light, soul, i, clock, t, k, court.c); return; }
  if (s.story!.dungeon === 'relogio') { pocket(g, assets, light, soul, i, clock, t, k, court.c); return; }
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
/** Nas Ruínas ninguém vem a pé: três blocos sobem do lago, cada um repetindo um gesto, e o que estava guardado sai pelo alto. */
function keepsake(g: G, assets: Assets, light: Lighting, soul: Soul, i: number, clock: number, t: number, k: number, c: string): void {
  const age = t - i * LAG * 1.6; if (age <= 0) return;
  const m = PROPS[COURT.ruinas.who[i % 3]!]!, up = ease(Math.min(1, age / 1.9)), y = soul.y + (1 - up) * (m.ay + 4) + (up >= 1 ? Math.sin(clock * 1.4 + i) : Math.sin(clock * 34) * 0.8);
  g.globalAlpha = 0.5; g.strokeStyle = '#d8f5fd'; g.lineWidth = 2; for (const q of [0, 0.5]) { const w = (clock * 0.6 + q + i * 0.2) % 1; g.globalAlpha = 0.6 * (1 - w); g.beginPath(); g.ellipse(soul.x, soul.y + 1, 24 + w * 18, 9 + w * 7, 0, 0, 7); g.stroke(); } g.globalAlpha = 1;
  light.add(soul.x, soul.y - 24, (70 + k * 40) * up, c, 0.85);
  g.save(); g.beginPath(); g.rect(soul.x - 60, soul.y - 160, 120, 164); g.clip(); blit(g, assets.props, m, Math.floor(clock * 2.6 + i) % 4, soul.x, y); g.restore();
  if (up < 1) for (let n = 0; n < 5; n++) { const q = (clock * 1.8 + n / 5) % 1; g.fillStyle = n % 2 ? '#ffffff' : '#7cc0e0'; g.globalAlpha = 1 - q; g.fillRect(Math.round(soul.x - 26 + n * 13), Math.round(soul.y - Math.sin(q * 3.14) * 16), 3, 3); } g.globalAlpha = 1;
  if (t < DOWN) return;
  const rise = Math.min(1, (t - DOWN) / (END - DOWN)), hy = soul.y - 30 - 40 * ease(rise) + Math.sin(clock * 2.4 + i * 1.3) * 2.5 - k * 6, glow = relicGlow(soul.id); light.add(soul.x, hy, (50 + k * 46) * rise, glow, 0.95);
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (0.16 + k * 0.3) * rise; g.fillStyle = glow; for (const r of [22, 15]) { g.beginPath(); g.arc(soul.x, hy, r + k * 6, 0, Math.PI * 2); g.fill(); } g.restore();
  g.save(); g.globalAlpha = rise; blit(g, assets.props, PROPS[`reliquia_${soul.id}`]!, 0, soul.x, hy); g.restore();
}
/** Na Torre, três lâmpadas descem do escuro pelo fio. Uma pisca, acende, e a pergunta que estava dentro vira a relíquia. */
function question(g: G, assets: Assets, light: Lighting, soul: Soul, i: number, clock: number, t: number, k: number, c: string): void {
  const age = t - i * LAG * 2; if (age <= 0) return;
  const m = PROPS[COURT.torre.who[i % 3]!]!, down = Math.min(1, age / 1.5), drop = (1 - ease(down)) * 230, sway = Math.sin(clock * 1.7 + i * 2) * (2 + (1 - down) * 12), x = soul.x + sway, y = soul.y - 34 - drop, lit = age > 1.9 && (age > 2.5 || Math.floor(clock * 12) % 3 > 0);
  g.strokeStyle = '#14122a'; g.lineWidth = 3; g.beginPath(); g.moveTo(soul.x, y - 260); g.quadraticCurveTo(soul.x, y - 100, x, y - 46); g.stroke(); g.strokeStyle = '#a8522a'; g.lineWidth = 1; g.stroke();
  if (lit) { light.add(x, y - 22, 96 + k * 50 + Math.sin(clock * 31 + i) * 3, c, 0.95); g.globalAlpha = 0.1 + k * 0.12; g.fillStyle = c; g.beginPath(); g.moveTo(x - 9, y - 14); g.lineTo(x + 9, y - 14); g.lineTo(soul.x + 34, soul.y + 5); g.lineTo(soul.x - 34, soul.y + 5); g.fill(); g.globalAlpha = 1; }
  blit(g, assets.props, m, lit ? 1 + Math.floor(clock * 6 + i) % 3 : 0, x, y);
  if (t < DOWN) return;
  const rise = Math.min(1, (t - DOWN) / (END - DOWN)), hy = soul.y - 22 + 8 * ease(rise) + Math.sin(clock * 2.4 + i * 1.3) * 2.5 - k * 6, glow = relicGlow(soul.id); light.add(soul.x, hy, (50 + k * 46) * rise, glow, 0.95);
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (0.16 + k * 0.3) * rise; g.fillStyle = glow; for (const r of [22, 15]) { g.beginPath(); g.arc(soul.x, hy, r + k * 6, 0, Math.PI * 2); g.fill(); } g.restore();
  g.save(); g.globalAlpha = rise; blit(g, assets.props, PROPS[`reliquia_${soul.id}`]!, 0, soul.x, hy); g.restore();
}
/** No Parque, três frascos rolam até quem chegou, a rolha salta, e a voz que estava guardada sai em corações. */
function phial(g: G, assets: Assets, light: Lighting, soul: Soul, i: number, clock: number, t: number, k: number, c: string): void {
  const age = t - i * LAG * 2; if (age <= 0) return;
  const m = PROPS[COURT.parque.who[i % 3]!]!, roll = ease(Math.min(1, age / 1.3)), x = soul.x + (1 - roll) * (i - 1 || 0.5) * 150, turn = (1 - roll) * (i - 1 || 0.5) * 7, pop = age - 1.7, open = pop > 0; light.add(x, soul.y - 18, 74 + k * 44, c, 0.9);
  g.save(); g.globalAlpha = Math.min(1, age * 4); g.translate(Math.round(x), Math.round(soul.y - 14)); g.rotate(turn + (roll >= 1 && !open ? Math.sin(clock * 40) * 0.05 : 0)); blit(g, assets.props, m, open ? 1 : 0, 0, 14); g.restore();
  if (open && pop < 0.6) { g.fillStyle = '#a87848'; g.fillRect(Math.round(x + pop * 40), Math.round(soul.y - 36 - Math.sin(pop * 5.2) * 40), 7, 6); }
  if (open) for (let n = 0; n < 4; n++) { const q = (clock * 0.45 + n / 4 + i * 0.2) % 1, hx = Math.round(x + Math.sin(q * 6 + n * 2) * 9), hy = Math.round(soul.y - 34 - q * 46); g.globalAlpha = 0.85 * (1 - q); g.fillStyle = n % 2 ? '#ffffff' : c; g.fillRect(hx - 3, hy - 2, 3, 3); g.fillRect(hx + 1, hy - 2, 3, 3); g.fillRect(hx - 2, hy, 5, 2); g.fillRect(hx - 1, hy + 2, 3, 2); } g.globalAlpha = 1;
  if (t < DOWN) return;
  const rise = Math.min(1, (t - DOWN) / (END - DOWN)), hy = soul.y - 26 - 34 * ease(rise) + Math.sin(clock * 2.4 + i * 1.3) * 2.5 - k * 6, glow = relicGlow(soul.id); light.add(soul.x, hy, (50 + k * 46) * rise, glow, 0.95);
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (0.16 + k * 0.3) * rise; g.fillStyle = glow; for (const r of [22, 15]) { g.beginPath(); g.arc(soul.x, hy, r + k * 6, 0, Math.PI * 2); g.fill(); } g.restore();
  g.save(); g.globalAlpha = rise; blit(g, assets.props, PROPS[`reliquia_${soul.id}`]!, 0, soul.x, hy); g.restore();
}
/** No Relógio, três relógios de bolso saem da gaveta, abrem a tampa, e o ponteiro que estava parado anda: a relíquia sai dali. */
function pocket(g: G, assets: Assets, light: Lighting, soul: Soul, i: number, clock: number, t: number, k: number, c: string): void {
  const age = t - i * LAG * 2; if (age <= 0) return;
  const m = PROPS[COURT.relogio.who[i % 3]!]!, up = ease(Math.min(1, age / 1.4)), open = age < 1.7 ? 0 : age < 1.9 ? 1 : 2 + (Math.floor(clock * 2) % 2), y = soul.y + 16 - 22 * up + Math.sin(clock * 1.8 + i * 2) * 2.5; light.add(soul.x, y - 26, (74 + k * 44) * up, c, 0.9);
  g.save(); g.globalAlpha = up; g.fillStyle = '#0a0610'; g.beginPath(); g.ellipse(soul.x, soul.y + 3, 16 * up, 6 * up, 0, 0, 7); g.fill(); blit(g, assets.props, m, open, soul.x, y); g.restore(); if (t < DOWN) return;
  const rise = Math.min(1, (t - DOWN) / (END - DOWN)), hy = soul.y - 30 - 40 * ease(rise) + Math.sin(clock * 2.4 + i * 1.3) * 2.5 - k * 6, glow = relicGlow(soul.id); light.add(soul.x, hy, (50 + k * 46) * rise, glow, 0.95);
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (0.16 + k * 0.3) * rise; g.fillStyle = glow; for (const r of [22, 15]) { g.beginPath(); g.arc(soul.x, hy, r + k * 6, 0, Math.PI * 2); g.fill(); } g.restore();
  g.save(); g.globalAlpha = rise; blit(g, assets.props, PROPS[`reliquia_${soul.id}`]!, 0, soul.x, hy); g.restore();
}
/** A Vela flutua virada para onde mira, sopra ao soltar a fagulha, e a chama mingua enquanto o amparo não volta. */
export function drawWisp(g: G, assets: Assets, w: Wisp, clock: number): void {
  const left = Math.cos((w.a / 512) * Math.PI) < 0, blow = w.spark > secs(WISP.spark) - 6, x = Math.round(w.x), y = Math.round(w.y);
  g.globalAlpha = 0.28; g.fillStyle = '#05040a'; g.beginPath(); g.ellipse(x, y + 2, 9, 4, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
  if (!w.guard) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#6fb7ff'; g.globalAlpha = 0.14 + Math.sin(clock * 5) * 0.05; for (const r of [15, 9]) { g.beginPath(); g.arc(x, y - 36, r, 0, Math.PI * 2); g.fill(); } g.restore(); }
  g.save(); g.globalAlpha = 0.94; g.translate(x, y); if (left) g.scale(-1, 1); g.rotate(Math.max(-0.22, Math.min(0.22, ((left ? -1 : 1) * w.vx) / 1100)));
  blit(g, assets.props, PROPS['vela']!, blow ? 4 + (Math.floor(clock * 12) % 2) : Math.floor(clock * 6) % 4, 0, 0); g.restore();
}
/** Anel no chão que se fecha enquanto o herói fica ao lado dela. */
export function drawSoulRing(g: G, soul: Soul): void {
  if (soul.v < 0) return;
  g.lineWidth = 2; g.strokeStyle = relicGlow(soul.id); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(soul.x, soul.y + 2, 26, 12, 0, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
  if (soul.v > 0) { g.lineWidth = 4; g.beginPath(); g.ellipse(soul.x, soul.y + 2, 32, 15, 0, -Math.PI / 2, -Math.PI / 2 + (soul.v / SOUL_FULL) * Math.PI * 2); g.stroke(); }
}
