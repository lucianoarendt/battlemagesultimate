import { FOES, MAGES, MAPS, type MatchState, type SimEvent, TANK_R, ZONES, iron as ironOf, stilled } from '@bm/sim';
import { type SfxName, sfx } from '../audio/sfx.ts';
import type { Camera } from './camera.ts';
import { lawnEvent } from './lawn-fx.ts';
import { MAP_LOOKS, look } from './looks.ts';
import type { Particles } from './particles.ts';

export interface OneShot { fx: string; x: number; y: number; t: number; life: number; /** Rastro de lâmina, com o ângulo do golpe; `fx` é então a área. */ slash?: number; /** Corrente: `slash` é o ângulo dela. */ chain?: { length: number; turn: number; hot: boolean; hook?: boolean } }
export interface FxWorld { ps: Particles; cam: Camera; shots: OneShot[]; flashes: { x: number; y: number; r: number; c: string; t: number; life: number }[]; bounce: Map<number, number>; viewer: 0 | 1 | null;
  /** Ponta do cajado de quem atirou, se o tiro saiu mesmo dele. */ muzzle: (owner: number, x: number, y: number) => [number, number] | null }

const RUNE_FX = [{ c: ['#ffc4c4', '#ff6a78', '#c92a44'], text: 'VIDA' }, { c: ['#e0f2ff', '#69b0ff', '#2f6ae0'], text: 'MANA' }, { c: ['#fff2c0', '#ffc04a', '#d97e1c'], text: 'PODER' }] as const;
const STATUS_TEXT: Partial<Record<string, [string, string]>> = { root: ['PRESO', '#8fd06a'], stun: ['CONGELADO', '#aef0ff'], charm: ['ENCANTADO', '#ff9cc4'], shield: ['ESCUDO', '#d8f5fd'], invis: ['SUMIU', '#d59bff'] };

/** Clarões grandes: no máximo 2,7 por segundo, somando os dois magos, para não piscar na cara de ninguém. */
const FLASH_GAP = 370; let lastFlash = -FLASH_GAP;

