import { sfx } from '../audio/sfx.ts';
import { type Cine, mixn, span } from '../ui/cine.ts';
import { FLOOR, act, camera, person, put, say, scenery, spring, stage, steps, track, wash } from './atuar.ts';
import { DAWN, GREEN, type Rider, boat, lanterns, mist, part, quay, sky, cut } from './gramado-palco.ts';
import { WARM, close, crypt, envelope } from './parque-palco.ts';

/** A chegada: ele tenta ir sozinho, e os outros já estavam na barca. O gesto é a mão que alguém estende. */
const BX = 528, BY = 352, NX = 206, NY = 352, clink = (at: number): readonly [number, () => void] => [at, () => sfx('thud')];
interface Crew { ign?: number | null; cro?: number; vol?: number; amo?: readonly [id: string, f: number, up?: number]; bag?: boolean; rob?: readonly [id: string, f: number]; /** Até onde a luz do lampião chegou, em lugares. */ lit?: number; hop?: number; /** A Nívea de pé, virada para o cais: a pose dela. */ help?: number }
/** A barca com os cinco, do barqueiro à proa. O sexto lugar é o da bolsa. */
function crew(s: Cine, t: number, o: Crew = {}): void {
  const { lit = 9 } = o, dark = (i: number): number => 1 - span(lit, i - 0.6, i + 0.4), breath = Math.floor(t * 1.2) % 2, up = (o.rob?.[1] ?? 0) >= 2, help = o.help !== undefined,
    rob: Rider = { id: o.rob?.[0] ?? 'gr_lampiao', f: o.rob?.[1] ?? breath, at: -1, k: 0.8, dark: 0, flip: !up }, cro: Rider = { id: 'gc_conta', f: o.cro ?? 2, at: 2, dx: -5, dark: dark(2) }, riders: Rider[] = [
    ...(up ? [] : [rob]), ...(o.ign === null ? [] : [{ id: 'gi_dorme', f: o.ign ?? breath, at: 0, dark: dark(0), up: o.hop ?? 0, ...(help && { dx: 52, flip: true }) }]), ...(help ? [{ id: 'gv_lado', f: o.help!, at: 0, dx: -6, up: 4, flip: true }] : [{ id: 'gv_senta', f: breath, at: 1, dark: dark(1) }]),
    ...(o.cro === 1 ? [] : [cro]), { id: 'gl_dorme', f: o.vol ?? breath, at: 3, dark: dark(3) }, ...(o.cro === 1 ? [cro] : []), { id: o.amo?.[0] ?? 'amora_banco', f: o.amo?.[1] ?? 0, at: 5, dark: dark(5), up: o.amo?.[2] ?? 0, flip: true }, ...(up ? [rob] : [])];
  boat(s, t, BX, BY, { riders, dark: dark(1) * 0.8, rot: o.hop ? Math.sin(t * 9) * 0.02 * o.hop : 0, cargo: () => { put(s, 'remo', 0, 20, -10, { k: 0.5 }); if (o.bag !== false) put(s, 'bolsa', 0, 102, -88, { k: 0.8, ...(dark(4) > 0 && { tint: '#101a38', tk: 0.8 * dark(4) }) }); } });
}
const dock = (s: Cine, t: number, o: Crew & { n?: readonly [id: string, f: number]; nx?: number; front?: () => void } = {}): void => quay(s, t, DAWN, { fog: 1, front: () => { crew(s, t, o); person(s, o.n?.[0] ?? 'gn_cais', o.n?.[1] ?? 0, o.nx ?? NX, NY, { k: 0.84 }); s.glow(BX - 172, BY - 60, 90, GREEN, o.help === undefined ? 0.5 : 0.18); o.front?.(); } });

