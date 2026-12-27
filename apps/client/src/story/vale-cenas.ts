import { sfx } from '../audio/sfx.ts';
import { POSTERS, PROPS } from '../render/assets.ts';
import { type Cine, type Shot, clamp01, ease, mixn, rnd, span } from '../ui/cine.ts';
import { FIRE, embers, shade, sparks } from './mor-cenas.ts';

/**
 * O vale da Companhia, na abertura da Cripta. Mensagem: a luz que ilumina a casa de alguém custou a alma de outro, e quem janta não sabe.
 * Quatro elos, sem corte de sentido: a alma entra no fogo, o fogo gira a roda, a roda acende a lâmpada, e a rua inteira se ilumina.
 */
const { PI } = Math;
const box = (s: Cine, x: number, y: number, w: number, h: number, c: string): void => { s.g.fillStyle = c; s.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
/** Plaquinha de caixão, com um nome gravado que não dá tempo de ler. */
function plate(s: Cine, x: number, y: number, a: number, seed: number): void { const { g } = s; g.save(); g.translate(x, y); g.rotate(a); box(s, -15, -7, 30, 14, '#3a2608'); box(s, -14, -6, 28, 12, '#c29a4a'); box(s, -14, -6, 28, 3, '#f2d68c'); let px = -10; for (let i = 0; px < 8; i++) { const w = 2 + rnd(seed + i) * 4; box(s, px, 0, w, 2, '#57401f'); px += w + 2; } g.restore(); }
export function wheel(s: Cine, x: number, y: number, r: number, teeth: number, a: number, c: readonly [string, string, string]): void {
  const { g } = s; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c[0]; for (let i = 0; i < teeth; i++) { g.rotate((PI * 2) / teeth); g.fillRect(-r * 0.09, -r * 1.14, r * 0.18, r * 0.3); }
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = c[1]; g.beginPath(); g.arc(0, 0, r * 0.88, 0, 7); g.fill(); g.fillStyle = '#0a0709'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(Math.cos(i * 1.2566) * r * 0.54, Math.sin(i * 1.2566) * r * 0.54, r * 0.2, 0, 7); g.fill(); } g.fillStyle = c[2]; g.beginPath(); g.arc(0, 0, r * 0.2, 0, 7); g.fill(); g.restore();
}
/** Janela com alguém jantando: a silhueta leva a colher à boca. */
function supper(s: Cine, t: number, x: number, y: number, k: number, lit: number): void {
  const { g } = s, lift = (Math.sin(t * 2.2) + 1) / 2; g.save(); g.translate(x, y); g.scale(k, k); box(s, -62, -52, 124, 104, '#2a1a14'); box(s, -56, -46, 112, 92, '#0a0e1a'); g.beginPath(); g.rect(-56, -46, 112, 92); g.clip();
  g.globalAlpha = lit; box(s, -56, -46, 112, 92, '#f0b04a'); box(s, -56, -46, 112, 40, '#ffd98a'); g.globalAlpha = 1; box(s, -1, -46, 2, 14, '#2a1a14'); g.fillStyle = lit > 0.3 ? '#fffbe0' : '#3a3a48'; g.beginPath(); g.arc(0, -27, 6, 0, 7); g.fill();
  g.fillStyle = '#1c1016'; g.strokeStyle = '#1c1016'; g.lineCap = 'round'; g.beginPath(); g.arc(-22, -8, 9, 0, 7); g.fill(); g.beginPath(); g.moveTo(-40, 46); g.quadraticCurveTo(-42, 4, -24, 3); g.quadraticCurveTo(-8, 6, -10, 46); g.fill(); // cabeça e ombros
  const hx = mixn(8, -9, lift), hy = mixn(24, -2, lift); g.lineWidth = 7; g.beginPath(); g.moveTo(-18, 12); g.lineTo(-2, 24); g.lineTo(hx, hy); g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx - 5, hy - 5); g.stroke();
  box(s, -56, 32, 112, 14, '#1c1016'); g.beginPath(); g.arc(14, 28, 11, 0, PI); g.fill(); for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; g.globalAlpha = 0.35 * (1 - q) * lit; g.beginPath(); g.arc(12 + i * 3 + Math.sin(t * 3 + i) * 2, 24 - q * 22, 3 + q * 3, 0, 7); g.fillStyle = '#fff6d0'; g.fill(); } g.restore();
  g.save(); g.translate(x, y); g.scale(k, k); box(s, -2, -52, 4, 104, '#2a1a14'); box(s, -62, -4, 124, 4, '#2a1a14'); box(s, -68, 50, 136, 7, '#4a3024'); g.restore(); s.glow(x, y, 120 * k, '#ffb04a', lit * 0.7);
}

