import { type Dir, INK, type Img, type Pose, type Rig, aura, bell, hex, mix, part, ramp, rig, shaft, tone } from './kit.ts';

const BONE = ramp('#8a7f78', '#c3b9ab', '#ece5d6', '#fffdf4');
const ROBE = ramp('#08080f', '#14141d', '#22222f', '#363648');
const ROOT = ramp('#33271f', '#5a4436', '#83654c', '#b08e6a');
const CANOE = ramp('#7d6c62', '#b0a094', '#d8cdc2', '#f2ece4');
const VINE = ramp('#17401f', '#2c7336', '#4fae4f', '#a4e07a');
const PETAL = ramp('#b8487a', '#f08ab4', '#ffd6e6'), GLOW = hex('#9dff8a');

/** Cipó que se enrola, com folhas dos dois lados. `grow` 0..1 diz quanto já cresceu. */
function vine(l: Img, x: number, y: number, ang: number, curl: number, len: number, grow: number, wave: number): [number, number] {
  const n = Math.round(len * grow * l.s), st = 1 / l.s;
  const leaves: [number, number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / l.s;
    l.disc(x, y, 0.95 - (0.5 * i) / Math.max(1, n), VINE[i % (3 * l.s) < l.s ? 2 : 1]!);
    if (i > l.s && i % (4 * l.s) === 0) leaves.push([x, y, ang + (leaves.length % 2 ? 1.1 : -1.1)]);
    ang += (curl + Math.sin(t * 0.7 + wave) * 0.05) * st; x += Math.cos(ang) * st; y += Math.sin(ang) * st;
  }
  for (const [a, b, d] of leaves) l.lock(a, b, a + Math.cos(d) * 2.4 + 0.5, b + Math.sin(d) * 2.4, a + Math.cos(d) * 4, b + Math.sin(d) * 4, 1.5, VINE, 0);
  return [x, y];
}
function flower(l: Img, x: number, y: number, r: number): void {
  for (let i = 0; i < 5; i++) { const a = i * 1.257 - 1.57; l.disc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72, PETAL[i % 5 < 2 ? 2 : 1]!); }
  l.disc(x, y, r * 0.55, hex('#ffe07a'));
}

/** A canoa clara de pontas curvas do sprite original. */
function canoe(l: Img, w: number, rock: number, lift: number): void {
  l.fill(-w, -18, w, 4, (x, y) => {
    const u = x / w, end = Math.max(0, Math.abs(u) - 0.68) / 0.32, r = rock * u;
    const top = -4 - end * end * (9 + (u > 0 ? lift : 0)) + r, bot = 1 - Math.pow(Math.abs(u), 2.6) * 6 - end * end * 4 + r;
    if (y < top || y > bot) return null;
    return y - top < 1 ? CANOE[3]! : Math.abs(y - (top + bot) / 2) < 0.35 ? CANOE[0]! : tone(CANOE, 0.72 - (y - top) / 11 - u * 0.12, x, y, 0);
  });
}

