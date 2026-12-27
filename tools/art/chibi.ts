import { fist, wrist } from './grip.ts';
import { hold, stride } from './aim.ts';
import type { Dir, Pose } from './pose.ts';
import { Img, type RGBA, type Ramp, hex, mix } from './raster.ts';
import { INK, bell, part } from './parts.ts';

/** Corpo anime de cabeça grande, comum a todos. Cada mago põe cabelo, roupa e cajado por cima. */
export interface Rig {
  dir: Dir; side: boolean; back: boolean;
  /** Em 3/4, de frente ou de costas. */ diag: boolean;
  /** O rosto não está de frente nem de costas: lado ou 3/4. */ turned: boolean;
  /** Quanto a linha do meio do corpo (fecho, broche, cinto) desvia do eixo. */ cx: number;
  /** 1 em pé, perto de 0 caído. */ k: number;
  by: number; lx: number;
  /** Altura dos ombros e do quadril. */ shY: number; hipY: number;
  headX: number; headY: number;
  /** Mão do cajado e mão livre. */ hx: number; hy: number; fx: number; fy: number;
  /** Ângulo do cajado, encurtamento e sobra de trás. */ ang: number; len: number; butt: number;
}
export const view = (dir: Dir): Pick<Rig, 'dir' | 'side' | 'back' | 'diag' | 'turned'> => ({ dir, side: dir === 'side', back: dir === 'up' || dir === 'rear', diag: dir === 'front' || dir === 'rear', turned: dir === 'side' || dir === 'front' });
export function rig(dir: Dir, p: Pose, o: { lift?: number } = {}): Rig {
  const v = view(dir), { side, diag } = v, k = 1 - p.fall * 0.72, by = p.bob - (p.fall > 0 ? 0 : o.lift ?? 0), lx = p.lean * (side ? 0.9 : diag ? 0.6 : 0.3), shY = -21 * k + by;
  const std = { hx: (side ? 16 : 14) + p.reach * (side ? 1 : 0.5) + lx * 0.5 - p.fall * 2, hy: Math.min(-3, -12 * k + by - p.up * 0.95) };
  return {
    ...v, cx: side ? 3 : dir === 'front' ? 2.2 : dir === 'rear' ? -2 : 0, k, by, lx, shY, hipY: -12 * k + by,
    headX: lx * 1.1 + (side ? 1 : diag ? 0.6 : 0) + p.fall * 7, headY: -32 * k + by + p.nod * 0.7 - p.fall * 1.5,
    ...hold(p, std, (side ? 1.5 : diag ? 3.8 : 4.8) + lx, shY + 2.5, 10.5, 11, [17, 17]),
    fx: side ? -7 + lx * 0.5 - p.free * 0.25 : diag ? -11.5 : -13, fy: Math.min(-3, -11 * k + by - p.free * 0.95),
  };
}

export type Mood = 'open' | 'blink' | 'happy' | 'hurt' | 'closed';
export function mood(p: Pose): Mood {
  if (p.anim === 'hurt') return 'hurt';
  if (p.anim === 'death') return p.f < 2 ? 'hurt' : 'closed';
  if (p.anim === 'victory') return p.f > 1 && p.f < 6 ? 'happy' : 'open';
  if (p.anim === 'select') return p.f >= 9 ? 'happy' : p.f < 2 ? 'closed' : 'open';
  return p.anim === 'idle' && p.f === 4 ? 'blink' : 'open';
}

export interface FaceLook {
  skin: Ramp;
  /** Cílio, íris escura, íris média, íris clara. */ eye: readonly [RGBA, RGBA, RGBA, RGBA];
  brow: RGBA; blush?: RGBA; mouth?: RGBA;
  /** Abertura dos olhos: 1 = redondos, 0.7 = sérios. */ wide?: number;
  lashes?: boolean; pupil?: 'round' | 'heart' | 'star';
  /** Boca em repouso. */ rest?: 'smile' | 'flat' | 'cat';
  /** Só um dos olhos aparece (franja). */ only?: 'right';
  /** De perfil, rosto miúdo e sem orelha à mostra, para quem usa capuz. */ soft?: boolean;
  /** Serena: pálpebra um pouco baixa, sorriso pequeno, e nem a alegria abre a boca. */ calm?: boolean;
}

