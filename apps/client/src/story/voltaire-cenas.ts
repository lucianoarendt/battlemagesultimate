import { sfx } from '../audio/sfx.ts';
import { type Cine, type Shot, clamp01, ease, mixn, rnd, span } from '../ui/cine.ts';
import { mageCard } from './mage-card.ts';
import { shade, shadow } from './mor-cenas.ts';
import { held, look, prop } from './neve.ts';
import { BLUE, actor, asks, bolt, clap, fade, kite, lights, rain, room, skyline, stars, string, strung } from './tempestade.ts';

/** As cenas do Voltaire: o encontro na ponta do para-raios, a escolha de descer, e a rua depois que a luz acabou. */
/** O para-raios em pé no vão da sala, com ele na ponta. `turn`: 0 de costas, 1 com o rosto virado, 2 de frente para quem chegou. */
export function perch(s: Cine, t: number, x: number, y: number, k: number, turn: number, lit = 0): void { prop(s, 'pararaio', 0, x, y, { k }); s.mage('voltaire', 'idle', t * 4, x, y - 97 * k, { k: 1.25 * k, dir: [4, 3, 1][turn]!, tint: '#120e2c', tk: turn === 2 ? 0 : 0.42 * (1 - lit) }); }

const meeting: Shot[] = [
  { // de costas para a porta, de pé na ponta do ferro
    secs: 8.4, fadeIn: 0.6, fadeOut: 0.05, cues: [[0.6, () => sfx('thunder')], [2.6, () => sfx('thud')], [5.2, () => sfx('zap')], [8, clap]],
    lines: [[2.9, '— Desça daí. Esse ferro está vivo.', 5.2, 'necromante'], [5.5, '— Eu sei, e estou contando quanto tempo ele aguenta.', 8.3, 'voltaire']],
    draw(s, t) {
      const x = s.W * 0.56, y = s.H - 40, px = mixn(-30, s.W * 0.2, ease(span(t, 0.8, 2.8))); look(s, mixn(x - 40, x - 20, t / 8), mixn(s.H * 0.4, s.H * 0.5, ease(span(t, 0, 3))), mixn(1.6, 1.08, ease(span(t, 0, 3))), () => {
        const away = fade(t, 0.6, 0.5); room(s, 380 - x, 0.1); bolt(s, [x + 90, -20], [x + 130, 230], away, 21, 2); s.glow(x, 130, 150, '#8a5cff', 0.35 + away * 0.6);
        perch(s, t, x, y, 1.2, 0, away); for (let i = 0; i < 4; i++) { const n = Math.floor(t * 11) + i * 9; if (rnd(n) > 0.45) bolt(s, [x - 26 + rnd(n) * 50, y - 100 * rnd(n + 1)], [x - 26 + rnd(n + 2) * 50, y - 100 * rnd(n + 3)], 0.8, n, 1, BLUE); }
        actor(s, 'necromante', t, px, s.H - 44, { k: 1.4, go: t < 2.8 }); actor(s, 'nivea', t, px - 48, s.H - 34, { k: 1.4, go: t < 2.8 });
      }); rain(s, t, 50); s.flash(0.4 * fade(t, 0.6), '#d8c8ff');
    },
  },
  { // o raio cai a um palmo. Ele nem se mexe; só depois olha para trás
    secs: 5.4, fadeIn: 0.03, fadeOut: 0.15, cues: [[0.1, () => sfx('judgment')], [2.4, () => sfx('omen')]],
    lines: [[2.7, '— Seis segundos, mas me prometeram dez.', 5.1, 'voltaire']],
    draw(s, t) {
      const x = s.W * 0.5, y = s.H + 50, k = fade(t, 0.05, 1.3); look(s, x, s.H * 0.42, mixn(1.12, 1.3, ease(t / 5.4)), () => { room(s, 380 - x, 0.2); s.glow(x, 170, 220, '#ffe95e', 0.25 + k); if (k > 0) bolt(s, [x + 120, -60], [x + 52, y - 160], k, Math.floor(t * 9), 7); perch(s, t, x, y, 2, t > 2.3 ? 1 : 0, 0.3 + k * 0.7); for (let i = 0; i < 20; i++) { const q = t * 0.9 + rnd(i) * 0.3; if (q < 1) s.dot(x + 52 + (rnd(i + 4) - 0.5) * 200 * q, y - 160 - rnd(i + 8) * 90 * q + 200 * q * q, 3, '#ffe95e', 1 - q); } });
      if (t < 0.2) s.shake(1); s.flash(0.95 * fade(t, 0.05, 0.9), '#fff3a0'); rain(s, t, 70);
    },
  },
  ...mageCard('voltaire', { kicker: 'Aquele que escuta o céu', epithet: 'Sete raios, e ainda uma pergunta', says: '— Chegue mais perto, que daí você só ouve o trovão.' }),
];

