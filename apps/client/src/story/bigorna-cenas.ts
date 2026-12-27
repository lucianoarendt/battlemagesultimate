import { sfx } from '../audio/sfx.ts';
import { FOES, PROPS } from '../render/assets.ts';
import { ANVIL, type AnvilLimb, type AnvilLoose, type AnvilPose, anvilIdle, stagger, toll } from '../render/bigorna.ts';
import type { V } from '../render/mor.ts';
import { type Cine, type Shot, clamp01, ease, mixn, rnd, span } from '../ui/cine.ts';
import { blast, zoom } from './cripta-cenas.ts';
import { FIRE, embers, shade, shadow, sparks, steam } from './mor-cenas.ts';

/** As cenas da Bigorna. Ela nasce do que a vila forjou, soa, racha e cai. Quem atua é a marionete da luta. */
function pit(s: Cine, x: number, t: number, dark: number): void { s.layer('forja', x); s.glow(s.W * 0.5, s.H * 0.4, s.W * 0.4, '#ff7a2a', 0.35 + 0.08 * Math.sin(t * 5)); shade(s, dark); }
function chain(s: Cine, x: number, y0: number, y1: number, k = 1): void { for (let y = y1; y > y0; y -= 7 * k) s.sprite('foes', FOES['mor_elo'], Math.floor((y1 - y) / (7 * k)), x, y, { k }); }
/** O lago de metal no meio do pátio. */
function pool(s: Cine, x: number, y: number, r: number, t: number): void {
  if (r <= 0) return; const { g } = s; for (const [k, c] of [[1.08, '#1a0a08'], [1, FIRE[3]!], [0.86, FIRE[2]!], [0.6, FIRE[1]!], [0.3, FIRE[0]!]] as const) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r * k * (1 + 0.015 * Math.sin(t * 4 + k * 9)), r * 0.2 * k, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 9; i++) { const q = (t * 0.9 + rnd(i)) % 1; s.dot(x + (rnd(i + 4) - 0.5) * r * 1.5, y - q * 26, 5 * (1 - q), FIRE[i % 3]!, 1 - q); } s.glow(x, y, r * 1.3, '#ff7a2a', 0.8);
}
/** Coisas da vila, em traço simples: portão, arado, berço, panela, ferradura. */
const GOODS: readonly ((g: CanvasRenderingContext2D) => void)[] = [
  (g) => { g.fillRect(-16, -22, 32, 4); g.fillRect(-16, 16, 32, 4); for (let i = -2; i <= 2; i++) g.fillRect(i * 7 - 1, -26, 3, 46); },
  (g) => { g.fillRect(-20, -3, 40, 5); g.beginPath(); g.moveTo(-20, 0); g.lineTo(-30, 18); g.lineTo(-8, 4); g.fill(); g.fillRect(14, -18, 4, 18); g.fillRect(8, -20, 14, 4); },
  (g) => { g.fillRect(-20, -14, 4, 28); g.fillRect(16, -14, 4, 28); g.fillRect(-20, 4, 40, 4); for (let i = -2; i <= 2; i++) g.fillRect(i * 7 - 1, -8, 2, 14); g.lineWidth = 4; g.strokeStyle = g.fillStyle; g.beginPath(); g.arc(0, -8, 28, 0.9, 2.24); g.stroke(); },
  (g) => { g.beginPath(); g.ellipse(0, 4, 17, 14, 0, 0, 3.15); g.fill(); g.fillRect(-19, 0, 38, 5); g.lineWidth = 3; g.strokeStyle = g.fillStyle; g.beginPath(); g.arc(0, 0, 16, 3.3, 6.1); g.stroke(); },
  (g) => { g.lineWidth = 7; g.strokeStyle = g.fillStyle; g.beginPath(); g.arc(0, 0, 13, 2.4, 7); g.stroke(); },
];
function good(s: Cine, i: number, x: number, y: number, a: number, k: number, hot: number): void { const { g } = s; g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(a); g.scale(k, k); for (const [c, o, al] of [['#0c0a10', 2, 1], ['#767d8f', 0, 1], ['#ff8a2a', 0, hot]] as const) { g.save(); g.translate(0, o); g.globalAlpha = al; g.fillStyle = c; GOODS[i % GOODS.length]!(g); g.restore(); } g.restore(); }

