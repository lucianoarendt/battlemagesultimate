import { INK, type Img, along, aura, bell, hex, part, ramp, shaft, type Dir, type Pose } from './kit.ts';

const COAT = ramp('#1f0709', '#310c0e', '#451211', '#5c151b', '#7a2021');
const TRIM = hex('#9d2a25'), TRIM_HI = hex('#c8433a');
const SKIRT = ramp('#121116', '#201f25', '#35353d', '#4a4a55', '#626270');
const SLEEVE = ramp('#17161b', '#26252c', '#35353d', '#4b4b57');
const SKIN = ramp('#8c7a6b', '#b8a794', '#ece0d0', '#fff6ea');
const HAIR = ramp('#170d0c', '#271512', '#3b211c', '#57342b');
const WOOD = ramp('#050406', '#141218', '#2c2a35');
const BLUE = hex('#6fb7ff');

/** Mesmo desenho do icon.png: aro vermelho com pontas pretas, gema no meio, detalhe verde embaixo. */
function staffHead(dst: Img, tip: ReturnType<typeof shaft>, glow: number): void {
  const [cx, cy] = along(tip, 0, 7);
  aura(dst, cx, cy, 13, glow > 0.5 ? BLUE : hex('#ff5a4a'), glow);
  part(dst, (l) => {
    const [gx, gy] = along(tip, 0, 0);
    l.disc(gx, gy, 1.6, hex('#167633')); l.set(gx - 1, gy - 1, hex('#3fbf62'));
    l.ring(cx, cy, 6, 2, TRIM);
    for (const [x, y] of [[0, 14], [-7, 7], [7, 7]] as const) { const [px, py] = along(tip, x, y); l.disc(px, py, 1, hex('#1a1016')); }
    l.set(cx - 3, cy - 4, TRIM_HI); l.set(cx - 4, cy - 3, TRIM_HI); l.set(cx - 4, cy - 2, TRIM_HI);
  });
  part(dst, (l) => { l.disc(cx, cy, 1.9, glow > 0.5 ? hex('#bfe2ff') : hex('#b3202a')); l.set(cx - 1, cy - 1, hex('#ffd9d0')); });
}

