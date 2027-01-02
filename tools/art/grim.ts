import { fist, wrist } from './grip.ts';
import { hold, stride } from './aim.ts';
import { type Rig, view } from './chibi.ts';
import type { Dir, Fingers, Pose } from './pose.ts';
import { type Img, type RGBA, type Ramp, hex, mix } from './raster.ts';
import { INK, bell, part } from './parts.ts';

/** Corpo sombrio, para os magos que metem medo: alto, ombros largos, cabeça pequena e projetada para a frente. */
export function grimRig(dir: Dir, p: Pose, o: { lift?: number; hunch?: number; /** Sobe ombros, braços e cabeça. */ tall?: number; /** Sobe a cintura: pernas mais longas para o mesmo tronco. */ waist?: number } = {}): Rig {
  const v = view(dir), { side, diag } = v, k = 1 - p.fall * 0.78, by = p.bob - (p.fall > 0 ? 0 : o.lift ?? 0), lx = p.lean * (side ? 1 : diag ? 0.7 : 0.3), hunch = o.hunch ?? 0, tall = (o.tall ?? 0) * k, shY = -34 * k + by - tall;
  const std = { hx: (side ? 15 : 16) + p.reach * (side ? 1 : 0.5) + lx * 0.6 - p.fall * 3, hy: Math.min(-3, -21 * k + by - tall * (1 - Math.min(1, Math.max(0, p.up) / 8)) - p.up * 0.8) };
  return {
    ...v, cx: side ? 2.5 : dir === 'front' ? 2.4 : dir === 'rear' ? -2.2 : 0, k, by, lx, shY, hipY: (-18 - (o.waist ?? 0)) * k + by,
    headX: lx * 1.25 + (side ? 3 + hunch * 0.6 : dir === 'front' ? 1.4 + hunch * 0.3 : dir === 'rear' ? 1 : 0) + p.fall * 9, headY: (-43 + hunch) * k + by - tall + p.nod * 0.8 - p.fall * 1.5,
    ...hold(p, std, (side ? 2.5 : diag ? 6.8 : 8) + lx, shY + 4, 10, 6, [21, 17.5]),
    fx: side ? -6 + lx * 0.6 - p.free * 0.2 : (diag ? -13.5 : -15) - p.free * 0.15, fy: Math.min(-3, -17 * k + by - tall - p.free * 1.05),
  };
}

