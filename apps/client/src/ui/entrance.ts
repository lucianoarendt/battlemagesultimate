import type { MageId } from '@bm/sim';
import { ATLAS } from '../render/assets.ts';

/**
 * A chegada de cada mago, vindo da borda da tela. Tudo é função do tempo `t`: dá para pular, repetir e gravar.
 * Medidas em pontos do cartaz (3 por unidade do desenho). x = 0 é o centro do palco, x negativo é o lado de onde ele vem;
 * o lado direito usa o mesmo desenho espelhado.
 */
const { big } = ATLAS, CELL = ATLAS.frame * big.scale, FX = ATLAS.footX * big.scale, FY = ATLAS.footY * big.scale;
type Anim = keyof typeof big.anims;
type G = CanvasRenderingContext2D;
/** Segundo em que ele pousa e quanto tempo a cena congela nesse quadro. */
export const LANDING: Record<MageId, { land: number; hold: number }> = {
  necromante: { land: 1, hold: 0.1 }, roberson: { land: 1.05, hold: 0.12 }, ignara: { land: 0.62, hold: 0.08 }, nivea: { land: 1, hold: 0.06 },
  voltaire: { land: 0.3, hold: 0.14 }, cronos: { land: 0.85, hold: 0.1 }, amora: { land: 0.84, hold: 0.06 },
};
const POSE_FROM = 4;
export const entranceLength = (m: MageId): number => LANDING[m].land + LANDING[m].hold + (big.anims.select.n - POSE_FROM) / big.anims.select.fps;

const clamp = (v: number): number => Math.max(0, Math.min(1, v)), span = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));
const out = (k: number): number => 1 - (1 - k) ** 3, lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
/** Acaso fixo: o mesmo índice dá sempre o mesmo número. */
const rnd = (i: number): number => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

const tmp = document.createElement('canvas'); tmp.width = tmp.height = CELL;
const tg = tmp.getContext('2d')!;
interface Put { alpha?: number; rot?: number; sx?: number; sy?: number; tint?: string; tk?: number }

