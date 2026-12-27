import { sfx } from '../audio/sfx.ts';
import { POSTERS } from '../render/assets.ts';
import { type Limb, type Loose, type Pose, REST, type V, flame, idle, keys, kneel, roar, stride } from '../render/mor.ts';
import { type Cine, type Shot, clamp01, ease, mixn, rnd, span } from '../ui/cine.ts';
import { blast, zoom } from './cripta-cenas.ts';
import { SOULS, vine } from './vinhas.ts';

/** As cenas do Lenhador-Mor. Quem atua é a marionete da luta: cada plano só diz a pose em cada instante. */
export const FIRE = ['#fff6d0', '#ffd76b', '#ff8a2a', '#c2380f'];
export function embers(s: Cine, t: number, n: number, k = 1): void { for (let i = 0; i < n; i++) { const q = (t * (0.3 + rnd(i) * 0.5) + rnd(i + 5)) % 1; s.dot(rnd(i + 9) * s.W + Math.sin(t * 2 + i) * 16, s.H - q * s.H, 2 + rnd(i) * 3, FIRE[1 + (i % 3)]!, (1 - q) * k); } }
/** Faíscas de um baque, `k` segundos depois. */
export function sparks(s: Cine, x: number, y: number, k: number, n = 34, force = 190): void { if (k < 0 || k > 0.8) return; for (let i = 0; i < n; i++) { const a = rnd(i) * 6.28, v = force * (0.3 + rnd(i + 20)); s.dot(x + Math.cos(a) * v * k, y + Math.sin(a) * v * k * 0.8 + 260 * k * k, 4 * (1 - k), FIRE[i % 3]!, 1.2 - k * 1.5); } }
export function steam(s: Cine, x: number, y: number, k: number, n = 16, dir = 0): void { if (k < 0 || k > 1.3) return; for (let i = 0; i < n; i++) { const q = k / 1.3, a = (rnd(i + 3) - 0.5) * 2.4; s.dot(x + (Math.sin(a) + dir) * q * 120, y - Math.cos(a) * q * 60 - q * 20, 8 + q * 26, i % 2 ? '#c9c3cc' : '#8f8898', 0.45 * (1 - q)); } }
export function shade(s: Cine, k: number): void { s.g.save(); s.g.globalAlpha = k; s.g.fillStyle = '#07040a'; s.g.fillRect(-60, -60, s.W + 120, s.H + 120); s.g.restore(); }
function yard(s: Cine, x: number, dark: number): void { s.layer('fabrica', x); shade(s, dark); }
export function shadow(s: Cine, x: number, y: number, r: number): void { const { g } = s; g.save(); g.globalAlpha = 0.5; g.fillStyle = '#05030a'; g.beginPath(); g.ellipse(x, y, r, r * 0.16, 0, 0, 7); g.fill(); g.restore(); }
/** Corrente e gancho em tamanho de close, de um ponto fora da tela até a presa. */
export function hookLine(s: Cine, x0: number, y0: number, x1: number, y1: number, sag: number): void { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 14); for (let i = 0; i <= n; i++) { const q = i / n; s.sprite('posters', POSTERS['mor_elo'], i, mixn(x0, x1, q), mixn(y0, y1, q) + Math.sin(q * 3.14) * sag); } s.sprite('posters', POSTERS['mor_gancho'], 0, x1, y1); }
/** Peça que chega voando e trava com um pequeno coice. */
function fly(t: number, at: number, from: V, spin = 0): Loose { const k = clamp01((t - at + 0.55) / 0.55), back = 1 - k ** 2.6, hit = Math.max(0, 1 - Math.abs(t - at - 0.07) / 0.12); return { x: from[0] * back, y: from[1] * back + (t > at ? hit * 5 : 0), a: spin * back, hide: t < at - 0.55 }; }
/** Peça que só existe depois do encaixe, com um coice. */
function snap(t: number, at: number): Loose { return { x: 0, y: t > at ? Math.max(0, 1 - Math.abs(t - at - 0.07) / 0.12) * 6 : 0, hide: t < at }; }
/** Peça que se solta: cai com peso, quica uma vez e fica no chão. */
function drop(t: number, at: number, floor: number, dx: number, spin: number): Loose { const k = t - at; if (k <= 0) return { x: 0, y: 0 }; const land = Math.sqrt(floor / 420), hop = k - land, y = k < land ? 420 * k * k : hop < 0.36 ? floor - Math.sin((hop / 0.36) * Math.PI) * 14 : floor; return { x: dx * Math.min(1, k / (land + 0.3)), y, a: spin * Math.min(1, k / (land + 0.12)) }; }

