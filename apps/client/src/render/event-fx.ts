import { MAGES, MAPS, type MatchState, type SimEvent, ZONES } from '@bm/sim';
import { type SfxName, sfx } from '../audio/sfx.ts';
import type { Camera } from './camera.ts';
import { MAP_LOOKS, look } from './looks.ts';
import type { Particles } from './particles.ts';

export interface OneShot { fx: string; x: number; y: number; t: number; life: number }
export interface FxWorld { ps: Particles; cam: Camera; shots: OneShot[]; flashes: { x: number; y: number; r: number; c: string; t: number; life: number }[]; bounce: Map<number, number>; viewer: 0 | 1 | null;
  /** Ponta do cajado de quem atirou, se o tiro saiu mesmo dele. */ muzzle: (owner: number, x: number, y: number) => [number, number] | null }

const RUNE_FX = [{ c: ['#ffc4c4', '#ff6a78', '#c92a44'], text: 'VIDA' }, { c: ['#e0f2ff', '#69b0ff', '#2f6ae0'], text: 'MANA' }, { c: ['#fff2c0', '#ffc04a', '#d97e1c'], text: 'PODER' }] as const;
const STATUS_TEXT: Partial<Record<string, [string, string]>> = { root: ['PRESO', '#8fd06a'], stun: ['CONGELADO', '#aef0ff'], charm: ['ENCANTADO', '#ff9cc4'], shield: ['ESCUDO', '#d8f5fd'], invis: ['SUMIU', '#d59bff'] };

/** Clarões grandes: no máximo 2,7 por segundo, somando os dois magos, para não piscar na cara de ninguém. */
const FLASH_GAP = 370; let lastFlash = -FLASH_GAP;

