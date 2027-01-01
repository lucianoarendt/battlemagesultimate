import { sfx } from '../audio/sfx.ts';
import { type Shot, ease, mixn, rnd, span } from '../ui/cine.ts';
import { act, camera, person, scenery, stage, steps, wash } from './atuar.ts';
import { beam } from './cripta-cenas.ts';
import { DYNAMO_SHOTS } from './dinamo-cenas.ts';
import { eyes } from './mage-card.ts';
import { shade, shadow } from './mor-cenas.ts';
import { held, look, prop } from './neve.ts';
import { bolt, clap, fade, kite, pane, rain, skyline, street, string, strung } from './tempestade.ts';
import { KID, lit, town } from './torre-palco.ts';
import { VOLTAIRE_SHOTS } from './voltaire-cenas.ts';

/** Folhas das cenas da Torre: as da chegada, e as que podem vir baixando durante o jogo. */
export const RAINFALL = ['cena_torre_ceu', 'cena_torre', 'cena_torre_rua', 'foes', 'posters_torre', 'relogio_torre', 'tempestade', 'ice_masmorra_torre'] as const;
export const STORM = ['cena_torre_sala', 'cena_torre_topo', 'cena_torre_alto', 'cena_torre_rua_noite', 'cena_torre_lar', 'posters', 'posters_dinamo'] as const;

