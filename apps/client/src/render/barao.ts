import { ATLAS, type Assets, type SpriteMeta } from './assets.ts';
import { type Sheet, type V, bend, clamp01, keys, mix, mixv, noise } from './mor.ts';

/**
 * O Barão Caldeira, montado peça por peça a cada quadro. O chão fica em y = 0 e ele tem uns 70 pontos até o cabelo, 86 com a cartola.
 * Ele nunca é espelhado: `dir` vira o corpo, mas a mão direita dele fica sempre à esquerda da tela (à direita, de costas), e é a
 * metade esquerda da máscara que cai. Mãos e pés são pontos do desenho; cotovelos e joelhos saem sozinhos.
 */
type G = CanvasRenderingContext2D;
/** Na ordem dos quadros de `FACES`, em tools/art/baron.ts. */
export const BAR_FACES = ['inteira', 'rachada', 'metade', 'metade_pisca', 'metade_ri', 'nua', 'nua_pisca', 'nua_ri', 'nua_baixa'] as const;
export type BarFace = (typeof BAR_FACES)[number];
/** Punho fechado, mão aberta, dedo que aponta, mão solta. */
export type BarHand = 'punho' | 'aberta' | 'aponta' | 'solta';
const HANDS: readonly BarHand[] = ['punho', 'aberta', 'aponta', 'solta'];
/** As cinco luzes: chama, lágrima, interrogação, ampulheta e lacre. */
export const LIGHTS = ['#ff8a2a', '#e4f6ff', '#ffe95e', '#e8b46a', '#ff4a6a'] as const;
export interface BarPose {
  /** Segundos: fumaça, brasa e pano. */ t: number;
  dir: 1 | -1; /** De costas para quem olha. */ back: boolean; /** Para onde vai o rosto. Sem isto, segue `dir`; 0 é de frente. */ look?: -1 | 0 | 1;
  /** A cintura sai do lugar: agacha, senta, cai. */ hip: V; /** Inclina o tronco, em radianos: positivo vai para a direita da tela. */ lean: number; nod: number; /** Gira os ombros: 1 leva o direito à frente. */ twist: number;
  /** Pés: o da esquerda da tela e o da direita. */ feet: readonly [V, V];
  /** Mãos dele: a direita e a esquerda. */ right: V; left: V; rh: BarHand; lh: BarHand; /** Giro da mão. Sem isto, segue o antebraço. */ ra?: number; la?: number;
  /** Braço que passa por trás do corpo. */ behind: readonly ('right' | 'left')[];
  /** Casaco: 0 fechado, 1 aberto com a caldeira à vista, 2 em mangas de camisa. */ wear: 0 | 1 | 2; /** Cartola: 0 sem, 1 fria, 2 acesa. */ hat: 0 | 1 | 2; /** Tampa da cartola, 0 a 1. */ lid: number; face: BarFace; /** Mãos sem luva. */ bare: boolean;
  /** Fogo do peito, 0 a 1,5. */ heat: number; /** Grelha escancarada. */ open: boolean; /** Brilho de cada encaixe. */ lights: readonly number[];
  /** Tesoura: ângulo da lâmina, abertura de 0 a 1, e se a mão esquerda também segura. `belt`: pendurada no cinto. */ shears: { a: number; open: number; both?: boolean; belt?: boolean } | null;
  /** Ponta da mangueira: na mão esquerda, num ponto do chão, ou recolhida no carretel. */ hose: 'mao' | V | null; /** Carretel nas costas. */ reel: boolean;
  /** Vento no casaco, de -2 a 2. */ wind: number;
  /** Orbe na mão direita: tamanho de 0 a 1 e cor; `cinco` gira as cinco. */ orb: { k: number; c: string } | null;
  /** Não solta fumaça. */ still?: boolean; /** O que ele segura: vai por cima do corpo e por baixo das mãos, em pontos do desenho. */ grip?: (g: G) => void;
}
const HIP = -30, REACH = 10, FIVE = [1, 1, 1, 1, 1] as const, DARK = [0, 0, 0, 0, 0] as const;
/** De pé, de casaco aberto e tesoura na mão, como luta. */
export const BAR: BarPose = { t: 0, dir: 1, back: false, hip: [0, 0], lean: 0, nod: 0, twist: 0, feet: [[-5.5, 0], [5.5, 0]], right: [-16, -26], left: [14, -27], rh: 'punho', lh: 'solta', behind: [], wear: 1, hat: 2, lid: 0, face: 'inteira', bare: false, heat: 0.8, open: false, lights: FIVE, shears: { a: 2.62, open: 0 }, hose: null, reel: true, wind: 0, orb: null };
/** O mesmo homem sem nada que o aumente: no duelo, no banco e na volta. */
export const BAR_PLAIN: BarPose = { ...BAR, wear: 2, hat: 0, lights: DARK, heat: 0.55, shears: null, reel: false, rh: 'solta' };