const LIMBS: readonly AnvilLimb[] = ['pernas', 'tronco', 'sino', 'martelo', 'tenaz', 'cadinho'];
const only = (keep: Partial<Record<AnvilLimb, AnvilLoose>>): Partial<Record<AnvilLimb, AnvilLoose>> => Object.fromEntries(LIMBS.map((l) => [l, keep[l] ?? { x: 0, y: 0, hide: true }]));
/** Peça que chega de longe e trava com um coice. */
function fly(t: number, at: number, from: V, spin = 0, lead = 0.55): AnvilLoose { const back = 1 - clamp01((t - at + lead) / lead) ** 2.4, hit = Math.max(0, 1 - Math.abs(t - at - 0.07) / 0.12); return { x: from[0] * back, y: from[1] * back + (t > at ? hit * 5 : 0), a: spin * back, hide: t < at - lead }; }
/** Peça que se solta, cai com peso, quica e fica. */
function drop(t: number, at: number, floor: number, dx: number, spin: number): AnvilLoose { const k = t - at; if (k <= 0) return { x: 0, y: 0 }; const land = Math.sqrt(floor / 420), hop = k - land, y = k < land ? 420 * k * k : hop < 0.36 ? floor - Math.sin((hop / 0.36) * Math.PI) * 14 : floor; return { x: dx * Math.min(1, k / (land + 0.3)), y, a: spin * Math.min(1, k / (land + 0.12)) }; }

