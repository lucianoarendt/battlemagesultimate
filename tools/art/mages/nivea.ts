import { fist, wrist, type Dir, type Img, type Pose, type RGBA, type Ramp, along, arm, aura, cap, dress, face, fringe, hex, legs, part, ramp, rig, shaft } from './kit.ts';

const ROBE = ramp('#1f3a78', '#3562b0', '#5b93dc', '#9cc8f6');
const FUR = ramp('#8fa6cc', '#cfdcf2', '#f6faff', '#ffffff');
const SKIN = ramp('#8d8fb8', '#e0c8d4', '#fdeee9', '#ffffff');
const HAIR = ramp('#5f86c4', '#9cc4ee', '#d2ebfd', '#ffffff');
const ICE = ramp('#2f7ac0', '#6cc4ee', '#bdf0ff', '#ffffff');
const SILVER = ramp('#4a5878', '#8a9cc0', '#d2dcf0');
const EDGE = hex('#1c2c5a'), COLD: RGBA = hex('#8fe6ff');

function shard(l: Img, x: number, y: number, a: number, len: number, w: number, r: Ramp): void {
  const s = Math.sin(a), c = -Math.cos(a), at = (u: number, v: number): [number, number] => [x + s * v + c * u, y + c * v - s * u];
  l.poly([at(-w, 0), at(-w * 0.9, len * 0.6), at(0, len), at(0, 0)], r[2]!); l.poly([at(w, 0), at(w * 0.9, len * 0.6), at(0, len), at(0, 0)], r[1]!); l.hair(...at(0, len * 0.1), ...at(0, len * 0.9), r[3]!);
}
/** Floco de seis pontas. */
function flake(l: Img, x: number, y: number, r: number, a: number, c: RGBA): void {
  for (let i = 0; i < 6; i++) { const q = a + (i * Math.PI) / 3, dx = Math.cos(q), dy = Math.sin(q); l.hair(x, y, x + dx * r, y + dy * r, c); if (r > 3) for (const s of [-0.7, 0.7]) l.hair(x + dx * r * 0.55, y + dy * r * 0.55, x + dx * r * 0.55 + Math.cos(q + s) * r * 0.38, y + dy * r * 0.55 + Math.sin(q + s) * r * 0.38, c); }
}

