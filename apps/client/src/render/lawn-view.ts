import { DUNGEONS, LAWN, MAPS, type MageId, type MatchState, RELICS, type Soul, SOUL_FULL, SOUL_RISE, TICK_RATE, TILE, secs } from '@bm/sim';
import { ATLAS, type Assets, FX, PROPS, type SpriteMeta, blit } from './assets.ts';
import { BAR_PLAIN, BAR_POSES, type BarPose, LIGHTS, barIdle, barMix, barWalk, drawBarao, baronSheet } from './barao.ts';
import { drawMage, drain } from './mage-view.ts';
import { clamp01 } from './mor.ts';
import type { Stage } from './ult-view.ts';

/** O que só o Gramado tem na tela: rodas e canos, sebes, as luzes da recusa, o duelo de 2017 e a caminhada até o cais. */
type G = CanvasRenderingContext2D;
type Later = (y: number, draw: () => void) => void;
const TAU = Math.PI * 2, BLUE = '#8fd8ff', RED = '#ff5a3c', BOTH = '#ffe08a';
export const GR = ATLAS.gramado_jogo as Record<string, SpriteMeta>;
export const isLawn = (s: MatchState): boolean => s.map === 'masmorra_gramado';
/** Depois do duelo ninguém mais luta: o Barão anda sem barra de vida. */
export const lawnCalm = (s: MatchState): boolean => { const k = s.story?.lawn?.stage; return k === 'mais' || k === 'volta' || k === 'cais'; };
/** O miolo de 2017 na tela: no duelo e no passo que vem depois dele. */
export const inDuel = (s: MatchState): boolean => { const k = s.story?.lawn?.stage; return isLawn(s) && (k === 'duelo' || k === 'mais'); };
const ROOMS = DUNGEONS.gramado.rooms, MAKERS: readonly MageId[] = ['ignara', 'nivea', 'voltaire', 'cronos', 'amora'];
const roomAt = (x: number, y: number): (typeof ROOMS)[number] | undefined => ROOMS.find((r) => { const [a, b, w, h] = r.rect; return x > a * TILE && y > b * TILE && x < (a + w) * TILE && y < (b + h) * TILE; });
/** Símbolo de cada roda com desenho, na ordem dos quadros de `gr_posto`. */
const signOf = (x: number, y: number): number => { const r = roomAt(x, y); return r?.id === 'gramado' ? LAWN.sockets.findIndex((o) => o.x === x && o.y === y) : r?.post === 'roberson' ? 5 : MAKERS.indexOf(r?.post ?? 'ignara'); };
const SIGN_LIGHT = [...LIGHTS, BLUE] as const;
const put = (g: G, assets: Assets, name: string, frame: number, x: number, y: number, rot = 0, scale = 1): void => { const img = assets.extra('gramado_jogo'), m = GR[name]; if (img && m) blit(g, img, m, frame, x, y, rot, scale); };

/** O gramado inteiro, em pontos do mapa, e o quanto um ponto está dentro dele: lá fora é dia, e dentro das alas, latão. */
const GALLERY = ROOMS.findIndex((r) => r.id === 'galeria');
const OPEN = ROOMS.find((r) => r.id === 'gramado')!.rect;
export const outdoors = (x: number, y: number): number => { const [a, b, w, h] = OPEN; return clamp01(1 - Math.max(a * TILE - x, x - (a + w) * TILE, b * TILE - y, y - (b + h) * TILE, 0) / 160); };
const blend = (a: string, b: string, k: number): string => { const n = (c: string, i: number): number => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16); return `#${[0, 1, 2].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * k).toString(16).padStart(2, '0')).join('')}`; };
/** Sol alto na primeira luta; baixando no duelo; rente à grama em "Mais uma" e na volta. */
export function lawnAmbient(s: MatchState, x: number, y: number): string { const st = s.story?.lawn?.stage, sun = st === 'duelo' ? '#f0cfa4' : st === 'mais' ? '#e6b48c' : st === 'volta' || st === 'cais' ? '#dca884' : st === 'roda' ? '#8c86a0' : '#f4f0da'; return blend(st === 'volta' || st === 'cais' ? '#a08890' : '#a2949a', sun, outdoors(x, y)); }

