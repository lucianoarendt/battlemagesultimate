/**
 * A partitura do tema de BattleMages. Ré menor em 6 por 8: cada compasso tem 6 colcheias.
 * Menu e lutas tocam o mesmo tema; o que muda é o arranjo, em `ARRANGEMENTS`.
 */
export type Note = readonly [name: string, eighths: number];
export interface Section { name: 'intro' | 'tema' | 'resposta' | 'ponte' | 'final' | 'respiro'; chords: readonly string[]; lead: string; choir?: string; bells?: string }

const STEP: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "Bb4" vira 70, a numeração MIDI. */
export function midi(name: string): number {
  const m = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!m) throw new Error(`nota inválida: ${name}`);
  return 12 * (Number(m[3]) + 1) + STEP[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
export const hertz = (m: number): number => 440 * 2 ** ((m - 69) / 12);

export const CHORDS: Readonly<Record<string, readonly [string, string, string]>> = {
  Dm: ['D3', 'F3', 'A3'], F: ['F3', 'A3', 'C4'], C: ['C3', 'E3', 'G3'], Am: ['A2', 'C3', 'E3'], Bb: ['Bb2', 'D3', 'F3'], Gm: ['G2', 'Bb2', 'D3'], A: ['A2', 'C#3', 'E3'],
};
// Um compasso por trecho entre barras; "-" é pausa e o número é a duração em colcheias.
const TEMA = 'D5 2 E5 1 A5 3 | G5 2 F5 1 C5 3 | E5 2 F5 1 G5 2 E5 1 | E5 4 C5 2 | D5 2 E5 1 A5 3 | Bb5 2 A5 1 F5 3 | G5 2 F5 1 E5 2 C5 1 | D5 5 - 1';
const VOLTA = 'D5 2 E5 1 A5 3 | G5 2 F5 1 C5 3 | E5 2 F5 1 G5 2 E5 1 | A5 4 G5 1 E5 1 | D5 2 E5 1 A5 3 | D6 2 C6 1 Bb5 2 A5 1 | G5 2 F5 1 E5 2 C5 1 | D5 5 - 1';
const TEMA_CHORDS = ['Dm', 'F', 'C', 'Am', 'Dm', 'Bb', 'C', 'Dm'];
export const SONG: readonly Section[] = [
  { name: 'intro', chords: ['Dm', 'Bb', 'C', 'Am'], lead: '- 6 | - 6 | - 6 | - 6', bells: 'D5 2 E5 1 A5 3 | - 6 | G5 2 F5 1 C5 3 | - 6' },
  { name: 'tema', chords: TEMA_CHORDS, lead: TEMA },
  { name: 'resposta', chords: TEMA_CHORDS, lead: VOLTA, choir: '- 6 | - 3 A4 3 | - 6 | C5 3 A4 3 | - 6 | - 3 F4 3 | - 6 | A4 2 G4 1 A4 3' },
  { name: 'ponte', chords: ['Bb', 'C', 'Dm', 'Dm', 'Gm', 'C', 'Bb', 'A'], lead: 'D6 3 Bb5 2 C6 1 | C6 3 G5 3 | A5 2 Bb5 1 A5 1 G5 1 F5 1 | A5 5 - 1 | Bb5 3 G5 2 A5 1 | G5 2 E5 1 G5 3 | F5 2 G5 1 F5 2 D5 1 | E5 3 C#5 3', choir: 'F4 6 | E4 6 | F4 6 | A4 6 | G4 6 | E4 6 | D4 6 | E4 6' },
  { name: 'final', chords: TEMA_CHORDS, lead: VOLTA, choir: 'F4 6 | A4 6 | G4 6 | E4 6 | F4 6 | F4 6 | E4 6 | A4 2 G4 1 F4 3', bells: '- 6 | - 6 | - 6 | A5 2 C6 1 E6 3 | - 6 | - 6 | - 6 | D6 2 A5 1 D6 3' },
  { name: 'respiro', chords: ['Bb', 'C', 'Gm', 'A'], lead: '- 6 | - 6 | - 6 | - 6', bells: 'D5 2 E5 1 A5 3 | G5 2 F5 1 C5 3 | D5 2 E5 1 G5 3 | E5 3 C#5 3' },
];
export function notes(text: string): Note[] {
  const t = text.replaceAll('|', ' ').trim().split(/\s+/), out: Note[] = [];
  for (let i = 0; i < t.length; i += 2) out.push([t[i]!, Number(t[i + 1])]);
  return out;
}
/** Em que colcheia da música cada nota de uma voz começa. */
export function voiceOf(key: 'lead' | 'choir' | 'bells'): Map<number, Note> {
  const out = new Map<number, Note>(); let base = 0;
  for (const s of SONG) {
    let at = base;
    for (const n of notes(s[key] ?? '- 0')) { if (n[0] !== '-') out.set(at, n); at += n[1]; }
    base += s.chords.length * 6;
  }
  return out;
}
export const LENGTH = SONG.reduce((n, s) => n + s.chords.length * 6, 0);

export interface Arrangement {
  /** Segundos por colcheia. */ eighth: number;
  /** Semitons acima ou abaixo de ré menor. */ shift: number;
  /** 0 sem tambor; 1 com tudo. */ drums: number;
  /** Quanto a harpa, o coro e os sinos aparecem. */ harp: number; choir: number; bells: number;
}
/** 0 é o menu; as arenas escolhem o seu em `MapDef.music`. */
export const ARRANGEMENTS: readonly Arrangement[] = [
  { eighth: 0.3, shift: 0, drums: 0, harp: 1, choir: 0.8, bells: 1 },
  { eighth: 0.2, shift: 0, drums: 0.75, harp: 1, choir: 0.8, bells: 0.7 },
  { eighth: 0.215, shift: -3, drums: 0.7, harp: 0.7, choir: 1.2, bells: 1.1 },
  { eighth: 0.18, shift: 2, drums: 1, harp: 0.8, choir: 1.1, bells: 0.4 },
  { eighth: 0.205, shift: 4, drums: 0.65, harp: 1.1, choir: 0.8, bells: 1.3 },
];
