import { audioTime, noise, tone } from './synth.ts';

type Play = (pan: number) => void;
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
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone({ f, d: 0.22, v: 0.12, at: i * 0.11 })),
  lose: () => [392, 349, 311, 262].forEach((f, i) => tone({ f, d: 0.3, type: 'triangle', v: 0.18, at: i * 0.17 })),
  ui: () => tone({ f: 620, to: 780, d: 0.05, v: 0.07 }),
} satisfies Record<string, Play>;
export type SfxName = keyof typeof SFX;

const last = new Map<SfxName, number>();
/** Toca, mas nunca o mesmo som duas vezes em menos de 45 ms. */
export function sfx(name: SfxName, pan = 0): void {
  const t = audioTime();
  if (t === null || t - (last.get(name) ?? -1) < 0.045) return;
  last.set(name, t);
  SFX[name](Math.max(-0.8, Math.min(0.8, pan)));
}
