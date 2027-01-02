import { BONE, GLOW, barge, wreck } from './barge.ts';
import { fist, wrist, type Dir, INK, type Img, type Pose, type Rig, aura, bell, cape, grimRig, hex, part, ramp, shaft } from './kit.ts';

const ROBE = ramp('#050509', '#0f0f16', '#1c1c27', '#323242');
const ROOT = ramp('#1f1612', '#43321f', '#6b5138', '#a08058');
const VINE = ramp('#0c2a14', '#1d5228', '#37843a', '#86cf5e');
const BLOOM = ramp('#2a0a26', '#5c1748', '#93306c');

/** Cipó grosso com espinhos. `grow` 0..1 diz quanto já cresceu. */
function vine(l: Img, x: number, y: number, ang: number, curl: number, len: number, grow: number, wave: number, w = 1.35): void {
  const n = Math.round(len * grow * l.s), st = 1 / l.s, thorns: [number, number, number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / l.s, k = w * (1 - (0.75 * i) / Math.max(1, n));
    l.disc(x, y, k, VINE[1]!); l.disc(x - k * 0.3, y - k * 0.3, k * 0.5, VINE[2]!);
    if (i > l.s && i % (3 * l.s) === 0) thorns.push([x, y, ang + (thorns.length % 2 ? 1.5 : -1.5), k]);
    ang += (curl + Math.sin(t * 0.7 + wave) * 0.06) * st; x += Math.cos(ang) * st; y += Math.sin(ang) * st;
  }
  for (const [a, b, d, k] of thorns) l.limb(a, b, a + Math.cos(d) * (k + 1.8), b + Math.sin(d) * (k + 1.8), 0.7, 0.15, VINE, 0.45);
}

