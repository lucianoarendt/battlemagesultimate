import { LAWN, type MatchState, type SimEvent, TILE, ZONES, type Zone, secs, spec } from '@bm/sim';
import { type SfxName, sfx } from '../audio/sfx.ts';
import { type Assets, FX, blit } from './assets.ts';
import { LIGHTS } from './barao.ts';
import type { FxWorld } from './event-fx.ts';
import { GR } from './lawn-view.ts';
import type { Lighting } from './lighting.ts';
import { clamp01 } from './mor.ts';

/** Vapor, tesoura e os golpes do Barão: o aviso no chão, o que fica, e o estouro. */
type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2, BLUE = '#8fd8ff', RED = '#ff5a3c';
/** Golpes em faixa: o chão inteiro por onde passam fica marcado enquanto armam. */
const LANES: ReadonlySet<string> = new Set(['vapor_meu', 'vapor_deles', 'tesoura_poda', 'barao_fogo', 'barao_raios', 'barao_raios_vao', 'barao_estocada', 'lent_raio']);
export const isLawnZone = (id: string): boolean => LANES.has(id) || id.startsWith('barao_') || id.startsWith('lent_');

/** Verdadeiro quando o desenho daqui substitui o comum. */
export function lawnZoneGround(g: G, z: Zone, t: number, mine: boolean, light: Lighting): boolean {
  const sp = spec(ZONES, z.s), delay = secs(sp.delay), c = mine ? BLUE : RED, total = delay + secs(sp.duration);
  if (LANES.has(z.s)) {
    const len = z.l ?? sp.length!, r = sp.radius, k = clamp01(t / delay); if (t >= delay) { if (z.s === 'barao_fogo') { const out = clamp01((total - t) / 8); g.save(); g.translate(Math.round(z.x), Math.round(z.y)); g.rotate(z.a); g.globalAlpha = 0.55 * out; g.fillStyle = '#2a120c'; g.fillRect(14, -r, len - 14, r * 2); g.globalAlpha = 0.5 * out; g.fillStyle = '#ff7a2a'; g.fillRect(14, -r * 0.6, len - 14, r * 1.2); g.restore(); for (let d = 50; d < len; d += 90) light.add(z.x + Math.cos(z.a) * d, z.y + Math.sin(z.a) * d, 84, '#ff8a3a', 0.8 * out); } return true; }
    g.save(); g.translate(Math.round(z.x), Math.round(z.y)); g.rotate(z.a); g.globalAlpha = 0.12 + k * 0.16; g.fillStyle = c; g.fillRect(0, -r, len * k, r * 2); g.globalAlpha = 0.45; g.strokeStyle = '#0a0610'; g.lineWidth = 4; g.strokeRect(0, -r, len, r * 2);
    g.globalAlpha = 0.95; g.strokeStyle = c; g.lineWidth = 2; g.setLineDash([9, 5]); g.lineDashOffset = -t * 3; g.strokeRect(0, -r, len, r * 2); g.setLineDash([]);
    if (r > 24) { g.lineWidth = 3; g.globalAlpha = 0.6; for (let d = 30 + ((t * 5) % 44); d < len; d += 44) { g.beginPath(); g.moveTo(d - 8, -r * 0.5); g.lineTo(d + 4, 0); g.lineTo(d - 8, r * 0.5); g.stroke(); } } g.restore(); return true;
  }
  if (z.s === 'barao_corrente' && t >= delay) { // o relógio dele cai deitado no chão, e o ponteiro varre
    const out = clamp01((total - t) / 8), r = sp.radius; light.add(z.x, z.y, r * 1.4, '#e8b46a', 0.7 * out); g.save(); g.translate(Math.round(z.x), Math.round(z.y)); g.scale(1, 0.88); g.globalAlpha = 0.34 * out; g.fillStyle = '#5a3a10'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.globalAlpha = 0.95 * out; g.strokeStyle = '#0a0610'; g.lineWidth = 6; g.stroke(); g.strokeStyle = '#ffdd7a'; g.lineWidth = 3; g.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.lineWidth = i % 3 ? 2 : 4; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); g.lineTo(Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94); g.stroke(); } for (const [v, q, w] of [[0.14, 0.72, 3], [0.012, 0.46, 5]] as const) { const a = t * v; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * q, Math.sin(a) * r * q); g.stroke(); } g.restore(); return true;
  }
  return false;
}
/** A parte alta das áreas daqui. */
export function lawnZoneBody(g: G, assets: Assets, z: Zone, t: number): boolean {
  const sp = spec(ZONES, z.s), delay = secs(sp.delay), on = t - delay, total = secs(sp.duration);
  if (z.s === 'barao_fogo') { const fire = assets.extra('gramado_jogo'); if (on < 0 || !fire) return true; const out = Math.min(1, (total - on) / 10), n = Math.ceil(sp.length! / 20), come = clamp01(on / 6); for (let i = 1; i < n * come; i++) { const d = i * 20, w = Math.sin(i * 2.3) * sp.radius * 0.6; blit(g, fire, GR['gr_fogo']!, Math.floor(t / 2.4 + i * 1.7) % 6, Math.round(z.x + Math.cos(z.a) * d - Math.sin(z.a) * w), Math.round(z.y + Math.sin(z.a) * d + Math.cos(z.a) * w + 5), 0, (1.2 + 0.3 * Math.sin(i * 1.9)) * Math.max(0.05, out)); } return true; }
  if (z.s === 'barao_fagulhas') { const left = -on; if (on >= 0 || left > 20) return true; const x = z.x + Math.sin(z.id * 3) * left * 1.4, y = z.y - left * 9; for (let i = 0; i < 4; i++) { g.globalAlpha = 1 - i * 0.24; g.fillStyle = ['#fff4c4', '#ffd76b', '#ff8a2a', '#7a2417'][i]!; const r = 9 - i * 2; g.fillRect(Math.round(x - r / 2 + Math.sin(z.id * 3) * i * 5), Math.round(y - i * 11 - r / 2), r, r); } g.globalAlpha = 1; return true; }
  if (z.s === 'lent_meteoro') { const left = -on; if (on < 0 && left < 16) blit(g, assets.fx, FX['meteor']!, t / 2, z.x + left * 9, z.y - left * 24, 0, 2.2); return true; }
  if (z.s === 'barao_geada' && on >= 0) { const k = clamp01(on / 4), out = clamp01((total - on) / 8); for (let i = 0; i < 9; i++) { const a = i * 0.7 + z.id, d = sp.radius * (0.25 + ((i * 37) % 60) / 90), h = (12 + ((i * 7) % 11)) * k * out, x = Math.round(z.x + Math.cos(a) * d), y = Math.round(z.y + Math.sin(a) * d * 0.88); g.fillStyle = '#3a6a8c'; g.beginPath(); g.moveTo(x - 5, y + 1); g.lineTo(x + 1, y - h - 2); g.lineTo(x + 6, y + 1); g.fill(); g.fillStyle = '#d8f5fd'; g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + 1, y - h); g.lineTo(x + 1, y); g.fill(); } return true; }
  return false;
}