/** Traduz o que a simulação contou em som, partículas e tremor. */
export function playEvent(e: SimEvent, s: MatchState, w: FxWorld): void {
  const { ps, cam } = w, map = MAPS[s.map], ml = MAP_LOOKS[s.map];
  const pan = (x: number): number => ((x - cam.x) / cam.w - 0.5) * 1.4;
  const play = (n: SfxName | undefined, x: number): void => { if (n && cam.sees(x, cam.y + 10, 200)) sfx(n, pan(x)); };
  const flash = (x: number, y: number, r: number, c: string, life = 0.25): void => { if (r >= 90) { const now = performance.now(); if (now - lastFlash < FLASH_GAP) return; lastFlash = now; } w.flashes.push({ x, y, r, c, t: life, life }); };
  switch (e.k) {
    case 'shoot': {
      const l = look(e.s), [x, y] = w.muzzle(e.o, e.x, e.y) ?? [e.x, e.y - 18];
      play(l.cast, e.x); ps.burst(x, y + 18, { n: 7, c: l.c, speed: 80, life: 0.3, glow: true, z: 18 }); flash(x, y, 44, l.light, 0.15);
      break;
    }
    case 'cast': {
      const m = s.mages[e.m as 0 | 1];
      if (e.slot === 4) { const c = MAGES[m.kind].magic; ps.ring(m.x, m.y, 10, 90, c, 0.6, 4); ps.burst(m.x, m.y, { n: 30, c: ['#ffffff', c], speed: 40, up: 130, life: 0.8, glow: true, spread: 22, z: 2 }); cam.shake(0.3); }
      break;
    }
    case 'impact': {
      const l = look(e.s);
      play(l.hit, e.x); ps.burst(e.x, e.y, { n: 12, c: l.c, speed: 130, up: 60, g: 260, life: 0.4, z: 16, glow: e.s !== 'wooden_arrow' }); flash(e.x, e.y - 16, 52, l.light, 0.18);
      if (e.s === 'fireball') { ps.ring(e.x, e.y - 14, 6, 42, '#ff9a3d', 0.25, 4); ps.burst(e.x, e.y, { n: 14, c: l.c, speed: 150, life: 0.45, glow: true, size: 3 }); cam.shake(0.12); }
      break;
    }
    case 'hit': {
      const mine = e.m === w.viewer, big = e.dmg >= 14;
      ps.label(e.x, s.mages[e.m as 0 | 1].ghost ? e.y : s.mages[e.m as 0 | 1].y, String(Math.max(1, Math.round(e.dmg))), mine ? '#ff6a6a' : big ? '#ffd76b' : '#ffffff', big);
      if (e.dmg >= 5) { play('hit', e.x); ps.burst(e.x, e.y, { n: Math.min(18, 4 + e.dmg), c: ['#ffd9d0', '#e0303a', '#7a0f1c'], speed: 110, up: 90, g: 380, life: 0.5, z: 18 }); cam.shake(mine ? 0.12 + e.dmg * 0.018 : 0.06); } else play('tick', e.x);
      break;
    }
    case 'block': play('block', e.x); ps.burst(e.x, e.y, { n: 10, c: ['#ffffff', '#b8ecfb', '#4f97c4'], speed: 120, up: 60, g: 300, life: 0.4, z: 20 }); break;
    case 'heal': if (e.v >= 1) { play('heal', e.x); ps.label(e.x, e.y, `+${Math.round(e.v)}`, '#7dff9a'); ps.burst(e.x, e.y, { n: 12, c: ['#e6ffe0', '#7dff9a', '#2fae5a'], speed: 14, up: 60, life: 0.8, spread: 12, z: 4, glow: true }); } break;
    case 'status': {
      const t = STATUS_TEXT[e.s], m = s.mages[e.m as 0 | 1];
      if (t && !m.ghost) ps.label(m.x, m.y - 10, t[0], t[1]);
      break;
    }
    case 'zone': zoneFx(e, s, w, flash, play); break;
    case 'blink': case 'portal': {
      const c = e.k === 'portal' ? ['#f0e6ff', '#a98bff', '#3d1a86'] : look(s.mages[e.m as 0 | 1].kind === 'necromante' ? 'shadow_pool' : s.mages[e.m as 0 | 1].kind === 'voltaire' ? 'bolt' : 'time_bubble').c;
      play(e.k === 'portal' ? 'portal' : 'blink', e.x2);
      for (const [x, y] of [[e.x, e.y], [e.x2, e.y2]] as const) { ps.burst(x, y, { n: 22, c, speed: 70, up: 70, life: 0.55, spread: 10, z: 10, glow: true }); ps.ring(x, y - 16, 26, 3, c[1]!, 0.3, 3, false); }
      if (s.mages[e.m as 0 | 1].kind === 'voltaire' && e.k === 'blink') ps.bolt(e.x, e.y - 18, e.x2, e.y2 - 18, '#ffe95e', 0.3, 3);
      break;
    }
    case 'break': {
      const o = map.objects[e.i]!;
      if (o.k === 'crystal') { play('crystal', o.x); ps.burst(o.x, o.y, { n: 26, c: ['#eaf7ff', '#8cc6ff', '#2c55bd'], speed: 140, up: 120, g: 420, life: 0.7, size: 3 }); flash(o.x, o.y - 12, 90, '#6aa8ff', 0.35); }
      if (o.k === 'bush') { play('leaves', o.x); ps.burst(o.x, o.y, { n: 26, c: ml.leaf, speed: 110, up: 90, g: 180, life: 0.9, size: 3 }); }
      if (o.k === 'barrel') ps.burst(o.x, o.y, { n: 16, c: ['#bd8650', '#6e4424', '#24140b'], speed: 190, up: 170, g: 420, life: 0.8, size: 3 });
      break;
    }
    case 'spawn': { const o = map.objects[e.i]!; ps.burst(o.x, o.y, { n: 8, c: ml.dust, speed: 40, life: 0.4, z: 2 }); break; }
    case 'rune': { const o = map.objects[e.i]!, r = RUNE_FX[e.v] ?? RUNE_FX[0]; play('rune', o.x); ps.label(o.x, o.y, r.text, r.c[1]); ps.burst(o.x, o.y, { n: 24, c: r.c, speed: 40, up: 110, life: 0.8, glow: true, spread: 10, z: 4 }); ps.ring(o.x, o.y, 8, 40, r.c[1], 0.4, 3); break; }
    case 'bounce': { const o = map.objects[e.i]!; play('boing', o.x); w.bounce.set(e.i, 0.4); ps.ring(o.x, o.y, 8, 30, '#ffa79c', 0.3, 2); break; }
    case 'altar': { const o = map.objects[e.i]!; play('altar', o.x); ps.ring(o.x, o.y, 10, 110, '#6fffd0', 0.7, 5); flash(o.x, o.y, 160, '#6fffd0', 0.6); cam.shake(0.25); break; }
    case 'summon': play('summon', e.x); ps.burst(e.x, e.y, { n: 12, c: e.s === 'mirage' ? ['#fff7cf', '#d59bff', '#43286e'] : ['#a79b84', '#5a4a3a', '#2a2018'], speed: 60, up: 60, g: 200, life: 0.5, z: 2 }); break;
    case 'unsummon': play(e.s === 'mirage' ? 'blink' : 'bones', e.x); ps.burst(e.x, e.y, { n: 14, c: e.s === 'mirage' ? ['#fff7cf', '#d59bff', '#43286e'] : ['#f8f2de', '#ddd3ba', '#6b6152'], speed: 90, up: 90, g: 350, life: 0.6, size: 3 }); break;
    case 'wallbreak': play('leaves', e.x); ps.burst(e.x, e.y, { n: 6, c: ['#8fae48', '#3b5220', '#d9cfae'], speed: 60, up: 60, g: 250, life: 0.5 }); break;
    case 'death': play('death', e.x); ps.burst(e.x, e.y, { n: 60, c: ['#ffffff', MAGES[s.mages[e.m as 0 | 1].kind].magic, '#5c151b'], speed: 150, up: 130, g: 160, life: 1.2, glow: true, size: 3 }); ps.ring(e.x, e.y, 8, 130, '#ffffff', 0.6, 5); cam.shake(0.7); break;
    case 'phase': break;
  }
}

