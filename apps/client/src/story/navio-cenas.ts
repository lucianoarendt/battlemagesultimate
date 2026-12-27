import { sfx } from '../audio/sfx.ts';
import { FOES, PROPS } from '../render/assets.ts';
import { SHIP, type ShipLimb, type ShipLoose, type ShipPose, shipIdle, shipRoar, shipStuck } from '../render/quebra-gelo.ts';
import { type Cine, type Shot, clamp01, ease, mixn, rnd, span } from '../ui/cine.ts';
import { blast } from './cripta-cenas.ts';
import { ruins } from './degelo-cenas.ts';
import { embers, shade, shadow, steam } from './mor-cenas.ts';
import { cracks, flakes, look, poly, prop, ripple, shards } from './neve.ts';

/** As cenas do Quebra-Gelo: a sombra sob o lago, a subida, o fundo e a queda. Quem atua é a marionete da luta. */
const night = (s: Cine, x: number, dark: number): void => { ruins(s, x); shade(s, dark); };
/** Lembranças acesas debaixo do gelo, mais fracas ao fundo. `on(i)` diz quanto cada uma brilha. */
const LIGHTS = 46;
function memories(s: Cine, t: number, on: (i: number, x: number) => number): void {
  for (let i = 0; i < LIGHTS; i++) {
    const near = rnd(i + 2), x = rnd(i + 11) * (s.W + 60) - 30, y = s.H - 100 + near * 96, k = clamp01(on(i, x)); if (k <= 0) continue; const beat = 0.8 + 0.2 * Math.sin(t * 2 + i);
    prop(s, 'guardado', i, x, y + 12, { k: 0.16 + near * 0.22, alpha: k * 0.9 * beat }); s.glow(x, y, 16 + near * 26, '#7fdcff', k * beat);
  }
}
/** Peça que se solta do casco, bate na água e afunda. */
function sinkOff(t: number, at: number, dx: number, spin: number): ShipLoose { const k = t - at; return k <= 0 ? { x: 0, y: 0 } : { x: dx * Math.min(1, k), y: Math.min(150, 40 * k + 95 * k * k), a: spin * Math.min(1.4, k) }; }