const HITS = { pernas: 1.9, tronco: 2.7, guincho: 3.9, serra: 5, cabeca: 6 } as const, LIT = [6.8, 7.1, 7.4] as const, YANK = [5.2, 5.6, 6], SLAM = 2;
/** As três máquinas que viram o chefe: onde pousam, quando saltam, de que peça são e onde ela encaixa. */
const PARTS = [{ id: 'fornalha_idle', q: 0.5, limb: 'tronco', dx: 0, dy: -60 }, { id: 'guindaste_idle', q: 0.17, limb: 'guincho', dx: -42, dy: -120 }, { id: 'serra_idle', q: 0.83, limb: 'serra', dx: 46, dy: -110 }] as const;
/** A máquina cai do alto, espera a vez, salta para o corpo e, no clarão do encaixe, já é a peça. */
function machine(s: Cine, t: number, i: number, x: number, y: number): void {
  const m = PARTS[i]!, at = HITS[m.limb], land = 0.2 + i * 0.22; if (t >= at) return;
  const fall = clamp01((t - land + 0.35) / 0.35), up = i ? 0 : ease(span(t, 1.05, 1.6)), k = ease(span(t, at - 0.6, at)), hop = Math.sin(k * 3.14) * (i ? 90 : 0), buzz = t > at - 1 ? Math.sin(t * 60) * 1.6 : 0;
  const px = mixn(s.W * m.q, x + m.dx, k) + buzz, py = mixn(y + 6 - up * 150, y + 40 + m.dy, k) - hop - (1 - fall ** 2) * s.H;
  if (up && k < 0.6) hookLine(s, px, -80, px, py - 96, 0);
  s.g.save(); s.g.translate(px, py); s.g.rotate(k * (i === 1 ? 0.9 : i === 2 ? -0.9 : 0)); s.foe(m.id, 0, 0, 0, { k: mixn(1.6, 1.25, k), flip: i === 2, tint: '#0c070c', tk: 0.12 }); s.g.restore();
  sparks(s, s.W * m.q, y, t - land, 24); steam(s, s.W * m.q, y, t - land, 12);
}