function skull(dst: Img, r: Rig, p: Pose, grow: number): void {
  const { side, back } = r, x = r.headX + (side ? 5 : 0), y = r.headY + (side ? 3 : 0), ph = p.ph, big = dst.s > 1, jaw = p.glow > 0.6 || p.anim === 'victory' ? 1.6 : p.anim === 'hurt' ? 1 : 0;
  // Cipós que saem por trás do crânio
  part(dst, (l) => { vine(l, x - 6, y - 5, -2.2, 0.16, 15, grow, ph); vine(l, x + (side ? -2 : 6), y - 6, -0.9, -0.17, 13, grow, ph + 1); if (back) vine(l, x, y + 4, 1.9, -0.1, 14, grow, ph + 2); }, VINE[0]!);
  if (!back) part(dst, (l) => { // mandíbula
    const jx = x + (side ? 2.5 : 0);
    l.fill(jx - 7, y + 4, jx + 7, y + 11 + jaw, (a, b) => { const v = (b - y - 4) / (6.4 + jaw), w = 6 * Math.sqrt(Math.max(0, 1 - v ** 3)); return Math.abs(a - jx) > w || v > 1 ? null : a - jx > w - 1.6 || v > 0.8 ? BONE[1]! : BONE[2]!; });
    l.fill(jx - 4.4, y + 6.4, jx + 4.4, y + 7.4 + jaw, (a, b) => (jaw && b > y + 7 && b < y + 6.6 + jaw ? INK : Math.abs(((a - jx + 20) % 2) - 1) < (big ? 0.2 : 0.5) ? BONE[0]! : BONE[3]!));
  });
  part(dst, (l) => {
    // Crânio redondo, com maçãs do rosto
    l.fill(x - 11, y - 11, x + 11, y + 7, (a, b) => {
      const u = (a - x) / 10.4, v = (b - y + 1) / (b < y - 1 ? 9.6 : 7.4), w = v > 0.45 ? 1 + (v - 0.45) * 0.2 : 1;
      if ((u / w) ** 2 + v * v > 1) return null;
      return ((u + 0.32) / 0.4) ** 2 + ((v + 0.58) / 0.26) ** 2 < 1 ? BONE[3]! : (u + 0.26) ** 2 + (v + 0.16) ** 2 > 1.05 ? BONE[1]! : BONE[2]!;
    });
    if (back) { l.hair(x - 2, y - 8, x + 1, y - 3, BONE[0]!); l.hair(x + 1, y - 3, x - 1, y, BONE[0]!); return; }
    const dark = hex('#15101c'), eyes: readonly [number, number][] = side ? [[x + 1, 3.2], [x + 7.4, 2]] : [[x - 4.4, 3.3], [x + 4.4, 3.3]];
    for (const [e, w] of eyes) {
      l.fill(e - w, y - 3, e + w, y + 4.4, (a, b) => { const u = (a - e) / w, v = (b - y - 0.6) / 3.5; return u * u + v * v > 1 ? null : v < -0.55 ? hex('#2c2434') : dark; });
      if (p.anim === 'death' && p.f > 2) continue;
      const blink = p.anim === 'idle' && p.f === 4;
      if (blink) l.hair(e - 1.2, y + 1, e + 1.2, y + 1, GLOW);
      else { l.disc(e, y + 0.8, big ? 1.5 : 1.2, mix(GLOW, dark, 0.45)); l.disc(e, y + 0.8, big ? 0.95 : 0.6, hex('#e8ffd8')); }
    }
    const nx = x + (side ? 5 : 0); l.poly([[nx, y + 2.6], [nx + 1.3, y + 5], [nx - 1.3, y + 5]], dark);
    l.hair(x - 5, y - 9, x - 3, y - 6.5, BONE[0]!); l.hair(x - 3, y - 6.5, x - 4.4, y - 4.6, BONE[0]!); // rachadura
  });
  if (!back) part(dst, (l) => {
    // Os que nascem por dentro: órbita, nariz e mandíbula
    vine(l, x + (side ? 0.4 : -5.6), y + 3.6, side ? 2.2 : 2.5, 0.13, 9, grow, ph);
    if (!side) vine(l, x + 5, y - 1, -0.7, 0.24, 9, grow, ph + 2);
    vine(l, x + (side ? 4 : 1.5), y + 8 + jaw, 1.3, -0.12, 8, grow, ph + 1);
  }, VINE[0]!);
  part(dst, (l) => { if (grow > 0.35) flower(l, x - 6.5, y - 8.5, 1.5 + grow * 0.7); if (grow > 0.9) { flower(l, x + 8.5, y - 5.5, 1.5); } }, PETAL[0]!);
}

