import { BLINK, DUNGEONS, FOES, MAPS, type MatchState, type Summon, TILE, dialOf, hourAt, hoursOf } from '@bm/sim';
import { PROPS, blit } from './assets.ts';
import { facing } from './facing.ts';
import { STILL, chooseShot, drawMage } from './mage-view.ts';
import type { Stage } from './ult-view.ts';

/** O que só o Relógio Partido tem na tela: a sirene e tudo o que ela devolve, os ecos, as horas acesas e a gente da rua. */
type Put = (name: string, frame: number, dy?: number, alpha?: number) => void;
type Later = (y: number, draw: () => void) => void;
const TAU = Math.PI * 2;
/** Daqui para cima, em pontos do mapa, fica o mostrador. */
const DIAL_END = 25 * TILE;

/** Móvel de cada sala, pela célula. Cada um ocupa um par de células; a segunda não desenha nada. */
export function clockSolid(grid: readonly string[], ch: string, c: number, r: number): { sprite: string; frame: number; dx: number } | null {
  if (ch === 'T') return { sprite: r > 84 && c > 28 && c < 57 ? 'tall_relogio' : 'tall_fabrica_relogio', frame: 0, dx: 0 };
  let run = 0; while (grid[r]?.[c - run - 1] === 'o') run++; if (run % 2) return null;
  const sprite = r > 84 ? (c < 26 ? 'low_ponto' : c < 58 ? 'low_mesa' : 'low_cha') : r >= 62 && c < 34 ? 'low_bancada' : r >= 64 && c < 60 ? 'low_cama' : r >= 64 && c > 84 ? (r > 72 && r < 76 ? 'low_engrenagens' : 'low_tear') : r < 40 && c < 62 ? 'low_escritorio' : 'low_engrenagens';
  return { sprite, frame: (c * 7 + r * 3 + (c >> 2)) % (PROPS[sprite]?.n ?? 1), dx: grid[r]?.[c + 1] === 'o' ? TILE / 2 : 0 };
}
/** Quem está na fila não olha para ninguém. O banquinho da Dalva fica na porta. */
export const CLOCK_EXTRAS: readonly (readonly [sprite: string, col: number, row: number, frame: number])[] = [
  ...[12, 13.3, 14.7, 16, 17.2, 18.6, 20, 21.2].map((c, i) => ['fila', c, 87.1 + (i % 2) * 0.12, (i * 2) % 3] as const), ['banquinho', 35, 88.9, 0], ['fila', 92.6, 78.3, 2], ['fila', 102, 78.4, 0], ['fila', 102.2, 69.4, 1],
];