const WHITE = hex('#ffffff'), EYE_WHITE = hex('#f6f2fa');
// De perfil: cílio em arco, para o olhar não pesar
const EYE_SIDE = ['.LL.', 'LWWL', 'LWDL', '.DDD', '.MMM', '.II.'];
const EYE_CALM = ['LLLL', 'LWDL', 'DDDD', 'MMMM', '.II.'], FAR_CALM = ['LLL', 'WDL', 'DDD', 'MMM', '.I.'];
const EYE = ['LLLL', 'LWWL', 'LWDL', 'DDDD', 'MMMM', '.II.'], EYE_SHORT = ['LLLL', 'LWDL', 'DDDD', 'MIIM'], FAR = ['LLL', 'WWL', 'WDL', 'DDD', 'MMM', '.I.'], FAR_SHORT = ['LLL', 'WDL', 'DDD', 'MIM'];

function eye(l: Img, x: number, y: number, m: Mood, f: FaceLook, far: boolean, out: number, side = false, mad = 0): void {
  const [L, D, M, I] = f.eye, wide = f.wide ?? 1;
  if (l.s === 1) {
    const x0 = Math.round(x) - (far ? 1 : 2), y0 = Math.round(y) - 3;
    if (m === 'open' && f.calm && side && mad < 1) { l.stamp(x0, y0, EYE_SIDE, { L, D, M, I, W: WHITE }); return; }
    if (m === 'open' && mad === 1 && !side) l.stamp(x0, y0, far ? ['.LL'] : [out < 0 ? 'LL..' : '..LL'], { L });
    if (m === 'open') { l.stamp(x0, y0 + (wide < 0.9 || f.calm ? 1 : 0), f.calm ? (far ? FAR_CALM : EYE_CALM) : wide < 0.9 ? (far ? FAR_SHORT : EYE_SHORT) : far ? FAR : EYE, { L, D, M, I, W: WHITE }); if (f.lashes) l.set(out > 0 ? x0 + (far ? 3 : 4) : x0 - 1, y0 + (f.calm ? 2 : 1), L); return; }
    const rows = m === 'happy' ? ['.LL.', 'L..L'] : m === 'hurt' ? (out < 0 ? ['L...', '.LL.', 'L...'] : ['...L', '.LL.', '...L']) : ['L..L', '.LL.'];
    l.stamp(x0, y0 + 2, rows, { L }); return;
  }
  const rx = far ? 2.1 : 2.7, ry = 3.7 * wide, lid = !f.calm ? -2 : mad === 1 ? -0.2 : mad > 0.5 ? -0.34 : mad > 0 ? -2 : side ? -0.62 : -0.34, slant = mad === 1 ? 0.42 * out * (side ? 1 : -1) : 0;
  if (m !== 'open') {
    const a = (t: number): [number, number] => m === 'happy' ? [x + (t - 0.5) * 2 * rx, y + 0.8 - Math.sin(t * Math.PI) * 2] : m === 'hurt' ? [x - out * (Math.abs(t - 0.5) * 4 - 1) * -rx * 0.8, y + (t - 0.5) * 4] : [x + (t - 0.5) * 2 * rx, y + 0.6 + Math.sin(t * Math.PI) * 1.5];
    for (let t = 0; t <= 1; t += 0.02) l.disc(...a(t), 0.42, L);
    if (f.lashes && m !== 'hurt') l.hair(...a(out > 0 ? 1 : 0), a(out > 0 ? 1 : 0)[0] + out * 1.1, a(0)[1] - 0.7, L);
    return;
  }
  l.fill(x - rx, y - ry, x + rx, y + ry, (px, py) => {
    const u = (px - x) / rx, v = (py - y) / ry;
    if (u * u + v * v > 1) return null;
    if (v < lid + u * slant) return v > lid + u * slant - 0.22 ? L : f.skin[1]!;
    const iu = u / 0.84, iv = (v - 0.04) / 0.95;
    if (iu * iu + iv * iv > 1) return v < -0.35 ? mix(EYE_WHITE, D, 0.35) : EYE_WHITE;
    if (iu * iu + iv * iv > 0.8) return D;
    return v < -0.25 ? D : v < 0.2 ? mix(D, M, (v + 0.25) / 0.45) : v < 0.55 ? M : I;
  });
  if (f.pupil === 'heart') { l.disc(x - 0.62, y + 0.1, 0.72, L); l.disc(x + 0.62, y + 0.1, 0.72, L); l.poly([[x - 1.3, y + 0.4], [x + 1.3, y + 0.4], [x, y + 1.9]], L); }
  else if (f.pupil === 'star') { l.poly([[x, y - 1.6], [x + 0.6, y + 0.2], [x, y + 2], [x - 0.6, y + 0.2]], I); l.poly([[x - 1.6, y + 0.2], [x, y - 0.35], [x + 1.6, y + 0.2], [x, y + 0.75]], I); }
  else l.fill(x - 0.9, y - 1.3 * wide, x + 0.9, y + 1.3 * wide, (px, py) => (((px - x) / 0.9) ** 2 + ((py - y) / (1.3 * wide)) ** 2 <= 1 ? L : null));
  l.disc(x - rx * 0.36, y - ry * 0.4, 0.85, WHITE); l.disc(x + rx * 0.38, y + ry * 0.42, 0.42, WHITE);
  // Pálpebra grossa em cima, fina embaixo
  for (let a = -0.08; a <= 1.08; a += 0.02) { const q = Math.PI * a; l.disc(x - Math.cos(q) * rx * 1.04, y - Math.sin(q) * ry * 1.02, 0.34 + Math.sin(q) * 0.38, L); }
  for (let a = 0.3; a <= 0.7; a += 0.03) l.disc(x - Math.cos(Math.PI * a) * rx, y + Math.sin(Math.PI * a) * ry * 1.02, 0.2, mix(L, f.skin[1]!, 0.45));
  if (f.lashes) { l.hair(x + out * rx, y - ry * 0.35, x + out * (rx + 1.5), y - ry * 0.75, L); l.hair(x + out * rx * 0.85, y - ry * 0.65, x + out * (rx + 0.9), y - ry * 1.05, L); }
}