export const valley = (): readonly Shot[] => [
  { // a alma vai para o fogo, e o nome dela cai no monte
    secs: 4.8, fadeIn: 0.9, fadeOut: 0.06, cues: [[0.3, () => sfx('chain')], [1.5, () => sfx('chain')], [3, () => sfx('block')], [3.5, () => { sfx('fire'); sfx('summon'); }]],
    draw(s, t) {
      const { g, W, H } = s, y = H - 58, mx = W * 0.7, k = ease(span(t, 0.2, 3.5)), x = mixn(W * 0.1, mx, k), eat = span(t, 3.3, 3.8), hot = 0.6 + 0.12 * Math.sin(t * 9) + (t > 3.5 ? 0.8 * (1 - span(t, 3.5, 4.8)) : 0);
      g.fillStyle = '#0c0709'; g.fillRect(0, 0, W, H); for (let r = 0; r < H / 20; r++) for (let c = -1; c < W / 40 + 1; c++) { const bx = c * 40 + (r % 2) * 20, d = clamp01(1 - Math.hypot(bx - mx, r * 20 - H * 0.55) / (W * 0.62)); g.globalAlpha = Math.round((d * hot + rnd(r * 31 + c) * 0.05) * 9) / 22; box(s, bx + 1, r * 20 + 1, 38, 18, '#c2502a'); } g.globalAlpha = 1;
      const jaw = (r: number, c: string): void => { g.fillStyle = c; g.beginPath(); g.arc(mx, y - 96, r, PI, 0); g.lineTo(mx + r, y); g.lineTo(mx - r, y); g.fill(); }; jaw(92, '#1a1416'); jaw(86, '#4a3a3a'); jaw(74, '#1a0a08'); jaw(70, '#7a1f0c'); // a boca da caldeira
      g.save(); g.beginPath(); g.arc(mx, y - 96, 70, PI, 0); g.lineTo(mx + 70, y); g.lineTo(mx - 70, y); g.clip(); for (let i = 0; i < 80; i++) { const q = (t * (0.6 + rnd(i) * 0.8) + rnd(i + 7)) % 1; s.dot(mx + (rnd(i + 3) - 0.5) * 140, y - q * 150, 24 * (1 - q), FIRE[i % 3]!, 0.9 * (1 - q)); } g.restore(); s.glow(mx, y - 60, 170, '#ff7a2a', hot);
      box(s, 0, 40, W, 7, '#2a2228'); box(s, 0, 40, W, 2, '#6a5a58'); for (let i = 0; i < 24; i++) box(s, ((i * 46 + t * 60) % (W + 46)) - 46, 47, 14, 5, '#3a3034'); // o trilho dos ganchos
      for (let i = 1; i >= -2; i--) { // a fila: uma na boca, outras atrás
        const sx = x + i * 118 - (i > 0 ? 40 : 0); if (i > 0 || sx < -60) continue; const own = i === 0 ? 1 - eat : 0.75, sw = Math.sin(t * 2.4 + i) * 4, sy = y - 26; g.save(); g.globalAlpha = i === 0 ? 1 - eat : 1; g.strokeStyle = '#6a5a58'; g.lineWidth = 2; g.beginPath(); g.moveTo(sx, 48); g.lineTo(sx + sw, sy - 74); g.stroke(); g.restore();
        s.glow(sx + sw, sy - 34, 70, '#6fb7ff', own * 0.7); s.sprite('props', PROPS[(['alma_dama', 'alma_monge', 'alma_cavaleiro'] as const)[-i]!], (t * 4 + i * 2) % 4, sx + sw, sy, { k: 2 * (1 - eat * (i === 0 ? 0.6 : 0)), alpha: own });
      }
      for (let i = 0; i < 26; i++) plate(s, mx - 172 + (rnd(i) - 0.5) * 92, y + 8 - (1 - Math.abs(rnd(i) - 0.5) * 2) * rnd(i + 5) * 26, (rnd(i + 9) - 0.5) * 1.6, i * 7); // os nomes que já caíram
      box(s, 0, y + 12, W, H, '#070405'); const f = span(t, 2.1, 2.95); if (f > 0) plate(s, mixn(x - 10, mx - 172, f), mixn(y - 78, y - 24, f * f) - Math.sin(f * PI) * 18, f * 6.5, 91);
      embers(s, t, 24, 0.8); if (t > 3.5 && t < 3.56) s.shake(0.7);
    },
  },
  { // uma alma, uma volta
    secs: 2.8, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.15, () => sfx('fuse')], [0.5, () => sfx('clock')], [1.1, () => sfx('clock')], [1.9, () => sfx('block')]],
    draw(s, t) {
      const { g, W, H } = s, x = W * 0.42, y = H * 0.52, a = ease(span(t, 0.3, 1.9)) * PI * 2; g.fillStyle = '#0c0709'; g.fillRect(0, 0, W, H); s.glow(0, H * 0.7, W * 0.5, '#ff7a2a', 0.8 * (1 - span(t, 0.6, 2.4)) + 0.1);
      wheel(s, x + 176, y - 62, 62, 11, -a * 1.9, ['#4a2a18', '#8c5a30', '#d9a23a']); wheel(s, x, y, 118, 20, a, ['#33201a', '#6b4326', '#d9a23a']); const { g: c } = s; c.save(); c.translate(x, y); c.rotate(a); s.glow(0, -96, 20, '#8fd0ff', 1 - span(t, 1.7, 2.4)); s.dot(0, -96, 9, '#e8f8ff', 1 - span(t, 1.7, 2.4)); c.restore(); // a última luz dela dá a volta com a roda
      g.strokeStyle = '#d98548'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 176, y - 62); g.quadraticCurveTo(W * 0.86, y - 20, W + 20, y - 70); g.stroke(); const q = span(t, 1.8, 2.5); if (q > 0) { const px = mixn(x + 176, W + 20, q), py = y - 62 + Math.sin(q * PI) * 18; s.glow(px, py, 40, '#ffe95e', 1); s.dot(px, py, 8, '#fffbe0'); }
    },
  },
  { // a lâmpada acende para quem janta sem saber, e a rua inteira atrás dela
    secs: 7.4, fadeIn: 0.1, fadeOut: 0.6, cues: [[0.5, () => sfx('type')], [2.6, () => sfx('type')], [3.4, () => sfx('type')], [4.2, () => sfx('omen')]],
    lines: [[1.3, 'Toda luz do vale já teve um nome, e ninguém o lê antes de queimar.', 7.1]],
    draw(s, t) {
      const { g, W, H } = s, out = ease(span(t, 2.1, 5.4)), z = mixn(2.3, 0.62, out), on = t > 0.5 ? (t < 0.8 && Math.floor(t * 30) % 2 ? 0.4 : 1) : 0, cx = W / 2, cy = mixn(H * 0.46, H * 0.5, out);
      g.fillStyle = '#0c0e20'; g.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) s.dot(rnd(i) * W, rnd(i + 9) * H * 0.4, 2, '#8a94c8', 0.5 * out);
      g.save(); g.translate(cx, cy); g.scale(z, z); g.translate(-0, -0);
      for (let row = 0; row < 2; row++) for (let i = -5; i <= 5; i++) { // casas: a do meio é a de quem janta
        if (row === 1 && i === 0) continue; const hx = i * 210 + (row ? 0 : 105), hy = row ? 0 : -128, w = 184, top = hy - 84 - rnd(i + row * 20 + 40) * 46, c = row ? '#1c1a30' : '#141428'; box(s, hx - w / 2, top, w, 420, c); g.fillStyle = row ? '#2a2844' : '#1e1d36'; g.beginPath(); g.moveTo(hx - w / 2 - 12, top); g.lineTo(hx, top - 62); g.lineTo(hx + w / 2 + 12, top); g.fill();
        const d = Math.hypot(i, (1 - row) * 1.5), k = clamp01((t - 2.4 - d * 0.34) * 9); for (const wx of [-42, 42]) { box(s, hx + wx - 22, hy - 28, 44, 40, '#0a0e1a'); if (k > 0) { g.globalAlpha = k; box(s, hx + wx - 20, hy - 26, 40, 36, '#ffc45a'); g.globalAlpha = 1; } box(s, hx + wx - 1, hy - 28, 2, 40, c); if (k > 0) s.glow(hx + wx, hy - 8, 60, '#ffb04a', 0.6 * k); }
      }
      box(s, -92, -100, 184, 420, '#24203a'); g.fillStyle = '#34304e'; g.beginPath(); g.moveTo(-104, -100); g.lineTo(0, -168); g.lineTo(104, -100); g.fill(); for (let r = 0; r < 9; r++) box(s, -92, -84 + r * 26, 184, 2, '#1c182e'); supper(s, t, 0, -4, 1, on); g.restore();
      for (let i = 0; i < 5; i++) { const px = W * (0.1 + i * 0.2), h = H * 0.2; for (let n = 0; n < 7; n++) { const q = (t * 0.12 + n / 7 + i * 0.13) % 1; s.dot(px + q * 60, H * 0.16 + h - q * H * 0.34, 14 + q * 34, '#3a3450', 0.35 * (1 - q) * out); } } if (out < 1) shade(s, 0.12 * (1 - out));
    },
  },
];