class Stage {
  readonly g: G; readonly left: number; private readonly img: HTMLImageElement;
  constructor(g: G, img: HTMLImageElement, left: number) { this.g = g; this.img = img; this.left = left; }
  mage(anim: Anim, f: number, x: number, y: number, o: Put = {}): void {
    const { g } = this, i = big.anims[anim].at + f, sx = (i % big.cols) * CELL, sy = Math.floor(i / big.cols) * CELL;
    let src: CanvasImageSource = this.img, ox = sx, oy = sy;
    if (o.tint) { tg.globalCompositeOperation = 'copy'; tg.globalAlpha = 1; tg.drawImage(src, sx, sy, CELL, CELL, 0, 0, CELL, CELL); tg.globalCompositeOperation = 'source-atop'; tg.globalAlpha = o.tk ?? 1; tg.fillStyle = o.tint; tg.fillRect(0, 0, CELL, CELL); src = tmp; ox = oy = 0; }
    g.save(); g.globalAlpha *= o.alpha ?? 1; g.translate(Math.round(x), Math.round(y)); if (o.rot) g.rotate(o.rot); g.scale(o.sx ?? 1, o.sy ?? 1); g.drawImage(src, ox, oy, CELL, CELL, -FX, -FY, CELL, CELL); g.restore();
  }
  /** Quadradão de pixel, a unidade de todo efeito daqui. */
  dot(x: number, y: number, s: number, c: string, a = 1): void { const q = Math.max(3, Math.round(s / 3) * 3); this.g.globalAlpha = a; this.g.fillStyle = c; this.g.fillRect(Math.round(x / 3) * 3 - (q >> 1), Math.round(y / 3) * 3 - (q >> 1), q, q); this.g.globalAlpha = 1; }
  /** Disco de pixels, achatado por `sy`. */
  blob(x: number, y: number, r: number, c: string, a = 1, sy = 1): void { this.g.globalAlpha = a; this.g.fillStyle = c; for (let j = -Math.ceil(r * sy / 3); j <= r * sy / 3; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - (j * 3 / sy) ** 2)) / 3) * 3; if (w) this.g.fillRect(Math.round(x / 3) * 3 - w, Math.round(y / 3) * 3 + j * 3, w * 2, 3); } this.g.globalAlpha = 1; }
  path(pts: readonly (readonly [number, number])[], c: string, w: number, a = 1): void {
    this.g.globalAlpha = a; this.g.fillStyle = c;
    for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1]!, [x1, y1] = pts[i]!, n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / 3)); for (let k = 0; k <= n; k++) this.g.fillRect(Math.round((x0 + ((x1 - x0) * k) / n) / 3) * 3 - (w >> 1), Math.round((y0 + ((y1 - y0) * k) / n) / 3) * 3 - (w >> 1), w, w); }
    this.g.globalAlpha = 1;
  }
  bolt(x0: number, y0: number, x1: number, y1: number, seed: number, amp: number, w: number, a = 1): void {
    const pts = Array.from({ length: 10 }, (_, i): [number, number] => { const k = i / 9, j = i && i < 9 ? (rnd(seed + i) - 0.5) * amp : 0; return [lerp(x0, x1, k) + j * 0.4, lerp(y0, y1, k) + j]; });
    this.path(pts, '#8fd0ff', w + 12, a * 0.35); this.path(pts, '#ffe95e', w + 3, a); this.path(pts, '#fffde0', Math.max(3, w - 3), a);
  }
  /** Poeira ou faíscas que saltam de um ponto. `k` vai de 0 a 1. */
  spray(x: number, y: number, k: number, n: number, reach: number, colors: readonly string[], o: { up?: number; dir?: number; size?: number; seed?: number } = {}): void {
    if (k <= 0 || k >= 1) return;
    for (let i = 0; i < n; i++) { const q = i + (o.seed ?? 0), v = (0.35 + rnd(q) * 0.65) * reach * out(k), a = (rnd(q + 50) - 0.5) * 2; this.dot(x + (a + (o.dir ?? 0)) * v, y - rnd(q + 90) * (o.up ?? 60) * Math.sin(k * Math.PI * 0.85), (o.size ?? 9) * (1 - k) + 3, colors[i % colors.length]!, 1 - k * k); }
  }
  /** Rastro de vultos na cor dele. */
  trail(anim: Anim, f: number, x: number, y: number, step: number, c: string, n = 4): void { for (let i = n; i > 0; i--) this.mage(anim, f, x - step * i, y, { tint: c, alpha: 0.42 - i * 0.08 }); }
  heart(x: number, y: number, s: number, a = 1): void { for (const [j, row] of ['.XX.XX.', 'XWXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'].entries()) [...row].forEach((ch, i) => { if (ch !== '.') { this.g.globalAlpha = a; this.g.fillStyle = ch === 'W' ? '#ffd9ea' : j > 3 ? '#e0326e' : '#ff5c93'; this.g.fillRect(Math.round(x / 3) * 3 + (i - 3) * s, Math.round(y / 3) * 3 + (j - 3) * s, s, s); } }); this.g.globalAlpha = 1; }
}

/** Quadro da corrida de lado, em ciclo. */
const run = (t: number, fps = 14): number => Math.floor(t * fps) % 4;