/** Onde a cintura, os ombros e a base do pescoço estão, nos pontos do desenho. Serve para pôr coisas nele nas cenas. */
export function barAt(p: BarPose): { waist: V; right: V; left: V; neck: V; chest: V; on: (x: number, y: number) => V } {
  const waist: V = [p.hip[0], HIP + p.hip[1]], c = Math.cos(p.lean), s = Math.sin(p.lean), on = (x: number, y: number): V => [waist[0] + x * c - y * s, waist[1] + x * s + y * c], m = p.back ? -1 : 1, tw = p.twist * 7;
  return { waist, on, right: on(-9.4 * m + tw, -15.6 + Math.abs(p.twist) * 0.8), left: on(9.4 * m + tw * 0.35, -15.6), neck: on(p.dir * 0.8, -18.4), chest: on(p.dir * 1.7, -7.4) };
}
/** A palma de cada mão, depois que o braço chegou ao limite. */
export function barHand(p: BarPose, which: 'right' | 'left'): { at: V; a: number; mid: V } {
  const from = barAt(p)[which], to = p[which], out = (which === 'right' ? -1 : 1) * (p.back ? -1 : 1), d = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1, far = Math.min(d, REACH * 2 + 1.6), at: V = [from[0] + ((to[0] - from[0]) * far) / d, from[1] + ((to[1] - from[1]) * far) / d];
  // O cotovelo escolhe o lado de baixo e de fora, sem entrar no chão.
  const [a, b] = [1, -1].map((s) => bend(from, at, REACH, REACH + 1.6, s)), score = (v: V): number => (v[1] > -1.5 ? -99 : v[1]) + v[0] * out * 0.9, arm = score(a!.mid) >= score(b!.mid) ? a! : b!; return { at, a: arm.a2, mid: arm.mid };
}
const glow = (g: G, x: number, y: number, r: number, c: string, a: number): void => { if (a <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = c; for (const q of [1, 0.66, 0.36]) { g.globalAlpha = Math.min(1, a) * 0.2; g.beginPath(); g.arc(x, y, r * q, 0, 7); g.fill(); } g.restore(); };
/** Os gomos da mangueira numa curva que cai com o peso. */
function pipe(g: G, part: (id: string, at: V, a?: number, sx?: number, sy?: number, f?: number) => void, a: V, b: V, sag: number, floor: number): void {
  const n = Math.max(6, Math.round((Math.hypot(b[0] - a[0], b[1] - a[1]) + sag) / 2.6)); for (let i = 0; i <= n; i++) { const q = i / n; part('gomo', [mix(a[0], b[0], q), Math.min(floor, mix(a[1], b[1], q) + Math.sin(q * Math.PI) * sag)], 0, 1, 1, i % 5 === 2 ? 1 : 0); } void g;
}

/** `half`: só o que vai atrás (`tras`) ou só os braços e o que eles seguram (`braços`), para pôr alguém no meio. */
export function drawBarao(g: G, sheet: Sheet, p: BarPose): void {
  const { img, meta, k } = sheet, d = p.dir, { waist, on, neck, chest } = barAt(p), nude = p.bare ? 5 : 0, plain = p.wear === 2;
  const part = (id: string, [x, y]: V, a = 0, sx = 1, sy = 1, f = 0): void => { const m = meta[`bar_${id}`] as SpriteMeta | undefined; if (!m) return; g.save(); g.translate(Math.round(x * k) / k, Math.round(y * k) / k); if (a) g.rotate(a); g.scale(sx / k, sy / k); g.drawImage(img, m.x + f * m.w, m.y, m.w, m.h, -m.ax, -m.ay, m.w, m.h); g.restore(); };
  const gale = Math.max(0, Math.min(4, Math.round(p.wind + Math.sin(p.t * 2.1) * 0.7 + 2))), drop = Math.max(0.2, Math.min(1.05, -waist[1] / 28)); // o pano não entra no chão
  const arm = (which: 'right' | 'left'): void => {
    const from = barAt(p)[which], h = barHand(p, which), a = (which === 'right' ? p.ra : p.la) ?? h.a, kind = HANDS.indexOf(which === 'right' ? p.rh : p.lh), sh = Math.atan2(h.mid[1] - from[1], h.mid[0] - from[0]), held = which === 'right' && p.shears && !p.shears.belt;
    if (held) shears(h.at, p.shears!); part('manga', from, sh, 1, 1, plain ? 1 : 0); part('punho', h.mid, h.a, 1, 1, plain ? 1 : 0); if (!plain) part('ombro', [from[0], from[1] - 1], p.lean + (sh - Math.PI / 2) * 0.16, 1, 1, (which === 'left') !== p.back ? 1 : 0);
    if (held) part('mao', h.at, p.shears!.a + (Math.cos(h.a - p.shears!.a) < 0 ? Math.PI : 0), 1, 1, 4 + nude); else part('mao', h.at, a, 1, Math.cos(a) < 0 ? -1 : 1, kind + nude);
    if (which === 'left' && p.hose === 'mao') part('bico', h.at, a);
    if (which === 'right' && p.orb && p.orb.k > 0) orb([h.at[0] + Math.cos(a) * 5, h.at[1] + Math.sin(a) * 5 - 3], p.orb);
  };
  /** A mão segura o cabo da meia tesoura de cima; o parafuso fica 14 pontos adiante. */
  const shears = ([x, y]: V, s: NonNullable<BarPose['shears']>): void => { const o = s.open * 0.42, hx = -14, hy = 2.2, a = s.a + o, px = x - (Math.cos(a) * hx - Math.sin(a) * hy), py = y - (Math.sin(a) * hx + Math.cos(a) * hy); part('tesoura', [px, py], s.a - o, 1, 1, 1); part('tesoura', [px, py], a, 1, 1, 0); };
  const orb = ([x, y]: V, o: { k: number; c: string }): void => { const r = 5.4 * o.k, n = o.c === 'cinco'; glow(g, x, y, r * 2.6, n ? '#ffd0a0' : o.c, 0.9); if (n) for (let i = 0; i < 5; i++) { const a = p.t * 3 + i * 1.257; g.fillStyle = LIGHTS[i]!; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, r * 0.5, 0, 7); g.fill(); } else { g.fillStyle = o.c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - r * 0.15, y - r * 0.2, r * 0.5, 0, 7); g.fill(); };
  const legs = (): void => { for (const i of [0, 1] as const) { const s = i ? 1 : -1, hip: V = [waist[0] + s * 3, waist[1] + 0.5], [fx, fy] = p.feet[i], leg = [1, -1].map((q) => bend(hip, [fx, fy - 4.6], 13, 12.2, q)).sort((u, v) => v.mid[0] * d - u.mid[0] * d)[0]!; part('coxa', hip, leg.a1); part('canela', leg.mid, leg.a2, leg.reach / 12.2); part('sapato', [fx, fy], 0, 1, 1, p.back ? 2 : d > 0 ? 0 : 1); } };
  const hat = (at: V, a: number): void => {
    if (!p.hat) return; const c = Math.cos(a), s = Math.sin(a), up = (x: number, y: number): V => [at[0] + x * c - y * s, at[1] + x * s + y * c], lit = p.hat === 2, top = up(-d * 0.6, -14), rim = up(-d * 0.6, -36.4);
    part('cartola', top, a, 1, 1, lit ? 1 : 0); part('tampa', up(-d * 0.6 - 8, -36.2), a - p.lid * 1.1); if (!lit) return; glow(g, ...up(-d * 0.6, -17.6), 7, '#ff7a22', p.heat * 0.8);
    if (p.lid > 0.1) glow(g, ...rim, 13, '#ff9a3a', p.lid); if (p.still) return;
    for (let n = 0; n < 6; n++) { const q = (p.t * (0.35 + p.heat * 0.3) + n / 6) % 1, x = rim[0] - d * q * 15 + Math.sin(p.t * 2.4 + n * 2) * 2.4, y = rim[1] - 2 - q * 30, r = 2 + q * 5.4; g.globalAlpha = 0.5 * (1 - q); g.fillStyle = q < 0.16 && p.heat > 0.7 ? '#ff9a3d' : n % 2 ? '#8d8698' : '#b4adba'; g.fillRect(Math.round((x - r / 2) * k) / k, Math.round((y - r / 2) * k) / k, r, r); } g.globalAlpha = 1;
  };
  const reel = on(-d * 7.6, -12.6), front = (w: 'right' | 'left'): boolean => !p.behind.includes(w);

  if (p.back) {
    for (const w of ['right', 'left'] as const) if (!front(w)) arm(w); legs(); if (!plain) part('aba_costas', waist, p.lean * 0.4, 1, drop, gale); part('gola', on(0, -17.4), p.lean, plain ? 0 : 1, 1, d > 0 ? 0 : 1); part('costas', waist, p.lean, 1, 1, plain ? 1 : 0);
    const a = p.lean * 0.5 + p.nod; if (!p.hat) part('topete', neck, a, 1, 1, d > 0 ? 1 : 0); part('cabeca_costas', neck, a); hat(neck, a); for (const w of ['right', 'left'] as const) if (front(w)) arm(w); return;
  }
  if (!plain) part('aba_tras', waist, p.lean * 0.4, 1, drop, gale);
  if (p.reel && !plain) { part('carretel', reel, p.hose ? p.t * 2 : 0); if (p.hose) { const end = p.hose === 'mao' ? barHand(p, 'left').at : p.hose; pipe(g, part, reel, end, p.hose === 'mao' ? 16 : 10, 0); if (p.hose !== 'mao') part('bico', end, Math.PI / 2); } }
  for (const w of ['left', 'right'] as const) if (!front(w)) arm(w);
  legs(); if (!plain) part('gola', on(d * 0.8, -17), p.lean, 1, 1, d > 0 ? 0 : 1);
  part('tronco', waist, p.lean, 1, 1, (d > 0 ? 0 : 3) + p.wear);
  if (p.wear) {
    const z = plain ? 0.86 : 1; part('caldeira', chest, p.lean, z, z, p.open ? 1 : 0); const beat = 0.85 + 0.15 * Math.sin(p.t * 6); glow(g, ...chest, p.open ? 15 : 5, '#ff7a22', p.heat * (p.open ? 0.9 : 0.5) * beat);
    for (let i = 0; i < 5; i++) { const q = p.lights[i] ?? 0; if (q <= 0) continue; const a = p.lean - Math.PI / 2 + (i / 5) * Math.PI * 2, x = chest[0] + Math.cos(a) * 5.7 * z, y = chest[1] + Math.sin(a) * 5.7 * z; g.globalAlpha = clamp01(q); part('luz', [x, y], p.lean, z, z, i); g.globalAlpha = 1; if (q > 1) glow(g, x, y, 3 + q * 3, LIGHTS[i]!, q - 0.6); }
  }
  if (!plain) part('aba', waist, p.lean * 0.5, 1, drop, gale);
  if (p.shears?.belt) { const o: V = on(-8, 3); part('tesoura', [o[0], o[1]], 1.5 + Math.sin(p.t * 2) * 0.05, 0.62, 0.62, 1); part('tesoura', [o[0], o[1]], 1.56 + Math.sin(p.t * 2) * 0.05, 0.62, 0.62, 0); }
  const look = p.look ?? d, a = p.lean * 0.55 + p.nod, f = BAR_FACES.indexOf(p.face); if (!p.hat) part('topete', neck, a, 1, 1, look === 0 ? 2 : look > 0 ? 0 : 1); part(look === 0 ? 'cabeca_f' : look > 0 ? 'cabeca_d' : 'cabeca_e', neck, a, 1, 1, f); hat(neck, a);
  if (p.grip) { g.save(); p.grip(g); g.restore(); }
  // O braço do lado para onde ele olha é o mais longe: vai primeiro.
  for (const w of d > 0 ? (['left', 'right'] as const) : (['right', 'left'] as const)) if (front(w)) arm(w);
  if (p.shears?.both && !p.shears.belt) { const h = barHand(p, 'left'); part('mao', h.at, p.shears.a + (Math.cos(h.a - p.shears.a) < 0 ? Math.PI : 0), 1, 1, 4 + nude); }
}

