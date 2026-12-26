import { YAW } from '../aim.ts';
import { type Dir, INK, type Img, type Pose, type Ramp, aura, hex, part, ramp } from './kit.ts';

export const BONE = ramp('#5d5249', '#a3947e', '#dccdb0', '#fff8e4');
const WOOD = ramp('#2b2523', '#574b45', '#8d7d70', '#c4b5a2');
const VINE: Ramp = ramp('#0c2a14', '#1d5228', '#37843a', '#86cf5e');
export const GLOW = hex('#7dff8a');
const MIST = [hex('#4fd6a0', 60), hex('#8df5c8', 90), hex('#d6ffec', 170)] as const;

/** Lanterna de ferro com fogo-fátuo, pendurada em (x, y). */
function lantern(dst: Img, x: number, y: number, p: Pose): void {
  const s = Math.sin(p.ph + 1) * 0.8 - p.sway * 0.3; x += s;
  aura(dst, x, y + 4, 13, GLOW, 0.65 + 0.12 * Math.sin(p.ph * 2) + p.glow * 0.3);
  part(dst, (l) => { l.line(x - s, y - 1.5, x, y + 0.5, INK); l.poly([[x - 2.6, y + 2], [x, y], [x + 2.6, y + 2]], WOOD[1]!); l.fill(x - 2.2, y + 2, x + 2.2, y + 7, (a, b) => (Math.abs(a - x) > 1.6 ? WOOD[0]! : Math.hypot(a - x, (b - y - 4.8) * 0.7) < 1.1 ? hex('#efffe0') : GLOW)); l.rect(x - 2, y + 7, 4, 1, WOOD[1]!); });
}
/** Caveira de carranca, com chifres de raiz. */
function figurehead(dst: Img, x: number, y: number, side: boolean): void {
  part(dst, (l) => { for (const s of side ? [-1] : [-1, 1]) { l.limb(x + s * 2, y - 2, x + s * 6, y - 5, 1.4, 1, BONE, -0.1); l.limb(x + s * 6, y - 5, x + s * 5, y - 9.5, 1, 0.3, BONE); } });
  part(dst, (l) => {
    l.ball(x, y, 4.2, 3.9, BONE); l.fill(x - 2.6 + (side ? 1.6 : 0), y + 2, x + 2.6 + (side ? 1.4 : 0), y + 6, (a, b) => (Math.round((a - x) * 1.2) % 2 === 0 && b > y + 4 ? BONE[0]! : BONE[2]!));
    for (const e of side ? [1.8] : [-1.8, 1.8]) { l.poly([[x + e - 1.4, y - 0.8], [x + e + 1.4, y - (side ? 1.4 : 0.8)], [x + e + 0.9, y + 1.6], [x + e - 1, y + 1.4]], INK); l.set(x + e, y + 0.3, GLOW); }
    l.poly([[x + (side ? 4 : 0), y + 1.6], [x + (side ? 4.6 : 0.8), y + 3], [x + (side ? 3.2 : -0.8), y + 3]], INK);
  });
}
function briar(l: Img, pts: readonly (readonly [number, number])[]): void {
  pts.slice(1).forEach(([x, y], i) => { const [a, b] = pts[i]!; l.limb(a, b, x, y, 0.95, 0.85, VINE); const mx = (a + x) / 2, my = (b + y) / 2, n = i % 2 ? 1 : -1; l.limb(mx, my, mx + n * 0.8, my - 2.4, 0.6, 0.15, VINE, 0.4); });
}

