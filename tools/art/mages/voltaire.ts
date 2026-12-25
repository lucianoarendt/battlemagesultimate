import { type Dir, INK, type Img, type Pose, along, aura, bell, hex, part, ramp, shaft } from './kit.ts';

const COAT = ramp('#0e1430', '#18224a', '#26356b', '#3a4f94', '#5b74bd');
const GOLD = ramp('#5c4210', '#94701a', '#d1a52a', '#ffe05e', '#fff6bf');
const HAT = ramp('#0b0f24', '#151c3d', '#222d5c', '#354682');
const SKIN = ramp('#7a5238', '#a87450', '#d9a57c', '#f2cba6');
const BEARD = ramp('#8c8f9c', '#c3c6d1', '#eceef4', '#ffffff');
const COPPER = ramp('#3a1f14', '#74402a', '#b56c42', '#e6a06c');
const PANTS = ramp('#15131c', '#262230', '#3a3547');
const SPARK = hex('#ffe95e'), HOT = hex('#fffde0');

/** Arco elétrico quebrado; muda a cada quadro. */
function arc(l: Img, x0: number, y0: number, x1: number, y1: number, f: number, amp = 3): void {
  let px = x0, py = y0;
  for (let i = 1; i <= 4; i++) {
    const j = i === 4 ? 0 : (((f * 7 + i * 13) % 5) - 2) * amp * 0.5;
    const nx = x0 + ((x1 - x0) * i) / 4 + j, ny = y0 + ((y1 - y0) * i) / 4 - j * 0.6;
    l.line(px, py, nx, ny, i % 2 ? HOT : SPARK); px = nx; py = ny;
  }
}

