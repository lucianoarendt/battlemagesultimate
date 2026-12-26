import { type Dir, type Img, type Pose, along, arm, aura, cap, dress, face, fringe, hex, legs, part, ramp, rig, shaft } from './kit.ts';

const COAT = ramp('#141c46', '#24336e', '#38509e', '#6483d0');
const GOLD = ramp('#7a5716', '#c0912a', '#f2c744', '#fff2a4');
const HAT = ramp('#0f1434', '#1c2654', '#2e3d7c', '#5068b4');
const SKIN = ramp('#93604a', '#dba27e', '#f8cfae', '#ffeadb');
const HAIR = ramp('#8088a8', '#bcc5dc', '#eef2fb', '#ffffff');
const COPPER = ramp('#4a2616', '#8c4d30', '#cc7f50', '#f6bc88');
const PANTS = ramp('#1a1828', '#2c2940', '#443f5e');
const SPARK = hex('#ffe95e'), HOT = hex('#fffde0');

/** Arco elétrico quebrado; muda a cada quadro. */
function arc(l: Img, x0: number, y0: number, x1: number, y1: number, f: number, amp = 3, w = 1): void {
  let px = x0, py = y0;
  for (let i = 1; i <= 5; i++) {
    const j = i === 5 ? 0 : (((f * 7 + i * 13) % 5) - 2) * amp * 0.5;
    const nx = x0 + ((x1 - x0) * i) / 5 + j, ny = y0 + ((y1 - y0) * i) / 5 - j * 0.6;
    l.line(px, py, nx, ny, SPARK, w + (l.s > 1 ? 1 : 0)); l.hair(px, py, nx, ny, HOT); px = nx; py = ny;
  }
}