/** O chefe se forma: o gancho leva o Roberson, a barriga o engole, as peças se encaixam e a máquina acorda. */
const awakening: Shot[] = [
  { // as máquinas caídas ainda respiram; o gancho desce
    secs: 7, fadeOut: 0.05, cues: [[0.3, () => sfx('fuse')], [1.6, () => sfx('chain')], [2.85, () => { sfx('grab'); sfx('thud'); }], [3.5, () => sfx('chain')], ...YANK.map((at) => [at, () => { sfx('chain'); sfx('thud'); }] as const)],
    lines: [[0.4, '— A caldeira está morrendo de fome.', 2.6], [3, '— Este carrega todas as mortes do mundo. Vai queimar para sempre.', 6.9]],
    draw(s, t) {
      const y = s.H - 46, grab = 2.85, lift = ease(span(t, 3.4, 4.5)), sway = Math.sin(t * 3.4) * (1 - span(t, 2.2, 2.8)) * 26;
      const turn = ease(span(t, 4.1, 5)); // a câmera vira para as máquinas
      zoom(s, s.W * mixn(0.5, 0.66, turn), s.H * 0.6, mixn(1.1, 1.3, turn), () => {
        yard(s, 60, 0.35); s.glow(s.W * 0.82, y - 40, 170, '#ff6a1a', 0.35 + 0.15 * Math.sin(t * 7));
        for (const [i, [id, q, a]] of ([['guindaste_idle', 0.72, 0.5], ['fornalha_idle', 0.84, -0.18], ['serra_idle', 0.95, 0.42]] as const).entries()) { const j = Math.sin(t * 40 + i * 2) * (Math.sin(t * 2.2 + i * 2) > 0.4 ? 1.6 : 0); s.g.save(); const up = Math.max(0, t - YANK[i]!); if (up) hookLine(s, s.W * q, -70 - up * up * 900, s.W * q, y - 150 - up * up * 900, 0); s.g.translate(s.W * q + j, y + 12 - up * up * 900); s.g.rotate(a); s.foe(id, 0, 0, 0, { k: 1.5, flip: true, tint: '#0c070c', tk: mixn(0.45, 0.1, turn) }); s.g.restore(); if (t < YANK[i]!) steam(s, s.W * q, y - 50, (t * 0.7 + i * 0.4) % 1.3, 7); }
        const nx = mixn(s.W * 0.15, s.W * 0.27, ease(span(t, 3.2, 4))), run = t > 3.2 && t < 4; s.mage('necromante', run ? 'walk' : 'idle', t * (run ? 14 : 5), nx, y + 10, { dir: 2, k: 2 });
        const rx = s.W * 0.4 + lift * 190, ry = y + 8 - lift * 330 - (t > grab ? Math.sin(span(t, grab, 3.3) * 3.14) * 7 : 0), held = t > grab;
        const down = span(t, 1.6, grab), hx = held ? rx : s.W * 0.4 + sway + (1 - ease(down)) * 90, hy = held ? ry - 78 : mixn(-60, ry - 78, ease(down) ** 1.3);
        if (t < 4.6) { if (held) s.g.save(); if (held) { s.g.translate(rx, ry - 70); s.g.rotate(Math.sin(t * 9) * 0.22 * (1 - lift * 0.4)); s.g.translate(-rx, -(ry - 70)); } s.mage('roberson', 'idle', t * (held ? 14 : 5), rx, ry, { dir: 2, k: 2 }); if (held) s.g.restore(); }
        if (t > 1.6) hookLine(s, hx + 120 * (1 - lift * 0.5), -30, hx, hy, held ? 0 : 16);
        sparks(s, rx, ry - 60, t - grab);
      });
      if (t > grab && t < grab + 0.05) s.shake(0.9); s.flash(1 - span(t, grab, grab + 0.25)  - (t < grab ? 1 : 0), '#ffd76b'); embers(s, t, 26, 0.7);
    },
  },
  { // a barriga engole o barqueiro
    secs: 5, fadeIn: 0.02, fadeOut: 0.06, cues: [[0.1, () => { sfx('fire'); sfx('chain'); }], [SLAM, () => { sfx('gate'); sfx('thud'); }], [2.9, () => sfx('memory')], [3.6, () => sfx('block')]],
    draw(s, t) {
      const x = s.W / 2 - 10, y = s.H / 2 + 184, inside = span(t, 0.15, 1.6) ** 1.5, shut = t < SLAM ? 1 : 1 - span(t, SLAM, SLAM + 0.09), quake = t > SLAM ? Math.max(0, 1 - (t - SLAM) / 0.4) : 0;
      zoom(s, s.W / 2, s.H / 2, mixn(1.25, 1.55, ease(span(t, 0, 5))), () => {
        yard(s, 90, 0.55); s.glow(x + 12, y - 184, 260, '#ff6a1a', 0.55 + 0.45 * shut);
        const pose: Pose = { ...REST, t, open: shut, heat: mixn(1.45, 1, span(t, SLAM, 2.6)), bob: -quake * 4 + Math.sin(t * 60) * quake * 3, loose: { cabeca: { x: 0, y: 0, hide: true }, serra: { x: 0, y: 0, hide: true }, guincho: { x: 0, y: 0, hide: true } } };
        s.mor(pose, x, y, { k: 2 });
        const rx = mixn(s.W * 0.2, x + 12, inside), ry = mixn(s.H * 0.5, y - 150, inside), size = mixn(2.4, 1.1, inside);
        if (t < 1.6) { hookLine(s, rx - 40 * (1 - inside), -120, rx, ry - 34 * size, 0); s.g.save(); s.g.translate(rx, ry - 30 * size); s.g.rotate(Math.sin(t * 12) * 0.16); s.mage('roberson', 'idle', t * 14, 0, 30 * size, { dir: 2, k: size }); s.g.restore(); } // o gancho o baixa para dentro
        else { // preso atrás da grade, ainda tenta sair
          const push = t > 3.5 && t < 4.2 ? Math.sin(t * 34) * 2.5 : 0, k = ease(span(t, 2.8, 3.4)), cx = x + 12;
          s.glow(cx, y - 180, 90, '#7dff8a', 0.7 * k); s.mage('roberson', 'idle', t * 8, cx + push, y - 150, { dir: 2, k: 1.1, tint: '#1a0906', tk: 0.5 * span(t, SLAM, 2.4) * (1 - k) });
          if (t > SLAM) for (let b = -2; b <= 2; b++) { s.g.fillStyle = '#14101c'; s.g.fillRect(cx + b * 16 - 3, y - 226, 7, 84); s.g.fillStyle = '#8d93a8'; s.g.fillRect(cx + b * 16 - 1, y - 226, 3, 84); }
          if (push) sparks(s, cx, y - 190, (t * 3) % 0.8, 10, 90);
        }
      });
      if (t > SLAM && t < SLAM + 0.05) s.shake(1); sparks(s, s.W / 2, s.H / 2, t - SLAM, 50, 330); embers(s, t, 30);
    },
  },
  { // uma peça por batida
    secs: 8.4, fadeIn: 0.03, fadeOut: 0.05,
    cues: [...PARTS.map((_, i) => [0.2 + i * 0.22, () => { sfx('thud'); sfx('quake'); }] as const), [1.05, () => sfx('chain')], ...Object.values(HITS).map((at) => [at, () => { sfx('thud'); sfx('block'); }] as const), [5.3, () => sfx('slash')], ...LIT.map((at) => [at, () => sfx('ready')] as const), [7.7, () => sfx('fire')]],
    draw(s, t) {
      const x = s.W / 2 - 6, y = s.H - 40, last = Object.values(HITS).filter((a) => t >= a).at(-1) ?? -9, kick = Math.max(0, 1 - (t - last) / 0.3), wake = span(t, 7.4, 8.2), walk = t < HITS.pernas;
      const loose: Partial<Record<Limb, Loose>> = { pernas: { x: mixn(-s.W * 0.7, 0, span(t, 0.7, HITS.pernas)), y: 0, hide: t < 0.7 }, tronco: snap(t, HITS.tronco), guincho: snap(t, HITS.guincho), serra: snap(t, HITS.serra), cabeca: fly(t, HITS.cabeca, [0, -s.H * 0.8], 0.5) };
      const pose: Pose = { ...REST, t, bob: kick * 9 - wake * 5, lean: kick * 0.05 - wake * 0.06, feet: walk ? stride(t * 2, 22, 18) : REST.feet, loose, spin: t > HITS.serra ? (t - HITS.serra) ** 2 * 8 : t * 9, heat: t < HITS.tronco ? 0.9 : mixn(0.55, 1.4, wake), eyes: [t > LIT[1] ? 2 : 0, t > LIT[0] ? 2 : 0, t > LIT[2] ? 2 : 0], nod: 0.3 * (1 - span(t, LIT[0], LIT[2])) * (t > HITS.cabeca ? 1 : 0), saw: [84 + kick * 4, -46], crane: [-88, -80 + kick * 8], jaw: wake * 0.4 };
      zoom(s, x + 6, s.H - 176, mixn(1.08, 1.42, ease(span(t, 6.1, 8))), () => {
        yard(s, 60 + t * 3, 0.4); s.glow(x, y - 110, 230, '#ff6a1a', 0.35 + kick * 0.6 + wake * 0.5); shadow(s, x, y + 4, 96 * span(t, 1, 1.9)); if (t < HITS.tronco) machine(s, t, 0, x, y); s.mor(pose, x, y, { tint: '#0a0508', tk: mixn(0.2, 0, span(t, 6.8, 7.8)) }); machine(s, t, 1, x, y); machine(s, t, 2, x, y);
        for (const m of PARTS) { const k = 1 - span(t, HITS[m.limb], HITS[m.limb] + 0.35); if (t >= HITS[m.limb] && k > 0) { s.glow(x + m.dx, y + m.dy, 130 + 80 * (1 - k), '#ffe0a0', 2.4 * k); s.glow(x + m.dx, y + m.dy, 60, '#ffffff', 3 * k); } }
        for (const [id, dx, dy] of [['tronco', 0, -60], ['guincho', -42, -138], ['serra', 46, -136], ['cabeca', 14, -150]] as const) { const k = t - HITS[id]; sparks(s, x + dx, y + dy, k, 40); steam(s, x + dx, y + dy, k, 14, dx < 0 ? -0.6 : dx > 20 ? 0.6 : 0); }
        steam(s, x - 60, y, t - HITS.pernas, 14, -0.7); steam(s, x + 60, y, t - HITS.pernas, 14, 0.7);
      });
      if (t - last < 0.05) s.shake(0.95); embers(s, t, Math.round(20 + wake * 50));
    },
  },
  { // acorda, urra e cospe fogo na tela
    secs: 5.6, fadeIn: 0.02, fadeOut: 0.3, cues: [[0.35, () => { sfx('growl'); sfx('quake'); }], [2.9, () => sfx('fuse')], [3.5, () => { sfx('fire'); sfx('boom'); }]],
    title: { at: 0.75, until: 3.4, place: 'baixo', kicker: 'Três máquinas, uma só fome', name: 'O Lenhador-Mor', color: '#fff0cf' },
    draw(s, t) {
      const x = s.W / 2 - 20, y = s.H + 138, inhale = ease(span(t, 2.7, 3.4)), out = span(t, 3.45, 4.1), p = t < 2.7 ? roar(t, clamp01(t / 1.7) * 0.62 + clamp01((t - 1.7) / 1) * 0.38) : null, r = idle(t, 0);
      const pose: Pose = p ?? { ...r, open: inhale, heat: 0.9 + inhale * 0.7, lean: -0.22 * inhale + 0.3 * ease(out), bob: -8 * inhale + 14 * ease(out), eyes: [2, 2, 2], jaw: out > 0 ? 1 : 0.2, spin: t * 22, saw: [mixn(72, 128, inhale), mixn(-50, -130, inhale)], crane: [mixn(-80, -128, inhale), mixn(-84, -140, inhale)] };
      zoom(s, s.W / 2, s.H * 0.45, 1 + ease(out) * 0.35 + t * 0.012, () => { yard(s, 60, 0.35); s.glow(x, y - 190, 330, '#ff8a2a', 0.6 + pose.open * 0.5); s.mor(pose, x, y, { k: 2 }); });
      if (t > 0.5 && t < 1.6) s.shake(0.6);
      if (inhale > 0 && !out) for (let i = 0; i < 40; i++) { const q = (t * 1.8 + rnd(i)) % 1, a = rnd(i + 7) * 6.28, d = (1 - q) * 300; s.dot(x + 12 + Math.cos(a) * d, y - 188 + Math.sin(a) * d * 0.7, 3, FIRE[i % 3]!, q * inhale); }
      if (out > 0) { s.shake(0.8 * (1 - out)); const cx = x + 20, cy = s.H * 0.4; for (let i = 0; i < 460; i++) { const a = rnd(i) * 6.28, q = clamp01(out * 1.5 - rnd(i + 11) * 0.5), d = q * s.W * 0.62 * (0.1 + rnd(i + 31) * 1.1), z = 10 + q * 46; s.dot(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.75, z, FIRE[Math.min(3, 1 + Math.floor(rnd(i + 3) * 1.3 + span(t, 4, 5) * 2.4))]!, Math.min(1, q * 4) * (1 - span(t, 4.7, 5.5))); } }
      embers(s, t, 40);
    },
  },
];