/** Tronco em V e saia do casaco, abertos em pontas. */
export function coat(l: Img, r: Rig, p: Pose, ramp: Ramp, o: { w?: number; waist?: number; hem?: number; bottom?: number; ragged?: number } = {}): void {
  const w = (o.w ?? 8) * (r.side ? 0.72 : r.diag ? 0.9 : 1), waist = (o.waist ?? 4.8) * (r.side ? 0.9 : 1);
  bell(l, { x: 0, top: r.hipY - 1, bottom: (o.bottom ?? -4) * (1 - p.fall * 0.5) + Math.min(0, r.by) * 0.4, w0: waist, w1: (o.hem ?? 9) + p.flare * 0.8 + p.fall * 6, curve: 0.9, lean: r.lx * 0.4, sway: p.sway * 1.3, ramp, folds: 4, phase: p.ph + p.sway, ragged: o.ragged ?? 3, light: -0.08 });
  bell(l, { x: r.lx * 0.4, top: r.shY, bottom: r.hipY + 1, w0: w, w1: waist, curve: 0.8, lean: r.lx * 0.6, ramp, folds: 1, light: 0.05 });
}
/** Capa pesada atrás do corpo, sempre com um pouco de vento. */
export function cape(l: Img, r: Rig, p: Pose, ramp: Ramp, o: { w0?: number; w1?: number; ragged?: number; wind?: number; bottom?: number } = {}): void {
  const wind = (o.wind ?? -3) + Math.sin(p.ph) * 1.2 + p.sway * 1.6 - (r.side ? 3 + Math.abs(p.lean) : 0);
  bell(l, { x: r.side ? -2 : r.dir === 'front' ? -1.2 : r.dir === 'rear' ? -0.8 : 0, top: r.shY - 1, bottom: (o.bottom ?? -1.5) + (p.anim === 'dash' ? -4 : 0), w0: (o.w0 ?? 8.5) * (r.side ? 0.7 : r.diag ? 0.9 : 1), w1: (o.w1 ?? 15) * (r.side ? 0.75 : 1) + p.flare * 1.3 + p.fall * 5, curve: 1.15, lean: r.lx, sway: wind, ramp, folds: 6, phase: p.ph + 1, ragged: o.ragged ?? 5 });
}
export function longLegs(dst: Img, r: Rig, p: Pose, leg: Ramp, boot: Ramp): void {
  if (p.fall > 0.5) return;
  const [vx, vy] = stride(r.dir, p);
  for (const s of [-1, 1]) part(dst, (l) => {
    const st = s * p.foot, x = s * (r.side ? 2.4 : r.diag ? 4.2 : 5) + st * vx * 6.5, up = (st > 0.2 ? 3 : 0) - st * vy * 3.4, kx = (s * 2.6 + x) / 2 + (r.side ? 1.5 : s * 0.6);
    l.limb(s * 2.6 + r.lx * 0.3, r.hipY + 2, kx, r.hipY * 0.52 - up, 2.6, 2.1, leg); l.limb(kx, r.hipY * 0.52 - up, x, -3 - up, 2.2, 1.9, boot); l.limb(x, -1.8 - up, x + (r.side ? 3.4 : r.diag ? 2.4 : s * 0.8), -1 - up, 2.1, 1.5, boot);
  });
}
/** Mão com quatro dedos e polegar, na direção `a` do braço. O polegar fica do lado de cima; com o braço caído, do lado de `front`. */
export function openHand(l: Img, x: number, y: number, a: number, front: number, glove: Ramp, kind: Fingers, k0 = 1): void {
  const ux = Math.cos(a), uy = Math.sin(a), up = Math.abs(ux) < 0.45 ? (-uy * front > 0 ? 1 : -1) : ux > 0 ? 1 : -1, at = (u: number, v: number): [number, number] => [x + (ux * u + uy * up * v) * k0, y + (uy * u - ux * up * v) * k0];
  const finger = (v0: number, u1: number, v1: number, w: number, light: number): void => l.limb(...at(1.4, v0), ...at(u1, v1), w * k0, w * 0.72 * k0, glove, light);
  l.limb(...at(-0.4, 0), ...at(1.5, 0), 2 * k0, 2.2 * k0, glove, 0.04);
  if (kind === 'punho' || kind === 'polegar') { l.ball(...at(2, 0), 2.5, 2.4, glove, 0.1); for (const v of [-0.9, 0.5]) l.hair(...at(2.2, v), ...at(4.2, v), glove[0]!); if (kind === 'polegar') l.limb(...at(1.2, 1.6), ...at(1.6, 5.4), 1, 0.8, glove, 0.24); else l.limb(...at(1, 1.5), ...at(3.2, 1.3), 0.9, 0.7, glove, 0.24); return; }
  if (kind === 'aponta') { l.ball(...at(2.3, -0.7), 2, 1.9, glove, 0.06); for (const v of [-1.6, -0.3]) l.hair(...at(2, v), ...at(4, v), glove[0]!); finger(1.1, 7.6, 1.2, 0.95, 0.2); l.limb(...at(0.8, 1.6), ...at(2.8, 2.8), 0.85, 0.65, glove, 0.24); return; }
  const k = kind === 'aberta' ? 1.55 : 1; for (const [i, v] of [-1.7, -0.6, 0.6, 1.6].entries()) finger(v, [4.4, 5.4, 5.6, 5][i]! - (kind === 'solta' ? 0.9 : 0), v * k - (kind === 'solta' ? 0.5 : 0), 0.82, [-0.05, 0.1, 0.1, 0.22][i]!);
  if (kind === 'solta') for (const v of [-1.1, 0, 1.1]) l.hair(...at(2.4, v), ...at(4, v - 0.3), glove[0]!);
  l.limb(...at(0.2, 1.5), ...at(kind === 'aberta' ? 2 : 2.8, kind === 'aberta' ? 4.4 : 2.9), 0.95 * k0, 0.75 * k0, glove, 0.24);
}
/** Braço com cotovelo e punho armado. `s`: -1 mão livre, 1 cajado. */
export function strongArm(dst: Img, r: Rig, s: number, x: number, y: number, sleeve: Ramp, glove: Ramp, o: { cuff?: number; claw?: boolean; /** Ângulo do cajado: a mão se fecha nele. */ grip?: number; /** Nasce na ponta do ombro, embaixo da ombreira. */ out?: boolean; fingers?: Fingers } = {}): void {
  const x0 = s * (r.side ? (o.out ? 1.2 : 2.5) : (r.diag ? 6.8 : 8) + (o.out ? 1.2 : 0)) + r.lx, y0 = r.shY + 3, ex = (x0 + x) / 2 + (r.side ? -2 : s * 2.4), ey = (y0 + y) / 2 + 2.5;
  const gx = x + s * 1.3, gy = y, grip = o.grip; if (grip !== undefined) [x, y] = wrist(gx, gy, [ex, ey], 3.2);
  part(dst, (l) => { l.limb(x0, y0, ex, ey, 3.2, 2.7, sleeve); l.limb(ex, ey, x, y, 2.6, o.cuff ?? 2.9, sleeve, 0.05); });
  part(dst, (l) => { l.limb(ex + (x - ex) * 0.6, ey + (y - ey) * 0.6, x, y, 2.3, 2, glove); if (grip !== undefined) { l.limb(x, y, gx, gy, 1.8, 1.6, glove); fist(l, gx, gy, grip - Math.PI / 2, [ex, ey], 2.5, glove); return; } if (o.fingers) { openHand(l, x, y, Math.atan2(y - ey, x - ex), r.side ? 1 : -s, glove, o.fingers); return; } if (o.out && (x - ex) * s < 0) s = -s; l.ball(x + s * 0.8, y - 0.2, 2.1, 2, glove); if (o.claw) for (const d of [-1.6, 0, 1.6]) l.limb(x + s, y + d * 0.6, x + s * 3.4, y + d * 1.5 + (r.back ? -0.5 : 1), 0.7, 0.3, glove, 0.2); });
}
/** O braço do cajado nas cinemáticas. Quem o chama o desenha antes das ombreiras, para ele nascer no ombro. Sem o cajado e sem gesto, pende ao lado do corpo e balança com o passo. */
export function actingArm(dst: Img, r: Rig, p: Pose, sleeve: Ramp, glove: Ramp): void {
  if (!p.bare) { strongArm(dst, r, 1, r.hx - 1.3, r.hy, sleeve, glove, { grip: r.ang, out: true }); return; }
  const rest = p.up <= 0 && (p.reach === 0 || (r.side && p.reach === -7)), swing = r.side ? p.foot * -5 : 0;
  strongArm(dst, r, 1, rest ? (r.side ? 2.4 : r.diag ? 12.6 : 14) + r.lx * 0.6 + swing : r.hx - 1.3, rest ? Math.min(-3, r.shY + 17.4 * r.k - Math.abs(swing) * 0.3) : r.hy, sleeve, glove, { claw: true, out: true, ...(p.fingers && { fingers: p.fingers[0] }) });
}
/** A mão de novo, por cima do cajado, que passa na frente do cabelo e do chapéu. */
export function gripHand(dst: Img, r: Rig, glove: Ramp): void { part(dst, (l) => fist(l, r.hx, r.hy, r.ang - Math.PI / 2, [r.hx - 6, r.hy - 3], 2.5, glove)); }
/** Ombreira em placas com espinhos para cima. */
export function pauldron(dst: Img, r: Rig, s: number, metal: Ramp, spikes: Ramp, size = 1, /** De perfil e de perto: recua, com os espinhos para trás, e deixa a boca à vista. */ clear = false): void {
  const x = s * (r.side ? (clear ? -0.6 : 1.5) : r.diag ? 7.4 : 8.6) + r.lx, y = r.shY + (clear ? 2.8 : 1.5); if (clear) s = -s;
  part(dst, (l) => { for (const [a, b] of [[1.2, -5.5], [3.6, -3]] as const) l.limb(x + s * a * 0.6, y - 1, x + s * (a + 2.2) * size, y + b * size, 1.4 * size, 0.35, spikes); });
  part(dst, (l) => { l.ball(x + s * 0.8, y + 2.4, 4.2 * size, 2.6 * size, metal, -0.12); l.ball(x, y, 4.7 * size, 3.1 * size, metal, 0.05); });
}