export function drawNecromante(dst: Img, dir: Dir, p: Pose): void {
  const k = 1 - p.fall * 0.74, by = p.bob, feet = Math.min(0, by);
  const side = dir === 'side', back = dir === 'up';
  const shY = -35 * k + by + p.fall * 2, waist = -20 * k + by;
  const lx = p.lean * (side ? 1 : 0.35);
  const headX = lx + (side ? 2 : 0) + p.fall * 7, headY = -42 * k + by + p.nod - p.fall * 1;
  const hx = (side ? 15 : 16) + p.reach * (side ? 1 : 0.5) + lx * 0.6 - p.fall * 4;
  const hy = -24 * k + by - p.up + p.fall * 1.5;

  const drawStaff = (): void => {
    let tip = { x: 0, y: 0, ang: 0 };
    part(dst, (l) => { tip = shaft(l, hx + 1, Math.min(hy, -2), p.staff, 22, Math.max(3, Math.min(25, -hy + 1)), WOOD); if (Math.abs(p.staff) < 0.05 && p.fall === 0 && p.up < 3) l.line(hx - 2, Math.min(0, feet + 0), hx + 4, Math.min(0, feet + 0), WOOD[1]!); });
    staffHead(dst, tip, p.glow);
  };
  const staffArm = (): void => {
    part(dst, (l) => l.limb((side ? 1 : 6) + lx, shY + 4, hx - 2, hy + 1, 3.2, 3.8, SLEEVE));
    part(dst, (l) => l.ball(hx + 1, hy, 2.2, 2, SKIN));
  };
  // Braço livre: ombro bufante vermelho, mão na cintura quando parado.
  const freeArm = (): void => {
    const s = side ? -1 : -1, ex = s * (side ? 6 : 12) + lx - (p.free > 5 ? 3 : 0), ey = -27 * k + by - p.free;
    part(dst, (l) => { l.limb(s * (side ? 2 : 6) + lx, shY + 3, ex, ey, 4, 4.4, COAT, 0.08); l.limb(ex, ey, s * (p.free > 5 ? 14 : side ? 3 : 8), ey + (p.free > 5 ? -4 : 6), 3, 2.6, COAT); });
    if (p.free > 5) part(dst, (l) => l.ball(-15, ey - 5, 2, 2, SKIN));
  };

  if (back || (side && p.fall < 0.5)) { if (back) drawStaff(); freeArm(); }
  // Pés e saia
  if (p.foot && p.fall === 0) part(dst, (l) => { l.ball(-4 + p.foot * (side ? 5 : 0), -1 - (p.foot > 0 ? 2 : 0), 3, 2, WOOD); l.ball(4 - p.foot * (side ? 5 : 0), -1 - (p.foot < 0 ? 2 : 0), 3, 2, WOOD); });
  part(dst, (l) => bell(l, { x: 0, top: waist - 3, bottom: -2 + feet * 0.6, w0: 7, w1: (side ? 13 : 15) + p.flare + p.fall * 5, sway: p.sway - (side ? 2 : 0), ramp: SKIRT, folds: 5, phase: p.ph + p.sway, ragged: 2, lean: lx * 0.5 }));
  // Casaco vermelho com as duas faixas
  part(dst, (l) => {
    bell(l, { x: 0, top: shY, bottom: -7 * k + feet, w0: side ? 6 : 7.5, w1: (side ? 7 : 7.5) + p.flare * 0.7, curve: 1, lean: lx, sway: p.sway * 0.7, ramp: COAT, folds: 2, phase: p.sway, ragged: 3 });
    if (!back) for (const bx of side ? [4] : [-4, 4]) for (let y = shY + 4; y < -9 * k + feet; y++) {
      const t = (y - shY) / 30, x = bx + lx * (1 - t) + p.sway * 0.7 * t * t;
      l.set(x, y, Math.floor(y / 3) % 4 === 0 ? COAT[1]! : TRIM); if (!side) l.set(x + (bx < 0 ? -1 : 1), y, COAT[1]!);
    }
    if (back) for (let y = shY + 5; y < -9 * k + feet; y++) l.set(lx * 0.5, y, COAT[0]!);
    if (!back) l.line(-5 + lx, waist, 5 + lx, waist, COAT[0]!);
  });
  if (!back && !side) freeArm();
  // Gola e cabeça
  part(dst, (l) => l.limb(headX - 4, shY, headX + 4, shY, 2.4, 2.4, COAT));
  part(dst, (l) => {
    l.ball(headX, headY, 6, 6.6, back ? HAIR : SKIN);
    if (back) { l.ball(headX, headY + 1, 6.4, 7.4, HAIR); return; }
    l.rect(headX - 3, headY + 6, 7, 2, hex('#6f635a')); // gargantilha
    if (side) {
      l.ball(headX - 2, headY - 2, 6.2, 6, HAIR); l.limb(headX - 5, headY, headX - 5, headY + 5, 2, 1.4, HAIR);
      l.limb(headX - 1, headY - 5, headX + 5, headY - 2, 2, 1.2, HAIR);
      l.set(headX + 4, headY + 1, INK); l.set(headX + 4, headY + 2, hex('#5a1614')); l.set(headX + 7, headY + 2, SKIN[2]!); l.set(headX + 4, headY + 5, SKIN[0]!);
    } else {
      l.ball(headX, headY - 4, 6.8, 4, HAIR);
      l.limb(headX - 6, headY - 3, headX - 6, headY + 4, 1.6, 1.2, HAIR); l.limb(headX + 6, headY - 3, headX + 6, headY + 3, 1.4, 1, HAIR);
      // franja caída sobre um olho
      l.poly([[headX - 6, headY - 4], [headX + 6, headY - 4], [headX + 5, headY - 2], [headX + 1, headY - 2], [headX - 2, headY + 1], [headX - 5, headY + 3]], HAIR[1]!);
      l.line(headX - 3, headY - 3, headX - 4, headY + 1, HAIR[3]!);
      const blink = p.anim === 'idle' && p.f === 4;
      l.set(headX + 3, headY + 1, blink ? SKIN[0]! : INK); if (!blink) l.set(headX + 3, headY + 2, hex('#5a1614'));
      l.line(headX, headY + 5, headX + 2, headY + 5, p.anim === 'victory' ? hex('#5a1614') : SKIN[0]!);
    }
  });
  if (!back) { drawStaff(); staffArm(); } else staffArm();
}
