import { DUNGEONS, FOES, type Foe, MAPS, type MatchState, PIPES, type Summon, TILE, bearOf, bending, chestOpen, embrace, foeClock, guarding, lidded, pipesLevel, smiling, sour } from '@bm/sim';
import { ATLAS, FOES as SPRITES, PROPS, type SpriteMeta, blit } from './assets.ts';
import { drawMage } from './mage-view.ts';
import type { Sheet } from './mor.ts';
import type { Stage } from './ult-view.ts';
import { drawUrsao, ursHug } from './ursao.ts';
import { drawHugArms, drawHugReach } from './ursao-fight.ts';

/** O que só o Parque Encantado tem na tela: a névoa, os rostos, o clique das câmeras, o guarda na guarita e os braços do Ursão. */
type G = CanvasRenderingContext2D;
type Put = (name: string, frame: number, dy?: number, alpha?: number) => void;
type Later = (y: number, draw: () => void) => void;
const TAU = Math.PI * 2, PINK = '#ff9cc4', PALE = '#ffe4ee', DARK = '#5a1840';
export const isPark = (s: MatchState): boolean => s.map === 'masmorra_parque';
/** O caldeirão ocupa um bloco de quatro por duas células. */
const POT = { x: 89 * TILE, y: 75 * TILE };

/** Móvel de cada sala, pela célula. Os blocos grandes são um desenho só, e a primeira célula o desenha. */
export function parkSolid(grid: readonly string[], ch: string, c: number, r: number): { sprite: string; frame: number; dx: number; dy: number } | null {
  if (ch === 'T') return { sprite: 'tall_parque', frame: (c + r) % 2, dx: 0, dy: 10 };
  const one = (sprite: string, dx = 0, dy = 12): { sprite: string; frame: number; dx: number; dy: number } => ({ sprite, frame: (c * 7 + r * 3) % (PROPS[sprite]?.n ?? 1), dx, dy });
  if (r >= 60 && r < 78 && c < 27) return { ...one('low_presentes'), frame: (c * 5 + r * 3) % 3 };
  if (r === 37 || r === 38) return c === 24 && r === 38 ? one('casinha_parque', 0, 15) : null;
  if (r === 73 || r === 74) return null; // o caldeirão tem estado, e entra em parkMarks
  let run = 0; while (grid[r]?.[c - run - 1] === 'o') run++; if (run % 2) return null;
  return one(r >= 94 && c >= 78 ? 'low_vazios' : r >= 94 && c >= 40 ? 'low_canteiro' : r >= 84 ? 'low_banca' : r >= 41 ? 'low_cisne' : 'low_banca', TILE / 2);
}
const roomAt = (s: MatchState, x: number, y: number): number => DUNGEONS[s.story!.dungeon].rooms.findIndex((r) => { const [a, b, w, h] = r.rect; return x > a * TILE && y > b * TILE && x < (a + w) * TILE && y < (b + h) * TILE; });
const face = (id: string): SpriteMeta | undefined => SPRITES[id];