export interface GrimFace {
  skin: Ramp; /** Fundo do olho, íris e brilho. */ eye: readonly [RGBA, RGBA, RGBA]; brow: RGBA;
  /** Só um olho à mostra; o outro vira um brilho sob a franja. */ only?: 'right'; mouth?: 'flat' | 'smirk' | 'none'; scar?: RGBA;
}
/** Rosto de lâmina: maçãs altas, mandíbula marcada, olhos estreitos e acesos sob a sombra da testa. */
export function grimFace(dst: Img, r: Rig, p: Pose, f: GrimFace): void {
  const cx = r.headX + (r.side ? 0.8 : r.turned ? 0.6 : 0), cy = r.headY, big = dst.s > 1, W = 6.3, dead = p.anim === 'death' && p.f > 2, pain = p.anim === 'hurt' || (p.anim === 'death' && !dead), blink = dead || (p.anim === 'idle' && p.f === 4), roar = p.glow > 0.85 && p.anim !== 'select' && p.anim !== 'enter';
  const jaw = (y: number): number => { const v = y - cy; return v < 0 ? W * Math.sqrt(Math.max(0, 1 - (v / 8) ** 2)) : v < 3.4 ? W - v * 0.18 : (W - 0.6) * (1 - (v - 3.4) / 6.6) + 0.6; };
  part(dst, (l) => {
    l.fill(cx - W - 2, cy - 8, cx + W + 3, cy + 8.6, (x, y) => {
      const v = y - cy, w = jaw(y), d = x - cx - (r.side ? Math.max(0, v) * 0.22 : r.turned ? Math.max(0, v) * 0.14 : 0);
      if (Math.abs(d) > w + (big ? 0 : 0.3)) return null;
      const lit = r.turned ? d > -w * 0.45 : d < w * 0.22;
      if (v < 0.2) return f.skin[v < -1.6 ? 0 : 1]!; // sombra da franja
      if (!r.side && Math.abs(d) > w - 1.5 && v > 2.4) return f.skin[0]!; // cavado da bochecha
      return v > 6.6 ? f.skin[1]! : f.skin[lit ? 2 : 1]!;
    });
    if (r.side) l.poly([[cx + W - 0.5, cy + 0.5], [cx + W + 2, cy + 3.4], [cx + W - 0.6, cy + 3.8]], f.skin[2]!);
    else if (big) { const n = r.turned ? 2.4 : 0; l.hair(cx + n + 0.3, cy + 1.4, cx + n + 0.8, cy + 3.8, f.skin[0]!); l.hair(cx + n + 0.8, cy + 3.8, cx + n - 0.4, cy + 4.1, f.skin[0]!); }
  }, mix(f.skin[0]!, INK, 0.7));
  const ey = cy + 1.1, eyes: readonly [number, number][] = r.side ? [[cx + 3.4, 1]] : r.turned ? [[cx - 1.2, -1], [cx + 4, 1]] : [[cx - 2.9, -1], [cx + 2.9, 1]], [deep, iris, hot] = f.eye;
  const halo = big ? 1.7 : 1.4; part(dst, (l) => {
    for (const [x, o] of eyes) {
      const hidden = f.only && o < 0;
      if (!dead) { if (p.glow > 0.5 && !hidden) l.disc(x + o * 0.3, ey, halo, [iris[0], iris[1], iris[2], 46]); if (!hidden && (p.glow > 0.5 || p.anim === 'enter')) for (let i = 0; i < 6; i++) l.set(x + o * (2 + i * 0.8), ey - 0.8 - i * 0.45, [iris[0], iris[1], iris[2], 170 - i * 26]); }
      if (hidden) continue;
      if (blink || pain) { l.line(x - o * 1.8, ey + 0.8, x + o * 2, ey + (pain ? 0.2 : 0.4), f.brow); if (big && pain) l.hair(x - o * 1.6, ey + 0.9, x + o * 1.6, ey + 1.6, f.brow); continue; }
      if (big) {
        l.poly([[x - o * 1.9, ey + 0.8], [x + o * 0.4, ey - 0.9], [x + o * 2.4, ey - 1.3], [x + o * 1.7, ey + 0.7], [x, ey + 1.4]], deep);
        l.disc(x + o * 0.25, ey + 0.05, 1.05, iris); l.disc(x + o * 0.25, ey + 0.1, 0.5, hot);
        for (let t = 0; t <= 1; t += 0.04) l.disc(x + o * (-2.2 + t * 5), ey + 0.5 - t * 2.1, 0.32 + t * 0.2, f.brow); // pálpebra em lâmina
        for (let t = 0; t <= 1; t += 0.04) l.disc(x + o * (-1.7 + t * 5), ey - 0.9 - t * 2.4 + (pain ? 1 : 0), 0.62 - t * 0.25, f.brow);
      } else { const X = Math.round(x), Y = Math.round(ey); l.set(X - o, Y, f.brow); l.set(X, Y - 1, f.brow); l.set(X + o, Y - 1, f.brow); l.set(X + 2 * o, Y - 2, f.brow); l.set(X, Y, hot); l.set(X + o, Y, iris); }
    }
    if (f.scar && big) l.hair(cx + 4.4, ey - 3, cx + 2.6, ey + 4.4, f.scar);
    if (f.mouth === 'none') return;
    const mx = cx + (r.side ? 3.4 : r.turned ? 2 : 0.2), my = cy + 5.5, dark = mix(f.skin[0]!, INK, 0.65);
    if (roar || pain) { l.fill(mx - 2, my - 0.9, mx + 2, my + 1.2, (x, y) => (Math.abs(x - mx) < 2 - Math.max(0, y - my) * 0.8 ? (y < my - 0.2 ? hex('#efe6dc') : dark) : null)); }
    else { l.hair(mx - 1.6, my, mx + 1.6, my, dark); if (f.mouth === 'smirk') l.hair(mx + 1.6, my, mx + 2.7, my - 1.1, dark); else if (big) l.hair(mx - 1, my + 1.3, mx + 0.6, my + 1.3, f.skin[1]!); }
  }, null);
}
/** Mechas duras: [x na raiz, y na raiz, x na ponta, y na ponta, grossura], medidas a partir da cabeça. */
export function spikes(l: Img, r: Rig, hair: Ramp, spec: readonly (readonly [number, number, number, number, number])[], drag = 0): void {
  const turn = r.dir === 'front' ? 1.2 : r.dir === 'rear' ? -0.8 : 0;
  for (const [a0, b, c0, d, w] of spec) {
    const a = a0 + turn * (b > -3 ? 0.4 : 1), c = c0 + turn;
    l.lock(r.headX + a, r.headY + b, r.headX + (a + c) / 2 + (c - a) * 0.3, r.headY + b + (d - b) * 0.35, r.headX + c + drag * Math.max(0.2, (d + 8) / 16), r.headY + d, w, hair, 0.22);
    l.limb(r.headX + a + (c - a) * 0.6 + drag * 0.3, r.headY + b + (d - b) * 0.6, r.headX + c * 1.06 + drag * Math.max(0.2, (d + 8) / 16), r.headY + d + (d > b ? 1.4 : -1.4), w * 0.45, 0.2, hair, -0.1);
  }
}
