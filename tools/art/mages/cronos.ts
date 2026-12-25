import { type Dir, type Img, type Pose, along, aura, bell, hex, part, ramp, shaft } from './kit.ts';

const ROBE = ramp('#170d2b', '#2a1849', '#43286e', '#6440a0', '#8d5fd3');
const UNDER = ramp('#0d0a18', '#1b1530', '#2c2350');
const GOLD = ramp('#5f420f', '#9a7122', '#d8aa3f', '#ffdd7a', '#fff7cf');
const SKIN = ramp('#4d3a55', '#76597a', '#a07f9c', '#c9a9c0');
const HAIR = ramp('#0c0a16', '#1a1730', '#2f2a55', '#4c4785');
const VOID = hex('#d59bff');

/** Mostrador que gira atrás da cabeça: a silhueta dela. */
function clock(l: Img, x: number, y: number, r: number, ph: number, sx: number): void {
  const at = (a: number, d: number): [number, number] => [x + Math.sin(a) * d * sx, y - Math.cos(a) * d];
  for (let a = 0; a < Math.PI * 2; a += 0.05) { const [px, py] = at(a, r); l.disc(px, py, 0.8, GOLD[Math.sin(a - 0.6) < 0 ? 3 : 2]!); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + ph * 0.0; const [px, py] = at(a, r - 3), [qx, qy] = at(a, r + (i % 3 ? 1 : 3)); l.line(px, py, qx, qy, GOLD[i % 3 ? 2 : 4]!); }
  const [mx, my] = at(ph, r - 3), [hx, hy] = at(ph / 3 + 1, r - 6);
  l.line(x, y, mx, my, GOLD[4]!); l.line(x, y, hx, hy, GOLD[3]!, 2);
}

export function drawCronos(dst: Img, dir: Dir, p: Pose): void {
  const side = dir === 'side', back = dir === 'up', k = 1 - p.fall * 0.74, lx = p.lean * (side ? 0.9 : 0.3);
  // Ela flutua: sobe e desce em vez de pisar
  const by = p.bob - (p.fall > 0 ? 0 : 3 + Math.sin(p.ph) * 1.1);
  const shY = -32 * k + by, headX = lx + (side ? 2 : 0) + p.fall * 5, headY = -39 * k + by + p.nod;
  const hx = (side ? 16 : 15) + p.reach * (side ? 1 : 0.5) + lx * 0.5 - p.fall * 3, hy = -22 * k + by - p.up;

  const halo = (): void => {
    const y = headY - 3 + p.fall * 4, r = 13 + p.glow * 2.5;
    aura(dst, headX, y, r + 5, VOID, 0.35 + p.glow * 0.65);
    part(dst, (l) => clock(l, headX - (side ? 4 : 0), y, r, p.ph + (p.anim === 'ult' ? p.ph * 2 : 0), side ? 0.45 : 1), hex('#2a1a06'));
  };
  const staff = (): void => {
    let tip = { x: 0, y: 0, ang: 0 };
    part(dst, (l) => { tip = shaft(l, hx, Math.min(-2, hy), p.staff, 15, Math.max(3, Math.min(20, -hy - 1)), GOLD); });
    const [cx, cy] = along(tip, 0, 7);
    aura(dst, cx, cy, 12, VOID, 0.15 + p.glow * 0.85);
    part(dst, (l) => { // ponteiro de relógio
      l.ring(...along(tip, 0, 2), 3.2, 1.4, GOLD[3]!);
      l.poly([along(tip, -3.5, 6), along(tip, 0, 17), along(tip, 3.5, 6), along(tip, 0, 4)], (x) => GOLD[x < cx ? 3 : 1]!);
    });
  };
  const sleeve = (s: number, ex: number, ey: number): void => {
    part(dst, (l) => { l.limb(s * (side ? 2 : 6) + lx, shY + 3, ex, ey, 2.8, 4.4, ROBE); l.poly([[ex - 3, ey], [ex + 3, ey], [ex - s * 2 + p.sway, ey + 11]], ROBE[1]!); l.line(ex - 3, ey + 3, ex + 3, ey + 3, GOLD[2]!); });
    part(dst, (l) => l.ball(ex + s, ey - 1, 1.9, 1.9, SKIN));
  };
  const freeX = side ? -5 + lx : -14, freeY = -19 * k + by - p.free;

  if (!back) halo();
  if (back) staff();
  if (side || back) sleeve(-1, freeX, freeY);
  if (back) sleeve(1, hx, hy);
  // Barra do manto se desfaz em pontas
  part(dst, (l) => bell(l, { x: 0, top: -22 * k + by, bottom: Math.min(-3, -5 + by * 0.6) + p.fall * 4, w0: 6, w1: 11 + p.flare + p.fall * 6, sway: p.sway * 1.6 - (side ? 3 : 0), ramp: UNDER, folds: 4, phase: p.ph, ragged: 6, lean: lx * 0.5 }));
  part(dst, (l) => {
    bell(l, { x: 0, top: shY, bottom: -11 * k + by, w0: 6.5, w1: 10 + p.flare + p.fall * 4, curve: 1.6, lean: lx, sway: p.sway * 1.2 - (side ? 2 : 0), ramp: ROBE, folds: 4, phase: p.ph + p.sway, ragged: 5 });
    if (!back) for (let y = shY + 3; y < -13 * k + by; y++) { const t = (y - shY) / 24; l.set((side ? 4 : 0) + lx * (1 - t) + p.sway * t * t, y, GOLD[Math.round(y) % 4 === 0 ? 4 : 2]!); }
    l.limb(-6 + lx * 0.6, -20 * k + by, 6 + lx * 0.6, -20 * k + by, 1, 1, GOLD);
  });
  if (!side && !back) sleeve(-1, freeX, freeY);
  part(dst, (l) => l.limb(headX - 5, shY + 1, headX + 5, shY + 1, 2, 2, GOLD));
  part(dst, (l) => {
    const lag = p.sway * 1.2 - (side ? 3 + p.lean * 0.6 : 0);
    if (back) { l.ball(headX, headY, 6.6, 6.8, HAIR); l.limb(headX, headY + 3, headX + lag, headY + 17 * k, 6, 2.4, HAIR); return; }
    if (side) l.limb(headX - 3, headY, headX - 5 + lag, headY + 15 * k, 4.4, 1.6, HAIR);
    else for (const s of [-1, 1]) l.limb(headX + s * 5, headY, headX + s * 7 + lag * 0.6, headY + 13 * k, 2.6, 1, HAIR);
    l.ball(headX, headY, 5.4, 6, SKIN);
    l.ball(headX - (side ? 2 : 0), headY - 4, 6.2, 3.6, HAIR);
    // Venda dourada com um olho aberto
    l.rect(headX - (side ? 1 : 5), headY - 1, side ? 7 : 11, 3, GOLD[2]!); l.line(headX - (side ? 1 : 5), headY - 1, headX + 5, headY - 1, GOLD[4]!);
    const ex = headX + (side ? 3 : 0); l.set(ex, headY, hex('#2a1849')); l.set(ex - 1, headY, VOID); l.set(ex + 1, headY, VOID);
    l.line(ex - 1, headY + 4, ex + 1, headY + 4, SKIN[0]!);
  });
  if (back) halo();
  if (!back) { staff(); sleeve(1, hx, hy); }
}