export function drawVoltaire(dst: Img, dir: Dir, p: Pose): void {
  const side = dir === 'side', back = dir === 'up', k = 1 - p.fall * 0.74, by = p.bob * 1.1, lx = p.lean * (side ? 1.1 : 0.35);
  const shY = -33 * k + by, headX = lx * 1.1 + (side ? 2 : 0) + p.fall * 7, headY = -39 * k + by + p.nod;
  const hx = (side ? 16 : 15) + p.reach * (side ? 1.1 : 0.5) + lx * 0.5 - p.fall * 3, hy = -21 * k + by - p.up;

  const rod = (): void => {
    let tip = { x: 0, y: 0, ang: 0 };
    part(dst, (l) => { tip = shaft(l, hx, Math.min(-2, hy), p.staff, 17, Math.max(3, Math.min(20, -hy)), COPPER); });
    const [cx, cy] = along(tip, 0, 9);
    aura(dst, cx, cy, 12, SPARK, 0.2 + p.glow * 0.8);
    part(dst, (l) => { for (let i = 0; i < 4; i++) { const [a, b] = along(tip, -3.5 + i * 0.4, i * 2.2 - 1), [c, d] = along(tip, 3.5 - i * 0.4, i * 2.2); l.line(a, b, c, d, COPPER[i % 2 ? 3 : 2]!); } }); // bobina
    part(dst, (l) => { l.ball(cx, cy, 3, 3, GOLD, 0.1 + p.glow * 0.3); });
    if (p.glow > 0.3 || p.f % 3 === 0) part(dst, (l) => { arc(l, cx, cy, cx + 8 * Math.cos(p.f * 2.1), cy - 8 * Math.abs(Math.sin(p.f * 1.7)), p.f); if (p.glow > 0.5) arc(l, cx, cy, cx - 9, cy + 5 * Math.cos(p.f), p.f + 3); }, null);
  };
  const arm = (s: number, ex: number, ey: number): void => {
    part(dst, (l) => l.limb(s * (side ? 2 : 7) + lx, shY + 3, ex, ey, 3, 2.8, COAT));
    part(dst, (l) => l.limb(ex - s * 1.5, ey, ex, ey, 3, 3, GOLD));
    part(dst, (l) => l.ball(ex + s * 1.5, ey - 0.5, 2.1, 2.1, PANTS));
  };
  const freeX = side ? -6 + lx : -14, freeY = -19 * k + by - p.free;

  if (back) rod();
  if (side || back) arm(-1, freeX, freeY);
  if (back) arm(1, hx, hy);
  // Abas do fraque voam atrás
  part(dst, (l) => {
    for (const s of side ? [0] : [-1, 1]) {
      const bx = side ? -4 : s * 5, tx = side ? -11 - p.lean * 0.9 - p.flare + p.sway : s * (9 + p.flare) + p.sway;
      l.limb(bx + lx * 0.4, -18 * k + by, tx, (-5 + p.fall * 4) + Math.sin(p.ph + s) * 1.2 - (p.anim === 'dash' ? 6 : 0), 4.5, 2.6, COAT, -0.08);
    }
  });
  if (p.fall < 0.65) for (const s of [-1, 1]) part(dst, (l) => {
    const st = s * p.foot, fx = side ? st * 7 : s * 4, lift = st > 0.2 ? 3 : 0;
    l.limb(s * 2, -15 + by, fx, -4 - lift, 2.8, 2.3, PANTS); l.limb(fx - 1, -2 - lift, fx + (side ? 3 : 0), -1.5 - lift, 2.2, 1.8, COPPER); l.set(fx + (side ? 6 : 0), -3 - lift, COPPER[3]!);
  });
  part(dst, (l) => {
    bell(l, { x: 0, top: shY, bottom: -12 * k + by, w0: 7, w1: 7.5 + p.flare * 0.4, curve: 1, lean: lx, sway: p.sway * 0.3, ramp: COAT, folds: 2, phase: p.sway });
    if (back) l.line(lx, shY + 3, lx * 0.4, -13 * k + by, COAT[0]!);
    else for (let i = 0; i < 4; i++) for (const s of side ? [3] : [-2, 2]) l.set(s + lx * (1 - i * 0.2), shY + 6 + i * 4 * k, GOLD[3]!);
    l.limb(-6 + lx * 0.5, -17 * k + by, 6 + lx * 0.5, -17 * k + by, 1.2, 1.2, COPPER);
  });
  if (!side) for (const s of [-1, 1]) part(dst, (l) => l.limb(s * 6 + lx, shY + 2, s * 10 + lx, shY + 3, 2.2, 1.6, GOLD)); // dragonas
  if (!side && !back) arm(-1, freeX, freeY);
  if (p.free > 6) part(dst, (l) => arc(l, freeX, freeY - 2, freeX - 7, freeY - 9, p.f, 4), null);

  part(dst, (l) => {
    l.ball(headX, headY, 5.6, 6, back ? BEARD : SKIN);
    if (back) return;
    // Óculos de proteção
    for (const x of side ? [3] : [-3, 3]) { l.disc(headX + x, headY - 1, 2.3, COPPER[1]!); l.disc(headX + x, headY - 1, 1.3, p.glow > 0.4 ? HOT : hex('#7fe0d0')); l.set(headX + x - 1, headY - 2, HOT); }
    l.line(headX - 5, headY - 1, headX - (side ? 0 : 5), headY - 1, COPPER[0]!);
  });
  // Barba bifurcada e arrepiada
  if (!back) part(dst, (l) => { const o = p.sway * 0.8 - (side ? p.lean * 0.4 : 0); for (const s of side ? [2, 5] : [-3, 0, 3]) l.limb(headX + s, headY + 4, headX + s * 1.7 + o, headY + 11 + Math.sin(p.ph + s) * 0.8, 2.4, 0.7, BEARD); });
  // Chapéu torto com ponta de para-raios
  const tx = headX - (side ? 5 + p.lean * 0.4 : -3) + p.sway * 0.8, ty = headY - 21 + p.fall * 5;
  part(dst, (l) => { l.limb(headX, headY - 6, headX + (tx - headX) * 0.35, headY - 13, 6.2, 3.8, HAT); l.limb(headX + (tx - headX) * 0.35, headY - 13, tx, ty, 3.6, 0.9, HAT); });
  part(dst, (l) => { for (let x = -11; x <= 11; x++) for (let y = 0; y < 3; y++) if (Math.abs(x) < 11 - y * 1.5) l.set(headX + x, headY - 6 + y + (x / 11) ** 2 * -2, HAT[3 - y]!); l.limb(headX - 5, headY - 8, headX + 5, headY - 8, 1, 1, GOLD); });
  part(dst, (l) => { l.line(tx, ty, tx - 1, ty - 5, COPPER[2]!); l.disc(tx - 1, ty - 6, 1.4, GOLD[3]!); });
  if (p.glow > 0.6) part(dst, (l) => arc(l, tx - 1, ty - 6, tx + 7, ty - 12, p.f + 1), null);
  if (!back) { rod(); arm(1, hx, hy); }
  if (p.anim === 'hurt') part(dst, (l) => l.set(headX, headY + 3, INK), null);
}
