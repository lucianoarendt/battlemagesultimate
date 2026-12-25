import { type Dir, INK, type Img, type Pose, aura, bell, hex, part, ramp, shaft, tone } from './kit.ts';

const HEAD = ramp('#7d7d82', '#a5a5a8', '#c9c9c9', '#dedede', '#f2f2f0');
const ROBE = ramp('#04040f', '#0c0c14', '#15151c', '#232330', '#35354a');
const FRONT = ramp('#14141d', '#20202b', '#2b2b3a', '#3a3a4d', '#4d4d64');
const ROOT = ramp('#33271f', '#4a3a31', '#614f46', '#83705f', '#a08a72');
const CANOE = ramp('#6d5f58', '#9a8a7f', '#c2b2a7', '#c9c9c9', '#e6e2dc');
const LEAF = hex('#4fae5f');

/** A canoa clara de pontas curvas do sprite original. `tip` levanta a proa. */
function canoe(l: Img, w: number, y: number, rock: number, lift: number): void {
  for (let x = -w; x <= w; x++) {
    const u = x / w, end = Math.max(0, Math.abs(u) - 0.72) / 0.28;
    const top = y - 4 - end * end * (9 + (u > 0 ? lift : 0)) + rock * u;
    const bot = y + 1 - Math.pow(Math.abs(u), 2.6) * 6 - end * end * 4 + rock * u;
    for (let yy = Math.round(top); yy <= bot; yy++) {
      const plank = (Math.floor((x + 60) / 5) + Math.floor((yy + 60) / 3)) % 3 === 0;
      l.set(x, yy, plank ? CANOE[1]! : tone(CANOE, 0.85 - (yy - top) / 9 - u * 0.1, x, yy));
    }
  }
}