// ---- poses
/** Uma pose no caminho entre duas: números e pontos deslizam, o resto troca no meio. */
export function barMix(a: BarPose, b: BarPose, k: number): BarPose {
  const q = clamp01(k), late = q >= 0.5 ? b : a; if (q <= 0) return a; if (q >= 1) return b;
  return { ...late, hip: mixv(a.hip, b.hip, q), lean: mix(a.lean, b.lean, q), nod: mix(a.nod, b.nod, q), twist: mix(a.twist, b.twist, q), feet: [mixv(a.feet[0], b.feet[0], q), mixv(a.feet[1], b.feet[1], q)], right: mixv(a.right, b.right, q), left: mixv(a.left, b.left, q), lid: mix(a.lid, b.lid, q), heat: mix(a.heat, b.heat, q), wind: mix(a.wind, b.wind, q), lights: a.lights.map((v, i) => mix(v, b.lights[i] ?? 0, q)), shears: a.shears && b.shears ? { ...late.shears!, a: mix(a.shears.a, b.shears.a, q), open: mix(a.shears.open, b.shears.open, q) } : late.shears, orb: a.orb && b.orb ? { c: late.orb!.c, k: mix(a.orb.k, b.orb.k, q) } : late.orb ? { ...late.orb, k: late.orb.k * Math.abs(q - 0.5) * 2 } : null };
}
/** Parado, com a lâmina baixa. A respiração sobe do peito, e não dos pés. */
export function barIdle(t: number, dir: 1 | -1 = 1, base: BarPose = BAR): BarPose { const b = Math.sin(t * 2.2), x = base.shears ? -15 : -12; return { ...base, t, dir, hip: [0, 0.3 + b * 0.35], lean: dir * 0.03 + b * 0.008, nod: Math.sin(t * 1.1) * 0.03, right: [base.back ? -x : x, (base.shears ? -27 : -25.4) + b * 0.5], left: [base.back ? -12 : 12, -25.4 - b * 0.4], lh: 'solta', heat: base.heat + Math.sin(t * 4.4) * 0.08, feet: [[-5.5 - dir * 0.6, 0], [5.5 - dir * 0.6, dir > 0 ? -0.6 : 0]] }; }
/** Andando. `q` conta passos; o casaco fica para trás. */
export function barWalk(t: number, q: number, dir: 1 | -1 = 1, base: BarPose = BAR, back = false): BarPose {
  const foot = (o: number, x: number): V => { const k = (((q + o) % 1) + 1) % 1; return k < 0.5 ? [x + dir * mix(6.5, -6.5, k * 2), 0] : [x + dir * mix(-6.5, 6.5, k * 2 - 1), -Math.sin((k * 2 - 1) * Math.PI) * 3.4]; }, s = Math.sin(q * Math.PI * 2), hop = Math.abs(s);
  return { ...base, t, dir, back, hip: [dir * 0.6, 0.9 - hop * 1.3], lean: dir * 0.09, nod: -dir * 0.03, twist: s * 0.12 * dir, feet: back ? [[-4, -Math.max(0, s) * 3.4], [4, -Math.max(0, -s) * 3.4]] : [foot(0, -2.2), foot(0.5, 2.2)], right: [(back ? 13 : -13) - s * 3.4 * dir, -26 + hop], left: [(back ? -12 : 12) + s * 3.4 * dir, -26 + hop], wind: -dir * 1.5 + s * 0.4 };
}
/** O berro: ergue a tesoura aberta, e o peito e a cartola soltam fogo. `k` de 0 a 1. */
export function barRoar(t: number, k: number, dir: 1 | -1 = 1): BarPose {
  const on = keys(k, [0, 0], [0.22, 0], [0.36, 1], [0.86, 1], [1, 0]), base = barIdle(t, dir), shake = Math.sin(t * 60) * 0.5 * on;
  return { ...base, hip: [shake, keys(k, [0, 0], [0.2, 4], [0.36, -1], [1, 0])], lean: dir * keys(k, [0, 0], [0.2, 0.2], [0.36, -0.1], [0.86, -0.08], [1, 0]), nod: -dir * 0.12 * on, feet: [mixv(base.feet[0], [-8.5, 0], on), mixv(base.feet[1], [8.5, 0], on)], right: keys<V>(k, [0, base.right], [0.2, [-10, -32]], [0.36, [-18, -62]], [0.86, [-18, -61]], [1, base.right]), left: keys<V>(k, [0, base.left], [0.2, [8, -34]], [0.36, [25, -50]], [0.86, [25, -49]], [1, base.left]), lh: on > 0.4 ? 'aberta' : 'solta', shears: { a: keys(k, [0, 2.62], [0.2, 2.9], [0.36, 4.9], [0.86, 4.95], [1, 2.62]), open: on }, heat: 0.8 + on * 0.7, open: on > 0.5, lid: on, wind: Math.sin(t * 11) * 1.4 * on };
}
/**
 * Poses de cena, sobre uma base que diz a roupa e o rosto (`BAR`, `BAR_PLAIN` ou uma cópia). Todas aceitam os dois lados, mas a mão que age é
 * sempre a mesma: a direita aparece à esquerda da tela. Passe de uma a outra com `barMix`.
 */