const AT = { pernas: 1.3, tronco: 2.8, martelo: 4, tenaz: 4.8, cadinho: 5.6, sino: 7 } as const;
const awakening: Shot[] = [
  { // tudo o que a vila fez, para dentro do metal
    secs: 9.2, fadeIn: 0.5, fadeOut: 0.05, cues: [[0.3, () => sfx('chain')], ...[1, 1.8, 2.6, 3.4, 4.2, 5].map((at) => [at + 0.7, () => { sfx('splash'); sfx('fire'); }] as const), [6, () => sfx('chain')], [7.4, () => sfx('bell')]],
    lines: [[0.4, '— Portões, arados, berços. Quinhentos anos de ferro.', 3.4, 'operario'], [3.7, '— Derreta tudo. Menos o sino.', 5.8, 'chefe'], [6, '— Ela vai precisar de voz.', 8.8, 'chefe']],
    draw(s, t) {
      const x = s.W / 2, y = s.H - 52, look = ease(span(t, 5.6, 7)); zoom(s, x, mixn(s.H * 0.56, s.H * 0.36, look), mixn(1.05, 1.4, look), () => {
        pit(s, 60, t, 0.3); pool(s, x, y, 128 + Math.min(26, t * 5), t); s.foe('capataz_walk', 0, s.W * 0.12, y + 12, { k: 2 }); s.foe('capataz_walk', 1, s.W * 0.22, y + 22, { k: 2, tint: '#0c070c', tk: 0.4 });
        for (let i = 0; i < 16; i++) { const at = 0.6 + i * 0.36, q = (t - at) / 1.1; if (q < 0 || q > 1.5) continue; const gx = x + (rnd(i + 2) - 0.5) * 190, fall = clamp01(q) ** 2; if (q < 1) good(s, i, gx, mixn(-40, y - 6, fall), rnd(i) * 3 + q * 2, 1.2, fall * 0.8); sparks(s, gx, y - 8, (q - 1) * 1.1, 16, 120); }
        const hang = Math.sin(t * 1.4) * 0.06, by = s.H * 0.2; chain(s, x - 2, -200, by); s.g.save(); s.g.translate(x, by); s.g.rotate(hang + (t > 7.4 ? Math.sin((t - 7.4) * 9) * 0.22 * Math.exp(7.4 - t) : 0)); s.foe('big_sino', 1, 0, 0, { k: 1 }); s.g.restore(); s.glow(x, by + 40, 90, '#ffe08a', 0.25 + look * 0.3);
      });
      embers(s, t, 40);
    },
  },
  { // uma peça por batida, do chão para o alto; o sino por último
    secs: 9.4, fadeIn: 0.03, fadeOut: 0.05, cues: [[0.2, () => sfx('fire')], ...Object.values(AT).map((at) => [at, () => { sfx('thud'); sfx('block'); }] as const), [2.2, () => sfx('chain')], [AT.tronco, () => sfx('quake')], [AT.cadinho, () => sfx('splash')], [AT.sino + 0.05, () => { sfx('bell'); sfx('judgment'); }], [8.2, () => sfx('ready')]],
    draw(s, t) {
      const x = s.W / 2 - 4, y = s.H - 38, last = Object.values(AT).filter((a) => t >= a).at(-1) ?? -9, kick = Math.max(0, 1 - (t - last) / 0.3), rise = ease(span(t, 0.2, AT.pernas)), wake = span(t, 8.1, 8.7);
      const loose: Partial<Record<AnvilLimb, AnvilLoose>> = { pernas: { x: 0, y: 74 * (1 - rise), hide: t < 0.2 }, tronco: fly(t, AT.tronco, [0, -s.H], 0, 0.5), martelo: fly(t, AT.martelo, [s.W * 0.7, -40], 1.2), tenaz: fly(t, AT.tenaz, [-s.W * 0.7, -30], -1.2), cadinho: fly(t, AT.cadinho, [-60, -s.H * 0.8], -0.4), sino: fly(t, AT.sino, [0, -s.H * 0.55], 0, 1.3) };
      const pose: AnvilPose = { ...ANVIL, t, loose, bob: kick * 9 - wake * 4, lean: kick * 0.04, air: t < AT.tronco ? -0.4 : kick * -0.9 + wake * 0.6 + Math.sin(t * 3) * 0.15, toll: t > AT.sino ? Math.sin((t - AT.sino) * 8) * 0.34 * Math.exp((AT.sino - t) * 1.2) : 0, clap: t > AT.sino ? Math.cos((t - AT.sino) * 8) * 0.4 * Math.exp((AT.sino - t) * 1.2) : 0, heat: t < AT.tronco ? 0.4 : mixn(0.5, 1.3, wake), eyes: t < 8.15 ? 0 : 2, plain: t < 8.1, hammer: [102, -64 + kick * 5], tongs: [-98, -74 + kick * 5] };
      zoom(s, x, s.H - 170, mixn(1.02, 1.3, ease(span(t, 7, 9))), () => {
        pit(s, 60 + t * 2, t, 0.38); pool(s, x, y + 2, 130 * (1 - 0.75 * ease(span(t, 1, 6))), t); shadow(s, x, y + 5, 96 * rise);
        if (t < AT.tronco + 0.4) chain(s, x - 10, -120, y - 170 + (loose.tronco?.y ?? 0)); s.g.save(); s.g.beginPath(); s.g.rect(-200, -400, s.W + 400, 400 + y + 6); s.g.clip(); // as pernas sobem de dentro do metal
        s.anvil(pose, x, y, { tint: '#ff7a1a', tk: 0.7 * (1 - span(t, last + 0.1, last + 1.1)) * (t < 8 ? 1 : 0) + 0.01 }); s.g.restore();
        for (const [id, dx, dy] of [['pernas', 0, -10], ['tronco', 0, -100], ['martelo', 56, -150], ['tenaz', -60, -150], ['cadinho', -40, -210], ['sino', 0, -190]] as const) { const k = t - AT[id]; sparks(s, x + dx, y + dy, k, 40); steam(s, x + dx, y + dy, k, 14, dx < 0 ? -0.6 : dx > 20 ? 0.6 : 0); const f = 1 - span(k, 0, 0.35); if (k >= 0 && f > 0) s.glow(x + dx, y + dy, 120, '#ffe0a0', 2 * f); }
        const ring = t - AT.sino; if (ring > 0 && ring < 1.4) for (let i = 0; i < 3; i++) { s.g.save(); s.g.globalAlpha = 0.6 * (1 - ring / 1.4); s.g.strokeStyle = i % 2 ? '#ffffff' : '#ffe08a'; s.g.lineWidth = 4 - i; s.g.beginPath(); s.g.arc(x, y - 190, 30 + ring * (190 + i * 60), 0, 7); s.g.stroke(); s.g.restore(); }
      });
      if (t - last < 0.05) s.shake(last === AT.tronco || last === AT.sino ? 1 : 0.7); embers(s, t, Math.round(24 + wake * 50));
    },
  },
  { // o sino reconhecido
    secs: 5.1, fadeIn: 0.15, fadeOut: 0.12, cues: [[0.2, () => sfx('memory')]],
    lines: [[0.3, '— Esse é o sino da vila! Ele tocava na hora do pão.', 3, 'ignara'], [3.1, '— Vamos buscar ele de volta!', 5, 'ignara']],
    draw(s, t) { pit(s, 90, t, 0.45); s.glow(s.W * 0.62, s.H * 0.5, 190, '#ff9a3d', 0.7); s.poster('necromante', t * 4, s.W * 0.24, s.H + 40, { k: 1.05, tint: '#1a0906', tk: 0.3 }); s.poster('ignara', t * (t < 2.8 ? 3 : 7), s.W * 0.62, s.H + 26 - (t > 3 ? Math.abs(Math.sin(t * 8)) * 7 : 0), { k: 1.2, flip: true }); embers(s, t, 36); },
  },
  { // a badalada na cara de quem assiste
    secs: 5.4, fadeIn: 0.02, fadeOut: 0.3, cues: [[0.2, () => sfx('fuse')], [1.55, () => { sfx('bell'); sfx('judgment'); sfx('quake'); }], [3, () => sfx('bell')]],
    title: { at: 1.7, until: 5.2, place: 'baixo', kicker: 'Tudo o que a vila forjou', name: 'A Bigorna', color: '#ffe0a0' },
    draw(s, t) {
      const x = s.W / 2 - 6, y = s.H + 172, p = toll(t, clamp01(t / 3.1)), ring = t - 1.55; zoom(s, s.W / 2, s.H * 0.45, 1 + t * 0.014, () => { pit(s, 60, t, 0.35); s.glow(x, y - 240, 320, '#ff8a2a', 0.6); s.anvil({ ...p, ...(t > 3.1 ? { ...anvilIdle(t, 0), eyes: 2 } : {}) }, x, y, { k: 2 }); });
      if (ring > 0) { s.shake(0.9 * (1 - span(ring, 0, 1.2))); for (let i = 0; i < 5; i++) { const q = ring * 1.1 - i * 0.16; if (q <= 0 || q >= 1) continue; s.g.save(); s.g.globalAlpha = 0.7 * (1 - q); s.g.strokeStyle = i % 2 ? '#ffffff' : '#ffe08a'; s.g.lineWidth = 7 - i; s.g.beginPath(); s.g.ellipse(s.W / 2, s.H * 0.3, 40 + q * s.W * 0.7, 30 + q * s.H * 0.8, 0, 0, 7); s.g.stroke(); s.g.restore(); } }
      s.flash(ring > 0 ? 0.8 - ring * 2 : 0, '#ffe08a'); embers(s, t, 40);
    },
  },
];