export function drawNivea(dst: Img, dir: Dir, p: Pose): void {
  const r = rig(dir, p), { side, back, headX, headY, hx, hy, fx, fy, k } = r, drag = p.sway * 1.1 - (side ? p.lean * 0.7 : 0), hem = side ? 9.4 : 11.5, small = dst.s === 1;
  const staff = (): void => {
    let tip = { x: 0, y: 0, ang: 0 };
    part(dst, (l) => { tip = shaft(l, hx, hy, r.ang, (17) * r.len, Math.min(r.butt, Math.max(3, -hy)), SILVER); });
    const [cx, cy] = along(tip, 0, 7);
    aura(dst, cx, cy, 13, COLD, 0.3 + p.glow * 0.7);
    part(dst, (l) => { for (const [d, n] of [[-1.05, 6], [1.05, 6], [-0.5, 8], [0.5, 8], [0, 14 + p.glow * 3]] as const) { const [x, y] = along(tip, 0, 1); shard(l, x, y, tip.ang + d, n, 2.1, ICE); } }, EDGE);
    if (dst.s > 1 || p.glow > 0.6) part(dst, (l) => flake(l, cx, cy - 1, 6 + p.glow * 4, p.f * 0.2, [255, 255, 255, 176]), null);
  };
  const free = (): void => { if (p.bare === 'uma' || p.bare === 'duas') return; arm(dst, r, -1, fx, fy, ROBE, SKIN, 3); part(dst, (l) => l.ball(fx + 0.5, fy, 3, 2.2, FUR), EDGE); part(dst, (l) => l.ball(fx - 1.8, fy - 0.4, 1.8, 1.8, SKIN)); };
  // Tranças grossas, com floco na ponta
  const braid = (x: number, s: number): void => part(dst, (l) => {
    for (let i = 0; i < 5; i++) { const t = i / 4, bx = x + s * Math.sin(t * 2) * 2 + drag * t * t, y = headY + 6 + i * 3.6 * k; l.ball(bx, y, 2.7 - i * 0.2, 2.4, HAIR, i % 2 ? -0.14 : 0.06); }
    const ex = x + s * 1.8 + drag, ey = headY + 24 * k; l.lock(ex, ey - 1, ex + 1, ey + 1, ex + s, ey + 4, 1.8, HAIR, 0); l.disc(ex, ey - 1, 1.3, ROBE[1]!);
  }, EDGE);

  if (p.anim === 'select' && p.f > 3) bloom(dst, p);
  if (back && dir !== 'up') staff();
  if (side || back) free();
  legs(dst, r, p, FUR, ROBE);
  part(dst, (l) => dress(l, r, p, { ramp: ROBE, w0: 4.6, w1: hem, bottom: -3, curve: side ? 1.7 : 1.3 }), EDGE);
  part(dst, (l) => { // barra e fecho de pele
    const w = hem + p.flare * 0.8 + p.fall * 5;
    for (let x = -w; x <= w; x += 2.6) l.ball(x + p.sway - (side ? 1.5 : 0), -3 - Math.abs(x / w) ** 3 * 2.4 + Math.min(0, r.by) * 0.5, 2.1, 1.9, FUR);
    if (!back) for (let y = r.shY + 4; y < -4; y += 2.4) l.ball(r.cx * 1.3 + r.lx * (y / r.shY), y, 1.5, 1.5, FUR);
  }, EDGE);
  p.lap?.(dst);
  if (!side && !back) free();
  part(dst, (l) => { for (let i = -3; i <= 3; i++) l.ball(r.lx + i * 2.3, r.shY + 1.5 - Math.abs(i) * 0.2, 2.6, 2.3, FUR); }, EDGE);

  // Capuz felpudo de orelhinhas, cabelo claro escapando
  const ear = (s: number): void => part(dst, (l) => { const x = headX + s * (side ? 5 : r.diag ? 6.6 : 7.5) - (side ? 2 : r.cx * 0.4), y = headY - 10; l.limb(x, y + 2, x + s * 1.6 + drag * 0.2, y - 4, 3.4, 2.1, ROBE); l.limb(x, y + 1, x + s * 1.2 + drag * 0.2, y - 3, 1.5, 1, ramp('#c78fb4', '#f2b8cf', '#ffd9e4')); }, EDGE);
  aura(dst, headX, headY - 10, 12, COLD, 0.12 + p.glow * 0.5);
  ear(-1); ear(1);
  if (r.turned) part(dst, (l) => l.ball(headX - (side ? 3.4 : 1.8), headY, 10.6, 11.4, ROBE), EDGE);
  if (!back) face(dst, r, p, { skin: SKIN, eye: [hex('#1d2a66'), hex('#2a55b8'), hex('#4aa8f0'), hex('#c4f6ff')], brow: HAIR[0]!, blush: hex('#f5a3b8'), lashes: true, mouth: hex('#a04a5e'), soft: true, calm: true });
  part(dst, (l) => { if (!back) { fringe(l, r, HAIR, side ? [[-1, -3.2, 5.5, 2.8], [2.4, 1.4, small && !p.mad ? 0.2 : -1.2, 2.8], [6, 8.6, small && !p.mad ? -1.6 : -0.8, small && !p.mad ? 1.9 : 2.6]] : r.turned ? [[-6, -7.5, 6, 3], [-1, -3, 0, 3.4], [3, 3, -1.6, 3.2], [6, 9, -0.5, 2.6]] : [[-7, -9.5, 7, 2.8], [7, 9.5, 7, 2.8], [-4, -6.5, -0.5, 3.2], [4, 6.5, -0.5, 3.2], [-1.4, -2, -1.8, 2.8], [1.4, 2, -1.8, 2.8]], drag * 0.3); } }, EDGE);
  if (!back && !small && p.mad === 1) part(dst, (l) => { // a testa franzida aparece por cima da franja
    for (const [x, o] of side ? [[headX + 5.8, 1]] as const : r.turned ? [[headX + 0.5, 1], [headX + 7.7, -1]] as const : [[headX - 4.8, 1], [headX + 4.8, -1]] as const) l.limb(x - o * 3, headY - 3.7, x + o * 2.9, headY - 1, 0.5, 0.85, [EDGE, EDGE]);
  }, null);
  part(dst, (l) => cap(l, r, ROBE, { rx: 12, ry: 11.6, line: back ? 0 : -6, nape: false }), EDGE);
  if (!back) part(dst, (l) => { // aro de pele em volta do rosto
    if (side) { for (let i = 0; i <= 13; i++) { const a = Math.PI * (0.62 + (i / 13) * 1.06); l.ball(headX + 2.4 + Math.cos(a) * 8.6, headY + 0.2 + Math.sin(a) * 9.8, 2, 2, FUR); } return; }
    const cx = headX, n = 11;
    for (let i = 0; i <= n; i++) { const a = Math.PI * (1.08 + (i / n) * (r.turned ? 0.8 : 0.84)); l.ball(cx + Math.cos(a) * 11, headY + 0.5 + Math.sin(a) * 9.4, 2, 2, FUR); }
  }, EDGE);
  if (!back) part(dst, (l) => flake(l, headX + (side ? 5 : r.cx), headY - 9, dst.s > 1 ? 3.4 : 2, 0.52, hex('#ffffff')), dst.s > 1 ? ROBE[0]! : null);
  if (side) braid(headX - 2.6, -1);
  else if (back) { braid(headX - 5 + r.cx, -1); braid(headX + 5 + r.cx, 1); } else { braid(headX - (r.diag ? 7.6 : 9.5), -1); braid(headX + (r.diag ? 9 : 9.5), 1); }
  if (!p.bare && (!back || dir === 'up')) staff();
  if (p.bare === 'duas') return;
  const elbow = [(side ? 1.5 : r.diag ? 3.9 : 4.6) + r.lx, r.shY + 2.5] as const, [wx, wy] = wrist(hx, hy, elbow, 4.4); arm(dst, r, 1, wx - 1.3, wy, ROBE, SKIN, 3); part(dst, (l) => l.ball(wx, wy, 2.8, 2.5, FUR), EDGE); part(dst, (l) => { l.limb(...wrist(hx, hy, elbow, 2), hx, hy, 1.5, 1.4, SKIN, -0.05); fist(l, hx, hy, r.ang - Math.PI / 2, elbow, 2.3, SKIN); });
}

/** Seleção: uma flor de gelo abre atrás dela e a neve cai. */
function bloom(dst: Img, p: Pose): void {
  const t = Math.min(1, (p.f - 3) / 4);
  aura(dst, 0, -30, 34, COLD, 0.5 * t);
  part(dst, (l) => { for (let i = 0; i < 11; i++) { const a = -1.9 + i * 0.38; shard(l, Math.sin(a) * 6, -10, a, (28 + (i % 2) * 11) * t, 3.6, ICE); } }, EDGE);
  part(dst, (l) => { for (let i = 0; i < 9; i++) flake(l, ((i * 37) % 84) - 42, -76 + ((i * 29 + p.f * 6) % 78), 2.5 + (i % 3) * 1.3, p.f * 0.2 + i, [255, 255, 255, 208]); }, null);
}