export function drawVoltaire(dst: Img, dir: Dir, p: Pose): void {
  const r = rig(dir, p), { side, back, headX, headY, hx, hy, fx, fy } = r, drag = p.sway * 0.9 - (side ? p.lean * 0.5 : 0);
  const rod = (): void => {
    let tip = { x: 0, y: 0, ang: 0 };
    part(dst, (l) => { tip = shaft(l, hx, hy, p.staff, 15, Math.max(3, -hy), COPPER); });
    const [cx, cy] = along(tip, 0, 9);
    aura(dst, cx, cy, 12, SPARK, 0.2 + p.glow * 0.8);
    part(dst, (l) => { for (let i = 0; i < 4; i++) { const [a, b] = along(tip, -3.6 + i * 0.4, i * 2.1 - 1), [c, d] = along(tip, 3.6 - i * 0.4, i * 2.1); l.limb(a, b, c, d, 0.8, 0.8, COPPER, i % 2 ? 0.2 : 0); } });
    part(dst, (l) => l.ball(cx, cy, 3.2, 3.2, GOLD, 0.1 + p.glow * 0.3));
    if (p.glow > 0.3 || p.f % 3 === 0) part(dst, (l) => { arc(l, cx, cy, cx + 8 * Math.cos(p.f * 2.1), cy - 8 * Math.abs(Math.sin(p.f * 1.7)), p.f); if (p.glow > 0.5) arc(l, cx, cy, cx - 9, cy + 5 * Math.cos(p.f), p.f + 3); }, null);
  };
  const free = (): void => arm(dst, r, -1, fx, fy, COAT, PANTS, 3, GOLD[2]);

  if (p.anim === 'select' && p.f > 3) storm(dst, p, headX, headY);
  if (back) rod();
  // Nuca arrepiada
  if (!back) part(dst, (l) => { for (const [a, b, y] of [[-6, -14, 2], [-5, -13, 8], [5, 13, 8], [6, 14, 2]] as const) if (!side || a < 0) l.lock(headX + a, headY - 2, headX + b * 0.8, headY + y * 0.7, headX + b + drag * 0.3, headY + y + (p.glow > 0.4 ? -3 : 0), 3.4, HAIR, 0); }, HAT[1]!);
  if (side || back) free();
  part(dst, (l) => { for (const s of side ? [0] : [-1, 1]) { const x = side ? -3 : s * 4, tx = side ? -9 - p.lean * 0.9 - p.flare + p.sway : s * (8 + p.flare) + p.sway; l.limb(x + r.lx * 0.4, r.hipY, tx, (-4 + p.fall * 3) + Math.sin(p.ph + s) - (p.anim === 'dash' ? 5 : 0), 3.6, 2.3, COAT, -0.1); } });
  legs(dst, r, p, PANTS, COPPER);
  part(dst, (l) => {
    dress(l, r, p, { ramp: COAT, w0: 4.8, w1: 6.2, bottom: -6.5, curve: 1, folds: 2 });
    if (back) l.hair(r.lx, r.shY + 3, 0, -7, COAT[0]!); else for (let i = 0; i < 3; i++) for (const s of side ? [3] : [-1.8, 1.8]) l.set(s + r.lx * 0.6, r.shY + 5 + i * 3.2 * r.k, GOLD[2]!);
    l.line(-4.4 + r.lx * 0.5, r.hipY + 1, 4.4 + r.lx * 0.5, r.hipY + 1, COPPER[1]!, 2);
  });
  if (!side) for (const s of [-1, 1]) part(dst, (l) => l.limb(s * 4 + r.lx, r.shY + 1.5, s * 7 + r.lx, r.shY + 2.5, 2, 1.4, GOLD));
  if (!side && !back) free();
  if (p.free > 6) part(dst, (l) => arc(l, fx - 1, fy - 2, fx - 8, fy - 10, p.f, 4), null);

  if (!back) {
    face(dst, r, p, { skin: SKIN, eye: [hex('#1f2348'), hex('#a06a0c'), hex('#f0b52a'), hex('#fff59a')], brow: HAIR[1]!, blush: hex('#f0a184'), wide: 0.88, rest: 'cat' });
    const mx = headX + (side ? 5 : 0), my = headY + 5.8;
    part(dst, (l) => { for (const s of [-1, 1]) l.lock(mx + s * 0.4, my - 0.6, mx + s * 2.6, my - 0.8, mx + s * 4.6 + drag * 0.2, my + 1.8, 1.4, HAIR, 0); }, HAT[1]!); // bigode
    part(dst, (l) => { for (const s of side ? [-0.4, 1] : [-1, 0, 1]) l.lock(mx + s * 1.5, headY + 8.5, mx + s * 2.4, headY + 11, mx + s * 3.4 + drag * 0.7, headY + 14 - Math.abs(s) * 1.5, 1.7, HAIR, 0); }, HAT[1]!);
  }
  part(dst, (l) => {
    cap(l, r, HAIR, { line: back ? 0 : -5 });
    if (back) for (const a of [-9, -4.5, 0, 4.5, 9]) l.lock(headX + a * 0.7, headY + 1, headX + a, headY + 5, headX + a * 1.4 + drag * 0.4, headY + 9 - Math.abs(a) * 0.4, 3.4, HAIR, 0);
    else fringe(l, r, HAIR, side ? [[-6, -11, 4, 3], [0, -2, -1, 3], [5, 8.5, -2, 2.8]] : [[-6, -11.5, 3, 3], [6, 11.5, 3, 3], [-2, -4, -1.5, 3], [3, 5, -2.2, 3]], drag * 0.3);
  }, HAT[1]!);
  // Chapéu torto, óculos na aba e ponta de para-raios
  const tx = headX - (side ? 6 + p.lean * 0.4 : -4) + p.sway * 0.8, ty = headY - 23 + p.fall * 5;
  part(dst, (l) => { l.limb(headX, headY - 9, headX + (tx - headX) * 0.3, headY - 15, 7.4, 4.4, HAT); l.limb(headX + (tx - headX) * 0.3, headY - 15, tx, ty, 4.1, 1, HAT); });
  part(dst, (l) => { l.fill(-14 + headX, headY - 11, 14 + headX, headY - 3, (x, y) => { const u = (x - headX) / 13.6, v = (y - headY + 6.8 + u * u * 1.6) / 2.4; return u * u + v * v > 1 ? null : HAT[v < -0.35 ? 3 : v < 0.35 ? 2 : 1]!; }); l.limb(headX - 6.4, headY - 9.6, headX + 6.4, headY - 9.6, 0.9, 0.9, GOLD); });
  if (!back) for (const s of side ? [4.5] : [-3.4, 3.4]) part(dst, (l) => { l.disc(headX + s, headY - 10, 2.7, COPPER[2]!); l.disc(headX + s, headY - 10, 1.8, p.glow > 0.4 ? HOT : hex('#6fe0d4')); l.set(headX + s - 0.7, headY - 10.8, HOT); });
  part(dst, (l) => { l.line(tx, ty, tx + (side ? -1 : 1), ty - 4, COPPER[2]!); l.disc(tx + (side ? -1 : 1), ty - 5, 1.5, GOLD[3]!); });
  if (p.glow > 0.6 && p.anim !== 'select') part(dst, (l) => arc(l, tx, ty - 5, tx - 8, ty - 11, p.f + 1), null);
  if (!back) rod();
  arm(dst, r, 1, hx - 1.3, hy, COAT, PANTS, 3, GOLD[2]);
}

/** Seleção: o raio cai no para-raios do chapéu e a eletricidade corre em volta. */
function storm(dst: Img, p: Pose, x: number, y: number): void {
  aura(dst, 0, -30, 36, SPARK, p.f === 5 || p.f === 7 ? 1 : 0.35);
  part(dst, (l) => {
    if (p.f < 9) { arc(l, x + 10, -82, x + 4, y - 27, p.f, 9, 2); if (p.f % 2) arc(l, x - 26, -82, -20, -30, p.f + 2, 9); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + p.f * 0.7; arc(l, Math.cos(a) * 30, -24 + Math.sin(a) * 22, Math.cos(a + 0.8) * 33, -24 + Math.sin(a + 0.8) * 24, p.f + i, 5); }
  }, null);
}