// ---- paredes e móveis
export interface LawnSolid { x: number; y: number; sprite: string; frame: number }
const FACES = [0, 1, 0, 2, 1, 0, 4, 1, 3, 0, 7, 1, 0, 5, 2, 1, 6, 0, 4, 1];
export function lawnSolid(grid: readonly string[], ch: string, c: number, r: number): LawnSolid | null {
  const x = c * TILE + 16, y = r * TILE + 16; if (ch === '#') return { x: c * TILE, y: (r + 1) * TILE, sprite: 'gr_parede', frame: (grid[r + 1]?.[c] ?? '#') === '#' ? 0 : FACES[(c * 7 + r * 3) % FACES.length]! };
  const room = roomAt(x, y)?.id; if (room === 'calor') return grid[r + 1]?.[c] !== 'o' && grid[r]![c - 1] !== 'o' ? { x: x + 16, y: y + 14, sprite: 'gr_caldeira', frame: -1 } : null;
  if (room === 'cais') return { x, y: y + 12, sprite: 'gr_caixas', frame: [0, 1, 0, 2][c % 4]! };
  if (room === 'estufa' && grid[r]![c + 1] !== 'o' && grid[r]![c - 1] !== 'o') return { x, y: y + 10, sprite: 'gr_regador', frame: 0 };
  if (grid[r]![c - 1] === 'o') return null;
  return { x: x + 16, y: y + 12, sprite: room === 'lembrancas' ? 'gr_lagrimas' : room === 'horas' ? 'gr_bancada' : 'gr_mudas', frame: room === 'lembrancas' ? r % 2 : 0 };
}
/** Enfeites sem corpo: as máscaras da galeria, os quepes, os postes do cais e as mudas do canteiro. */
export const LAWN_EXTRAS: readonly LawnSolid[] = ([
  ...[73.5, 75.4, 77.2, 82.6, 84.6, 86.6, 88.6, 90.6].map((c, i) => ['gr_mascara', c, 54.98, i === 7 ? 4 : i % 4] as const),
  ['gr_ganchos', 37.5, 73.96, 0], ['gr_ganchos', 77.5, 32.96, 0], ['gr_ganchos', 99, 54.96, 0], ['gr_poste', 34.8, 84.4, 0], ['gr_poste', 58.2, 84.4, 0], ...[69.5, 71, 72.5, 74, 75.5].map((c) => ['gr_mudas', c, 76.1, 1] as const), ['gr_regador', 76.9, 76.2, 0],
] as const).map(([sprite, c, r, frame]) => ({ x: c * TILE, y: r * TILE, sprite, frame }));
export function drawLawnSolid(g: G, assets: Assets, o: { x: number; y: number; sprite: string; frame?: number }, clock: number): void { put(g, assets, o.sprite, o.sprite === 'gr_caldeira' ? Math.floor(clock * 6) % 4 : o.frame ?? 0, o.x, o.y); }

