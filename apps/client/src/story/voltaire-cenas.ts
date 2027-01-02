import { sfx } from '../audio/sfx.ts';
import { type Cine, type Shot, clamp01, ease, mixn, rnd, span } from '../ui/cine.ts';
import { act, camera, person, put, stage, steps } from './atuar.ts';
import { mageCard } from './mage-card.ts';
import { shade, shadow } from './mor-cenas.ts';
import { held, look, prop } from './neve.ts';
import { BLUE, asks, bolt, clap, fade, kite, lights, rain, skyline, stars, string, strung } from './tempestade.ts';
import { KID, PALM, crackle, dimTown, hall, onRod } from './torre-palco.ts';

/** As cenas do Voltaire: o encontro na ponta do para-raios, a escolha de descer, e a rua depois que a luz acabou. */

const meeting: Shot[] = [
  { // de costas para a porta, de pé na ponta do ferro
    secs: 8.4, fadeIn: 0.6, fadeOut: 0.05, cues: [[0.6, () => sfx('thunder')], [2.6, () => sfx('thud')], [3, () => sfx('block')], [5.2, () => sfx('zap')], [8, clap]],
    lines: [[2.9, '— Desça daí. Esse ferro está vivo.', 5.2, 'necromante'], [5.5, '— Eu sei, e estou contando quanto tempo ele aguenta.', 8.3, 'voltaire']],
    draw(s, t) {
      const x = 470, y = 366, away = fade(t, 0.6, 0.5), go = ease(span(t, 0.9, 2.7)), nx = mixn(110, 300, go), ix = mixn(20, 206, go); stage(s, camera(t, [0, [470, 108, 2.1]], [1, [468, 116, 1.9]], [2.7, [372, 200, 0.95]], [5.2, [372, 196, 0.98]], [5.21, [462, 102, 2]], [8.4, [464, 98, 2.2]]), () => {
        hall(s, 0.12); bolt(s, [x + 60, -20], [x + 84, 230], away, 21, 2); s.glow(x, 170, 130, '#8a5cff', 0.35 + away * 0.6);
        onRod(s, 'volt_costas', act(t, [0, [0, 1]], [0.65, 2], [1.7, [0, 1]], [4.8, 3], [6.3, [3, 5], 0.9], [7.7, 2]), x, y, 1.2, { lit: away }); crackle(s, t, x, y, 110, BLUE);
        person(s, t < 2.7 ? 'niv_anda' : 'niv_lado', t < 2.7 ? act(t, [0, steps(), 9]) : act(t, [2.7, 3], [4.2, 1], [5.2, 3]), ix, 360); person(s, t < 2.7 ? 'necro_anda' : t > 2.95 && t < 3.5 ? 'necro_gesto' : 'necro_lado', t < 2.7 ? act(t, [0, steps(), 9]) : t > 2.95 && t < 3.5 ? act(t, [2.95, 0], [3.1, 3]) : act(t, [2.7, 3], [4.6, [0, 1]], [5.2, 3]), nx, 366);
      }); if (t > 3.1 && t < 3.16) s.shake(0.2); rain(s, t, 50); s.flash(0.4 * away, '#d8c8ff');
    },
  },
  { // o raio cai a um palmo. Ele nem se mexe; só depois olha para trás
    secs: 5.4, fadeIn: 0.03, fadeOut: 0.15, cues: [[0.1, () => sfx('judgment')], [2.4, () => sfx('omen')]],
    lines: [[2.7, '— Seis segundos, mas me prometeram dez.', 5.1, 'voltaire']],
    draw(s, t) {
      const x = 380, y = 366, k = fade(t, 0.05, 1.3); stage(s, camera(t, [0, [392, 150, 1.25]], [1.9, [392, 148, 1.3]], [2.4, [372, 114, 2.1]], [5.4, [368, 110, 2.3]]), () => {
        hall(s, 0.2); s.glow(x, 180, 190, '#ffe95e', 0.25 + k); if (k > 0) bolt(s, [x + 100, -40], [x + 46, 236], k, Math.floor(t * 9), 6); onRod(s, t < 2.6 ? 'volt_costas' : 'volt_lado', t < 2.6 ? act(t, [0, [0, 1], 2.4], [1.6, 4], [2.2, 3]) : act(t, [2.6, 0], [3.3, 2], [4.2, 5], [4.8, 0]), x, y, 1.2, { flip: t >= 2.6, lit: 0.4 + k });
        for (let i = 0; i < 20; i++) { const q = t * 0.9 + rnd(i) * 0.3; if (q < 1) s.dot(x + 46 + (rnd(i + 4) - 0.5) * 150 * q, 236 - rnd(i + 8) * 70 * q + 150 * q * q, 2, '#ffe95e', 1 - q); }
      }); if (t < 0.2) s.shake(1); s.flash(0.95 * fade(t, 0.05, 0.9), '#fff3a0'); rain(s, t, 70);
    },
  },
  ...mageCard('voltaire', { kicker: 'Aquele que escuta o céu', epithet: 'Sete raios, e ainda uma pergunta', says: '— Chegue mais perto, que daí você só ouve o trovão.' }),
];