/** Metade: as placas caíram, a forja do peito enfraquece, e dá para ver quem arde lá dentro. */
const dying: Shot = {
  secs: 5.6, fadeIn: 0.1, fadeOut: 0.12, cues: [[0.1, () => { sfx('crystal'); sfx('quake'); }], [1.6, () => sfx('nova')], [2.8, () => sfx('nova')], [4, () => sfx('nova')]],
  lines: [[1.4, 'Quando a armadura se abriu, o fogo lá dentro tinha rosto.', 5.3]],
  draw(s, t) {
    const near = ease(span(t, 1, 3.4)), k = 2, x = s.W / 2, y = s.H / 2 + 230, p = stagger(t * 0.4, 3), fade = span(t, 1.4, 5);
    zoom(s, s.W / 2, s.H / 2, mixn(1, 1.7, near), () => {
      pit(s, 70, t, 0.5); s.glow(x, y - 230, 240, '#ff8a2a', 0.7 * (1 - fade * 0.6)); s.anvil({ ...p, lean: 0.02, toll: 0.1 * Math.sin(t * 3), air: -0.2, bob: 6, heat: mixn(0.6, 0.12, fade), eyes: Math.floor(t * 9) % 3 ? 1 : 0 }, x, y, { k });
      const cx = x + 4, cy = y - 226; for (const [i, id] of (['chama_vela', 'chama_lareira', 'chama_brasa'] as const).entries()) { const a = 1 - span(t, 1.6 + i * 1.2, 2.6 + i * 1.2) * 0.65; s.sprite('props', PROPS[id], 4 + Math.floor(t * 4 + i) % 4, cx - 24 + i * 24, cy + 26, { k: 0.95, alpha: a, tint: '#4a1c14', tk: 1 - a }); }
      for (let b = -1; b <= 1; b++) { s.g.fillStyle = '#14101c'; s.g.fillRect(cx + b * 24 - 3, cy - 34, 7, 72); s.g.fillStyle = '#8d93a8'; s.g.fillRect(cx + b * 24 - 1, cy - 34, 3, 72); }
    });
    if (t < 0.06) s.shake(1); s.flash(1 - span(t, 0, 0.4), '#a8e4f4'); sparks(s, s.W / 2, s.H * 0.4, t, 60, 330); embers(s, t, Math.round(24 * (1 - fade)));
  },
};

