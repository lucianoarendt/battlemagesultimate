import { type Dir, INK, type Img, type Pose, along, aura, bell, hex, part, ramp, shaft } from './kit.ts';

const DRESS = ramp('#2a0d0c', '#4a1712', '#7a2417', '#a8371c', '#d2542a');
const PLATE = ramp('#3d2412', '#6b421d', '#a56a2a', '#d99b45', '#ffd27d');
const SKIN = ramp('#5a2e1e', '#7d4530', '#a86244', '#c98560');
const IRON = ramp('#17131a', '#2c2630', '#4a4350', '#746b7a');
const FIRE = [hex('#b3261a'), hex('#e8622c'), hex('#ff9a3d'), hex('#ffd76b'), hex('#fff4c4')];

/** Línguas de fogo que sobem e dançam com a fase. */
function flame(l: Img, x: number, y: number, w: number, h: number, ph: number, drift = 0): void {
  for (let j = 0; j < h; j++) {
    const t = j / h, ww = w * Math.pow(1 - t, 0.75) * (0.8 + 0.25 * Math.sin(ph * 2 + j * 0.9));
    const cx = x + Math.sin(ph + j * 0.55) * 1.8 * t + drift * t * t;
    for (let i = Math.round(-ww); i <= ww; i++) {
      const c = (1 - Math.abs(i) / (ww + 1)) * (1.15 - t);
      l.set(cx + i, y - j, FIRE[Math.max(0, Math.min(4, Math.floor(c * 5)))]!);
    }
  }
}