/** Caveira de predador: testa baixa, órbitas fundas em ângulo, dentes à mostra e uma coroa de galhos. */
function skull(dst: Img, r: Rig, p: Pose, grow: number): void {
  const { side, back } = r, x = r.headX + (side ? 2 : 0), tu = r.turned && !side, y = r.headY + (side ? 1 : 0), big = dst.s > 1, dead = p.anim === 'death' && p.f > 2, jaw = p.glow > 0.6 || p.anim === 'victory' ? 3 : p.anim === 'hurt' ? 2 : p.anim === 'idle' && p.f > 3 ? 0.6 : 0;
  part(dst, (l) => { for (const s of [-1, 1]) { const b = side ? -3 : 0; l.limb(x + b + s * 4, y - 6, x + b + s * 8, y - 12, 1.7, 1.2, ROOT); l.limb(x + b + s * 8, y - 12, x + b + s * 7, y - 19, 1.2, 0.3, ROOT, 0.1); l.limb(x + b + s * 8, y - 12, x + b + s * 13, y - 15, 1, 0.25, ROOT); l.limb(x + b + s * 5.5, y - 9, x + b + s * 2.5, y - 14.5, 1, 0.25, ROOT, 0.1); } });
  part(dst, (l) => { vine(l, x - 6, y - 3, -2.6, 0.2, 13, grow, p.ph); vine(l, x + (side ? -3 : 6), y - 3, -0.5, -0.2, 12, grow, p.ph + 1); if (back) vine(l, x, y + 3, 1.9, -0.12, 15, grow, p.ph + 2); }, VINE[0]!);
  if (!back) part(dst, (l) => { // mandíbula pesada
    const jx = x + (side ? 2.4 : tu ? 1.4 : 0);
    l.fill(jx - 7, y + 4, jx + 7, y + 13 + jaw, (a, b) => { const v = (b - y - 4) / (7.2 + jaw), w = v < 0.55 ? 6.2 : 6.2 - (v - 0.55) * 7; return v > 1 || Math.abs(a - jx) > w ? null : a - jx > w - 2 || v > 0.82 ? BONE[0]! : BONE[1]!; });
    l.fill(jx - 4.6, y + 5, jx + 4.6, y + 9 + jaw, (a, b) => { const t = b - y - 5, gap = Math.abs((((a - jx) / 1.6 + 20) % 1) - 0.5) > (big ? 0.36 : 0.3), low = t > 1.8 + jaw; return gap || (!low && t > 1.8) ? INK : BONE[low ? 2 : 3]!; });
  });
  part(dst, (l) => {
    l.fill(x - 10, y - 9, x + 10, y + 6, (a, b) => {
      const u = (a - x) / 8.6, v = (b - y + 1) / (b < y - 1 ? 8 : 6.8), w = v < 0.1 ? 1 : v < 0.55 ? 1.06 : 0.86; // maçãs saltadas
      if ((u / w) ** 2 + (v > 0.55 ? (v - 0.1) ** 2 : v * v) > 1) return null;
      return u > 0.48 || v > 0.72 ? BONE[0]! : u > 0.12 ? BONE[1]! : (u + 0.4) ** 2 + (v + 0.55) ** 2 < 0.1 ? BONE[3]! : BONE[2]!;
    });
    if (back) { const q = x + r.cx; l.hair(q - 2, y - 7, q + 1, y - 2, INK); l.hair(q + 1, y - 2, q - 1, y + 2, INK); return; }
    const eyes: readonly [number, number, number][] = side ? [[x + 4.4, 1, 1]] : tu ? [[x - 1.6, -1, 1], [x + 5.6, 1, 0.78]] : [[x - 3.8, -1, 1], [x + 3.8, 1, 1]];
    for (const [e, o, k] of eyes) {
      l.poly([[e - o * 2.9 * k, y + 0.4], [e + o * 3.2 * k, y - 2.8], [e + o * 3.4 * k, y + 1.4], [e + o * 0.6 * k, y + 3.8], [e - o * 2.3 * k, y + 2.8]], INK);
      l.line(e - o * 3 * k, y - 0.6, e + o * 3.5 * k, y - 3.8, BONE[side || o < 0 ? 3 : 1]!); // arco da testa franzido
      if (dead) continue;
      const lit = p.anim === 'enter' && p.f === 5 ? 0.45 : 1; l.disc(e, y + 0.9, (big ? 1.7 : 1.3) * lit, [125, 255, 138, 110]); l.disc(e, y + 0.9, (big ? 1 : 0.6) * lit, GLOW); l.disc(e, y + 0.9, 0.45 * lit, hex('#f2ffe8'));
      if (p.glow > 0.25) for (let i = 0; i < 6; i++) l.set(e + o * (1.6 + i * 0.9), y + 0.2 - i * 0.6, [125, 255, 138, 180 - i * 28]);
    }
    const nx = x + (side ? 7.6 : tu ? 2.3 : 0); l.poly([[nx, y + 1.8], [nx + 1.4, y + 4.8], [nx, y + 4], [nx - 1.4, y + 4.8]], INK);
    l.hair(x - 5, y - 7.4, x - 2.6, y - 5, INK); l.hair(x - 2.6, y - 5, x - 3.8, y - 3, INK); l.hair(x - 2.6, y - 5, x - 0.4, y - 5.6, BONE[0]!);
  });
  if (!back) part(dst, (l) => { // o que nasce por dentro
    vine(l, x + (side ? 0.6 : -4.6), y + 3, side ? 2.3 : 2.7, 0.12, 10, grow, p.ph, 1.1); if (!side) vine(l, x + 4.6, y - 1.6, -0.3, -0.24, 9, grow, p.ph + 2, 1.05); vine(l, x + (side ? 4 : 2), y + 9 + jaw, 1.2, -0.12, 9, grow, p.ph + 1, 1.1);
  }, VINE[0]!);
  // Um botão quase preto, com um olho aceso no meio
  if (grow > 0.5) part(dst, (l) => { const a = x - 6.6, b = y - 7; for (let i = 0; i < 5; i++) { const q = i * 1.257 - 1.2; l.lock(a, b, a + Math.cos(q) * 1.6, b + Math.sin(q) * 1.6, a + Math.cos(q) * 3.2, b + Math.sin(q) * 3.2, 1.1, BLOOM, 0); } l.disc(a, b, 0.8, GLOW); }, BLOOM[0]!);
}