const blinking = (s: MatchState): boolean => { const t = s.story?.turn; return !!t && !t.off && t.len > 0 && (t.t > t.len - BLINK || t.t < 14); };
/** Um objeto do capítulo. Falso quando não é daqui. */
export function clockObject({ assets, s, clock, light, g }: Stage, o: { k: string; x: number; y: number }, i: number, gate: number, put: Put, later: Later): boolean {
  const st = s.obj[i]!, t = s.story?.turn;
  switch (o.k) {
    case 'horn': {
      const done = !!s.story && roomOver(s, o.x, o.y), on = !done && blinking(s) && here(s, o.x, o.y); put('corneta', done ? 3 : on ? 1 + (Math.floor(clock * 9) % 2) : 0, 14);
      if (on) light.add(o.x, o.y - 40, 190 + Math.sin(clock * 20) * 40, '#ff5a4a', 0.95); else if (!done) light.add(o.x, o.y - 40, 60, '#ff9a6a', 0.45); return true;
    }
    case 'lever': { const exit = o.y < DIAL_END, on = st.v > 0; if (exit && !s.story?.clock?.exit) { put('alavanca_sair', 0, 14, 0.8); return true; } put(exit ? 'alavanca_sair' : 'alavanca', on ? 1 : 0, 14); light.add(o.x, o.y - 24, on ? 90 : 66 + 14 * Math.sin(clock * 5), on ? '#9be878' : '#ffb04a', 0.8);
      if (t?.kept.includes(i)) later(o.y + 15, () => { g.strokeStyle = '#d59bff'; g.lineWidth = 2; g.globalAlpha = 0.7; g.beginPath(); g.ellipse(o.x, o.y + 12, 24, 10, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }); return true; }
    case 'grate': put('grade_relogio', gate, 14); return true;
    case 'stump': put('toco_ponte', st.v ? 1 : 0, 12); light.add(o.x, o.y - 10, st.v ? 90 : 64 + 12 * Math.sin(clock * 4), st.v ? '#ffdd7a' : '#b07aff', 0.8); return true;
    case 'pulley': put('roldana', st.v ? 4 : t && !t.off && t.t < 20 ? Math.floor(clock * 14) % 4 : 0, 12); light.add(o.x, o.y - 40, 70, st.v ? '#ffdd7a' : '#b07aff', 0.7); return true;
    case 'gear': { // são cinco células e um desenho só, na do meio
      const { objects } = MAPS[s.map]; if (objects[i - 2]?.k !== 'gear' || objects[i + 2]?.k !== 'gear') return true;
      const turn = Math.floor(clock * 12) % 8, wheel = PROPS['roda_mestra']!;
      put('mestra', st.v ? 1 : 0, 16);
      later(o.y + 16.1, () => { blit(g, assets.props, wheel, st.v ? 8 : turn, o.x - 40, o.y + 16); blit(g, assets.props, wheel, st.v ? 9 : (10 - turn) % 8, o.x + 40, o.y + 16); });
      for (const x of [-40, 40]) light.add(o.x + x, o.y - 30, st.v ? 110 : 70 + 12 * Math.sin(clock * 4), '#b07aff', st.v ? 0.95 : 0.6); return true;
    }
    case 'cage': { // ela serve o chá para quem não vem, com o pulso preso à corda da sirene
      const up = st.hp > 0, tug = Math.max(0, Math.sin(clock * 1.1)) ** 6 * 9; put('mesa_cha', up ? 0 : 1, 12); light.add(o.x, o.y - 24, up ? 190 : 100, '#c890ff', 0.85);
      later(o.y - 6, () => { const x = o.x + 34, hand = up ? o.y - 40 - tug : o.y - 104 + Math.sin(clock * 1.3) * 3, end = up ? x - 8 : x + Math.sin(clock * 1.3) * 7;
        for (const [w, c] of [[5, '#1a0f18'], [3, '#a8744a'], [1, '#d8a878']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - 4, o.y - 330); g.quadraticCurveTo(x - 4, o.y - 150, end, hand); g.stroke(); }
        if (up) drawMage(g, assets, 'cronos', { anim: 'idle', frame: Math.floor(clock * 3) % 4, dir: 0, off: 0, flip: false }, x, o.y - 6); if (up) { g.strokeStyle = '#d8a878'; g.lineWidth = 3; g.beginPath(); g.ellipse(end, hand + 3, 6, 4, 0, 0, TAU); g.stroke(); } }); return true;
    }
    default: return false;
  }
}
const roomAt = (s: MatchState, x: number, y: number): number => DUNGEONS[s.story!.dungeon].rooms.findIndex((r) => { const [a, b, w, h] = r.rect; return x > a * TILE && y > b * TILE && x < (a + w) * TILE && y < (b + h) * TILE; });
const here = (s: MatchState, x: number, y: number): boolean => { const n = s.story?.at ?? -1; if (n < 0) return false; const [a, b, w, h] = DUNGEONS[s.story!.dungeon].rooms[n]!.rect; return x > a * TILE && y > b * TILE && x < (a + w) * TILE && y < (b + h) * TILE; };
const roomOver = (s: MatchState, x: number, y: number): boolean => s.story!.rooms[roomAt(s, x, y)] === 2;

/** Por baixo de todos: quem já caiu fica onde caiu, e o mostrador acende as horas que vêm. */
export function clockGround({ g, assets, s, clock, light }: Stage): void {
  const t = s.story?.turn, cl = s.story?.clock, d = dialOf(s); if (t) for (const h of t.husks) if (h.s === 'automato') { g.save(); g.translate(h.x, h.y); if (Math.cos(h.f) < 0) g.scale(-1, 1); blit(g, assets.props, PROPS['vazio_automato']!, 0, 0, 0); g.restore(); }
  if (!d || !cl || !t) return;
  const def = FOES['cronometro']!, lamp = (x: number, y: number, k: number, c: string): void => { g.globalAlpha = 0.25 + k * 0.6; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 22 + k * 8, 13 + k * 5, 0, 0, TAU); g.fill(); g.globalAlpha = 1; light.add(x, y, 60 + k * 60, c, 0.5 + k * 0.4); };
  // O turno passado, na ordem: a hora que está mais perto de cair brilha mais.
  if (cl.part < 3) for (const k of cl.old) { const left = k.t - t.t; if (left < 0 || left > 150) continue; for (const h of hoursOf(def, k)) { const p = hourAt(d, h); lamp(p.x, p.y, 1 - left / 150, '#ffb04a'); } if (def.attacks[k.a]!.dial === 'sweep' && left < 75) { g.globalAlpha = 0.5 * (1 - left / 75); g.strokeStyle = '#ffb04a'; g.lineWidth = 6; g.beginPath(); g.ellipse(d.x, d.y, d.rx, d.ry, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; } }
  if (cl.part === 2) cl.next.forEach((k, n) => { for (const h of hoursOf(def, k)) { const p = hourAt(d, h); lamp(p.x, p.y, 0.75 - n * 0.25, '#d59bff'); } });
  if (cl.exit) for (const x of [-1, 1]) light.add(d.x + x * 400, d.y, 170 + Math.sin(clock * 5) * 20, '#ffdd7a', 0.8);
}
/** As miragens da Crona, de pé na hora em que cada golpe vai cair; os riscos no alto dizem a ordem. */
export function clockFutures({ g, assets, s, clock }: Stage, time: number, later: Later): void {
  const cl = s.story?.clock, d = dialOf(s); if (!cl || cl.part !== 2 || !d || s.sums.some((sm) => sm.s === 'cronometro' && sm.e!.inv > 0)) return;
  const def = FOES['cronometro']!, her = s.mages.find((m) => m.kind === 'cronos'); if (!her) return;
  cl.next.forEach((k, n) => { const at = hourAt(d, k.h), f = Math.atan2(d.y - at.y, d.x - at.x), aim = ((Math.round((f / TAU) * 1024) % 1024) + 1024) % 1024, act = def.attacks[k.a]!.dial;
    later(at.y, () => { drawMage(g, assets, 'cronos', chooseShot({ ...s, phase: 'fight' }, 0, { ...her, dead: false, dash: null, st: [], an: 'none', aim }, time + n * 9, facing(aim), STILL), at.x, at.y, 0.72 - n * 0.2, { color: '#d59bff', k: 0.6 });
      g.globalAlpha = 0.95 - n * 0.2; for (let i = 0; i <= n; i++) { g.fillStyle = '#1a0f28'; g.fillRect(Math.round(at.x) - 3 + i * 6 - n * 3, Math.round(at.y) - 82, 5, 11); g.fillStyle = '#fff7cf'; g.fillRect(Math.round(at.x) - 2 + i * 6 - n * 3, Math.round(at.y) - 81, 3, 9); }
      sign(g, act, at.x, at.y - 96 + Math.sin(clock * 3 + n) * 2); g.globalAlpha = 1; }); });
}
/** Um sinal pequeno do golpe que vem, na cor de latão. */
function sign(g: CanvasRenderingContext2D, act: string | undefined, x: number, y: number): void {
  g.save(); g.translate(Math.round(x), Math.round(y)); for (const [w, c] of [[5, '#1a0f28'], [2, '#ffdd7a']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath();
    if (act === 'hour') { g.moveTo(0, -9); g.lineTo(0, 7); g.moveTo(-5, 2); g.lineTo(0, 8); g.lineTo(5, 2); } else if (act === 'sweep') { g.arc(0, 0, 8, -2.6, 2.2); } else if (act === 'swing') { g.moveTo(-10, 0); g.lineTo(10, 0); g.moveTo(-6, -4); g.lineTo(-10, 0); g.lineTo(-6, 4); g.moveTo(6, -4); g.lineTo(10, 0); g.lineTo(6, 4); } else if (act === 'watches') { g.arc(0, 0, 7, 0, 7); g.moveTo(0, 0); g.lineTo(0, -4); } else { g.rect(-8, -5, 16, 10); } g.stroke(); } g.restore();
}
/** Se quem gravou estava andando neste instante do turno. */
function walked(p: readonly number[], t: number): boolean { let i = 0; while (i + 3 < p.length && p[i + 3]! <= t) i += 3; return i + 5 < p.length && t >= p[i]! && p[i + 3]! - p[i]! <= 3 && Math.hypot(p[i + 4]! - p[i + 1]!, p[i + 5]! - p[i + 2]!) > 1.5; }
/** O eco de um turno: lilás quando é seu, cor de brasa quando trabalha para a Companhia. */
export function drawEcho({ g, assets, s, light, clock }: Stage, sm: Summon, time: number): void {
  const tape = s.story?.turn?.play[sm.tp ?? -1]; if (!tape) return;
  const bad = sm.s === 'eco_roubado', aim = ((Math.round((sm.f / TAU) * 1024) % 1024) + 1024) % 1024, who = s.mages[tape.m], c = bad ? '#ff9a3d' : '#d59bff', cast = s.tick - sm.cd < 9 && sm.cd > 0;
  drawMage(g, assets, tape.kind, chooseShot({ ...s, phase: 'fight' }, 0, { ...who, kind: tape.kind, dead: false, dash: null, st: [], an: cast ? 'cast' : 'none', at: sm.cd, aim }, time + sm.id * 5, facing(aim), { ...STILL, moving: walked(tape.p, s.story!.turn!.t) }), sm.x, sm.y, bad ? 0.82 : 0.58, { color: c, k: bad ? 0.62 : 0.5 });
  light.add(sm.x, sm.y - 20, 62, c, 0.6); g.globalAlpha = 0.5; g.fillStyle = c; for (let i = 0; i < 4; i++) { const q = (clock * 0.7 + i / 4 + sm.id * 0.13) % 1; g.globalAlpha = 0.6 * (1 - q); g.fillRect(Math.round(sm.x - 12 + i * 8), Math.round(sm.y - q * 48), 2, 3); } g.globalAlpha = 1;
  if (bad) stampOn(g, sm.x, sm.y - 74, 0.85);
}
function stampOn(g: CanvasRenderingContext2D, x: number, y: number, k: number): void {
  g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(-0.09); g.globalAlpha = k; g.fillStyle = '#f4ead0'; g.fillRect(-36, -7, 72, 14); g.strokeStyle = '#c8303a'; g.lineWidth = 2; g.strokeRect(-34, -5, 68, 10); g.fillStyle = '#c8303a'; g.font = '8px BattleMages'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('COMPARECEU', 0, 1); g.restore();
}
/** Quem foi carimbado anda com o carimbo até a sirene tocar ou o Apontador cair. */
export function clockMarks({ g, s, clock }: Stage, later: Later): void { s.story?.turn?.mark.forEach((on, i) => { const m = s.mages[i]!; if (on && !m.dead && !m.ghost) later(m.y + 60, () => stampOn(g, m.x, m.y - 78, 0.85 + 0.15 * Math.sin(clock * 9))); }); }
export const isClock = (s: MatchState): boolean => s.map === 'masmorra_relogio';