const WICK = [0.42, 0.62, 0.3, 0.8, 0.5] as const;
/**
 * O Carcereiro espera. Mensagem: há mil anos ele não se mexe, e o passo do morto é o primeiro motivo que teve.
 * As velas se apagam, a poeira e a ferrugem se acumulam, a luz de fora vai e volta. Então, um passo.
 */
export function vigil(wall: (s: Cine, k: number, x: number) => void): Shot {
  const STEP = 6.7;
  return {
    secs: 9, fadeIn: 0.5, fadeOut: 0.06, cues: [[0.4, () => sfx('chain')], [1.6, () => sfx('omen')], [STEP, () => sfx('thud')], [STEP + 0.7, () => { sfx('thud'); sfx('keys'); }], [STEP + 1.3, () => sfx('growl')]],
    lines: [[0.8, 'Foi posto aqui para vigiar um morto que, em mil anos, nunca lhe deu motivo para se levantar.', 6.6]],
    draw(s, t) {
      const { g, W, H } = s, x = W * 0.52, age = span(t, 1, 6.2), woke = t - STEP, eyes = span(woke, 0.9, 1.4), y = H + 66 - ease(span(woke, 1.4, 2.3)) * 26; wall(s, 0.35 * (1 - age * 0.5) + eyes * 0.3, x);
      const sun = (t < 6.2 ? age * age * 26 + t * 0.4 : 26 + 2.5) % 1, bx = mixn(W * 0.9, W * 0.05, sun); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = Math.floor(age * age * 26 + t * 0.4) % 2 ? '#6a86c8' : '#c8a060'; g.globalAlpha = 0.13 * Math.sin(sun * PI) * (woke > 0 ? 0 : 1); g.beginPath(); g.moveTo(W * 0.5 - 14, 0); g.lineTo(W * 0.5 + 14, 0); g.lineTo(bx + 110, H); g.lineTo(bx - 50, H); g.fill(); g.restore(); // dias e noites pela mesma fresta
      s.sprite('posters', POSTERS['carcereiro'], 0, x, y, { tint: '#07070d', tk: mixn(0.62, 0.9, age) - eyes * 0.2 });
      s.g.fillStyle = '#0b0b14'; s.g.globalAlpha = 0.94 * (1 - eyes); s.g.fillRect(x + 25, y - 302, 54, 15); s.g.globalAlpha = 1; // a viseira apagada
      const fall = woke > 0 ? woke : 0; for (let i = 0; i < 150; i++) { const own = clamp01(age * 1.6 - rnd(i) * 0.7), u = rnd(i + 5) * 2 - 1, d = fall * (0.4 + rnd(i + 3)), [dx, dy] = i % 5 === 0 ? [52 + u * 30, -316] : i % 5 < 3 ? [76 + u * 30, -262 + u * u * 26] : [-34 + u * 62, -288 + u * u * 44]; s.dot(x + dx + Math.sin(d * 3 + i) * 4 * Math.min(1, d), y + dy - rnd(i + 8) * 4 * age + d * d * 90, 3 + rnd(i + 2) * 3, i % 3 ? '#6e6a86' : '#8a86a0', own * 0.8 * (1 - span(fall, 0.8, 2))); } // a poeira de mil anos no elmo e nos ombros
      g.save(); g.strokeStyle = '#b8b4cc'; g.lineWidth = 1; g.globalAlpha = 0.5 * span(age, 0.4, 1) * (1 - span(woke, 0, 0.5)); for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(x - 40 - i * 16, y - 250 + i * 14); g.quadraticCurveTo(x - 120, y - 210 + i * 6, x - 190 + i * 9, 0); g.stroke(); } for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(mixn(x - 40, x - 190, i / 5), mixn(y - 250, 0, i / 5)); g.lineTo(mixn(x - 120, x - 145, i / 5), mixn(y - 180, 0, i / 5)); g.stroke(); } g.restore();
      WICK.forEach((life, i) => { const cx = W * [0.12, 0.2, 0.28, 0.8, 0.9][i]!, left = 1 - clamp01((t - 0.2) / (life * 5.4)), h = 6 + 34 * left, cy = H - 52 + (i % 2) * 8; box(s, cx - 7, cy - 3, 14, 6, '#4a4458'); box(s, cx - 4, cy - h, 8, h, '#c8bca0'); box(s, cx - 4, cy - h, 3, h, '#efe6cc'); if (left > 0) { const f = Math.sin(t * 13 + i * 2); s.dot(cx, cy - h - 5, 6, '#ff9a3d'); s.dot(cx + f, cy - h - 8, 4, '#ffe6a0'); s.glow(cx, cy - h - 6, 50, '#ff9a4a', 0.7); } else { const q = t - 0.2 - life * 5.4; for (let n = 0; n < 6; n++) s.dot(cx + Math.sin(q * 3 + n) * 4, cy - h - 6 - q * 40 - n * 5, 4, '#8a86a0', 0.5 * (1 - q)); } });
      if (eyes > 0) { s.glow(x + 52, y - 295, 60, '#4fd6c8', eyes); }
      if ((woke > 0 && woke < 0.06) || (woke > 0.7 && woke < 0.76)) s.shake(0.45); if (woke > 1.4) sparks(s, x - 60, y - 120, woke - 1.4, 10, 90); shade(s, 0.25 * (1 - eyes));
    },
  };
}

