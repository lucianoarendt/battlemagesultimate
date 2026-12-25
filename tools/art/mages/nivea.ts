import { type Dir, type Img, type Pose, type Ramp, along, aura, bell, hex, part, ramp, shaft } from './kit.ts';

const ROBE = ramp('#1f3c5c', '#33638c', '#5b9cc4', '#8fd3ea', '#d3f3fb');
const FUR = ramp('#8fa9bd', '#c4d8e4', '#eaf4f8', '#ffffff');
const INNER = ramp('#131f38', '#1f3257', '#2e4a78');
const SKIN = ramp('#7f93b5', '#a9bcd6', '#d6e2f0', '#f4f8ff');
const ICE = ramp('#3f8fc0', '#79c8e8', '#b8ecfb', '#ffffff');
const HAIR = ramp('#8799b8', '#b9c8de', '#e2ebf6', '#ffffff');
const SILVER = ramp('#30384d', '#5a6680', '#98a6bf', '#d5deea');
const COLD = hex('#aef0ff');

function shard(l: Img, x: number, y: number, ang: number, len: number, w: number, r: Ramp): void {
  const s = Math.sin(ang), c = Math.cos(ang);
  const at = (a: number, b: number): [number, number] => [x + a * c + b * s, y + a * s - b * c];
  l.poly([at(-w, 0), at(-w * 0.8, len * 0.5), at(0, len), at(0, 0)], r[2]!);
  l.poly([at(0, 0), at(0, len), at(w * 0.8, len * 0.5), at(w, 0)], r[0]!);
  const [hx, hy] = at(-w * 0.3, len * 0.55); l.set(hx, hy, r[3]!); l.set(hx, hy - 1, r[3]!);
}

