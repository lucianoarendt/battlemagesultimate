import { audioTime, noise, tone } from './synth.ts';

interface Song { bpm: number; /** Nota raiz em semitons a partir do lá 110 Hz. */ root: number; scale: number[]; chords: number[]; lead: number[]; wave: OscillatorType; drums: string }
/** `lead`: graus da escala por colcheia, -1 é pausa. Uma volta tem 4 acordes de 8 colcheias. */
const SONGS: Song[] = [
  { bpm: 112, root: 0, scale: [0, 2, 3, 5, 7, 8, 10], chords: [0, 5, 2, 6], wave: 'triangle', drums: 'k.h.s.h.', lead: [7, -1, 9, 10, 11, -1, 9, -1, 7, 8, 9, -1, 5, -1, 4, -1, 9, -1, 11, 12, 13, -1, 11, 9, 8, -1, 10, 8, 6, -1, 4, -1] },
  { bpm: 88, root: -5, scale: [0, 1, 3, 5, 7, 8, 11], chords: [0, 1, 3, 6], wave: 'sine', drums: 'k...s..h', lead: [7, -1, -1, 8, 7, -1, 6, -1, 8, -1, -1, 9, 8, -1, 5, -1, 10, -1, 9, -1, 7, -1, 8, -1, 6, -1, -1, -1, 7, -1, -1, -1] },
  { bpm: 132, root: 2, scale: [0, 1, 4, 5, 7, 8, 10], chords: [0, 1, 0, 6], wave: 'sawtooth', drums: 'k.khs.kh', lead: [7, 7, -1, 8, 9, -1, 8, 7, 8, -1, 10, 9, 8, -1, 7, -1, 7, 7, -1, 9, 11, -1, 9, 8, 6, -1, 8, -1, 7, -1, -1, -1] },
  { bpm: 96, root: 4, scale: [0, 2, 3, 7, 8, 10, 12], chords: [0, 3, 4, 2], wave: 'triangle', drums: 'k..h..h.', lead: [11, -1, 10, -1, 9, -1, -1, -1, 10, -1, 9, -1, 7, -1, -1, -1, 9, -1, 11, -1, 13, -1, 12, -1, 11, -1, -1, 9, 10, -1, -1, -1] },
];
let song: Song | null = null, stepN = 0, next = 0, timer = 0;

const freq = (s: Song, degree: number, octave: number): number => {
  const n = s.scale.length, o = Math.floor(degree / n);
  return 110 * 2 ** ((s.root + s.scale[((degree % n) + n) % n]! + (o + octave) * 12) / 12);
};

function schedule(): void {
  const now = audioTime();
  if (now === null || !song) return;
  if (next < now) next = now + 0.05;
  const len = 30 / song.bpm;
  while (next < now + 0.35) {
    const i = stepN % 32, bar = Math.floor(i / 8), beat = i % 8, chord = song.chords[bar]!;
    if (beat % 2 === 0) tone({ f: freq(song, chord + (beat === 6 ? 4 : 0), -1), d: len * 1.7, type: 'triangle', v: 0.34, at: next }, true);
    if (beat === 0) for (const k of [0, 2, 4]) tone({ f: freq(song, chord + k, 0), d: len * 7.5, type: 'sine', v: 0.1, attack: 0.15, at: next }, true);
    tone({ f: freq(song, chord + [0, 2, 4, 2, 7, 4, 2, 4][beat]!, 1), d: len * 0.8, type: 'square', v: 0.035, at: next, pan: beat % 2 ? 0.4 : -0.4 }, true);
    const l = song.lead[i]!;
    if (l >= 0 && Math.floor(stepN / 32) % 4 !== 0) tone({ f: freq(song, l, 1), d: len * 1.6, type: song.wave, v: song.wave === 'sawtooth' ? 0.05 : 0.12, attack: 0.02, at: next }, true);
    const d = song.drums[beat];
    if (d === 'k') tone({ f: 130, to: 42, d: 0.14, type: 'sine', v: 0.5, at: next }, true);
    if (d === 's') noise({ f: 2200, d: 0.12, kind: 'bandpass', v: 0.22, at: next }, true);
    if (d === 'h') noise({ f: 7000, d: 0.04, kind: 'highpass', v: 0.1, at: next }, true);
    next += len; stepN++;
  }
}
export function playMusic(index: number): void {
  const s = SONGS[index % SONGS.length]!;
  if (s === song) return;
  song = s; stepN = 0; next = 0;
  if (!timer) timer = window.setInterval(schedule, 120);
}
