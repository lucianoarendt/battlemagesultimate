import { ZONES, type Zone, secs, spec } from '@bm/sim';
import { type Assets, FX, blit } from './assets.ts';
import type { Lighting } from './lighting.ts';
import { isLawnZone, lawnZoneBody, lawnZoneGround } from './lawn-fx.ts';
import { arcOf } from './dinamo.ts';
import { look } from './looks.ts';
import { BARE } from './ult-view.ts';

type G = CanvasRenderingContext2D;
/** Elipse achatada: áreas no chão vistas de cima com leve inclinação. */
function oval(g: G, x: number, y: number, r: number, squash = 0.88): void { g.beginPath(); g.ellipse(Math.round(x), Math.round(y), Math.max(0, r), Math.max(0, r * squash), 0, 0, Math.PI * 2); }

/** Borda de um aviso: escura por fora, para se ler no gelo, na lava e na neve, e tracejada por dentro. */
function rim(g: G, x: number, y: number, r: number, warn: string, t: number, squash?: number): void {
  g.globalAlpha = 0.45; g.strokeStyle = '#0a0610'; g.lineWidth = 4; oval(g, x, y, r, squash); g.stroke();
  g.globalAlpha = 0.95; g.strokeStyle = warn; g.lineWidth = 2; g.setLineDash([7, 4]); g.lineDashOffset = -t * 1.5; oval(g, x, y, r, squash); g.stroke(); g.setLineDash([]);
}
/** As bordas pequenas vêm às dezenas numa suprema. O tracejado se repete a cada 11 pontos, então 22 desenhos prontos bastam para cada tamanho. */
const STEPS = 22, rings = new Map<string, HTMLCanvasElement>();
function ringOf(r: number, warn: string, t: number): HTMLCanvasElement {
  const i = Math.round(((t * 1.5) % 11) * 2) % STEPS, id = `${r}${warn}${i}`; let c = rings.get(id); if (c) return c;
  c = document.createElement('canvas'); c.width = (Math.ceil(r) + 3) * 2; c.height = (Math.ceil(r * 0.88) + 3) * 2; rim(c.getContext('2d')!, c.width / 2, c.height / 2, r, warn, i / 3);
  if (rings.size > 300) rings.clear(); rings.set(id, c); return c;
}

