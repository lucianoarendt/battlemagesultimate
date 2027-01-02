import { FOES, MAPS, TILE, aground, foeClock, iron, type MatchState, type Summon, clamp, secs, spec, ZONES } from '@bm/sim';
import { ATLAS, type Assets, FOES as SPRITES, FX, blit } from './assets.ts';

import { type AnvilPose, drawAnvil } from './bigorna.ts';
import { anvilPose } from './bigorna-fight.ts';
import { type Sheet, drawMor } from './mor.ts';
import { fightPose } from './mor-fight.ts';
import { drawShip } from './quebra-gelo.ts';
import { shipPose } from './quebra-gelo-fight.ts';
import { foeShot } from './foe-shot.ts';
import { drawDynamo } from './dinamo.ts';
import { dynamoPose } from './dinamo-fight.ts';
import { drawChrono } from './cronometro.ts';
import { chronoPose } from './cronometro-fight.ts';
import { drawUrsao } from './ursao.ts';
import { armsOut, ursaoPose } from './ursao-fight.ts';
import { barHand, drawBarao } from './barao.ts';
import { BARON_SCALE, baronExtras, baronPose } from './barao-fight.ts';
import { GR } from './lawn-view.ts';

type G = CanvasRenderingContext2D;
const RISE = secs(0.9);
/** Folha de trabalho para pintar um inimigo de branco no golpe. Cabe um chefe de braços abertos; os pés dele ficam em (TX, TY). */
const TX = 320, TY = 380, tmp = document.createElement('canvas'); tmp.width = TX * 2; tmp.height = TY + 60;
const tg = tmp.getContext('2d')!;
/** O Lenhador-Mor, a Bigorna, o Quebra-Gelo, o Dínamo e o Cronômetro são marionetes, não folhas de quadros. */
function drawBoss(g: G, assets: Assets, sm: Summon, s: MatchState, time: number): void {
  const bear = sm.s === 'ursao', baron = sm.s === 'barao', img = assets.extra(bear ? 'ursao' : baron ? 'barao' : 'foes'), e = sm.e!; if (!img) return;
  const flip = sm.s !== 'dinamo' && !bear && !baron && Math.cos(sm.f) < 0, up = 1 - e.rise / RISE, sheet: Sheet = { img, meta: bear ? ATLAS.ursao : baron ? ATLAS.barao : SPRITES, k: baron ? BARON_SCALE : 1 };
  let body: (c: G) => void, solid: (c: G) => void;
  if (sm.s === 'quebra_gelo') { const pose = shipPose(sm, time, s); body = (c) => drawShip(c, sheet, pose); solid = (c) => drawShip(c, sheet, { ...pose, anchor: null, harpoon: null, smoke: 0 }); }
  else if (sm.s === 'dinamo') { const pose = dynamoPose(sm, time); body = (c) => drawDynamo(c, sheet, pose); solid = (c) => drawDynamo(c, sheet, { ...pose, coil: [0, 0], core: 0, ruin: 0, spear: 0, brush: Math.min(0.8, pose.brush) }); }
  else if (sm.s === 'cronometro') { const pose = chronoPose(sm, time, s); body = (c) => drawChrono(c, sheet, pose); solid = (c) => drawChrono(c, sheet, { ...pose, ruin: 0, siren: false, lit: 0.99 }); }
  else if (bear) { const pose = ursaoPose(sm, time, s), arms = armsOut(s) ? 'nenhum' : 'todos'; body = (c) => drawUrsao(c, sheet, pose, arms); solid = (c) => drawUrsao(c, sheet, { ...pose, heat: 0 }, arms); }
  else if (baron) { const pose = baronPose(sm, time, s), big = (c: G, draw: () => void): void => { c.save(); c.scale(BARON_SCALE, BARON_SCALE); draw(); c.restore(); }; body = (c) => big(c, () => { drawBarao(c, sheet, pose); baronExtras(c, sm, time, barHand(pose, 'left').at); }); solid = (c) => big(c, () => drawBarao(c, sheet, { ...pose, still: true, heat: 0 })); }
  else if (sm.s === 'bigorna') { const held = e.hold ? s.mages[e.hold.m] : null, pose: AnvilPose = anvilPose(sm, time, held); body = (c) => drawAnvil(c, sheet, pose); solid = (c) => drawAnvil(c, sheet, { ...pose, pour: null }); }
  else { const pose = fightPose(sm, time, s); body = (c) => drawMor(c, sheet, pose); solid = (c) => drawMor(c, sheet, { ...pose, jet: null, hook: null }); }
  /** O corpo inteiro numa cor só, por cima. */
  const wash = (color: string, alpha: number): void => {
    tg.setTransform(1, 0, 0, 1, 0, 0); tg.globalCompositeOperation = 'source-over'; tg.globalAlpha = 1; tg.clearRect(0, 0, tmp.width, tmp.height); tg.setTransform(1, 0, 0, 1, TX, TY); solid(tg);
    tg.setTransform(1, 0, 0, 1, 0, 0); tg.globalCompositeOperation = 'source-atop'; tg.globalAlpha = 1; tg.fillStyle = color; tg.fillRect(0, 0, tmp.width, tmp.height); g.globalAlpha = alpha; g.drawImage(tmp, -TX, -TY); g.globalAlpha = 1;
  };
  g.save(); g.translate(Math.round(sm.x), Math.round(sm.y)); if (up < 1) { g.beginPath(); g.rect(-TX, -TY, TX * 2, TY + 4); g.clip(); g.translate(Math.round(Math.sin(time * 1.7)), Math.round(230 * (1 - up) ** 1.4)); }
  if (flip) g.scale(-1, 1);
  body(g);
  if (sm.s === 'quebra_gelo' && aground(sm)) wash('#ff6a1a', 0.12 + 0.06 * Math.sin(time * 0.5));
  if (iron(sm) === 'hot') wash('#ff6a1a', 0.32 + 0.1 * Math.sin(time * 0.3));
  if (time - e.hurt < 3) wash('#ffffff', bear ? 0.2 : baron ? 0.3 : 0.45); // clarão do golpe
  g.restore();
}