/** Um objeto do capítulo. Falso quando não é daqui. */
export function parkObject({ assets, s, clock, light, g }: Stage, o: { k: string; x: number; y: number }, i: number, gate: number, put: Put, later: Later): boolean {
  const st = s.obj[i]!;
  switch (o.k) {
    case 'flask': put('frasco', st.hp > 0 ? Math.floor(clock * 5 + i) % 4 : 4, 12); if (st.hp > 0) light.add(o.x, o.y - 22, 84 + Math.sin(clock * 3 + i) * 10, PINK, 0.8); return true;
    case 'valve': {
      const on = !st.v; put('torneira', on ? 0 : 1, 12); if (!on) return true;
      light.add(o.x, o.y - 24, 70 + (guarding(s) ? 34 + Math.sin(clock * 8) * 14 : 0), '#ff6a6a', 0.8);
      if (guarding(s)) later(o.y + 13, () => mark(g, o.x, o.y - 62 + Math.sin(clock * 5) * 4)); return true;
    }
    case 'keeper': { // ele só aparece na janela depois da última onda; quando abre a porta, vai para casa
      const open = st.v > 0; put('guarita', open ? 1 : 0, 14); light.add(o.x, o.y - 40, open ? 120 : 60, open ? '#ffd0a0' : PINK, 0.8);
      if (st.v === 1 || st.v === 2) later(o.y + 14.1, () => {
        const m = face(st.v === 1 ? 'guarda_porta' : 'guarda_porta_amargo'), sheet = assets.extra('foes'); if (!m || !sheet) return;
        g.save(); g.beginPath(); g.rect(o.x - 17, o.y - 44, 34, 33); g.clip(); g.drawImage(sheet, m.x + (Math.floor(clock * 2) % 2) * m.w, m.y, m.w, m.h, Math.round(o.x - m.ax), Math.round(o.y + 24 - m.ay), m.w, m.h); g.restore();
        if (st.v === 2) kissHeart(g, o.x, o.y - 96, clock); else grin(g, o.x, o.y - 96, clock);
      });
      return true;
    }
    case 'door': put('grade_parque', gate, 14); return true;
    case 'fire': put('fogo_rosa', st.v > 0 ? 1 + (Math.floor(clock * 10) % 6) : 0, 8); if (st.v > 0) light.add(o.x, o.y - 24, 190 + Math.sin(clock * 9) * 8, '#ff8ab4', 0.95); return true;
    case 'cage': { // ela escreve de costas para a porta, na mesa que pôs para dois
      const up = st.hp > 0; put('mesa_bolo', up ? 0 : 1, 16); light.add(o.x, o.y - 10, up ? 170 : 90, '#ffb0c8', 0.85);
      if (up) later(o.y + 26, () => { const pen = Math.floor(clock * 5) % 7; drawMage(g, assets, 'amora', { anim: 'idle', frame: Math.floor(clock * 3) % 4, dir: 4, off: 0, flip: false }, o.x, o.y + 26); if (pen < 2) { g.fillStyle = '#fff4ec'; g.fillRect(Math.round(o.x + 13 + pen * 2), Math.round(o.y - 6 - pen), 2, 6); } });
      return true;
    }
    default: return false;
  }
}
/** Uma seta que diz "aqui". */
function mark(g: G, x: number, y: number): void { for (const [k, c] of [[3, '#1c0a1a'], [0, '#ffe08a']] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(x - 9 - k, y - k); g.lineTo(x + 9 + k, y - k); g.lineTo(x, y + 12 + k * 1.4); g.fill(); } }
function heartPath(g: G, x: number, y: number, r: number): void { g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.9, y - r * 1.4, x, y - r * 0.45); g.bezierCurveTo(x + r * 0.9, y - r * 1.4, x + r * 1.7, y - r * 0.2, x, y + r); }
/** Coração vazio que pisca: agora o Beijo pega. */
export function kissHeart(g: G, x: number, y: number, clock: number, r = 7): void { const k = 1 + Math.sin(clock * 9) * 0.14; heartPath(g, Math.round(x), Math.round(y), r * k); g.lineJoin = 'round'; g.strokeStyle = DARK; g.lineWidth = 5; g.stroke(); g.strokeStyle = Math.floor(clock * 6) % 2 ? '#ffffff' : '#ff7aa8'; g.lineWidth = 2; g.stroke(); }
/** O sorriso do perfume: igual em todos eles. */
function grin(g: G, x: number, y: number, clock: number): void { const X = Math.round(x), Y = Math.round(y + Math.sin(clock * 3) * 1.5); g.fillStyle = DARK; g.beginPath(); g.arc(X, Y, 8, 0, TAU); g.fill(); g.fillStyle = '#ffc4d8'; g.beginPath(); g.arc(X, Y, 6.5, 0, TAU); g.fill(); g.fillStyle = DARK; g.fillRect(X - 3, Y - 3, 2, 3); g.fillRect(X + 2, Y - 3, 2, 3); g.strokeStyle = DARK; g.lineWidth = 1.5; g.beginPath(); g.arc(X, Y + 0.5, 4, 0.2, Math.PI - 0.2); g.stroke(); }
/** O rabisco de quem ficou amargo e mais rápido. */
function scowl(g: G, x: number, y: number, clock: number): void { const j = Math.floor(clock * 12) % 2; for (const [w, c] of [[5, '#1c0a1a'], [2, '#ff5a4a']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < 5; i++) g.lineTo(x - 9 + i * 4.5, y + (i % 2 ? -5 : 4) + (j && i % 2 ? -2 : 0)); g.stroke(); } }

/** A roupa que a névoa deixa no chão: um disco de borda dura, para se saber quem está dentro. */
function cloud(g: G, x: number, y: number, r: number, left: number, clock: number): void {
  const k = Math.min(1, left / 20), wob = (a: number): number => r * (0.985 + 0.015 * Math.sin(a * 9 + clock * 2)); g.save(); g.globalAlpha = 0.34 * k; g.fillStyle = '#ff8ab8'; g.beginPath(); for (let i = 0; i <= 48; i++) { const a = (i / 48) * TAU; g.lineTo(x + Math.cos(a) * wob(a), y + Math.sin(a) * wob(a)); } g.fill();
  g.globalAlpha = 0.95 * (left < 45 && Math.floor(clock * 8) % 2 ? 0.4 : k); g.strokeStyle = DARK; g.lineWidth = 5; g.stroke(); g.strokeStyle = PALE; g.lineWidth = 2; g.stroke();
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); puffs(g, x, y, r, r, clock, 9, k); g.restore();
}
function puffs(g: G, x: number, y: number, rx: number, ry: number, clock: number, n: number, k: number): void { for (let i = 0; i < n; i++) { const a = i * 2.4 + clock * 0.24, d = 0.25 + ((i * 37) % 60) / 85; g.globalAlpha = 0.16 * k; g.fillStyle = i % 2 ? '#ffffff' : '#ffb0d0'; g.beginPath(); g.ellipse(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, 26 + (i % 3) * 9, 17 + (i % 3) * 5, 0, 0, TAU); g.fill(); } }