const RISE = 1.5;
const awakening: Shot[] = [
  { // o lago treme, e as lembranças acendem uma por uma
    secs: 8.4, fadeIn: 0.7, fadeOut: 0.1, cues: [[0.5, () => sfx('quake')], ...[1.4, 1.9, 2.4, 2.8, 3.2, 3.6].map((at) => [at, () => sfx('crystal')] as const), [5.2, () => sfx('omen')], [6.4, () => sfx('growl')]],
    lines: [[1.2, '— O que há embaixo do gelo?', 3.4, 'necromante'], [3.8, '— Todo mundo.', 5.6, 'nivea']],
    draw(s, t) {
      const dark = ease(span(t, 0.6, 3)), hull = mixn(-300, s.W + 330, span(t, 5, 8.6)), y = s.H - 52, buzz = t > 0.5 ? Math.sin(t * 50) * 0.9 * (0.4 + span(t, 5, 8)) : 0;
      look(s, s.W / 2 + buzz, s.H * 0.62, mixn(1.02, 1.3, ease(t / 8.4)), () => {
        night(s, 126, 0.15 + dark * 0.45);
        memories(s, t, (i, x) => span(t, 1.2 + rnd(i + 40) * 2.6, 1.6 + rnd(i + 40) * 2.6) * (1 - 0.95 * clamp01(1.4 - Math.abs(x - hull) / 170))); // a sombra passa e apaga
        s.g.save(); s.g.globalAlpha = 0.8; s.g.fillStyle = '#020610'; s.g.beginPath(); s.g.ellipse(hull, y + 4, 185, 34, 0, 0, 7); s.g.fill(); s.g.beginPath(); s.g.moveTo(hull + 120, y - 24); s.g.lineTo(hull + 250, y + 2); s.g.lineTo(hull + 120, y + 30); s.g.fill(); s.g.restore();
        for (const d of [130, 158]) s.glow(hull + d, y, 24, '#ffb04a', t > 5 ? 0.9 : 0);
        for (const [id, x] of [['necromante', 0.4], ['nivea', 0.58]] as const) { shadow(s, s.W * x, y - 26, 20); s.mage(id, 'idle', t * 4, s.W * x, y - 28, { dir: t > 6.2 ? 2 : id === 'nivea' ? 0 : 2, flip: id === 'nivea', k: 1.4 }); }
      });
      flakes(s, t, 70, { soot: 0.8 }); if (t > 5.6) s.shake(0.25);
    },
  },
  { // a proa arrebenta o gelo, sobe quase em pé e desaba
    secs: 6.2, fadeIn: 0.03, fadeOut: 0.06, cues: [[0.1, () => sfx('quake')], [0.8, () => sfx('ice')], [RISE, () => { sfx('boom'); sfx('ice'); sfx('splash'); }], [2.6, () => sfx('gate')], [3.35, () => { sfx('boom'); sfx('splash'); sfx('quake'); }], [4.5, () => sfx('fuse')]],
    draw(s, t) {
      const x = s.W * 0.47, y = s.H - 62, up = t - RISE, climb = ease(span(up, 0, 1.1)), fall = span(up, 1.35, 1.85) ** 2, land = up - 1.85, hit = land > 0 ? Math.exp(-land * 2.4) * Math.sin(land * 7) : 0;
      look(s, x, s.H - 130, mixn(1.35, 1, ease(span(t, 1.2, 2.4))) + (land > 0 ? 0.08 * ease(span(land, 0.4, 2.4)) : 0), () => {
        night(s, 126, 0.5); memories(s, t, (i) => 0.5 + 0.3 * Math.sin(i + t * 5)); cracks(s, x + 40, y + 6, span(t, 0.7, RISE + 0.3), 300, 14, 0.2); const swell = span(t, 0, RISE);
        if (up < 0) { s.glow(x + 60, y, 130 * swell, '#ff8a2a', 0.8 * swell); s.g.save(); s.g.globalAlpha = 0.85; for (const [r, c] of [[1, '#4f97c4'], [0.8, '#8ccbe6'], [0.5, '#d8f5fd']] as const) { s.g.fillStyle = c; s.g.beginPath(); s.g.ellipse(x + 60, y + 10, 120 * r, (8 + swell * 46) * r, 0, 3.14, 6.29); s.g.fill(); } s.g.restore(); }
        else {
          poly(s, [[x - 190, y + 2], [x - 120, y - 12], [x + 130, y - 14], [x + 210, y + 2], [x + 150, y + 26], [x - 140, y + 28]], '#061226'); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28, wob = Math.sin(t * 3 + i) * 2, px = x + Math.cos(a) * 215, py = y + 4 + Math.sin(a) * 30 + wob; poly(s, [[px - 22, py], [px - 6, py - 8], [px + 20, py - 4], [px + 14, py + 7], [px - 12, py + 8]], i % 2 ? '#c4ecfa' : '#92cbe6'); }
          const roll = mixn(-1.05, 0, fall) * climb - (1 - climb) * 0.9 + hit * 0.14, pose: ShipPose = { ...shipIdle(t, 0), bob: mixn(150, -34, climb) + fall * 34 + hit * 20, roll, jaw: land > 0 ? 0.15 + Math.max(0, hit) * 0.5 : 0.9, prop: t * 18, eyes: land > 0.9 ? 2 : up > 0.7 ? 1 : 0, heat: 0.7 + climb * 0.5, smoke: 0.3 + climb * 0.8, swing: roll, ice: 0.7 * (1 - span(land, 0, 0.6)) };
          s.glow(x, y - 60, 200, '#ff8a2a', 0.4 * climb); s.ship(pose, x, y);
          for (let i = 0; i < 46; i++) { const q = up * 0.8 - rnd(i) * 0.6; if (q > 0 && q < 1) s.dot(x + 40 + (rnd(i + 3) - 0.5) * 300 * q, y - Math.sin(q * 3.14) * (80 + rnd(i + 6) * 150), 9 * (1 - q * 0.6), i % 3 ? '#a8def2' : '#ffffff', 1 - q); }
          shards(s, x + 60, y - 10, up, 60, 420, 15); shards(s, x + 90, y, land, 50, 330, 12); ripple(s, x + 40, y + 6, land / 1.4, 380);
        }
      });
      if (up > 0 && up < 0.08) s.shake(1); if (land > 0 && land < 0.08) s.shake(1); if (up < 0) s.shake(0.12 + 0.3 * span(t, 0.6, RISE)); s.flash(up > 0 ? 0.8 * (1 - span(up, 0, 0.3)) : 0, '#d8f5fd'); flakes(s, t + 9, 60, { soot: 0.9 });
    },
  },
  { // a boca mastiga o lago, e a fornalha queima o que estava guardado
    secs: 7.2, fadeIn: 0.08, fadeOut: 0.1, cues: [[0.3, () => sfx('gate')], ...[1, 2, 3, 4].map((at) => [at, () => { sfx('ice'); sfx('block'); }] as const), [4.8, () => sfx('fire')]],
    lines: [[0.4, '— Capitão, tem gente no gelo.', 2.6, 'operario'], [2.9, '— Tem gelo no gelo. Toda a força.', 5.2, 'chefe']],
    draw(s, t) {
      const x = s.W * 0.33, y = s.H - 28, bite = (t % 1), jaw = t < 4.6 ? (bite < 0.75 ? ease(bite / 0.75) : 1 - ease((bite - 0.75) / 0.25)) : 0.1, boil = ease(span(t, 4.6, 5.6));
      look(s, mixn(s.W * 0.6, x, boil), mixn(s.H * 0.58, s.H * 0.62, boil), mixn(1, 1.18, ease(t / 7.2)), () => {
        night(s, 200, 0.45); s.glow(x, y - 40, 240, '#ff8a2a', 0.45 + boil * 0.6);
        s.ship({ ...shipIdle(t, 1), jaw, eyes: 2, open: boil, heat: 0.8 + boil * 0.7, smoke: 0.7 + boil * 0.7, boom: -1.1 }, x, y, { k: 2 });
        for (let i = 0; i < 6; i++) { const q = t - i, k = span(q, 0, 0.92); if (q < 0 || k >= 1 || i > 4) continue; const bx = mixn(s.W + 70, x + 178, k ** 0.8), by = y - 12 + Math.sin(k * 9) * 5; s.glow(bx, by - 30, 46, '#7fdcff', 0.7); prop(s, 'bloco_gelo', i, bx, by, { k: 0.62 }); }
        for (let i = 0; i < 5; i++) shards(s, x + 178, y - 40, t - i - 0.92, 22, 220, 9);
        if (boil > 0) for (let i = 0; i < 7; i++) { const q = (t * 0.45 + i / 7) % 1; prop(s, 'guardado', i, x - 150 - q * 130 + Math.sin(t * 2 + i) * 10, y - 190 - q * 130, { k: 0.5, alpha: boil * 0.75 * Math.sin(q * 3.14), tint: '#5c5660', tk: q }); } // e saem pela chaminé
      });
      if (t < 4.7 && bite > 0.92) s.shake(0.5); embers(s, t, Math.round(20 + boil * 50)); flakes(s, t + 20, 40, { soot: 1 });
    },
  },
  { // o apito na cara de quem assiste
    secs: 5.2, fadeIn: 0.03, fadeOut: 0.3, cues: [[0.2, () => sfx('fuse')], [1.15, () => { sfx('judgment'); sfx('growl'); sfx('quake'); }]],
    title: { at: 1.4, until: 5, place: 'baixo', kicker: 'Companhia Caldeira · Divisão do Frio', name: 'O Quebra-Gelo', color: '#ffb04a' },
    draw(s, t) {
      const p = shipRoar(t, clamp01(t / 3.6)), x = s.W * 0.4, y = s.H - 22, ring = t - 1.15;
      look(s, s.W * 0.52, s.H * 0.5, 1.05 + t * 0.03, () => { night(s, 200, 0.5); s.glow(x + 60, y - 100, 320, '#ff8a2a', 0.6); s.ship({ ...p, eyes: 2 }, x, y, { k: 2 }); });
      if (ring > 0) { s.shake(0.8 * (1 - span(ring, 0, 1.4))); for (let i = 0; i < 26; i++) { const q = (ring * 1.6 + rnd(i)) % 1, a = (rnd(i + 4) - 0.5) * 1.5; s.dot(s.W * 0.62 + Math.cos(a) * q * s.W * 0.6, s.H * 0.56 + Math.sin(a) * q * s.H, 6 + q * 26, i % 2 ? '#e8f2f8' : '#aebccc', 0.5 * (1 - q) * (1 - span(ring, 1.4, 2.6))); } }
      s.flash(ring > 0 ? 0.7 - ring * 2 : 0, '#ffd76b'); flakes(s, t * 1.4, 80, { soot: 0.9, wind: ring > 0 ? 260 : 30 });
    },
  },
];