/** A queda: o martelo, a tenaz, o corpo e, por último, o sino, que soa sozinho. As chamas saem. */
const FALL = { martelo: 1, tenaz: 1.7, cadinho: 2.3, corpo: 3.2, sino: 3.35 } as const, RING = 4.15;
const collapse: Shot = {
  secs: 10.2, fadeIn: 0.3, fadeOut: 0.7,
  cues: [[0.1, () => sfx('crystal')], [1.5, () => { sfx('thud'); sfx('quake'); }], [2.2, () => sfx('thud')], [2.9, () => sfx('splash')], [FALL.corpo, () => { sfx('boom'); sfx('quake'); }], [RING, () => sfx('bell')], [5.4, () => sfx('fire')], [6.4, () => sfx('charm')]],
  lines: [[6, 'Quando o ferro se calou, cada chama lembrou o caminho de casa.', 9.8]],
  draw(s, t) {
    const x = s.W / 2 - 10, y = s.H - 46, burst = t > FALL.corpo, sink = span(t, 0.2, 3), near = ease(span(t, 4, 5.6)), out = ease(span(t, 5.6, 7)), w = stagger(t, 3), bx = x + 34, look = near * (1 - out);
    zoom(s, mixn(x, bx, look), mixn(s.H - 140, y - 40, look), mixn(1.12, 1.9, look), () => {
      pit(s, 60, t, 0.35); s.glow(x, y - 90, 240, '#ff8a2a', burst ? 1 - span(t, 3.3, 5) * 0.6 : 0.7 + sink * 0.5); shadow(s, x, y + 4, 100);
      if (!burst) s.anvil({ ...w, bob: 12 + sink * 12, lean: 0.1 + sink * 0.12 + Math.sin(t * 44) * 0.02 * sink, heat: 0.6 + sink * 0.9, loose: { martelo: drop(t, FALL.martelo, 44, 74, 0.7), tenaz: drop(t, FALL.tenaz, 48, -62, -0.7), cadinho: drop(t, FALL.cadinho, 170, -80, -1.4) } }, x, y);
      else {
        s.anvil({ ...ANVIL, t: 1, bob: 26, feet: [[-46, 0], [44, 0]], heat: 0.1, eyes: 0, loose: only({ pernas: { x: 0, y: 0 } }) }, x, y, { tint: '#120a0c', tk: 0.45 });
        for (let i = 0; i < 12; i++) { const q = clamp01((t - FALL.corpo) / 0.9), dx = (rnd(i) - 0.5) * 350, up = Math.sin(q * 3.14) * (60 + rnd(i + 4) * 90); good(s, i, x + dx * q, mixn(y - 90, y + 4 + rnd(i + 8) * 14, q) - up, rnd(i + 2) * 6 * q, 0.7, 1 - span(t, 3.4, 5.4)); } // volta a ser o que era
        const f = drop(t, FALL.sino, 168, 40, 0.3), ring = t - RING; s.anvil({ ...ANVIL, t: 1, eyes: 0, plain: t > RING + 0.05, toll: ring > 0 ? Math.sin(ring * 11) * 0.12 * Math.exp(-ring) : 0, loose: only({ sino: f }) }, x, y);
        if (ring > 0 && ring < 1.6) { s.g.save(); s.g.globalAlpha = 0.7 * (1 - ring / 1.6); s.g.strokeStyle = '#ffe08a'; s.g.lineWidth = 3; s.g.beginPath(); s.g.arc(bx, y - 40, 20 + ring * 170, 0, 7); s.g.stroke(); s.g.restore(); }
        blast(s, x, y - 94, span(t, FALL.corpo, 4.7), 140); sparks(s, x, y - 94, t - FALL.corpo, 90, 460); for (let i = 0; i < 4; i++) steam(s, x + (i - 1.5) * 50, y - 20, (t * 0.5 + i * 0.33) % 1.3, 6);
        const free = span(t, 5.2, 9.6); for (let i = 0; i < 15; i++) { const q = clamp01(free * 1.7 - i * 0.045); if (q <= 0) continue; const id = (['chama_vela', 'chama_lareira', 'chama_brasa'] as const)[i % 3]!, a = i * 2.4 + t * 0.7, r = 30 + q * 170; s.glow(x + Math.cos(a) * r, y - 60 - q * 110 + Math.sin(a) * r * 0.3, 34, '#ff9a3d', 0.8 * q); s.sprite('props', PROPS[id], 4 + (Math.floor(t * 4 + i) % 4), x + Math.cos(a) * r, y - 44 - q * 110 + Math.sin(a) * r * 0.3, { k: 0.9 + q * 0.3, alpha: Math.min(1, q * 3), flip: Math.cos(a) > 0 }); }
      }
      sparks(s, x + 130, y - 6, t - 1.5); sparks(s, x - 150, y - 6, t - 2.2);
    });
    if (t > FALL.corpo && t < FALL.corpo + 0.06) s.shake(1); if ((t > 1.5 && t < 1.55) || (t > 2.2 && t < 2.25) || (t > RING && t < RING + 0.05)) s.shake(0.55); s.flash(burst ? 1 - span(t, FALL.corpo, 3.8) : 0, '#ffb04a'); embers(s, t, 34);
  },
};
/** Por momento da história: `chefe`, `metade` e `fim`. */
export const ANVIL_SHOTS = { awakening, dying, collapse } as const satisfies Record<string, Shot | readonly Shot[]>;