/** Barca funerária: madeira pálida, costelas de osso e proa esculpida. `front` é a parte que passa na frente do passageiro. */
export function barge(dst: Img, dir: Dir, p: Pose, front: boolean): void {
  const dash = p.anim === 'dash', row = p.anim === 'walk' || p.anim === 'strafe' || p.anim === 'enter', rock = (row ? Math.sin(p.ph) * 1.4 : Math.sin(p.ph) * 0.8 + p.sway * 0.3), rear = dash ? 9 : p.anim === 'enter' && p.f === 4 ? 6 : row ? 1.5 : 0;
  if (dir === 'side') {
    const L = 25, tilt = (u: number): number => -rear * (u + 0.35) + rock * u;
    const rim = (u: number): number => -8 - Math.max(0, (u - 0.5) / 0.5) ** 2 * 11 - Math.max(0, (-u - 0.5) / 0.5) ** 2 * 11 + tilt(u), keel = (u: number): number => 2 - Math.abs(u) ** 2.6 * 13 + tilt(u);
    if (!front) {
      water(dst, L + 6, p, dash || row);
      part(dst, (l) => { l.fill(-L, -34, L, 2, (x, y) => { const u = x / L, t = rim(u) - 2.4 * Math.sqrt(Math.max(0, 1 - u * u)); return y < t || y > rim(u) + 1 ? null : y < t + 1 ? BONE[1]! : WOOD[0]!; }); const [sx, sy] = [-L, rim(-1)]; l.limb(sx, sy + 3, sx - 3, sy - 3, 1.8, 1.4, WOOD); l.limb(sx - 3, sy - 3, sx, sy - 7, 1.4, 1, WOOD); l.limb(sx, sy - 7, sx + 2.4, sy - 4.6, 1, 0.5, WOOD); });
      return;
    }
    part(dst, (l) => {
      l.fill(-L, -34, L, 8, (x, y) => {
        const u = x / L, a = rim(u), b = keel(u); if (y < a || y > b) return null;
        const v = (y - a) / Math.max(1, b - a); if (y < a + 1.3) return BONE[y < a + 0.7 ? 3 : 2]!;
        const rib = Math.abs((((x + 52 + v * v * u * 5) % 6.5) + 6.5) % 6.5 - 3.25); if (rib < 0.85 && Math.abs(u) < 0.86) return BONE[v > 0.72 ? 0 : rib < 0.35 && u < 0.5 ? 3 : v > 0.45 ? 1 : 2]!;
        return Math.abs((v * 3) % 1 - 0.5) > 0.42 ? WOOD[0]! : WOOD[v < 0.36 ? 3 : v < 0.7 ? 2 : 1]!;
      });
    });
    part(dst, (l) => briar(l, [[-20, rim(-0.8) + 1], [-15, rim(-0.6) + 4], [-9, rim(-0.36) + 1], [-3, rim(-0.1) + 4.6], [3, rim(0.1) + 1]]), VINE[0]!);
    const hx = L + 1, hy = rim(1) - 1;
    part(dst, (l) => { l.limb(hx - 1, hy - 2, hx + 3, hy - 9, 1.2, 0.9, WOOD); l.limb(hx + 3, hy - 9, hx + 8, hy - 9, 0.9, 0.5, WOOD); });
    figurehead(dst, hx, hy, true); lantern(dst, hx + 8, hy - 7, p);
    if (dash) part(dst, (l) => { // onda de proa
      const crest = (x: number): number => 16 * Math.exp(-(((x - 24) / 6) ** 2)) + 6 * Math.exp(-(((x - 8) / 12) ** 2)) + Math.sin(x * 0.9 + p.f * 2.2) * 1.3;
      l.fill(-22, -20, 40, 5, (x, y) => { const c = 2 - crest(x - y * 0.35), low = 4 - Math.abs(x - 8) * 0.06; return y < c || y > low || crest(x) < 1.6 ? null : y < c + 1.6 ? hex('#eafff6') : y < c + 4 ? hex('#8df5c8', 235) : hex('#3fae88', 205); });
      for (let i = 0; i < 9; i++) l.disc(26 + ((i * 7 + p.f * 3) % 15), -8 - ((i * 5 + p.f * 4) % 17), i % 3 ? 0.6 : 1.1, hex('#eafff6'));
    }, null);
    return;
  }
  if (dir === 'front' || dir === 'rear') { hull(dst, dir, p, front, dash, row, rock, rear); return; }
  // De frente e de costas: o casco em escorço, a ponta mais perto embaixo
  const back = dir === 'up', W = 18, tw = rock * 0.5;
  if (!front) {
    water(dst, W + 7, p, dash || row);
    part(dst, (l) => {
      l.fill(-W, -19, W, -6, (x, y) => { const u = x / W, t = -11 - 5 * Math.sqrt(Math.max(0, 1 - u * u)) + u * tw; return y < t ? null : y < t + 1.2 ? BONE[2]! : WOOD[0]!; });
      if (back) { l.limb(0, -14, 0, -34, 2.2, 1.6, WOOD); l.limb(0, -52, 12, -56, 1.2, 0.8, WOOD); l.limb(0, -34, 0, -52, 1.6, 1.2, WOOD); }
    });
    if (back) lantern(dst, 14, -55, p);
    return;
  }
  part(dst, (l) => l.fill(-W - 1, -14, W + 1, 5, (x, y) => {
    const u = (x - 0) / W; if (Math.abs(u) > 1) return null;
    const a = -11 + (1 - u * u) * 3.4 + u * tw + (dash && !back ? -3 : 0), b = -9 + 12.5 * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 1.7)); if (y < a || y > b) return null;
    if (y < a + 1.4) return BONE[y < a + 0.8 ? 3 : 2]!;
    const v = (y - a) / Math.max(1, b - a), q = u / (1 - v * 0.42), rib = Math.abs((((q * 4 + 40) % 1) + 1) % 1 - 0.5); if (rib < 0.12 && Math.abs(q) < 1.2) return BONE[v > 0.7 ? 0 : u > 0.3 ? 1 : 2]!;
    return Math.abs((v * 3) % 1 - 0.5) > 0.4 ? WOOD[0]! : WOOD[v < 0.36 && u < 0.4 ? 3 : v < 0.7 ? 2 : 1]!;
  }));
  part(dst, (l) => briar(l, [[-16, -9], [-12, -5], [-8, -7.5], [-4, -3]]), VINE[0]!);
  if (back) { part(dst, (l) => { l.limb(0, 3, 0, -8, 2, 1.7, BONE); l.ring(0, -11, 3.4, 1.4, BONE[2]!); l.disc(0, -11, 1.3, WOOD[0]!); }); return; }
  part(dst, (l) => l.limb(0, 3, 0, -7 - rear * 0.4, 2.4, 2, BONE)); figurehead(dst, 0, -8 - rear * 0.5, false);
  part(dst, (l) => { l.limb(-W + 2, -10, -W - 2, -20, 1.2, 0.9, WOOD); l.limb(-W - 2, -20, -W - 6, -21, 0.9, 0.6, WOOD); }); lantern(dst, -W - 6, -19.5, p);
}