export function drawRoberson(dst: Img, dir: Dir, p: Pose): void {
  const r = rig(dir, p, { lift: 3 }), { side, back, k, lx } = r, rowing = p.anim === 'walk', dash = p.anim === 'dash';
  const rock = (rowing ? Math.sin(p.ph) * 1.6 : p.sway * 0.4) + (dash ? -3 : 0), cw = side ? 22 : 19;
  const grow = p.anim === 'select' ? Math.min(1.35, 0.1 + p.f * 0.13) : 0.62 + Math.sin(p.ph) * 0.07 + p.glow * 0.55;
  if (p.fall > 0.75) { // canoa emborcada; a caveira rolou para fora, e a flor continua ali
    part(dst, (l) => { shaft(l, 18, -3, 1.45, 14, 16, ROOT, 2); });
    part(dst, (l) => l.fill(-cw, -13, cw, 0, (x, y) => { const u = x / cw, h = 12 * Math.sqrt(Math.max(0, 1 - u * u * 0.98)) + (Math.abs(u) > 0.8 ? 2 : 0) + (p.f === 5 ? 2 : 0); return y < -h ? null : Math.abs(((y + 60) % 4) - 2) < 0.4 ? CANOE[0]! : tone(CANOE, 0.7 + y / 40 - u * 0.3, x, y, 0); }));
    skull(dst, { ...r, side: false, back: false, headX: -20, headY: -9 }, p, 0.5);
    return;
  }
  const hx = r.hx + (side ? 3 : 1) + (rowing && side ? Math.sin(p.ph) * 4 : 0), hy = r.hy + (rowing ? Math.cos(p.ph) * 2 : 0), tilt = p.staff * 0.8 + (rowing && side ? -Math.sin(p.ph) * 0.22 : 0);
  const staff = (): void => {
    aura(dst, hx, hy - 14, 12, GLOW, p.glow);
    part(dst, (l) => {
      const tip = shaft(l, hx, hy, tilt, 13, Math.max(6, -hy - 3), ROOT, 3);
      l.limb(tip.x, tip.y, tip.x - 5, tip.y - 5, 1.6, 0.8, ROOT); l.limb(tip.x, tip.y, tip.x + 4, tip.y - 6, 1.6, 0.7, ROOT); l.limb(tip.x - 3, tip.y - 3, tip.x - 2, tip.y - 8, 1, 0.5, ROOT);
      const bx = hx - Math.sin(tilt) * (-hy - 3), y0 = hy + Math.cos(tilt) * (-hy - 3);
      for (const d of [-5, 0, 5]) l.limb(bx, y0 - 2, bx + d, y0 + 3, 1.6, 0.7, ROOT);
    });
    part(dst, (l) => { vine(l, hx + 1, hy + 4, -1.9, 0.12, 15, Math.min(1, grow), p.ph); }, VINE[0]!);
  };
  const hand = (x: number, y: number): void => part(dst, (l) => { l.ball(x, y, 2.3, 2, BONE); for (const d of [-1, 0.4, 1.6]) l.limb(x + d, y, x + d + 0.4, y + 2.4, 0.8, 0.6, BONE); });
  const free = (): void => {
    const s = back ? 1 : -1, ex = side ? 9 + lx : 13 * s, ey = r.fy;
    part(dst, (l) => l.limb((side ? 2 : 5 * s) + lx, r.shY + 3, ex, ey, 2.8, 3.9, ROBE, 0.12)); hand(ex + (side ? 2 : s), ey + 1);
  };

  part(dst, (l) => canoe(l, cw + (dash ? 3 : 0), rock, dash ? 5 : 1));
  if (dash || rowing) part(dst, (l) => { for (let i = 0; i < 5; i++) l.set(-cw - 2 - i * 2, -1 - ((i * 3 + p.f * 2) % 5), CANOE[3]!); }, null);
  if (back) { staff(); free(); }
  part(dst, (l) => {
    if (side) l.fill(-18, r.shY - 5, 14, -2, (x, y) => { // a corcunda passa por trás da cabeça
      const top = r.shY - 5, t = (y - top) / (-2 - top), hump = Math.sin(Math.min(1, 0.25 + t * 1.15) * Math.PI * 0.62), a = -2 - hump * 10 + lx * (1 - t) - p.flare * t + p.sway * t * 0.6, b = 8 - t + lx * (1 - t) + p.flare * 0.5 * t + p.sway * t * 0.6, u = (x - a) / (b - a);
      return u < 0 || u > 1 ? null : tone(ROBE, 0.85 - u * 0.7 - t * 0.25, x, y, 0);
    });
    else { bell(l, { x: 0, top: r.shY, bottom: -3, w0: 6, w1: 11 + p.flare, curve: 1.1, lean: lx, sway: p.sway * 0.6, ramp: ROBE, folds: 4, phase: p.sway, ragged: 1 }); l.ball(-6 + lx, r.shY + 2, 4.5, 4, ROBE); l.ball(6 + lx, r.shY + 2, 4.5, 4, ROBE); }
  });
  if (!back) { // peito aberto: costelas e o que cresce dentro
    const cx = (side ? 4 : 0) + lx, cy = r.shY + 8 * k, h = 6.5 * k;
    part(dst, (l) => {
      l.fill(cx - 5, cy - h, cx + 5, cy + h, (x, y) => (((x - cx) / 4.6) ** 2 + ((y - cy) / h) ** 2 > 1 ? null : hex('#0c0a12')));
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) l.lock(cx, cy - h * 0.55 + i * 3.2 * k, cx + s * 4, cy - h * 0.7 + i * 3.2 * k, cx + s * 3.6, cy + 0.6 + i * 2.6 * k - h * 0.3, 1, BONE, 0);
      l.line(cx, cy - h * 0.8, cx, cy + h * 0.6, BONE[1]!);
    }, null);
    part(dst, (l) => { vine(l, cx - 1, cy + h * 0.8, -1.2, 0.2, 10, Math.min(1, grow), p.ph + 1); vine(l, cx + 1.5, cy + h * 0.7, -2, -0.22, 8, Math.min(1, grow), p.ph + 3); }, null);
    if (!side) free();
  }
  if (p.anim === 'select' && p.f > 4) part(dst, (l) => { for (const [x, a, c] of [[-16, -1.9, 0.05], [-9, -1.4, -0.09], [10, -1.8, 0.09], [18, -1.3, -0.05]] as const) vine(l, x, 0, a, c, 34, Math.min(1, (p.f - 4) / 6), p.ph); }, VINE[0]!);
  skull(dst, r, p, grow);
  part(dst, (l) => l.fill(-13, -2.4, 13, 0.6, (x, y) => (Math.abs(((x + 40) % 6) - 3) < 0.4 ? CANOE[0]! : y < -1.4 ? CANOE[3]! : CANOE[1]!)), null);
  if (side) free();
  if (!back) staff();
  part(dst, (l) => l.limb((side ? 3 : 5) + lx, r.shY + 3, hx - 1.5, hy, 2.8, 3.9, ROBE, 0.12));
  hand(hx, hy);
}