const rescue: Shot[] = [
  { // o Necromante não discute: aponta para baixo
    secs: 7.6, fadeIn: 0.4, fadeOut: 0.3, cues: [[0.4, () => sfx('zap')], [2, () => sfx('omen')]],
    lines: [[0.4, '— Falta o oitavo, e prometeram que ele cairia aqui.', 3.2, 'voltaire'], [3.4, '— Quando foi a última vez que alguém lá embaixo perguntou alguma coisa?', 7.3, 'voltaire']],
    draw(s, t) { const x = s.W * 0.62, y = s.H - 40; look(s, mixn(s.W * 0.56, s.W * 0.4, ease(span(t, 2.6, 5))), s.H * 0.55, mixn(1.15, 1.36, ease(t / 7.6)), () => { room(s, 380 - x, 0.15); perch(s, t, x, y, 1.2, t > 5.6 ? 2 : 1, 0.6); s.glow(x, 130, 120, '#ffe95e', 0.3); shadow(s, s.W * 0.32, s.H - 42, 24); s.mage('necromante', t > 3.2 ? 'cast' : 'idle', t > 3.2 ? 1 : t * 4, s.W * 0.32, s.H - 44, { k: 1.5, dir: 1 }); actor(s, 'nivea', t, s.W * 0.22, s.H - 34, { k: 1.5 }); }); rain(s, t, 50); },
  },
  { // a cidade, vista de cima. Cada luz é um rosto baixo
    secs: 9, fadeIn: 0.4, fadeOut: 0.3, cues: [[0.4, () => sfx('memory')], [6.2, () => sfx('thunder')]],
    lines: [[3.4, '— Discuti o preço como um sábio, e só não perguntei, por vergonha de já saber, quem o pagaria.', 8.8, 'voltaire']],
    draw(s, t) {
      look(s, s.W / 2, s.H * 0.6, mixn(1, 1.16, ease(t / 9)), () => { skyline(s, 120); s.layer('torre_alto', 60, 0); lights(s, 60, 0, t, () => 1); shade(s, 0.12); });
      const k = ease(span(t, 1, 2)) * (1 - ease(span(t, 7.6, 8.6))); if (k > 0) for (const [i, id] of (['crianca_a', 'menina_vidro', 'crianca_b'] as const).entries()) { const own = clamp01(k * 1.6 - i * 0.3), x = s.W * (0.24 + i * 0.26), y = s.H * 0.72 + (1 - own) * 20, { g } = s; g.save(); g.globalAlpha = own; g.fillStyle = '#0a0c1e'; g.fillRect(x - 70, y - 150, 140, 164); g.strokeStyle = '#2a8a8a'; g.lineWidth = 2; g.strokeRect(x - 70, y - 150, 140, 164); g.restore(); s.glow(x, y - 40, 84, '#7fe0d0', own * (0.7 + 0.1 * Math.sin(t * 7 + i))); prop(s, id, 0, x, y, { k: 0.95, alpha: own }); }
      rain(s, t, 60);
    },
  },
  { // uma pipa presa no cabo. Ele enrola a linha no pulso
    secs: 6.6, fadeIn: 0.3, fadeOut: 0.1, cues: [[0.8, () => sfx('swing')], [2.6, () => sfx('grab')], [4.8, () => sfx('fuse')]],
    draw(s, t) {
      const x = s.W * 0.46, y = s.H * 0.6, f = t < 2.6 ? 0 : t < 3 ? 1 : 2, hx = mixn(-80, x, ease(span(t, 0.6, 2.6))), pull = ease(span(t, 3.2, 5)), kx = mixn(s.W * 0.8, s.W * 0.72, pull), ky = mixn(s.H * 0.3, s.H * 0.34, pull); look(s, s.W / 2, s.H / 2, 1.03 + t * 0.014, () => {
        skyline(s, 150); for (const [w, c] of [[10, '#0c0a18'], [6, '#8a4428'], [2, '#ffc488']] as const) { s.g.strokeStyle = c; s.g.lineWidth = w; s.g.beginPath(); s.g.moveTo(-20, s.H * 0.16); s.g.quadraticCurveTo(s.W * 0.6, s.H * 0.4, s.W + 20, s.H * 0.2); s.g.stroke(); }
        kite(s, t * (1 - pull * 0.5), kx, ky, 0.8, 0.5 - pull * 0.3); s.glow(hx + 20, y, 110, '#ffe95e', 0.35 + pull * 0.4); held(s, 'mao_voltaire', f, hx, y, { k: 0.95 }, () => { const gx = x + 22, sway = f < 2 ? Math.sin(t * 3) * 8 : 0; if (f < 2) string(s, [kx, ky], [gx - 34 + sway, y + 96], 34); else strung(s, [kx, ky], gx, y + 4, [gx - 10, y + 96], mixn(50, 6, pull)); });
      }); rain(s, t, 80);
    },
  },
  { // e pula
    secs: 7.4, fadeIn: 0.1, fadeOut: 0.5, cues: [[1, () => sfx('blink')], [1.9, () => { clap(); sfx('quake'); }], [4.2, () => sfx('crystal')]],
    lines: [[3.3, '— Vão. Eu seguro a água.', 5, 'nivea'], [5.1, '— Conte até dez. Desta vez vai dar.', 7.3, 'voltaire']],
    draw(s, t) {
      const x = s.W * 0.62, y = s.H - 40, q = span(t, 1, 1.9), land = t > 1.9, vx = mixn(x, s.W * 0.45, q), vy = mixn(y - 116, s.H - 40, q * q) - Math.sin(q * 3.14) * 50, hit = fade(t, 1.9, 0.9); look(s, mixn(x - 20, s.W * 0.42, ease(q)), s.H * 0.55, 1.2, () => {
        room(s, 380 - x, 0.12); prop(s, 'pararaio', t > 1 ? 1 : 0, x, y, { k: 1.2 }); if (hit > 0) for (let i = 0; i < 7; i++) bolt(s, [vx, s.H - 60], [vx + Math.cos(i * 0.9) * 170, s.H - 40 + Math.sin(i * 0.9) * 34], hit, Math.floor(t * 15) + i * 9, 2);
        if (land) actor(s, 'voltaire', t, vx, s.H - 40, { k: 1.5, flip: t < 5 }); else s.mage('voltaire', t > 1 ? 'dash' : 'idle', t > 1 ? 1 : t * 4, vx, vy, { k: 1.5, flip: true }); s.glow(vx, vy - 40, 90 + hit * 160, '#ffe95e', 0.35 + hit * 0.6);
        actor(s, 'necromante', t, s.W * 0.3, s.H - 44, { k: 1.5 }); const cold = ease(span(t, 4, 5.4)); actor(s, 'nivea', t, s.W * 0.18, s.H - 34, { k: 1.5, flip: t > 3 }); s.glow(s.W * 0.18, s.H - 40, 120 * cold, '#a8def2', cold * 0.8); for (let i = 0; i < 26 * cold; i++) s.dot(s.W * 0.18 - rnd(i) * 150, s.H - 30 + (rnd(i + 5) - 0.5) * 26, 3 + rnd(i + 2) * 3, i % 2 ? '#ffffff' : '#a8def2', 0.8);
      }); if (t > 1.9 && t < 2) s.shake(0.9); s.flash(hit * 0.7, '#fff3a0'); rain(s, t, 50);
    },
  },
];