/** O casco em 3/4: superfície inteira projetada, a banda de lá atrás do passageiro e a de cá na frente. */
function hull(dst: Img, dir: 'front' | 'rear', p: Pose, front: boolean, dash: boolean, row: boolean, rock: number, lift: number): void {
  const L = 25, W = 13, fx = Math.sin(YAW[dir]), fy = Math.cos(YAW[dir]), ry = -Math.sin(YAW[dir]), rx = Math.cos(YAW[dir]), n = 2.4;
  const wide = (s: number): number => W * Math.sqrt(Math.max(0, 1 - Math.abs(s) ** n)), up = (s: number): number => lift * (s + 0.35) - rock * s;
  const rimZ = (s: number): number => 8 + Math.max(0, Math.abs(s) - 0.45) ** 2 * 24 + up(s), keelZ = (s: number): number => -1 + Math.max(0, Math.abs(s) - 0.35) ** 2 * 15 + up(s);
  const at = (s: number, q: number, v: number): [number, number] => { const u = s * L, w = q * wide(s) * (1 - v * v * 0.55), z = rimZ(s) * (1 - v) + keelZ(s) * v; return [u * fx + w * rx, (u * fy + w * ry) * 0.5 - z]; };
  const near = ry > 0 ? 1 : -1, skin = (q: number, inner: boolean): void => part(dst, (l) => {
    const d = 0.55 / l.s;
    for (let v = 1; v >= 0; v -= 0.035 / Math.sqrt(l.s)) for (let s = -1; s <= 1; s += 0.018 / l.s) {
      const [x, y] = at(s, q, v), rib = Math.abs((((s + 2) * 3.7) % 1) - 0.5), lit = dir === 'front' ? s < 0.2 : s < -0.1;
      const c = v < 0.1 ? BONE[v < 0.05 ? 3 : 2]! : inner ? WOOD[v < 0.4 ? 1 : 0]! : rib < 0.11 && Math.abs(s) < 0.86 ? BONE[v > 0.72 ? 0 : lit ? 2 : 1]! : Math.abs((v * 3) % 1 - 0.5) > 0.42 ? WOOD[0]! : WOOD[v < 0.36 ? (lit ? 3 : 2) : v < 0.7 ? 2 : 1]!;
      l.disc(x, y, Math.max(d, 0.75), c);
    }
  });
  const [px, py] = at(1, 0, 0), [qx, qy] = at(-1, 0, 0);
  const prow = (): void => { part(dst, (l) => { l.limb(px, py + 1, px + 3, py - 8, 1.2, 0.9, WOOD); l.limb(px + 3, py - 8, px + 8, py - 8, 0.9, 0.5, WOOD); }); figurehead(dst, px, py, dir === 'front'); lantern(dst, px + 8, py - 6, p); };
  const stern = (): void => part(dst, (l) => { l.limb(qx, qy + 2, qx - 2.4, qy - 4, 1.8, 1.4, WOOD); l.limb(qx - 2.4, qy - 4, qx + 0.6, qy - 7.5, 1.4, 1, WOOD); l.limb(qx + 0.6, qy - 7.5, qx + 2.4, qy - 5, 1, 0.5, WOOD); });
  if (!front) { water(dst, 26, p, dash || row); skin(-near, true); if (dir === 'rear') prow(); else stern(); return; }
  skin(near, false);
  part(dst, (l) => briar(l, [-0.75, -0.55, -0.35, -0.12, 0.12].map((s, i) => at(s, near, i % 2 ? 0.55 : 0.12))), VINE[0]!);
  if (dir === 'front') prow(); else stern();
}

