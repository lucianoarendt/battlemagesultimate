import type { PropSprite } from './props.ts';
import { Img, type Ramp, hex, noise, ramp } from './raster.ts';

/** Os espíritos que a árvore-caveira solta: névoa, folha e osso. Todos de perfil, voltados para a direita. */
const MIST = ramp('#0d3a2c', '#1c6a4a', '#35a870', '#74e8a4', '#c8ffdc'), FAR = ramp('#0b2c24', '#134a38', '#1f7050', '#2f9468'), BONE = ramp('#5a8a74', '#a8d8bc', '#e4fff0', '#ffffff'), LEAF = ramp('#12401f', '#2a8038', '#6fd860', '#c8ff9a');
const INK = hex('#04140f'), EYE = hex('#f4ffb0'), TAU = Math.PI * 2;
type V = readonly [number, number];
type Draw = (l: Img) => void;
function piece(dst: Img, draw: Draw, ink = true): void {
  const l = new Img(dst.w, dst.h).at(dst.ox, dst.oy); l.dith = 0.25; draw(l);
  dst.blit(ink ? l.outline(INK) : l);
}
/** Quadros: `run` do movimento, dois de preparo (agacha, arma o salto) e três em que o corpo se desfaz. */
function beast(w: number, h: number, ax: number, ay: number, run: number, draw: (l: Img, ph: number, ready: number) => void): PropSprite {
  const one = (ph: number, ready: number): Img => { const l = new Img(w, h).at(ax, ay); l.dith = 0.25; draw(l, ph, ready); return l; };
  const frames = Array.from({ length: run }, (_, f) => one((f / run) * TAU, 0)); frames.push(one(0, 0.55), one(0, 1));
  const gone = noise(11), base = one(TAU * 0.3, 0);
  for (const k of [0.36, 0.56, 0.74]) { const l = new Img(w, h).at(ax, ay); l.fill(-ax, -ay, w - ax - 1, h - ay - 1, (x, y) => { const i = ((y + ay) * w + x + ax) * 4; return base.d[i + 3]! && gone((x + 60) * 0.21, (y + 90) * 0.21) > k ? [base.d[i]!, base.d[i + 1]!, base.d[i + 2]!, 255] : null; }); frames.push(l); }
  return { ax, ay, frames };
}
const at = (p: V, a: number, d: number): V => [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d];
const leaf = (q: Img, x: number, y: number, a: number, s = 1): void => q.lock(x, y, x + Math.cos(a) * 4 * s, y + Math.sin(a) * 4 * s - 1, x + Math.cos(a) * 8 * s, y + Math.sin(a) * 8 * s, 2.3 * s, LEAF, 0.4);
/** Perna em três partes: coxa, canela e pé. `k` é a fase; `fold`, quanto dobra ao recolher. */
function leg(q: Img, top: V, ph: number, len: number, w: number, swing: number, back: boolean, r: Ramp, ready: number, hoof: boolean): void {
  const s = Math.sin(ph), lift = Math.max(0, Math.cos(ph)), a = Math.PI / 2 - (ready ? (back ? -0.5 : 0.35) * ready : s * swing), knee = at(top, a, len * (0.5 - ready * 0.08));
  const b = a + (back ? 1 : -1) * (ready ? 0.9 * ready : 0.25 + lift * 1.15), ankle = at(knee, b, len * (0.4 - ready * 0.06)), c = b + (back ? -0.9 : 0.9) * (0.35 + lift * 0.5), toe = at(ankle, c, len * 0.2);
  q.limb(top[0], top[1], knee[0], knee[1], w * 1.5, w, r); q.limb(knee[0], knee[1], ankle[0], ankle[1], w * 0.85, w * 0.6, r, 0.08);
  if (hoof) { q.limb(ankle[0], ankle[1], toe[0], toe[1], w * 0.6, w * 0.8, BONE); } else { q.limb(ankle[0], ankle[1], toe[0], toe[1], w * 0.6, w * 0.7, r); q.ball(toe[0] + 1.5, toe[1], w * 0.95, w * 0.6, BONE); }
}
/** Funde a coxa no corpo, para a perna não parecer peça de boneco. */
const joint = (q: Img, x: number, y: number, r: number): void => q.ball(x, y, r, r * 0.95, MIST, 0.04);
const ribs = (q: Img, x: number, y: number, n: number, gap: number, h: number): void => { for (let i = 0; i < n; i++) { const X = x + i * gap, H = h * (1 - Math.abs(i - (n - 1) / 2) * 0.16); q.line(X, y - H * 0.5, X + 2, y, BONE[1]!, 2); q.line(X + 2, y, X - 1, y + H * 0.5, BONE[1]!, 2); q.set(X + 1, y - H * 0.5, BONE[3]!); } };
/** Pontas de névoa que o corpo deixa para trás. */
const trail = (q: Img, x: number, y: number, n: number, len: number, ph: number, w: number): void => { for (let i = 0; i < n; i++) { const Y = y + (i - (n - 1) / 2) * w * 1.1, b = Math.sin(ph + i * 1.7) * 4; q.lock(x, Y, x - len * 0.5, Y - 3 + b, x - len * (0.8 + (i % 2) * 0.35), Y + b * 0.7, w, MIST, 0.2); } };

