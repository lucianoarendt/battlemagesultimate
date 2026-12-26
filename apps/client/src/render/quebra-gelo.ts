import { FIRE, type Sheet, type V, clamp01, keys, mix, noise } from './mor.ts';

/**
 * O Quebra-Gelo, montado peça por peça a cada quadro. A proa é uma boca de dois maxilares, a barriga é a fornalha, a verga
 * segura a âncora, no convés vai o canhão de arpão e atrás, a hélice. Olha para a direita, com a linha da água em y = 0.
 */
type G = CanvasRenderingContext2D;
export type ShipLimb = 'casco' | 'proa' | 'mandibula' | 'cabine' | 'chamines' | 'verga' | 'canhao' | 'helice';
export interface ShipLoose { x: number; y: number; a?: number; hide?: boolean }
export interface ShipPose {
  /** Segundos. */ t: number; bob: number; /** Arfagem: negativo ergue a proa. */ roll: number;
  /** Abertura da boca, 0 a 1. */ jaw: number; /** Para onde a verga aponta. */ boom: number;
  /** Âncora fora do lugar: posição em relação ao navio. Sem isso, pende da verga. */ anchor?: V | null; swing: number;
  aim: number; /** Ponta do arpão solto na corrente. */ harpoon?: V | null; /** Canhão recuado, 0 a 1. */ kick: number;
  /** Voltas da hélice e o quanto ela sai da água. */ prop: number; lift: number;
  smoke: number; /** Portas da fornalha, 0 a 1. */ open: number; heat: number; /** 0 apagados, 1 âmbar, 2 em brasa. */ eyes: 0 | 1 | 2;
  rips: 0 | 1 | 2; whistle: number; /** Até onde o casco aparece abaixo da linha da água; o resto fica submerso. */ keel: number;
  /** Gelo agarrado ao casco, 0 a 1. */ ice: number; loose?: Partial<Record<ShipLimb, ShipLoose>>;
}
export const SHIP: ShipPose = { t: 0, bob: 0, roll: 0, jaw: 0.12, boom: -0.7, swing: 0, aim: -0.12, kick: 0, prop: 0, lift: 0, smoke: 0.5, open: 0, heat: 0.7, eyes: 1, rips: 0, whistle: 0, keel: 7, ice: 0 };
/** Onde cada peça se prende no casco. */
const AT = { proa: [60, -2], jaw: [62, 6], cabine: [-22, -51], verga: [22, -58], canhao: [58, -66], helice: [-104, -2], forno: [-2, -19], chamine: [[-78, -48], [-60, -49]] } as const;
const BOOM = 88;