/** Quem nada, sobre água aberta, fica com meio corpo de fora. */
export function swims(s: MatchState, sm: Summon): boolean {
  const def = FOES[sm.s]!; if (!def.afloat || def.ship) return false; const map = MAPS[s.map];
  if (map.terrain[Math.floor(sm.y / TILE) * map.cols + Math.floor(sm.x / TILE)] === 'water') return true;
  return map.objects.some((o, i) => (o.k === 'sheet' || o.k === 'rotten' || o.k === 'water') && s.obj[i]!.hp <= 0 && Math.abs(o.x - sm.x) <= TILE / 2 && Math.abs(o.y - sm.y) <= TILE / 2);
}
/** O laço que prende as patas do Ursão. Cada terço de vida solta uma volta. */
function drawKnot(g: G, assets: Assets, sm: Summon, time: number): void {
  const img = assets.extra('ursao'), m = ATLAS.ursao.urs_laco; if (!img) return; const k = sm.hp / FOES['laco']!.hp, hurt = time - sm.e!.hurt < 4, x = Math.round(sm.x + (hurt ? Math.sin(time * 3) * 3 : 0)), y = Math.round(sm.y), r = 34 + Math.sin(time * 0.2) * 5;
  g.strokeStyle = '#1c0a1a'; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, r, r * 0.6, 0, 0, 7); g.stroke(); g.strokeStyle = '#ffe08a'; g.lineWidth = 2; g.stroke();
  blit(g, img, m, k > 0.66 ? 0 : k > 0.33 ? 1 : 2, x, y); if (hurt) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; blit(g, img, m, k > 0.66 ? 0 : k > 0.33 ? 1 : 2, x, y); g.restore(); }
}
const SHIPS: ReadonlySet<string> = new Set(['lenhador_mor', 'bigorna', 'quebra_gelo', 'dinamo', 'cronometro', 'ursao', 'barao']);