/** Máquinas da Torre: ao cair, espirram metal, não alma. */
const WIRED: ReadonlySet<string> = new Set(['bobina', 'zangao', 'condensador', 'repetidor']);
/** Traduz o que a simulação contou em som, partículas e tremor. */
export function playEvent(e: SimEvent, s: MatchState, w: FxWorld): void {
  const { ps, cam } = w, map = MAPS[s.map], ml = MAP_LOOKS[s.map];
  const pan = (x: number): number => ((x - cam.x) / cam.w - 0.5) * 1.4;
  const play = (n: SfxName | undefined, x: number): void => { if (n && cam.sees(x, cam.y + 10, 200)) sfx(n, pan(x)); };
  const flash = (x: number, y: number, r: number, c: string, life = 0.25): void => { if (r >= 90) { const now = performance.now(); if (now - lastFlash < FLASH_GAP) return; lastFlash = now; } w.flashes.push({ x, y, r, c, t: life, life }); };
  if (s.map === 'masmorra_gramado' && lawnEvent(e, s, w, flash, play)) return;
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
      const mine = !!s.story || e.m === w.viewer, big = e.dmg >= 14;
      ps.label(e.x, s.mages[e.m as 0 | 1].ghost ? e.y : s.mages[e.m as 0 | 1].y, String(Math.max(1, Math.round(e.dmg))), mine ? '#ff6a6a' : big ? '#ffd76b' : '#ffffff', big);
      if (e.dmg >= 5) { play('hit', e.x); ps.burst(e.x, e.y, { n: Math.min(18, 4 + e.dmg), c: ['#ffd9d0', '#e0303a', '#7a0f1c'], speed: 110, up: 90, g: 380, life: 0.5, z: 18 }); cam.shake(mine ? 0.12 + e.dmg * 0.018 : 0.06); } else play('tick', e.x);
      break;
    }
    case 'block': play('block', e.x); ps.burst(e.x, e.y, { n: 10, c: ['#ffffff', '#b8ecfb', '#4f97c4'], speed: 120, up: 60, g: 300, life: 0.4, z: 20 }); break;
    case 'heal': if (e.v >= 1) { play('heal', e.x); ps.label(e.x, e.y, `+${Math.round(e.v)}`, '#7dff9a'); ps.burst(e.x, e.y, { n: 12, c: ['#e6ffe0', '#7dff9a', '#2fae5a'], speed: 14, up: 60, life: 0.8, spread: 12, z: 4, glow: true }); } break;
    case 'status': {
      const t = STATUS_TEXT[e.s], m = s.mages[e.m as 0 | 1];
      if (e.s === 'stun' && s.map === 'masmorra_torre') break; // ali quem prende é a corrente, e o choque tem o próprio aviso
      if (t && !m.ghost) ps.label(m.x, m.y - 10, t[0], t[1]);
      break;
    }
    case 'spark': play('zap', e.x2); for (let i = 0; i < 2; i++) ps.bolt(e.x, e.y - 18, e.x2, e.y2 - 18, i ? '#ffffff' : '#ffe95e', 0.26, 4 - i * 2, 10); ps.burst(e.x2, e.y2, { n: 8, c: ['#ffffff', '#ffe95e'], speed: 90, up: 40, life: 0.3, glow: true, z: 18 }); flash(e.x2, e.y2 - 16, 70, '#ffe95e', 0.15); break;
    case 'zone': zoneFx(e, s, w, flash, play); break;
    case 'swap': // as duas pontas ganham o mesmo efeito: dá para ver que houve troca, não quem ficou onde
      play('fork', e.x2); ps.bolt(e.x, e.y - 22, e.x2, e.y2 - 22, '#ffdd7a', 0.28, 2, 3);
      for (const [x, y] of [[e.x, e.y], [e.x2, e.y2]] as const) { ps.ring(x, y - 22, 34, 3, '#ffdd7a', 0.35, 4, false); ps.ring(x, y, 6, 40, '#d59bff', 0.35, 3); ps.burst(x, y, { n: 20, c: ['#fff7cf', '#ffdd7a', '#d59bff'], speed: 60, up: 80, life: 0.5, spread: 10, z: 8, glow: true }); }
      break;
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
      if (o.k === 'hedge') { play('leaves', o.x); ps.burst(o.x, o.y, { n: 22, c: ['#989aa4', '#50505a', '#34343a', '#1c1c20'], speed: 110, up: 90, g: 180, life: 0.9, size: 3 }); }
      if (o.k === 'bush') { play('leaves', o.x); ps.burst(o.x, o.y, { n: 26, c: ml.leaf, speed: 110, up: 90, g: 180, life: 0.9, size: 3 }); }
      if (o.k === 'pillar') { play('thud', o.x); ps.burst(o.x, o.y, { n: 60, c: ['#c6bfdc', '#6b6389', '#453e60'], speed: 200, up: 200, g: 420, life: 1, size: 5, z: 30 }); }
      if (o.k === 'sheet' || o.k === 'rotten' || o.k === 'water' || o.k === 'column') { const many = s.sums.some((x) => FOES[x.s]?.ship); play('ice', o.x); if (!many) play('splash', o.x); ps.burst(o.x, o.y, { n: o.k === 'column' ? 40 : many ? 5 : 14, c: ['#ffffff', '#c4ecfa', '#7cc0e0', '#3f86b8'], speed: 120, up: 110, g: 420, life: 0.6, size: o.k === 'column' ? 5 : 4, z: 2 }); if (o.k === 'column') cam.shake(0.2); }
      if (o.k === 'barrel') ps.burst(o.x, o.y, { n: 16, c: ['#bd8650', '#6e4424', '#24140b'], speed: 190, up: 170, g: 420, life: 0.8, size: 3 });
      break;
    }
    case 'spawn': { const o = map.objects[e.i]!; ps.burst(o.x, o.y, { n: 8, c: ml.dust, speed: 40, life: 0.4, z: 2 }); break; }
    case 'rune': { const o = map.objects[e.i]!, r = RUNE_FX[e.v] ?? RUNE_FX[0]; play('rune', o.x); ps.label(o.x, o.y, r.text, r.c[1]); ps.burst(o.x, o.y, { n: 24, c: r.c, speed: 40, up: 110, life: 0.8, glow: true, spread: 10, z: 4 }); ps.ring(o.x, o.y, 8, 40, r.c[1], 0.4, 3); break; }
    case 'bounce': { const o = map.objects[e.i]!; play('boing', o.x); w.bounce.set(e.i, 0.4); ps.ring(o.x, o.y, 8, 30, '#ffa79c', 0.3, 2); break; }
    case 'altar': { const o = map.objects[e.i]!; play('altar', o.x); ps.ring(o.x, o.y, 10, 110, '#6fffd0', 0.7, 5); flash(o.x, o.y, 160, '#6fffd0', 0.6); cam.shake(0.25); break; }
    case 'summon':
      if (e.s === 'mirage') { // a linha do tempo se parte: um risco fino até onde o futuro se abre
        play('fork', e.x); ps.ring(e.x, e.y, 26, 4, '#ffdd7a', 0.45, 3); ps.burst(e.x, e.y, { n: 14, c: ['#fff7cf', '#ffdd7a', '#d59bff'], speed: 30, up: 90, life: 0.7, z: 4, glow: true, spread: 10 }); break;
      }
      play('summon', e.x); ps.burst(e.x, e.y, { n: 12, c: ['#a79b84', '#5a4a3a', '#2a2018'], speed: 60, up: 60, g: 200, life: 0.5, z: 2 }); break;
    case 'unsummon':
      if (e.s === 'mirage') { // o futuro que não aconteceu volta para dentro de si e escorre como areia
        play('undo', e.x); ps.ring(e.x, e.y - 22, 34, 2, '#ffdd7a', 0.5, 4, false); ps.ring(e.x, e.y, 22, 2, '#d59bff', 0.4, 3);
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); ps.bolt(e.x + c * 20, e.y - 24 + q * 24, e.x + c * 27, e.y - 24 + q * 32, i % 3 ? '#d59bff' : '#ffdd7a', 0.35, 1, 0); }
        for (let i = 0; i < 7; i++) ps.burst(e.x, e.y, { n: 9, c: ['#fff7cf', '#ffdd7a', '#d8aa3f', '#8a5f1c'], speed: 10, g: 190, drag: 1, life: 0.9, size: 2, z: 6 + i * 8, spread: 8 });
        break;
      }
      play('bones', e.x); ps.burst(e.x, e.y, { n: 14, c: ['#f8f2de', '#ddd3ba', '#6b6152'], speed: 90, up: 90, g: 350, life: 0.6, size: 3 }); break;
    case 'wallbreak': play('leaves', e.x); ps.burst(e.x, e.y, { n: 6, c: ['#8fae48', '#3b5220', '#d9cfae'], speed: 60, up: 60, g: 250, life: 0.5 }); break;
    case 'death': play('death', e.x); ps.burst(e.x, e.y, { n: 60, c: ['#ffffff', MAGES[s.mages[e.m as 0 | 1].kind].magic, '#5c151b'], speed: 150, up: 130, g: 160, life: 1.2, glow: true, size: 3 }); ps.ring(e.x, e.y, 8, 130, '#ffffff', 0.6, 5); cam.shake(0.7); break;
    case 'foehit': {
      const at = s.sums.find((x) => x.id === e.id), metal = at ? ironOf(at) : null, big = e.dmg >= 14; ps.label(e.x, e.y + 12, String(Math.max(1, Math.round(e.dmg))), metal === 'cold' ? '#97a3ba' : metal === 'hot' ? '#ff9a3d' : big ? '#ffd76b' : '#ffffff', big);
      if (metal === 'cold' && e.dmg >= 3) { play('block', e.x); ps.burst(e.x, e.y + 12, { n: 7, c: ['#ffffff', '#c6cbdb', '#8d92a6'], speed: 130, up: 60, g: 380, life: 0.28, z: 20 }); break; } // o golpe resvala no ferro frio
      if (e.dmg < 3) { play('tick', e.x); break; }
      play('hit', e.x); ps.burst(e.x, e.y + 12, { n: Math.min(14, 4 + e.dmg), c: ['#fff8e2', '#dfd2ae', '#8f7c5c'], speed: 110, up: 80, g: 380, life: 0.45, z: 18 }); cam.shake(0.03 + Math.min(0.08, e.dmg * 0.003));
      break;
    }
    case 'foeblock': play('block', e.x); ps.burst(e.x, e.y + 12, { n: 8, c: ['#ffffff', '#ffe08a', '#8d92a6'], speed: 150, up: 70, g: 380, life: 0.3, z: 20, glow: true }); break;
    case 'foedeath': {
      const boss = FOES[e.s]?.boss, dead = FOES[e.s]?.undead, big = !!boss || FOES[e.s]?.big, iron = FOES[e.s]?.big || WIRED.has(e.s) || e.s === 'serrote' || e.s === 'lenhador_mor' || FOES[e.s]?.iron;
      if (iron) { sfx('boom', pan(e.x)); ps.burst(e.x, e.y, { n: big ? 90 : 18, c: ['#ffffff', '#c6cbdb', '#8d92a6', '#373a49'], speed: big ? 280 : 130, up: big ? 240 : 130, g: 460, life: big ? 1.2 : 0.6, size: big ? 5 : 3, z: 16 }); ps.burst(e.x, e.y, { n: big ? 60 : 12, c: ['#fff4c4', '#ffb04a', '#e8622c'], speed: big ? 200 : 90, up: 120, life: 0.8, glow: true, size: 3, z: 14 }); if (big) { flash(e.x, e.y - 30, 280, '#ffb04a', 0.5); cam.shake(0.6); } if (!boss) break; }
      play(boss ? 'judgment' : dead ? 'bones' : 'death', e.x);
      ps.burst(e.x, e.y, { n: boss ? 120 : 24, c: dead || boss ? ['#fff8e2', '#dfd2ae', '#6a5a4a'] : ['#ffe0b0', '#d99a34', '#6b4316'], speed: boss ? 300 : 120, up: boss ? 240 : 120, g: 360, life: boss ? 1.4 : 0.7, size: boss ? 5 : 3, z: 10 });
      ps.burst(e.x, e.y, { n: boss ? 70 : 9, c: ['#ffffff', '#c4e4ff', '#6fb7ff'], speed: boss ? 120 : 26, up: boss ? 190 : 80, life: boss ? 2.2 : 1, glow: true, spread: boss ? 40 : 8, z: 12 }); // a alma se solta
      if (boss) { for (let i = 1; i < 4; i++) ps.ring(e.x, e.y, 10, 130 * i, i % 2 ? '#c4e4ff' : '#ffffff', 0.5 + i * 0.25, 6); flash(e.x, e.y, 420, '#c4e4ff', 0.6); cam.shake(1); } else cam.shake(0.08);
      break;
    }
    case 'foeact': if (e.a === 'volta') { ps.ring(e.x, e.y - 20, 30, 4, '#fff7cf', 0.3, 3, false); ps.burst(e.x, e.y, { n: 8, c: ['#fff7cf', '#d59bff'], speed: 30, up: 30, life: 0.4, glow: true, z: 18 }); break; }
      if (e.a === 'foge') { play('growl', e.x); sfx('nova', pan(e.x)); ps.label(e.x, e.y - 60, 'RECUOU!', '#ffe08a', true); ps.burst(e.x, e.y, { n: 90, c: ['#ffffff', '#c6cbdb', '#8d92a6', '#5c6072'], speed: 120, up: 110, life: 1.8, size: 6, spread: 34, z: 14 }); cam.shake(0.35); break; }
      if (e.a === 'bate') { play('thud', e.x); sfx('block', pan(e.x)); ps.label(e.x, e.y - 40, 'TONTO!', '#ffe08a', true); ps.burst(e.x, e.y, { n: 40, c: ['#ffffff', '#ffe08a', '#98784c'], speed: 200, up: 150, g: 420, life: 0.7, size: 4, z: 10 }); cam.shake(0.45); break; }
      if (FOES[e.s]?.big) { play(e.a === 'sopra' || e.a === 'cospe' ? 'nova' : 'chain', e.x); ps.burst(e.x, e.y, { n: 10, c: ['#ffffff', '#c6cbdb', '#8d92a6'], speed: 30, up: 90, life: 0.8, size: 4, z: 60, spread: 12 }); break; }
      if (FOES[e.s]?.boss) { play(e.a === 'urra' ? 'growl' : 'chain', e.x); if (e.a === 'urra') { ps.ring(e.x, e.y - 90, 20, 190, '#ffffff', 0.6, 4, false); cam.shake(0.45); } } else if (e.s === 'saqueador' && e.a === 'tiro') play('fuse', e.x); break;
    case 'story': {
      const m = s.mages[s.story!.lead], o = map.objects[e.v];
      if (e.e === 'wisp') {
        const w = s.story!.wisp ?? m, c = ['#ffffff', '#c4e4ff', '#6fb7ff'];
        if (e.v === 1) { play('rune', m.x); ps.ring(m.x, m.y - 16, 44, 12, '#c4e4ff', 0.45, 4, false); ps.ring(m.x, m.y, 8, 60, '#6fb7ff', 0.5, 4); for (let n = 0; n < 8; n++) { const k = n / 7; ps.burst(w.x + (m.x - w.x) * k, w.y - 20 + (m.y - w.y) * k, { n: 3, c, speed: 14, up: 24, life: 0.6, glow: true, z: 6 }); } flash(m.x, m.y - 14, 130, '#6fb7ff', 0.4); }
        else { play('memory', w.x); ps.burst(w.x, w.y - 18, { n: 26, c, speed: 50, up: 70, life: 0.8, glow: true, z: 8 }); flash(w.x, w.y - 18, 110, '#6fb7ff', 0.4); }
      }
      if (e.e === 'altar' && o) { play('altar', o.x); ps.ring(o.x, o.y, 10, 120, '#6fffd0', 0.8, 5); ps.burst(o.x, o.y, { n: 40, c: ['#e6fff6', '#8cf0cf', '#3fbf9a'], speed: 30, up: 150, life: 1.1, glow: true, spread: 24, z: 2 }); flash(o.x, o.y, 180, '#6fffd0', 0.6); cam.shake(0.3); }
      if (e.e === 'fire' && o) { play('fire', o.x); sfx('altar'); ps.ring(o.x, o.y, 10, 130, '#6fb7ff', 0.9, 5); ps.burst(o.x, o.y, { n: 60, c: ['#ffffff', '#c4e4ff', '#6fb7ff', '#2f78d8'], speed: 50, up: 190, life: 1.3, glow: true, spread: 14, z: 6 }); flash(o.x, o.y, 260, '#5aa0ff', 0.7); }
      if (e.e === 'letter' && o) { play('love', o.x); ps.burst(o.x, o.y, { n: 24, c: ['#ffffff', '#ffd0e2', '#ff7aa8'], speed: 40, up: 90, life: 0.9, glow: true, z: 6 }); }
      if (e.e === 'offer') play('memory', m.x);
      if (e.e === 'bow') { play('altar', m.x); ps.ring(m.x, m.y, 10, 210, '#6fb7ff', 1.1, 5); flash(m.x, m.y, 240, '#6fb7ff', 0.6); cam.shake(0.18); for (const p of s.story!.offer ?? []) { ps.ring(p.x, p.y, 4, 40, '#c4e4ff', 0.7, 3); ps.burst(p.x, p.y, { n: 26, c: ['#ffffff', '#c4e4ff', '#6fb7ff'], speed: 60, up: 60, life: 1, glow: true, spread: 16, z: 2 }); } }
      if (e.e === 'relic') { play('altar', m.x); sfx('rune'); ps.ring(m.x, m.y, 8, 120, '#c4e4ff', 0.8, 5); ps.burst(m.x, m.y, { n: 70, c: ['#ffffff', '#c4e4ff', '#6fb7ff', '#ffe08a'], speed: 60, up: 170, life: 1.3, glow: true, spread: 90, z: 6 }); flash(m.x, m.y, 200, '#6fb7ff'); }
      if (e.e === 'clear') { play('gate', m.x); sfx('rune'); }
      if (e.e === 'wave') play('summon', m.x);
      if (e.e === 'room' && s.story!.at >= 0) play('gate', m.x);
      if (e.e === 'rose') { sfx('altar'); ps.ring(m.x, m.y, 8, 140, '#8f6bd0', 0.9, 6); ps.burst(m.x, m.y, { n: 60, c: ['#ffffff', '#c4e4ff', '#6fb7ff'], speed: 90, up: 160, life: 1.2, glow: true, z: 4 }); }
      if (e.e === 'swap') { const c = MAGES[m.kind].magic; ps.label(m.x, m.y - 14, MAGES[m.kind].name, '#ffffff', true); play('blink', m.x); ps.ring(m.x, m.y - 18, 34, 4, c, 0.28, 3, false); ps.ring(m.x, m.y, 6, 54, '#ffffff', 0.35, 3); ps.burst(m.x, m.y, { n: 18, c: ['#ffffff', c], speed: 60, up: 90, life: 0.5, glow: true, spread: 10, z: 4 }); }
      if (e.e === 'down') { const d = s.mages[e.v as 0 | 1]; ps.label(d.x, d.y - 10, 'CAIU', '#ff8a8a', true); }
      if (e.e === 'back') { const d = s.mages[e.v as 0 | 1]; play('summon', d.x); ps.ring(d.x, d.y, 6, 70, '#8df5c8', 0.6, 4); ps.burst(d.x, d.y, { n: 34, c: ['#ffffff', '#8df5c8', '#4fd6a0'], speed: 40, up: 140, life: 0.9, glow: true, spread: 14, z: 2 }); }
      if (e.e === 'bridge' && o) { play('quake', o.x); sfx('roots', pan(o.x)); ps.ring(o.x, o.y, 10, 170, '#9be878', 0.9, 5); ps.burst(o.x, o.y, { n: 60, c: ['#e8ffb0', '#94b858', '#3f5a28', '#472a16'], speed: 170, up: 170, g: 380, life: 1, size: 4, z: 4 }); flash(o.x, o.y, 190, '#9be878', 0.5); cam.shake(0.45); }
      if (e.e === 'plate' && o) { play('gate', o.x); ps.ring(o.x, o.y, 8, 52, '#ffd76b', 0.4, 3); }
      if (e.e === 'board' || e.e === 'land') { const b = s.mages[e.v as 0 | 1]; play('splash', b.x); ps.ring(b.x, b.y, 8, 60, '#d8f0ea', 0.5, 3); ps.burst(b.x, b.y, { n: 18, c: ['#ffffff', '#d8f0ea', '#8df5c8'], speed: 90, up: 90, g: 320, life: 0.5, z: 3 }); }
      if (e.e === 'bare') { const b = s.sums.find((x) => x.id === e.v); if (b) { play('quake', b.x); sfx('crystal', pan(b.x)); ps.label(b.x, b.y - 150, 'CALDEIRA ABERTA!', '#ffe08a', true); ps.burst(b.x, b.y, { n: 60, c: ['#e8ffb0', '#94b858', '#3f5a28', '#c6cbdb'], speed: 200, up: 180, g: 380, life: 0.9, size: 4, z: 60 }); flash(b.x, b.y - 80, 260, '#ffb04a', 0.5); cam.shake(0.6); } }
      if (e.e === 'splash' && o) { play('splash', o.x); sfx('nova', pan(o.x)); ps.ring(o.x, o.y, 10, TANK_R, '#a8e4f4', 0.5, 6); ps.burst(o.x, o.y, { n: 60, c: ['#ffffff', '#a8e4f4', '#4aa8cc'], speed: 240, up: 170, g: 420, life: 0.7, size: 4, z: 14 }); ps.burst(o.x, o.y, { n: 24, c: ['#ffffff', '#d8dce8'], speed: 60, up: 90, life: 1.3, size: 6, spread: 50, z: 6 }); cam.shake(0.25); }
      if (e.e === 'crack') { const b = s.sums.find((x) => x.id === e.v); if (b) { const boss = !!FOES[b.s]?.boss; play('crystal', b.x); sfx(boss ? 'quake' : 'block', pan(b.x)); ps.label(b.x, b.y - (boss ? 190 : 34), boss ? 'A PLACA RACHOU!' : 'RACHOU!', '#a8e4f4', true); ps.burst(b.x, b.y, { n: boss ? 90 : 26, c: ['#ffffff', '#a8e4f4', '#8d92a6', '#474c5a'], speed: boss ? 260 : 140, up: 170, g: 420, life: 0.8, size: boss ? 5 : 3, z: boss ? 90 : 20 }); ps.burst(b.x, b.y, { n: boss ? 50 : 14, c: ['#ffffff', '#d8dce8'], speed: 40, up: 110, life: 1.4, size: 6, spread: boss ? 60 : 12, z: 20 }); if (boss) { flash(b.x, b.y - 90, 300, '#a8e4f4', 0.5); cam.shake(0.9); } } }
      if (e.e === 'burnt' && o) { play('fire', o.x); ps.burst(o.x, o.y + 120, { n: 50, c: ['#ffd76b', '#ff8a2a', '#5a2016', '#211a22'], speed: 120, up: 90, g: 200, life: 1, size: 4, spread: 80, z: 2 }); }
      if (e.e === 'grab' || e.e === 'free') { const b = s.mages[e.v as 0 | 1], on = e.e === 'grab'; play(on ? 'grab' : 'block', b.x); ps.label(b.x, b.y - 20, on ? 'PRESO NA TENAZ!' : 'SOLTOU!', on ? '#ff8a8a' : '#a8ffb0', true); ps.burst(b.x, b.y, { n: 24, c: ['#ffffff', '#ffd76b', '#8d92a6'], speed: 170, up: 90, g: 380, life: 0.45, z: 20 }); cam.shake(0.4); }
      if (e.e === 'flame' && o) { play('fire', o.x); ps.burst(o.x, o.y, { n: 24, c: ['#fff6d0', '#ffd76b', '#ff8a2a'], speed: 40, up: 120, life: 0.8, glow: true, z: 10 }); }
      if (e.e === 'gutter') { sfx('nova'); ps.label(m.x, m.y - 20, 'A chama apagou', '#c6cbdb', true); ps.burst(m.x, m.y, { n: 14, c: ['#ffffff', '#8f8898'], speed: 20, up: 70, life: 1, size: 5, z: 34 }); }
      if (e.e === 'fed' || e.e === 'blaze' || e.e === 'smother') {
        const { x, y } = s.story!.ember ?? s.mages[1], big = e.e === 'blaze'; play(e.e === 'smother' ? 'nova' : 'fire', x); if (big) { sfx('boom'); sfx('altar'); }
        ps.ring(x, y, 8, big ? 320 : 90, e.e === 'smother' ? '#8fb4e0' : '#ffb04a', big ? 1 : 0.6, big ? 9 : 4); ps.burst(x, y, { n: big ? 160 : 34, c: e.e === 'smother' ? ['#ffffff', '#8f8898', '#54444a'] : ['#fff6d0', '#ffd76b', '#ff8a2a', '#c2380f'], speed: big ? 300 : 60, up: big ? 220 : 130, life: big ? 1.3 : 0.9, glow: e.e !== 'smother', size: big ? 5 : 3, z: 14 }); if (big) { flash(x, y, 420, '#ffb04a', 0.7); cam.shake(1); }
      }
      if (e.e === 'creak' && o) { play('ice', o.x); ps.burst(o.x, o.y, { n: 5, c: ['#ffffff', '#c4ecfa'], speed: 40, up: 30, g: 200, life: 0.35, z: 1 }); }
      if (e.e === 'plunge') { const d = s.mages[e.v as 0 | 1]; play('splash', d.x); ps.label(d.x, d.y - 20, 'O GELO CEDEU!', '#a8e4ff', true); ps.burst(d.x, d.y, { n: 34, c: ['#ffffff', '#a8e4ff', '#3f86b8'], speed: 130, up: 170, g: 420, life: 0.7, size: 4, z: 3 }); cam.shake(0.35); }
      if (e.e === 'dunk' || e.e === 'statue' || e.e === 'shatter') { const b = s.sums.find((x) => x.id === e.v); if (b) {
        const [text, c] = e.e === 'dunk' ? ['ENCHARCADO', '#7cc0e0'] : e.e === 'statue' ? ['VIROU GELO!', '#c4f0ff'] : ['EM PEDAÇOS!', '#ffffff']; play(e.e === 'dunk' ? 'splash' : e.e === 'statue' ? 'ice' : 'crystal', b.x); ps.label(b.x, b.y - 34, text, c, true);
        ps.burst(b.x, b.y, { n: e.e === 'shatter' ? 46 : 22, c: ['#ffffff', '#c4ecfa', '#7cc0e0', '#3f86b8'], speed: e.e === 'shatter' ? 220 : 90, up: 150, g: 420, life: 0.7, size: e.e === 'shatter' ? 5 : 3, z: 14 }); if (e.e === 'shatter') { flash(b.x, b.y - 16, 88, '#c4f0ff'); cam.shake(0.2); } } }
      if (e.e === 'freeze' && o && (o.k === 'wire' || o.k === 'puddle')) { play('ice', o.x); ps.burst(o.x, o.y, { n: 6, c: ['#ffffff', '#c4ecfa'], speed: 40, up: 50, life: 0.6, glow: true, spread: 14, z: 1 }); break; }
      if (e.e === 'shock') { const d = s.mages[e.v as 0 | 1]; play('zap', d.x); ps.label(d.x, d.y - 20, 'CHOQUE!', '#c8f4ff', true); for (let i = 0; i < 3; i++) ps.bolt(d.x - 16 + i * 14, d.y + 2, d.x + 10 - i * 12, d.y - 52, '#c8f4ff', 0.22, 2, 9); ps.burst(d.x, d.y, { n: 14, c: ['#ffffff', '#6fd0ff'], speed: 110, up: 70, life: 0.35, glow: true, z: 14 }); cam.shake(0.2); }
      if ((e.e === 'relay' || e.e === 'urn') && o) { const c = e.e === 'relay' ? '#ffe95e' : '#6fb7ff'; play(e.e === 'relay' ? 'thunder' : 'soul', o.x); sfx('rune', pan(o.x)); ps.ring(o.x, o.y - 20, 6, 110, c, 0.6, 5, false); ps.burst(o.x, o.y, { n: 36, c: ['#ffffff', c], speed: 90, up: 130, life: 0.8, glow: true, z: 20 }); flash(o.x, o.y - 24, 180, c, 0.4); cam.shake(0.25); }
      if (e.e === 'hum') { const at = o ?? m; play('tick', at.x); if (o) { ps.label(o.x, o.y - 60, 'SEM CORRENTE', '#97a3ba', true); ps.burst(o.x, o.y, { n: 8, c: ['#ffe95e', '#6a6488'], speed: 40, up: 30, life: 0.4, z: 24 }); } }
      if (e.e === 'lift' && o) { play('gate', o.x); sfx('thunder'); ps.label(m.x, m.y - 30, 'O ELEVADOR DESCEU', '#ffe95e', true); cam.shake(0.4); }
      if (e.e === 'swallow' || e.e === 'overfill' || e.e === 'overload') { const b = s.sums.find((x) => x.id === e.v); if (b) {
        const boss = !!FOES[b.s]?.boss, h = boss ? 160 : 36;
        if (e.e === 'swallow') { play('drain', b.x); ps.ring(b.x, b.y - h, boss ? 54 : 24, 3, '#6fd0ff', 0.25, 3, false); ps.burst(b.x, b.y, { n: 5, c: ['#ffffff', '#6fd0ff'], speed: 26, life: 0.3, glow: true, z: h }); }
        if (e.e === 'overfill') { play('crystal', b.x); ps.label(b.x, b.y - 40, 'TRANSBORDOU!', '#c8f4ff', true); }
        if (e.e === 'overload') { sfx('judgment'); sfx('boom'); ps.label(b.x, b.y - 220, 'SOBRECARGA!', '#ffe95e', true); for (let i = 0; i < 9; i++) ps.bolt(b.x, b.y - 70, b.x + Math.cos(i * 0.7) * 200, b.y - 70 + Math.sin(i * 0.7) * 150, i % 2 ? '#ffffff' : '#6fd0ff', 0.4 + i * 0.03, 5, 20); ps.burst(b.x, b.y, { n: 110, c: ['#ffffff', '#c8f4ff', '#6fd0ff', '#ffe95e'], speed: 300, up: 190, g: 300, life: 1, glow: true, size: 4, z: 70 }); flash(b.x, b.y - 80, 380, '#c8f4ff', 0.6); cam.shake(1); } } }
      if (e.e === 'link') play('thud', m.x);
      if (e.e === 'blackout') { sfx('quake'); sfx('nova'); cam.shake(0.8); }
      if (e.e === 'eighth') { sfx('judgment'); sfx('thunder'); const b = s.sums.find((x) => FOES[x.s]?.dynamo); if (b) { for (let i = 0; i < 7; i++) ps.bolt(b.x + (i - 3) * 30, b.y - 420, b.x + (i - 3) * 8, b.y - 60, i % 2 ? '#fffde0' : '#ffe95e', 0.6 + i * 0.05, 10 - i, 26); ps.burst(b.x, b.y, { n: 170, c: ['#ffffff', '#fffde0', '#ffe95e', '#d1a52a'], speed: 360, up: 230, g: 260, life: 1.3, glow: true, size: 4, z: 60 }); flash(b.x, b.y - 60, 460, '#fff3a0', 0.8); } cam.shake(1); }
      if (e.e === 'freeze' && o) { play('nova', o.x); ps.ring(o.x, o.y, 6, 50, '#d8f5fd', 0.45, 3); ps.burst(o.x, o.y, { n: 12, c: ['#ffffff', '#c4ecfa'], speed: 40, up: 60, life: 0.7, glow: true, spread: 20, z: 1 }); }
      if (e.e === 'thaw' && o) { play('fire', o.x); ps.burst(o.x, o.y, { n: 20, c: ['#ffffff', '#c4ecfa', '#8d92a6'], speed: 40, up: 110, life: 0.9, size: 5, spread: 14, z: 6 }); }
      if (e.e === 'column' && o) { play('crystal', o.x); ps.ring(o.x, o.y, 6, 60, '#d8f5fd', 0.45, 4); ps.burst(o.x, o.y, { n: 30, c: ['#ffffff', '#c4ecfa', '#7cc0e0'], speed: 60, up: 200, g: 300, life: 0.8, size: 4, z: 4 }); cam.shake(0.15); }
      if (e.e === 'dive' && o) { play('splash', o.x); ps.ring(o.x, o.y, 6, 44, '#a8e4ff', 0.5, 3); ps.burst(o.x, o.y, { n: 18, c: ['#ffffff', '#a8e4ff'], speed: 70, up: 120, g: 380, life: 0.6, z: 2 }); }
      if (e.e === 'gale') { sfx('nova'); ps.label(m.x, m.y - 26, 'O vento vira', '#d8f0ff', true); }
      if (e.e === 'aground' || e.e === 'grip') { const b = s.sums.find((x) => x.id === e.v); if (b) { play('quake', b.x); sfx('crystal', pan(b.x)); ps.label(b.x, b.y - 130, e.e === 'grip' ? 'O GELO SEGUROU O CASCO!' : 'ENCALHOU!', '#ffe08a', true); ps.burst(b.x, b.y, { n: 90, c: ['#ffffff', '#c4ecfa', '#7cc0e0', '#3f86b8'], speed: 280, up: 200, g: 420, life: 0.9, size: 5, z: 10 }); ps.burst(b.x, b.y, { n: 30, c: ['#fff6d0', '#ffb04a', '#e8622c'], speed: 160, up: 110, life: 0.8, glow: true, size: 3, z: 30 }); flash(b.x, b.y - 40, 280, '#ffb04a', 0.5); cam.shake(0.9); } }
      if (e.e === 'sink') { sfx('splash'); sfx('quake'); cam.shake(0.8); }
      if (e.e === 'winter') { sfx('nova'); sfx('crystal'); sfx('judgment'); for (let i = 1; i < 5; i++) ps.ring(m.x, m.y, 10, 170 * i, i % 2 ? '#ffffff' : '#9fe8ff', 0.6 + i * 0.25, 8); ps.burst(m.x, m.y, { n: 200, c: ['#ffffff', '#d8f5fd', '#8ccbe6'], speed: 420, up: 160, life: 1.6, glow: true, size: 4, z: 6 }); flash(m.x, m.y, 460, '#d8f5fd', 0.8); cam.shake(1); }
      if (e.e === 'blinkers') sfx('tick');
      if (e.e === 'siren') { sfx('alarm'); sfx('clock'); const t = s.story!.turn, h = map.objects.find((x) => x.k === 'horn' && Math.hypot(x.x - m.x, x.y - m.y) < 900); if (h) { for (let i = 1; i < 5; i++) ps.ring(h.x, h.y - 40, 10, 190 * i, i % 2 ? '#ff8a6a' : '#fff7cf', 0.5 + i * 0.16, 6); flash(h.x, h.y - 40, 460, '#ff8a6a', 0.5); } for (const [i, x] of s.mages.entries()) if (!x.ghost && !x.dead && t?.play.some((p) => p.m === i)) ps.burst(x.x, x.y, { n: 12, c: ['#fff7cf', '#d59bff'], speed: 60, up: 40, life: 0.6, glow: true, z: 18 }); cam.shake(0.35); }
      if (e.e === 'stamp') { const b = s.mages[e.v as 0 | 1]; play('thud', b.x); ps.burst(b.x, b.y, { n: 16, c: ['#f4ead0', '#c8303a', '#8c1c28'], speed: 90, up: 70, g: 300, life: 0.5, z: 30 }); cam.shake(0.2); }
      if (e.e === 'unstamp') { sfx('rune'); s.mages.forEach((b) => { if (!b.ghost && !b.dead) ps.burst(b.x, b.y, { n: 12, c: ['#ffffff', '#d59bff'], speed: 50, up: 90, life: 0.6, glow: true, z: 40 }); }); }
      if (e.e === 'stolen') { sfx('gate'); ps.label(m.x, m.y - 40, 'O SEU TURNO AGORA É DELES', '#ff9a3d', true); }
      if (e.e === 'lever' && o) { play('gate', o.x); ps.ring(o.x, o.y, 6, 56, '#9be878', 0.4, 4); ps.burst(o.x, o.y, { n: 14, c: ['#ffffff', '#ffdd7a'], speed: 80, up: 70, life: 0.4, glow: true, z: 16 }); cam.shake(0.12); }
      if (e.e === 'wound') { const b = s.sums.find((x) => x.id === e.v); if (b) { play('clock', b.x); ps.label(b.x, b.y - 40, 'CORDA NOVA', '#ffdd7a'); ps.burst(b.x, b.y, { n: 12, c: ['#fff7cf', '#ffdd7a'], speed: 60, up: 40, life: 0.4, glow: true, z: 24 }); } }
      if (e.e === 'rebuild' && o) { play('blink', o.x); sfx('clock'); ps.ring(o.x, o.y, 150, 8, '#d59bff', 0.6, 5); ps.burst(o.x + 60, o.y - 70, { n: 60, c: ['#fff7cf', '#ffdd7a', '#d59bff', '#7e5646'], speed: 40, up: 150, life: 0.9, size: 4, spread: 80, z: 2 }); cam.shake(0.25); }
      if (e.e === 'held' && o) { play('altar', o.x); sfx('clock'); ps.label(o.x, o.y - 80, 'A PONTE FICOU', '#fff7cf', true); ps.ring(o.x, o.y - 40, 8, 180, '#ffdd7a', 0.9, 6); flash(o.x, o.y - 40, 240, '#ffdd7a', 0.5); }
      if (e.e === 'fallen') { const d = s.mages[e.v as 0 | 1]; play('hit', d.x); ps.label(d.x, d.y - 20, 'A PONTE SE FOI!', '#ff9a8a', true); cam.shake(0.3); }
      if (e.e === 'gear' && o) { play('chain', o.x); ps.burst(o.x, o.y, { n: 12, c: ['#ffffff', '#ffdd7a', '#d59bff'], speed: 110, up: 60, life: 0.4, glow: true, z: 26 }); }
      if (e.e === 'spring' || e.e === 'rewound' || e.e === 'present' || e.e === 'exit') { const b = s.sums.find((x) => x.id === e.v); if (b) {
        const [text, c] = e.e === 'spring' ? ['ACABOU A CORDA!', '#ffe08a'] : e.e === 'rewound' ? ['A BARRA ENCHEU DE NOVO', '#ff8a6a'] : e.e === 'present' ? ['O PÊNDULO QUEBROU!', '#d59bff'] : ['BAIXEM AS DUAS ALAVANCAS!', '#fff7cf']; play(e.e === 'spring' ? 'chain' : e.e === 'exit' ? 'boom' : 'judgment', b.x); if (e.e !== 'spring') sfx('bell'); ps.label(b.x, b.y - 230, text, c, true);
        ps.burst(b.x, b.y, { n: e.e === 'spring' ? 30 : 100, c: e.e === 'present' ? ['#ffffff', '#d59bff', '#6440a0', '#ffdd7a'] : ['#fff7cf', '#ffdd7a', '#c29a4a', '#57401f'], speed: e.e === 'spring' ? 130 : 300, up: 190, g: 380, life: 1, size: 4, z: 100 }); if (e.e === 'rewound') for (let i = 1; i < 5; i++) ps.ring(b.x, b.y - 90, 120 * i, 10, i % 2 ? '#ffdd7a' : '#d59bff', 0.4 + i * 0.2, 6, false); flash(b.x, b.y - 90, 340, c, 0.5); cam.shake(e.e === 'spring' ? 0.35 : 1); } }
      if (e.e === 'flask' && o) { play('crystal', o.x); sfx('nova', pan(o.x)); ps.ring(o.x, o.y, 10, 96, '#ffe4ee', 0.35, 6); ps.burst(o.x, o.y, { n: 30, c: ['#ffffff', '#ffd8e8', '#d890b4'], speed: 170, up: 120, g: 420, life: 0.6, z: 20 }); ps.burst(o.x, o.y, { n: 50, c: ['#ffe4ee', '#ffb0c8', '#e0709c'], speed: 90, up: 40, life: 1.2, size: 6, z: 8 }); cam.shake(0.15); }
      if (e.e === 'whistle') { sfx('alarm'); ps.label(m.x, m.y - 40, 'OS CANOS VÃO ABRIR', '#ffb0c8', true); }
      if (e.e === 'pipes') { sfx('nova'); for (let i = 0; i < 16; i++) ps.burst(cam.x + (i / 15) * cam.w, cam.y + 30, { n: 5, c: ['#ffffff', '#ffd0e4', '#ff9cc4'], speed: 60, up: -90, life: 1.1, size: 7, spread: 14, z: 10 }); }
      if (e.e === 'sour' || e.e === 'vial' || e.e === 'kiss' || e.e === 'rebuff' || e.e === 'flash') { const b = s.sums.find((x) => x.id === e.v), x = b?.x ?? m.x, y = b?.y ?? m.y;
        if (e.e === 'sour') { play('growl', x); ps.burst(x, y, { n: 8, c: ['#ff5a4a', '#8c1c28'], speed: 50, up: 60, life: 0.4, z: 40 }); }
        if (e.e === 'vial') { play('crystal', x); ps.burst(x, y, { n: 18, c: ['#ffffff', '#ffb0c8', '#e0709c'], speed: 110, up: 90, g: 380, life: 0.5, z: 26 }); }
        if (e.e === 'kiss') { play('charm', x); ps.ring(x, y - 20, 6, 54, '#ff9cc4', 0.45, 4, false); ps.burst(x, y, { n: 22, c: ['#ffffff', '#ffb0c8', '#ff7aa8'], speed: 60, up: 120, life: 0.9, glow: true, z: 30 }); if (b && FOES[b.s]?.vial) ps.label(x, y - 60, 'LEMBROU!', '#ffd0e4', true); }
        if (e.e === 'rebuff') { play('block', x); ps.label(x, y - 60, 'O SORRISO NÃO DEIXA', '#ffb0c8'); ps.burst(x, y, { n: 10, c: ['#ffffff', '#ffb0c8'], speed: 120, up: 30, life: 0.35, z: 30 }); }
        if (e.e === 'flash') { play('crystal', x); sfx('tock'); flash(x, y - 30, 300, '#ffffff', 0.35); }
      }
      if (e.e === 'pose') { const b = s.mages[e.v as 0 | 1]; ps.label(b.x, b.y - 62, 'FOTO!', '#ffffff', true); ps.ring(b.x, b.y - 20, 40, 10, '#ffffff', 0.3, 4, false); }
      if (e.e === 'valve' && o) { play('chain', o.x); sfx('gate', pan(o.x)); ps.ring(o.x, o.y - 30, 6, 60, '#ff8a7a', 0.4, 4); ps.burst(o.x, o.y, { n: 16, c: ['#ffffff', '#e8b84a', '#c83a3a'], speed: 90, up: 70, g: 300, life: 0.5, z: 30 }); cam.shake(0.15); }
      if (e.e === 'keeper' && o) { play('gate', o.x); ps.burst(o.x, o.y, { n: 14, c: ['#ffffff', '#ffd0e4'], speed: 40, up: 40, life: 0.6, z: 40 }); }
      if (e.e === 'serious' && o) { play('undo', o.x); ps.label(o.x, o.y - 116, 'ELE PAROU DE SORRIR', '#fff4ec', true); }
      if (e.e === 'choke') { sfx('thud'); sfx('drain'); cam.shake(0.4); ps.label(m.x, m.y - 40, 'O CALDEIRÃO ENGASGOU', '#ffe08a', true); }
      if (e.e === 'opened' && o) { play('charm', o.x); sfx('altar', pan(o.x)); ps.ring(o.x, o.y - 30, 8, 130, '#ffb0c8', 0.8, 5); ps.burst(o.x, o.y, { n: 50, c: ['#ffffff', '#ffb0c8', '#ff7aa8'], speed: 60, up: 150, life: 1.1, glow: true, z: 30 }); flash(o.x, o.y - 30, 200, '#ffb0c8', 0.5); }
      if (['squeeze', 'tied', 'untied', 'crush', 'bend', 'chase', 'caught', 'lull', 'embrace'].includes(e.e)) { const b = s.sums.find((x) => x.s === 'ursao'), h = s.story!.hug, x = b?.x ?? m.x, y = b?.y ?? m.y, tell = (text: string, c: string): void => { ps.label(x, y - 130, text, c, true); }, fluff = (n: number, c: string[] = ['#ffffff', '#fff0e0', '#ffd0e4']): void => { ps.burst(x, y, { n, c, speed: 240, up: 170, g: 300, life: 1, size: 5, z: 90 }); };
        if (e.e === 'squeeze') { play('fuse', x); sfx('love', pan(x)); ps.burst(x, y, { n: 26, c: ['#fff4c4', '#ff9a3d', '#e8622c'], speed: 70, up: 120, life: 0.8, glow: true, z: 130 }); cam.shake(0.2); }
        if (e.e === 'tied') { sfx('roots'); tell('ELE AMARROU AS PATAS!', '#ff9a8a'); if (h) ps.ring(h.x, y + 480, 80, 20, '#ff5a5a', 0.6, 6, false); cam.shake(0.4); }
        if (e.e === 'untied') { sfx('slash'); sfx('judgment'); tell('O PEITO ABRIU!', '#ffe08a'); fluff(70); flash(x, y - 130, 360, '#ffb04a', 0.5); cam.shake(0.7); }
        if (e.e === 'crush') { sfx('quake'); sfx('thud'); for (const w of s.mages) if (!w.dead && !w.ghost) { ps.label(w.x, w.y - 60, 'ESMAGOU!', '#ff8a8a', true); ps.ring(w.x, w.y - 16, 90, 10, '#ffe4ee', 0.35, 7, false); } fluff(60); cam.shake(1); }
        if (e.e === 'bend') { sfx('growl'); tell('ELE SE CURVOU', '#ffb0c8'); }
        if (e.e === 'chase') { sfx('charm'); sfx('love'); tell('ELE VAI ATRÁS DELA!', '#ff9cc4'); fluff(50, ['#ffffff', '#ffb0c8', '#ff7aa8']); flash(x, y - 130, 360, '#ff9cc4', 0.5); }
        if (e.e === 'caught') { sfx('thud'); fluff(24); cam.shake(0.35); }
        if (e.e === 'lull') { sfx('drain'); sfx('bell'); ps.burst(x, y, { n: 60, c: ['#c8bcc8', '#8a7a8a', '#5a4a5a'], speed: 40, up: 120, life: 1.8, size: 6, z: 130 }); }
        if (e.e === 'embrace') { sfx('charm'); sfx('altar'); ps.ring(x, y - 60, 20, 320, '#ffd0e4', 1.2, 7); ps.burst(x, y, { n: 160, c: ['#ffffff', '#ffe4ee', '#ffb0c8', '#ffe08a'], speed: 130, up: 210, life: 2, glow: true, size: 4, z: 60 }); flash(x, y - 80, 520, '#ffd0e4', 0.8); }
      }
      if (e.e === 'half') { play('growl', m.x); cam.shake(1); }
      break;
    }
    case 'halt': {
      const m = s.mages[e.m as 0 | 1];
      if (e.e === 'miss') { ps.label(e.x, e.y, 'ESCAPOU', '#c6cbdb'); break; }
      if (e.e === 'stop') { sfx('timestop'); for (const [i, x] of s.mages.entries()) if (stilled(s, i) && !x.ghost) ps.label(x.x, x.y - 62, 'PAROU NO TEMPO', '#fff7cf', true); ps.ring(e.x, e.y, 170, 14, '#fff7cf', 0.5, 5); break; }
      sfx('timego'); cam.shake(0.4); // o vidro do instante se parte
      s.mages.forEach((x, i) => { if (i === e.m || x.ghost || s.story) return; for (let k = 0; k < 9; k++) { const a = k * 0.7 + 0.3; ps.bolt(x.x + Math.cos(a) * 12, x.y - 24 + Math.sin(a) * 14, x.x + Math.cos(a) * 62, x.y - 24 + Math.sin(a) * 56, k % 2 ? '#d59bff' : '#ffdd7a', 0.35, 2, 7); } ps.burst(x.x, x.y, { n: 46, c: ['#ffffff', '#ffdd7a', '#d59bff', '#43286e'], speed: 230, up: 150, g: 380, life: 0.8, size: 4, z: 20 }); flash(x.x, x.y - 20, 150, '#ffdd7a', 0.35); });
      ps.ring(m.x, m.y, 8, 80, '#ffdd7a', 0.5, 4); break;
    }
    case 'pend': play('tock', e.x); ps.burst(e.x, e.y, { n: 5, c: ['#ffffff', '#ffdd7a'], speed: 60, life: 0.35, z: 18, glow: true }); break;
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
  if (e.s === 'bone_slash' || e.s === 'pick_slash' || e.s === 'axe_chop') { w.shots.push({ fx: e.s, x: e.x, y: e.y, t: 0, life: 0.22, slash: e.a }); return; }
  if (e.s === 'cassetete' || e.s === 'cassetete_duplo') { w.shots.push({ fx: e.s, x: e.x, y: e.y, t: 0, life: 0.2, slash: e.a }); return; }
  if (e.s === 'suspiro') { for (let d = 30; d < sp.length!; d += 26) ps.burst(e.x + Math.cos(e.a) * d, e.y + Math.sin(e.a) * d, { n: 6, c: ['#ffffff', '#ffd0e4', '#ff9cc4'], speed: 50, up: 30, life: 1, size: 7, spread: 20, z: 6 }); return; }
  if (e.s === 'cafune') { for (let d = 10; d < sp.length!; d += 34) ps.burst(e.x + Math.cos(e.a) * d, e.y + Math.sin(e.a) * d, { n: 4, c: ['#ffffff', '#fff0e0', '#ffd0e4'], speed: 80, up: 90, g: 260, life: 0.6, size: 4, z: 4 }); for (const k of [-14, 0, 14]) ps.bolt(e.x + k, e.y, e.x + k + Math.cos(e.a) * sp.length!, e.y + Math.sin(e.a) * sp.length!, '#e8b0a0', 0.18, 2, 2); cam.shake(0.14); return; }
  if (e.s === 'palmada') { ps.ring(e.x, e.y, 8, r * 1.15, '#ffe4ee', 0.5, 8); ps.burst(e.x, e.y, { n: 56, c: ['#ffffff', '#fff0e0', '#ffd0e4', '#e0a0b8'], speed: 240, up: 130, g: 280, life: 0.9, size: 6, z: 6 }); cam.shake(0.6); return; }
  if (e.s.endsWith('_lane')) { ps.burst(e.x, e.y, { n: 22, c: l.c, speed: 130, up: 80, g: 260, life: 0.6, size: 4, z: 2 }); cam.shake(e.s === 'mor_lane' ? 0.4 : 0.12); return; }
  if (e.s === 'mor_hook') { for (let d = 60; d < sp.length!; d += 42) ps.burst(e.x + Math.cos(e.a) * d, e.y + Math.sin(e.a) * d, { n: 3, c: ['#ffffff', '#c6cbdb', '#ffb04a'], speed: 60, up: 40, life: 0.3, z: 16, size: 3 }); ps.burst(e.x + Math.cos(e.a) * sp.length!, e.y + Math.sin(e.a) * sp.length!, { n: 18, c: l.c, speed: 150, up: 100, g: 300, life: 0.45, z: 10, size: 4 }); cam.shake(0.3); return; } // a corrente é da marionete
  if (e.s === 'anvil_pour') { for (let d = 40; d < sp.length!; d += 40) ps.burst(e.x + Math.cos(e.a) * d, e.y + Math.sin(e.a) * d, { n: 5, c: l.c, speed: 70, up: 90, g: 300, life: 0.6, glow: true, z: 4 }); flash(e.x + Math.cos(e.a) * 160, e.y + Math.sin(e.a) * 160, 200, l.light, 0.3); cam.shake(0.3); return; }
  if (e.s === 'anvil_tongs') { ps.burst(e.x + Math.cos(e.a) * sp.length!, e.y + Math.sin(e.a) * sp.length!, { n: 20, c: ['#ffffff', '#ffd76b', '#8d92a6'], speed: 160, up: 80, g: 380, life: 0.4, z: 14 }); cam.shake(0.3); return; } // o braço é da marionete
  if (e.s === 'anvil_bell') { sfx('judgment'); sfx('bell'); for (let i = 0; i < 5; i++) ps.ring(e.x, e.y - 60 + i * 12, 20, r * (0.55 + i * 0.12), i % 2 ? '#ffe08a' : '#ffffff', 0.5 + i * 0.14, 9 - i, false); flash(e.x, e.y - 100, 460, '#ffe08a', 0.5); cam.shake(1); return; }
  if (e.s === 'ship_swing') { const ex = e.x + Math.cos(e.a) * sp.length!, ey = e.y + Math.sin(e.a) * sp.length!; ps.burst(ex, ey, { n: 5, c: ['#ffffff', '#c6cbdb', '#a8e4ff'], speed: 90, up: 40, g: 300, life: 0.35, size: 4, z: 14 }); cam.shake(0.05); return; } // a corrente é da marionete
  if (e.s === 'ship_harpoon') { ps.burst(e.x + Math.cos(e.a) * sp.length!, e.y + Math.sin(e.a) * sp.length!, { n: 20, c: ['#ffffff', '#c4ecfa', '#7cc0e0'], speed: 150, up: 110, g: 380, life: 0.5, size: 4, z: 6 }); cam.shake(0.3); return; }
  if (e.s === 'ship_anchor' || e.s === 'ship_screw' || e.s === 'ship_steam') {
    const c = e.s === 'ship_steam' ? ['#ffffff', '#d8dce8', '#a8aec0'] : ['#ffffff', '#c4ecfa', '#7cc0e0', '#3f86b8']; ps.ring(e.x, e.y, 8, r * 1.1, '#ffffff', 0.5, 7); ps.burst(e.x, e.y, { n: Math.round(r), c, speed: r * 2.6, up: e.s === 'ship_steam' ? 60 : 190, g: e.s === 'ship_steam' ? 0 : 420, life: 0.8, size: e.s === 'ship_steam' ? 7 : 5, z: 6 }); cam.shake(0.55); return;
  }
  if (e.s === 'fence') { ps.burst(e.x, e.y, { n: 6, c: l.c, speed: 60, life: 0.3, glow: true, z: 20 }); return; }
  if (e.s === 'copper_trail') return;
  if (e.s === 'dyn_arc' || e.s === 'dyn_bolt') { const ex = e.x + Math.cos(e.a) * sp.length!, ey = e.y + Math.sin(e.a) * sp.length!, deep = e.s === 'dyn_bolt'; for (let i = 0; i < 2; i++) ps.bolt(e.x, e.y - (deep ? 60 : 40), ex, ey - 14, i ? '#ffffff' : l.c[2]!, deep ? 0.32 : 0.2, (deep ? 7 : 5) - i * 3, 14); for (let d = 60; d < sp.length!; d += 80) flash(e.x + Math.cos(e.a) * d, e.y + Math.sin(e.a) * d - 14, 80, l.light, 0.2); cam.shake(deep ? 0.2 : 0.07); return; }
  if (e.s === 'dyn_rod') { ps.burst(e.x, e.y, { n: 16, c: ['#ffffff', '#ffe08a', '#6a6488'], speed: 130, up: 110, g: 380, life: 0.5, z: 4 }); ps.ring(e.x, e.y, 6, r * 1.1, '#ffe08a', 0.3, 4); cam.shake(0.14); return; }
  if (e.s === 'dyn_push') { for (let i = 0; i < 3; i++) ps.ring(e.x, e.y, 10, r * (1 + i * 0.35), i % 2 ? '#ffffff' : '#6fd0ff', 0.4 + i * 0.12, 8 - i * 2); ps.burst(e.x, e.y, { n: 60, c: l.c, speed: 340, up: 60, life: 0.6, glow: true, size: 4, z: 14 }); flash(e.x, e.y - 40, 300, '#6fd0ff', 0.35); cam.shake(0.6); return; }
  if (e.s === 'drone_mark' || e.s === 'sky_bolt') { ps.bolt(e.x + 24, e.y - 260, e.x, e.y, l.c[2]!, 0.26, 5, 16); ps.bolt(e.x - 10, e.y - 260, e.x, e.y, '#ffffff', 0.18, 2, 20); ps.ring(e.x, e.y, 5, r * 1.05, l.c[1]!, 0.3, 4); ps.burst(e.x, e.y, { n: 14, c: l.c, speed: 130, up: 60, life: 0.4, glow: true, z: 4 }); ps.scorch(e.x, e.y, 13, '#0c0a16', 4); flash(e.x, e.y, r * 2.2, l.light, 0.2); cam.shake(0.12); return; }
  if (e.s === 'eighth') { for (let i = 0; i < 4; i++) ps.bolt(e.x + (i - 1.5) * 22, e.y - 320, e.x, e.y, i % 2 ? '#fffde0' : '#ffe95e', 0.4, 7 - i, 22); }
  if (e.s === 'anvil_draw' || e.s === 'ship_draw' || e.s === 'dyn_draw') { cam.shake(0.15); return; }
  if (e.s === 'bellows_fan') { for (let d = 26; d < sp.length!; d += 20) ps.burst(e.x + Math.cos(e.a) * d, e.y + Math.sin(e.a) * d, { n: 4, c: l.c, speed: 24 + d * 0.16, up: 46, life: 0.4, glow: true, z: 10, size: 4, spread: 4 + d * 0.05 }); flash(e.x + Math.cos(e.a) * 100, e.y + Math.sin(e.a) * 100, 88, l.light, 0.2); return; }
  if (e.s === 'whip_crack') { ps.bolt(e.x, e.y - 18, e.x + Math.cos(e.a) * sp.length!, e.y + Math.sin(e.a) * sp.length! - 8, '#f2d68c', 0.2, 3, 6); return; }
  if (e.s === 'anvil_hammer' || e.s === 'anvil_spall' || e.s === 'anvil_rift' || e.s === 'anvil_blast' || e.s === 'smith_slam' || e.s === 'smith_crack' || e.s === 'shard_bite') {
    const big = e.s === 'anvil_hammer' || e.s === 'anvil_blast'; ps.ring(e.x, e.y, 6, r * 1.1, l.c[0]!, big ? 0.6 : 0.3, big ? 8 : 3); ps.burst(e.x, e.y, { n: Math.round(r / 1.8), c: l.c, speed: r * 2.8, up: 130, g: 400, life: 0.6, size: big ? 4 : 3, glow: true, z: 4 }); ps.burst(e.x, e.y, { n: Math.round(r / 5), c: ['#786468', '#382c34'], speed: r * 2, up: 150, g: 420, life: 0.7, size: 4, z: 4 });
    if (r > 20) ps.scorch(e.x, e.y, r * 0.5, '#160c0a', 5); if (big) flash(e.x, e.y, r * 2.4, l.light, 0.35); cam.shake(big ? 0.75 : r > 24 ? 0.12 : 0.05); return;
  }
  if (e.s === 'crane_hook' || e.s === 'diver_hook') { const ex = e.x + Math.cos(e.a) * sp.length!, ey = e.y + Math.sin(e.a) * sp.length!; w.shots.push({ fx: e.s, x: e.x, y: e.y, t: 0, life: 0.42, slash: e.a, chain: { length: sp.length!, turn: 0, hot: false, hook: true } }); ps.burst(ex, ey, { n: 16, c: l.c, speed: 130, up: 90, g: 300, life: 0.4, z: 12, size: 4 }); cam.shake(0.25); return; }
  if (e.s === 'mor_fire') { for (let d = 90; d < sp.length!; d += 44) { const x = e.x + Math.cos(e.a) * d, y = e.y + Math.sin(e.a) * d; ps.burst(x, y, { n: 4, c: l.c, speed: 40, up: 70, life: 0.7, glow: true, z: 2, size: 4, spread: 12 }); ps.scorch(x, y, 13, '#1a0a06', 4); } flash(e.x + Math.cos(e.a) * 150, e.y + Math.sin(e.a) * 150, 190, l.light, 0.25); cam.shake(0.11); return; }
  if (e.s === 'furnace_fan' || e.s === 'stove_fan') { for (let d = 26; d < sp.length!; d += 20) { const x = e.x + Math.cos(e.a) * d, y = e.y + Math.sin(e.a) * d; ps.burst(x, y, { n: 5, c: l.c, speed: 24 + d * 0.16, up: 46, life: 0.42, glow: true, z: 12, size: 4, spread: 4 + d * 0.05 }); if (d % 60 < 20) flash(x, y - 14, 70, l.light, 0.2); } cam.shake(0.07); return; }
  if (e.s === 'mor_cut' || e.s === 'lance_thrust') { const far = sp.length!, cx = Math.cos(e.a), cy = Math.sin(e.a); ps.bolt(e.x + cx * 20, e.y - 16 + cy * 20, e.x + cx * far, e.y - 16 + cy * far, '#ffffff', 0.16, e.s === 'mor_cut' ? 7 : 4, 0); ps.burst(e.x + cx * far * 0.9, e.y + cy * far * 0.9, { n: 8, c: ['#ffffff', '#ffe08a', '#ff9a3d'], speed: 160, up: 90, g: 380, life: 0.35, glow: true, z: 10 }); cam.shake(0.08); return; }
  if (e.s === 'steam_vent') { ps.ring(e.x, e.y, 4, r, '#ffffff', 0.35, 3); ps.burst(e.x, e.y, { n: 16, c: l.c, speed: 30, up: 170, life: 0.8, size: 5, spread: 12, z: 2 }); cam.shake(0.05); return; }
  if (['crane_log', 'mor_drop', 'crane_slam', 'mor_stomp'].includes(e.s)) { const big = e.s === 'mor_stomp' || e.s === 'crane_slam'; ps.ring(e.x, e.y, 6, r * 1.1, l.c[0]!, big ? 0.6 : 0.35, big ? 7 : 4); ps.burst(e.x, e.y, { n: Math.round(r / 2.2), c: l.c, speed: r * 2.6, up: 140, g: 420, life: 0.7, size: 4, z: 4 }); ps.scorch(e.x, e.y, r * 0.5, '#1a120c', 5); cam.shake(big ? 0.55 : e.s === 'mor_drop' ? 0.45 : 0.18); if (e.s === 'mor_stomp') { ps.burst(e.x, e.y, { n: 60, c: ['#ffffff', '#ffe08a', '#ff9a3d'], speed: 260, up: 150, g: 420, life: 0.6, glow: true, z: 6, size: 3 }); play('slash', e.x); } return; }
  if (e.s === 'mace_slam' || e.s === 'grave_crack' || e.s === 'crypt_rock' || e.s === 'jail_stomp') {
    const big = e.s === 'jail_stomp'; ps.ring(e.x, e.y, 6, r * 1.1, l.c[0]!, big ? 0.6 : 0.35, big ? 7 : 4); ps.burst(e.x, e.y, { n: Math.round(r / 2.4), c: l.c, speed: r * 2.6, up: 140, g: 420, life: 0.7, size: 4, z: 4 }); ps.scorch(e.x, e.y, r * 0.55, '#0c0a16', 5); cam.shake(big ? 0.6 : 0.16); return;
  }
  if (e.s === 'hour') { const c = Math.cos(e.a), q = Math.sin(e.a); ps.bolt(e.x, e.y, e.x + c * sp.length!, e.y + q * sp.length!, '#ffdd7a', 0.3, 4, 0); for (let d = 30; d < sp.length!; d += 24) ps.burst(e.x + c * d, e.y + q * d, { n: 2, c: l.c, speed: 40, up: 50, life: 0.5, glow: true, z: 2 }); return; }
  if (sp.length) {
    const ex = e.x + Math.cos(e.a) * sp.length, ey = e.y + Math.sin(e.a) * sp.length;
    if (e.s.startsWith('chain_')) {
      const spins = !!sp.stepDelay, hot = s.sums.some((x) => (x.e?.phase ?? 1) > 1); w.shots.push({ fx: e.s, x: e.x, y: e.y, t: 0, life: spins ? sp.stepDelay! + 0.02 : 0.42, slash: e.a, chain: { length: sp.length, turn: spins ? sp.turn! : 0, hot } });
      ps.burst(ex, ey, { n: spins ? 3 : 14, c: l.c, speed: spins ? 60 : 130, up: spins ? 20 : 90, g: 300, life: 0.4, z: 12, size: 4 });
      if (!spins) for (let d = 40; d < sp.length; d += 30) ps.burst(e.x + Math.cos(e.a) * d, e.y + Math.sin(e.a) * d, { n: 3, c: l.c, speed: 50, up: 60, g: 300, life: 0.4, z: 4, size: 4 });
      cam.shake(spins ? 0.05 : 0.22); return;
    }
    for (let i = 0; i < 3; i++) ps.bolt(e.x, e.y - 18, ex, ey - 18, l.c[1]!, 0.22 + i * 0.05, 4 - i, e.s === 'bolt' ? 10 : 3);
    for (let d = 20; d < sp.length; d += 26) { const x = e.x + Math.cos(e.a) * d, y = e.y + Math.sin(e.a) * d; ps.burst(x, y, { n: 4, c: l.c, speed: 60, life: 0.45, glow: true, z: 18 }); flash(x, y - 14, 50, l.light, 0.2); }
    cam.shake(0.2);
    return;
  }
  if (e.s === 'grave_roots' || e.s === 'skull_tree') { const big = e.s === 'skull_tree'; ps.burst(e.x, e.y, { n: big ? 46 : 14, c: ['#a88a66', '#5e4634', '#3fae4c'], speed: big ? 240 : 100, up: big ? 240 : 140, g: 420, life: 0.8, z: 2, size: big ? 5 : 3 }); ps.ring(e.x, e.y, 6, r * 1.05, '#7dff8a', 0.4, big ? 6 : 3); cam.shake(big ? 0.5 : 0.08); return; }
  if (e.s === 'roots' || e.s === 'roots_deep') { w.shots.push({ fx: 'roots', x: e.x, y: e.y, t: 0, life: 0.75 }); ps.burst(e.x, e.y, { n: 16, c: ['#8a6b3c', '#5d4526', '#22b14c'], speed: 110, up: 130, g: 420, life: 0.6, z: 2, size: 3 }); cam.shake(0.16); return; }
  if (e.s === 'sky_strike') { ps.bolt(e.x + 30, e.y - 260, e.x, e.y, '#ffe95e', 0.3, 4, 16); ps.bolt(e.x - 14, e.y - 260, e.x, e.y, '#fffde0', 0.2, 2, 20); ps.scorch(e.x, e.y, 16, '#1a1408'); }
  if (['meteor', 'volcano_rock', 'barrel_boom', 'dynamite', 'coal_bomb', 'meteor_deep'].includes(e.s)) {
    ps.burst(e.x, e.y, { n: 34, c: l.c, speed: r * 3.4, up: 150, g: 320, life: 0.7, glow: true, size: 3, z: 4 }); ps.burst(e.x, e.y, { n: 14, c: ['#6d5a58', '#46383a', '#2a2224'], speed: r * 1.6, up: 60, life: 1.1, size: 4, z: 8 });
    ps.scorch(e.x, e.y, r * 0.6, '#160c0a', 7); cam.shake(0.4);
  }
  if (e.s === 'dragon_fire') { ps.burst(e.x, e.y, { n: 16, c: l.c, speed: 170, up: 120, g: 200, life: 0.7, glow: true, size: 4, z: 4 }); ps.scorch(e.x, e.y, r * 0.55, '#160c0a', 6); flash(e.x, e.y, r * 2, l.light, 0.4); cam.shake(0.14); return; }
  if (!sp.every) { const nova = e.s.startsWith('frost_nova'); ps.ring(e.x, e.y, 6, r * (nova ? 1 : 1.05), l.c[1]!, 0.4, 5, !nova); ps.ring(e.x, e.y, 2, r * 0.7, '#ffffff', 0.3, 3, !nova); ps.burst(e.x, e.y, { n: Math.round(r / 4), c: l.c, speed: r * 2.4, up: 40, life: 0.5, glow: true, z: 6 }); flash(e.x, e.y, r * 2.2, l.light, 0.32); }
  if (e.s === 'heart_rain') cam.shake(0.1);
  if (e.s === 'giant_hand') cam.shake(0.25);
  if (e.s === 'scythe') { const a = Math.random() * 6; for (let i = 0; i < 9; i++) { const q = a + i * 0.32; ps.burst(e.x + Math.cos(q) * r * 0.8, e.y + Math.sin(q) * r * 0.7, { n: 3, c: l.c, speed: 60, life: 0.4, glow: true, z: 14, size: 3 }); } cam.shake(0.2); }
  if (e.s === 'ice_lance') ps.burst(e.x, e.y, { n: 12, c: l.c, speed: 130, up: 120, g: 420, life: 0.6, size: 3, z: 4 });
  if (e.s === 'colossus_slam') { ps.burst(e.x, e.y, { n: 50, c: l.c, speed: 300, up: 170, g: 380, life: 0.9, size: 4, z: 4 }); ps.ring(e.x, e.y, 20, r * 1.5, '#ffffff', 0.6, 7); cam.shake(0.65); }
  if (e.s === 'judgment') { for (let i = 0; i < 6; i++) ps.bolt(e.x + (i - 2.5) * 26, e.y - 330, e.x + (i - 2.5) * 12, e.y, i % 2 ? '#fffde0' : '#ffe95e', 0.5 + i * 0.03, 9 - i, 24); ps.burst(e.x, e.y, { n: 60, c: l.c, speed: 320, up: 200, g: 260, life: 0.8, glow: true, size: 3, z: 4 }); ps.scorch(e.x, e.y, r * 0.7, '#1a1408', 8); flash(e.x, e.y, 460, l.light, 0.5); cam.shake(0.8); }
  if (e.s === 'giant_heart') { ps.burst(e.x, e.y, { n: 80, c: l.c, speed: 300, up: 220, g: 260, life: 1.1, glow: true, size: 5, z: 6 }); for (let i = 1; i < 4; i++) ps.ring(e.x, e.y, 10, r * (0.6 + i * 0.3), i % 2 ? '#ff7aa8' : '#ffffff', 0.4 + i * 0.12, 6); flash(e.x, e.y, 340, l.light, 0.5); cam.shake(0.6); }
  if (e.s === 'midnight') { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ps.bolt(e.x + Math.cos(a) * r * 0.8, e.y + Math.sin(a) * r * 0.7, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.88, '#ffdd7a', 0.7, 2, 0); } cam.shake(0.45); }
}