const arrival: Shot[] = [
  { // uma pergunta na rua, e uma resposta pronta
    secs: 9.4, fadeIn: 1.1, fadeOut: 0.3, cues: [[0.8, () => sfx('memory')], [4.9, () => sfx('fuse')], [5.6, () => sfx('type')]],
    lines: [[1.2, '— Por que o vento só mora lá em cima?', 4.2, 'menina'], [7, '— Não foi isso que eu perguntei.', 9.1, 'menina']],
    draw(s, t) {
      const x = 380 - s.W / 2, y = s.H - 38, mx = s.W * 0.44; look(s, mixn(s.W * 0.44, s.W * 0.56, ease(span(t, 4.4, 6))), s.H * 0.58, mixn(1.12, 1.3, ease(t / 9.4)), () => {
        street(s, x, 0.18); for (const [id, fx, dy, flip] of [['crianca_a', 0.2, -20, false], ['crianca_b', 0.86, -10, true]] as const) { s.glow(s.W * fx + (flip ? -10 : 10), y + dy - 34, 46, '#7fe0d0', 0.8); prop(s, id, 0, s.W * fx, y + dy, { k: 0.66, flip }); }
        { const drop = ease(span(t, 4.6, 4.9)), hx = mx + 30 - drop * 14, hy = y - 66 + drop * 43; string(s, [hx - 3, hy + 20], [hx, hy], 6); string(s, [hx, hy], [mx + 60, y - 180], 10); } kite(s, t, mx + 62, y - 212, 0.42); prop(s, 'menina', t < 4.8 ? 7 : 6, mx, y, { k: 0.78 }); pane(s, s.W * 0.68, y - 14, 0.6, 'VAI CHOVER\nÀS SEIS.', span(t, 5.4, 6.4), t > 4.9 ? 1 : 0);
      }); rain(s, t, 24, 0.6);
    },
  },
  { // a mão se abre
    secs: 8, fadeIn: 0.3, fadeOut: 0.1, cues: [[3, () => sfx('type')], [5.2, () => sfx('blink')]],
    lines: [[0.8, 'Tinha uma pergunta presa na ponta da linha, mas o vidro brilhou primeiro, e ela esqueceu o que era.', 7]],
    draw(s, t) {
      const x = s.W * 0.5, y = s.H * 0.62, open = t > 4.8, gone = span(t, 5, 6.4) ** 2, tug = Math.max(0, 1 - Math.abs(t - 1.1) * 3, 1 - Math.abs(t - 2.3) * 2.6, 0.7 - Math.abs(t - 3.5) * 2) + (t < 4.8 ? Math.sin(t * 9) * 0.06 : 0), sag = ease(span(t, 3.8, 4.8)) * 10; look(s, mixn(x + 14, x - 24, ease(span(t, 2.6, 4.6))), y, 1.08, () => {
        skyline(s, 120); shade(s, 0.45); s.glow(s.W * 0.12, y, 220, '#7fe0d0', 0.5 * span(t, 2.6, 4)); held(s, 'mao_menina', open ? 0 : 1, x + 40 + tug * 5, y - tug * 9 + sag, { k: 1 }, () => { const gx = x + 28 + gone * 60 + tug * 5, gy = y - gone * 330 - tug * 9 + (open ? 0 : sag); if (gone < 1) strung(s, [x + 130 + gone * 60, -60 - gone * 330], gx, gy, [gx - 12, gy + 74], 18 * (1 - gone)); });
      }); rain(s, t, 50);
    },
  },
  { // a pipa sobe, e a torre aparece atrás dela
    secs: 8.6, fadeIn: 0.1, fadeOut: 0.5, cues: [[0.4, () => sfx('swing')], [3.2, () => sfx('omen')], [4.6, () => { clap(); sfx('judgment'); }]],
    title: { at: 4.8, until: 8.3, place: 'baixo', kicker: 'Capítulo 5', name: 'A Torre dos Raios', sub: 'Toda resposta, antes da pergunta', color: '#ffe95e' },
    draw(s, t) {
      const up = ease(span(t, 0, 4.4)), mid = 380 - s.W / 2, kx = mixn(s.W * 0.3, s.W * 0.47, up), ky = mixn(s.H * 1.1, s.H * 0.3, up), k = fade(t, 4.6, 0.8), sway = Math.sin(t * 2) * 10; look(s, s.W / 2, s.H * 0.5, mixn(1.3, 1.02, up), () => {
        const drop = mixn(-40, 96, up); skyline(s, mid * 0.7); s.layer('torre', mid, drop); if (k > 0) for (const q of [0, 1]) bolt(s, [s.W * (0.36 + q * 0.3), -30], [s.W / 2, s.H - 370 + drop], k, 31 + q * 8 + Math.floor(t * 8), 5 - q * 2);
        string(s, [kx + sway - 6, ky + 34], [kx + sway - 70, ky + 200], 26, 0.8); kite(s, t, kx + sway, ky, mixn(0.8, 0.32, up), -0.2);
      }); if (t > 4.6 && t < 4.7) s.shake(1); s.flash(k * 0.7, '#e8dcff'); rain(s, t, 90);
    },
  },
  { // quem chega
    secs: 7.4, fadeIn: 0.4, fadeOut: 0.5, cues: [[0.5, () => sfx('thud')], [1.2, () => sfx('thud')]],
    lines: [[2.6, '— Ninguém olhou para nós.', 4.5, 'necromante'], [4.8, '— Ninguém olhou para nada.', 7, 'nivea']],
    draw(s, t) {
      const y = 366, nx = mixn(60, 382, span(t, 0, 2.4)), pass = span(t, 3.4, 4.7), ix = t < 3.4 ? mixn(-20, 296, span(t, 0, 2.6)) : mixn(296, 520, pass), go = t < 2.6 || (t > 3.4 && t < 4.7); stage(s, camera(t, [0, [260, 214, 1]], [2.2, [360, 226, 1.15]], [3.4, [396, 240, 1.45]], [4.5, [460, 250, 1.55]], [7.4, [464, 250, 1.65]]), () => {
        town(s, 0.2); for (const [i, k, x, flip] of [[0, 1, 236, false], [1, 0, 440, true], [2, 2, 580, true], [3, 1, 648, true]] as const) lit(s, k, act(t + i * 0.9, [0, [0, 1, 0, 1, 1, 0, 2, 0, 3, 1], 2.6]), x, 352 + (i % 2) * 4, t, { flip });
        person(s, t < 2.4 ? 'necro_anda' : 'necro_lado', t < 2.4 ? act(t, [0, steps(), 9]) : act(t, [2.4, 0], [2.8, 5], [3.8, 2], [4.6, 0], [5.6, 3], [6.5, 2]), nx, y); person(s, go ? 'niv_anda' : 'niv_lado', go ? act(t, [0, steps(), 9]) : act(t, [2.6, 0], [4.7, 0], [5, 2], [5.9, [0, 1]], [6.4, 3]), ix, y + 8, { flip: t > 5.9 });
      }); rain(s, t, 110);
    },
  },
];