/** Avisos e áreas no chão, por baixo dos personagens. `t` é o tick fracionário da área. */
export function drawZoneGround(g: G, z: Zone, t: number, mine: boolean, light: Lighting): void {
  const sp = spec(ZONES, z.s), lk = look(z.s), c = lk.c, delay = secs(sp.delay), total = delay + secs(sp.duration);
  if (t <= 0 || sp.scene || sp.at === 'arena') return;
  const warn = mine && !(z.o === 2 && isLawnZone(z.s)) ? c[1]! : '#ff4a4a'; if ((isLawnZone(z.s) || z.s === 'tesoura_poda') && lawnZoneGround(g, z, t, z.o !== 2, light)) return;
  if (z.s.endsWith('_lane')) { // investida: a faixa inteira por onde a máquina vai passar
    if (t >= delay) return;
    const k = t / delay; g.save(); g.translate(Math.round(z.x), Math.round(z.y)); g.rotate(z.a);
    g.globalAlpha = 0.12 + k * 0.14; g.fillStyle = warn; g.fillRect(0, -sp.radius, sp.length! * k, sp.radius * 2);
    g.globalAlpha = 0.4; g.strokeStyle = '#0a0610'; g.lineWidth = 4; g.strokeRect(0, -sp.radius, sp.length!, sp.radius * 2);
    g.globalAlpha = 0.95; g.strokeStyle = warn; g.lineWidth = 2; g.setLineDash([9, 5]); g.lineDashOffset = -t * 3; g.strokeRect(0, -sp.radius, sp.length!, sp.radius * 2); g.setLineDash([]);
    g.lineWidth = 3; for (let d = 30 + ((t * 5) % 44); d < sp.length!; d += 44) { g.globalAlpha = 0.6; g.beginPath(); g.moveTo(d - 8, -sp.radius * 0.5); g.lineTo(d + 4, 0); g.lineTo(d - 8, sp.radius * 0.5); g.stroke(); }
    g.restore(); return;
  }
  if (z.s === 'fence' && t >= delay) { // duas estacas e a corrente entre elas
    const ex = z.x + Math.cos(z.a) * sp.length!, ey = z.y + Math.sin(z.a) * sp.length!, last = Math.min(1, (total - t) / 6); g.globalAlpha = last; for (let i = 0; i < 3; i++) arcOf(g, [z.x, z.y - 14 - i * 11], [ex, ey - 14 - i * 11], Math.floor(t / 2) + i * 5, 5, 1); g.globalAlpha = 1;
    for (const q of [0.1, 0.5, 0.9]) light.add(z.x + (ex - z.x) * q, z.y + (ey - z.y) * q - 16, 70, lk.light, 0.7 * last); return;
  }
  if (sp.length && t >= delay && sp.every) { // metal corrido: um rio curto que vai criando crosta
    const k = (t - delay) / Math.max(1, total - delay), n = Math.ceil(sp.length / 11); g.save(); g.translate(Math.round(z.x), Math.round(z.y)); g.rotate(z.a);
    for (const [w, i] of [[1, 3], [0.82, 2], [0.5, 1]] as const) { g.fillStyle = c[Math.min(c.length - 1, i + (k > 0.8 ? 1 : 0))]!; g.globalAlpha = 0.95; for (let q = 0; q < n; q++) { const r = sp.radius * w * (0.82 + 0.16 * Math.sin(q * 1.9 + t * 0.12)); g.beginPath(); g.ellipse(q * 11 + 14, Math.sin(q * 1.3) * 3, 12, r, 0, 0, 7); g.fill(); } }
    g.fillStyle = '#211a22'; for (let q = 0; q < n * 2; q++) if ((q * 37) % 100 < k * 120) { g.globalAlpha = 0.85; g.fillRect(q * 5.5 + 6, Math.sin(q * 5.1) * sp.radius * 0.7 - 3, 8, 5); } g.restore(); g.globalAlpha = 1;
    for (let d = 30; d < sp.length; d += 60) light.add(z.x + Math.cos(z.a) * d, z.y + Math.sin(z.a) * d, 74, lk.light, 0.6 * (1 - k * 0.5)); return;
  }
  if (z.s === 'anvil_draw' || z.s === 'ship_draw' || z.s === 'dyn_draw') { // o fole ou a hélice puxam: anéis e riscos que correm para dentro
    const on = t >= delay, k = on ? 1 : t / delay; g.save(); g.strokeStyle = on ? (z.s !== 'anvil_draw' ? '#d8f0ff' : '#ffe6c0') : warn; g.lineWidth = 2;
    for (let i = 0; i < 4; i++) { const q = 1 - ((t * (on ? 0.045 : 0.02) + i / 4) % 1); g.globalAlpha = (on ? 0.5 : 0.35) * k * (1 - q * 0.6); oval(g, z.x, z.y, sp.radius * q); g.stroke(); }
    for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 1 - ((t * (on ? 0.05 : 0.02) + ((i * 37) % 50) / 50) % 1), r = sp.radius * q, l = on ? 26 : 12; g.globalAlpha = 0.55 * k * (1 - q * 0.4); g.beginPath(); g.moveTo(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r * 0.88); g.lineTo(z.x + Math.cos(a) * (r + l), z.y + Math.sin(a) * (r + l) * 0.88); g.stroke(); }
    g.restore(); return;
  }
  if (sp.length) {
    const ex = z.x + Math.cos(z.a) * sp.length, ey = z.y + Math.sin(z.a) * sp.length, k = Math.min(1, t / Math.max(1, delay));
    g.strokeStyle = '#0a0610'; g.globalAlpha = 0.3; g.lineWidth = 3 + (1 - k) * sp.radius; g.beginPath(); g.moveTo(z.x, z.y - 14); g.lineTo(ex, ey - 14); g.stroke();
    g.globalAlpha = 0.45 + k * 0.5; g.strokeStyle = warn; g.lineWidth = 1 + (1 - k) * sp.radius; g.setLineDash([6, 4]); g.lineDashOffset = -t * 2;
    g.beginPath(); g.moveTo(z.x, z.y - 14); g.lineTo(ex, ey - 14); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    return;
  }
  if (t < delay) {
    const k = t / delay, squash = z.s.startsWith('frost_nova') ? 1 : undefined; // a Nova mostra o alcance exato, sem achatar
    g.globalAlpha = 0.16 + k * 0.16; g.fillStyle = warn; oval(g, z.x, z.y, sp.radius * k, squash); g.fill();
    const r = sp.radius, ring = r <= 80 ? ringOf(r, warn, t) : null;
    if (ring) { g.globalAlpha = 1; g.drawImage(ring, Math.round(z.x) - ring.width / 2, Math.round(z.y) - ring.height / 2); return; }
    rim(g, z.x, z.y, r, warn, t, squash); g.globalAlpha = 1;
    return;
  }
  const left = Math.min(1, (total - t) / 8), pulse = 0.5 + 0.5 * Math.sin(t * 0.35);
  if (!sp.every) return; // o golpe já caiu; o que sobra é cenário
  light.add(z.x, z.y, sp.radius * 1.5, lk.light, 0.55 * left);
  if (BARE.has(z.s)) { g.globalAlpha = 0.3 * left; g.fillStyle = '#5a1208'; oval(g, z.x, z.y, sp.radius); g.fill(); g.globalAlpha = 1; return; }
  g.save(); g.globalAlpha = 0.32 * left; g.fillStyle = c[c.length - 1]!; oval(g, z.x, z.y, sp.radius); g.fill();
  g.globalAlpha = (0.45 + pulse * 0.3) * left; g.strokeStyle = c[1]!; g.lineWidth = 2; oval(g, z.x, z.y, sp.radius - 1); g.stroke();
  if (z.s === 'time_bubble' || z.s === 'time_bubble_deep') {
    g.globalAlpha = 0.6 * left; g.lineWidth = 1; g.strokeStyle = '#ffdd7a';
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(z.x + Math.cos(a) * sp.radius * 0.82, z.y + Math.sin(a) * sp.radius * 0.72); g.lineTo(z.x + Math.cos(a) * sp.radius * 0.94, z.y + Math.sin(a) * sp.radius * 0.83); g.stroke(); }
    for (const [v, len] of [[0.05, 0.7], [0.012, 0.45]] as const) { const a = t * v; g.beginPath(); g.moveTo(z.x, z.y); g.lineTo(z.x + Math.cos(a) * sp.radius * len, z.y + Math.sin(a) * sp.radius * len * 0.88); g.stroke(); }
  } else {
    // Manchas que giram devagar dentro da área
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + t * 0.025, r = sp.radius * (0.25 + ((i * 37) % 60) / 90); g.globalAlpha = 0.3 * left; g.fillStyle = c[1 + (i % (c.length - 1))]!; oval(g, z.x + Math.cos(a) * r, z.y + Math.sin(a) * r * 0.88, 3 + sp.radius * 0.07 * (1 + Math.sin(t * 0.2 + i))); g.fill(); }
  }
  g.restore();
}