const rescue: Shot[] = [
  { // o Necromante não discute: aponta para baixo
    secs: 7.6, fadeIn: 0.4, fadeOut: 0.3, cues: [[0.4, () => sfx('zap')], [2, () => sfx('omen')]],
    lines: [[0.4, '— Falta o oitavo, e prometeram que ele cairia aqui.', 3.2, 'voltaire'], [3.4, '— Quando foi a última vez que alguém lá embaixo perguntou alguma coisa?', 7.3, 'voltaire']],
    draw(s, t) {
      const x = 480, y = 366, back = t > 4.1 && t < 6.2; stage(s, camera(t, [0, [460, 102, 2.05]], [1.5, [458, 102, 2.05]], [2.2, [350, 252, 1.45]], [3.7, [354, 250, 1.45]], [4.3, [464, 106, 1.9]], [7.6, [460, 100, 2.15]]), () => {
        hall(s, 0.15); s.glow(x, 170, 110, '#ffe95e', 0.3); crackle(s, t, x, y, 110, BLUE); onRod(s, t < 1.3 ? 'volt_gesto' : back ? 'volt_costas' : 'volt_lado', t < 1.3 ? 0 : back ? act(t, [4.1, 3], [4.7, 4], [5.6, 3]) : act(t, [1.3, 0], [2.5, 2], [6.2, 2], [6.9, 0]), x, y, 1.2, { flip: true, lit: 0.7 });
        person(s, t < 1.6 ? 'necro_lado' : t < 2 ? 'necro_gesto' : t < 5.4 ? 'necro_ponta' : 'necro_lado', t < 1.6 ? act(t, [0, 3]) : t < 2 ? 1 : t < 5.4 ? 1 : act(t, [5.4, 3], [6.6, [0, 1]]), mixn(286, 300, span(t, 1.6, 2)), 366); person(s, 'niv_lado', act(t, [0, 3], [2.2, 2], [4.4, 1], [5.2, 3]), 226, 358);
      }); rain(s, t, 50);
    },
  },
  { // a cidade, vista de cima. Cada luz é um rosto baixo
    secs: 9, fadeIn: 0.4, fadeOut: 0.3, cues: [[0.4, () => sfx('memory')], [6.2, () => sfx('thunder')]],
    lines: [[3.4, '— Discuti o preço como um sábio, e só não perguntei, por vergonha de já saber, quem o pagaria.', 8.8, 'voltaire']],
    draw(s, t) {
      look(s, s.W / 2, s.H * mixn(0.52, 0.62, ease(t / 9)), mixn(1.18, 1.04, ease(t / 9)), () => { skyline(s, 120); s.layer('torre_alto', 60, 0); lights(s, 60, 0, t, () => 1); shade(s, 0.12); });
      const k = ease(span(t, 1, 2)) * (1 - ease(span(t, 7.6, 8.6))); if (k > 0) for (const [i, id] of [1, 0, 2].entries()) { const own = clamp01(k * 1.6 - i * 0.3), x = s.W * (0.24 + i * 0.26), y = s.H * 0.72 + (1 - own) * 20, { g } = s; g.save(); g.globalAlpha = own; g.fillStyle = '#0a0c1e'; g.fillRect(x - 70, y - 150, 140, 164); g.strokeStyle = '#2a8a8a'; g.lineWidth = 2; g.strokeRect(x - 70, y - 150, 140, 164); g.restore(); s.glow(x, y - 40, 84, '#7fe0d0', own * (0.7 + 0.1 * Math.sin(t * 7 + i))); put(s, `luz_${id}`, act(t + i * 0.7, [0, [0, 1, 0, 1, 1, 0, 2, 0, 3, 3, 1, 0], 2.6]), x, y, { alpha: own }); }
      rain(s, t, 60);
    },
  },
  { // uma pipa presa no cabo. Ele enrola a linha no pulso
    secs: 6.6, fadeIn: 0.3, fadeOut: 0.1, cues: [[0.8, () => sfx('swing')], [2.6, () => sfx('grab')], [4.8, () => sfx('fuse')]],
    draw(s, t) {
      const x = s.W * 0.46, y = s.H * 0.6, f = t < 2.6 ? 0 : t < 3 ? 1 : 2, hx = mixn(-80, x, ease(span(t, 0.6, 2.6))), pull = ease(span(t, 3.2, 5)), kx = mixn(s.W * 0.8, s.W * 0.72, pull), ky = mixn(s.H * 0.3, s.H * 0.34, pull); look(s, s.W * mixn(0.53, 0.47, ease(t / 6.6)), s.H / 2, 1.1, () => {
        skyline(s, 150); for (const [w, c] of [[10, '#0c0a18'], [6, '#8a4428'], [2, '#ffc488']] as const) { s.g.strokeStyle = c; s.g.lineWidth = w; s.g.beginPath(); s.g.moveTo(-20, s.H * 0.16); s.g.quadraticCurveTo(s.W * 0.6, s.H * 0.4, s.W + 20, s.H * 0.2); s.g.stroke(); }
        kite(s, t * (1 - pull * 0.5), kx, ky, 0.8, 0.5 - pull * 0.3); s.glow(hx + 20, y, 110, '#ffe95e', 0.35 + pull * 0.4); held(s, 'mao_voltaire', f, hx, y, { k: 0.95 }, () => { const gx = x + 22, sway = f < 2 ? Math.sin(t * 3) * 8 : 0; if (f < 2) string(s, [kx, ky], [gx - 34 + sway, y + 96], 34); else strung(s, [kx, ky], gx, y + 4, [gx - 10, y + 96], mixn(50, 6, pull)); });
      }); rain(s, t, 80);
    },
  },
  { // e pula
    secs: 7.4, fadeIn: 0.1, fadeOut: 0.5, cues: [[1, () => sfx('blink')], [1.9, () => { clap(); sfx('quake'); }], [4.2, () => sfx('crystal')]],
    lines: [[3.3, '— Vão. Eu seguro a água.', 5, 'nivea'], [5.1, '— Conte até dez. Desta vez vai dar.', 7.3, 'voltaire']],
    draw(s, t) {
      const x = 500, y = 366, q = span(t, 1, 1.9), vx = mixn(x, 416, q), vy = mixn(y - 116, y, q * q) - Math.sin(q * 3.14) * 40, hit = fade(t, 1.9, 0.9), cold = ease(span(t, 4.1, 5.4)); stage(s, camera(t, [0, [470, 116, 1.7]], [0.9, [470, 116, 1.7]], [1.9, [384, 246, 1.25]], [3, [382, 246, 1.3]], [3.5, [226, 270, 1.6]], [5, [220, 270, 1.6]], [5.4, [370, 246, 1.45]], [7.4, [380, 240, 1.65]]), () => {
        hall(s, 0.12); for (let i = 0; i < 46 * cold; i++) { const q2 = rnd(i); s.dot(190 - q2 * 180 * cold, 362 + (rnd(i + 5) - 0.5) * 22, 2 + rnd(i + 2) * 3, i % 2 ? '#ffffff' : '#a8def2', 0.85); } s.glow(204, 356, 90 * cold, '#a8def2', cold * 0.8);
        prop(s, 'pararaio', t > 1 ? 1 : 0, x, y, { k: 1.2 }); if (hit > 0) for (let i = 0; i < 7; i++) bolt(s, [vx, 356], [vx + Math.cos(i * 0.9) * 140, 366 + Math.sin(i * 0.9) * 22], hit, Math.floor(t * 15) + i * 9, 2); s.glow(vx, vy - 30, 80 + hit * 130, '#ffe95e', 0.35 + hit * 0.6);
        if (t < 1.9) put(s, 'volt_gesto', act(t, [0, 0], [0.55, 2], [1, 3]), vx, vy, { flip: true }); else person(s, t < 2.6 || (t > 5.2 && t < 6.6) ? 'volt_gesto' : t > 6.6 ? 'volt_ponta' : 'volt_lado', t < 2.6 ? 4 : t < 5.2 ? act(t, [2.6, 6], [2.9, 0], [4, 1]) : t < 6.6 ? act(t, [5.2, 0], [5.9, 1]) : 0, vx, vy, { flip: t < 4.9 });
        person(s, t > 1.8 && t < 2.7 ? 'necro_gesto' : 'necro_lado', t > 1.8 && t < 2.7 ? 2 : act(t, [0, 3], [2.7, 0], [3.3, 0], [5.3, [0, 1]]), t > 1.8 ? 286 - 6 * span(t, 1.8, 2) : 286, 360, { flip: t > 3.3 && t < 5 }); person(s, t > 3 && t < 3.3 ? 'niv_anda' : 'niv_lado', t > 3 && t < 3.3 ? 2 : act(t, [0, 3], [1.9, 2], [2.6, 0], [3.3, [0, 1]], [3.8, 4], [4.15, 5]), 214, 368, { flip: t > 3 });
      }); if (t > 1.9 && t < 2) s.shake(0.9); if (t > 4.2 && t < 4.27) s.shake(0.25); s.flash(hit * 0.7, '#fff3a0'); rain(s, t, 50);
    },
  },
];