/** Rosto: bochecha redonda, queixo suave. O cabelo entra depois, por cima. */
export function face(dst: Img, r: Rig, p: Pose, f: FaceLook): void {
  const cx = r.headX + (r.side ? 1.4 : r.turned ? 1.1 : 0), cy = r.headY, soft = !!f.soft && r.side, W = soft ? 8.4 : 9.8, felt = mood(p), m = f.calm && felt === 'happy' ? 'closed' : felt, mad = p.mad ?? 0, big = dst.s > 1;
  part(dst, (l) => {
    l.fill(cx - W - 1, cy - 9, cx + W + 1, cy + 9, (x, y) => {
      const v = (y - cy) / 9, w = v < 0 ? W * Math.sqrt(Math.max(0, 1 - v * v)) : W * Math.pow(Math.max(0, 1 - Math.pow(v, 2.7)), 0.5), d = Math.abs(x - cx);
      if (d > w + (big ? 0 : 0.35)) return null;
      return y < cy - 1.6 || x - cx > w - 1.7 || v > 0.9 ? f.skin[1]! : f.skin[2]!;
    });
    if (soft) l.poly([[cx + W - 1.4, cy + 1.6], [cx + W + 0.7, cy + 3.4], [cx + W - 1.4, cy + 4.4]], f.skin[2]!);
    else if (r.side) { l.poly([[cx + W - 1, cy + 0.4], [cx + W + 1.3, cy + 3.2], [cx + W - 1.2, cy + 4]], f.skin[2]!); l.ball(cx - 3.4, cy + 2, 1.8, 2.4, f.skin); } // de perfil: nariz e orelha
    else if (r.turned) l.ball(cx - 7.4, cy + 1.5, 1.5, 2.2, f.skin);
  }, mix(f.skin[0]!, INK, 0.5));
  part(dst, (l) => {
    const ey = cy + 1.5, eyes: readonly [number, boolean, number][] = r.side ? [[cx + (soft ? 4.4 : 5.6), false, 1]] : r.turned ? [[cx - 0.6, false, -1], [cx + 6.6, true, 1]] : [[cx - 4.8, false, -1], [cx + 4.8, false, 1]];
    for (const [x, far, out] of eyes) {
      if (f.only && out < 0) continue;
      eye(l, x, ey, m, f, far, out, r.side, mad);
      const by = ey - 4.6 * (f.wide ?? 1) - (big ? 0.8 : 0) - (p.glow > 0.7 ? 0.6 : 0), tilt = m === 'hurt' || p.sad ? 1 : f.calm ? (mad === 1 ? -1.1 : 0.1) : (f.wide ?? 1) < 0.9 ? -0.7 : 0.3;
      if (big) l.hair(x - 1.8, by + (out < 0 ? tilt : -tilt), x + 1.8, by + (out < 0 ? -tilt : tilt), f.brow);
    }
    const blush = f.blush;
    if (blush) for (const x of r.side ? [cx + (soft ? 2 : 2.8)] : r.turned ? [cx - 4, cx + 7.8] : [cx - 7, cx + 7]) {
      if (big) { l.fill(x - 2.2, cy + 4, x + 2.2, cy + 6.6, (px, py) => (((px - x) / 2.1) ** 2 + ((py - cy - 5.3) / 1.2) ** 2 <= 1 ? [blush[0], blush[1], blush[2], 130] : null)); for (const o of [-0.8, 0.3]) l.hair(x + o, cy + 5.6, x + o + 0.5, cy + 4.9, blush); }
      else { l.set(x, cy + 5, blush); l.set(x + (x < cx ? 1 : -1), cy + 5, blush); }
    }
    const mx = cx + (r.side ? (soft ? 5.6 : 7) : r.turned ? 3.4 : 0), my = cy + 6.2, c = f.mouth ?? hex('#7a2b33'), loud = m === 'hurt' || (!f.calm && (p.glow > 0.7 || m === 'happy'));
    if (big) {
      if (loud) { l.fill(mx - 1.7, my - 0.6, mx + 1.7, my + 1.9, (x, y) => (((x - mx) / 1.6) ** 2 + ((y - my + 0.5) / 2.2) ** 2 <= 1 && y > my - 0.5 ? (y > my + 0.8 ? hex('#e8788a') : c) : null)); }
      else if (p.sad) for (let t = -1; t <= 1; t += 0.05) l.disc(mx + t * 1.3, my + 0.7 - 0.8 * (1 - t * t), 0.25, c);
      else if (f.rest === 'cat') for (const s of [-1, 1]) for (let t = 0; t <= 1; t += 0.05) l.disc(mx + s * t * 1.7, my + Math.sin(t * Math.PI) * 0.75, 0.24, c);
      else if (f.calm && r.side) for (let t = -1; t <= 0.6; t += 0.05) l.disc(mx + t * 1.5, my + (mad === 1 ? 0.55 * t * t : mad > 0 ? 0.3 : 0.75 * (1 - ((t - 0.4) / 1.4) ** 2)), 0.25, c);
      else for (let t = -1; t <= 1; t += 0.05) l.disc(mx + t * (f.calm ? 1.15 : 1.5), my + (f.rest === 'flat' ? 0 : (f.calm ? 0.5 : 0.8) * (1 - t * t)), 0.25, c);
    } else if (loud) { l.rect(mx - 1, my, 2, 2, c); } else if (f.calm) { l.set(Math.round(mx) - 1, Math.round(my), c); l.set(Math.round(mx), Math.round(my), c); if (mad < 1 || r.side) for (const k of mad === 1 ? [1] : r.side ? [-2] : [-2, 1]) l.set(Math.round(mx) + k, Math.round(my) - 1, mix(c, f.skin[2]!, 0.3)); } else if (f.rest === 'flat') l.line(mx - 1, my, mx + 0.5, my, c); else l.stamp(Math.round(mx) - 2, Math.round(my) - 1, ['M..M', '.MM.'], { M: c });
  }, null);
}