export function drawShip(g: G, sheet: Sheet, p: ShipPose): void {
  const { img, meta, k } = sheet;
  const part = (id: string, [x, y]: V, a = 0, sx = 1, sy = sx, f = 0): void => {
    const m = meta[id.startsWith('mor_') ? id : `nau_${id}`]; if (!m) return;
    g.save(); g.translate(Math.round(x * k) / k, Math.round(y * k) / k); if (a) g.rotate(a); g.scale(sx / k, sy / k); g.drawImage(img, m.x + f * m.w, m.y, m.w, m.h, -m.ax, -m.ay, m.w, m.h); g.restore();
  };
  const block = (x: number, y: number, s: number, c: string): void => { g.fillStyle = c; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), Math.ceil(s), Math.ceil(s)); };
  const loose = (l: ShipLimb, draw: () => void): void => { const o = p.loose?.[l]; if (o?.hide) return; g.save(); if (o) { g.translate(o.x, o.y); if (o.a) g.rotate(o.a); } draw(); g.restore(); };
  const chain = (a: V, b: V, sag: number): void => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(d / 7)), dir = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let i = 0; i <= n; i++) { const q = i / n; part('mor_elo', [mix(a[0], b[0], q), mix(a[1], b[1], q) + Math.sin(q * Math.PI) * sag], dir, 1, 1, i % 2); } };
  const c = Math.cos(p.roll), s = Math.sin(p.roll), out = ([x, y]: V): V => [x * c - y * s, x * s + y * c + p.bob];

  g.save(); g.beginPath(); g.rect(-700, -700, 1400, 700 + p.keel); g.clip(); // o que está debaixo da água não se vê
  g.translate(0, p.bob); g.rotate(p.roll);
  for (const [i, [x, y]] of AT.chamine.entries()) for (let n = 0; n < 7; n++) { const q = (p.t * (0.5 + p.smoke * 0.35) + n / 7 + i * 0.5) % 1; g.globalAlpha = Math.min(1, p.smoke) * 0.6 * (1 - q); block(x - q * 46 + Math.sin(p.t * 2 + n * 2 + i) * 5, y - 62 - q * (44 + p.smoke * 34), (7 + q * 20) * (0.7 + p.smoke * 0.4), q < 0.12 && p.smoke > 0.7 ? '#ff8a2a' : n % 2 ? '#3a3640' : '#57515c'); } g.globalAlpha = 1;
  loose('helice', () => { const a = p.prop, y = AT.helice[1] - p.lift * 14; part('helice', [AT.helice[0], y], a, 1); g.globalAlpha = 0.25; if (p.prop) part('helice', [AT.helice[0], y], a + 0.4, 1.02); g.globalAlpha = 1; });
  loose('chamines', () => { for (const [i, at] of AT.chamine.entries()) part('chamine', at, 0, i ? 0.9 : 1, (i ? 0.9 : 1) * (1 + Math.sin(p.t * 9 + i * 2) * 0.02 * p.smoke)); });
  loose('cabine', () => { part('cabine', AT.cabine); part('apito', [AT.cabine[0] - 8, AT.cabine[1] - 63], Math.sin(p.t * 50) * 0.08 * p.whistle, 1 + p.whistle * 0.15); if (p.whistle > 0) for (let n = 0; n < 9; n++) { const q = (p.t * 2 + n / 9) % 1; g.globalAlpha = p.whistle * (1 - q); block(AT.cabine[0] - 8 + (n % 2 ? 1 : -1) * q * 26, AT.cabine[1] - 92 - q * 40, 5 + q * 12, '#ffffff'); } g.globalAlpha = 1; });
  loose('mandibula', () => { part('mandibula', AT.jaw, p.jaw * 0.42); });
  // a fornalha, por trás das portas, respira
  loose('casco', () => {
    part('casco', [0, 0], 0, 1, 1, p.rips); const [fx, fy] = AT.forno, step = 3;
    g.fillStyle = '#140808'; g.beginPath(); g.ellipse(fx, fy, 26, 21, 0, 0, 7); g.fill();
    for (let x = -24; x <= 24; x += step) for (let y = -18; y <= 17; y += step) {
      if ((x / 25) ** 2 + (Math.min(0, y) / 19) ** 2 > 1) continue; const h = (y + 18) / 35, v = p.heat * (0.35 + h * 0.75 - Math.abs(x) / 70) + 0.2 * Math.sin(x * 0.35 + p.t * 8) * Math.sin(y * 0.24 + p.t * 12) - 0.08 + noise(Math.floor(p.t * 14) * 7 + x * 3 + y) * 0.12;
      if (v > 0.15) { g.fillStyle = FIRE[Math.min(3, Math.floor(v * 3.1))]!; g.fillRect(fx + x - 1, fy + y - 1, step + 0.6, step + 0.6); }
    }
    const w = Math.max(0.12, 1 - p.open); part('porta', [fx - 25, fy], -p.open * 0.1, w, 1); part('porta', [fx + 25, fy], p.open * 0.1, -w, 1); part('fornalha', [fx, fy]);
  });
  loose('proa', () => {
    const up = -p.jaw * 0.2; part('proa', AT.proa, up); const lamp = (x: number, y: number): V => [AT.proa[0] + x * Math.cos(up) - y * Math.sin(up), AT.proa[1] + x * Math.sin(up) + y * Math.cos(up)];
    part('farol', lamp(40, -38), up, 1, 1, p.eyes);
  });
  let tip: V = [0, 0];
  loose('verga', () => { part('verga', AT.verga, p.boom); tip = [AT.verga[0] + Math.cos(p.boom) * BOOM, AT.verga[1] + Math.sin(p.boom) * BOOM]; if (!p.anchor) { const a = p.swing + Math.sin(p.t * 1.7) * 0.08, end: V = [tip[0] - Math.sin(a) * 16, tip[1] + Math.cos(a) * 16]; chain(tip, end, 0); part('ancora', end, a, 0.86); } });
  loose('canhao', () => { const b: V = [AT.canhao[0] - Math.cos(p.aim) * p.kick * 12, AT.canhao[1] - Math.sin(p.aim) * p.kick * 12]; g.fillStyle = '#2a2d38'; g.fillRect(AT.canhao[0] - 5, AT.canhao[1], 10, 12); if (!p.harpoon) part('arpao', [b[0] + Math.cos(p.aim) * 26, b[1] + Math.sin(p.aim) * 26], p.aim, 0.9); part('canhao', b, p.aim); });
  if (p.ice > 0) for (let i = 0; i < 17; i++) { // dentes de gelo que sobem do lago e agarram o ferro
    const x = -104 + i * 13.5, h = (14 + noise(i + 3) * 34) * clamp01(p.ice * 1.6 - noise(i) * 0.6); if (h < 2) continue; g.globalAlpha = 0.9;
    g.fillStyle = '#4f97c4'; g.beginPath(); g.moveTo(x - 9, 14); g.lineTo(x + (noise(i + 8) - 0.5) * 8, 8 - h); g.lineTo(x + 9, 14); g.fill(); g.fillStyle = '#d8f5fd'; g.beginPath(); g.moveTo(x - 9, 14); g.lineTo(x + (noise(i + 8) - 0.5) * 8, 8 - h); g.lineTo(x - 1, 14); g.fill(); g.globalAlpha = 1;
  }
  g.restore();
  if (p.keel < 16) for (let i = 0; i < 24; i++) { const x = -104 + i * 9.4 + Math.sin(p.t * 3 + i) * 2, w = 6 + 4 * Math.sin(p.t * 5 + i * 1.7); g.fillStyle = i % 3 ? '#d8f0ff' : '#ffffff'; g.fillRect(Math.round(x), Math.round(p.keel - 2 + Math.sin(p.t * 4 + i * 0.9) * 1.5), Math.max(2, w), 3); } // espuma
  // fora do casco: a corrente da âncora e a do arpão
  if (p.anchor) { chain(out(tip), p.anchor, 6); part('ancora', p.anchor, Math.atan2(p.anchor[1] - out(tip)[1], p.anchor[0] - out(tip)[0]) - Math.PI / 2); }
  if (p.harpoon) { const b = out([AT.canhao[0] + Math.cos(p.aim) * 34, AT.canhao[1] + Math.sin(p.aim) * 34]); chain(b, p.harpoon, 4); part('arpao', p.harpoon, Math.atan2(p.harpoon[1] - b[1], p.harpoon[0] - b[0])); }
}