export function drawIgnara(dst: Img, dir: Dir, p: Pose): void {
  const side = dir === 'side', back = dir === 'up', k = 1 - p.fall * 0.75, by = p.bob, lx = p.lean * (side ? 1 : 0.3);
  const shY = -33 * k + by, headX = lx + (side ? 2 : 0) + p.fall * 7, headY = -40 * k + by + p.nod;
  const hx = (side ? 15 : 14) + p.reach * (side ? 1 : 0.5) + lx * 0.5 - p.fall * 3, hy = -22 * k + by - p.up;
  const life = 1 - p.fall * 0.85;

  const hammer = (): void => {
    let tip = { x: 0, y: 0, ang: 0 };
    part(dst, (l) => { tip = shaft(l, hx, Math.min(-2, hy), p.staff, 17, Math.max(3, Math.min(20, -hy)), IRON); });
    const [cx, cy] = along(tip, 0, 5);
    aura(dst, cx, cy, 14, FIRE[2]!, 0.35 * life + p.glow * 0.7);
    part(dst, (l) => flame(l, cx, cy - 1, 3.4 + p.glow, (9 + p.glow * 7) * life + 1, p.ph + p.f), hex('#5a1208'));
    part(dst, (l) => { // braseiro em garra
      for (const s of [-1, 1]) { const [ax, ay] = along(tip, s * 5, 6), [bx, by2] = along(tip, 0, 0); l.limb(bx, by2, ax, ay, 1.6, 1, PLATE); }
      const [bx, b2] = along(tip, 0, 1); l.ball(bx, b2, 3.5, 2.2, PLATE);
    });
  };
  const arm = (s: number, ex: number, ey: number): void => {
    part(dst, (l) => l.limb(s * (side ? 2 : 7) + lx, shY + 3, ex, ey, 2.4, 2.2, SKIN));
    part(dst, (l) => l.limb((s * (side ? 2 : 7) + lx + ex) / 2, (shY + 3 + ey) / 2, ex, ey, 2.7, 3.1, PLATE)); // braçadeira
    part(dst, (l) => l.ball(ex, ey, 2, 2, SKIN));
  };
  const freeX = side ? -6 + lx - p.free * 0.3 : -14, freeY = -20 * k + by - p.free;

  if (back) hammer();
  if (side || back) arm(-1, freeX, freeY);
  if (back) arm(1, hx, hy);
  // Pernas: vestido curto e fendido deixa as botas à mostra
  if (p.fall < 0.6) for (const s of [-1, 1]) part(dst, (l) => {
    const st = s * p.foot, fx = side ? st * 6 : s * 4, lift = st > 0.2 ? 2.5 : 0;
    l.limb(s * 2.5, -13 + by, fx, -3 - lift, 2.8, 2.6, IRON); l.ball(fx + (side ? 1.5 : 0), -1.5 - lift, 3.6, 2, PLATE);
  });
  part(dst, (l) => bell(l, { x: 0, top: -21 * k + by, bottom: (-7 + p.fall * 6) + by * 0.5, w0: 6, w1: 12 + p.flare + p.fall * 5, sway: p.sway * 1.2 - (side ? 1.5 : 0), lean: lx * 0.5, ramp: DRESS, folds: 5, phase: p.ph + p.sway, ragged: 5 }));
  part(dst, (l) => {
    bell(l, { x: 0, top: shY, bottom: -19 * k + by, w0: 7, w1: 5.5, curve: 1, lean: lx, ramp: DRESS, folds: 2 });
    l.limb(-6 + lx * 0.7, -19 * k + by, 6 + lx * 0.7, -19 * k + by, 1.6, 1.6, PLATE); // cinto
    if (!back) { l.ball(lx * 0.9 + (side ? 2 : 0), shY + 6, side ? 3 : 4.2, 3.6, PLATE); l.disc(lx * 0.9 + (side ? 3 : 0), shY + 6, 1.2, FIRE[p.glow > 0.4 ? 4 : 2]!); }
  });
  if (!side) for (const s of [-1, 1]) part(dst, (l) => l.ball(s * 8 + lx, shY + 2, 4.4, 3.6, PLATE)); else part(dst, (l) => l.ball(lx, shY + 2, 4.6, 3.8, PLATE));
  if (!side && !back) arm(-1, freeX, freeY);
  if (p.free > 6) { aura(dst, freeX, freeY - 4, 9, FIRE[2]!, 1); part(dst, (l) => flame(l, freeX, freeY - 2, 2.6, 8, p.ph + p.f * 1.3), hex('#5a1208')); }

  // Cabelo de fogo atrás, rosto na frente
  aura(dst, headX, headY - 8, 16, FIRE[1]!, 0.55 * life);
  part(dst, (l) => {
    const drift = -(side ? p.lean * 1.6 + 3 : p.sway) , h = (17 + p.glow * 6) * life + 2;
    for (const [x, hh, o] of [[-5, 0.7, 1], [5, 0.7, 2.4], [0, 1, 0]] as const) flame(l, headX + x * (side ? 0.6 : 1) - (side ? 2 : 0), headY + 1, 4, h * hh, p.ph + o, drift);
  }, hex('#5a1208'));
  part(dst, (l) => {
    if (back) { l.ball(headX, headY, 6, 6.4, FIRE.slice(0, 2)); flame(l, headX - 3, headY + 5, 3, 12 * life + 1, p.ph); flame(l, headX + 3, headY + 5, 3, 12 * life + 1, p.ph + 2); flame(l, headX, headY + 7, 4, 15 * life + 1, p.ph + 1); return; }
    l.ball(headX, headY, 5.6, 6.2, SKIN);
    const e = side ? [3] : [-3, 2];
    for (const x of e) { l.set(headX + x, headY, FIRE[4]!); l.set(headX + x, headY + 1, FIRE[2]!); if (!side) l.set(headX + x + 1, headY, INK); }
    l.line(headX - (side ? 0 : 5), headY - 4, headX + 5, headY - 4, PLATE[3]!); l.set(headX + (side ? 4 : 0), headY - 5, PLATE[4]!); // diadema
    l.line(headX + (side ? 2 : -1), headY + 4, headX + (side ? 4 : 1), headY + 4, SKIN[0]!);
  });
  part(dst, (l) => { if (!back) for (const s of side ? [-1] : [-1, 1]) flame(l, headX + s * 5 - (side ? 1 : 0), headY + 2, 1.8, 8 * life + 1, p.ph + s, 0); }, null);
  if (!back) { hammer(); arm(1, hx, hy); }
}