/** Metade, primeira parte: a corrente leva o Necromante pelo buraco. */
const taken: Shot = {
  secs: 5.6, fadeIn: 0.1, fadeOut: 0.03, cues: [[0.2, () => sfx('gate')], [1, () => { sfx('chain'); sfx('grab'); }], [1.9, () => sfx('chain')], [2.7, () => sfx('ice')], [3.5, () => { sfx('ice'); sfx('splash'); }]],
  draw(s, t) {
    const y = s.H - 58, sx = s.W * 0.2, hx0 = s.W * 0.66, shot = span(t, 0.85, 1.05), pull = ease(span(t, 1.9, 3.4)), hx = mixn(hx0, s.W * 0.52, pull), fall = span(t, 3.45, 3.95), reach = ease(span(t, 2.3, 3.5)), hy = y + 4 + fall * fall * 200, hole = span(t, 3.35, 3.5);
    look(s, mixn(s.W * 0.5, s.W * 0.57, pull), s.H * 0.62, mixn(1.05, 1.55, ease(span(t, 1.8, 3.6))), () => {
      night(s, 126, 0.4); if (hole > 0) { poly(s, [[hx - 50, y - 4], [hx + 44, y - 8], [hx + 66, y + 8], [hx + 30, y + 18], [hx - 58, y + 14]], '#061226', hole); }
      const aim = -0.12 + 0.2 * span(t, 0.2, 0.8), local = shot > 0 ? [mixn(90, hx - sx, shot) - 4, mixn(-60, hy - 30 - y, shot)] as const : null; s.ship({ ...shipIdle(t, 0), aim, kick: shot > 0 ? 1 - span(t, 1, 1.6) : 0, harpoon: local ? [local[0], Math.min(20, local[1])] : null, eyes: 2, smoke: 0.9, bob: pull * 3 }, sx, y);
      s.g.save(); s.g.beginPath(); s.g.rect(-200, -400, s.W + 400, 400 + y + 8); s.g.clip(); s.mage('necromante', t > 1 ? 'hurt' : 'cast', t > 1 ? 1 : t * 8, hx, hy, { dir: 2, flip: true, k: 1.8 }); s.g.restore();
      if (t > 1.05 && t < 3.6) for (let i = 0; i < 5; i++) s.sprite('foes', FOES['mor_elo'], i, hx - 16 + i * 8, hy - 34 + Math.sin(i) * 5 - (i % 2) * 5, { k: 1.4 }); // a corrente dá a volta nele
      for (let i = 0; i < 20 * pull * (1 - hole); i++) s.dot(hx + rnd(i + Math.floor(t * 20)) * 34, y + 4 - rnd(i * 3 + Math.floor(t * 20)) * 16, 4, '#e8fbff', 0.9);
      const nx = mixn(s.W * 0.86, hx + 62, reach); shadow(s, nx, y + 8, 22); s.mage('nivea', reach > 0 && reach < 1 ? 'dash' : 'idle', reach < 1 ? 1 + (t * 9) % 2 : t * 3, nx, y + 6, { dir: 2, flip: true, k: 1.8 });
      shards(s, hx, y, t - 3.45, 36, 240, 9); ripple(s, hx, y + 5, (t - 3.7) / 1.3, 150);
    });
    if (t > 1.02 && t < 1.08) s.shake(0.7); if (t > 3.45 && t < 3.52) s.shake(1); flakes(s, t, 90, { soot: 0.8, wind: 40 });
  },
};