/** Calota do cabelo, com o anel de brilho do anime. */
export function cap(l: Img, r: Rig, hair: Ramp, o: { rx?: number; ry?: number; line?: number; nape?: boolean } = {}): void {
  const rx = o.rx ?? 11, ry = o.ry ?? 10.6, cx = r.headX - (r.side ? 0.8 : 0), cy = r.headY - 1, line = o.line ?? -3.5, top = hair.length - 1, mid = Math.max(1, top - 1);
  l.fill(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => {
    const u = (x - cx) / rx, v = (y - cy) / ry;
    if (u * u + v * v > 1) return null;
    if (r.dir === 'rear' && o.nape !== false && u > 0.6 && v > 0.1) return null; // sobra a bochecha
    if (!r.back && y > cy + line + (r.turned && o.nape !== false && x < cx - (r.side ? 1 : 5) ? 7 : 0) + Math.abs(u) ** 3 * 4) return null;
    const ring = v + 0.5 - u * u * 0.34 + Math.sin(x * 2.1) * 0.035;
    if (Math.abs(ring) < 0.09 && Math.abs(u + 0.12) < 0.62) return hair[top]!;
    return u > 0.62 || v > 0.55 ? hair[mid - 1]! : hair[mid]!;
  });
}

/** Franja: mechas que descem do alto da testa. `spec`: [x na raiz, x na ponta, y na ponta, grossura]. */
export function fringe(l: Img, r: Rig, hair: Ramp, spec: readonly (readonly [number, number, number, number])[], sway = 0): void {
  // Na arena a franja sobe e afina para sobrar olho
  const small = l.s === 1;
  for (const [a, b, y0, w0] of spec) { const y = small && y0 < 2 ? y0 - 2.6 : y0, w = small ? w0 * 0.82 : w0; l.lock(r.headX + a, r.headY - 8.5, r.headX + (a + b) / 2 + (b - a) * 0.35, r.headY - 5, r.headX + b + sway * 0.3, r.headY + y, w, hair, 0.25); }
}