export const ARRIVAL = cut([
  { // as cartas, o envelope, e o fio no lugar do botão
    secs: 5.4, fadeIn: 0.9, fadeOut: 0.06, cues: [[0.9, () => sfx('leaves')], [2.4, () => sfx('leaves')], [3.7, () => sfx('swing')]],
    draw(s, t) {
      if (t > 3.5) { close(s, [320, 250, 2.4], () => crypt(s, t), 0.6, () => { const k = track(t, [3.5, 1.12], [5.4, 1.2]), hx = track(t, [3.9, -420], [4.4, -26], [4.6, -26], [5, -40]), tug = part(t, 4.6, 5), sway = Math.sin(t * 5) * 2; s.g.translate(0, track(t, [3.5, 176], [3.8, 176], [4.25, 14])); s.g.scale(k * 0.74, k * 0.74); s.g.save(); s.g.beginPath(); s.g.rect(-400, 118, 800, 80); s.g.clip(); put(s, 'gola', 0, 0, -84, {}); s.g.restore(); put(s, 'gola', 0, 0, -150, {}); put(s, 'rosto_necro', t > 4.1 ? 1 : 0, 0, -150, {}); s.g.save(); s.g.fillStyle = '#1c1926'; s.g.fillRect(-16, 50, 32, 20); s.g.strokeStyle = '#e0c08c'; s.g.lineWidth = 2.4; s.g.beginPath(); s.g.moveTo(-2, 56); s.g.quadraticCurveTo(9 + sway, 68, t < 4.4 ? 3 + sway : hx + 32, 86 + tug * 3); s.g.stroke(); s.g.restore(); put(s, 'luva', 2, hx, 122, {}); }); return; }
      const second = t > 1.9, a = second ? track(t, [1.9, -430], [2.5, -74], [2.8, -74], [3.5, -420]) : track(t, [0, -400], [0.9, -92], [1.2, -92], [1.9, -430]), took = second ? t > 2.7 : t > 1.1;
      close(s, [320, 290, 3.2], () => crypt(s, t), 0.35, () => { s.glow(60, -90, 260, WARM, 0.5); const pile = (x: number): void => put(s, 'maco_perto', 0, x, 84, { k: 0.72 });
        const letter = (x: number, y: number): void => { s.g.save(); s.g.translate(x, y); envelope(s, 74, 44); s.g.restore(); };
        if (!second || !took) letter(150, 74); if (second && took) letter(a + 80, 24); if (!second) pile(took ? a + 92 : 0); put(s, 'luva', took ? 2 : 0, a - 16, second ? 24 : 16, {}); }, '#140e28');
    },
  },
  { // o cajado erguido na mão, e a tábua que range
    secs: 7, fadeIn: 0.06, fadeOut: 0.06, cues: [...[0.5, 1.1, 1.7, 2.3, 2.9, 3.5, 4.1, 4.7].map((at) => [at, () => sfx('type')] as const), [5.3, () => sfx('gate')]], lines: [[0.8, 'Ele saiu antes do sol, em silêncio, para não acordar ninguém.', 5.2]],
    draw(s, t) { const x = track(t, [0, 60], [5.3, 470]); stage(s, camera(t, [0, [320, 220, 1.05]], [5.2, [430, 236, 1.25]], [5.6, [486, 244, 1.55]], [7, [486, 244, 1.6]]), () => { scenery(s, 'gram_corredor'); person(s, t < 6.4 ? 'gn_cajado' : 'gn_cais', t < 6.4 ? act(t, [0, steps(), 6.4], [5.3, 8]) : 0, x, FLOOR + (t > 5.3 && t < 5.5 ? 1 : 0)); wash(s, '#1c2250', 0.35); s.glow(x + 10, 250, 120, '#8a94d0', 0.18); }); },
  },
  { // o barqueiro que não dorme
    secs: 6.2, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.3, () => sfx('splash')]], lines: [say(1, 'Bom dia, velho amigo. A esta hora, só atravessa quem não quer ser visto.', 'roberson')],
    draw(s, t) { stage(s, camera(t, [0, [300, 262, 1.5]], [6.2, [318, 262, 1.66]]), () => dock(s, t, { lit: -4, nx: track(t, [0, 120], [1, 200]), n: t < 1 ? ['gn_cajado', act(t, [0, steps(), 7])] : ['gn_cais', act(t, [1, [0, 1], 1.2])] })); },
  },
  { // ele aponta a outra margem com a mão livre
    secs: 3.2, fadeIn: 0.06, fadeOut: 0.06, lines: [say(0.5, 'Hoje eu vou atravessar sozinho.', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [236, 246, 2]], [3.2, [244, 246, 2.06]]), () => dock(s, t, { lit: -4, n: ['gn_cais', act(t, [0, 0], [0.35, 2], [2.4, 0])] })); },
  },
  { // a luz acha um rosto de cada vez
    secs: 6.6, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.4, () => sfx('heal')]], lines: [say(2.5, 'Os outros cinco me disseram a mesma coisa, um de cada vez.', 'roberson')],
    draw(s, t) { stage(s, camera(t, [0, [440, 236, 1.1]], [6.6, [450, 242, 1.2]]), () => dock(s, t, { rob: ['gr_lampiao', act(t, [0, 0], [0.35, 2], [0.7, 3])], lit: track(t, [0.5, -2], [2.5, 6]), front: () => s.glow(mixn(360, 690, part(t, 0.5, 2.5)), 268, 130, GREEN, 0.3) })); },
  },
  { // a surpresa
    secs: 4.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.5, () => { sfx('boing'); sfx('splash'); }]], lines: [say(0.6, 'SURPRESA! Espera, eu dormi? Vocês fizeram a surpresa sem mim?', 'ignara')],
    draw(s, t) { stage(s, camera(t, [0, [436, 262, 1.9]], [4.4, [440, 262, 1.96]]), () => dock(s, t, { rob: ['gr_lampiao', 0], ign: act(t, [0, [0, 1], 1.2], [0.5, 2], [1.5, 3], [3.2, 4]), hop: t > 0.5 ? Math.max(0, 7 * (1 - span(t, 0.5, 2.6))) : 0 })); if (t > 0.5) s.flash(0.2 * (1 - span(t, 0.5, 0.8)), '#ffb060'); },
  },
  { // o convite
    secs: 3.4, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.2, () => sfx('leaves')]], lines: [say(0.7, 'O convite veio só para mim.', 'necromante')],
    draw(s, t) { stage(s, camera(t, [0, [224, 244, 2.2]], [3.4, [230, 242, 2.3]]), () => dock(s, t, { n: ['gn_convite', act(t, [0, 0], [0.4, 1])] })); },
  },
  { // o dedo para na bolsa
    secs: 5.8, fadeIn: 0.06, fadeOut: 0.06, cues: [0.8, 1.3, 1.8, 2.3, 2.8].map((at) => [at, () => sfx('count')] as const), lines: [say(0.5, 'A barca tem seis lugares e nós somos cinco, então sobra um. Eu contei duas vezes.', 'crona')],
    draw(s, t) { stage(s, camera(t, [0, [480, 262, 1.7]], [3, [560, 262, 1.8]], [5.8, [572, 262, 1.9]]), () => dock(s, t, { rob: ['gr_lampiao', 0], cro: act(t, [0, 0], [1.4, 2], [1.7, 1], [2.3, 0], [2.3, 1], [2.8, 0], [2.8, 1], [4.6, 2]) })); },
  },
  { // debaixo do chapéu
    secs: 5.6, fadeIn: 0.06, fadeOut: 0.06, lines: [say(0.5, 'Eu já li esse envelope, e a letra é bonita demais para ser de um amigo.', 'voltaire')],
    draw(s, t) { stage(s, camera(t, [0, [576, 262, 2.3]], [5.6, [572, 260, 2.45]]), () => dock(s, t, { rob: ['gr_lampiao', 0] })); },
  },
  { // só por fora
    secs: 6.6, fadeIn: 0.06, fadeOut: 0.06, lines: [say(0.4, 'Você leu a minha carta.', 'necromante'), say(2.7, 'Eu só li por fora, porque quem abriu foi a Amora.', 'voltaire')],
    draw(s, t) { const b = t > 2.4; stage(s, b ? [600, 262, 2] : [232, 244, 2.1], () => dock(s, t, { rob: ['gr_lampiao', 0], n: ['gn_convite', act(t, [0, 1], [2, 2])], amo: ['amora_banco', t > 4.6 ? 5 : 0, t > 4.6 ? spring(t, 4.6, 0.4) * 5 : 0] })); },
  },
  { // o lugar guardado
    secs: 4.2, fadeIn: 0.06, fadeOut: 0.06, cues: [clink(1.1), clink(1.5)], lines: [say(1.7, 'Eu guardei o lugar!', 'amora')],
    draw(s, t) { const pat = t > 1 && t < 1.7; stage(s, camera(t, [0, [650, 266, 2.2]], [4.2, [640, 266, 2.3]]), () => dock(s, t, { rob: ['gr_lampiao', 0], bag: t < 0.6, amo: ['amora_banco', pat ? 6 : t > 1.7 ? 5 : 0, pat ? 3 * Math.abs(Math.sin((t - 1) * 8)) : 0], front: () => { if (t >= 0.6) put(s, 'bolsa', 0, BX + 190, BY - 76, { k: 0.56 }); } })); },
  },
  { // um vão de água entre os dois
    secs: 5.2, fadeIn: 0.06, fadeOut: 0.06, cues: [[0.4, () => sfx('splash')]], lines: [say(1.6, 'Dê a mão e pise devagar, que a madeira está molhada.', 'nivea')],
    draw(s, t) { stage(s, camera(t, [0, [380, 236, 1.12]], [5.2, [350, 240, 1.24]]), () => dock(s, t, { rob: ['gr_lampiao', 0], ign: 4, bag: false, help: act(t, [0, 0], [1.3, 4]), n: ['gn_cais', act(t, [0, 0], [0.8, 3], [2, 0], [3.6, 4])], nx: track(t, [0, NX], [2.6, NX], [3.4, NX + 22]), front: () => put(s, 'bolsa', 0, BX + 190, BY - 76, { k: 0.56 }) })); },
  },
  { // o passo do cais para a barca, de mão dada, e a margem de quem espera
    secs: 7.4, fadeIn: 0.06, fadeOut: 0.3, cues: [clink(1.3), [1.35, () => sfx('splash')], [2.9, () => sfx('splash')], [4.9, () => sfx('splash')]],
    draw(s, t) {
      if (t < 2.3) { close(s, [180, 330, 3], () => { sky(s, DAWN); scenery(s, 'gram_cais'); }, 0.3, () => plank(s, t)); return; }
      const q = part(t, 2.6, 7.4); stage(s, camera(t, [2.3, [400, 236, 1.05]], [7.4, [390, 236, 1.1]]), () => { sky(s, DAWN); mist(s, t, 1, 250); lanterns(s, t, 250, 11, -60 - q * 30, 560 - q * 60, 0.9); scenery(s, 'gram_sede'); s.g.save(); s.g.beginPath(); s.g.rect(0, 250, 760, 160); s.g.clip(); scenery(s, 'gram_cais'); s.g.restore(); const was = s.g; was.save(); was.translate(mixn(-40, 120, q), 14); boatOff(s, t); was.restore(); mist(s, t + 20, 1.1, 390); });
    },
  },
  { // do alto: cinco prédios em volta de um quadrado verde
    secs: 8, fadeIn: 0.5, fadeOut: 0.9, cues: [[0.3, () => sfx('blunder')], [3.4, () => sfx('crystal')]], title: { at: 2.6, until: 7.4, name: 'O Gramado', sub: 'Onde tudo começou.', place: 'baixo', color: '#a8e08a' },
    draw(s, t) { stage(s, camera(t, [0, [380, 300, 2]], [5, [380, 212, 1]], [8, [380, 212, 1]]), () => { scenery(s, 'gram_alto'); wash(s, '#c8b0b0', 0.25 * (1 - span(t, 0, 3))); mist(s, t, 0.5 * (1 - part(t, 0, 4)), 330, '#c0b0b4'); s.glow(380, 214, 150, '#9adf70', 0.2 + 0.06 * Math.sin(t)); }); },
  },
]);
/** O pé que passa do cais para a barca, por cima da água, e a mão que o segura. */
function plank(s: Cine, t: number): void {
  const { g } = s, step = act(t, [0, 0], [0.7, 1], [1.3, 2]), dip = t > 1.3 ? spring(t, 1.3, 0.5) * 7 : 0, hold = part(t, 0.2, 0.7), Y = 66;
  g.fillStyle = '#17324a'; g.fillRect(-420, Y - 100, 840, 320); g.fillStyle = '#2a4c64'; for (let i = 0; i < 26; i++) g.fillRect(-320 + ((i * 97 + t * 9) % 640), Y - 92 + ((i * 37) % 130), 34, 2); for (let i = 0; i < 7; i++) { g.fillStyle = '#3a6078'; g.fillRect(4 + ((i * 47 + t * 14) % 60), Y + 30 + i * 10, 20, 2); }
  for (const [c, x0, y0, w, h] of [['#2b2523', -420, 4, 434, 120], ['#6a5a4a', -420, 0, 434, 24], ['#94806a', -420, 0, 434, 5]] as const) { g.fillStyle = c; g.fillRect(x0, Y + y0, w, h); } g.fillStyle = '#3a3028'; for (let i = 0; i < 6; i++) g.fillRect(-60 - i * 72, Y + 5, 3, 17);
  for (const [c, x0, y0, w, h] of [['#2b2523', 58, 30, 380, 120], ['#8d7d70', 50, 24, 390, 24], ['#dccfb8', 50, 24, 390, 5]] as const) { g.fillStyle = c; g.fillRect(x0, Y + y0 + dip, w, h); }
  const x = mixn(150, 128, hold), y = -104 + dip * 0.5; put(s, 'passo_perto', step, -100, Y + (step === 2 ? dip : 0), { k: 0.8 });
  put(s, 'mao_nivea_perto', 2, x + 30, y + 14, { k: 0.9 }); put(s, 'luva', hold < 0.6 ? 0 : 2, mixn(64, 112, hold), y, { k: 0.72 }); if (hold >= 1) put(s, 'mao_nivea_frente', 0, x + 22, y - 2, { k: 0.9 });
}
/** Todos sentados, e o Roberson rema. */
function boatOff(s: Cine, t: number): void { boat(s, t, 340, 336, { wake: 1, oars: [{ at: -1, a: t * 2 }], riders: [{ id: 'gr_rema', f: act(t, [0, [0, 1, 2, 1], 2]), at: -1, k: 0.8 }, { id: 'gi_dorme', f: 4, at: 0 }, { id: 'gv_senta', f: Math.floor(t) % 2, at: 1 }, { id: 'gc_conta', f: 2, at: 2 }, { id: 'gl_dorme', f: Math.floor(t) % 2, at: 3 }, { id: 'gn_senta', f: act(t, [0, 0], [4, 3]), at: 4, dx: -6 }, { id: 'amora_banco', f: 0, at: 5, dx: 8, flip: true }] }); }
