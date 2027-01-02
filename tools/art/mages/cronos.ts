import { type Dir, type Img, type Pose, along, arm, aura, cap, cheek, dress, face, fringe, hex, legs, part, ramp, rig, shaft } from './kit.ts';

const ROBE = ramp('#26164a', '#432874', '#6844a8', '#9a74dc');
const UNDER = ramp('#120d26', '#221a42', '#382c66');
const GOLD = ramp('#7a5716', '#bd8c2c', '#f0c552', '#fff3b0');
const SKIN = ramp('#7a5a80', '#d6b0c4', '#f6dfe4', '#ffffff');
const HAIR = ramp('#19123a', '#2e2360', '#4b3a94', '#a08cf0');
const EDGE = hex('#0e0a20'), VOID = hex('#d59bff');

/** Mostrador que gira atrás da cabeça: a silhueta dela. */
function clock(l: Img, x: number, y: number, r: number, ph: number, sx: number): void {
  const at = (a: number, d: number): [number, number] => [x + Math.sin(a) * d * sx, y - Math.cos(a) * d], st = 0.05 / l.s;
  for (let a = 0; a < Math.PI * 2; a += st) { l.disc(...at(a, r), 0.85, GOLD[Math.sin(a - 0.6) < 0 ? 3 : 2]!); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; l.line(...at(a, r - (i % 3 ? 2 : 3.4)), ...at(a, r + (i % 3 ? 1 : 3)), GOLD[i % 3 ? 2 : 3]!); }
  l.line(x, y, ...at(ph, r - 3), GOLD[3]!); l.line(x, y, ...at(ph / 3 + 1, r - 6), GOLD[2]!, 2);
}