const SCENES: Record<MageId, (s: Stage, t: number, land: number) => void> = {
  // Sombras rastejam da lateral, juntam-se numa poça, e dela sobe um vulto. Os olhos acendem antes do resto.
  necromante(s, t, land) {
    const crawl = out(span(t, 0, 0.5)), gone = 1 - span(t, land + 0.1, land + 0.7), from = s.left;
    for (let i = 0; i < 6; i++) {
      const k = clamp(crawl * 1.25 - i * 0.05), y0 = 6 - i * 7, end = lerp(from, -10 + i * 6, k), pts: [number, number][] = [];
      for (let q = 0; q <= 14; q++) { const x = lerp(from, end, q / 14); pts.push([x, y0 + Math.sin(q * 0.9 + i * 2 + t * 7) * (9 - q * 0.35)]); }
      s.path(pts, i % 2 ? '#120a1c' : '#08050d', 15 - i, gone);
      const hx = end, hy = y0 - 6; if (k < 1) for (let d = -1; d <= 1; d++) s.path([[hx, hy], [hx + 12, hy - 6 + d * 9], [hx + 21, hy + d * 12]], '#2b1840', 6, gone); // mãos na frente das sombras
    }
    s.blob(0, 0, 20 + 62 * crawl, '#08050d', gone, 0.24); s.blob(0, 0, 14 + 40 * crawl, '#2a0f3c', gone * 0.7, 0.2);
    const rise = out(span(t, 0.38, 0.82));
    if (t < land && rise > 0) {
      for (const [r, a] of [[105, 0.12], [78, 0.16], [54, 0.2]] as const) s.blob(0, -84 * rise, r * rise, '#8a2a5e', a); // luz ruim atrás do vulto
      s.g.save(); s.g.beginPath(); s.g.rect(-CELL, -CELL, CELL * 2, CELL + 3); s.g.clip(); s.mage('enter', 5, 0, (1 - rise) * 190, { tint: '#07040c', tk: 0.97 }); s.g.restore();
      for (let i = 0; i < 14; i++) { const k = (t * 1.6 + i / 14) % 1; s.dot((rnd(i) - 0.5) * 110, -k * 170 * rise, 9 * (1 - k), '#1a0f28', 1 - k); }
      const lit = span(t, 0.76, 0.84), ey = -108 + (1 - rise) * 190;
      if (lit > 0) for (const x of [-9, 9]) { s.blob(x + Math.sign(x) * 3, ey, 6 * lit, '#ff2020', 0.35); s.dot(x, ey, 6, '#ff3a2a'); s.path([[x, ey], [x + Math.sign(x) * 15 * lit, ey - 6 * lit]], '#ff5a3a', 3, 0.8); }
    }
    // Corvos se desfazem do corpo quando a sombra estoura
    const fly = span(t, land, land + 0.75);
    if (fly > 0 && fly < 1) for (let i = 0; i < 11; i++) {
      const a = -Math.PI * (0.04 + 0.92 * rnd(i + 3)), v = (70 + rnd(i) * 130) * out(fly), x = Math.cos(a) * v, y = -90 + Math.sin(a) * v * 0.75, flap = Math.sin(t * 34 + i * 2) * 9, al = 1 - fly ** 3, d = Math.sign(Math.cos(a)) || 1;
      s.path([[x - 18, y - flap], [x - 6, y - 3], [x, y], [x + 6, y - 3], [x + 18, y - flap]], '#0a0610', 6, al); s.path([[x, y], [x + d * 9, y - 1]], '#0a0610', 6, al); s.dot(x + d * 6, y - 1, 3, '#ff3a2a', al);
    }
  },
  // Só a lanterna na névoa, devagar. Depois a proa, o vulto, e por fim ele ergue o rosto.
  roberson(s, t, land) {
    const k = span(t, 0, land), x = lerp(s.left - 90, 0, 1 - (1 - k) ** 2.2), y = Math.sin(t * 5) * 3, fog = 1 - span(t, land + 0.1, land + 0.8), seen = span(t, 0.42, 0.86);
    for (let i = 0; i < 9; i++) s.blob(lerp(s.left, 130, i / 8) + Math.sin(t * 1.5 + i) * 14, -8 - rnd(i) * 34, 40 + rnd(i + 20) * 34, i % 2 ? '#1c3a38' : '#2c5a50', 0.34 * fog * span(t, 0, 0.2), 0.42);
    if (t < land) {
      s.mage('enter', run(t, 7), x, y, { tint: '#04100e', tk: 1 - seen * 0.8, alpha: 0.35 + seen * 0.65 });
      const lx = x + 104, ly = y - 78 + Math.sin(t * 8) * 3; for (const [r, a] of [[54, 0.1], [36, 0.16], [21, 0.28]] as const) s.blob(lx, ly, r, '#7dff8a', a); s.dot(lx, ly, 15, '#7dff8a'); s.dot(lx, ly, 6, '#f2ffe8');
      for (let i = 0; i < 9; i++) { const q = (t * 1.2 + i / 9) % 1; s.dot(x - 75 - q * 120, 3 + (rnd(i) - 0.5) * 21, 9 * (1 - q), '#8df5c8', (1 - q) * 0.7); }
    }
    // A barca para e a onda segue sem ela
    const w = span(t, land, land + 0.55); if (w > 0 && w < 1) for (let i = 0; i < 22; i++) { const u = i / 21, x0 = 24 + w * 150 + u * 126, h = Math.sin(u ** 1.6 * Math.PI) * 48 * (1 - w); s.path([[x0, 6], [x0 + 6, 6 - h]], '#4fd6a0', 6, (1 - w) * 0.7); s.dot(x0 + 6, 6 - h, 6, '#eafff6', 1 - w); }
    s.spray(40, 0, w, 18, 130, ['#8df5c8', '#eafff6', '#4fd6a0'], { up: 90, dir: 0.5 });
  },
  // Vem num raio que atravessa a lateral e racha a tela onde ele para.
  voltaire(s, t, land) {
    const go = span(t, 0.1, land - 0.04), a = 1 - span(t, land, land + 0.4);
    if (t > 0.04) { s.bolt(s.left - 30, -170, lerp(s.left, 0, go), -60, 1 + Math.floor(t * 20) * 13, 80, 12, a); s.bolt(s.left - 30, -40, lerp(s.left, 0, go), -80, 7 + Math.floor(t * 20) * 17, 60, 6, a * 0.8); }
    if (go > 0 && t < land) { const x = lerp(s.left - 60, 0, go ** 0.7); s.trail('enter', run(t, 30), x, 0, 54, '#ffe95e', 5); s.mage('enter', run(t, 30), x, 0, { sx: 1.18, sy: 0.94 }); }
    const crack = 1 - span(t, land + 0.35, land + 0.95);
    if (t >= land && crack > 0) {
      const flash = 1 - span(t, land, land + 0.12); if (flash > 0) { s.g.globalAlpha = 0.3 * flash; s.g.fillStyle = '#fffbe0'; s.g.fillRect(-2000, -2000, 4000, 4000); s.g.globalAlpha = 1; } // um clarão só, fraco
      const grow = out(span(t, land, land + 0.1));
      for (let i = 0; i < 11; i++) { const q = i * 0.571 + rnd(i) * 0.4, pts: [number, number][] = [[0, -80]]; for (let j = 1; j <= 5; j++) { const d = j * (34 + rnd(i * 7) * 22) * grow, b = q + (rnd(i * 9 + j) - 0.5) * 0.5; pts.push([Math.cos(b) * d, -80 + Math.sin(b) * d]); if (j === 3) s.path([pts[3]!, [Math.cos(b + 0.5) * d * 1.35, -80 + Math.sin(b + 0.5) * d * 1.35]], '#dff2ff', 3, crack * 0.8); } s.path(pts.map(([x, y]) => [x + 3, y + 3]), '#04060f', 6, crack * 0.8); s.path(pts, '#dff2ff', 3, crack); }
      s.spray(0, 0, span(t, land, land + 0.5), 22, 170, ['#ffe95e', '#fffde0', '#8fd0ff'], { up: 110 });
    }
  },
  // Corre soltando fogo, freia tarde demais e volta com uma faísca no nariz.
  ignara(s, t, land) {
    const brake = span(t, 0.4, land), x = t < 0.4 ? lerp(s.left - 60, -34, (t / 0.4) ** 0.85) : lerp(-34, 0, out(brake)) + Math.sin(brake * Math.PI) * 24;
    if (t < land) {
      for (let i = 0; i < 12; i++) { const q = (t * 3 + i / 12) % 1, h = 24 * (1 - q); if (x - q * 190 > s.left - 60) s.path([[x - 24 - q * 170, 0], [x - 30 - q * 170, -h]], ['#ffd76b', '#ff7a2a', '#d62a22'][i % 3]!, 9, 1 - q); }
      if (brake) { s.spray(x + 24, 0, 0.15 + ((t * 6) % 0.7), 12, 90, ['#fff2a4', '#ffb04a', '#ff6a2a'], { dir: 0.9, up: 40, seed: Math.floor(t * 30) }); s.path([[-60, 3], [x, 3]], '#3a1408', 6, 0.7); }
      s.mage('enter', brake ? 4 : run(t, 18), x, brake ? 0 : -Math.abs(Math.sin(t * 28)) * 9, { rot: brake * -0.08 });
    }
    s.spray(0, -70, span(t, land, land + 0.55), 26, 150, ['#fff2a4', '#ffb04a', '#ff6a2a', '#d62a22'], { up: 120, size: 12 });
  },
  // Desliza de lado no gelo, perde o equilíbrio, abana os braços e se ajeita.
  nivea(s, t, land) {
    const glide = span(t, 0, 0.5), slip = span(t, 0.5, 0.86), x = t < 0.5 ? lerp(s.left - 60, 12, 1 - (1 - glide) ** 1.8) : lerp(12, 0, span(t, 0.8, land)), ice = 1 - span(t, land + 0.3, land + 0.9);
    s.path([[s.left - 30, 3], [Math.min(60, x + 50), 3]], '#b8ecfb', 9, ice * 0.8); s.path([[s.left - 30, 0], [Math.min(48, x + 40), 0]], '#ffffff', 3, ice);
    for (let i = 0; i < 9; i++) { const q = s.left + i * 30; if (q < x) s.path([[q, 0], [q + 5, -9 - rnd(i) * 15]], i % 2 ? '#d8f5fd' : '#8fdcf6', 6, ice); }
    if (t < land) {
      const tilt = slip ? Math.sin(slip * Math.PI * 3) * 0.3 * (1 - slip * 0.6) : 0.05;
      s.mage('enter', slip > 0 && slip < 1 ? (Math.floor(t * 12) % 2 ? 4 : 1) : 1, x, slip ? -Math.abs(Math.sin(slip * Math.PI * 3)) * 6 : 0, { rot: tilt });
      if (slip > 0.1 && slip < 0.95) for (const [dx, dy] of [[-54, -132], [51, -138], [66, -108]] as const) s.path([[x + dx, dy], [x + dx * 1.18, dy - 12]], '#d8f5fd', 6, Math.floor(t * 12) % 2 ? 1 : 0.4); // susto
      s.spray(x + 6, 0, 0.1 + ((t * 4) % 0.8), 7, 60, ['#ffffff', '#d8f5fd'], { dir: -0.8, up: 30, seed: Math.floor(t * 12) });
    }
    s.spray(0, -40, span(t, land, land + 0.7), 24, 130, ['#ffffff', '#d8f5fd', '#8fdcf6'], { up: 130, size: 9 });
  },
  // Um relógio abre na lateral. Primeiro passa a sombra dela, adiantada; ela mesma chega depois, atrasada.
  cronos(s, t, land) {
    const px = Math.max(s.left + 66, -150), open = out(span(t, 0, 0.26)) * (1 - span(t, land, land + 0.25)), r = 84 * open, cy = -84;
    if (r > 6) {
      s.blob(px, cy, r, '#0b0618', 0.95); s.blob(px, cy, r * 0.7, '#2a1660', 0.6);
      for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; s.dot(px + Math.cos(a) * r, cy + Math.sin(a) * r, i % 5 ? 6 : 12, i % 5 ? '#c79a3a' : '#ffe9a0'); }
      s.path([[px, cy], [px + Math.cos(t * 14) * r * 0.75, cy + Math.sin(t * 14) * r * 0.75]], '#ffe9a0', 6); s.path([[px, cy], [px + Math.cos(-t * 5) * r * 0.5, cy + Math.sin(-t * 5) * r * 0.5]], '#ffe9a0', 6);
    }
    const walk = (at: number): void => { const k = span(t, at, at + 0.4); if (k <= 0) return; const x = lerp(px, 0, k), ghost = at < 0.3; if (ghost) { if (k < 1 || t < land) s.mage('enter', k < 1 ? run(t, 12) : 5, x, -6, { tint: '#8f6aff', alpha: 0.5 }); } else if (t < land) { for (let i = 1; i < 4; i++) if (x - i * 27 > px) s.mage('enter', run(t - i * 0.05, 16), x - i * 27, 0, { tint: '#b58cff', alpha: 0.3 - i * 0.07 }); s.mage('enter', k < 1 ? run(t, 16) : 4, x, k < 1 ? -Math.abs(Math.sin(t * 24)) * 6 : 0, { alpha: clamp(k * 5) }); } };
    walk(0.18); walk(0.4);
    const ring = span(t, land, land + 0.5); if (ring > 0 && ring < 1) for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2, d = 40 + ring * 120; s.dot(Math.cos(a) * d, -84 + Math.sin(a) * d, i % 3 ? 3 : 9, '#ffe9a0', 1 - ring); }
  },
  // Três pulinhos com corações e um beijo que voa para o outro lado.
  amora(s, t, land) {
    const k = span(t, 0, land), x = lerp(s.left - 60, 0, k), hop = Math.abs(Math.sin(k * Math.PI * 3)), y = -hop * 36, near = 1 - hop;
    for (let i = 0; i < 9; i++) { const at = (i / 9) * land, a = t - at; if (a > 0 && a < 0.9) s.heart(lerp(s.left - 60, 0, at / land) - 12, -30 - a * 90 - rnd(i) * 40, i % 3 ? 3 : 6, 1 - a / 0.9); }
    if (t < land) { s.blob(x, 3, 33 - hop * 12, '#2a0a1a', 0.35, 0.25); s.mage('enter', hop > 0.35 ? 1 : 3, x, y, { sx: 1 + (near > 0.8 ? 0.08 : 0), sy: 1 - (near > 0.8 ? 0.1 : -0.03), rot: Math.sin(k * Math.PI * 6) * 0.05 }); if (near > 0.75) s.spray(x, 0, 0.5, 6, 45, ['#ffd9ea', '#ff9cc4'], { up: 20 }); }
    const kiss = span(t, land + 0.25, land + 0.95); if (kiss > 0 && kiss < 1) { s.heart(54 + kiss * 190, -100 - Math.sin(kiss * Math.PI) * 45, 6 + Math.round(kiss) * 3, 1 - kiss ** 4); for (let i = 1; i < 4; i++) { const q = kiss - i * 0.09; if (q > 0) s.heart(54 + q * 190, -100 - Math.sin(q * Math.PI) * 45, 3, (1 - kiss) * 0.8); } }
    s.spray(0, -60, span(t, land, land + 0.5), 14, 110, ['#ffd9ea', '#ff9cc4', '#ff5c93'], { up: 90 });
  },
};

/** Desenha a chegada no instante `t`, com a origem de `g` nos pés do mago. `left` é onde fica a borda da tela (negativo). */
export function drawEntrance(g: G, img: HTMLImageElement, mage: MageId, t: number, left: number, calm = false): void {
  const { land, hold } = LANDING[mage], s = new Stage(g, img, left);
  // Tranco do pouso
  const bump = t >= land ? Math.max(0, 1 - (t - land) / 0.22) : 0;
  g.save(); if (bump) g.translate(Math.round(Math.sin(t * 90) * bump * 3) * 3, Math.round(Math.cos(t * 70) * bump * 2) * 3);
  const show = (): void => {
    if (t < land) return;
    if (t < land + hold) { s.mage('enter', 5, 0, 0, { sx: 1.05, sy: 0.95 }); return; }
    if (calm) { s.mage('idle', Math.floor((t - land - hold) * 4) % big.anims.idle.n, 0, 0); return; }
    const { n, fps } = big.anims.select; s.mage('select', Math.min(n - 1, POSE_FROM + Math.floor((t - land - hold) * fps)), 0, 0);
  };
  // O efeito fica sempre atrás: nada cobre o rosto de quem chegou.
  SCENES[mage](s, t, land); show();
  g.restore();
}
