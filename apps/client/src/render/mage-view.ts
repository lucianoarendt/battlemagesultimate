import { MAGES, type Mage, type MageId, type MatchState, getStatus, hasStatus } from '@bm/sim';
import { ATLAS, type AnimName, type Assets } from './assets.ts';

const tmp = document.createElement('canvas');
tmp.width = tmp.height = ATLAS.frame;
const tg = tmp.getContext('2d')!;
type DirName = 'down' | 'side' | 'up';

export interface Shot { anim: AnimName; frame: number; dir: DirName; flip: boolean }

export function facing(aim: number): { dir: DirName; flip: boolean } {
  const a = (aim / 1024) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
  if (Math.abs(c) > 0.55) return { dir: 'side', flip: c < 0 };
  return { dir: s > 0 ? 'down' : 'up', flip: false };
}

const once = (anim: AnimName, ticks: number, rate = 1): Shot['frame'] => Math.min(ATLAS.anims[anim].n - 1, Math.max(0, Math.floor((ticks / 30) * ATLAS.anims[anim].fps * rate)));
export const loopFrame = (anim: AnimName, seconds: number): number => Math.floor(seconds * ATLAS.anims[anim].fps) % ATLAS.anims[anim].n;

/** Escolhe a animação só a partir do estado: replays e reconexões mostram o quadro certo. */
export function chooseShot(s: MatchState, idx: 0 | 1, m: Mage, time: number, moving: boolean): Shot {
  const f = facing(m.aim), since = Math.max(0, time - m.at), sec = time / 30;
  if (m.dead) return { anim: 'death', frame: once('death', since), ...f };
  if ((s.phase === 'roundEnd' || s.phase === 'matchEnd') && s.winner === idx) return { anim: 'victory', frame: loopFrame('victory', sec), dir: 'down', flip: false };
  if (m.dash) return { anim: 'dash', frame: loopFrame('dash', sec), ...f };
  if (hasStatus(m, 'stun')) return { anim: 'hurt', frame: 1, ...f };
  if (m.an === 'ult') return { anim: 'ult', frame: once('ult', since), ...f };
  if (m.an === 'skill') return { anim: 'skill', frame: once('skill', since), ...f };
  if (m.an === 'cast') return { anim: 'cast', frame: once('cast', since), ...f };
  if (m.an === 'hurt') return { anim: 'hurt', frame: once('hurt', since), ...f };
  return moving ? { anim: 'walk', frame: loopFrame('walk', sec), ...f } : { anim: 'idle', frame: loopFrame('idle', sec + idx * 0.3), ...f };
}

export interface Tint { color: string; k: number }
export function drawMage(g: CanvasRenderingContext2D, assets: Assets, kind: MageId, shot: Shot, x: number, y: number, alpha = 1, tint: Tint | null = null, scale = 1, rot = 0): void {
  const F = ATLAS.frame, a = ATLAS.anims[shot.anim], i = ATLAS.dirs.indexOf(shot.dir) * ATLAS.perDir + a.at + shot.frame;
  const sx = (i % ATLAS.cols) * F, sy = Math.floor(i / ATLAS.cols) * F;
  let src: CanvasImageSource = assets.mages[kind], ox = sx, oy = sy;
  if (tint) {
    tg.globalCompositeOperation = 'copy'; tg.globalAlpha = 1; tg.drawImage(src, sx, sy, F, F, 0, 0, F, F);
    tg.globalCompositeOperation = 'source-atop'; tg.globalAlpha = tint.k; tg.fillStyle = tint.color; tg.fillRect(0, 0, F, F);
    src = tmp; ox = 0; oy = 0;
  }
  g.save();
  g.globalAlpha *= alpha;
  g.translate(Math.round(x), Math.round(y)); if (rot) g.rotate(rot); g.scale(shot.flip ? -scale : scale, scale);
  g.drawImage(src, ox, oy, F, F, -ATLAS.footX, -ATLAS.footY, F, F);
  g.restore();
}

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