/** A mata responde: o chefe se debate enquanto a barriga racha por dentro, e o barqueiro sai na barca. */
const breakout: Shot = {
  secs: 6.4, fadeIn: 0.02, fadeOut: 0.08, cues: [[0.1, () => { sfx('roots'); sfx('growl'); }], [1.1, () => sfx('quake')], [2.1, () => sfx('roots')], [3, () => { sfx('boom'); sfx('quake'); }], [3.4, () => sfx('splash')]],
  title: { at: 3.5, until: 6.4, place: 'baixo', kicker: 'Tudo o que ele ouviu, respondeu', name: 'A Última Súplica', color: '#9be878' },
  draw(s, t) {
    const x = s.W * 0.56, y = s.H - 42, at = 3, out = t >= at, pain = 1 - span(t, at, 4.4), swell = span(t, 0.4, at), k = kneel(t), claw: V = [30 + Math.sin(t * 19) * 9, -88 + Math.cos(t * 23) * 7], arm: V = [-26 + Math.sin(t * 21) * 9, -84];
    const pose: Pose = out ? { ...k, lean: keys(t, [at, 0], [at + 0.12, -0.42], [4.4, 0.17]), bob: keys(t, [at, 4], [at + 0.12, -9], [4.4, 17]), saw: keys<V>(t, [at, claw], [at + 0.14, [122, -204]], [4.5, k.saw]), crane: keys<V>(t, [at, arm], [at + 0.14, [-124, -210]], [4.5, k.crane]), jaw: 1, eyes: t < 4.4 ? [2, 2, 2] : k.eyes }
      : { ...idle(t, 0), t, lean: 0.12 + Math.sin(t * 7) * 0.13, bob: 6 + Math.sin(t * 40) * 2 * swell, saw: t < 1 ? keys<V>(t, [0, REST.saw], [0.6, claw]) : claw, crane: t < 1 ? keys<V>(t, [0, REST.crane], [0.6, arm]) : arm, spin: t * 6, heat: 1.2 + Math.sin(t * 26) * 0.3, open: Math.max(0, Math.sin(t * 13)) * 0.22 * swell, jaw: 0.6 + Math.sin(t * 17) * 0.4, nod: Math.sin(t * 11) * 0.16, eyes: [2, 2, 2], broken: t > 1.6 };
    zoom(s, x, s.H - 130, out ? mixn(1.5, 1.05, ease(span(t, at, 4.2))) : mixn(1.15, 1.5, ease(span(t, 0, at))), () => {
      yard(s, 60, 0.3); s.glow(x, y - 96, 250, out ? '#7dff8a' : '#ff8a2a', 0.8); shadow(s, x, y + 4, 96); s.mor(pose, x, y);
      for (let i = 0; i < 9; i++) vine(s, x + (rnd(i) - 0.5) * 260, y + 34, x + (rnd(i + 5) - 0.5) * 84, y - 40 - rnd(i + 15) * 110, ease(span(t, 0.3 + i * 0.16, 2.7)), i + 30, 6);
      if (!out) { s.glow(x + 4, y - 96, 60, '#7dff8a', swell); for (let i = 0; i < 7; i++) { const a = -2.8 + i * 0.75, q = span(t, 1.2 + i * 0.2, at); if (q > 0) { s.g.save(); s.g.globalCompositeOperation = 'lighter'; s.g.globalAlpha = 0.35 * q; s.g.fillStyle = '#c8ff9a'; s.g.beginPath(); s.g.moveTo(x + 4, y - 96); s.g.lineTo(x + Math.cos(a - 0.05) * 260 * q, y - 96 + Math.sin(a - 0.05) * 260 * q); s.g.lineTo(x + Math.cos(a + 0.05) * 260 * q, y - 96 + Math.sin(a + 0.05) * 260 * q); s.g.fill(); s.g.restore(); } } }
      blast(s, x + 4, y - 96, span(t, at, 4.4), 110); sparks(s, x, y - 96, t - at, 70, 420);
    });
    if (!out) s.shake(0.25 + swell * 0.25);
    if (out) { const q = ease(span(t, at, 4.7)), bx = mixn(x, s.W * 0.17, q), by = mixn(y - 96, s.H - 70, q) - Math.sin(q * 3.14) * 90; if (t < at + 0.06) s.shake(1); s.souls(t * 2, 60, bx - 10, bx + 140, by + 20, 90, SOULS); s.mage('roberson', 'idle', t * 6, bx, by, { dir: 2, flip: q < 0.9, k: mixn(1.2, 3, q) }); s.flash(1 - span(t, at, at + 0.5), '#c8ff9a'); }
    embers(s, t, Math.round(40 * pain));
  },
};

