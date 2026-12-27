import { sfx } from '../audio/sfx.ts';
import { URS, type UrsPart, type UrsPose, scrap, ursHug, ursIdle, ursOpen } from '../render/ursao.ts';
import { type Cine, type Shot, ease, mixn, rnd, span } from '../ui/cine.ts';
import { FLOOR, act, camera, hop, person, put, say, scenery, spark, spring, stage, steps, track, wash } from './atuar.ts';
import { shadow } from './mor-cenas.ts';
import { type Pt, poly } from './neve.ts';
import { MIST, RED, WARM, arc, close, envelope, love, parkGate, seal, write } from './parque-palco.ts';

/** As cenas do Ursão: o que ficou no balcão se costura, a Amora abre mão das cartas, e o último abraço. Quem atua é a marionete da luta. */
const BX = 380, BY = 346, K = 0.8, THINGS = ['boneca', 'chapeu', 'retrato', 'chapeu', 'boneca', 'retrato'] as const, ALL: readonly UrsPart[] = ['bracos', 'corpo', 'pes', 'cabeca', 'olhos', 'sorriso', 'brilho', 'porta'];
const only = (...keep: UrsPart[]): UrsPart[] => ALL.filter((p) => !keep.includes(p));
const bear = (s: Cine, p: UrsPose, x = BX, y = BY, k = K): void => { shadow(s, x, y + 4, 130 * k); s.bear(p, x, y, { k }); };
const square = (s: Cine, dark = 0): void => { scenery(s, 'parque_praca'); wash(s, '#1c1238', dark); };
/** A esteira que passa por cima da praça e entra no peito dele. */
const END: Pt = [BX + 34, 214];
function belt(s: Cine, t: number, run: number, to: Pt = END): void { const { g } = s, A: Pt = [790, 96]; g.save(); g.lineCap = 'round'; for (const [w, c] of [[13, '#0b080d'], [9, '#4a3450']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...A); g.lineTo(...to); g.stroke(); } g.restore(); for (let i = 0; i < 14; i++) { const q = (run * 0.1 + i / 14) % 1; s.dot(mixn(A[0], to[0], q), mixn(A[1], to[1], q) + 1, 4, '#8c6a90'); } void t; }
/** A roda-gigante. `split` de 0 a 1 parte ao meio, e cada metade cai para o seu lado. */
function wheel(s: Cine, x: number, y: number, r: number, turn: number, split = 0, squeeze = 0): void {
  const { g } = s, fall = split * split, base = BY + 2; for (const [w, c] of [[9, '#1a0c18'], [5, '#9a3a5c']] as const) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; for (const h of [-1, 1]) { const a = Math.atan2(base - y, r * 0.62) - fall * 1; g.beginPath(); g.moveTo(x + h * r * 0.62 * (1 + fall), base); g.lineTo(x + h * (r * 0.62 * (1 + fall) - Math.cos(a) * (base - y)*(fall ? 1 : 0) - (fall ? 0 : r * 0.62)), base - Math.sin(a) * (base - y) * (fall ? 1 : 0) - (fall ? 0 : base - y)); g.stroke(); } }
  for (const h of [-1, 1]) {
    g.save(); g.translate(x + h * fall * r * 2.5, y + fall * (base - y - r * 0.55)); g.rotate(h * fall * 1.1); g.scale(1 - squeeze * 0.16, 1 + squeeze * 0.08); const a0 = h > 0 ? -Math.PI / 2 : Math.PI / 2;
    for (const [w, c] of [[9, '#1a0c18'], [5, '#e8b04a']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, a0, a0 + Math.PI); g.stroke(); g.lineWidth = w * 0.5; g.beginPath(); g.arc(0, 0, r * 0.62, a0, a0 + Math.PI); g.stroke(); }
    for (let i = 0; i < 10; i++) { const a = turn + (i / 10) * 6.2832, c = Math.cos(a); if (c * h < 0 && split > 0 || (split === 0 && h < 0 && c > 0) || (split === 0 && h > 0 && c <= 0)) continue; const px = c * r, py = Math.sin(a) * r; g.strokeStyle = '#c07a3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(px, py); g.stroke(); g.save(); g.translate(px, py); g.rotate(-h * fall * 0.9); put(s, 'cabine', 0, 0, 16, { k: r / 170 }); g.restore(); }
    g.restore();
  }
  s.dot(x, y, 14 * (1 - split), '#1a0c18'); s.dot(x, y, 9 * (1 - split), '#ffd76b');
}
/** Pano, linha e poeira que saltam de uma costura. */
function burst(s: Cine, x: number, y: number, q: number, n: number, r: number): void { if (q <= 0 || q >= 1) return; for (let i = 0; i < n; i++) { const a = rnd(i + n) * 6.28, d = ease(q) * r * (0.5 + rnd(i)); s.dot(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7 + q * q * 50, 3 + rnd(i + 3) * 4, ['#d9a23a', '#8c6aa8', '#c04a68', '#4a86b0', '#e8d0a0'][i % 5]!, 1 - q); } }
const steam = (s: Cine, t: number, x: number, y: number, k: number): void => { for (let i = 0; i < 14; i++) { const q = (t * 0.6 + rnd(i)) % 1; s.dot(x + (rnd(i + 5) - 0.5) * 190 * K + Math.sin(t * 2 + i) * 6, y - rnd(i + 9) * 170 * K - q * 60, 4 + q * 9, '#f4d8e0', 0.4 * k * Math.sin(q * 3.14)); } };
const heroes = (s: Cine, t: number, nx: number, ax: number, o: { n?: readonly [string, number]; a?: readonly [string, number]; aflip?: boolean } = {}): void => { const [n, nf] = o.n ?? ['necro_livre', act(t, [0, 6])], [a, af] = o.a ?? ['amora_lado', act(t, [0, 3])]; person(s, n, nf, nx, FLOOR + 2); person(s, a, af, ax, FLOOR + 6, { flip: o.aflip ?? false }); };