export function drawFoe(g: G, assets: Assets, sm: Summon, s: MatchState, time: number): void {
  if (SHIPS.has(sm.s)) { drawBoss(g, assets, sm, s, time); return; }
  if (sm.s === 'laco') { drawKnot(g, assets, sm, time); return; }
  const e = sm.e!, { sprite, frame } = foeShot(sm, time), ours = GR[sprite], sheet = assets.extra(ours ? 'gramado_jogo' : 'foes'), m = ours ?? SPRITES[sprite];
  if (!sheet || !m) return;
  const flip = Math.cos(sm.f) < 0, up = 1 - e.rise / RISE, hurt = time - e.hurt < 3, frozen = e.st.some((s) => s.k === 'stun'), cold = e.st.some((s) => s.k === 'chill' || s.k === 'slow'), burn = e.st.some((s) => s.k === 'burn') && Math.floor(time / 4) % 2 === 0;
  const metal = iron(sm), low = (e.hot ?? 0) < 36 && Math.floor(time / 4) % 2 === 0; // antes de esfriar, pisca
  const tint: [string, number] | null = hurt ? ['#ffffff', 0.8] : e.ice ? ['#c4f0ff', 0.72] : frozen && !metal ? ['#a8e4ff', 0.5] : metal === 'hot' ? ['#ff6a14', low ? 0.25 : 0.5 + 0.08 * Math.sin(time * 0.4)] : metal === 'cracked' ? ['#1b2434', 0.38] : burn ? ['#ff7a2a', 0.3] : cold ? ['#7fdcff', 0.22] : e.wet ? ['#2f6aa8', 0.24] : null;
  let src: CanvasImageSource = sheet, sx = m.x + (frame % m.n) * m.w, sy = m.y;
  if (tint) {
    tg.globalCompositeOperation = 'source-over'; tg.globalAlpha = 1; tg.clearRect(0, 0, m.w, m.h); tg.drawImage(sheet, sx, sy, m.w, m.h, 0, 0, m.w, m.h);
    tg.globalCompositeOperation = 'source-atop'; tg.globalAlpha = tint[1]; tg.fillStyle = tint[0]; tg.fillRect(0, 0, m.w, m.h);
    if (metal === 'cracked') { // rachado de vez: riscos claros pelo corpo
      tg.globalAlpha = 0.9; tg.lineWidth = 1; tg.strokeStyle = '#cfe8f4';
      for (let i = 0; i < 3; i++) { let x = m.ax - 8 + i * 8, y = m.ay - 44 + i * 7; tg.beginPath(); tg.moveTo(x, y); for (let q = 0; q < 5; q++) { x += ((sm.id * 7 + i * 5 + q * 3) % 7) - 3; y += 5; tg.lineTo(x, y); } tg.stroke(); }
    }
    src = tmp; sx = sy = 0;
  }
  g.save(); g.translate(Math.round(sm.x), Math.round(sm.y));
  const deep = up >= 1 && !FOES[sm.s]!.flies && swims(s, sm); if (FOES[sm.s]!.flies) g.translate(0, Math.round(-16 + Math.sin(time * 0.16 + sm.id * 2) * 3)); // paira
  if (deep) { g.beginPath(); g.rect(-m.w, -m.h, m.w * 2, m.h - 2); g.clip(); g.translate(0, Math.round(17 + Math.sin(time * 0.12 + sm.id) * 1.6)); }
  // Quem nasce sobe do chão: a parte enterrada fica cortada na linha dos pés.
  if (up < 1) { g.beginPath(); g.rect(-m.w, -m.h, m.w * 2, m.h + 4); g.clip(); g.translate(Math.round(Math.sin(time * 1.7) * 1), Math.round(m.ay * (1 - up) ** 1.4)); }
  if (flip) g.scale(-1, 1); if (sm.s === 'camera' && e.act >= 0 && e.wind > 0 && e.wind % 21 < 3) g.translate(0, 2);
  if (FOES[sm.s]!.big) { // máquina ligada treme; armando, recua; soltando, avança
    const q = foeClock(sm), w = q && q.t < 0 ? 1 + q.t / q.act.windup : 0, go = q && q.t >= 0 ? Math.max(0, 1 - q.t / 0.3) : 0, shake = q ? 1 : 0.4;
    g.translate(Math.round(-w * 7 + go * 9 + Math.sin(time * 2.3) * shake), Math.round(Math.abs(Math.sin(time * 1.9)) * -shake)); g.rotate(-w * 0.08 + go * 0.1 + (e.go ? Math.sin(time * 0.3) * 0.03 : 0)); g.scale(1 + w * 0.03, 1 - w * 0.05 + go * 0.05);
  }
  if (e.inv > 0 && e.phase < 2) g.globalAlpha = 0.6;
  g.drawImage(src, sx, sy, m.w, m.h, -m.ax, -m.ay, m.w, m.h);
  g.restore();
  const X = Math.round(sm.x), Y = Math.round(sm.y);
  if (deep) { g.strokeStyle = '#d8f0ff'; g.lineWidth = 2; for (const q of [0, 0.5]) { const k = (time / 40 + q) % 1; g.globalAlpha = 0.8 * (1 - k); g.beginPath(); g.ellipse(X, Y - 2, 13 + k * 13, 5 + k * 5, 0, 0, 7); g.stroke(); } g.globalAlpha = 1; }
  else if (e.wet && !e.ice) for (let i = 0; i < 4; i++) { const k = (time / 22 + i * 0.29 + sm.id * 0.13) % 1; g.globalAlpha = 0.9 * (1 - k); g.fillStyle = i % 2 ? '#a8e0ff' : '#5aa8dc'; g.fillRect(X - 12 + ((i * 17 + sm.id * 5) % 25), Y - 34 + Math.round(k * 34), 2, 4); g.globalAlpha = 1; } // pingando: é a hora do frio
  if (FOES[sm.s]!.drinks && e.fill) { const k = clamp(e.fill / FOES[sm.s]!.drinks!, 0, 1); for (let i = 0; i < 1 + k * 5; i++) { const a = Math.floor(time / 2 + i) * 2.7 + i; g.fillStyle = i % 2 ? '#ffffff' : '#6fd0ff'; g.fillRect(Math.round(X + Math.cos(a) * (10 + k * 12)), Math.round(Y - 34 + Math.sin(a) * (12 + k * 14)), 3, 3); } } // cheio, transborda
  if (e.ice) { const r = FOES[sm.s]!.radius + 6, top = m.ay - 18; g.fillStyle = '#8ccbe6'; g.globalAlpha = 0.42; g.beginPath(); for (const [px, py] of [[-r, 3], [-r - 2, -top * 0.5], [-r * 0.4, -top], [r * 0.5, -top * 0.94], [r + 3, -top * 0.45], [r, 4]] as const) g.lineTo(X + px, Y + py); g.closePath(); g.fill(); g.globalAlpha = 0.9; g.strokeStyle = e.ice < 24 && Math.floor(time / 3) % 2 ? '#ff9a8a' : '#ffffff'; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; }
}