// ---- objetos
const ring = (g: G, x: number, y: number, r: number, c: string, w = 2, a = 1): void => { g.globalAlpha = a * 0.6; g.strokeStyle = '#0a0610'; g.lineWidth = w + 2; g.beginPath(); g.ellipse(x, y, r, r * 0.62, 0, 0, TAU); g.stroke(); g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.stroke(); g.globalAlpha = 1; };
/** Uma seta que diz "aqui". */
function arrow(g: G, x: number, y: number, c: string): void { for (const [k, q] of [[3, '#0a0610'], [0, c]] as const) { g.fillStyle = q; g.beginPath(); g.moveTo(x - 9 - k, y - k); g.lineTo(x + 9 + k, y - k); g.lineTo(x, y + 12 + k * 1.4); g.fill(); } }
/** Grama lisa por baixo do chão desenhado: se um pedaço dele não abrir no aparelho, a luta ainda tem campo. */
export function lawnBase(g: G): void { const [a, b, w, h] = OPEN; g.fillStyle = '#2f6a26'; g.fillRect(a * TILE, b * TILE, w * TILE, h * TILE); }
/** Por baixo de todos: o que está deitado no chão. */
export function lawnGround(stage: Stage): void {
  const { g, s, assets, clock, light, cam } = stage, l = s.story?.lawn; if (!l) return; const map = MAPS[s.map], wait = l.idle > secs(20) && Math.floor(clock * 4) % 2 === 0;
  map.objects.forEach((o, i) => {
    if ((o.k !== 'wheel' && o.k !== 'post') || !cam.sees(o.x, o.y, 60)) return; const v = s.obj[i]!.v;
    if (o.k === 'wheel') {
      const c = v === 1 ? BLUE : v === 2 ? RED : BOTH; put(g, assets, 'gr_roda', v ? Math.floor(clock * 9) % 4 : 0, o.x, o.y); light.add(o.x, o.y, v ? 64 : 42, v ? c : '#c8c0d8', v ? 0.8 : 0.45);
      if (v) { ring(g, o.x, o.y, 30 + Math.sin(clock * 8) * 1.5, c, 3); for (const q of v === 3 ? [BLUE, RED] : [c]) { const a = clock * 4 + (q === RED ? Math.PI : 0); g.fillStyle = q; for (let k = 0; k < 3; k++) { g.globalAlpha = 1 - k * 0.3; g.fillRect(Math.round(o.x + Math.cos(a - k * 0.25) * 30) - 2, Math.round(o.y + Math.sin(a - k * 0.25) * 18.6) - 2, 5, 4); } g.globalAlpha = 1; } } else if (wait && s.story!.at >= 0 && roomAt(o.x, o.y) === ROOMS[s.story!.at]) ring(g, o.x, o.y, 32, BOTH, 3);
      return;
    }
    const k = signOf(o.x, o.y), c = SIGN_LIGHT[k]!, lawn = k < 5 && outdoors(o.x, o.y) === 1; if (k === 5) return; // a boia do cais fica de pé na água
    put(g, assets, 'gr_posto', (v ? 6 : 0) + k, o.x, o.y); if (v) light.add(o.x, o.y, 78 + Math.sin(clock * 4) * 8, c, 0.85);
    if (!lawn) { if (!v) put(g, assets, 'gr_tampa', 0, o.x, o.y); else if (v === 1) { ring(g, o.x, o.y, 32 + Math.sin(clock * 5) * 3, c, 2, 0.9); put(g, assets, 'gr_tampa', 2, o.x, o.y); } return; }
    if (v === 1) { const q = clamp01((l.baron?.t ?? 0) / secs(0.8)); for (const n of [0, 0.5]) { const u = (clock * 0.9 + n) % 1; ring(g, o.x, o.y, 30 + u * 26, c, 3, (1 - u) * q); } } // o próximo
    if (v === 2) ring(g, o.x, o.y, 33 + Math.sin(clock * 20) * 1.5, RED, 3);
    if (v === 3) { ring(g, o.x, o.y, 33, BLUE, 4); for (let n = 0; n < 4; n++) { const a = n * (TAU / 4) + Math.PI / 4; g.fillStyle = '#ffffff'; g.fillRect(Math.round(o.x + Math.cos(a) * 33) - 3, Math.round(o.y + Math.sin(a) * 20.5) - 3, 6, 6); } }
  });
  if (l.stage === 'duelo' || l.stage === 'mais' || l.stage === 'volta') dusk(g, s, l.stage === 'duelo' ? 26 : 48);
  if (l.ring) refusal(stage);
}
/** A sombra comprida da sebe e dos dois, com o sol vindo da esquerda. */
function dusk(g: G, s: MatchState, len: number): void {
  const [x, y, w, h] = LAWN.green; g.save(); g.globalAlpha = 0.24; g.fillStyle = '#1a1430'; g.fillRect(x, y, len, h); g.fillRect(x + w + TILE, y - TILE, len, h + TILE * 2); g.fillRect(x + len, y, w - len, 10);
  for (const m of s.mages) if (!m.ghost && !m.dead) { g.beginPath(); g.ellipse(m.x + len * 0.85, m.y + 2, len * 0.95, 7, 0, 0, TAU); g.fill(); } g.restore();
}
/** A roda da recusa: um círculo que aceita que se saia dele, e cinco luzes na grama. */
function refusal({ g, s, clock, light, cam }: Stage): void {
  const q = s.story!.lawn!.ring!; g.save(); g.globalAlpha = 0.42; g.fillStyle = '#140f26'; g.beginPath(); g.rect(cam.x - 9, cam.y - 9, cam.w + 18, cam.h + 18); g.arc(q.x, q.y, q.r, 0, TAU, true); g.fill(); g.restore();
  g.save(); g.globalAlpha = 0.8; g.strokeStyle = '#ffe6c0'; g.lineWidth = 2; g.setLineDash([10, 8]); g.lineDashOffset = clock * 14; g.beginPath(); g.arc(q.x, q.y, q.r, 0, TAU); g.stroke(); g.restore(); light.add(q.x, q.y, 250, '#fff0d8', 0.5);
  q.parts.forEach((p, i) => { const c = LIGHTS[i]!; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = c; for (const [r, a] of [[34, 0.1], [22, 0.16], [11, 0.3]] as const) { g.globalAlpha = a * (0.6 + p.k); g.beginPath(); g.ellipse(p.x, p.y, r + p.k * 8, (r + p.k * 8) * 0.62, 0, 0, TAU); g.fill(); } g.restore(); light.add(p.x, p.y, 74 + p.k * 40, c, 0.9); });
}

/** Um mago visto de longe, no tamanho da luta, a partir do cartaz que já está na memória. Guarda um desenho de cada. */
const faint = new Map<MageId, HTMLCanvasElement>(), tmp = document.createElement('canvas'); tmp.width = tmp.height = ATLAS.frame;
function appear(g: G, assets: Assets, who: MageId, x: number, y: number, alpha: number, gray: number): void {
  const F = ATLAS.frame, big = ATLAS.big, C = F * big.scale; let c = faint.get(who);
  if (!c) { c = document.createElement('canvas'); c.width = c.height = F; const q = c.getContext('2d')!; q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; q.drawImage(assets.big[who], (big.anims.idle.at % big.cols) * C, Math.floor(big.anims.idle.at / big.cols) * C, C, C, 0, 0, F, F); faint.set(who, c); }
  let src = c; if (gray > 0) { const t = tmp.getContext('2d')!; t.globalCompositeOperation = 'copy'; t.globalAlpha = 1; t.drawImage(c, 0, 0); drain(t, c, 0, 0, F, F, gray); src = tmp; }
  g.globalAlpha = alpha; g.drawImage(src, Math.round(x - ATLAS.footX), Math.round(y - ATLAS.footY)); g.globalAlpha = 1;
}

