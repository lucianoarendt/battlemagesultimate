import type { MageId } from '@bm/sim';
import { themeShift } from './music.ts';
import { hertz, midi } from './score.ts';
import { calm } from '../settings.ts';
import { LANDING } from '../ui/entrance.ts';
import { audioTime, later, noise, tone } from './synth.ts';

type Play = (pan: number) => void;
/** Sinos tocando um pedaço do tema, no tom da música do momento: [nota, quando, duração]. */
const quote = (v: number, ...line: readonly (readonly [string, number, number])[]): void => { for (const [n, at, d] of line) { const f = hertz(midi(n) + themeShift()); tone({ f, d, type: 'triangle', v, at, attack: 0.01 }); tone({ f: f * 2, d: d * 0.7, type: 'sine', v: v * 0.5, at }); } };
const SFX = {
  soul: (p) => { tone({ f: 520, to: 880, d: 0.16, type: 'sine', v: 0.22, pan: p }); tone({ f: 1040, to: 620, d: 0.22, type: 'triangle', v: 0.1, pan: p }); },
  arrow: (p) => { noise({ f: 2400, to: 700, d: 0.12, kind: 'bandpass', q: 2, v: 0.35, pan: p }); tone({ f: 190, to: 95, d: 0.1, type: 'triangle', v: 0.3, pan: p }); },
  fire: (p) => { noise({ f: 900, to: 260, d: 0.3, v: 0.45, pan: p }); tone({ f: 220, to: 90, d: 0.2, type: 'sawtooth', v: 0.08, pan: p }); },
  ice: (p) => { tone({ f: 1900, to: 2600, d: 0.09, type: 'triangle', v: 0.14, pan: p }); tone({ f: 2900, to: 1700, d: 0.14, type: 'sine', v: 0.1, at: 0.03, pan: p }); },
  zap: (p) => { tone({ f: 1500, to: 180, d: 0.1, type: 'sawtooth', v: 0.14, pan: p }); noise({ f: 5000, to: 2500, d: 0.08, kind: 'highpass', v: 0.16, pan: p }); },
  clock: (p) => { tone({ f: 1250, d: 0.05, v: 0.1, pan: p }); tone({ f: 830, d: 0.07, v: 0.1, at: 0.06, pan: p }); },
  hit: (p) => { noise({ f: 1200, to: 200, d: 0.12, v: 0.4, pan: p }); tone({ f: 170, to: 60, d: 0.13, v: 0.18, pan: p }); },
  tick: (p) => tone({ f: 260, to: 140, d: 0.05, v: 0.07, pan: p }),
  block: (p) => { tone({ f: 1500, to: 2200, d: 0.08, type: 'triangle', v: 0.16, pan: p }); noise({ f: 6000, d: 0.05, kind: 'highpass', v: 0.12, pan: p }); },
  boom: (p) => { noise({ f: 700, to: 60, d: 0.65, v: 0.8, pan: p }); tone({ f: 110, to: 32, d: 0.5, type: 'sine', v: 0.55, pan: p }); },
  thunder: (p) => { noise({ f: 6500, to: 300, d: 0.32, kind: 'bandpass', q: 0.7, v: 0.6, pan: p }); tone({ f: 80, to: 36, d: 0.4, type: 'sawtooth', v: 0.2, pan: p }); },
  roots: (p) => { noise({ f: 300, to: 900, d: 0.25, v: 0.5, pan: p }); tone({ f: 70, to: 130, d: 0.22, type: 'sawtooth', v: 0.14, pan: p }); },
  summon: (p) => { tone({ f: 90, to: 180, d: 0.4, type: 'sawtooth', v: 0.12, pan: p }); noise({ f: 500, to: 1500, d: 0.35, v: 0.2, pan: p }); },
  bones: (p) => { for (let i = 0; i < 4; i++) tone({ f: 700 + i * 170, d: 0.04, type: 'triangle', v: 0.14, at: i * 0.045, pan: p }); },
  drain: (p) => { tone({ f: 700, to: 150, d: 0.35, type: 'sawtooth', v: 0.14, pan: p }); tone({ f: 350, to: 75, d: 0.4, type: 'sine', v: 0.25, pan: p }); },
  blink: (p) => { tone({ f: 300, to: 1400, d: 0.14, type: 'sine', v: 0.2, pan: p }); noise({ f: 800, to: 5000, d: 0.16, kind: 'bandpass', v: 0.2, pan: p }); },
  nova: (p) => { noise({ f: 6000, to: 900, d: 0.45, kind: 'bandpass', v: 0.4, pan: p }); for (let i = 0; i < 4; i++) tone({ f: 1200 + i * 380, d: 0.2, type: 'sine', v: 0.08, at: i * 0.03, pan: p }); },
  bell: (p) => { for (const [f, v] of [[196, 0.3], [392, 0.16], [588, 0.1], [831, 0.07]] as const) tone({ f, d: 1.6, type: 'sine', v, pan: p }); },
  love: (p) => { tone({ f: 660, to: 990, d: 0.13, type: 'sine', v: 0.2, pan: p }); tone({ f: 1320, d: 0.16, type: 'triangle', v: 0.07, at: 0.05, pan: p }); },
  kiss: (p) => { tone({ f: 420, to: 1500, d: 0.09, type: 'sine', v: 0.28, pan: p }); noise({ f: 3000, to: 5200, d: 0.05, kind: 'bandpass', q: 3, v: 0.2, at: 0.06, pan: p }); },
  charm: (p) => [988, 1175, 1480].forEach((f, i) => tone({ f, d: 0.3, type: 'sine', v: 0.11, at: i * 0.05, pan: p })),
  heal: (p) => [523, 659, 784, 1047].forEach((f, i) => tone({ f, d: 0.16, type: 'triangle', v: 0.14, at: i * 0.055, pan: p })),
  rune: (p) => [440, 660, 880].forEach((f, i) => tone({ f, d: 0.14, v: 0.09, at: i * 0.05, pan: p })),
  crystal: (p) => { for (let i = 0; i < 5; i++) tone({ f: 1400 + ((i * 577) % 1300), d: 0.12, type: 'triangle', v: 0.1, at: i * 0.03, pan: p }); noise({ f: 5000, d: 0.12, kind: 'highpass', v: 0.2, pan: p }); },
  leaves: (p) => noise({ f: 3200, to: 1200, d: 0.22, kind: 'bandpass', v: 0.3, pan: p }),
  boing: (p) => { tone({ f: 150, to: 520, d: 0.2, type: 'sine', v: 0.35, pan: p }); tone({ f: 300, to: 180, d: 0.16, type: 'triangle', v: 0.1, at: 0.16, pan: p }); },
  portal: (p) => { tone({ f: 200, to: 900, d: 0.25, type: 'triangle', v: 0.16, pan: p }); tone({ f: 900, to: 250, d: 0.3, type: 'sine', v: 0.16, at: 0.12, pan: p }); },
  altar: (p) => { for (const f of [147, 220, 294, 440]) tone({ f, d: 1.1, type: 'triangle', v: 0.13, attack: 0.08, pan: p }); },
  splash: (p) => noise({ f: 1500, to: 500, d: 0.18, v: 0.2, pan: p }),
  death: (p) => { tone({ f: 330, to: 55, d: 0.9, type: 'sawtooth', v: 0.2, pan: p }); noise({ f: 900, to: 80, d: 0.8, v: 0.4, pan: p }); },
  count: () => tone({ f: 440, d: 0.12, v: 0.14 }),
  go: () => { tone({ f: 880, d: 0.35, v: 0.15 }); tone({ f: 1320, d: 0.35, type: 'triangle', v: 0.14 }); },
  win: () => { quote(0.2, ['D5', 0, 0.5], ['E5', 0.26, 0.3], ['A5', 0.39, 0.9], ['D6', 0.91, 1.8]); quote(0.09, ['F4', 0.91, 1.8], ['A4', 0.91, 1.8], ['D4', 0.91, 1.8]); },
  lose: () => quote(0.16, ['A4', 0, 0.5], ['G4', 0.32, 0.5], ['F4', 0.64, 0.5], ['D4', 0.96, 1.4]),
  ui: () => { tone({ f: 740, to: 988, d: 0.12, type: 'sine', v: 0.09 }); tone({ f: 1976, d: 0.2, type: 'sine', v: 0.02, at: 0.03 }); },
  seal: () => { tone({ f: 73, to: 55, d: 0.9, type: 'sine', v: 0.4 }); quote(0.12, ['D5', 0, 0.5], ['E5', 0.14, 0.4], ['A5', 0.21, 1.2]); noise({ f: 500, to: 4000, d: 0.5, kind: 'bandpass', q: 2, v: 0.12 }); },
  versus: () => { tone({ f: 49, to: 37, d: 1.6, type: 'sine', v: 0.6 }); noise({ f: 300, to: 3200, d: 0.4, kind: 'bandpass', q: 1.5, v: 0.4 }); noise({ f: 2200, to: 120, d: 1.1, v: 0.5, at: 0.38 }); for (const f of [147, 220, 311]) tone({ f, d: 1.5, type: 'triangle', v: 0.1, at: 0.4, attack: 0.03 }); },
} satisfies Record<string, Play>;