export interface Dress { ramp: Ramp; w0?: number; w1?: number; bottom?: number; curve?: number; folds?: number; ragged?: number; hem?: RGBA; light?: number }
/** Vestido, manto ou casaco em sino, dos ombros até `bottom`. */
export function dress(l: Img, r: Rig, p: Pose, d: Dress): void {
  const bottom = (d.bottom ?? -2) * (1 - p.fall * 0.5) + Math.min(0, r.by) * 0.5, w1 = (d.w1 ?? 11) + p.flare * 0.8 + p.fall * 5;
  bell(l, { x: 0, top: r.shY, bottom, w0: d.w0 ?? 4.5, w1, curve: d.curve ?? 1.2, lean: r.lx, sway: p.sway - (r.side ? 1.5 : 0), ramp: d.ramp, folds: d.folds ?? 4, phase: p.ph + p.sway, ragged: d.ragged ?? 0, light: d.light ?? 0 });
  const hem = d.hem;
  if (hem) l.fill(-w1 - 4, bottom - 6, w1 + 4, bottom + 2, (x, y) => { const u = (x - p.sway + (r.side ? 1.5 : 0)) / w1, edge = bottom - Math.abs(u) ** 3 * 2.5; return Math.abs(u) <= 0.97 && y > edge - 1.6 && y <= edge - 0.4 ? hem : null; });
}