/** Um objeto do capítulo. Falso quando não é daqui. */
export function lawnObject(stage: Stage, o: { k: string; x: number; y: number }, i: number, gate: number, later: Later): boolean {
  const { assets, s, clock, light, g } = stage, st = s.obj[i]!, l = s.story!.lawn!, draw = (name: string, f: number, dy: number, dx = 0): void => later(o.y + dy, () => put(g, assets, name, f, o.x + dx, o.y + dy));
  switch (o.k) {
    case 'wheel': return true;
    case 'post': {
      const k = signOf(o.x, o.y), r = roomAt(o.x, o.y); if (k === 5) { if (st.v < 2) { draw('gr_boia', st.v, 0); if (st.v) { light.add(o.x, o.y, 80, BLUE, 0.9); later(o.y + 1, () => arrow(g, o.x, o.y - 48 + Math.sin(clock * 5) * 4, BLUE)); } return true; } draw('gr_barca', Math.floor(clock * 1.5) % 2, 8, 6); light.add(o.x, o.y - 20, 150, '#9fe0ff', 0.9); }
      else if (st.v === 1 && r?.id !== 'gramado') later(o.y + 30, () => arrow(g, o.x, o.y - 40 + Math.sin(clock * 5) * 4, SIGN_LIGHT[k]!));
      if (st.v === 2 && r?.post) { const who = r.post; light.add(o.x, o.y - 24, 100, SIGN_LIGHT[k]!, 0.9); later(o.y + 9, () => drawMage(g, assets, who, { anim: 'idle', frame: Math.floor(clock * 5 + i) % 4, dir: 0, off: 0, flip: false }, o.x, o.y + (k === 5 ? 1 : 2))); }
      return true;
    }
    case 'jet': {
      const r = roomAt(o.x, o.y); if (!r?.steam || r.hand) { if (r?.hand) draw('gr_cano', 0, 12); return true; } const p = r.steam.find((q) => q.jet[0] === Math.floor(o.x / TILE) && q.jet[1] === Math.floor(o.y / TILE)), right = !!p && Math.cos(p.face) > 0, age = s.tick - st.t, hot = (st.v === 1 || st.v === 2) && age >= 0;
      const f = !hot ? 0 : age < 21 ? 1 : age < 36 ? 2 : 0, shake = f === 1 ? Math.sin(clock * 60) : 0; later(o.y + 16, () => { g.save(); g.translate(o.x + (right ? -4 : 4) + shake, o.y + 16); if (right) g.scale(-1, 1); put(g, assets, 'gr_boca', f, 0, 0); g.restore(); });
      if (st.v) light.add(o.x, o.y, 60, st.v === 1 ? BLUE : RED, 0.8); if (f === 2) later(o.y + 30, () => steam(g, assets, light, o.x, o.y, p?.face ?? 0, reach(s, o, p?.face ?? 0), (age - 21 + stage.frac) / 15, st.v === 1)); return true;
    }
    case 'hedge': {
      const green = outdoors(o.x, o.y) === 1, up = st.hp > 0; if (green && !up) return true; // as passagens do gramado
      draw('gr_sebe', (green ? 5 : 0) + (up ? (Math.floor(o.x / TILE) * 3 + Math.floor(o.y / TILE) * 5) % 4 : 4), up ? 0 : -6); return true;
    }
    case 'booth': draw('gr_cabine', st.v, 14); light.add(o.x, o.y - 46, st.v ? 100 : 76, '#ffd890', 0.8); if (st.v === 1) later(o.y + 15, () => heart(g, o.x, o.y - 94, clock)); return true;
    case 'relay': draw('gr_sino', st.v ? 1 + (Math.floor(clock * 14) % 3) : 0, 12); light.add(o.x, o.y - 20, l.up && !st.v ? 90 + Math.sin(clock * 5) * 14 : 56, '#ffe08a', 0.7); if (l.up && !st.v) later(o.y + 13, () => arrow(g, o.x, o.y - 54 + Math.sin(clock * 5) * 4, '#ffe95e')); return true;
    case 'stump': draw('gr_toco', st.v ? 1 : 0, 12); if (l.up && !st.v) { light.add(o.x, o.y - 10, 90, '#d59bff', 0.8); later(o.y + 13, () => arrow(g, o.x, o.y - 42 + Math.sin(clock * 5) * 4, '#d59bff')); } return true;
    case 'rime': if (st.hp > 0) { draw('gr_gelo', (Math.floor(o.x / TILE) + Math.floor(o.y / TILE) * 2) % 3, 14); light.add(o.x, o.y - 12, 40, '#c8e0f0', 0.35); if (l.up) light.add(o.x, o.y - 12, 60, '#ff9a4a', 0.35 + 0.2 * Math.sin(clock * 4)); } return true;
    case 'letter': if (roomAt(o.x, o.y)?.id === 'estufa') { draw('gr_ordem', Math.floor(clock * 3) % 4, 10); light.add(o.x, o.y - 14, st.hp > 0 ? 70 : 44, '#fff0d0', 0.7); } else draw('gr_placa', 0, 12); return true;
    case 'door': draw('gr_porta', gate, 14); return true;
    default: return false;
  }
}
/** Coração vazio que pisca: agora o Beijo pega. */
function heart(g: G, x: number, y: number, clock: number): void { const r = 7 + Math.sin(clock * 9); g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.9, y - r * 1.4, x, y - r * 0.45); g.bezierCurveTo(x + r * 0.9, y - r * 1.4, x + r * 1.7, y - r * 0.2, x, y + r); g.lineJoin = 'round'; g.strokeStyle = '#5a1840'; g.lineWidth = 5; g.stroke(); g.strokeStyle = Math.floor(clock * 6) % 2 ? '#ffffff' : '#ff7aa8'; g.lineWidth = 2; g.stroke(); }
/** Até onde o vapor vai: a primeira sebe de pé, ou a parede. */
function reach(s: MatchState, o: { x: number; y: number }, face: number): number {
  const map = MAPS[s.map], dx = Math.cos(face); let d = 24; for (; d < 1100; d += 8) { const c = Math.floor((o.x + dx * d) / TILE), r = Math.floor(o.y / TILE); if ((map.grid[r]?.[c] ?? '#') === '#') break; const k = map.objects.findIndex((h) => h.k === 'hedge' && Math.floor(h.x / TILE) === c && Math.floor(h.y / TILE) === r); if (k >= 0 && s.obj[k]!.hp > 0) break; } return d;
}
/** O jato, rolo por rolo: branco no meio e a cor de quem ele serve na borda. */
function steam(g: G, assets: Assets, light: Stage['light'], x: number, y: number, a: number, len: number, k: number, mine: boolean): void {
  const n = Math.ceil(len / 24), edge = mine ? BLUE : '#ff8a70', fade = clamp01((1 - k) * 3); g.globalAlpha = fade * 0.92;
  for (let i = 0; i < n; i++) { const d = i * 24 + 14, q = clamp01(k * 6 - d / 380); if (q <= 0) continue; const v = Math.sin(i * 1.9) * 10, f = Math.min(3, Math.floor(k * 3.4 + ((i * 7) % 3) * 0.35)); put(g, assets, 'gr_vapor', f + (mine ? 0 : 4), Math.round(x + Math.cos(a) * d), Math.round(y - 14 + Math.sin(a) * d + v - k * 18), 0, (i * 5) % 3 ? 1 : 0.8); } g.globalAlpha = 1;
  for (let d = 40; d < len; d += 120) light.add(x + Math.cos(a) * d, y - 10, 90, edge, 0.7 * fade);
}