/** A queda: ele se desmonta na ordem em que foi montado, ao contrário, e um lampião de cada vez se apaga. */
const FALL = { serra: 1.1, guincho: 1.9, corpo: 2.9, cabeca: 3.05 } as const, OUT = [4.3, 4.8, 5.4] as const;
const collapse: Shot = {
  secs: 11.4, fadeIn: 0.3, fadeOut: 0.7,
  cues: [[0.2, () => sfx('growl')], [FALL.serra, () => sfx('block')], [1.65, () => { sfx('thud'); sfx('slash'); }], [FALL.guincho, () => sfx('chain')], [2.45, () => sfx('thud')], [FALL.corpo, () => { sfx('boom'); sfx('quake'); }], [3.7, () => sfx('thud')], ...OUT.map((at) => [at, () => sfx('tick')] as const), [6.2, () => sfx('leaves')]],
  lines: [[6.1, 'O ferro tinha fome, e a raiz tinha tempo: cedo ou tarde, toda fome se deita na terra.', 11.2]],
  draw(s, t) {
    const x = s.W / 2 - 10, y = s.H - 46, burst = t > FALL.corpo, sink = span(t, 0.2, 2.8), k = kneel(t), hx = x + 62, hy = y - 10, near = ease(span(t, 3.9, 6));
    const pose: Pose = { ...k, bob: k.bob + sink * 9, lean: 0.12 + sink * 0.12 + Math.sin(t * 44) * 0.02 * sink, heat: 1.4 + sink * 0.2, eyes: Math.floor(t * 9) % 4 ? [2, 1, 2] : [0, 1, 0], loose: { serra: drop(t, FALL.serra, 62, 118, 0.9), guincho: drop(t, FALL.guincho, 70, -58, -0.8), ...(burst ? { tronco: { x: 0, y: 0, hide: true }, pernas: { x: 0, y: 0, hide: true }, cabeca: { x: 0, y: 0, hide: true } } : {}) } };
    zoom(s, mixn(x, hx + 6, near), mixn(s.H - 110, hy - 16, near), mixn(1.2, 2.6, near), () => {
      yard(s, 60, 0.3); s.glow(x, y - 90, 240, '#ff8a2a', burst ? 1 - span(t, 3, 4.4) : 0.7 + sink * 0.4); shadow(s, x, y + 4, 100); s.mor(pose, x, y);
      if (burst) { // sobram as pernas dobradas, chapas espalhadas e o elmo
        const only = (keep: Limb, o: Loose): Partial<Record<Limb, Loose>> => ({ pernas: { x: 0, y: 0, hide: true }, tronco: { x: 0, y: 0, hide: true }, cabeca: { x: 0, y: 0, hide: true }, guincho: { x: 0, y: 0, hide: true }, serra: { x: 0, y: 0, hide: true }, [keep]: o }), fall = drop(t, FALL.cabeca, 154, 44, 0.42);
        s.mor({ ...REST, t: 1, bob: 26, feet: [[-46, 0], [44, 0]], loose: only('pernas', { x: 0, y: 0 }) }, x, y, { tint: '#120a0c', tk: 0.45 });
        for (let i = 0; i < 12; i++) { const q = clamp01((t - FALL.corpo) / 0.9), dx = (rnd(i) - 0.5) * 330, up = Math.sin(q * 3.14) * (60 + rnd(i + 4) * 90); s.g.save(); s.g.translate(x + dx * q, mixn(y - 80, y + 6 + rnd(i + 8) * 14, q) - up); s.g.rotate(rnd(i + 2) * 6 * q); s.g.fillStyle = ['#74371f', '#a85a2c', '#5c6072'][i % 3]!; s.g.fillRect(-9, -4, 10 + rnd(i) * 14, 7); s.g.fillStyle = '#d8935a'; s.g.fillRect(-9, -4, 10 + rnd(i) * 14, 2); s.g.restore(); }
        s.mor({ ...REST, t: 1, bob: 0, jaw: 0.3, eyes: [t > OUT[2] ? 0 : 2, t > OUT[0] ? 0 : 1, t > OUT[1] ? 0 : 1], loose: only('cabeca', { ...fall, x: fall.x }) }, x, y);
        blast(s, x, y - 84, span(t, FALL.corpo, 4.4), 130); sparks(s, x, y - 84, t - FALL.corpo, 90, 460); for (let i = 0; i < 4; i++) steam(s, x + (i - 1.5) * 50, y - 20, (t * 0.5 + i * 0.33) % 1.3, 6);
        const grow = ease(span(t, 6, 7.6)); if (grow > 0) { const sx = x + 98, sy = y + 6; s.glow(sx, sy - 14, 34, '#9be878', 0.8 * grow); for (let i = 0; i <= 12 * grow; i++) s.dot(sx + Math.sin(i * 0.5) * 1.6, sy - i * 1.7, 2.4, i % 2 ? '#51aa4c' : '#3f7a2e'); if (grow > 0.6) { const q = span(grow, 0.6, 1); s.dot(sx - 4 * q, sy - 20, 5 * q, '#94c858'); s.dot(sx + 4 * q, sy - 22, 5 * q, '#b4e68c'); } }
      }
      sparks(s, x + 46, y - 120, t - FALL.serra); sparks(s, x + 176, y - 6, t - 1.65); sparks(s, x - 42, y - 124, t - FALL.guincho); sparks(s, x - 100, y - 6, t - 2.45);
      if (!burst && sink > 0.3) flame(s.g, [x + 4, y - 86], { a: -1.1 + Math.sin(t * 3) * 0.3, len: 70 * sink, k: 0.3 * sink }, t);
    });
    if (t > FALL.corpo && t < FALL.corpo + 0.06) s.shake(1); if ((t > 1.65 && t < 1.7) || (t > 2.45 && t < 2.5) || (t > 3.7 && t < 3.75)) s.shake(0.55); s.flash(burst ? 1 - span(t, FALL.corpo, 3.5) : 0, '#ffb04a');
    if (t > 5.8) s.souls(t, Math.round(50 * span(t, 5.8, 8)), 0, s.W, s.H, s.H, SOULS); embers(s, t, Math.round(34 * (1 - span(t, 3.4, 5))));
  },
};

/** Por momento da história: `chefe`, `metade` e `fim`. */
export const MOR = { awakening, breakout, collapse } as const satisfies Record<string, Shot | readonly Shot[]>;