const sheetOf = (stage: Stage): Sheet | null => { const img = stage.assets.extra('ursao'); return img ? { img, meta: ATLAS.ursao, k: 1 } : null; };
/** Por baixo de todos: perfume, cones das câmeras e a parede de braços. */
export function parkGround(stage: Stage): void {
  const { g, s, clock, light, cam, frac } = stage, st = s.story; if (!st) return;
  for (const m of st.mist ?? []) { cloud(g, m.x, m.y, m.r, m.t - s.tick, clock); light.add(m.x, m.y, m.r * 1.2, PINK, 0.5); }
  const lvl = pipesLevel(s), room = st.at >= 0 ? DUNGEONS[st.dungeon].rooms[st.at] : undefined;
  if (room && lvl) { // a sala inteira: primeiro o contorno pisca com o apito, depois enche
    const [a, b, w, h] = room.rect, x = a * TILE, y = b * TILE, W = w * TILE, H = h * TILE; g.save();
    if (lvl === 2) { g.globalAlpha = 0.34; g.fillStyle = '#ff8ab8'; g.fillRect(x, y, W, H); g.beginPath(); g.rect(x, y, W, H); g.clip(); puffs(g, x + W / 2, y + H / 2, W * 0.62, H * 0.62, clock, 26, 1); light.add(cam.x + cam.w / 2, cam.y + cam.h / 2, 420, PINK, 0.4); }
    else if (Math.floor(clock * 7) % 2) { const q = 1 - (PIPES.every - PIPES.time - (s.ft % PIPES.every)) / PIPES.warn; g.globalAlpha = 0.1 + q * 0.14; g.fillStyle = '#ff8ab8'; g.fillRect(x, y, W, H); }
    g.globalAlpha = 1; g.strokeStyle = lvl === 2 ? PALE : '#ff7aa8'; g.lineWidth = 3; g.setLineDash([12, 7]); g.lineDashOffset = -clock * 30; g.strokeRect(x + 2, y + 2, W - 4, H - 4); g.restore();
  }
  for (const sm of s.sums) if (sm.s === 'camera' && sm.e) cone(g, sm as Summon & { e: Foe }, clock);
  const bear = bearOf(s), a = embrace(s), sheet = sheetOf(stage); if (!bear || !a) return;
  if (sheet) drawHugArms(g, sheet, s, bear, frac);
  // O pesponto: é ele que segura, e não o pano. Vermelho quando o próximo aperto é o último.
  const h = st.hug!, tight = h.to >= 3, x = Math.round(a.x - a.half), w = Math.round(a.half * 2), top = Math.round(a.top), b = Math.round(a.bottom); g.save(); g.setLineDash([14, 9]);
  for (const [lw, c] of [[7, '#1c0a1a'], [3, tight && Math.floor(clock * 6) % 2 ? '#ff4a4a' : '#ffe4ee']] as const) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x, top); g.lineTo(x, b); g.lineTo(x + w, b); g.lineTo(x + w, top); g.stroke(); } g.restore();
}
/** O que a câmera vê, e os três cliques antes do flash. */
function cone(g: G, sm: Summon & { e: Foe }, clock: number): void {
  const at = foeClock(sm), snap = at?.act.snap; if (!snap || at.t >= 0) return; const k = 1 + at.t / at.act.windup, clicks = Math.min(3, 1 + Math.floor(k * 3)), beat = (k * 3) % 1, x = sm.x, y = sm.y;
  g.save(); g.beginPath(); g.moveTo(x, y); g.arc(x, y, snap.range, sm.f - snap.half, sm.f + snap.half); g.closePath(); g.globalAlpha = 0.1 + clicks * 0.06 + (beat < 0.25 ? 0.14 : 0); g.fillStyle = '#fff0c0'; g.fill();
  g.globalAlpha = 0.95; for (const [w, c] of [[5, '#1c0a1a'], [2, clicks === 3 ? '#ff4a4a' : '#ffe08a']] as const) { g.strokeStyle = c; g.lineWidth = w; g.setLineDash([9, 6]); g.lineDashOffset = -clock * 20; g.stroke(); } g.setLineDash([]);
  for (let i = 0; i < 3; i++) { const a = sm.f + (i - 1) * 0.2, X = x + Math.cos(a) * 92, Y = y + Math.sin(a) * 92; g.fillStyle = '#1c0a1a'; g.beginPath(); g.arc(X, Y, 8, 0, TAU); g.fill(); g.fillStyle = i < clicks ? (clicks === 3 ? '#ff4a4a' : '#ffe08a') : '#6a4a60'; g.beginPath(); g.arc(X, Y, 5.5, 0, TAU); g.fill(); } g.restore();
}
/** Ordenado com os personagens: os rostos, o caldeirão, o vapor da ilha e a pata que sai da parede. */
export function parkMarks(stage: Stage, later: Later): void {
  const { g, s, clock, light, assets, cam, frac } = stage, st = s.story; if (!st) return;
  const cook = DUNGEONS[st.dungeon].rooms.findIndex((r) => r.id === 'cartas'), kitchen = DUNGEONS[st.dungeon].rooms[cook], out = st.rooms[cook] === 2 || s.obj.some((ob, i) => ob.v > 1 && roomKeeper(s, i, cook));
  if (cam.sees(POT.x, POT.y, 200)) { const n = out ? 4 : Math.floor(clock * 7) % 4; later(POT.y + 2, () => blit(g, assets.props, PROPS['caldeirao']!, n, POT.x, POT.y)); light.add(POT.x, POT.y - 50, out ? 60 : 200 + Math.sin(clock * 8) * 10, '#ff9a6a', out ? 0.4 : 0.95); }
  const isle = kitchen?.island; if (isle && !guarding(s) && st.rooms[cook] !== 2 && cam.sees((isle[0] + 2) * TILE, (isle[1] + 3) * TILE, 220)) { // coberta de vapor até a última onda
    const [a, b, w, h] = isle; later((b + h) * TILE + 8, () => { g.save(); for (let i = 0; i < 22; i++) { const q = (clock * 0.22 + i * 0.137) % 1, x = (a + ((i * 37) % 100) / 100 * w) * TILE, y = (b + ((i * 61) % 100) / 100 * h) * TILE - q * 40; g.globalAlpha = 0.34 * Math.sin(q * Math.PI); g.fillStyle = i % 3 ? '#ffffff' : '#ffd0e4'; g.beginPath(); g.ellipse(x, y, 34, 24, 0, 0, TAU); g.fill(); } g.restore(); });
  }
  const kisser = s.mages.some((m) => m.kind === 'amora' && !m.dead) && (st.duo || s.mages[st.lead].kind === 'amora');
  for (const sm of s.sums) { const e = sm.e, def = FOES[sm.s]!; if (!e || !def.heart || e.rise > 0 || !cam.sees(sm.x, sm.y, 60) || lidded(sm)) continue; const y = sm.y - (sm.s === 'cavalinho' ? 84 : sm.s === 'caixa' ? 50 : 66); later(sm.y + 40, () => { if (smiling(sm)) grin(g, sm.x, y, clock); else { if (sour(sm)) scowl(g, sm.x, y, clock); if (kisser && !e.st.some((q) => q.k === 'charm')) kissHeart(g, sm.x, y - (sour(sm) ? 15 : 0), clock + sm.id, 5); } }); }
  const bear = bearOf(s), sheet = sheetOf(stage), hug = st.hug; if (!sheet) return;
  if (!bear && st.over === 'vitoria' && hug?.part === 3) { // ele fica sentado, com quem entrou no abraço entre os braços
    later(hug.y + 30, () => { g.save(); g.translate(Math.round(hug.x), Math.round(hug.y)); drawUrsao(g, sheet, { ...ursHug(clock * 0.5, 1), eyes: 1, smile: 0, heat: 0, spent: true }); g.restore(); }); light.add(hug.x, hug.y - 90, 260, '#ffd0e4', 0.9);
  }
  if (!bear) return;
  const arm = drawHugReach(g, sheet, s, bear, frac); if (arm) later(arm.y, arm.draw);
  if (bending(s)) later(bear.y + 60, () => kissHeart(g, bear.x, bear.y - 300 + Math.sin(clock * 4) * 4, clock, 15));
  light.add(bear.x, bear.y - 138, chestOpen(s) ? 230 : 120, '#ff9a5a', chestOpen(s) ? 1 : 0.6);
}
const roomKeeper = (s: MatchState, i: number, room: number): boolean => { const o = MAPS[s.map].objects[i]!; return o.k === 'keeper' && roomAt(s, o.x, o.y) === room; };