export function drawCronos(dst: Img, dir: Dir, p: Pose): void {
  // Quase flutua: só a ponta dos sapatos toca o chão
  const r = rig(dir, p, { lift: 1.6 + Math.sin(p.ph) * 0.9 }), { side, back, headX, headY, hx, hy, fx, fy, k } = r, drag = p.sway * 1.2 - (side ? 2 + p.lean * 0.6 : 0);
  const halo = (): void => {
    const big = p.anim === 'select' ? Math.min(1, Math.max(0, p.f - 2) / 5) : 0, y = headY - 2 + p.fall * 4, R = 16 + p.glow * 2.5 + big * 14;
    aura(dst, headX, y, R + 5, VOID, 0.3 + p.glow * 0.5);
    part(dst, (l) => clock(l, headX - (side ? 4 : r.cx), y, R, p.ph * (p.anim === 'ult' ? 3 : p.anim === 'select' ? 4 : 1), side ? 0.45 : r.diag ? 0.8 : 1), hex('#3a2608'));
  };
  const staff = (): void => {
    if (p.bare) return;
    let tip = { x: 0, y: 0, ang: 0 };
    part(dst, (l) => { tip = shaft(l, hx, hy, r.ang, (14) * r.len, Math.min(r.butt, Math.max(3, Math.min(16, -hy - 1))), GOLD); });
    const [cx, cy] = along(tip, 0, 7);
    aura(dst, cx, cy, 12, VOID, 0.15 + p.glow * 0.85);
    part(dst, (l) => { l.ring(...along(tip, 0, 2), 3.2, 1.4, GOLD[3]!); l.poly([along(tip, -3.5, 6), along(tip, 0, 17), along(tip, 3.5, 6), along(tip, 0, 4)], (x) => GOLD[x < cx ? 3 : 1]!); });
  };
  const sleeve = (s: number, x: number, y: number): void => { if (s < 0 && p.bare === 'uma') return; part(dst, (l) => { l.poly([[x - 3, y - 1], [x + 3, y - 1], [x - s * 1.5 + p.sway, Math.min(0, y + 8)]], ROBE[1]!); }, EDGE); arm(dst, r, s, x, y, ROBE, SKIN, 3.6, GOLD[2], s > 0 && !p.bare ? r.ang : undefined); };

  if (!back) halo();
  if (back && dir !== 'up') staff();
  // Cabelo comprido atrás, com pontas viradas
  if (!back) part(dst, (l) => { for (const [a, b, y] of side ? [[-4, -9, 20], [-1, -5, 21]] as const : [[-6, -13, 19], [-3, -8, 22], [3, 8, 22], [6, 13, 19]] as const) l.lock(headX + a, headY - 2, headX + b * 1.2, headY + 9 * k, headX + b + drag, headY + y * k, 4.6, HAIR, 0.2); }, EDGE);
  if (side || back) sleeve(-1, fx, fy);
  legs(dst, r, p, UNDER, GOLD);
  part(dst, (l) => dress(l, r, p, { ramp: UNDER, w0: 4, w1: 9.5, bottom: -5, ragged: 5 }));
  part(dst, (l) => {
    dress(l, r, p, { ramp: ROBE, w0: 4.6, w1: 10, bottom: -8, curve: 1.5, ragged: 3, hem: GOLD[2]! });
    if (!back) { const x = r.cx + r.lx; l.disc(x, r.shY + 5, 1.8, GOLD[2]!); l.disc(x, r.shY + 5, 0.8, VOID); }
    l.line(-4 + r.lx * 0.6, r.hipY, 4 + r.lx * 0.6, r.hipY, GOLD[2]!);
  });
  p.lap?.(dst);
  if (!side && !back) sleeve(-1, fx, fy);

  if (!back) face(dst, r, p, { skin: SKIN, eye: [hex('#1a1038'), hex('#5a2ca8'), hex('#a868f0'), hex('#ffd98a')], brow: HAIR[1]!, blush: hex('#e59ac0'), lashes: true, pupil: 'star', wide: 0.95, rest: 'smile' });
  cheek(dst, r, SKIN, EDGE);
  part(dst, (l) => {
    cap(l, r, HAIR, { line: back ? 0 : -4 });
    if (back) { for (const [a, y] of [[-8, 18], [-4, 21], [0, 22], [4, 21], [8, 18]] as const) if (!r.diag || a < 7) l.lock(headX + a, headY, headX + a * 1.4, headY + 9 * k, headX + a * 1.1 + drag, headY + y * k, 4.4, HAIR, 0.15); return; }
    // Franja reta de princesa, mechas longas ao lado do rosto
    fringe(l, r, HAIR, r.turned ? [[-6, -8, 13, 3], [-3, -4.5, -0.6, 3.2], [0, -0.5, -1, 3.2], [3, 3.6, -1, 3.2], [6, 8.6, -0.6, 2.8]] : [[-8, -10.5, 13, 2.8], [8, 10.5, 13, 2.8], [-5.5, -7, -0.6, 3], [5.5, 7, -0.6, 3], [-3, -3.6, -1.2, 3], [3, 3.6, -1.2, 3], [0, 0, -1.4, 3]], drag * 0.3);
  }, EDGE);
  part(dst, (l) => { // laço com lua dourada
    const x = headX + { down: 7, front: 7.5, side: 1, rear: -2, up: -7 }[dir], y = headY - 8.5;
    for (const s of [-1, 1]) l.lock(x, y, x + s * 4, y - 4, x + s * 6, y + 1, 2.6, ROBE, 0.3);
    l.disc(x, y, 2, GOLD[2]!); l.disc(x + 0.8, y - 0.4, 1.2, GOLD[0]!);
  }, EDGE);
  if (back) halo();
  if (p.anim === 'select' && p.f > 3) part(dst, (l) => { for (let i = 0; i < 12; i++) { const a = i * 0.52 - p.f * 0.35, d = 30 + (i % 3) * 5, x = Math.cos(a) * d, y = -34 + Math.sin(a) * d * 0.8; l.hair(x - 2, y, x + 2, y, GOLD[3]!); l.hair(x, y - 2, x, y + 2, GOLD[3]!); } }, null);
  if (!back || dir === 'up') staff();
  sleeve(1, hx - 1.3, hy);
}