/** As crianças em volta dele. */
const QUESTIONERS = [[4, 'crianca_b', 100], [0, 'crianca_a', 176], [1, 'menina', 264], [2, 'crianca_b', 482], [3, 'crianca_a', 548]] as const;
/** A linha já é dela: ele conta que dói, ela pergunta se pode ficar, e ele se levanta. */
function handed(s: Cine, t: number): void {
  const vx = 474, y = 366, mx = 322, f = t < 7.9 ? act(t, [5.4, [0, 1], 3], [6.6, 0]) : 0, hx = mx + 48, hy = y - 96 - f * 3; stage(s, camera(t, [5.4, [396, 258, 1.65]], [7.7, [396, 258, 1.7]], [8.2, [400, 244, 1.35]], [10.4, [404, 212, 0.98]]), () => {
    dimTown(s, t); s.glow(hx, hy, 50, '#ffe95e', 0.5 + 0.1 * Math.sin(t * 20)); person(s, 'necro_lado', act(t, [5.4, 2], [8, 0]), 616, 356, { flip: true }); person(s, 'volt_lado', act(t, [5.4, 6], [6.9, 2], [7.7, 6], [9.5, 0]), vx, y, { flip: true }); person(s, 'menina_linha', f, mx, y); string(s, [hx, hy], [mx - 30, y - 270], 14, 0.9); string(s, [hx, hy], [hx - 5, hy + 40], 4, 0.9); kite(s, t, mx - 32, y - 296, 0.45);
    for (let i = 0; i < 3; i++) { const q = (t * 0.6 + i / 3) % 1; s.dot(mixn(hx, mx - 30, q), mixn(hy, y - 270, q), 2, '#ffe95e', Math.sin(q * 3.14)); }
  });
}
const dawnless: Shot[] = [
  { // a primeira pergunta
    secs: 9.6, fadeIn: 0.9, fadeOut: 0.3, cues: [[1.6, () => sfx('thud')], [3.6, () => sfx('memory')]],
    lines: [[1.4, 'Naquela noite, a rua inteira saiu para ver o que tinha apagado.', 4.8], [5.3, '— Moço... por que a linha está zumbindo?', 8.6, 'menina']],
    draw(s, t) {
      const vx = 440, y = 366, mx = mixn(70, 326, ease(span(t, 0.5, 3.9))), f = act(t, [0, 3], [1.4, 2], [2.4, 3], [4.4, 2], [6.4, 3], [7.2, 2], [8.7, 1]), [px, py] = PALM[f as 0]; stage(s, camera(t, [0, [370, 210, 0.95]], [1.2, [370, 210, 0.95]], [4.2, [400, 240, 1.35]], [5.2, [382, 260, 1.65]], [9.6, [384, 260, 1.75]]), () => {
        dimTown(s, t); for (const [i, id, x, flip] of [[0, 'crianca_a', 190, false], [1, 'crianca_b', 672, true]] as const) { shadow(s, x, 343, 14); prop(s, id, t > 2 + i ? 1 + (Math.floor(t * 2 + i) % 2) : 1, x, 342, { k: KID, flip }); }
        s.glow(vx, y - 36, 90, '#ffe95e', 0.4); person(s, 'necro_lado', act(t, [0, 3], [2.6, [0, 1]], [5.6, 2], [7.4, 5]), 602, 356, { flip: true }); person(s, 'volt_linha', f, vx, y); string(s, [vx + px, y + py], [vx - 120, y - 270], 14, 0.9); string(s, [vx + px, y + py], [vx + px - 4, y + py + 38], 4, 0.9); kite(s, t, vx - 122, y - 296, 0.45);
        shadow(s, mx, y + 1, 16); if (t < 3.9) put(s, 'dalva_0_anda', act(t, [0, steps(6), 10]), mx, y); else put(s, t > 5.2 && t < 7.6 ? 'menina_linha' : 'dalva_0_cima', t > 5.2 && t < 7.6 ? act(t, [5.2, [0, 1], 3]) : 0, mx, y);
      });
    },
  },
  { // ele põe a linha na mão dela
    secs: 10.4, fadeIn: 0.3, fadeOut: 0.4, cues: [[1, () => sfx('zap')], [4.6, () => sfx('fuse')]],
    lines: [[0.7, '— Segure. Depois me conte.', 3.2, 'voltaire'], [3.7, '— Dói?', 5.1, 'menina'], [5.5, '— Dói. Em todas.', 7.4, 'voltaire'], [7.9, '— ...Posso ficar com ela?', 10, 'menina']],
    draw(s, t) {
      if (t > 5.4) { handed(s, t); return; }
      const x = s.W * 0.5, y = s.H * 0.56, give = ease(span(t, 0.3, 2.4)), closed = t > 3.2, hum = t > 3.9 ? Math.sin(t * 70) * 0.9 : 0; look(s, x, y, 1.02 + t * 0.012, () => {
        s.g.fillStyle = '#080a20'; s.g.fillRect(-60, -60, s.W + 120, s.H + 120); stars(s, t, 0.8, s.H); s.glow(x, y, 180, '#ffe95e', 0.45); // ele traz a linha no punho; ela fecha a mão na sobra; só então ele solta
        const grip = t < 3.5 ? 2 : t < 3.75 ? 1 : 0, vx = x - 50 - (1 - give) * 60 - ease(span(t, 3.9, 5.4)) * 90, vy = y - 40, mx = x + 46 + (1 - give) * 120, my = y + 34 + hum, gx = x + 35, gy = my, slip = ease(span(t, 3.75, 4.1)), far = [x + 150, -30] as const, hx = mixn(vx + 22, gx, slip), hy = mixn(vy + 3, gy, slip);
        held(s, 'mao_voltaire', grip, vx, vy, { k: 0.92 }, () => { if (slip < 1) string(s, [...far], [hx, hy], 14 * (1 - slip)); });
        held(s, 'mao_menina', closed ? 1 : 0, mx, my, { k: 0.92 }, () => { if (slip < 1) dangle(s, [hx, hy], [gx, gy]); else { string(s, [...far], [gx, gy], 14 + hum * 3); string(s, [gx, gy], [gx - 8, gy + 84], 8); } });
        if (slip < 1) prop(s, 'mao_voltaire_dedos', grip, vx, vy, { k: 0.92 });
        if (t > 4.1) for (let i = 0; i < 3; i++) { const n = Math.floor(t * 9) + i * 7, q = (t * 0.6 + i / 3) % 1; s.dot(mixn(x + 35, x + 150, q), mixn(y + 34, -30, q), 4, '#ffe95e', Math.sin(q * 3.14)); if (rnd(n) > 0.6) bolt(s, [x + 35, y + 20], [x + 35 + (rnd(n + 1) - 0.5) * 60, y + 10 - rnd(n + 2) * 40], 0.8, n, 0.8); }
      });
    },
  },
  { // e então todas querem saber
    secs: 9, fadeIn: 0.4, fadeOut: 0.4, cues: [[0.4, () => sfx('ready')], [2.8, () => sfx('ready')], [5.2, () => sfx('ready')]],
    lines: [[0.4, '— O trovão chega atrasado por quê? — E a lua? — E antes do primeiro dia?', 4, 'crianca'], [4.4, '— Ele ainda não respondeu nenhuma.', 6.3, 'necromante'], [6.5, '— Ele está sorrindo.', 8.7, 'nivea']],
    draw(s, t) {
      const y = 366, ky = 74 + Math.sin(t) * 5; stage(s, camera(t, [0, [370, 214, 0.95]], [4, [374, 220, 1.05]], [4.1, [650, 246, 1.6]], [6.4, [654, 246, 1.65]], [6.9, [372, 250, 1.5]], [9, [378, 226, 2]]), () => {
        dimTown(s, t); s.glow(378, y - 30, 170, '#ffe95e', 0.5); person(s, 'volt_conta', act(t, [0, 3], [0.9, 2], [1.7, 5], [2.4, 6], [3.1, 2], [3.8, 3], [4.6, 5], [6.4, [0, 1], 4]), 378, y - 6); kite(s, t, 236, ky, 0.45);
        for (const [i, id, x] of QUESTIONERS) { const up = Math.max(0, Math.sin(t * 5 + i * 1.7)) * 5, yy = y + 6 + (i % 2) * 6; shadow(s, x, yy + 1, 14); if (id === 'menina') { const g = Math.floor(t * 5) % 2; put(s, 'menina_linha', g, x, yy - up); string(s, [238, ky + 32], [x + 48, yy - up - 96 - g * 3], 14); } else prop(s, id, 1 + (Math.floor(t * 5 + i) % 2), x, yy - up, { k: KID, flip: x > 378 }); }
        person(s, 'necro_lado', act(t, [0, [0, 1]], [2.2, 5], [4.2, 0], [5.4, 4], [6.2, [0, 1]]), 634, y - 4, { flip: t < 5.2 }); person(s, 'niv_lado', act(t, [0, [0, 1]], [1.6, 3], [3, 0], [4.8, 2], [6, 6], [7.4, [0, 1]]), 706, y + 2, { flip: true });
      }); asks(s, t, 16, ease(span(t, 0.5, 2.5)));
    },
  },
  { // os dois, no degrau
    secs: 9.6, fadeIn: 0.5, fadeOut: 0.6, cues: [[0.6, () => sfx('memory')]],
    lines: [[0.8, '— Eu sei o que você quer perguntar.', 3.1, 'voltaire'], [3.7, '— Então não pergunte por mim.', 6, 'necromante'], [6.6, '— Fica comigo, então. Até você querer ouvir.', 9.2, 'voltaire']],
    draw(s, t) {
      const gx = mixn(200, 520, t / 9.6), g = Math.floor(t * 4) % 2; stage(s, camera(t, [0, [384, 256, 1.7]], [3.4, [386, 254, 1.75]], [6.4, [384, 246, 1.45]], [9.6, [384, 212, 1]]), () => {
        dimTown(s, t); shadow(s, gx, 343, 10); put(s, 'dalva_0_anda', act(t, [0, steps(6), 9]), gx, 342, { k: 0.8 }); string(s, [gx + 12, 300], [gx - 62, 92], 18, 0.8); kite(s, t, gx - 64, 70, 0.36); shadow(s, gx - 84, 345, 12); prop(s, 'crianca_a', 1 + g, gx - 84, 344 - g * 3, { k: 0.8 * KID });
        const { g: c } = s; for (const [yy, h, col] of [[358, 5, '#5a5488'], [363, 13, '#2c2850'], [376, 24, '#1a1734']] as const) { c.fillStyle = col; c.fillRect(-60, yy, 880, h); } c.fillStyle = '#1a1734'; for (let x = -40; x < 800; x += 64) c.fillRect(x, 358, 1.5, 18);
        put(s, 'necro_degrau', act(t, [0, [0, 1], 1.2], [1.6, 4], [3.2, 2], [4.2, 6], [5.8, 2], [7.4, 4], [8.6, 3]), 336, 370); put(s, 'volt_degrau', act(t, [0, 3], [0.7, 4], [3, 6], [4.6, 0], [6.4, 7], [8, 4], [8.9, 3]), 434, 370, { flip: true });
      });
    },
  },
  {
    secs: 5, fadeIn: 0.3, fadeOut: 0.5, cues: [[0.3, () => { sfx('versus'); clap(); }]],
    title: { at: 0.4, until: 5, place: 'lado', kicker: 'Livre · agora também no x1', name: 'Voltaire', sub: '“Fique em campo aberto, que eu quero ver uma coisa.”', color: '#ffe95e' },
    draw(s, t) { skyline(s, 60 + t * 4); shade(s, 0.3); const x = mixn(-120, s.W * 0.28, ease(span(t, 0, 0.8))); s.glow(x, s.H * 0.5, 190, '#ffe95e', 0.5); if (t > 0.8) { const n = Math.floor(t * 8); bolt(s, [x + 60 + rnd(n) * 60, -20], [x + 70, s.H * 0.7], rnd(n) > 0.5 ? 0.9 : 0, n, 3); } s.poster('voltaire', t * 5, x, s.H + 26, { k: 1.25 }); rain(s, t, 70); },
  },
];
/** A ponta solta da linha: pende numa curva só, de `a` até embaixo, passando por `by`, onde a menina a pega. */
function dangle(s: Cine, a: readonly [number, number], by: readonly [number, number]): void {
  const { g } = s, end = [by[0] - 8, by[1] + 84] as const; g.save();
  for (const [c, w] of [['#1a1630', 3], ['#f4f0e0', 1.4]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(2 * by[0] - (a[0] + end[0]) / 2, 2 * by[1] - (a[1] + end[1]) / 2, ...end); g.stroke(); }
  g.restore();
}
export const VOLTAIRE_SHOTS = { meeting, rescue, dawnless } as const satisfies Record<string, readonly Shot[]>;