/** Som da animação de escolha, no mesmo tempo dos quadros dela: um começo baixo e o efeito perto de 0,4 s. */
const PICK: Record<MageId, Play> = {
  necromante: (p) => { tone({ f: 82, to: 62, d: 1.2, type: 'sine', v: 0.4, pan: p }); for (let i = 0; i < 4; i++) tone({ f: 330 + i * 87, to: 520 + i * 120, d: 0.7, type: 'sine', v: 0.09, at: 0.25 + i * 0.13, attack: 0.15, pan: p }); noise({ f: 500, to: 1600, d: 0.9, kind: 'bandpass', q: 6, v: 0.3, at: 0.2, pan: p }); },
  roberson: (p) => { for (let i = 0; i < 5; i++) tone({ f: 520 + i * 140, d: 0.05, type: 'triangle', v: 0.16, at: i * 0.06, pan: p }); noise({ f: 220, to: 1100, d: 0.8, v: 0.45, at: 0.35, pan: p }); for (let i = 0; i < 6; i++) noise({ f: 1400 + i * 260, d: 0.07, kind: 'bandpass', q: 5, v: 0.4, at: 0.42 + i * 0.09, pan: p }); tone({ f: 98, to: 147, d: 0.9, type: 'triangle', v: 0.2, at: 0.35, attack: 0.1, pan: p }); },
  ignara: (p) => { noise({ f: 300, to: 900, d: 0.4, v: 0.35, pan: p }); noise({ f: 1500, to: 180, d: 0.9, v: 0.65, at: 0.36, pan: p }); tone({ f: 130, to: 55, d: 0.8, type: 'sawtooth', v: 0.12, at: 0.36, pan: p }); for (const f of [330, 494, 659]) tone({ f, d: 0.8, type: 'triangle', v: 0.09, at: 0.4, pan: p }); },
  nivea: (p) => { for (let i = 0; i < 9; i++) tone({ f: [1319, 1568, 1976, 2349, 2637][i % 5]! * (i > 4 ? 1.5 : 1), d: 0.6, type: 'sine', v: 0.07, at: i * 0.07, pan: p }); noise({ f: 5200, to: 1400, d: 0.7, kind: 'bandpass', q: 1.5, v: 0.26, at: 0.38, pan: p }); },
  voltaire: (p) => { for (let i = 0; i < 5; i++) tone({ f: 1600 - i * 190, to: 240, d: 0.06, type: 'sawtooth', v: 0.09, at: i * 0.07, pan: p }); noise({ f: 6500, to: 250, d: 0.5, kind: 'bandpass', q: 0.6, v: 0.7, at: 0.38, pan: p }); tone({ f: 70, to: 38, d: 0.8, type: 'sawtooth', v: 0.2, at: 0.4, pan: p }); },
  cronos: (p) => { for (let i = 0; i < 4; i++) tone({ f: i % 2 ? 940 : 1250, d: 0.05, type: 'triangle', v: 0.2, at: i * 0.11, pan: p }); for (const [f, v] of [[220, 0.3], [440, 0.15], [663, 0.1], [932, 0.06]] as const) tone({ f, d: 1.5, type: 'sine', v, at: 0.44, pan: p }); },
  amora: (p) => { [784, 988, 1175, 1568, 1976].forEach((f, i) => tone({ f, d: 0.35, type: 'sine', v: 0.13, at: i * 0.08, pan: p })); for (const f of [392, 494, 587, 740]) tone({ f, d: 1, type: 'triangle', v: 0.07, at: 0.42, attack: 0.04, pan: p }); tone({ f: 700, to: 1700, d: 0.1, type: 'sine', v: 0.18, at: 0.44, pan: p }); },
};
/** O caminho até o centro: passos, deslize, remada. O pouso é o som de `PICK`. */
const COME: Record<MageId, Play> = {
  necromante: (p) => { noise({ f: 180, to: 520, d: 0.9, kind: 'bandpass', q: 5, v: 0.5, pan: p }); for (let i = 0; i < 5; i++) noise({ f: 900 + i * 210, to: 500, d: 0.13, kind: 'bandpass', q: 9, v: 0.3, at: 0.08 + i * 0.09, pan: p }); tone({ f: 49, to: 73, d: 1, type: 'sine', v: 0.35, attack: 0.5, pan: p }); for (const f of [622, 659]) tone({ f, d: 0.5, type: 'sine', v: 0.06, at: 0.76, attack: 0.02, pan: p }); for (let i = 0; i < 6; i++) noise({ f: 1900 - i * 120, to: 1000, d: 0.07, kind: 'bandpass', q: 3, v: 0.24, at: 1 + i * 0.07, pan: p * (1 - i / 6) }); },
  roberson: (p) => { for (let i = 0; i < 2; i++) { noise({ f: 260, to: 700, d: 0.42, v: 0.4, at: i * 0.5, pan: p }); tone({ f: 128, to: 92, d: 0.22, type: 'sawtooth', v: 0.05, at: 0.22 + i * 0.5, pan: p }); } tone({ f: 587, d: 1.3, type: 'sine', v: 0.1, pan: p }); tone({ f: 1619, d: 0.7, type: 'sine', v: 0.03, pan: p }); },
  ignara: (p) => { for (let i = 0; i < 5; i++) noise({ f: 800, to: 300, d: 0.06, v: 0.4, at: i * 0.08, pan: p }); noise({ f: 2600, to: 900, d: 0.24, kind: 'bandpass', q: 4, v: 0.5, at: 0.4, pan: p }); },
  nivea: (p) => { noise({ f: 3600, to: 1800, d: 0.5, kind: 'bandpass', q: 5, v: 0.3, pan: p }); for (const [f, to, at] of [[700, 980, 0.52], [900, 640, 0.66], [640, 900, 0.8]] as const) tone({ f, to, d: 0.12, type: 'sine', v: 0.13, at, pan: p }); },
  voltaire: (p) => { noise({ f: 7000, to: 400, d: 0.26, kind: 'bandpass', q: 0.8, v: 0.6, pan: p }); tone({ f: 2200, to: 160, d: 0.24, type: 'sawtooth', v: 0.1, at: 0.05, pan: p }); noise({ f: 5200, d: 0.09, kind: 'highpass', v: 0.4, at: 0.3, pan: p }); },
  cronos: (p) => { tone({ f: 180, to: 420, d: 0.35, type: 'triangle', v: 0.16, attack: 0.1, pan: p }); for (let i = 0; i < 7; i++) tone({ f: i % 2 ? 980 : 1240, d: 0.04, type: 'triangle', v: 0.14, at: 0.12 + i * 0.1, pan: p }); },
  amora: (p) => { for (let i = 0; i < 3; i++) { tone({ f: 440 + i * 110, to: 740 + i * 150, d: 0.13, type: 'sine', v: 0.2, at: 0.02 + i * 0.28, pan: p }); } tone({ f: 520, to: 1700, d: 0.09, type: 'sine', v: 0.22, at: 1.12, pan: p }); },
};
/** Som da entrada inteira. `side` é -1 para quem vem da esquerda e 1 da direita; o pouso soa mais perto do centro. */
export function enterSound(mage: MageId, side: -1 | 1): void { if (!calm()) COME[mage](side * 0.7); later(calm() ? 0 : Math.max(0, LANDING[mage].land - 0.36), () => PICK[mage](side * 0.25)); }
export type SfxName = keyof typeof SFX;

const last = new Map<SfxName, number>();
/** Toca, mas nunca o mesmo som duas vezes em menos de 45 ms. */
export function sfx(name: SfxName, pan = 0): void {
  const t = audioTime();
  if (t === null || t - (last.get(name) ?? -1) < 0.045) return;
  last.set(name, t);
  SFX[name](Math.max(-0.8, Math.min(0.8, pan)));
}