/** Etiqueta de preço pregada num tronco. `hit` é o tempo desde a martelada. */
function tag(s: Cine, x: number, y: number, n: string, hit: number): void {
  if (hit < 0) return; const { g } = s; g.save(); g.translate(x, y); g.rotate(Math.sin(hit * 13) * 0.5 * Math.exp(-hit * 3)); g.fillStyle = '#2a1c12'; g.beginPath(); g.moveTo(-21, 7); g.lineTo(-13, -3); g.lineTo(13, -3); g.lineTo(21, 7); g.lineTo(21, 47); g.lineTo(-21, 47); g.fill(); g.fillStyle = '#efe0b8'; g.beginPath(); g.moveTo(-19, 8); g.lineTo(-12, -1); g.lineTo(12, -1); g.lineTo(19, 8); g.lineTo(19, 45); g.lineTo(-19, 45); g.fill(); g.fillStyle = '#b84630'; g.fillRect(-19, 39, 38, 3); g.fillStyle = '#3a2418'; g.font = '16px BattleMages'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Nº', 0, 13); g.font = '20px BattleMages'; g.fillText(n, 0, 28); g.fillStyle = '#c6cbdb'; g.fillRect(-2, -2, 5, 5); g.restore();
}
/** A mata com preço. Mensagem: o que era de todos virou estoque, e uma única árvore ainda não tem dono. */
export function priced(back: (s: Cine, x: number) => void): Shot {
  const HIT = [0.5, 1.2, 1.9, 2.6], TREES = [0, 1, 2, 3, 4] as const;
  return {
    secs: 6.8, fadeIn: 0.3, fadeOut: 0.4, cues: [...HIT.map((at) => [at, () => sfx('block')] as const), ...HIT.map((at) => [at + 1.5, () => { sfx('thud'); sfx('leaves'); }] as const), [5, () => sfx('roots')]],
    lines: [[1, 'e despertou num que já tinha dono.', 4.6]],
    draw(s, t) {
      const pan = ease(span(t, 0.9, 5)) * 560, y = s.H - 40, green = span(t, 4.6, 5.4); back(s, 40 + pan * 0.12); shade(s, 0.28 + green * 0.2);
      for (const i of TREES) {
        const x = s.W * 0.3 + i * 190 - pan, at = HIT[i], a = at === undefined ? 0 : ease(span(t, at + 0.75, at + 1.5)) ** 1.8 * 1.5, last = at === undefined; if (last) s.glow(x, y - 120, 150, '#7dff8a', green);
        s.g.save(); s.g.translate(x, y); s.g.rotate(-a); if (a) { s.g.globalAlpha = 1 - span(t, at! + 2.1, at! + 2.7); } s.sprite('props', PROPS['tall_floresta'], 0, 0, 0, { k: 4, tint: '#141018', tk: last ? 0.3 - green * 0.3 : 0.3 }); if (at !== undefined) tag(s, 0, -86, String(412 + i), t - at); s.g.restore();
        s.sprite('props', PROPS['toco'], 0, x, y + 6, { k: a > 0.05 ? 2.4 : 0.01, tint: '#141018', tk: 0.3 }); if (at !== undefined) { if (t > at && t < at + 0.05) s.shake(0.4); const q = span(t, at + 1.5, at + 2.4); if (q > 0 && q < 1) for (let n = 0; n < 22; n++) s.dot(x - rnd(n) * 300, y - q * 70 * rnd(n + 40), 9 * (1 - q), n % 2 ? '#7a5638' : '#a88050', 1 - q); }
      }
      if (green > 0) for (let i = 0; i < 18; i++) { const q = (t * 0.3 + rnd(i)) % 1; s.dot(s.W * 0.3 + 760 - pan + (rnd(i + 3) - 0.5) * 150, y - q * 220, 4, i % 2 ? '#eaffd8' : '#7dff8a', green * (1 - q)); }
    },
  };
}