export function drawRoberson(dst: Img, dir: Dir, p: Pose): void {
  const r = grimRig(dir, p, { lift: 5, hunch: 5 }), { side, back, k, lx } = r, rowing = p.anim === 'walk' || p.anim === 'strafe' || (p.anim === 'enter' && p.f < 4);
  const grow = p.anim === 'select' ? Math.min(1.35, 0.1 + p.f * 0.14) : p.anim === 'enter' ? 0.5 : 0.75 + Math.sin(p.ph) * 0.07 + p.glow * 0.5;
  if (p.fall > 0.75) { // a barca virou; a caveira rolou para fora, com os cipós ainda agarrados
    part(dst, (l) => { shaft(l, 18, -3, 1.45, 14, 16, ROOT, 2); }); part(dst, (l) => wreck(l, p.f)); part(dst, (l) => { vine(l, -14, -4, -1.2, 0.18, 22, 1, 0); vine(l, 12, -5, -2, -0.15, 16, 1, 1); }, VINE[0]!);
    skull(dst, { ...r, side: false, back: false, headX: -24, headY: -10 }, p, 0.6); return;
  }
  const hx = r.hx + (side ? 2 : 2) + (rowing && side && p.aim === null ? Math.sin(p.ph) * 4 : 0), hy = r.hy + (rowing ? Math.cos(p.ph) * 2 : 0), tilt = r.ang * (p.aim === null ? 0.8 : 1) + (rowing && side && p.aim === null ? -Math.sin(p.ph) * 0.22 : 0);
  const staff = (): void => {
    aura(dst, hx + Math.sin(tilt) * 17 * r.len, hy - Math.cos(tilt) * 17 * r.len, 12, GLOW, p.glow);
    part(dst, (l) => {
      const tip = shaft(l, hx, hy, tilt, ((p.aim === null ? 16 : 22) - p.up * 0.3) * r.len, Math.min(r.butt, Math.max(6, -hy - 6)), ROOT, 3);
      l.limb(tip.x, tip.y, tip.x - 6, tip.y - 6, 1.8, 0.4, ROOT); l.limb(tip.x, tip.y, tip.x + 5, tip.y - 8, 1.8, 0.3, ROOT); l.limb(tip.x - 3, tip.y - 3, tip.x - 2, tip.y - 10, 1.1, 0.25, ROOT); l.limb(tip.x + 2, tip.y - 3, tip.x + 8, tip.y - 3.4, 1, 0.25, ROOT);
    });
    part(dst, (l) => { if (p.aim === null) vine(l, hx + 1, hy + 5, -1.9, 0.12, 18, Math.min(1, grow), p.ph); else vine(l, hx, hy, tilt - 1.9, 0.16, 11, Math.min(1, grow), p.ph); }, VINE[0]!);
  };
  const hand = (x: number, y: number, s: number): void => part(dst, (l) => { l.ball(x, y, 2.4, 2, BONE); for (const d of [-1.5, 0, 1.5]) { l.limb(x + s * 0.8, y + d * 0.6, x + s * 3.2, y + d + 0.6, 0.75, 0.6, BONE); l.limb(x + s * 3.2, y + d + 0.6, x + s * 4.4, y + d + 2.8, 0.6, 0.2, BONE); } });
  /** Os ossos fechados em volta do cajado. */
  const elbow = [(side ? 2 : 8) + lx, r.shY + 4] as const, cuff = wrist(hx, hy, elbow, 4), grasp = (): void => part(dst, (l) => { l.limb(...wrist(hx, hy, elbow, 2.6), hx, hy, 1.2, 1.2, BONE); fist(l, hx, hy, tilt - Math.PI / 2, elbow, 2.7, BONE); });
  /** Manga em farrapos que pende do pulso. */
  const sleeve = (s: number, x: number, y: number): void => part(dst, (l) => { const sx = (side ? 2 : 8 * s) + lx, sy = r.shY + 4, mx = (sx + x) / 2 + (side ? -1 : s * 2), my = (sy + y) / 2 + 2; l.limb(sx, sy, mx, my, 3.8, 3.6, ROBE, 0.14); l.limb(mx, my, x, y, 3.5, 3.3, ROBE, 0.14); for (const d of [-2, 0.4, 2.6]) l.limb(x + d - s, y + 1, x + d - s * 2.4 + p.sway * 0.4, y + 7 + d * 0.5, 1.4, 0.3, ROBE, 0.05); });
  const free = (): void => { const s = side ? 1 : back ? 1 : -1, ex = side ? 9 + lx - p.free * 0.2 : (15 + p.free * 0.2) * s, ey = r.fy; if (p.hand) { sleeve(s, ...p.hand); hand(p.hand[0] + s * 2, p.hand[1] + 1, s); return; } sleeve(s, ex, ey); hand(ex + s * 2, ey + 1, s); };

  if (!p.ashore) barge(dst, dir, p, false);
  if (back) { staff(); free(); } else part(dst, (l) => cape(l, { ...r, shY: r.shY - 1 }, p, ROBE, { ragged: side ? 6 : 3, wind: side ? -7 : -2, w0: 9, w1: side ? 13 : 12, bottom: side ? -13 : -8 }));
  part(dst, (l) => {
    bell(l, { x: side ? -1 : 0, top: r.shY, bottom: -5, w0: side ? 6.5 : 8.5, w1: (side ? 8 : 11) + p.flare, curve: 1, lean: lx, sway: p.sway * 0.8, ramp: ROBE, folds: 5, phase: p.sway, ragged: 4 });
    if (side) { l.limb(-5 + lx * 0.8, r.shY + 3, 2 + lx, r.shY + 1, 8, 5.5, ROBE, -0.05); } else { l.ball(-7 + lx, r.shY + 1.5, 6.5, 5, ROBE); l.ball(7 + lx, r.shY + 1.5, 6.5, 5, ROBE, -0.1); } // corcunda de quem está para dar o bote
    for (const s of side ? [-1.6, -0.6] : [-1, 1]) l.limb(s * 6 + lx, r.shY - 1, s * 9 + lx, r.shY - 7, 1.4, 0.3, BONE); // vértebras furando o manto
  });
  if (!back) { // peito aberto: costelas e o que cresce dentro
    const cx = (side ? 4 : r.cx) + lx * 0.8, cy = r.shY + 13 * k, h = 7 * k;
    part(dst, (l) => {
      l.fill(cx - 6, cy - h, cx + 6, cy + h, (x, y) => (((x - cx) / 5.6) ** 2 + ((y - cy) / h) ** 2 > 1 ? null : INK)); l.disc(cx, cy, 3, [70, 190, 90, 90]); l.disc(cx, cy, 1.4, [125, 255, 138, 150]);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) l.lock(cx, cy - h * 0.7 + i * 2.8 * k, cx + s * 5, cy - h * 0.85 + i * 2.8 * k, cx + s * 4, cy + i * 2.6 * k - h * 0.35, 0.95, BONE, 0);
      l.line(cx, cy - h * 0.9, cx, cy + h * 0.6, BONE[1]!);
    }, null);
    part(dst, (l) => { vine(l, cx - 1, cy + h * 0.9, -1.2, 0.2, 13, Math.min(1, grow), p.ph + 1, 1.1); vine(l, cx + 2, cy + h * 0.8, -2, -0.2, 11, Math.min(1, grow), p.ph + 3, 1.1); }, VINE[0]!);
    if (!side) free();
  } else part(dst, (l) => cape(l, r, p, ROBE, { ragged: 3, wind: 2, w0: 9, w1: 13, bottom: -8 }));
  if (p.anim === 'select' && p.f > 4) part(dst, (l) => { for (const [x, a, c] of [[-22, -1.9, 0.05], [-13, -1.4, -0.09], [14, -1.8, 0.09], [23, -1.3, -0.05]] as const) vine(l, x, 0, a, c, 46, Math.min(1, (p.f - 4) / 5), p.ph, 1.9); }, VINE[0]!);
  skull(dst, r, p, grow);
  if (side) free();
  if (p.aim === null || back) { if (p.bare) return; if (!back) staff(); sleeve(1, ...cuff); grasp(); if (!p.ashore) barge(dst, dir, p, true); return; }
  barge(dst, dir, p, true); staff(); sleeve(1, ...cuff); grasp(); // mirando, o cajado passa por cima da proa
}