function zoneFx(e: Extract<SimEvent, { k: 'zone' }>, s: MatchState, w: FxWorld, flash: (x: number, y: number, r: number, c: string, life?: number) => void, play: (n: SfxName | undefined, x: number) => void): void {
  const { ps, cam } = w, l = look(e.s);
  if (e.s === 'zap') { const foe = s.mages.reduce((a, b) => (Math.hypot(a.x - e.x, a.y - e.y) < Math.hypot(b.x - e.x, b.y - e.y) ? a : b)); play('zap', e.x); ps.bolt(e.x, e.y - 18, foe.x, foe.y - 20, '#b0a4ff', 0.16, 1, 7); return; }
  const sp = ZONES.get(e.s);
  if (!sp || sp.scene || sp.at === 'arena') return;
  play(l.cast, e.x);
  const r = sp.radius;
  if (e.s === 'hour') { const c = Math.cos(e.a), q = Math.sin(e.a); ps.bolt(e.x, e.y, e.x + c * sp.length!, e.y + q * sp.length!, '#ffdd7a', 0.3, 4, 0); for (let d = 30; d < sp.length!; d += 24) ps.burst(e.x + c * d, e.y + q * d, { n: 2, c: l.c, speed: 40, up: 50, life: 0.5, glow: true, z: 2 }); return; }
  if (sp.length) {
    const ex = e.x + Math.cos(e.a) * sp.length, ey = e.y + Math.sin(e.a) * sp.length;
    for (let i = 0; i < 3; i++) ps.bolt(e.x, e.y - 18, ex, ey - 18, l.c[1]!, 0.22 + i * 0.05, 4 - i, e.s === 'bolt' ? 10 : 3);
    for (let d = 20; d < sp.length; d += 26) { const x = e.x + Math.cos(e.a) * d, y = e.y + Math.sin(e.a) * d; ps.burst(x, y, { n: 4, c: l.c, speed: 60, life: 0.45, glow: true, z: 18 }); flash(x, y - 14, 50, l.light, 0.2); }
    cam.shake(0.2);
    return;
  }
  if (e.s === 'grave_roots' || e.s === 'skull_tree') { const big = e.s === 'skull_tree'; ps.burst(e.x, e.y, { n: big ? 46 : 14, c: ['#a88a66', '#5e4634', '#3fae4c'], speed: big ? 240 : 100, up: big ? 240 : 140, g: 420, life: 0.8, z: 2, size: big ? 5 : 3 }); ps.ring(e.x, e.y, 6, r * 1.05, '#7dff8a', 0.4, big ? 6 : 3); cam.shake(big ? 0.5 : 0.08); return; }
  if (e.s === 'roots') { w.shots.push({ fx: e.s, x: e.x, y: e.y, t: 0, life: 0.75 }); ps.burst(e.x, e.y, { n: 16, c: ['#8a6b3c', '#5d4526', '#22b14c'], speed: 110, up: 130, g: 420, life: 0.6, z: 2, size: 3 }); cam.shake(0.16); return; }
  if (e.s === 'sky_strike') { ps.bolt(e.x + 30, e.y - 260, e.x, e.y, '#ffe95e', 0.3, 4, 16); ps.bolt(e.x - 14, e.y - 260, e.x, e.y, '#fffde0', 0.2, 2, 20); ps.scorch(e.x, e.y, 16, '#1a1408'); }
  if (['meteor', 'volcano_rock', 'barrel_boom'].includes(e.s)) {
    ps.burst(e.x, e.y, { n: 34, c: l.c, speed: r * 3.4, up: 150, g: 320, life: 0.7, glow: true, size: 3, z: 4 }); ps.burst(e.x, e.y, { n: 14, c: ['#6d5a58', '#46383a', '#2a2224'], speed: r * 1.6, up: 60, life: 1.1, size: 4, z: 8 });
    ps.scorch(e.x, e.y, r * 0.6, '#160c0a', 7); cam.shake(0.4);
  }
  if (e.s === 'dragon_fire') { ps.burst(e.x, e.y, { n: 16, c: l.c, speed: 170, up: 120, g: 200, life: 0.7, glow: true, size: 4, z: 4 }); ps.scorch(e.x, e.y, r * 0.55, '#160c0a', 6); flash(e.x, e.y, r * 2, l.light, 0.4); cam.shake(0.14); return; }
  if (!sp.every) { ps.ring(e.x, e.y, 6, r * 1.05, l.c[1]!, 0.4, 5); ps.ring(e.x, e.y, 2, r * 0.7, '#ffffff', 0.3, 3); ps.burst(e.x, e.y, { n: Math.round(r / 4), c: l.c, speed: r * 2.4, up: 40, life: 0.5, glow: true, z: 6 }); flash(e.x, e.y, r * 2.2, l.light, 0.32); }
  if (e.s === 'heart_rain') cam.shake(0.1);
  if (e.s === 'giant_hand') cam.shake(0.25);
  if (e.s === 'scythe') { const a = Math.random() * 6; for (let i = 0; i < 9; i++) { const q = a + i * 0.32; ps.burst(e.x + Math.cos(q) * r * 0.8, e.y + Math.sin(q) * r * 0.7, { n: 3, c: l.c, speed: 60, life: 0.4, glow: true, z: 14, size: 3 }); } cam.shake(0.2); }
  if (e.s === 'ice_lance') ps.burst(e.x, e.y, { n: 12, c: l.c, speed: 130, up: 120, g: 420, life: 0.6, size: 3, z: 4 });
  if (e.s === 'colossus_slam') { ps.burst(e.x, e.y, { n: 50, c: l.c, speed: 300, up: 170, g: 380, life: 0.9, size: 4, z: 4 }); ps.ring(e.x, e.y, 20, r * 1.5, '#ffffff', 0.6, 7); cam.shake(0.65); }
  if (e.s === 'judgment') { for (let i = 0; i < 6; i++) ps.bolt(e.x + (i - 2.5) * 26, e.y - 330, e.x + (i - 2.5) * 12, e.y, i % 2 ? '#fffde0' : '#ffe95e', 0.5 + i * 0.03, 9 - i, 24); ps.burst(e.x, e.y, { n: 60, c: l.c, speed: 320, up: 200, g: 260, life: 0.8, glow: true, size: 3, z: 4 }); ps.scorch(e.x, e.y, r * 0.7, '#1a1408', 8); flash(e.x, e.y, 460, l.light, 0.5); cam.shake(0.8); }
  if (e.s === 'giant_heart') { ps.burst(e.x, e.y, { n: 80, c: l.c, speed: 300, up: 220, g: 260, life: 1.1, glow: true, size: 5, z: 6 }); for (let i = 1; i < 4; i++) ps.ring(e.x, e.y, 10, r * (0.6 + i * 0.3), i % 2 ? '#ff7aa8' : '#ffffff', 0.4 + i * 0.12, 6); flash(e.x, e.y, 340, l.light, 0.5); cam.shake(0.6); }
  if (e.s === 'midnight') { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ps.bolt(e.x + Math.cos(a) * r * 0.8, e.y + Math.sin(a) * r * 0.7, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.88, '#ffdd7a', 0.7, 2, 0); } cam.shake(0.45); }
}
