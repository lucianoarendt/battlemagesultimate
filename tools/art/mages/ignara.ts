import { type Dir, type Img, type Pose, along, arm, aura, cap, cheek, dress, face, fringe, hex, legs, part, ramp, rig, shaft } from './kit.ts';

const DRESS = ramp('#5a120f', '#94231a', '#cf3d24', '#f2683a');
const CREAM = ramp('#b9824a', '#f0c98e', '#fff0cf', '#ffffff');
const GOLD = ramp('#6b421d', '#b57a2e', '#eab04a', '#ffe596');
const SKIN = ramp('#8a4a34', '#d08d66', '#f3bd93', '#ffe2c4');
const HAIR = ramp('#8f1d14', '#d23c1c', '#ff7a2c', '#ffd25e');
const IRON = ramp('#201a24', '#3a3240', '#5a5062');
const FIRE = [hex('#c22a1a'), hex('#f0602a'), hex('#ff9a3d'), hex('#ffd76b'), hex('#fff8d8')];
const EDGE = hex('#6e140c');

/** Línguas de fogo que sobem e dançam com a fase. */
function flame(l: Img, x: number, y: number, w: number, h: number, ph: number, drift = 0): void {
  l.fill(x - w - 4 - Math.abs(drift), y - h, x + w + 4 + Math.abs(drift), y, (a, b) => {
    const j = y - b, t = j / h, ww = w * Math.pow(1 - t, 0.75) * (0.8 + 0.25 * Math.sin(ph * 2 + j * 0.9)), cx = x + Math.sin(ph + j * 0.55) * 1.6 * t + drift * t * t;
    return Math.abs(a - cx) > ww ? null : FIRE[Math.max(0, Math.min(4, Math.floor((1 - Math.abs(a - cx) / (ww + 1)) * (1.15 - t) * 5)))]!;
  });
}

