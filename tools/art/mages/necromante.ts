import { type Dir, INK, type Img, type Pose, along, arm, aura, cap, dress, face, fringe, hex, legs, part, ramp, rig, shaft } from './kit.ts';

const COAT = ramp('#2a0a0e', '#4a1218', '#6e1c22', '#8f2a2c');
const TRIM = hex('#c23a34'), TRIM_HI = hex('#f0705c');
const SKIRT = ramp('#15141b', '#25242e', '#383744', '#504f60');
const SLEEVE = ramp('#1a1920', '#2b2a34', '#3d3c49', '#55546a');
const SKIN = ramp('#8f7a78', '#d9c2ba', '#f7e9df', '#ffffff');
const HAIR = ramp('#1f100f', '#3a201c', '#58332a', '#9a6650');
const WOOD = ramp('#0a080d', '#1c1922', '#3a3645');
const BLUE = hex('#6fb7ff');

/** Aro vermelho com pontas pretas, gema no meio e detalhe verde: o cajado do primeiro jogo. */
function staffHead(dst: Img, tip: ReturnType<typeof shaft>, glow: number): void {
  const [cx, cy] = along(tip, 0, 7), hot = glow > 0.5;
  aura(dst, cx, cy, 13, hot ? BLUE : hex('#ff5a4a'), glow);
  part(dst, (l) => {
    const [gx, gy] = along(tip, 0, 0);
    l.disc(gx, gy, 1.7, hex('#167633')); l.set(gx - 0.6, gy - 0.6, hex('#3fbf62'));
    for (const [x, y] of [[0, 14.5], [-7.5, 7], [7.5, 7]] as const) { const [px, py] = along(tip, x, y), [qx, qy] = along(tip, x * 0.7, 7 + (y - 7) * 0.7); l.limb(qx, qy, px, py, 1.5, 0.5, WOOD); }
    l.ring(cx, cy, 6, 2, TRIM); l.disc(cx - 3.4, cy - 3.4, 0.9, TRIM_HI);
  });
  part(dst, (l) => { l.disc(cx, cy, 2.1, hot ? hex('#bfe2ff') : hex('#d02c36')); l.set(cx - 0.7, cy - 0.7, hex('#fff0ea')); });
}

export function drawNecromante(dst: Img, dir: Dir, p: Pose): void {
  const r = rig(dir, p), { side, back, headX, headY, hx, hy, fx, fy } = r;
  const staff = (): void => {
    let tip = { x: 0, y: 0, ang: 0 };
    part(dst, (l) => { tip = shaft(l, hx, hy, p.staff, 20, Math.max(3, -hy), WOOD); });
    staffHead(dst, tip, p.glow);
  };
  const free = (): void => arm(dst, r, -1, fx, fy, COAT, SKIN, 3.4, TRIM);
  const drag = p.sway * 0.8 - (side ? p.lean * 0.5 : 0);

  if (p.anim === 'select' && p.f > 3) souls(dst, p);
  if (back) staff();
  // Nuca: mechas soltas atrás do rosto
  if (!back) part(dst, (l) => { for (const [a, b, y] of [[-7, -10, 9], [-3, -5, 11], [3, 5, 11], [7, 10, 8]] as const) if (!side || a < 4) l.lock(headX + a, headY - 2, headX + b, headY + 4, headX + b * 0.9 + drag, headY + y, 3.6, HAIR, 0); }, HAIR[0]!);
  if (back || side) free();
  legs(dst, r, p, SKIRT, WOOD);
  part(dst, (l) => dress(l, r, p, { ramp: SKIRT, w0: 4, w1: 11, ragged: 2, folds: 5 }));
  part(dst, (l) => {
    dress(l, r, p, { ramp: COAT, w0: 5, w1: 8, bottom: -5, curve: 1, folds: 2, ragged: 3 });
    if (!back) for (const s of side ? [3] : [-2.6, 2.6]) l.hair(s + r.lx, r.shY + 2, s * 1.4 + p.sway * 0.5, -6, TRIM);
    if (!back) l.line(-4 + r.lx * 0.6, r.hipY, 4 + r.lx * 0.6, r.hipY, COAT[0]!);
  });
  if (!back && !side) free();
  // Gola alta, aberta em pontas
  part(dst, (l) => { for (const s of [-1, 1]) l.poly([[r.lx + s, r.shY + 3], [r.lx + s * 9, r.shY - 4], [r.lx + s * 6, r.shY + 4]], COAT[s < 0 ? 3 : 1]!); });

  if (!back) face(dst, r, p, { skin: SKIN, eye: [hex('#3a1016'), hex('#7a1420'), hex('#d8343c'), hex('#ff9a7a')], brow: HAIR[1]!, blush: hex('#e8a698'), wide: 0.8, rest: 'flat', only: 'right' });
  part(dst, (l) => {
    cap(l, r, HAIR, { line: back ? 0 : -4 });
    if (back) { for (const [a, y] of [[-8, 9], [-4, 11], [0, 12], [4, 11], [8, 9]] as const) l.lock(headX + a, headY + 1, headX + a * 1.2, headY + 6, headX + a * 1.1 + drag, headY + y, 3.6, HAIR, 0); return; }
    // Franja jogada sobre um olho
    fringe(l, r, HAIR, side ? [[-6, -8, 7, 3.2], [-2, -2.5, 6.5, 3.6], [2, 3.4, 1.5, 3.2], [5, 8.5, -1.5, 2.8]] : [[6, 10, 5, 3], [3, 7, -1.5, 3], [-7, -10, 6, 3], [1, -2, 3, 3.4], [-3, -6.5, 6.5, 4]], drag);
    for (const [a, b] of [[-3, -7], [2, 5], [6, 11]] as const) l.lock(headX + a, headY - 9, headX + b * 0.8, headY - 13, headX + b, headY - 12 + Math.abs(b) * 0.25, 2, HAIR, 0); // fios rebeldes
  }, HAIR[0]!);
  if (!back) staff();
  arm(dst, r, 1, hx - 1.3, hy, SLEEVE, SKIN, 3.2);
  if (p.free > 5) aura(dst, fx - 1, fy - 3, 8, BLUE, p.glow);
}

/** Seleção: almas azuis sobem em espiral em volta dele. */
function souls(dst: Img, p: Pose): void {
  for (let i = 0; i < 7; i++) {
    const t = ((p.f - 3) / 9 + i / 7) % 1, a = i * 0.9 + t * 5, x = Math.cos(a) * (26 - t * 6), y = -4 - t * 58, k = Math.sin(t * Math.PI);
    aura(dst, x, y, 6, BLUE, k);
    part(dst, (l) => { l.lock(x, y, x - 3, y + 4, x - Math.sin(a) * 5, y + 9, 2.6 * k, ramp('#2f6ad0', '#6fb7ff', '#d8efff'), 0); l.set(x - 0.8, y, INK); l.set(x + 0.8, y, INK); }, null);
  }
}