/** Barrinha de vida, só depois do primeiro golpe. O chefe tem a dele no alto da tela. */
export function drawFoeBar(g: G, sm: Summon): void {
  const def = FOES[sm.s]!; if (def.boss || sm.hp >= def.hp || sm.hp <= 0) return;
  const w = def.big ? 64 : def.id === 'guardiao' ? 40 : 28, x = Math.round(sm.x - w / 2), y = Math.round(sm.y) + 7;
  g.fillStyle = '#140b12'; g.fillRect(x - 1, y - 1, w + 2, 5); g.fillStyle = '#e8863a'; g.fillRect(x, y, Math.ceil(w * clamp(sm.hp / def.hp, 0, 1)), 3);
}
/** Corpo a corpo de um inimigo: o rastro branco da lâmina quando a área bate. */
export function drawSlash(g: G, id: string, x: number, y: number, a: number, k: number): void {
  const r = spec(ZONES, id).radius + 6;
  g.save(); g.translate(Math.round(x), Math.round(y) - 14); g.rotate(a); g.globalAlpha = (1 - k) * 0.9;
  for (const [w, c] of [[7, '#8a2a1a'], [3, '#fff3d8']] as const) { g.strokeStyle = c; g.lineWidth = w * (1 - k * 0.6); g.beginPath(); g.ellipse(-r * 0.4, 0, r, r * 0.85, 0, -1.1 + k * 0.7, 1.1 * Math.min(1, 0.2 + k * 2.4)); g.stroke(); }
  g.restore();
}