export function drawIgnara(dst: Img, dir: Dir, p: Pose): void {
  const r = rig(dir, p), { side, back, headX, headY, hx, hy, fx, fy } = r, life = 1 - p.fall * 0.8, drag = p.sway * 1.2 - (side ? p.lean * 0.9 : 0);
  const hammer = (): void => {
    if (p.bare) return;
    let tip = { x: 0, y: 0, ang: 0 };
    part(dst, (l) => { tip = shaft(l, hx, hy, r.ang, (16) * r.len, Math.min(r.butt, Math.max(3, -hy)), IRON); });
    const [cx, cy] = along(tip, 0, 5);
    aura(dst, cx, cy, 13, FIRE[2]!, 0.35 * life + p.glow * 0.7);
    part(dst, (l) => flame(l, cx, cy + 1, 3.8 + p.glow, (10 + p.glow * 7) * life + 1, p.ph + p.f), EDGE);
    part(dst, (l) => { for (const s of [-1, 1]) { const [ax, ay] = along(tip, s * 5, 7), [bx, by] = along(tip, s, 0); l.limb(bx, by, ax, ay, 1.5, 0.8, GOLD); } const [bx, by] = along(tip, 0, 1); l.ball(bx, by, 3.4, 2.2, GOLD); });
  };
  // Marias-chiquinhas de cabelo que viram fogo nas pontas
  const tail = (s: number): void => {
    const x = headX + s * (side ? 6 : r.diag ? 8.2 : 9) - r.cx * (r.diag ? 0.6 : 0), y = headY - 5, ex = headX + s * (side ? 13 : 17) + drag, ey = headY + 9 * r.k;
    aura(dst, ex, ey, 7, FIRE[1]!, 0.5 * life);
    part(dst, (l) => { flame(l, ex, ey + 3, 3.2, 10 * life + 1, p.ph + s, drag * 0.4 + s * 2); l.lock(x, y, x + s * 9, y - 3, ex, ey + 4, 4, HAIR, 0.3); l.lock(x + s, y, x + s * 6, y + 2, ex - s * 4, ey + 1, 3, HAIR, 0); }, EDGE);
    part(dst, (l) => l.ball(x, y, 2.2, 2.2, GOLD));
  };
  const free = (): void => p.bare === 'uma' ? undefined : arm(dst, r, -1, fx, fy, CREAM, SKIN, 3, GOLD[2]);

  if (p.anim === 'select' && p.f > 3) ring(dst, p);
  if (back && dir !== 'up') hammer();
  if (!back) { if (side) tail(-1); else { tail(-1); tail(1); } }
  if (side || back) free();
  legs(dst, r, p, SKIN, DRESS);
  part(dst, (l) => dress(l, r, p, { ramp: CREAM, w0: 3, w1: 10, bottom: -4.5, folds: 6 }));
  part(dst, (l) => { dress(l, r, p, { ramp: DRESS, w0: 4.4, w1: 10.5, bottom: -6.5, folds: 5, ragged: 2, hem: GOLD[2]! }); l.line(-3.6 + r.lx * 0.6, r.hipY, 3.6 + r.lx * 0.6, r.hipY, GOLD[2]!, 2); });
  p.lap?.(dst);
  if (!side && !back) free();
  if (!back) part(dst, (l) => { const x = r.lx + r.cx, y = r.shY + 3; l.limb(r.lx - 4.4, y - 1.6, r.lx + 4.4, y - 1.6, 1.5, 1.5, GOLD); l.disc(x, y, 1.7, GOLD[1]!); l.disc(x, y, 1.1, FIRE[p.glow > 0.4 ? 4 : 2]!); });

  if (!back) face(dst, r, p, { skin: SKIN, eye: [hex('#4a150f'), hex('#a8300f'), hex('#ff8a1f'), hex('#ffe26a')], brow: HAIR[0]!, blush: hex('#f0785a'), lashes: true, rest: 'cat' });
  cheek(dst, r, SKIN, EDGE);
  part(dst, (l) => {
    cap(l, r, HAIR, { line: back ? 0 : -4 });
    if (back) { for (const [a, y] of [[-7, 6], [-2.5, 8], [2.5, 8], [7, 6]] as const) if (!r.diag || a < 5) l.lock(headX + a, headY, headX + a * 1.15, headY + 4, headX + a + drag * 0.3, headY + y, 3.6, HAIR, 0); }
    else fringe(l, r, HAIR, r.turned ? [[-6, -8, 5, 3.2], [-1, -3.5, 0, 3.4], [3, 2.5, -1.8, 3], [6, 9, -1, 2.6]] : [[-7, -10.5, 6, 2.8], [7, 10.5, 6, 2.8], [5, 7, -1, 3], [-5, -7, -1, 3], [-1, -2, -0.5, 3.2], [2, 2.5, -2, 2.8]], drag * 0.4);
  }, EDGE);
  part(dst, (l) => { flame(l, headX - (side ? 1 : 0), headY - 9, 2.8, (9 + p.glow * 5) * life + 1, p.ph, -drag * 0.4); }, EDGE); // chama no alto
  if (back) { tail(-1); tail(1); }
  if (p.free > 6) { aura(dst, fx - 1, fy - 4, 9, FIRE[2]!, 1); part(dst, (l) => flame(l, fx - 1.5, fy - 1, 2.8, 9, p.ph + p.f * 1.3), EDGE); }
  if (!back || dir === 'up') hammer();
  arm(dst, r, 1, hx - 1.3, hy, CREAM, SKIN, 3, GOLD[2], p.bare ? undefined : r.ang);
}

/** Seleção: um anel de fogo nasce no chão e sobe em volta dela. */
function ring(dst: Img, p: Pose): void {
  const t = Math.min(1, (p.f - 3) / 5), out = 1 - Math.max(0, p.f - 10) * 0.18;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + p.f * 0.2, x = Math.cos(a) * 32 * t; part(dst, (l) => flame(l, x, 1 + Math.sin(a) * 6, 4.5, (14 + 12 * Math.sin(i * 2.4 + p.f)) * out + 3, p.f + i), EDGE); }
}