/** Em 3/4 de costas ainda se vê a curva da bochecha e a ponta do cílio. */
export function cheek(dst: Img, r: Rig, skin: Ramp, lash: RGBA, x = 8, y = 2.4): void {
  if (r.dir !== 'rear') return;
  part(dst, (l) => l.ball(r.headX + x, r.headY + y, 2.8, 4.6, skin), mix(skin[0]!, INK, 0.5)); part(dst, (l) => l.hair(r.headX + x + 2.4, r.headY + y - 1.6, r.headX + x + 3.4, r.headY + y - 2.4, lash), null);
}

export function legs(dst: Img, r: Rig, p: Pose, leg: Ramp, boot: Ramp): void {
  if (p.fall > 0.6) return;
  const [vx, vy] = stride(r.dir, p), toe = r.side ? 2 : r.diag ? 1.3 : 0;
  for (const s of [-1, 1]) part(dst, (l) => {
    const st = s * p.foot, x = s * (r.side ? 2.2 : r.diag ? 3 : 3.6) + st * vx * 4.6, y = st * vy * 3.4, up = st > 0.2 ? 2.2 : 0;
    l.limb(s * 2, -8 + r.by, x, -3 - up + y, 2, 1.9, leg); l.limb(x, -2.6 - up + y, x + toe, -1.2 - up + y, 2.5, 2.3, boot);
  });
}

/** Manga e mão. `s` é o lado: -1 livre, 1 cajado. Com `grip`, o ângulo do cajado, a mão se fecha em volta dele em (x + 1.3, y). */
export function arm(dst: Img, r: Rig, s: number, x: number, y: number, sleeve: Ramp, skin: Ramp, cuff = 3.2, trim?: RGBA, grip?: number): void {
  const sx = s * (r.side ? 1.5 : r.diag ? 3.9 : 4.6) + r.lx, sy = r.shY + 2.5, gx = x + s * 1.3, gy = y; if (grip !== undefined) [x, y] = wrist(gx, gy, [sx, sy], 3.4);
  part(dst, (l) => {
    l.limb(sx, sy, x, y, 2.4, cuff, sleeve);
    if (trim) { const a = Math.atan2(y - r.shY - 2, x - s * 4), n: [number, number] = [-Math.sin(a), Math.cos(a)]; l.line(x + n[0] * cuff, y + n[1] * cuff, x - n[0] * cuff, y - n[1] * cuff, trim); }
  });
  part(dst, (l) => { if (grip === undefined) l.ball(x + s * 1.3, y - 0.3, 1.9, 1.9, skin); else { l.limb(x, y, gx, gy, 1.5, 1.4, skin, -0.05); fist(l, gx, gy, grip - Math.PI / 2, [sx, sy], 2.3, skin); } });
}

/** Coração cheio, com brilho. */
export function heart(l: Img, x: number, y: number, r: number, c: Ramp): void {
  l.fill(x - r * 1.2, y - r * 1.1, x + r * 1.2, y + r * 1.2, (px, py) => {
    const u = (px - x) / r, v = -(py - y) / r + 0.15, q = u * u + v * v - 0.62;
    if (q ** 3 * 1.6 - u * u * v ** 3 > 0) return null;
    return ((u + 0.46) / 0.15) ** 2 + ((v - 0.5) / 0.24) ** 2 < 1 + (l.s < 2 ? 0.6 : 0) ? c[c.length - 1]! : v < -0.35 || u > 0.55 ? c[0]! : c[1]!;
  });
}