/** Navegando, balança com a água; andando, a proa sobe e desce mordendo. */
export function shipIdle(t: number, go: number): ShipPose { const w = Math.sin(t * (go ? 3.4 : 1.6)); return { ...SHIP, t, bob: w * (go ? 3 : 2), roll: Math.sin(t * (go ? 3.4 : 1.6) - 0.8) * (go ? 0.05 : 0.025), jaw: 0.12 + (go ? 0.3 * Math.max(0, w) : 0.05 * w), boom: -0.7 + Math.sin(t * 0.9) * 0.05, swing: -Math.sin(t * 1.3) * 0.12, prop: t * (go ? 9 : 3), smoke: go ? 0.7 : 0.45, heat: 0.7 + 0.1 * Math.sin(t * 5) }; }
/** Encalhado: a proa no ar, a hélice rodando à toa e a fornalha à mostra. */
export function shipStuck(t: number): ShipPose { const w = Math.sin(t * 23); return { ...shipIdle(t, 0), bob: -14 + w * 0.8, roll: -0.15 + Math.sin(t * 2.6) * 0.02, jaw: 0.7 + 0.25 * Math.sin(t * 7), prop: t * 26, lift: 1, open: 1, heat: 1.15 + 0.15 * Math.sin(t * 9), smoke: 1.1, eyes: Math.floor(t * 8) % 3 ? 2 : 0, keel: 22, boom: -0.5 + w * 0.02 }; }
/** Apito e boca aberta. `k` de 0 a 1. */
export function shipRoar(t: number, k: number): ShipPose { const on = keys(k, [0, 0], [0.25, 0.2], [0.35, 1], [0.8, 1], [1, 0]); return { ...shipIdle(t, 0), roll: keys(k, [0, 0], [0.25, 0.08], [0.4, -0.16], [0.8, -0.12], [1, 0]), bob: keys(k, [0, 0], [0.25, 8], [0.4, -10], [1, 0]) + Math.sin(t * 40) * on, jaw: keys(k, [0, 0.1], [0.25, 0], [0.4, 1], [0.8, 0.9], [1, 0.1]), whistle: on, smoke: 0.5 + on * 0.8, eyes: 2, heat: 0.8 + on * 0.6, open: on * 0.4, boom: -0.7 - on * 0.4 }; }