const ending: Shot[] = [
  DYNAMO_SHOTS.collapse,
  ...VOLTAIRE_SHOTS.dawnless,
  { // a máquina que espera
    secs: 7.4, fadeIn: 0.8, fadeOut: 0.6, cues: [[0.5, () => sfx('gate')], [2, () => sfx('omen')], [5, () => sfx('seal')]],
    lines: [[0.9, '— Três vazios, senhor. Ele está recusando todos.', 3.9, 'operario'], [4.4, '— Ele está carregando todos. Para mim.', 6.9, 'barao']],
    draw(s, t) {
      const { g, W, H } = s, x = W / 2, y = H * 0.46; g.fillStyle = '#0a0709'; g.fillRect(0, 0, W, H); look(s, x, y, mixn(1, 1.22, ease(t / 7.4)), () => {
        s.glow(x, y, 200, '#b8401a', 0.45 + 0.08 * Math.sin(t * 3)); for (const [r, c, n, v] of [[150, '#1c1418', 24, 0.14], [128, '#2a1e20', 0, 0], [84, '#171013', 16, -0.24]] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + t * v; g.save(); g.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); g.rotate(a); g.fillRect(-7, -7, 14, 14); g.restore(); } }
        g.strokeStyle = '#7a5528'; g.lineWidth = 3; for (const r of [128, 84]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
        for (let i = 0; i < 5; i++) { // chama, gota, um gancho, e duas formas que ainda não se vê bem
          const a = -Math.PI / 2 + (i / 5) * 6.28, px = x + Math.cos(a) * 106, py = y + Math.sin(a) * 106, on = i === 2 ? 0.5 + 0.5 * Math.sin(t * 4) : 0; g.fillStyle = '#7a5528'; g.beginPath(); g.arc(px, py, 21, 0, 7); g.fill(); g.fillStyle = '#050304'; g.beginPath(); g.arc(px, py, 17, 0, 7); g.fill(); s.glow(px, py, 34 * on, '#ffe95e', on); g.save(); g.translate(px, py); g.strokeStyle = ['#b8602a', '#8ccbe6', '#ffe95e', '#3a2a20', '#3a2a20'][i]!; g.lineWidth = 2.5; g.beginPath();
          if (i === 0) { g.moveTo(0, -11); g.quadraticCurveTo(12, 2, 5, 9); g.quadraticCurveTo(0, 12, -5, 9); g.quadraticCurveTo(-11, 2, -3, -3); g.closePath(); } else if (i === 1) { g.moveTo(0, -12); g.quadraticCurveTo(10, 3, 6, 7); g.arc(0, 4, 7, 0.4, 2.74); g.quadraticCurveTo(-10, 3, 0, -12); } else if (i === 2) { g.arc(0, -4, 6, -2.9, 1.2); g.lineTo(0, 7); g.moveTo(-1, 11); g.lineTo(1, 11); } else g.arc(0, 0, 8, 0, 7); g.stroke(); g.restore();
        }
        s.glow(x, H - 96, 120, '#b8602a', 0.55); g.fillStyle = '#040203'; g.beginPath(); g.ellipse(x, H + 40, 74, 120, 0, 0, 7); g.fill(); g.fillRect(x - 24, H - 172, 48, 74); g.fillRect(x - 42, H - 112, 84, 9); // alguém de cartola, de costas
      });
    },
  },
  { // a única pergunta que ela faz em casa
    secs: 10.6, fadeIn: 0.7, fadeOut: 0.4, cues: [[0.6, () => sfx('tick')], [2.4, () => sfx('thud')], [3.2, () => sfx('gate')], [5, () => sfx('tick')], [7, () => sfx('tick')], [9, () => sfx('tick')]],
    lines: [[0.8, '— Pai, que horas você volta?', 3.2, 'menina'], [5.2, 'Há três pratos na mesa, mas o relógio da cozinha só conhece duas horas: a de entrar e a de sair.', 10.2]],
    draw(s, t) {
      const y = 384, out = span(t, 2.7, 5), walk = t > 5.7 && t < 7.7, gx = mixn(376, 524, span(t, 5.7, 7.7)); stage(s, camera(t, [0, [330, 296, 1.8]], [2.6, [326, 296, 1.8]], [4.2, [280, 286, 1.4]], [5.7, [370, 290, 1.5]], [7.7, [500, 290, 1.6]], [8.5, [512, 280, 1.7]], [10.3, [556, 130, 2.1]]), () => {
        scenery(s, 'torre_lar'); if (t < 2.7) person(s, 'pai_despede', act(t, [0, 0], [0.35, 1], [0.7, [2, 3], 4], [1.7, 1], [2, 4], [2.3, 5]), 278, y); else if (out < 1) { const x = mixn(278, 20, out); shadow(s, x, y + 1, 20); prop(s, 'pai', act(t, [2.7, steps(6), 7]), x, y, { k: KID, flip: true }); }
        const wave = t > 3 && t < 4.7; person(s, walk ? 'dalva_0_anda' : wave ? 'menina_linha' : t < 3 || t > 7.7 ? 'dalva_0_cima' : 'dalva_0_reta', walk ? act(t, [5.7, steps(6), 8]) : wave ? act(t, [3, [0, 1], 6]) : 0, gx, y + 1, { flip: t < 5.4 }); wash(s, '#1a1020', 0.1 + 0.2 * out);
        const { g } = s, a = -Math.PI / 2 + Math.PI * Math.floor(t) * 0.12; g.save(); g.translate(566, 104); g.strokeStyle = '#1a1220'; g.lineCap = 'round'; for (const [an, l, w] of [[a, 24, 3], [a * 0.3 + 2, 15, 4]] as const) { g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(an) * l, Math.sin(an) * l); g.stroke(); } g.restore();
      });
    },
  },
  { // o ponteiro anda para trás, e a chuva sobe
    secs: 5.6, fadeIn: 0.2, fadeOut: 0.06, cues: [[0.4, () => sfx('clock')], [1.4, () => sfx('clock')], [2.2, () => sfx('clock')], [3.4, () => sfx('omen')]],
    draw(s, t) {
      const x = s.W / 2, y = s.H / 2, { g } = s, back = t < 1.2 ? 0 : (t - 1.2) ** 2 * 0.9, a = -Math.PI / 2 + 0.36 - back; look(s, x, y, 1 + t * 0.03, () => {
        g.fillStyle = '#0c0a18'; g.fillRect(-60, -60, s.W + 120, s.H + 120); s.glow(x, y, 210, '#7a5528', 0.5); for (const [r, c] of [[138, '#1a1220'], [132, '#7a5528'], [122, '#e8dcc0']] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
        g.fillStyle = '#1a1220'; g.font = '22px BattleMages'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ENTRAR', x, y - 88); g.fillText('SAIR', x, y + 88); g.strokeStyle = '#1a1220'; g.lineCap = 'round'; for (const [an, l, w] of [[a, 98, 5], [a * 0.5, 62, 8]] as const) { g.lineWidth = w; g.beginPath(); g.moveTo(x - Math.cos(an) * 14, y - Math.sin(an) * 14); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); } g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill();
      }); for (let i = 0; i < 40; i++) { const q = (back * 0.3 + rnd(i)) % 1; s.dot(rnd(i + 40) * s.W, s.H - q * s.H, 3, '#e8dcc0', back > 0 ? Math.sin(q * 3.14) * 0.8 : 0); }
    },
  },
  eyes('cronos', 2.1),
  {
    secs: 5, fadeIn: 0.3, fadeOut: 0.7, cues: [[0.3, () => sfx('versus')]],
    title: { at: 0.4, until: 5, kicker: 'Em breve · Capítulo 6', name: 'O Relógio Partido', sub: 'Você já esteve aqui.', color: '#e8c874' },
    draw(s, t) { beam(s, s.W / 2, 30 + t * 6, 130 + t * 30, '#7a5528', 0.7); for (let i = 0; i < 60; i++) { const q = 1 - ((t * (0.2 + rnd(i) * 0.3) + rnd(i + 5)) % 1); s.dot(rnd(i + 60) * s.W, s.H - q * s.H, 2 + rnd(i) * 3, i % 2 ? '#e8c874' : '#ffffff', Math.sin(q * 3.14)); } },
  },
];
export const CENAS = { abertura: arrival, encontro: VOLTAIRE_SHOTS.meeting, resgate: VOLTAIRE_SHOTS.rescue, chefe: DYNAMO_SHOTS.awakening, metade: DYNAMO_SHOTS.blackout, oitavo: DYNAMO_SHOTS.eighth, fim: ending } as const satisfies Record<string, readonly Shot[]>;