/** Partes altas de uma área, ordenadas com os personagens. */
export function drawZoneBody(g: G, assets: Assets, z: Zone, t: number): void {
  const sp = spec(ZONES, z.s), delay = secs(sp.delay), on = t - delay;
  const total = secs(sp.duration); if (isLawnZone(z.s) && lawnZoneBody(g, assets, z, t)) return;
  switch (z.s) {
    case 'minute_rim': case 'minute_axis': case 'hour_crack': { // o ponteiro passa pelo chão, do eixo à ponta
      const back = z.s === 'minute_rim' ? 96 : 0, life = z.s === 'hour_crack' ? 9 : 5; if (on < 0 || on > life) break; const k = 1 - on / life, w = z.s === 'hour_crack' ? 13 : 7;
      g.save(); g.translate(Math.round(z.x), Math.round(z.y)); g.rotate(z.a); g.globalAlpha = k;
      for (const [q, c] of [[1.5, '#2a1a10'], [1, '#e8c070'], [0.4, '#fff7cf']] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(-back, -w * q); g.lineTo(sp.length! - 26, -w * q); g.lineTo(sp.length! + 10, 0); g.lineTo(sp.length! - 26, w * q); g.lineTo(-back, w * q); g.fill(); }
      if (z.s === 'hour_crack') { g.strokeStyle = '#1a1010'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 12; i++) g.lineTo((sp.length! * i) / 12, ((i * 37 + z.id * 13) % 19) - 9); g.stroke(); }
      g.restore(); break;
    }
    case 'clock_swing': case 'pendulo_sala': { // a lente cruza a sala de uma ponta à outra, com a haste subindo para o escuro
      const q = (t - delay + 9) / 18; if (q < 0 || q > 1) break; const e = 0.5 - Math.cos(q * Math.PI) / 2, x = z.x + Math.cos(z.a) * sp.length! * e, y = z.y + Math.sin(z.a) * sp.length! * e, lift = 26 + (2 * e - 1) ** 2 * 90;
      g.globalAlpha = 0.35; g.fillStyle = '#0a0610'; g.beginPath(); g.ellipse(x, y, 36, 14, 0, 0, 7); g.fill(); g.globalAlpha = Math.min(1, q * 6, (1 - q) * 6); g.strokeStyle = '#2a1a10'; g.lineWidth = 9; const px = z.x + Math.cos(z.a) * sp.length! / 2, py = z.y - 460; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y - lift); g.stroke(); g.strokeStyle = '#e8b84a'; g.lineWidth = 5; g.stroke();
      for (let i = 3; i >= 0; i--) { const b = 0.5 - Math.cos(Math.max(0, q - i * 0.035) * Math.PI) / 2; g.globalAlpha = (i ? 0.2 : 1) * Math.min(1, q * 6, (1 - q) * 6); blit(g, assets.fx, FX['pendulo_disco']!, 0, z.x + Math.cos(z.a) * sp.length! * b, z.y + Math.sin(z.a) * sp.length! * b - 26 - (2 * b - 1) ** 2 * 90, 0, 0.82); } g.globalAlpha = 1; break;
    }
    case 'pocket_watch': { if (on >= 0) break; const k = t / delay, hop = t < 10 ? (1 - t / 10) * 150 : 0, late = -on < 24; blit(g, assets.fx, FX['relogio_bolso']!, Math.floor(k * 11.9), z.x + (late ? Math.sin(t * 2.6) * 2 : 0), z.y - 8 - hop, 0, 1 + (late ? Math.abs(Math.sin(t * 0.5)) * 0.12 : 0)); break; }
    case 'stamp_mark': { const left = -on; if (left > 7 || on > 6) break; g.globalAlpha = on > 0 ? 1 - on / 7 : 1; blit(g, assets.fx, FX['carimbo']!, 0, z.x, z.y - Math.max(0, left) * 22, 0, 1.1); g.globalAlpha = 1; break; }
    case 'fence': { const k = Math.min(1, t / (delay * 0.4)), out = Math.min(1, (delay + total - t) / 6); g.globalAlpha = Math.max(0, out); for (const d of [0, sp.length!]) blit(g, assets.fx, FX['estaca']!, on >= 0 ? 1 : 0, z.x + Math.cos(z.a) * d, z.y + Math.sin(z.a) * d - (1 - k) * 70, 0, 0.9); g.globalAlpha = 1; break; }
    case 'dyn_rod': { const left = -on; if (on >= 0 || left > 9) break; blit(g, assets.fx, FX['estaca']!, 0, z.x, z.y - left * 26, 0, 1); break; }
    case 'drone_mark': case 'sky_bolt': { if (on >= 0) break; g.globalAlpha = 0.1 + 0.12 * (t / delay); g.fillStyle = z.s === 'sky_bolt' ? '#c8f4ff' : '#ffe08a'; g.beginPath(); g.moveTo(z.x - 5, z.y - 210); g.lineTo(z.x + 5, z.y - 210); g.lineTo(z.x + sp.radius, z.y); g.lineTo(z.x - sp.radius, z.y); g.fill(); g.globalAlpha = 1; break; } // o facho de luz que marca
    case 'meteor': case 'meteor_deep': case 'volcano_rock': {
      const fall = Math.min(12, delay * 0.7), left = -on;
      if (on < 0 && left < fall) blit(g, assets.fx, FX['meteor']!, t / 2, z.x + left * 9, z.y - left * 24, 0, z.s === 'volcano_rock' ? 1 : 1.4);
      break;
    }
    case 'dynamite': {
      if (on >= 0) break;
      const k = t / delay, h = Math.sin(Math.min(1, k * 2.2) * Math.PI) * 60, x = z.x + (1 - Math.min(1, k * 2.2)) * -30, y = z.y - h;
      g.save(); g.translate(Math.round(x), Math.round(y) - 5); g.rotate(k < 0.45 ? k * 26 : 0.4); g.fillStyle = '#5c120c'; g.fillRect(-8, -4, 16, 8); g.fillStyle = '#c8352a'; g.fillRect(-7, -3, 14, 3); g.fillStyle = '#f0d9a0'; g.fillRect(-2, -4, 3, 8); g.fillStyle = Math.floor(t / 2) % 2 ? '#fff4c4' : '#ff9a3d'; g.fillRect(8, -6, 4, 4); g.restore();
      break;
    }
    case 'coal_bomb': {
      if (on >= 0) break;
      const k = Math.min(1, (t / delay) * 1.25), y = z.y - 6 - Math.sin(k * Math.PI) * 74, lit = Math.floor(t / (k < 1 ? 3 : 1.5)) % 2 === 0; // chega pelo alto, quica e acende
      g.fillStyle = '#0b090d'; g.beginPath(); g.ellipse(Math.round(z.x), Math.round(y), 9, 8.5, 0, 0, 7); g.fill(); g.fillStyle = '#353442'; g.beginPath(); g.ellipse(Math.round(z.x) - 2, Math.round(y) - 2, 5, 4, 0, 0, 7); g.fill();
      g.fillStyle = lit ? '#fff4c4' : '#ff8a2a'; g.fillRect(Math.round(z.x) + 4, Math.round(y) - 13, 4, 4); g.fillStyle = '#c2380f'; g.fillRect(Math.round(z.x) - 3, Math.round(y) + 1, 6, 2);
      break;
    }
    case 'crane_log': {
      if (on > 7) break;
      const left = Math.max(0, -on); if (left > 16) break;
      const a = ((z.id * 37) % 9 - 4) * 0.11 + left * 0.05; blit(g, assets.fx, FX['tora']!, 0, z.x, z.y - 10 - left * 22 - (on > 0 ? Math.sin((on / 7) * Math.PI) * 9 : 0), a || 0.0001);
      break;
    }
    case 'crypt_rock': {
      const left = -on; if (on >= 0 || left > 14) break;
      const y = z.y - left * 22; g.fillStyle = '#221d33'; g.beginPath(); g.ellipse(z.x, y - 12, 17, 15, 0, 0, 7); g.fill(); g.fillStyle = '#6b6389'; g.beginPath(); g.ellipse(z.x - 3, y - 16, 12, 9, 0, 0, 7); g.fill();
      break;
    }
    case 'heart_rain': {
      const fall = Math.min(13, delay), left = -on;
      if (on < 0 && left < fall) blit(g, assets.fx, FX['heart_drop']!, t / 2, z.x, z.y - left * 20, 0, 1);
      break;
    }
    case 'carta_em_brasa': { // a carta chega acesa, balançando no ar, e fica queimando no chão
      const left = Math.max(0, -on), y = z.y - left * 7, sway = Math.sin(left * 0.35 + z.id) * 16, out = Math.min(1, (total - on) / 10); if (left < 34) { g.save(); g.globalAlpha = Math.max(0, out); g.translate(Math.round(z.x + (on < 0 ? sway : 0)), Math.round(y) - 4); g.rotate(on < 0 ? Math.sin(left * 0.3) * 0.6 : 0.2 + (z.id % 5) * 0.2); g.fillStyle = '#5a1840'; g.fillRect(-11, -8, 22, 16); g.fillStyle = on < 0 ? '#f8ecd4' : '#b08a6a'; g.fillRect(-9, -6, 18, 12); g.fillStyle = '#d8608c'; g.fillRect(-2, -3, 4, 4); g.restore(); }
      if (on >= 0) for (let i = 0; i < 4; i++) blit(g, assets.fx, FX['flame']!, (t / 3 + i * 2 + z.id) % 6, z.x - 20 + i * 13, z.y - 2 + (i % 2) * 9, 0, 0.75 * Math.max(0.05, out)); else if (left < 34) blit(g, assets.fx, FX['flame']!, (t / 2) % 6, z.x + sway, y - 4, 0, 0.6);
      break;
    }
    case 'ribbon': case 'ribbon_deep': {
      if (on >= 0) return;
      const k = Math.min(1, t / 5); // fita em espiral que se fecha
      g.save(); g.lineWidth = 4; g.lineCap = 'round';
      for (const [w, c] of [[5, '#5a1840'], [3, '#ff7aa8']] as const) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i * 0.21 + t * 0.4, r = sp.radius * (i / 60) * k * (1 - Math.max(0, t - 5) / 9); g.lineTo(z.x + Math.cos(a) * r, z.y - 6 + Math.sin(a) * r * 0.7); } g.stroke(); }
      g.restore();
      break;
    }
    case 'ladle_splash': { // o metal vem pelo alto, da ponta da vara
      if (on >= 0) break; const left = Math.min(1, -on / 16); if (left >= 1) break;
      for (let i = 0; i < 4; i++) { g.fillStyle = ['#fff6d0', '#ffd76b', '#ff8a2a', '#c2380f'][i]!; const s = 11 - i * 2; g.fillRect(Math.round(z.x - s / 2 + i * 3), Math.round(z.y - left * 120 - i * 9 - s / 2), s, s); }
      break;
    }
    case 'ember': case 'ember_deep':
      for (let i = 0; i < 4; i++) blit(g, assets.fx, FX['flame']!, (t / 3 + i * 2) % 6, z.x - 12 + i * 8, z.y - 4 + (i % 2) * 6, 0, Math.min(1, (total - on) / 10) * 0.7);
      break;
    default: break;
  }
}