// ---- a montagem
const JOIN = [['pes', 2.6], ['corpo', 3.6], ['bracos', 5], ['cabeca', 6.4]] as const;
const awakening: Shot[] = [
  { // a prateleira cai para dentro do Parque, e a Dalva puxa a Crona
    secs: 6, fadeIn: 0.5, fadeOut: 0.06, cues: [[0.5, () => sfx('chain')], [1.3, () => sfx('grab')], [2.4, () => sfx('thud')], [2.8, () => sfx('swing')], [3.6, () => sfx('swing')], [4.4, () => sfx('thud')]],
    draw(s, t) {
      const fell = t > 2.3, rattle = fell ? 0 : span(t, 0.3, 2) * 2.2, run = ease(span(t, 1.5, 2.9)), go = t > 1.5 && t < 2.9; if (t > 2.3 && t < 2.7) s.shake(0.5);
      stage(s, camera(t, [0, [300, 238, 1.6]], [1.6, [330, 244, 1.7]], [2.6, [400, 236, 1.3]], [7.2, [430, 232, 1.34]]), () => parkGate(s, { t, full: 1, shoes: false, dome: false, behind: () => {
        for (const [row, y] of [142, 200].entries()) { poly(s, [[28, y - 28], [324, y - 28], [324, y + 8], [28, y + 8]], '#6e3152'); for (let i = 1; i < 6; i++) s.dot(28 + i * 49, y - 10, 2, '#572642'); const drop = fell ? Math.min(1, (t - 2.3 - row * 0.12) * 2.2) : 0, q = Math.max(0, drop) ** 2; const { g } = s; g.save(); g.translate(30, y + Math.sin(t * 60 + row) * rattle * 0.5); g.rotate(q * 0.42 * (row ? 0.6 : 1)); poly(s, [[0, 0], [294, 0], [294, 7], [0, 7]], '#f0a0b8'); poly(s, [[0, 7], [294, 7], [294, 9], [0, 9]], '#7a2c50'); if (!fell) for (let i = 0; i < 9; i++) put(s, THINGS[(i + row * 2) % 6]!, 0, 18 + i * 32, 1 + Math.abs(Math.sin(t * 34 + i * 2)) * rattle, { k: 0.62, rot: Math.sin(t * 40 + i) * 0.05 * rattle }); g.restore(); }
      }, front: () => {
        s.glow(586, 270, 110 * span(t, 2.6, 3.4), RED, 0.45); if (fell) for (let i = 0; i < 26; i++) { const q = span(t, 2.4 + rnd(i) * 1.5, 3.7 + rnd(i) * 1.6); if (q > 0 && q < 1) { const [x, y] = arc([40 + (i % 13) * 22, i > 12 ? 200 : 142], [586, 300], ease(q), 90 + rnd(i + 3) * 70); put(s, THINGS[i % 6]!, 0, x, y, { k: 0.7, rot: q * 7 * (i % 2 ? 1 : -1), alpha: 1 - span(q, 0.9, 1) }); } }
        const cx = mixn(330, 128, run), dx = mixn(290, 82, run); person(s, go ? 'crona_anda' : 'crona_vazia', go ? act(t, [0, steps(), 14]) : act(t, [0, 0]), cx, FLOOR + 14, { flip: go }); person(s, go ? 'dalva_nova_anda' : 'dalva_nova_estende', go ? act(t, [0, steps(6), 14]) : 1, dx, FLOOR + 18, { flip: go });
      } }));
    },
  },
  { // bonecas, chapéus e retratos se costuram sozinhos
    secs: 8.6, fadeIn: 0.06, fadeOut: 0.06, cues: [...JOIN.map(([, at]) => [at, () => sfx('thud')] as [number, () => void]), [4.2, () => sfx('grab')], [7, () => sfx('grab')]],
    draw(s, t) {
      const last = JOIN.findLast(([, at]) => t >= at)?.[1] ?? -9, hide = JOIN.filter(([, at]) => t < at).map(([p]) => p as UrsPart); if (t > last && t < last + 0.18) s.shake(0.35);
      stage(s, camera(t, [0, [300, 290, 2.2]], [2.4, [380, 280, 2]], [4.4, [380, 250, 1.5]], [6.2, [380, 214, 1.18]], [8.6, [380, 210, 1.1]]), () => {
        square(s, 0.1); wheel(s, 160, 226, 84, t * 0.2); const heap = 1 - span(t, 2.2, 3.8); if (heap > 0) put(s, 'monte', 0, BX, BY + 4, { k: heap * Math.min(1, 0.3 + t * 0.4), sq: 1 - 0.1 * Math.abs(Math.sin(t * 6)) * heap });
        bear(s, { ...URS, t, bob: 6 * spark(t, last, 0.3), hide: [...hide, 'olhos', 'sorriso', 'brilho', ...(hide.includes('corpo') ? ['porta' as const] : [])], eyes: 1, heat: 0, open: 1, tilt: 0.12 * spark(t, 6.4, 0.5) });
        for (let i = 0; i < 34; i++) { const at = 0.1 + i * 0.19, q = span(t, at, at + 0.9); if (q <= 0 || q >= 1) continue; const goal: Pt = [BX + (rnd(i) - 0.5) * 130, t < 3 ? BY - 30 : t < 5.4 ? BY - 120 * K : BY - 260 * K], [x, y] = arc([i % 2 ? -30 : 60, 220 + rnd(i + 2) * 120], goal, ease(q), 60 + rnd(i + 4) * 70); put(s, THINGS[i % 6]!, 0, x, y, { k: 0.75, rot: q * 6 }); const { g } = s; g.strokeStyle = '#ffe0c0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + goal[0]) / 2, y - 40, goal[0], goal[1]); g.globalAlpha = 0.7; g.stroke(); g.globalAlpha = 1; }
        for (const [p, at] of JOIN) burst(s, BX, BY - { pes: 20, corpo: 110, bracos: 140, cabeca: 250 }[p] * K, span(t, at, at + 0.7), 22, 130);
      });
    },
  },
  { // no lugar do coração, os sapatinhos; depois, a primeira carta
    secs: 8, fadeIn: 0.06, fadeOut: 0.06, cues: [[2, () => sfx('block')], [4.6, () => sfx('leaves')], [5, () => sfx('fire')], [5.2, () => sfx('drain')]],
    draw(s, t) {
      const lit = span(t, 5, 5.5), CX = BX, CY = BY - 138 * K; stage(s, camera(t, [0, [CX, CY - 4, 2.9]], [2.4, [CX, CY, 3.5]], [4.4, [CX, CY, 3.6]], [8, [CX, CY, 3]]), () => {
        square(s, 0.1); bear(s, { ...URS, t, open: 1, heat: lit * 1.1 + 0.4 * spark(t, 5, 0.6), hide: ['olhos', 'sorriso', ...(lit > 0 ? [] : ['brilho' as const])], eyes: 1 }); const q = ease(span(t, 0.5, 2)), { g } = s;
        if (t < 2) { g.fillStyle = '#2c1830'; g.beginPath(); g.arc(CX, CY, 31, 0, 7); g.fill(); s.glow(mixn(CX - 90, CX, q), mixn(CY + 50, CY, q), 40, WARM, 0.5); put(s, 'sapatinhos', 0, mixn(CX - 90, CX, q), mixn(CY + 64, CY + 12, q) - Math.sin(q * 3.14) * 34, { k: mixn(0.8, 0.5, q), rot: (1 - q) * -0.8 }); }
        else if (lit < 1) { s.glow(CX, CY, 40, WARM, 0.5 * (1 - lit)); s.dot(CX, CY + 5, 14, '#2c1830', 1 - lit); put(s, 'sapatinhos', 0, CX, CY + 12, { k: 0.5, alpha: 1 - lit }); } const c = span(t, 3.8, 5); if (c > 0 && c < 1) put(s, 'carta', 0, mixn(CX + 120, CX, ease(c)), mixn(CY - 60, CY + 6, ease(c)), { k: 0.7, rot: c * 4, alpha: 1 - span(c, 0.9, 1) }); s.glow(CX, CY, 150 * lit, '#ff9a5a', 0.5 + 0.1 * Math.sin(t * 9));
      });
    },
  },
  { // os olhos de botão se abrem
    secs: 4.6, fadeIn: 0.06, fadeOut: 0.06, cues: [[1.2, () => sfx('versus')], [2.6, () => sfx('grab')], [3, () => sfx('grab')]],
    draw(s, t) { const on = t > 1.2; stage(s, camera(t, [0, [BX, BY - 290 * K, 2.6]], [1.1, [BX, BY - 290 * K, 2.6]], [1.5, [BX, BY - 280 * K, 2.2]], [4.6, [BX, BY - 264 * K, 1.95]]), () => { square(s, 0.1); bear(s, { ...ursIdle(t), eyes: on ? 0 : 1, smile: t < 2.6 ? 2 : t < 3 ? 1 : 0, tilt: track(t, [0, 0.16], [1.1, 0.16], [1.5, 0], [3.2, 0], [4, -0.12]), nod: 10 * (1 - span(t, 1, 1.5)), heat: 1 }); for (const e of [-1, 1]) s.glow(BX + e * 48 * K, BY - 302 * K, 50 * spark(t, 1.2, 1.4), '#ff8a9a', 1); }); },
  },
  { // o Barão só quer o lacre
    secs: 14.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[3.8, () => sfx('gate')], [6.8, () => sfx('tick')], [9.2, () => sfx('gate')], [12.6, () => sfx('swing')]],
    lines: [say(0.5, 'A cidade inteira já passou pelo balcão, senhor.', 'guarda'), say(4, 'E o lacre do balcão?', 'barao'), say(6.6, 'Cheio, senhor.', 'guarda'), say(8.8, 'Então tragam o lacre e deixem o urso com eles.', 'barao')],
    draw(s, t) {
      const off = t > 12.6, x = mixn(232, 40, ease(span(t, 12.6, 14.2))), up = 1 - 0.5 * hop(t, 6.6, 0.8), on = Math.max(span(t, 3.9, 4.2) * (1 - span(t, 5.6, 6)), span(t, 8.7, 9) * (1 - span(t, 11.7, 12.2))) * (0.7 + 0.3 * Math.sin(t * 17));
      stage(s, camera(t, [0, [270, 262, 2]], [3.8, [276, 262, 2.1]], [4.2, [306, 250, 2.6]], [6.2, [306, 250, 2.6]], [6.6, [244, 270, 2.7]], [8.4, [244, 270, 2.8]], [9, [290, 254, 2]], [12.4, [290, 254, 2]], [13.2, [250, 246, 1.5]], [14.4, [230, 246, 1.5]]), () => {
        square(s, 0.1); s.bear(ursIdle(t), 540, BY - 12, { k: 0.72, tint: '#2a1440', tk: 0.55 }); s.glow(540, 236, 60, '#ff9a5a', 0.4); const { g } = s; for (const [w, c] of [[13, '#1a0c18'], [8, '#8a5a2a'], [2, '#e8b04a']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(336, BY + 4); g.lineTo(336, 246); g.quadraticCurveTo(336, 232, 322, 232); g.stroke(); } poly(s, [[324, 224], [302, 212], [302, 252], [324, 240]], '#1a0c18'); poly(s, [[322, 227], [304, 216], [304, 248], [322, 237]], '#e8b04a'); s.glow(304, 232, 60, '#ff7a3a', on);
        person(s, off ? 'guarda_walk' : 'guarda_cena', off ? act(t, [12.6, steps(6), 12]) : act(t, [0, 7], [2.2, 4], [3.4, 7], [6.4, 4], [8.2, 7]), x, FLOOR + 8, { flip: off }); const hx = x + (off ? -34 : 40), hy = FLOOR - 40 - 6 * (1 - up); g.save(); g.translate(hx, hy); seal(s, 0, -26, 11, 1); s.glow(0, -26, 34, RED, 0.35); put(s, 'redoma', 0, 0, 0, { k: 0.5 }); g.restore();
      });
    },
  },
  { // ele abraça a roda-gigante, e ela se parte
    secs: 8.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.6, () => sfx('boing')], [2.8, () => sfx('grab')], [3.6, () => sfx('chain')], [4.6, () => sfx('boom')], [5.4, () => sfx('quake')]], title: { at: 5.9, until: 8.3, place: 'baixo', name: 'O Ursão', sub: 'Ele só quer um abraço.', color: '#ff9ec0' },
    draw(s, t) {
      const hug = ease(span(t, 2, 3.2)), split = span(t, 4.6, 5.5), sq = span(t, 2.9, 4.5) * (1 + 0.3 * Math.sin(t * 22)), p = t < 2 ? ursOpen(t, span(t, 0.4, 1.4)) : ursHug(t, hug * 0.86 + 0.14 * split), WX = BX, WY = BY - 116; if (t > 4.6 && t < 5) s.shake(0.8); if (t > 5.4 && t < 5.7) s.shake(0.6);
      stage(s, camera(t, [0, [BX, 200, 1.06]], [2, [BX, 200, 1.08]], [4.4, [BX, 222, 1.5]], [4.7, [BX, 216, 1.3]], [8.4, [BX, 204, 1.08]]), () => { square(s, 0.05); shadow(s, BX, BY + 4, 110); s.bear({ ...p, heat: 1.1, tilt: 0.1 * Math.sin(t * 2) + 0.1 * hug }, BX, BY, { k: K, arms: 'nenhum' }); wheel(s, WX, WY, 74, t * 0.3 * (1 - hug), split, sq); s.bear({ ...p, hide: only('bracos') }, BX, BY, { k: K }); burst(s, WX, WY, span(t, 4.6, 5.6), 40, 170); for (let i = 0; i < 12; i++) if (split > 0) s.dot(BX + (rnd(i) - 0.5) * 420, BY - Math.abs(Math.sin((t - 5.3) * 3 + i)) * 8, 6 + rnd(i) * 10, '#8a6a8c', 0.6 * spark(t, 5.4, 1.4)); wash(s, '#1c1238', 0.45 * span(t, 5.7, 6.2)); });
    },
  },
  { // ela não tem medo dele
    secs: 6.2, fadeIn: 0.06, fadeOut: 0.5, cues: [[3.6, () => sfx('love')]], lines: [say(0.8, 'Coitado, ele não sabe a força que tem.', 'amora')],
    draw(s, t) { stage(s, camera(t, [0, [206, 268, 2.5]], [3.4, [210, 268, 2.6]], [4.4, [300, 230, 1.35]], [6.2, [310, 226, 1.3]]), () => { square(s, 0.05); bear(s, { ...ursOpen(t, span(t, 3.4, 4.6)), heat: 1 }, 540, BY - 6); heroes(s, t, 150, 236, { a: ['amora_lado', act(t, [0, 3], [2, 2], [3.4, 3])], n: ['necro_livre', act(t, [0, 6], [1.8, 0], [3.2, 6])] }); }); },
  },
];