export const BAR_POSES = {
  /** Aparando a sebe, de costas: a tesoura abre e fecha na altura do peito. `snip` de 0 a 1. */
  apara: (t: number, dir: 1 | -1, base: BarPose = BAR, snip = Math.max(0, Math.sin(t * 5)) ** 0.6): BarPose => ({ ...barIdle(t, dir, { ...base, back: true }), lean: dir * 0.06, right: [9, -37], left: [-1, -40], rh: 'punho', lh: 'punho', shears: { a: -0.5, open: snip, both: false }, behind: ['right', 'left'] }),
  /** Limpa a lâmina com dois dedos. */
  limpa: (t: number, dir: 1 | -1, base: BarPose = BAR): BarPose => ({ ...barIdle(t, dir, base), right: [-13, -30], shears: { a: 0.2, open: 0 }, left: [9 + Math.sin(t * 3) * 6, -28], lh: 'aponta', la: 2.6, nod: dir * 0.1 }),
  /** Abre o casaco com as duas mãos. */
  abre: (t: number, dir: 1 | -1, base: BarPose = BAR): BarPose => ({ ...barIdle(t, dir, { ...base, shears: null }), right: [-17, -41], left: [17, -41], rh: 'punho', lh: 'punho', ra: 2.9, la: 0.24, lean: -dir * 0.05 }),
  /** O polegar acerta um encaixe torto, e ele olha para baixo. */
  acerta: (t: number, dir: 1 | -1, base: BarPose = BAR): BarPose => ({ ...barIdle(t, dir, { ...base, shears: null }), right: [-5 + Math.sin(t * 4) * 0.6, -37], ra: -0.3, rh: 'aponta', look: 0, nod: 0.06 }),
  /** Põe a cartola. */
  cartola: (t: number, dir: 1 | -1, base: BarPose = BAR): BarPose => ({ ...barIdle(t, dir, { ...base, shears: null }), right: [-15, -61], rh: 'punho', ra: -1, nod: dir * 0.08 }),
  /** O braço estendido para a frente, apontando ou oferecendo. */
  estende: (t: number, dir: 1 | -1, base: BarPose = BAR, rh: BarHand = 'aponta'): BarPose => ({ ...barIdle(t, dir, { ...base, shears: null }), right: [dir * 23 - (dir > 0 ? 8 : 0), -44], ra: dir > 0 ? 0 : Math.PI, rh, twist: dir > 0 ? 0.7 : 0.1, lean: dir * 0.07 }),
  /** O braço no alto, com o orbe, antes de lançar. */
  mira: (t: number, dir: 1 | -1, base: BarPose = BAR, c: string = 'cinco'): BarPose => ({ ...barIdle(t, dir, { ...base, shears: null }), right: [-19, -62], ra: -Math.PI / 2, rh: 'aberta', left: [14, -33], lean: -dir * 0.1, orb: { k: 1, c } }),
  /** As duas mãos no rosto. */
  rosto: (t: number, dir: 1 | -1, base: BarPose = BAR_PLAIN): BarPose => ({ ...barIdle(t, dir, { ...base, shears: null }), right: [-5.5 + dir * 1.6, -53], left: [5.5 + dir * 1.6, -53], rh: 'solta', lh: 'solta', ra: -1.3, la: -1.84, nod: 0.05 * dir, lean: dir * 0.1 }),
  /** Agachado, com a mão na terra. */
  agacha: (t: number, dir: 1 | -1, base: BarPose = BAR_PLAIN): BarPose => ({ ...barIdle(t, dir, { ...base, shears: null }), hip: [-dir * 3, 14], lean: dir * 0.5, nod: -dir * 0.1, feet: [[-7, 0], [7, 0]], right: [dir > 0 ? 12 : -18, -3 + Math.max(0, Math.sin(t * 5)) * -1], rh: 'aberta', ra: Math.PI / 2, left: [dir > 0 ? 17 : -6, dir > 0 ? -5 : -12], lh: 'solta' }),
  /** Deitado de costas, com a cabeça para trás. */
  caido: (t: number, dir: 1 | -1, base: BarPose = BAR_PLAIN): BarPose => ({ ...barIdle(t, dir, { ...base, shears: null }), hip: [0, 23.4], lean: -dir * 1.36, nod: 0, feet: [[dir * 20, 0], [dir * 23, -0.4]], [dir > 0 ? 'right' : 'left']: [-dir * 33, -2.5], [dir > 0 ? 'left' : 'right']: [dir * 2, -4], rh: 'solta', lh: 'solta' }),
  /** Apoiado num cotovelo. `k` é o quanto já subiu. */
  cotovelo: (t: number, dir: 1 | -1, base: BarPose = BAR_PLAIN, k = 1): BarPose => ({ ...barIdle(t, dir, { ...base, shears: null }), hip: [0, 24], lean: -dir * (1.36 - 0.62 * k), nod: dir * 0.2 * k, feet: [[dir * 17, 0], [dir * 22, 0]], [dir > 0 ? 'right' : 'left']: [-dir * 15, -2.6], [dir > 0 ? 'left' : 'right']: [dir * 5, -11] }),
  /** De pé, curvado, com a mão esquerda no joelho e a direita erguida, aberta. `lift` ergue a mão. */
  cansado: (t: number, dir: 1 | -1, base: BarPose = BAR_PLAIN, lift = 1): BarPose => ({ ...barIdle(t, dir, { ...base, shears: null }), hip: [-dir * 2, 4 + Math.sin(t * 3) * 0.5], lean: dir * 0.42, nod: -dir * 0.24, feet: [[-7, 0], [7, 0]], left: [dir > 0 ? 9 : 4, -17], lh: 'solta', la: Math.PI / 2, right: [dir > 0 ? mix(4, 24, lift) : mix(-10, -27, lift), mix(-18, -37, lift)], rh: 'aberta', ra: dir > 0 ? -0.35 : Math.PI + 0.35 }),
  /** Sentado num banco de 13 pontos de altura. */
  senta: (t: number, dir: 1 | -1, base: BarPose = BAR_PLAIN): BarPose => ({ ...barIdle(t, dir, { ...base, shears: null }), hip: [0, 15.6], lean: dir * 0.07, feet: [[dir * 11 - 4, 0], [dir * 11 + 4, 0]], right: [dir * 7 - 5, -16], left: [dir * 7 + 5, -16], rh: 'solta', lh: 'solta' }),
} as const;
/** A folha de um tamanho: 1 no duelo, 1,5 na luta e 3 nas cenas. Nulo enquanto não chegou. */
export const BAR_SHEETS = { 1: 'barao_duelo', 1.5: 'barao', 3: 'barao_perto' } as const;
export type BarSize = keyof typeof BAR_SHEETS;
export function baronSheet(assets: Pick<Assets, 'extra'>, k: BarSize): Sheet | null { const name = BAR_SHEETS[k], img = assets.extra(name); return img ? { img, meta: ATLAS[name] as Record<string, SpriteMeta>, k } : null; }
/** O Barão em pose, com os pés em (x, y). Nas cenas, `k` 3 é a escala dos magos de cartaz. `zoom` aumenta depois disso. */
export function putBarao(g: G, assets: Pick<Assets, 'extra'>, p: BarPose, x: number, y: number, k: BarSize = 3, zoom = 1): void { const sheet = baronSheet(assets, k); if (!sheet) return; g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(k * zoom, k * zoom); drawBarao(g, sheet, p); g.restore(); }
/** Um pouco de acaso estável, para tremores. */
export const jitter = (t: number, i: number): number => noise(Math.floor(t * 20) * 7 + i) - 0.5;