const FALLS = { verga: 1.6, chamines: 2.3, cabine: 3, helice: 1.1, proa: 3.9, canhao: 3.4, mandibula: 3.6 } as const;
/** A queda: o lago fecha a mão, o casco parte, e o que ele tinha engolido volta. */
const collapse: Shot = {
  secs: 10.6, fadeIn: 0.3, fadeOut: 0.8, cues: [[0.2, () => sfx('ice')], [1, () => sfx('gate')], ...Object.values(FALLS).map((at) => [at, () => { sfx('thud'); sfx('ice'); }] as const), [4.4, () => { sfx('boom'); sfx('ice'); }], [5, () => sfx('splash')], [6.6, () => sfx('crystal')], [7.6, () => sfx('crystal')]],
  lines: [[6.2, 'Quando o frio voltou para o lago, quase tudo voltou com ele.', 10.2]],
  draw(s, t) {
    const x = s.W * 0.47, y = s.H - 60, split = t - 4.4, grip = ease(span(t, 0, 1.2)), quiet = ease(span(t, 5.4, 7)), out = span(t, 1, 4.4);
    look(s, s.W / 2, s.H * 0.62, mixn(1.3, 1, ease(span(t, 4, 6.2))), () => {
      night(s, 126, 0.4 - quiet * 0.15); s.glow(x, y - 30, 200, '#ff8a2a', 0.6 * (1 - out)); memories(s, t, (i) => quiet * (0.6 + 0.4 * Math.sin(i + t)));
      const L = (id: keyof typeof FALLS, dx: number, spin: number): ShipLoose => sinkOff(t, FALLS[id], dx, spin), loose: Partial<Record<ShipLimb, ShipLoose>> = { verga: L('verga', 40, 0.9), chamines: L('chamines', -60, -1.2), cabine: L('cabine', -20, -0.5), helice: L('helice', -50, 2), proa: L('proa', 60, 0.7), canhao: L('canhao', 50, 1), mandibula: L('mandibula', 40, 0.5) };
      if (split < 2.2) s.ship({ ...(t < 1.4 ? shipStuck(t) : SHIP), t, bob: split > 0 ? split * split * 60 : -10 + Math.sin(t * 40) * (1 - out), roll: split > 0 ? -0.1 - split * 0.35 : -0.1, open: 1, heat: 1.1 * (1 - out), eyes: t < 1.6 && Math.floor(t * 12) % 2 ? 2 : 0, smoke: 0.9 * (1 - out), ice: Math.min(1, grip + 0.2), loose, keel: 7 }, x, y, { tint: '#bfeaf8', tk: 0.42 * out + 0.01 });
      for (const [i, at] of Object.values(FALLS).entries()) { shards(s, x - 90 + i * 30, y - 20, t - at, 14, 160, 8); ripple(s, x - 100 + i * 36, y + 6, (t - at - 0.6) / 1.2, 90); }
      for (let i = 0; i < 3; i++) steam(s, x + (i - 1) * 40, y - 30, (t * 0.7 + i * 0.4) % 1.3 + (t > 4.4 ? 9 : 0), 8); shards(s, x, y - 20, split, 70, 360, 14); blast(s, x, y - 30, span(t, 4.4, 5.2), 90);
      if (split > 0) for (let i = 0; i < 4; i++) { const q = span(t, 5.2 + i * 0.4, 6.6 + i * 0.4), bx = x - 120 + i * 82; if (q > 0) { const by = y + 14 + (1 - ease(q)) * 60 + Math.sin(t * 1.5 + i) * 2; s.g.save(); s.g.beginPath(); s.g.rect(-100, 0, s.W + 200, y + 18); s.g.clip(); s.glow(bx, by - 30, 50, '#7fdcff', q); s.sprite('props', PROPS[['bloco_assobio', 'bloco_briga', 'bloco_casaco', 'bloco_assobio'][i]!], Math.floor(t * 2.6 + i) % 4, bx, by, { k: 1.3 }); s.g.restore(); ripple(s, bx, y + 16, (t - 5.2 - i * 0.4) / 1.5, 70); } }
    });
    if (split > 0 && split < 0.07) s.shake(1); for (const at of Object.values(FALLS)) if (t > at && t < at + 0.05) s.shake(0.4); flakes(s, t, 100, { soot: 1 - quiet }); s.flash(split > 0 ? 0.6 - split * 2 : 0, '#d8f5fd');
  },
};
export const SHIP_SHOTS = { awakening, taken, collapse } as const satisfies Record<string, Shot | readonly Shot[]>;