// ---- metade: ela abre mão das cartas
const FED = [0.9, 2.3, 3.7] as const, half: Shot[] = [
  { // a cada carta, ele se levanta
    secs: 5.6, fadeIn: 0.4, fadeOut: 0.06, cues: FED.map((at) => [at, () => sfx('fire')] as [number, () => void]),
    draw(s, t) { const last = FED.findLast((at) => t >= at) ?? -9, n = FED.filter((at) => t >= at).length, up = Math.max(0, n - 1 + spring(t, last, 0.7)) / 3; stage(s, camera(t, [0, [BX + 30, 216, 1.7]], [5.6, [BX + 10, 204, 1.12]]), () => { square(s, 0.1); belt(s, t, t); bear(s, { ...ursIdle(t), open: 1, heat: 0.4 + 1.1 * spark(t, last, 1.2), stand: up, step: 0, bob: 8 * (1 - up) }); FED.forEach((at, i) => { const q = span(t, at - 1.4, at); if (q > 0 && q < 1) put(s, 'carta', 0, mixn(700, BX, q), mixn(118, BY - 138 * K - 30 * up, q), { k: 0.75, rot: q * 2 + i, alpha: 1 - span(q, 0.94, 1) }); }); s.glow(BX, BY - 138 * K, 130 * spark(t, last, 1), '#ff9a5a', 0.8); }); },
  },
  { // a bolsa
    secs: 7.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.6, () => sfx('leaves')], [5.6, () => sfx('leaves')]], lines: [say(1, 'Lembra do caldeirão? Ele engasgou quando você derrubou muitas de uma vez.', 'amora')],
    draw(s, t) { stage(s, camera(t, [0, [226, 296, 3]], [0.9, [228, 288, 2.8]], [2.4, [204, 268, 2.1]], [7.4, [200, 266, 2.25]]), () => { square(s, 0.1); heroes(s, t, 140, 232, { n: ['necro_livre', act(t, [0, 0], [3.4, 2], [5, 0])], a: ['amora_lado', act(t, [0, 2], [1.2, 0], [4, 3], [6, 1])], aflip: t > 1 }); put(s, 'bolsa', 1, 232 + (t > 1 ? 12 : -12), FLOOR - 52); }); },
  },
  { // estas não
    secs: 6.8, fadeIn: 0.06, fadeOut: 0.06, cues: [[2, () => sfx('grab')]], lines: [say(2.4, 'Estas não, porque são minhas.', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [150, 288, 2.8]], [1.6, [150, 288, 2.9]], [2.2, [146, 262, 2.6]], [6.8, [146, 260, 2.75]]), () => { square(s, 0.1); heroes(s, t, 140, 244, { n: ['necro_maco', act(t, [0, 0], [1.2, 2], [2, 5], [5.4, 2])], a: ['amora_lado', act(t, [0, 2])], aflip: true }); }); },
  },
  { // ela faz que sim, e começa a jogar
    secs: 7.6, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.7, () => sfx('tick')], [2.8, () => sfx('swing')], [3.7, () => sfx('swing')], [4.6, () => sfx('swing')], [5.5, () => sfx('swing')], [6.4, () => sfx('swing')]],
    draw(s, t) { const n = Math.floor((t - 2.4) / 0.9), q = (t - 2.4) % 0.9, go = t > 2.4 && n < 5, nod = hop(t, 0.6, 0.4) + hop(t, 1.1, 0.4); stage(s, camera(t, [0, [238, 280, 3.4]], [2.2, [238, 280, 3.5]], [2.7, [360, 226, 1.35]], [7.6, [370, 220, 1.2]]), () => { square(s, 0.1); belt(s, t, t); const heat = 0.8 + 0.12 * Math.max(0, n); bear(s, { ...ursIdle(t), open: 1, heat, stand: 0.9 }, 520, BY - 6); s.glow(520, BY - 146 * K, 90 + 14 * Math.max(0, n), '#ff9a5a', 0.5); heroes(s, t, 140, 236, { n: ['necro_livre', 6], a: go ? ['amora_joga', q < 0.36 ? 0 : q < 0.6 ? 1 : 2] : ['amora_lado', nod > 0.4 ? 2 : 7], aflip: t < 2.2 }); put(s, 'bolsa', 1, 236 + (t < 2.2 ? 12 : -12), FLOOR - 52); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const c = span(t, 2.4 + i * 0.9 + 0.4 + j * 0.05, 2.4 + i * 0.9 + 1.2 + j * 0.07); if (c > 0 && c < 1) { const [x, y] = arc([300, 296], [520, BY - 142 * K], c, 60 + j * 26); put(s, 'carta', 0, x, y, { k: 0.72, rot: c * 6 + j, alpha: 1 - span(c, 0.92, 1) }); } } }); },
  },
  { // a última, a assinada
    secs: 9.6, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.4, () => sfx('memory')]], lines: [say(3.3, 'Essa você ia ler para mim.', 'necromante'), say(6.6, 'Eu sei de cor.', 'amora')],
    draw(s, t) {
      if (t < 3) { close(s, [236, 280, 2.8], () => square(s), 0.5, () => { const { g } = s, k = track(t, [0, 0.98], [3, 1.1]); g.scale(k, k); g.rotate(-0.04 + 0.01 * Math.sin(t * 8)); put(s, 'mao_amora', 0, 130, 44, { k: 0.95 }); envelope(s, 132, 80, false); write(s, 'Amora', 0, -4, 62, '#a02c62', 0.12); love(s, 96, 50, 8, RED); put(s, 'mao_amora_dedos', 0, 130, 44, { k: 0.95 }); }); return; }
      stage(s, camera(t, [3, [180, 276, 2.2]], [6.2, [184, 278, 2.3]], [6.6, [232, 292, 2.9]], [9.6, [232, 292, 3.1]]), () => { square(s, 0.1); heroes(s, t, 140, 236, { n: ['necro_livre', act(t, [3, 2], [3.6, 0], [6, 2])], a: ['amora_joga', 3] }); });
    },
  },
  { // ela joga
    secs: 6.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.6, () => sfx('swing')], [3.6, () => sfx('fire')], [4, () => sfx('love')]],
    draw(s, t) {
      const q = span(t, 0.7, 3.6), [x, y] = arc([300, 296], [520, BY - 142 * K], q, 92), hit = span(t, 3.6, 4.4), follow = ease(span(t, 0.7, 3.4)); if (t > 3.6 && t < 3.9) s.shake(0.4);
      stage(s, camera(t, [0, [250, 272, 2.5]], [0.7, [250, 272, 2.5]], [2, [380, 210, 2.3]], [3.6, [505, 236, 2.3]], [4.3, [480, 212, 1.3]], [6.4, [470, 210, 1.2]]), () => { square(s, 0.1); bear(s, { ...ursIdle(t), open: 1, heat: 0.9 + 0.6 * hit, stand: 0.9, smile: t > 5.2 ? 1 : 0, nod: -8 * spark(t, 3.6, 0.8), tilt: 0.05 * Math.sin(t * 20) * hit }, 520, BY - 6); steam(s, t, 520, BY - 40, hit); s.glow(520, BY - 146 * K, 70 + 190 * hit, '#ffd0b0', 0.4 + 0.6 * hit); heroes(s, t, 140, 236, { n: ['necro_livre', act(t, [0, 0], [1.2, 6])], a: ['amora_joga', t < 0.35 ? 3 : t < 0.7 ? 0 : t < 1.1 ? 1 : 2] }); if (q > 0 && q < 1) { s.glow(x, y - 8, 36, WARM, 0.6); put(s, 'carta', 0, x, y, { k: 0.85, rot: Math.sin(follow * 9) * 0.5 }); } }); s.flash(0.5 * spark(t, 3.6, 0.5), '#ffe0d0');
    },
  },
  { // o céu inteiro cheira a amora, e depois a nada
    secs: 7, fadeIn: 0.3, fadeOut: 0.3, cues: [[0.2, () => sfx('love')]],
    draw(s, t) { const on = span(t, 0, 1.2) * (1 - span(t, 3.6, 4.6)); stage(s, camera(t, [0, [380, 140, 1.2]], [7, [380, 108, 1.2]]), () => { square(s); wash(s, '#7a2c8c', 0.6 * on, 'lighter'); for (let i = 0; i < 70; i++) { const q = span(t, rnd(i) * 1.6, 2.4 + rnd(i) * 2), x = 520 + (rnd(i + 3) * 900 - 560) * ease(q), y = 300 - ease(q) * (120 + rnd(i + 7) * 260); if (q > 0 && q < 1) { s.glow(x, y, 12, '#c06ae0', 0.5 * on); love(s, x, y, 4 + rnd(i + 5) * 8, i % 3 ? '#d88af0' : MIST, on * (1 - span(q, 0.85, 1))); } } person(s, 'necro_costas', 0, 300, 330, { k: 0.5 }); wash(s, '#0c0a1c', 0.35 * span(t, 4, 5)); }); },
  },
  { // o sorriso se descostura, e ele continua
    secs: 6.6, fadeIn: 0.2, fadeOut: 0.4, cues: [[1.4, () => sfx('grab')], [2.8, () => sfx('grab')], [4.6, () => sfx('quake')]],
    draw(s, t) { const x = 520, y = BY - 6, m: Pt = [x, y - 290 * K]; if (t > 4.6 && t < 5) s.shake(0.6); stage(s, camera(t, [0, [m[0], m[1] + 6, 2.6]], [3.6, [m[0], m[1] + 8, 2.8]], [4.8, [430, 210, 1.2]], [6.6, [430, 210, 1.2]]), () => { square(s, 0.2); bear(s, { ...(t > 4 ? ursOpen(t, span(t, 4, 5)) : ursIdle(t)), stand: 0.9, eyes: 0, smile: t < 1.4 ? 0 : t < 2.8 ? 1 : 2, spent: true, heat: 0.5, nod: 6 * span(t, 2.8, 3.6) - 6 * span(t, 4.2, 4.8), tilt: 0.1 * span(t, 2.8, 3.6) }, x, y); steam(s, t, x, y - 30, 0.5); const { g } = s; for (const at of [1.4, 2.8]) { const q = span(t, at, at + 1.6); if (q > 0 && q < 1) { g.strokeStyle = '#d32f4a'; g.lineWidth = 2; g.beginPath(); const lx = m[0] + (at > 2 ? -14 : 16), ly = m[1] + 66 + q * q * 100; g.moveTo(lx, ly); g.quadraticCurveTo(lx + 12 * Math.sin(q * 9), ly + 10, lx + 3, ly + 20); g.stroke(); } } heroes(s, t, 140, 236, { a: ['amora_lado', act(t, [0, 3], [5, 2])] }); }); },
  },
];