/** A rua sem a luz da torre: só estrelas e uma vela ou outra atrás das janelas. */
function night(s: Cine, t: number, x: number): void { skyline(s, x * 0.4); s.g.save(); s.g.globalAlpha = 0.6; s.g.fillStyle = '#070a24'; s.g.fillRect(-40, -40, s.W + 80, s.H + 80); s.g.restore(); stars(s, t, 1, s.H * 0.6); s.layer('torre_rua_noite', x); shade(s, 0.12); }
const dawnless: Shot[] = [
  { // a primeira pergunta
    secs: 9.6, fadeIn: 0.9, fadeOut: 0.3, cues: [[1.6, () => sfx('thud')], [3.6, () => sfx('memory')]],
    lines: [[1.4, 'Naquela noite, a rua inteira saiu para ver o que tinha apagado.', 4.8], [5.3, '— Moço... por que a linha está zumbindo?', 8.6, 'menina']],
    draw(s, t) {
      const x = 380 - s.W / 2, mx = s.W * 0.38, vx = s.W * 0.58, y = s.H - 38; look(s, s.W / 2, s.H * 0.64, mixn(1.02, 1.3, ease(t / 9.6)), () => {
        night(s, t, x); prop(s, 'crianca_a', 1, s.W * 0.16, y - 26, { k: 0.62 }); prop(s, 'crianca_b', 1, s.W * 0.84, y - 28, { k: 0.62, flip: true }); shadow(s, vx, y + 2, 26); s.glow(vx, y - 50, 120, '#ffe95e', 0.4); s.mage('voltaire', 'idle', t * 4, vx, y, { k: 1.7, flip: true }); actor(s, 'necromante', t, s.W * 0.73, y - 14, { k: 1.55, flip: true });
        const walk = t < 3.4; prop(s, 'menina', walk ? Math.floor(t * 7) % 6 : 7, mixn(s.W * 0.1, mx, ease(span(t, 0.4, 3.4))), y + 2, { k: 0.74 }); { const hx = vx + 13, hy = y - 30; string(s, [hx, hy], [vx + 20, y - 150], 8, 0.9); string(s, [hx - 2, hy + 18], [hx, hy], 4, 0.9); } kite(s, t, vx + 18, y - 190, 0.36);
      });
    },
  },
  { // ele põe a linha na mão dela
    secs: 10.4, fadeIn: 0.3, fadeOut: 0.4, cues: [[1, () => sfx('zap')], [4.6, () => sfx('fuse')]],
    lines: [[0.7, '— Segure. Depois me conte.', 3.2, 'voltaire'], [3.7, '— Dói?', 5.1, 'menina'], [5.5, '— Dói. Em todas.', 7.4, 'voltaire'], [7.9, '— ...Posso ficar com ela?', 10, 'menina']],
    draw(s, t) {
      const x = s.W * 0.5, y = s.H * 0.56, give = ease(span(t, 0.3, 2.4)), closed = t > 3.2, hum = t > 3.9 ? Math.sin(t * 70) * 0.9 : 0; look(s, x, y, 1.02 + t * 0.012, () => {
        s.g.fillStyle = '#080a20'; s.g.fillRect(-60, -60, s.W + 120, s.H + 120); stars(s, t, 0.8, s.H); s.glow(x, y, 180, '#ffe95e', 0.45); // ele traz a linha no punho; ela fecha a mão na sobra; só então ele solta
        const grip = t < 3.5 ? 2 : t < 3.75 ? 1 : 0, vx = x - 50 - (1 - give) * 60 - ease(span(t, 3.9, 5.4)) * 90, vy = y - 40, mx = x + 46 + (1 - give) * 120, my = y + 34 + hum, gx = x + 35, gy = my, slip = ease(span(t, 3.75, 4.1)), far = [x + 150, -30] as const, hx = mixn(vx + 22, gx, slip), hy = mixn(vy + 3, gy, slip);
        held(s, 'mao_voltaire', grip, vx, vy, { k: 0.92 }, () => { if (slip < 1) string(s, [...far], [hx, hy], 14 * (1 - slip)); });
        held(s, 'mao_menina', closed ? 1 : 0, mx, my, { k: 0.92 }, () => { if (slip < 1) string(s, [hx, hy], [gx, gy], 22 * (1 - slip)); else string(s, [...far], [gx, gy], 14 + hum * 3); string(s, [gx, gy], [gx - 8, gy + 84], 8); });
        if (slip < 1) prop(s, 'mao_voltaire_dedos', grip, vx, vy, { k: 0.92 });
        if (t > 4.1) for (let i = 0; i < 3; i++) { const n = Math.floor(t * 9) + i * 7, q = (t * 0.6 + i / 3) % 1; s.dot(mixn(x + 35, x + 150, q), mixn(y + 34, -30, q), 4, '#ffe95e', Math.sin(q * 3.14)); if (rnd(n) > 0.6) bolt(s, [x + 35, y + 20], [x + 35 + (rnd(n + 1) - 0.5) * 60, y + 10 - rnd(n + 2) * 40], 0.8, n, 0.8); }
      });
    },
  },
  { // e então todas querem saber
    secs: 9, fadeIn: 0.4, fadeOut: 0.4, cues: [[0.4, () => sfx('ready')], [2.8, () => sfx('ready')], [5.2, () => sfx('ready')]],
    lines: [[0.4, '— O trovão chega atrasado por quê? — E a lua? — E antes do primeiro dia?', 4, 'crianca'], [4.4, '— Ele ainda não respondeu nenhuma.', 6.3, 'necromante'], [6.5, '— Ele está sorrindo.', 8.7, 'nivea']],
    draw(s, t) {
      const x = 380 - s.W / 2, y = s.H - 34; look(s, s.W / 2, s.H * 0.6, 1.24 - t * 0.02, () => {
        night(s, t, x); s.glow(s.W / 2, y - 40, 230, '#ffe95e', 0.5); shadow(s, s.W / 2, y, 30); s.mage('voltaire', 'idle', t * 4, s.W / 2, y - 6, { k: 1.8, dir: 0 }); kite(s, t, s.W * 0.4 + Math.sin(t) * 8, s.H * 0.24, 0.34); { const hop = Math.max(0, Math.sin(t * 5 + 1.7)) * 5, hx = s.W * 0.37 + 27, hy = y - 55 - hop + (Math.floor(t * 5) % 2) * 2; string(s, [s.W * 0.4 + Math.sin(t) * 8, s.H * 0.31], [hx, hy], 16); string(s, [hx, hy], [hx - 4, hy + 20], 5); }
        for (const [i, id, fx] of [[0, 'crianca_a', 0.27], [1, 'menina', 0.37], [2, 'crianca_b', 0.63], [3, 'crianca_a', 0.75], [4, 'crianca_b', 0.17]] as const) { const hop = Math.max(0, Math.sin(t * 5 + i * 1.7)) * 5; prop(s, id, id === 'menina' ? 8 + (Math.floor(t * 5) % 2) : 1 + (Math.floor(t * 5 + i) % 2), s.W * fx, y - 4 - hop + (i % 2) * 10, { k: 0.7, flip: fx > 0.5 }); }
        actor(s, 'necromante', t, s.W * 0.92, y - 20, { k: 1.5, flip: true }); actor(s, 'nivea', t, s.W * 0.84, y - 12, { k: 1.5, flip: true });
      }); asks(s, t, 16, ease(span(t, 0.5, 2.5)));
    },
  },
  { // os dois, no degrau
    secs: 9.6, fadeIn: 0.5, fadeOut: 0.6, cues: [[0.6, () => sfx('memory')]],
    lines: [[0.8, '— Eu sei o que você quer perguntar.', 3.1, 'voltaire'], [3.7, '— Então não pergunte por mim.', 6, 'necromante'], [6.6, '— Fica comigo, então. Até você querer ouvir.', 9.2, 'voltaire']],
    draw(s, t) { const x = 380 - s.W / 2; look(s, s.W * 0.5, s.H * 0.6, mixn(1.4, 1.52, t / 9.6), () => { night(s, t, x); shadow(s, s.W * 0.43, s.H - 48, 24); shadow(s, s.W * 0.57, s.H - 48, 24); s.mage('necromante', 'idle', t * 4, s.W * 0.43, s.H - 50, { k: 1.6, dir: 4 }); s.mage('voltaire', 'idle', t * 4, s.W * 0.57, s.H - 50, { k: 1.6, dir: t > 6.4 ? 3 : 4, flip: t > 6.4 }); }); },
  },
  {
    secs: 5, fadeIn: 0.3, fadeOut: 0.5, cues: [[0.3, () => { sfx('versus'); clap(); }]],
    title: { at: 0.4, until: 5, place: 'lado', kicker: 'Livre · agora também no x1', name: 'Voltaire', sub: '“Fique em campo aberto, que eu quero ver uma coisa.”', color: '#ffe95e' },
    draw(s, t) { skyline(s, 60 + t * 4); shade(s, 0.3); const x = mixn(-120, s.W * 0.28, ease(span(t, 0, 0.8))); s.glow(x, s.H * 0.5, 190, '#ffe95e', 0.5); if (t > 0.8) { const n = Math.floor(t * 8); bolt(s, [x + 60 + rnd(n) * 60, -20], [x + 70, s.H * 0.7], rnd(n) > 0.5 ? 0.9 : 0, n, 3); } s.poster('voltaire', t * 5, x, s.H + 26, { k: 1.25 }); rain(s, t, 70); },
  },
];
export const VOLTAIRE_SHOTS = { meeting, rescue, dawnless } as const satisfies Record<string, readonly Shot[]>;