export function drawRoberson(dst: Img, dir: Dir, p: Pose): void {
  const side = dir === 'side', back = dir === 'up';
  const rowing = p.anim === 'walk', dash = p.anim === 'dash';
  const fall = p.fall, k = 1 - fall * 0.7;
  const rock = (rowing ? Math.sin(p.ph) * 1.6 : p.sway * 0.4) + (dash ? -3 : 0);
  const by = p.bob * 0.7 - 4, lx = p.lean * (side ? 0.9 : 0.3);
  const cw = side ? 22 : 19;

  if (fall > 0.75) { // canoa emborcada por cima; barba e cajado de fora
    part(dst, (l) => { shaft(l, 18, -3, 1.45, 14, 16, ROOT, 2); });
    part(dst, (l) => l.ball(-19, -4, 5, 4, HEAD));
    part(dst, (l) => { l.limb(-22, -2, -26, 0, 1.3, 0.6, HEAD); l.limb(-19, -1, -20, 1, 1.2, 0.6, HEAD); });
    part(dst, (l) => {
      for (let x = -cw; x <= cw; x++) { const u = x / cw, h = 12 * Math.sqrt(1 - u * u * 0.98) + (Math.abs(u) > 0.8 ? 2 : 0); for (let y = -h; y <= 0; y++) l.set(x, y - (p.f === 5 ? 2 : 0), (Math.round(y) + 60) % 4 === 0 ? CANOE[1]! : tone(CANOE, 0.75 + y / 40 - u * 0.3, x, Math.round(y))); }
    });
    return;
  }

  const hx = (side ? 21 : 14) + p.reach * 0.7 + (rowing && side ? Math.sin(p.ph) * 5 : 0), hy = -19 * k + by - p.up * 0.9 + (rowing ? Math.cos(p.ph) * 2 : 0);
  const staff = p.staff * 0.8 + (rowing && side ? -Math.sin(p.ph) * 0.22 : 0);
  const drawStaff = (): void => {
    aura(dst, hx, hy - 13, 12, hex('#7dff9a'), p.glow);
    part(dst, (l) => {
      const tip = shaft(l, hx, hy, staff, 11, Math.max(6, -hy - 3), ROOT, 3);
      l.limb(tip.x, tip.y, tip.x - 4, tip.y - 4, 1.4, 0.8, ROOT); l.limb(tip.x, tip.y, tip.x + 3, tip.y - 5, 1.4, 0.7, ROOT);
      // base em garras
      const fx = hx - Math.sin(staff) * (-hy - 3), fy = hy + Math.cos(staff) * (-hy - 3);
      for (const d of [-5, 0, 5]) l.limb(fx, fy - 2, fx + d, fy + 3, 1.5, 0.7, ROOT);
      if (p.glow > 0.4) { l.disc(tip.x - 5, tip.y - 5, 1.4, LEAF); l.disc(tip.x + 4, tip.y - 6, 1.4, hex('#5fc77b')); }
    });
  };
  const hand = (x: number, y: number): void => part(dst, (l) => l.ball(x, y, 2.8, 2.2, HEAD));

  // A canoa: proa atrás do corpo, borda na frente
  part(dst, (l) => canoe(l, cw + (dash ? 3 : 0), 0, rock, dash ? 5 : 1));
  if (dash || rowing) part(dst, (l) => { for (let i = 0; i < 5; i++) l.set(-cw - 2 - i * 2, -1 - ((i * 3 + p.f * 2) % 5), CANOE[3]!); }, null);
  if (back) drawStaff();

  const freeArm = (): void => {
    const s = back ? 1 : -1, x0 = side ? 2 : 8 * s, ex = side ? 9 + lx : 15 * s, ey = -14 * k + by - p.free;
    part(dst, (l) => l.limb(x0 + lx, -27 * k + by, ex, ey - 2, 4, 4.2, ROBE, 0.1));
    hand(ex + (side ? 3 : 1 * s), ey);
  };
  if (!side) { if (back) freeArm(); }
  // Corpo: sino; de lado, a corcunda passa por trás e por cima
  part(dst, (l) => {
    if (side) {
      const top = -31 * k + by;
      for (let y = Math.round(top); y <= -3 + by * 0.2; y++) {
        const t = (y - top) / (-3 - top), hump = Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62);
        const xl = -3 - hump * 10 + lx * (1 - t) - p.flare * t + p.sway * t * 0.6, xr = 8 - t * 3 + lx * (1 - t) * 1.3 + p.flare * 0.5 * t + p.sway * t * 0.6;
        for (let x = Math.round(xl); x <= xr; x++) { const u = (x - xl) / (xr - xl); l.set(x, y, tone(ROBE, 0.82 - u * 0.75 - t * 0.25 + Math.sin(u * 7 + p.sway) * 0.1 * t, x, y)); }
      }
    } else bell(l, { x: 0, top: -32 * k + by, bottom: -4, w0: 7, w1: 11 + p.flare, curve: 1.3, lean: lx, sway: p.sway * 0.6, ramp: back ? ROBE : FRONT, folds: 4, phase: p.sway + p.ph * 0.3, ragged: 1, light: back ? 0.1 : 0 });
    if (!side && !back) { l.line(lx, -20 * k + by, 0, -6, FRONT[0]!); }
  });
  if (!side && !back) freeArm();

  // Cabeça grande e quadrada, careca, com a barba pendente
  const hx0 = lx * 1.5 + (side ? 8 : 0) + fall * 6, hy0 = (side ? -35 : -40) * k + by + p.nod + fall * 3;
  const beard = p.sway * 0.9 + (dash ? -4 : 0) + (rowing ? Math.sin(p.ph + 0.8) * 1.2 : 0);
  part(dst, (l) => {
    const w = side ? 9 : 8.5, h = 9;
    for (let y = -h; y <= h; y++) for (let x = Math.round(-w); x <= w; x++) {
      const u = x / (w + 0.4), v = y / (h + 0.4);
      if (u ** 6 + v ** 6 > 1 || (side && x > 5 && y < -6)) continue;
      const l0 = 0.62 - u * 0.22 - v * 0.3 + (y < -5 ? 0.1 : 0);
      l.set(hx0 + x, hy0 + y, tone(HEAD, l0, x, y, 0.35));
    }
    if (back) { l.line(hx0 - 5, hy0 + 6, hx0 + 5, hy0 + 6, HEAD[1]!); return; }
    // Fios da barba, em segmentos que atrasam em relação ao corpo
    const strands: [number, number][] = side ? [[4, 9], [8, 7]] : [[-6, 9], [6, 9], [-2, 4], [2, 5]];
    for (const [sx, len] of strands) for (let i = 0; i < len; i++) {
      const o = beard * (i / len) ** 1.4 + (side && sx > 5 ? i * 0.3 : 0);
      l.rect(hx0 + sx + o - 0.5, hy0 + h - 1 + i, i > len - 3 ? 1 : 2, 1, i % 3 === 2 ? HEAD[1]! : HEAD[2]!);
    }
    const blink = p.anim === 'idle' && p.f === 2, eyes = side ? [4] : [-4, 4];
    for (const e of eyes) {
      if (blink) { l.line(hx0 + e, hy0, hx0 + e + 1, hy0, HEAD[0]!); continue; }
      l.rect(hx0 + e - (e < 0 ? 1 : 0), hy0 - 1, 2, 2, p.glow > 0.7 ? LEAF : hex('#55555c'));
      l.line(hx0 + e - 2, hy0 - 3, hx0 + e + 2, hy0 - 3 + (p.anim === 'hurt' ? -1 : 0), HEAD[1]!);
    }
    l.line(hx0 + (side ? 3 : -5), hy0 + 5, hx0 + (side ? 8 : 5), hy0 + 5, HEAD[1]!); // bigode
    if (p.anim === 'victory' && !side) l.line(hx0 - 2, hy0 + 7, hx0 + 2, hy0 + 7, INK);
  });
  // Borda da canoa na frente dos pés
  part(dst, (l) => { for (let x = -12; x <= 12; x++) for (let y = 0; y < 3; y++) l.set(x, -2 + y + (rock * x) / cw, (x + 40) % 5 === 0 ? CANOE[1]! : CANOE[3 - y]!); }, null);
  if (side) freeArm();
  if (!back) { drawStaff(); }
  part(dst, (l) => l.limb((side ? 3 : 8) + lx, -26 * k + by, hx - 2, hy - 1, 4, 4, ROBE, 0.12));
  hand(hx, hy);
}