// ---- o último gesto
const LOOSE = [['sorriso', 1.4], ['olhos', 2.4], ['porta', 3.6], ['bracos', 5], ['cabeca', 6.4], ['pes', 7.4], ['corpo', 8.4]] as const, FX = 338, AX = 412, embrace = (s: Cine, p: UrsPose, n: number, a: number, mid?: () => void): void => { shadow(s, BX, BY + 4, 110); s.bear(p, BX, BY, { k: 0.94, arms: 'nenhum' }); mid?.(); person(s, 'necro_livre', n, FX, FLOOR + 6, { flip: true }); person(s, 'amora_abraca', a, AX, FLOOR + 10); if (!p.hide?.includes('bracos')) s.bear({ ...p, hide: only('bracos') }, BX, BY, { k: 0.94 }); };
const hug: Shot[] = [
  { // os braços se fecham em volta dos dois
    secs: 7.4, fadeIn: 0.6, fadeOut: 0.06, cues: [[2.4, () => sfx('grab')], [4.4, () => sfx('love')]],
    draw(s, t) { const q = ease(span(t, 0.8, 3.6)); stage(s, camera(t, [0, [BX, 206, 1.1]], [3.6, [BX, 236, 1.5]], [7.4, [BX, 250, 1.75]]), () => { square(s, 0.1); embrace(s, { ...ursHug(t, q), eyes: 1, smile: 2, spent: true, heat: 0, nod: 24 * q }, act(t, [0, 6], [2.6, 7]), act(t, [0, 0], [3.4, 1], [5.4, 2])); }); },
  },
  { // ele não sabe onde pôr as mãos
    secs: 7.6, fadeIn: 0.06, fadeOut: 0.06, cues: [[4.4, () => sfx('leaves')]],
    draw(s, t) { stage(s, camera(t, [0, [FX + 30, 268, 2.1]], [3.8, [FX + 20, 268, 2.3]], [7.6, [FX - 6, 272, 3]]), () => { square(s, 0.1); embrace(s, { ...ursHug(t, 1), eyes: 1, smile: 2, spent: true, heat: 0, nod: 24, hide: ['bracos'] }, act(t, [0, 7], [1.5, 2], [2.6, 7], [4.2, 3]), 2); }); },
  },
  { // as costuras se soltam, e ele se desfaz sem barulho
    secs: 13, fadeIn: 0.06, fadeOut: 1.2,
    draw(s, t) {
      const hide = LOOSE.filter(([, at]) => t >= at).map(([p]) => p as UrsPart), empty = t > 8.4, pieces = (back: boolean): void => { for (const [i, [p, at]] of LOOSE.entries()) { const n = { sorriso: 2, olhos: 3, porta: 5, bracos: 12, cabeca: 10, pes: 6, corpo: 14 }[p]; for (let j = 0; j < n; j++) { const q = span(t, at + rnd(j + i) * 0.3, at + 1.7 + rnd(j) * 0.8); if (q <= 0 || q >= 1) continue; const c = scrap(j + i * 9, q), up = { sorriso: 220, olhos: 280, porta: 130, bracos: 130, cabeca: 260, pes: 30, corpo: 120 }[p]; if (Math.abs(c.x) < 80 === back) put(s, THINGS[(i + j) % 6]!, 0, BX + c.x * 0.94, mixn(BY - up, BY, q * q) + (rnd(j) - 0.5) * 40 * (1 - q), { k: 0.75, rot: c.a, alpha: 1 - span(q, 0.92, 1) }); } } }; stage(s, camera(t, [0, [BX, 220, 1.3]], [8, [BX, 224, 1.3]], [13, [BX, 262, 1.9]]), () => {
        square(s, 0.1); const m = span(t, 5, 9.4); if (m > 0) put(s, 'monte', 0, BX, BY + 2, { k: 0.5 + 0.7 * m, alpha: span(t, 5, 5.8) }); embrace(s, { ...ursHug(t, 1), eyes: 2, smile: 2, spent: true, heat: 0, nod: 24, hide }, act(t, [0, 3], [8.8, 2], [10.6, 0]), act(t, [0, 2], [9.4, 1]), () => pieces(true)); pieces(false);
        if (empty) for (let i = 0; i < 12; i++) { const q = (t * 0.14 + rnd(i)) % 1; s.dot(BX + (rnd(i + 3) - 0.5) * 260, BY - q * 170, 3, '#ffe0b0', Math.sin(q * 3.14) * span(t, 8.6, 10)); } s.glow(BX, 270, 160 * span(t, 8.4, 11), WARM, 0.35);
      });
    },
  },
];
export const URSAO_SHOTS = { awakening, half, hug } as const;