type Flash = (x: number, y: number, r: number, c: string, life?: number) => void;
type Play = (n: SfxName | undefined, x: number) => void;
/** O que acontece só aqui. Verdadeiro quando não sobra nada para o efeito comum. */
export function lawnEvent(e: SimEvent, s: MatchState, { ps, cam }: FxWorld, flash: Flash, play: Play): boolean {
  const l = s.story?.lawn, hero = s.mages[0]; if (!l) return false;
  if (e.k === 'zone') {
    const sp = spec(ZONES, e.s), len = sp.length ?? 0, ex = e.x + Math.cos(e.a) * len, ey = e.y + Math.sin(e.a) * len;
    switch (e.s) {
      case 'vapor_meu': case 'vapor_deles': play('nova', e.x); ps.burst(e.x, e.y, { n: 20, c: ['#ffffff', e.s === 'vapor_meu' ? BLUE : '#ffb0a0'], speed: 300, angle: e.a, arc: 0.3, life: 0.5, size: 6, z: 14 }); return true;
      case 'barao_raios': case 'barao_raios_vao': case 'lent_raio': { const big = e.s === 'lent_raio'; play('thunder', e.x); for (let i = 0; i < (big ? 4 : 2); i++) ps.bolt(e.x, e.y - 8, ex, ey - 8, i % 2 ? '#ffffff' : '#ffe95e', 0.26 + i * 0.04, big ? 8 - i : 5 - i * 2, 14); if (big) { flash(e.x, e.y, 300, '#ffe95e', 0.3); cam.shake(0.4); } return true; }
      case 'barao_estocada': play('slash', e.x); for (let d = 20; d < len; d += 12) ps.burst(e.x + Math.cos(e.a) * d, e.y + Math.sin(e.a) * d, { n: 2, c: ['#ffffff', '#c6cbdb', '#8d92a6'], speed: 60, up: 50, life: 0.3, z: 16 }); ps.bolt(e.x, e.y - 14, ex, ey - 14, '#ffffff', 0.14, 6, 0); cam.shake(0.18); return true;
      case 'barao_descarga': play('boom', e.x); sfx('nova'); for (const [r, c] of [[130, '#ffffff'], [170, '#ffb04a']] as const) ps.ring(e.x, e.y, 20, r, c, 0.45, 8); ps.burst(e.x, e.y, { n: 70, c: ['#ffffff', '#e8e4ec', '#b4adba'], speed: 260, up: 90, life: 1, size: 8, spread: 20, z: 14 }); flash(e.x, e.y - 20, 260, '#ffb04a', 0.4); cam.shake(0.6); return true;
      case 'barao_fagulhas': play('fire', e.x); ps.burst(e.x, e.y, { n: 10, c: ['#fff4c4', '#ff9a3d', '#7a2417'], speed: 90, up: 80, g: 300, life: 0.45, glow: true, z: 4 }); return true;
      case 'barao_corrente': play('chain', e.x); sfx('clock'); ps.ring(e.x, e.y, 110, 78, '#ffdd7a', 0.3, 5); return true;
      case 'tesoura_poda': play('slash', e.x); ps.bolt(e.x, e.y - 16, ex, ey - 16, '#ffffff', 0.12, 5, 0); ps.burst(ex, ey, { n: 10, c: ['#ffffff', '#989aa4', '#50505a'], speed: 90, up: 70, g: 260, life: 0.5, z: 12 }); return true;
      case 'lent_meteoro': play('boom', e.x); ps.ring(e.x, e.y, 20, 110, '#ffb04a', 0.5, 8); ps.burst(e.x, e.y, { n: 90, c: ['#fff4c4', '#ffd76b', '#ff8a2a', '#7a2417'], speed: 260, up: 220, g: 380, life: 1, size: 5, glow: true }); flash(e.x, e.y, 340, '#ff9a3d', 0.5); cam.shake(0.8); return true;
      case 'lent_nova': play('nova', e.x); ps.ring(e.x, e.y, 10, 140, '#d8f5fd', 0.5, 8); ps.burst(e.x, e.y, { n: 70, c: ['#ffffff', '#d8f5fd', '#8ccbe6'], speed: 220, up: 80, life: 0.9, size: 4, glow: true }); flash(e.x, e.y, 240, '#c4f0ff', 0.4); return true;
      case 'lent_bolha': play('clock', e.x); ps.ring(e.x, e.y, 20, 96, '#ffdd7a', 0.5, 5); return true;
      case 'lent_beijo': play('kiss', e.x); ps.ring(e.x, e.y - 20, 6, 60, '#ff9cc4', 0.5, 5, false); ps.burst(e.x, e.y, { n: 30, c: ['#ffffff', '#ffb0c8', '#ff7aa8'], speed: 70, up: 120, life: 1, glow: true, z: 30 }); return true;
      default: return false;
    }
  }

  if (e.k === 'foedeath' && (e.s === 'vigia' || e.s === 'cobrador')) { // largam o quepe e se sentam
    play('thud', e.x); ps.burst(e.x, e.y, { n: 10, c: ['#ffffff', '#c8b8a0', '#8a7a68'], speed: 60, up: 50, g: 260, life: 0.5, z: 6 }); return true; }
  if (e.k === 'foedeath' && (e.s === 'manequim' || e.s === 'jardineiro')) { play('boom', e.x); const c = e.s === 'manequim' ? ['#fff4c8', '#ecc470', '#b8843a', '#3a2414'] : ['#ffffff', '#929eb0', '#8c5030', '#c0904c']; ps.burst(e.x, e.y, { n: 34, c, speed: 170, up: 170, g: 460, life: 0.8, size: 5, z: 24 }); ps.burst(e.x, e.y, { n: 14, c: ['#ffffff', '#b4adba'], speed: 40, up: 90, life: 1, size: 7, z: 20 }); return true; }
  if (e.k === 'foeact' && e.s === 'manequim') { play('clock', e.x); ps.ring(e.x, e.y - 44, 22, 5, '#9fd0ff', 0.3, 3, false); return true; }
  if (e.k === 'foeact' && e.s === 'cobrador') { play('bell', e.x); return true; }
  if (e.k !== 'story') return false; const sm = s.sums.find((x) => x.s === 'barao'), bx = sm?.x ?? s.mages[1].x, by = sm?.y ?? s.mages[1].y;
  switch (e.e) {
    case 'locked': { const k = l.locks.at(-1), m = s.mages[k?.m ?? 0]; play('chain', m.x); ps.label(m.x, m.y - 44, 'MAGIA TRANCADA', '#ffc04a', true); ps.ring(m.x, m.y - 30, 44, 12, '#ffc04a', 0.35, 4, false); return true; }
    case 'unlocked': { const m = s.mages[s.story!.lead]; play('gate', m.x); ps.label(m.x, m.y - 44, 'SOLTA!', '#a8ffb0', true); ps.burst(m.x, m.y, { n: 16, c: ['#ffffff', '#ffe08a', '#a8741c'], speed: 130, up: 90, g: 380, life: 0.5, z: 50 }); return true; }
    case 'post': case 'way': { const m = s.mages[s.story!.lead]; if (e.e === 'way') { sfx('rune'); return true; } play('altar', m.x); sfx('gate'); ps.ring(m.x, m.y, 10, 120, '#ffe08a', 0.8, 5); ps.burst(m.x, m.y, { n: 40, c: ['#ffffff', '#ffe08a', '#e8b84a'], speed: 40, up: 140, life: 1, glow: true, spread: 20, z: 2 }); return true; }
    case 'mate': sfx('altar'); ps.ring(hero.x, hero.y, 8, 70, '#8df5c8', 0.5, 4); return true;
    case 'socket': play('gate', bx); sfx('fuse'); ps.ring(bx, by, 50, 14, RED, 0.4, 5); ps.burst(bx, by, { n: 24, c: ['#ffffff', LIGHTS[e.v] ?? '#ffb04a'], speed: 110, up: 90, life: 0.6, glow: true, z: 4 }); return true;
    case 'lend': play('altar', hero.x); ps.label(hero.x, hero.y - 90, 'EMPRESTADA', LIGHTS[e.v] ?? '#ffffff', true); ps.ring(hero.x, hero.y, 8, 90, LIGHTS[e.v] ?? '#ffffff', 0.6, 5); flash(hero.x, hero.y - 20, 170, LIGHTS[e.v] ?? '#ffffff', 0.4); return true;
    case 'vent': play('nova', bx); ps.burst(bx, by, { n: 20, c: ['#ffffff', '#b4adba'], speed: 50, up: 190, life: 0.9, size: 7, z: 70 }); return true;
    case 'take': sfx('judgment'); for (const [i, o] of LAWN.sockets.entries()) { ps.ring(o.x, o.y, 90, 10, LIGHTS[i]!, 0.6, 6); ps.bolt(o.x, o.y - 10, bx, by - 50, LIGHTS[i]!, 0.7, 6, 20); } cam.shake(1); return true;
    case 'part': { const p = l.ring?.parts[e.v]; if (p) { play('memory', p.x); ps.ring(p.x, p.y, 8, 64, LIGHTS[e.v]!, 0.8, 4); ps.burst(p.x, p.y, { n: 30, c: ['#ffffff', LIGHTS[e.v]!], speed: 24, up: 110, life: 1.3, glow: true, spread: 14, z: 4 }); } return true; }
    case 'refuse': sfx('memory'); for (const [i, p] of (l.ring?.parts ?? []).entries()) ps.burst(p.x, p.y, { n: 20, c: ['#ffffff', LIGHTS[i]!], speed: 20, up: 160, life: 1.4, glow: true, z: 10 }); return true;
    case 'duel': { sfx('bell'); const [x, y, w, h] = LAWN.green; for (let i = 0; i <= 14; i++) for (const q of [y - 4, y + h + 10]) ps.burst(x + (i / 14) * w, q, { n: 2, c: ['#98d064', '#3f8630', '#24561f'], speed: 30, up: 60, g: 200, life: 0.6, z: 4 }); return true; }
    case 'score': { const a = Math.floor(e.v / 10), b = e.v % 10, [x, y, w] = LAWN.green; ps.label(x + w / 2, y + 5 * TILE, `${a} a ${b}`, '#ffffff', true); sfx('rune'); cam.shake(0.2); return true; }
    case 'mask': { const m = s.mages[1]; play('crystal', m.x); ps.burst(m.x, m.y, { n: 30, c: ['#f0d090', '#946432', '#5c3c1c'], speed: 140, up: 120, g: 420, life: 0.9, size: 4, z: 46 }); cam.shake(0.3); return true; }
    case 'quay': sfx('splash'); return true;
    default: return false;
  }
}