/** Altura da mão erguida do Carcereiro, de onde a corrente desce enquanto gira. */
const HAND = 165;
/** A corrente esticada, elo por elo, com o peso na ponta. `turn` faz ela seguir girando entre um golpe e o próximo. */
export function drawChain(g: G, assets: Assets, x: number, y: number, a: number, k: number, length: number, turn: number, hot: boolean, hook = false): void {
  const m = FX['chain_link']!, base = hot ? 3 : 0, fade = turn ? 1 : 1 - Math.max(0, k - 0.55) / 0.45, at = a + turn * k;
  g.save(); g.globalAlpha = fade;
  // Perto da mão ela desce quase a prumo: os elos ficam mais juntos na medida do chão, para não abrir buraco.
  for (let i = 1, d = 5; d < length - 5; i++, d += turn ? 9 / Math.hypot(1, (2 * HAND * (1 - d / length)) / length) : 9) {
    const bend = turn ? -Math.sign(turn) * (d / length) ** 2 * 0.22 : Math.sin(d * 0.06 + k * 9) * 0.02 * (1 - k), q = at + bend, last = d > length - 15;
    blit(g, assets.fx, m, base + (last ? 2 : i % 2), Math.round(x + Math.cos(q) * d), Math.round(y - 18 - (turn ? HAND * (1 - d / length) ** 2 : 0) + Math.sin(q) * d), q + bend || 0.0001);
  }
  if (hook) blit(g, assets.fx, FX['gancho']!, 0, Math.round(x + Math.cos(at) * (length - 6)), Math.round(y - 18 + Math.sin(at) * (length - 6)), at || 0.0001);
  g.restore();
}

/** Portas: guardam quanto já desceram, para a animação não depender da simulação. */
export class Doors {
  private open: number[] = [];
  reset(): void { this.open = []; }
  /** 0 fechada, 4 toda no chão. */
  step(s: MatchState, dt: number): void { MAPS[s.map].objects.forEach((o, i) => { if (o.k !== 'door' && o.k !== 'grate') return; const to = s.obj[i]!.hp > 0 ? 0 : 4, now = this.open[i] ?? to; this.open[i] = now + clamp(to - now, -dt * 16, dt * 9); }); }
  frame(i: number): number { return Math.round(this.open[i] ?? 0); }
}
/** Pontes de raízes: cada pedaço guarda quando começou a crescer, e a ponte avança a partir do broto. */
export class Bridges {
  private since = new Map<number, number>();
  private fresh = true;
  reset(): void { this.since.clear(); this.fresh = true; }
  step(s: MatchState, clock: number): void {
    const { objects } = MAPS[s.map];
    objects.forEach((o, i) => { if (o.k !== 'gap' || s.obj[i]!.hp > 0) { this.since.delete(i); return; } if (this.since.has(i)) return;
      const root = objects.filter((b) => b.k === 'sprout' || b.k === 'relay' || b.k === 'stump' || b.k === 'pulley').reduce((d, b) => Math.min(d, Math.hypot(b.x - o.x, b.y - o.y)), 999); this.since.set(i, this.fresh ? -9 : clock + (root / TILE) * 0.09); });
    this.fresh = false;
  }
  /** Negativo enquanto o pedaço não começou. */
  frame(i: number, clock: number): number { const t = this.since.get(i); return t === undefined || clock < t ? -1 : Math.min(3, Math.floor((clock - t) * 9)); }
}
