import { MAGES, type Mage, type MageId, type MatchState, getStatus, hasStatus } from '@bm/sim';
import { ATLAS, type AnimName, type Assets } from './assets.ts';
import type { Facing, Gait } from './facing.ts';

const tmp = document.createElement('canvas');
tmp.width = tmp.height = ATLAS.frame;
const tg = tmp.getContext('2d')!;
export interface Shot extends Facing { anim: AnimName; frame: number; /** A Nívea de testa franzida, enquanto o Necromante está no fundo do lago. */ mad?: boolean }
/** O que a cena sabe do movimento, para as pernas acompanharem. */
export interface Motion { moving: boolean; gait: Gait; reverse: boolean }
export const STILL: Motion = { moving: false, gait: 'walk', reverse: false };
const AIMED: ReadonlySet<string> = new Set(ATLAS.aimed);

const once = (anim: AnimName, ticks: number, rate = 1): Shot['frame'] => Math.min(ATLAS.anims[anim].n - 1, Math.max(0, Math.floor((ticks / 30) * ATLAS.anims[anim].fps * rate)));
export const loopFrame = (anim: AnimName, seconds: number): number => Math.floor(seconds * ATLAS.anims[anim].fps) % ATLAS.anims[anim].n;

/** Escolhe a animação só a partir do estado: replays e reconexões mostram o quadro certo. */
export function chooseShot(s: MatchState, idx: 0 | 1, m: Mage, time: number, f: Facing, motion: Motion): Shot {
  const since = Math.max(0, time - m.at), sec = time / 30;
  if (m.dead) return { anim: 'death', frame: once('death', since), ...f };
  if ((s.phase === 'roundEnd' || s.phase === 'matchEnd') && s.winner === idx) return { anim: 'victory', frame: loopFrame('victory', sec), dir: 0, off: 0, flip: false };
  if (m.dash) return { anim: 'dash', frame: loopFrame('dash', sec), ...f };
  if (hasStatus(m, 'stun')) return { anim: 'hurt', frame: 1, ...f };
  if (m.an === 'ult') return { anim: 'ult', frame: once('ult', since), ...f };
  if (m.an === 'skill') return { anim: 'skill', frame: once('skill', since), ...f };
  if (m.an === 'cast') return { anim: 'cast', frame: once('cast', since), ...f };
  if (m.an === 'hurt') return { anim: 'hurt', frame: once('hurt', since), ...f };
  const step = motion.gait === 'strafe' ? 'strafe' : 'walk', leg = loopFrame(step, sec);
  return motion.moving ? { anim: step, frame: motion.reverse ? ATLAS.anims[step].n - 1 - leg : leg, ...f } : { anim: 'idle', frame: loopFrame('idle', sec + idx * 0.3), ...f };
}

export interface Tint { color: string; k: number; /** Tira a cor do sprite antes de tingir, de 0 a 1. */ gray?: number }
/** Repõe o recorte em cinza sobre ele mesmo: o fogo que se apaga perde a cor, não só a luz. */
export function drain(t: CanvasRenderingContext2D, img: CanvasImageSource, sx: number, sy: number, w: number, h: number, k: number): void {
  t.save(); t.globalCompositeOperation = 'source-atop'; t.globalAlpha = Math.min(1, k); t.filter = 'grayscale(1) brightness(0.8)'; t.drawImage(img, sx, sy, w, h, 0, 0, w, h); t.restore();
}
export function drawMage(g: CanvasRenderingContext2D, assets: Assets, kind: MageId, shot: Shot, x: number, y: number, alpha = 1, tint: Tint | null = null, scale = 1, rot = 0): void {
  const sheet = (shot.mad && kind === 'nivea' && assets.mage('nivea_brava')) || assets.mage(kind); assets.giant(kind); if (!sheet) return; // ainda baixando
  const F = ATLAS.frame, at = ATLAS.anims[shot.anim].at + shot.frame;
  const i = shot.anim === 'victory' ? ATLAS.victoryAt + at : AIMED.has(shot.anim) ? (shot.dir * 3 + shot.off + 1) * ATLAS.perAim + at : ATLAS.turnedAt + shot.dir * ATLAS.perDir + at;
  const sx = (i % ATLAS.cols) * F, sy = Math.floor(i / ATLAS.cols) * F;
  let src: CanvasImageSource = sheet, ox = sx, oy = sy;
  if (tint) {
    tg.globalCompositeOperation = 'copy'; tg.globalAlpha = 1; tg.drawImage(src, sx, sy, F, F, 0, 0, F, F);
    if (tint.gray) drain(tg, src, sx, sy, F, F, tint.gray);
    tg.globalCompositeOperation = 'source-atop'; tg.globalAlpha = tint.k; tg.fillStyle = tint.color; tg.fillRect(0, 0, F, F);
    src = tmp; ox = 0; oy = 0;
  }
  g.save();
  g.globalAlpha *= alpha;
  g.translate(Math.round(x), Math.round(y)); if (rot) g.rotate(rot); g.scale(shot.flip ? -scale : scale, scale);
  g.drawImage(src, ox, oy, F, F, -ATLAS.footX, -ATLAS.footY, F, F);
  g.restore();
}

/** Ponta do cajado no disparo, em relação aos pés. */
export function staffTip(kind: MageId, f: Facing): [number, number] { const [x, y] = ATLAS.tips[kind][f.dir * 3 + f.off + 1]! as [number, number]; return [f.flip ? -x : x, y]; }

/** Cor por cima do sprite conforme o que o mago está sofrendo. */
export function mageTint(m: Mage, time: number): Tint | null {
  if (!m.dead && m.an === 'hurt' && time - m.at < 3) return { color: '#ffffff', k: 0.85 };
  if (hasStatus(m, 'stun')) return { color: '#a8e4ff', k: 0.45 };
  if (hasStatus(m, 'charm')) return { color: '#ff8ab4', k: 0.28 };
  if (hasStatus(m, 'burn') && Math.floor(time / 4) % 2) return { color: '#ff7a2a', k: 0.28 };
  const chill = getStatus(m, 'chill');
  if (chill) return { color: '#7fdcff', k: 0.1 + chill.v * 0.08 };
  if (hasStatus(m, 'power') && Math.floor(time / 6) % 2) return { color: '#ffc04a', k: 0.25 };
  return null;
}
export const mageColor = (k: MageId): string => MAGES[k].magic;