/** Água espectral e névoa embaixo do casco. */
function water(dst: Img, w: number, p: Pose, moving: boolean): void {
  part(dst, (l) => {
    l.fill(-w - 6, -5, w + 6, 8, (x, y) => { const u = x / (w + 2), v = (y - 1) / 5.4, d = u * u + v * v; if (d > 1) return null; const wave = Math.sin(d * 14 - p.ph) + Math.sin(x * 0.5 + p.ph) * 0.4; return wave > 0.95 ? MIST[2] : wave > 0.2 ? MIST[1] : MIST[0]; });
    for (let i = 0; i < 7; i++) { const a = p.ph + i * 1.7, x = ((i / 6) * 2 - 1) * w + Math.sin(a) * 2, y = 1 - Math.abs(Math.sin(a)) * 3; l.disc(x, y, 2.2 + (i % 3), MIST[0]); }
    if (moving) for (let i = 0; i < 6; i++) for (const s of [-1, 1]) l.hair(-w + 3 - i * 2.6, 2 + s * (2 + i * 0.5) , -w + 1.4 - i * 2.6, 2 + s * (2.2 + i * 0.5), [181, 250, 220, 220 - i * 32]);
  }, null);
}
/** A barca virada, quando ele cai. */
export function wreck(l: Img, f: number): void {
  l.fill(-24, -16, 24, 2, (x, y) => { const u = x / 24, h = 13 * Math.sqrt(Math.max(0, 1 - u * u)) + (f === 5 ? 1.5 : 0); if (y < -h || y > 1) return null; const rib = Math.abs((((x + 52 + y * u * 0.4) % 6.5) + 6.5) % 6.5 - 3.25); return rib < 0.8 ? BONE[u > 0.2 ? 1 : 2]! : y < -h + 1.2 ? WOOD[3]! : Math.abs(((y + 40) % 4) - 2) < 0.4 ? WOOD[0]! : WOOD[u > 0.3 ? 1 : 2]!; });
}