export const SPIRITS: Record<string, PropSprite> = {
  // ---- corvo: asas largas, bico de osso
  crow: beast(80, 86, 42, 46, 6, (l, ph, ready) => {
    const f = Math.sin(ph), bob = ready ? 0 : -f * 2.5;
    const wing = (far: boolean): void => piece(l, (q) => {
      const r = far ? FAR : MIST, up = ready ? 0.1 + ready * 1.0 : f, x0 = far ? 5 : 0, y0 = -4 + bob, lag = ready ? 0 : Math.cos(ph) * 7;
      const ex = x0 - 5, ey = y0 - up * 15 - 2, tx = x0 - 15 + (ready ? 0 : 3), ty = y0 - up * 31 + lag;
      q.limb(x0 + 5, y0, ex, ey, 6, 4.6, r); q.limb(ex, ey, tx, ty, 4.4, 2, r);
      for (let i = 0; i < 6; i++) { const t = i / 5, bx = x0 + 4 + (tx - x0 - 4) * t, by = y0 + (ty - y0) * t, len = 11 + t * 7; q.lock(bx, by, bx - len * 0.6, by + 5 + up * 2, bx - len, by + 7 - up * 4 + i, 3.7 - t, r, 0.25); }
      if (!far) q.line(x0 + 3, y0 - 1, ex, ey, BONE[1]!, 1);
    });
    wing(true);
    piece(l, (q) => { for (let i = -1; i <= 1; i++) q.lock(-9, bob, -17, bob + i * 3, -26 - (i ? 0 : 3), bob + i * 6 + 1, 3.6, MIST, 0.2); });
    piece(l, (q) => { q.ball(-1, bob, 12, 7.5, MIST); q.ball(12, -5 + bob, 7.2, 6.6, MIST, 0.05); });
    piece(l, (q) => { q.poly([[16, -9 + bob], [30, -3 + bob], [16, -1 + bob]], BONE[2]!); q.line(17, -4 + bob, 28, -3 + bob, BONE[0]!); });
    piece(l, (q) => { q.ball(14, -7 + bob, 4.4, 4, BONE); }, false); l.disc(15, -7 + bob, 2.1, INK); l.disc(15, -7 + bob, 1, EYE);
    ribs(l, -5, 1 + bob, 3, 4, 7); wing(false); leaf(l, -10, -3 + bob, Math.PI + 0.3); leaf(l, -20, 3 + bob, Math.PI - 0.4, 0.8);
  }),
  // ---- lobo: comprido, focinho de caveira, corre rente ao chão
  wolf: beast(120, 76, 58, 60, 6, (l, ph, ready) => {
    const g = Math.cos(ph), low = ready * 9, y = -29 + low * 0.8 - (ready ? 0 : g * 3), hip: V = [-19 + (ready ? 3 : -g * 2), y + 1 - low * 0.35], sh: V = [15 + (ready ? -2 : g * 3), y + low * 0.4], near = ph, L = 27 - low;
    piece(l, (q) => { leg(q, [hip[0] + 4, hip[1] + 3], near + 0.7, L, 3.6, 1.05, true, FAR, ready, false); leg(q, [sh[0] + 3, sh[1] + 4], near + Math.PI + 0.7, L, 3.4, 1.05, false, FAR, ready, false); });
    piece(l, (q) => { q.lock(hip[0] - 6, hip[1] - 2, hip[0] - 20, hip[1] - 9 + g * 4, hip[0] - 35, hip[1] - 2 + g * 7 + low, 6, MIST, 0.3); trail(q, hip[0] - 4, hip[1] - 1, 3, 17, ph, 3.4); });
    piece(l, (q) => { q.limb(hip[0], hip[1], (hip[0] + sh[0]) / 2, y + 1 + (ready ? 2 : g * 2), 9, 7.4, MIST); q.limb((hip[0] + sh[0]) / 2, y + 1 + (ready ? 2 : g * 2), sh[0], sh[1], 7.4, 11, MIST); });
    ribs(l, -3, y + 3, 4, 5, 11);
    const hx = sh[0] + 18, hy = sh[1] - 9 + low * 0.6 + (ready ? 0 : g * 2), jaw = ready ? 0.4 + ready * 0.4 : 0.55 + g * 0.25;
    piece(l, (q) => { q.limb(sh[0] + 1, sh[1] - 1, hx - 2, hy + 1, 10.5, 7, MIST); for (let i = 0; i < 6; i++) q.lock(sh[0] + 9 - i * 5, y - 6 - (i < 2 ? 3 : 0), sh[0] + 1 - i * 5, y - 15 - (i % 2) * 2, sh[0] - 8 - i * 5, y - 12, 3.6, MIST, 0.4); });
    piece(l, (q) => { q.poly([[hx - 6, hy - 4], [hx - 9, hy - 19], [hx + 1, hy - 6]], MIST[2]!); q.poly([[hx + 1, hy - 5], [hx + 1, hy - 17], [hx + 7, hy - 5]], MIST[3]!); });
    piece(l, (q) => { q.limb(hx + 2, hy + 4, hx + 14, hy + 6 + jaw * 7, 3.2, 1.8, BONE, -0.2); }); // mandíbula
    piece(l, (q) => { q.ball(hx + 1, hy - 1, 8, 7, BONE); q.limb(hx + 5, hy, hx + 18, hy + 2, 4.8, 2.8, BONE); });
    l.disc(hx + 4, hy - 2, 2.8, INK); l.disc(hx + 4.6, hy - 2, 1.3, EYE); l.rect(hx + 18, hy, 2, 2, INK); for (let i = 0; i < 4; i++) l.poly([[hx + 7 + i * 3, hy + 4], [hx + 9 + i * 3, hy + 4], [hx + 8 + i * 3, hy + 8]], BONE[3]!);
    piece(l, (q) => { leg(q, [hip[0] - 1, hip[1] + 3], near, L + 1, 4.2, 1.1, true, MIST, ready, false); leg(q, [sh[0], sh[1] + 4], near + Math.PI, L + 1, 4, 1.1, false, MIST, ready, false); });
    joint(l, hip[0] - 1, hip[1] + 1, 7.5); joint(l, sh[0], sh[1] + 2, 7.5);
    leaf(l, hip[0] - 12, hip[1] - 5, Math.PI + 0.4); leaf(l, -4, y - 8, Math.PI + 0.6, 0.9); leaf(l, sh[0] - 4, y - 9, Math.PI + 0.9, 0.9);
  }),
  // ---- cervo: alto, galhada de galho com folhas
  stag: beast(170, 164, 86, 142, 6, (l, ph, ready) => {
    const g = Math.cos(ph), y = -58 - (ready ? 0 : g * 5) + ready * 2, hip: V = [-25 + (ready ? 0 : -g * 2), y + 1 + ready * 5], sh: V = [18 + (ready ? -4 * ready : g * 3), y - 1 + ready * 3], L = 55 - ready * 4;
    piece(l, (q) => { leg(q, [hip[0] + 6, hip[1] + 5], ph + 0.8, L, 4.6, 0.9, true, FAR, ready * 0.4, true); leg(q, [sh[0] + 5, sh[1] + 7], ph + Math.PI + 0.8, L, 4.2, 0.95, false, FAR, ready * 0.4, true); });
    piece(l, (q) => { trail(q, hip[0] - 7, hip[1] - 2, 4, 30, ph, 4.6); q.lock(hip[0] - 8, hip[1] - 8, hip[0] - 16, hip[1] - 14, hip[0] - 17, hip[1] - 5, 4, BONE, 0.3); });
    piece(l, (q) => { q.limb(hip[0], hip[1], -2, y + 3, 14, 11.5, MIST); q.limb(-2, y + 3, sh[0], sh[1], 11.5, 15, MIST); });
    ribs(l, -9, y + 4, 5, 6, 17);
    const drop = ready ? ready * 17 : 7 + g * 4, hx = sh[0] + 25 + drop * 0.35, hy = sh[1] - 31 + drop, tilt = 0.5 + drop * 0.028;
    // galhada: dois galhos com pontas para a frente
    const horn = (dx: number, r: Ramp): void => piece(l, (q) => {
      const P = (u: number, v: number): V => { const c = Math.cos(tilt - 0.5), s = Math.sin(tilt - 0.5); return [hx + dx + u * c - v * s, hy - 5 + u * s + v * c]; }, br = (a: V, b: V, w0: number, w1: number): void => q.limb(a[0], a[1], b[0], b[1], w0, w1, r);
      const A = P(-3, -2), B = P(-13, -16), C = P(-13, -33), D = P(-3, -46); br(A, B, 3.2, 2.7); br(B, C, 2.7, 2.1); br(C, D, 2.1, 0.9);
      br(P(-7, -8), P(8, -16), 2.2, 0.8); br(B, P(4, -27), 2.1, 0.8); br(C, P(5, -38), 1.8, 0.7); br(B, P(-25, -25), 1.9, 0.8); br(C, P(-23, -44), 1.6, 0.7);
    });
    horn(5, FAR);
    piece(l, (q) => { q.limb(sh[0] + 3, sh[1] - 4, hx - 3, hy + 3, 12.5, 7, MIST); for (let i = 0; i < 5; i++) { const t = i / 4, x = sh[0] + 9 + (hx - sh[0] - 10) * t, Y = sh[1] + 11 + (hy + 7 - sh[1] - 11) * t; q.lock(x, Y - 3, x - 2, Y + 5, x - 9, Y + 10 + Math.sin(ph + i) * 2, 4, MIST, 0.3); } });
    piece(l, (q) => { q.lock(hx - 5, hy - 2, hx - 13, hy - 6, hx - 19, hy - 1, 3.8, MIST, 0.4); });
    piece(l, (q) => { q.ball(hx, hy, 7.5, 7, BONE); const e = at([hx + 2, hy + 1], tilt, 20); q.limb(hx + 2, hy + 1, e[0], e[1], 6, 3.4, BONE); });
    const e = at([hx + 2, hy + 1], tilt, 20); l.disc(e[0], e[1] - 1, 1.6, INK); l.disc(hx + 3, hy - 1, 3, INK); l.disc(hx + 3.6, hy - 1, 1.4, EYE);
    horn(-1, BONE); for (const [u, v, a] of [[-14, -36, 3.6], [-2, -48, 5], [6, -30, 5.4], [-25, -28, 3.4], [6, -41, 5.6]] as const) leaf(l, hx - 1 + u + drop * 0.5, hy - 5 + v + drop * 0.4, a, 0.95);
    piece(l, (q) => { leg(q, [hip[0] - 1, hip[1] + 5], ph, L + 2, 5.2, 0.95, true, MIST, ready * 0.4, true); });
    joint(l, hip[0] - 1, hip[1] + 2, 10);
    piece(l, (q) => { // no preparo, a pata da frente raspa o chão
      if (ready) { const k: V = [sh[0] + 15 * ready, sh[1] + 26], f: V = [sh[0] + 6, sh[1] + 40 + (1 - ready) * 12]; q.limb(sh[0], sh[1] + 7, k[0], k[1], 6.6, 4.4, MIST); q.limb(k[0], k[1], f[0], f[1], 4, 2.8, MIST); q.limb(f[0], f[1], f[0] + 2, f[1] + 5, 2.8, 3.6, BONE); } else leg(q, [sh[0], sh[1] + 7], ph + Math.PI, L + 2, 4.8, 1, false, MIST, 0, true);
    });
    joint(l, sh[0], sh[1] + 4, 9.5);
    leaf(l, -14, y - 11, Math.PI + 0.5, 1.2); leaf(l, 4, y - 13, Math.PI + 0.7, 1.1); leaf(l, hip[0] - 12, hip[1] - 9, Math.PI + 0.3, 1.2);
  }),
};