export function drawNivea(dst: Img, dir: Dir, p: Pose): void {
  const side = dir === 'side', back = dir === 'up', k = 1 - p.fall * 0.74, by = p.bob * 0.8, lx = p.lean * (side ? 0.9 : 0.3);
  const shY = -33 * k + by, headX = lx + (side ? 2 : 0) + p.fall * 5, headY = -40 * k + by + p.nod;
  const hx = (side ? 16 : 15) + p.reach * (side ? 1 : 0.5) + lx * 0.5 - p.fall * 3, hy = -23 * k + by - p.up;

  const staff = (): void => {
    let tip = { x: 0, y: 0, ang: 0 };
    part(dst, (l) => { tip = shaft(l, hx, Math.min(-2, hy), p.staff, 17, Math.max(3, Math.min(23, -hy)), SILVER); });
    const [cx, cy] = along(tip, 0, 7);
    aura(dst, cx, cy, 13, COLD, 0.25 + p.glow * 0.75);
    part(dst, (l) => { // lua crescente com o cristal solto no meio
      for (let a = -2.5; a < 0.95; a += 0.06) { const w = 1.9 * Math.sin(((a + 2.5) / 3.45) * Math.PI) + 0.4; const [x, y] = along(tip, Math.cos(a + 1.55) * 7, 7 + Math.sin(a + 1.55 + Math.PI) * -7 * -1); l.disc(x, y, w, SILVER[a < -1 ? 3 : 2]!); }
    });
    part(dst, (l) => shard(l, cx, cy + 5 + Math.sin(p.ph) * 0.8, tip.ang, 10 + p.glow * 3, 2.6, ICE), hex('#1b4a70'));
  };
  const sleeve = (s: number, ex: number, ey: number): void => {
    part(dst, (l) => { l.limb(s * (side ? 2 : 7) + lx, shY + 3, ex, ey, 3, 4.6, ROBE); l.limb(ex, ey + 3, ex - s, ey + 7 + Math.abs(p.sway), 3, 1.2, ROBE); l.limb(ex - 2, ey - 1, ex + 2, ey + 1, 2.4, 2.4, FUR); });
    part(dst, (l) => l.ball(ex + s * 1.5, ey - 1, 1.8, 1.8, SKIN));
  };
  const freeX = side ? -5 + lx : -14, freeY = -20 * k + by - p.free;

  if (back) staff();
  if (side || back) sleeve(-1, freeX, freeY);
  if (back) sleeve(1, hx, hy);
  // Tranças longas por trás quando de lado ou de costas
  const braid = (x: number, lag: number): void => part(dst, (l) => {
    for (let i = 0; i < 6; i++) l.ball(x + lag * (i / 5) ** 1.5 - (side ? i * 0.7 : 0), headY + 5 + i * 4 * k, 2.4 - i * 0.18, 2.4, HAIR, i % 2 ? -0.12 : 0.05);
    l.disc(x + lag - (side ? 4 : 0), headY + 5 + 23 * k, 1.4, ICE[1]!);
  });
  part(dst, (l) => {
    bell(l, { x: 0, top: shY, bottom: -1 + Math.min(0, by) * 0.4, w0: 7, w1: 15 + p.flare + p.fall * 4, curve: 1.8, lean: lx, sway: p.sway - (side ? 2 : 0), ramp: ROBE, folds: 5, phase: p.ph * 0.6 + p.sway, ragged: 0 });
  });
  part(dst, (l) => { // abertura escura e barra de pele
    if (!back) for (let y = shY + 6; y < -4; y++) { const t = (y - shY) / (-shY), w = 1 + t * 3; for (let x = -w; x <= w; x++) l.set((side ? 5 : 0) + lx * (1 - t) + p.sway * t * t + x, y, INNER[x < 0 ? 1 : 2]!); }
    const w = 15 + p.flare + p.fall * 4;
    for (let x = -w; x <= w; x += 2) l.ball(x + p.sway - (side ? 2 : 0), -2 - (Math.abs(x) / w) ** 3 * 2.5 + Math.sin(x + p.ph) * 0.6 + Math.min(0, by) * 0.4, 2, 2, FUR);
  }, null);
  if (side) braid(headX - 5, -p.lean * 0.8 + p.sway - 1); else if (back) braid(headX, p.sway * 1.5);
  if (!side && !back) sleeve(-1, freeX, freeY);
  part(dst, (l) => { for (let i = -3; i <= 3; i++) l.ball(headX * 0.6 + lx * 0.4 + i * 2.6, shY + 1 + Math.abs(i) * 0.7, 2.6, 2.4, FUR); }); // gola de pele

  // Capuz, rosto e coroa de gelo
  aura(dst, headX, headY - 9, 11, COLD, 0.2 + p.glow * 0.6);
  part(dst, (l) => { for (const [x, a, len] of [[-6, -0.55, 8], [6, 0.55, 8], [-3, -0.22, 11], [3, 0.22, 11], [0, 0, 14]] as const) shard(l, headX + x * (side ? 0.75 : 1) - (side ? 1 : 0), headY - 4, a, len + p.glow * 3, 2, ICE); }, hex('#1b4a70'));
  part(dst, (l) => {
    l.ball(headX, headY, 7.4, 7.6, ROBE);
    if (back) return;
    const fx = headX + (side ? 2.5 : 0);
    l.ball(fx, headY + 1, side ? 4.4 : 5.2, 5.6, INNER); l.ball(fx + (side ? 1 : 0), headY + 1.6, side ? 3.6 : 4.4, 4.8, SKIN);
    if (side) l.limb(fx - 1, headY - 3, fx + 3, headY - 2, 1.4, 1, HAIR);
    else { l.poly([[fx - 4, headY - 3], [fx + 4, headY - 3], [fx + 4, headY], [fx, headY - 2], [fx - 4, headY]], HAIR[2]!); }
    const blink = p.anim === 'idle' && p.f === 1;
    for (const x of side ? [3] : [-2, 2]) { l.set(fx + x, headY + 2, blink ? SKIN[1]! : hex('#1c5fa8')); if (!blink) l.set(fx + x, headY + 1, hex('#0e2a50')); }
    l.set(fx + (side ? 3 : 0), headY + 5, hex('#7a8fc0'));
  });
  if (!side && !back) { braid(headX - 7, p.sway * 1.4); braid(headX + 7, p.sway * 1.4); }
  if (!back) { staff(); sleeve(1, hx, hy); }
}