/** O Barão do duelo e da volta: o mesmo homem, no corpo de `mages[1]`. `go`: px por segundo. */
export function plainBaron(s: MatchState, clock: number, go: number): BarPose {
  const l = s.story!.lawn!, m = s.mages[1], d = l.duel, a = (m.aim / 512) * Math.PI, right = Math.cos(a) >= 0, walk = l.stage === 'volta' || l.stage === 'cais', dir = walk ? (Math.abs(m.vx) > 8 ? (m.vx > 0 ? 1 : -1) : 1) : right ? 1 : -1, back = !walk && Math.sin(a) < -0.72;
  const face = walk ? (Math.floor(clock * 2.3) % 9 === 0 ? 'nua_pisca' : 'nua') : d && d.won >= 0 ? 'metade' : d?.mask ? (Math.floor(clock * 2.3) % 9 === 0 ? 'metade_pisca' : 'metade') : 'inteira';
  if (walk) { const lit = l.walk?.lit ?? 1, base: BarPose = { ...BAR_PLAIN, wear: 1, face, heat: 0.15 + lit * 0.9, bare: true, still: true }; return go > 12 ? barWalk(clock, clock * (0.8 + go / 130), dir, base) : { ...barIdle(clock, dir, base), nod: 0.1 * dir, hip: [0, 1 + (1 - lit) * 2], lean: dir * (0.05 + (1 - lit) * 0.1) }; }
  const base: BarPose = { ...BAR_PLAIN, face, heat: 0.5 + (d?.score[0] ?? 0) * 0.06 }, stand = go > 20 ? barWalk(clock, clock * (0.9 + go / 130), dir, base, back) : barIdle(clock, dir, { ...base, back });
  if (l.stage === 'mais') { const t = l.t / TICK_RATE, down = BAR_POSES.caido(clock, dir, base), low = BAR_POSES.cotovelo(clock, dir, base), up = BAR_POSES.cansado(clock, dir, base); return t < 1.2 ? down : t < 2 ? barMix(down, low, (t - 1.2) / 0.8) : t < 3 ? barMix(low, up, t - 2) : up; } // ele cai, se apoia e fica de pé, com a mão erguida
  if (m.cast) return BAR_POSES.mira(clock, dir, { ...base, back }, '#8fc8ff');
  const since = s.tick - m.at; if (m.an !== 'none' && m.an !== 'hurt' && since >= 0 && since < 9) { const t = BAR_POSES.estende(clock, dir, base, 'aberta'); return barMix(t, stand, since / 9); }
  if (m.an === 'hurt' && since < 10) return { ...stand, hip: [-dir * 3, 2], lean: -dir * 0.22 * (1 - since / 10), nod: -dir * 0.2 };
  return stand;
}
/** O corpo dele no lugar do segundo mago. Verdadeiro quando desenhou. */
export function lawnMage(stage: Stage, i: number, x: number, y: number, go: number): boolean {
  const { g, s, assets, light, clock } = stage, l = s.story?.lawn; if (!l || i !== 1 || !(l.stage === 'duelo' || l.stage === 'mais' || l.stage === 'volta' || l.stage === 'cais')) return false;
  const sheet = baronSheet(assets, 1); if (!sheet) return true; const p = plainBaron(s, clock, go), lit = l.walk?.lit; g.save(); g.translate(Math.round(x), Math.round(y)); drawBarao(g, sheet, p); g.restore();
  if (lit !== undefined) { const k = clamp01((lit - 0.25) / 0.75) * (0.9 + 0.1 * Math.sin(clock * 5)); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#ff8a2a'; for (const r of [26, 17, 9]) { g.globalAlpha = 0.17 * k; g.beginPath(); g.arc(x, y - 36, r * (0.5 + k * 0.5), 0, TAU); g.fill(); } g.fillStyle = '#ffd076'; for (let i = 0; i < 4; i++) { const u = (clock * 0.5 + i / 4) % 1; g.globalAlpha = k * (1 - u); g.fillRect(Math.round(x + Math.sin(i * 2.4 + u * 5) * 8), Math.round(y - 38 - u * 34), 2, 2); } g.restore(); } // a brasa do peito: cheia perto de você, quase apagada longe
  light.add(x, y - 36, lit === undefined ? 70 : 30 + lit * 110, '#ff9a4a', lit === undefined ? 0.6 : 0.1 + lit * 0.9); return true;
}

/** O que fica na altura dos corpos sem ser objeto do mapa: banco, barca, o ponteiro das Horas, os magos da recusa e a magia emprestada. */
export function lawnMarks(stage: Stage, later: Later): void {
  const { g, s, assets, clock, light, cam } = stage, l = s.story?.lawn; if (!l) return; const st = l.stage, b = LAWN.bench;
  if (s.story!.rooms[GALLERY] === 0 && cam.sees((OPEN[0] + OPEN[2] / 2) * TILE, (OPEN[1] + OPEN[3] / 2) * TILE, 1400)) later(1e6, () => { g.fillStyle = '#08070b'; g.fillRect((OPEN[0] - 1) * TILE, (OPEN[1] - 1) * TILE, (OPEN[2] + 2) * TILE, (OPEN[3] + 2) * TILE); }); // o verde não aparece antes da hora
  if (cam.sees(b.x, b.y, 120)) later(b.y + 15, () => put(g, assets, 'gr_banco', st === 'salas' ? 0 : st === 'encaixes' || st === 'metade' ? 1 : st === 'duelo' || st === 'mais' ? 2 : 1, b.x, b.y + 15));
  const h = l.hand; if (h) hand(stage, h, later); else { const r = ROOMS.find((q) => q.hand)!.hand!; const x = r.at[0] * TILE, y = r.at[1] * TILE; if (cam.sees(x, y, 320)) hand(stage, { x, y, a: -Math.PI / 2, l: r.length, v: 0 }, later); }
  if (l.ring) { const q = l.ring, hero = s.mages[0]; q.parts.forEach((p, i) => later(p.y + 1, () => { const y = p.y + Math.sin(clock * 1.6 + i * 1.3) * 2.5, shake = p.hold > 0 ? Math.sin(clock * 50) * (p.hold / 30) : 0; appear(g, assets, MAKERS[i]!, p.x + shake, y + 4, 0.88 - p.k * 0.36, p.k); icon(g, assets, i, p.x + shake, y - 78, p.hold < 0 ? 0.3 : 1); }));
    q.parts.forEach((p, i) => { if (p.k > 0.05) later(hero.y + 2, () => { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = LIGHTS[i]!; for (let n = 0; n < 7; n++) { const u = (clock * 0.7 + n / 7) % 1; g.globalAlpha = p.k * (1 - u) * 0.9; g.fillRect(Math.round(p.x + (hero.x - p.x) * u), Math.round(p.y - 30 + (hero.y - p.y) * u + Math.sin(u * 9 + n) * 5), 3, 3); } g.restore(); }); }); }
  const sm = s.sums.find((q) => q.s === 'barao'); if (sm && st === 'encaixes') { const mx = 26, x = Math.min(Math.max(sm.x, cam.x + mx), cam.x + cam.w - mx), y = Math.min(Math.max(sm.y - 60, cam.y + 74), cam.y + cam.h - 90); // fora da tela, o lado em que ele está
    if (Math.abs(x - sm.x) > 30 || sm.y - 20 < cam.y || sm.y - 120 > cam.y + cam.h) later(1e6, () => { const a = Math.atan2(sm.y - 60 - y, sm.x - x); g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(a); for (const [k, c] of [[3, '#0a0610'], [0, '#ff9a4a']] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(15 + k + Math.sin(clock * 6) * 2, 0); g.lineTo(-7 - k, -11 - k); g.lineTo(-2 - k, 0); g.lineTo(-7 - k, 11 + k); g.fill(); } g.restore(); }); }
  const baron = l.baron; if (baron && baron.lend >= 0) { const m = s.mages[0], k = baron.lend, side = m.x > LAWN.sockets[k]!.x ? 1 : -1; light.add(m.x, m.y - 50, 110, LIGHTS[k]!, 0.9); later(m.y - 1, () => appear(g, assets, MAKERS[k]!, m.x + side * 26, m.y - 4 + Math.sin(clock * 2) * 2, 0.5 + 0.12 * Math.sin(clock * 6), 0)); later(m.y + 60, () => icon(g, assets, k, m.x, m.y - 84 + Math.sin(clock * 5) * 3, 1)); }
  chains(stage, later);
}
/** O símbolo de uma parte, pequeno e aceso. */
function icon(g: G, assets: Assets, i: number, x: number, y: number, a: number): void { g.globalAlpha = a; put(g, assets, 'gr_sinal', i, Math.round(x), Math.round(y)); g.globalAlpha = 1; }
/** O cano que gira como ponteiro: a sombra dele no chão é onde ele fere. */
function hand({ g, clock, light }: Stage, h: { x: number; y: number; a: number; l: number; v: number }, later: Later): void {
  const c = h.v === 1 ? BLUE : h.v === 2 ? RED : h.v ? BOTH : '#c8a070', ex = h.x + Math.cos(h.a) * h.l, ey = h.y + Math.sin(h.a) * h.l, line = (w: number, q: string, a: number, up = 0): void => { g.globalAlpha = a; g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.moveTo(h.x, h.y - up); g.lineTo(ex, ey - up); g.stroke(); };
  later(h.y - 400, () => { g.save(); g.lineCap = 'round'; line(26, '#0a0610', h.v ? 0.5 : 0.3); if (h.v) { line(24, c, 0.3 + 0.08 * Math.sin(clock * 12)); g.setLineDash([7, 5]); g.lineDashOffset = -clock * 40; line(2, c, 0.9); } g.restore(); });
  if (h.v) for (let d = 30; d < h.l; d += 54) light.add(h.x + Math.cos(h.a) * d, h.y + Math.sin(h.a) * d, 54, c, 0.7);
  later(Math.max(h.y, h.y + Math.sin(h.a) * h.l * 0.5) + 14, () => { g.save(); g.lineCap = 'round'; if (h.v) for (let i = 1; i < h.l / 15; i++) { const d = i * 15, q = (clock * 3 + i * 0.37) % 1; g.globalAlpha = 0.5 * (1 - q); g.fillStyle = i % 2 ? '#ffffff' : c; const r = 5 + q * 8; g.beginPath(); g.ellipse(h.x + Math.cos(h.a) * d, h.y + Math.sin(h.a) * d - 26 * (1 - q), r, r * 0.8, 0, 0, TAU); g.fill(); } line(15, '#0b080d', 1, 30); line(11, '#63301f', 1, 30); line(7, '#a05a34', 1, 31); line(2, '#ffd0a0', 1, 33); g.fillStyle = '#b8843a'; for (let d = 40; d < h.l; d += 52) { g.beginPath(); g.arc(h.x + Math.cos(h.a) * d, h.y + Math.sin(h.a) * d - 30, 8, 0, TAU); g.fill(); } g.fillStyle = '#0b080d'; g.beginPath(); g.arc(h.x, h.y - 30, 17, 0, TAU); g.fill(); g.fillStyle = '#ecc470'; g.beginPath(); g.arc(h.x, h.y - 30, 14, 0, TAU); g.fill(); g.fillStyle = '#7a4e20'; g.beginPath(); g.arc(h.x, h.y - 30, 6, 0, TAU); g.fill(); g.globalAlpha = 1; g.restore(); });
}
/** A corrente do cobrador: do peito dele à magia que ele trancou, que balança em volta de quem a usava. */
function chains({ g, s, clock, assets, light }: Stage, later: Later): void {
  s.story!.lawn!.locks.forEach((k, n) => { const sm = s.sums.find((o) => o.id === k.by), m = s.mages[k.m]; if (!sm || m.ghost || m.dead) return; const x0 = sm.x + (Math.cos(sm.f) < 0 ? -8 : 8), y0 = sm.y - 34, px = m.x + Math.sin(clock * 2 + n * 2) * 4 + (n ? 16 : -16), py = m.y - 62 - n * 4, len = Math.hypot(px - x0, py - y0), c = Math.ceil(len / 8), meta = FX['chain_link']!;
    later(Math.max(sm.y, m.y) + 2, () => { let bx = x0, by = y0; for (let i = 1; i <= c; i++) { const q = i / c, x = x0 + (px - x0) * q, y = y0 + (py - y0) * q + Math.sin(q * Math.PI) * Math.min(54, 300 / Math.max(1, len / 40)) + Math.sin(clock * 9 + i) * 0.8; blit(g, assets.fx, meta, i % 2, x, y, Math.atan2(y - by, x - bx) || 0.0001, 0.8); bx = x; by = y; }
      for (const [r, q] of [[9, '#0b080d'], [7, '#d9a23a']] as const) { g.fillStyle = q; g.fillRect(Math.round(px - r), Math.round(py - r * 0.5), r * 2, Math.round(r * 1.6)); } g.strokeStyle = '#0b080d'; g.lineWidth = 5; g.beginPath(); g.arc(px, py - 5, 6, Math.PI, 0); g.stroke(); g.strokeStyle = '#ffe08a'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#0b080d'; g.fillRect(Math.round(px) - 1, Math.round(py), 3, 5); }); light.add(px, py, 44, '#ffc04a', 0.7); });
}
/** Uma vitrine sobe do chão, a porta abre, e a relíquia se oferece. */
export function lawnShowcase(g: G, assets: Assets, light: Stage['light'], soul: Soul, i: number, clock: number): void {
  const t = (soul.v < 0 ? SOUL_RISE + soul.v : SOUL_RISE) / TICK_RATE, k = Math.max(0, soul.v) / SOUL_FULL, up = 1 - (1 - clamp01((t - i * 0.4) / 1.3)) ** 3, open = t > 2.4 + i * 0.2, c = RELICS[soul.id]!.rare ? '#ffc04a' : '#ffe0b0'; if (up <= 0) return;
  light.add(soul.x, soul.y - 30, (70 + k * 50) * up, c, 0.9); g.save(); g.beginPath(); g.rect(soul.x - 40, soul.y - 90, 90, 94); g.clip(); put(g, assets, 'gr_vitrine', open ? 1 : 0, soul.x + (up < 1 ? Math.sin(clock * 50) : 0), soul.y + (1 - up) * 70); g.restore(); if (up < 1) return;
  const y = soul.y - 36 - (open ? 5 + k * 8 : 0) + Math.sin(clock * 2.4 + i) * 2; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = c; g.globalAlpha = 0.14 + k * 0.3; for (const r of [20, 13]) { g.beginPath(); g.arc(soul.x, y, r + k * 6, 0, TAU); g.fill(); } g.restore(); blit(g, assets.props, PROPS[`reliquia_${soul.id}`]!, 0, soul.x, y, 0, open ? 1 : 0.84);
}
/** A água do tanque da Nívea, congelada: uma placa por célula. */
export function lawnIce(g: G, x: number, y: number, at: number): void { g.fillStyle = '#a8c8d8'; g.fillRect(x, y, TILE, TILE); g.fillStyle = '#c8e2ec'; g.fillRect(x + ((at * 7) % 14), y + ((at * 5) % 20), 15, 5); g.fillStyle = '#eef9ff'; g.fillRect(x + ((at * 11) % 20), y + ((at * 3) % 24), 9, 2); g.fillStyle = '#86aabe'; g.fillRect(x + ((at * 13) % 22), y + 22, 8, 2); }

/** Quem é gente não morre: senta, tira o quepe, fica um pouco e vai embora. */
export interface Beaten { kind: 'vigia' | 'cobrador'; x: number; y: number; t: number }
export const BEATEN = 5;
export function drawBeaten(g: G, assets: Assets, b: Beaten): void { const f = b.t < 0.7 ? 0 : b.t < 2.4 ? 1 : 2, m = GR[`${b.kind}_vencido`], img = assets.extra('gramado_jogo'); if (!m || !img) return; g.globalAlpha = clamp01((BEATEN - b.t) * 1.4); g.fillStyle = '#05030a'; g.save(); g.globalAlpha *= 0.3; g.beginPath(); g.ellipse(b.x, b.y, 17, 6, 0, 0, TAU); g.fill(); g.restore(); blit(g, img, m, f, b.x, b.y); g.globalAlpha = 1; }
