/**
 * A partitura do tema de BattleMages. Ré menor em 6 por 8: cada compasso tem 6 colcheias.
 * Lento e sombrio: o segundo grau abaixado (Eb, o modo frígio) no fim das frases, notas presas que demoram
 * a resolver e dois compassos de silêncio depois de cada volta do tema, onde só o coro grave e o sino falam.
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
  Dm: ['D3', 'F3', 'A3'], F: ['F3', 'A3', 'C4'], C: ['C3', 'E3', 'G3'], Am: ['A2', 'C3', 'E3'], Bb: ['Bb2', 'D3', 'F3'], Gm: ['G2', 'Bb2', 'D3'], A: ['A2', 'C#3', 'E3'], Eb: ['Eb3', 'G3', 'Bb3'],
};
// Um compasso por trecho entre barras; "-" é pausa e o número é a duração em colcheias.
const TEMA = 'D5 2 E5 1 A5 3 | G5 2 F5 1 C5 3 | E5 2 F5 1 G5 3 | E5 4 - 2 | D5 2 E5 1 A5 3 | Bb5 2 A5 1 F5 3 | G5 2 F5 1 Eb5 3 | D5 5 - 1 | - 6 | - 6';
const VOLTA = 'D5 2 E5 1 A5 3 | G5 2 F5 1 C5 3 | E5 2 F5 1 G5 3 | A5 5 - 1 | D5 2 E5 1 A5 3 | C6 2 Bb5 1 A5 3 | G5 2 F5 1 Eb5 3 | D5 5 - 1 | - 6 | - 6';
const TEMA_CHORDS = ['Dm', 'F', 'C', 'Am', 'Dm', 'Bb', 'Eb', 'Dm', 'Eb', 'Dm'];
export const SONG: readonly Section[] = [
  { name: 'intro', chords: ['Dm', 'Eb', 'Dm', 'A'], lead: '- 6 | - 6 | - 6 | - 6', choir: '- 6 | - 6 | A3 3 Bb3 3 | A3 6', bells: 'D5 6 | - 6 | A4 6 | - 6' },
  { name: 'tema', chords: TEMA_CHORDS, lead: TEMA, choir: '- 6 | - 6 | - 6 | - 6 | - 6 | - 6 | - 6 | - 6 | Bb3 4 G3 2 | A3 6', bells: '- 6 | - 6 | - 6 | - 6 | - 6 | - 6 | - 6 | - 6 | Eb5 6 | D5 6' },
  { name: 'resposta', chords: TEMA_CHORDS, lead: VOLTA, choir: '- 6 | - 3 A3 3 | - 6 | D4 3 C4 3 | - 6 | - 3 F3 3 | - 6 | G3 3 F3 3 | Bb3 4 G3 2 | A3 6', bells: '- 6 | - 6 | - 6 | - 6 | - 6 | - 6 | - 6 | - 6 | G4 6 | D5 6' },
  { name: 'ponte', chords: ['Gm', 'Eb', 'Dm', 'Dm', 'Gm', 'Bb', 'Eb', 'A'], lead: 'Bb5 3 A5 3 | G5 5 - 1 | A5 2 Bb5 1 A5 3 | F5 5 - 1 | Bb5 3 G5 3 | F5 5 - 1 | G5 2 F5 1 Eb5 3 | D5 3 C#5 3', choir: 'D4 6 | Bb3 6 | A3 6 | A3 6 | D4 3 C4 3 | D4 6 | Bb3 6 | D4 3 C#4 3' },
  { name: 'final', chords: TEMA_CHORDS, lead: VOLTA, choir: 'F3 6 | A3 6 | G3 6 | E3 6 | F3 6 | F3 6 | G3 6 | G3 3 F3 3 | Bb3 4 G3 2 | A3 6', bells: '- 6 | - 6 | - 6 | E5 6 | - 6 | - 6 | - 6 | D5 6 | - 6 | A4 6' },
  { name: 'respiro', chords: ['Bb', 'Eb', 'Gm', 'A'], lead: '- 6 | - 6 | - 6 | - 6', choir: 'D4 6 | Bb3 6 | - 6 | D4 3 C#4 3', bells: 'D5 2 E5 1 A5 3 | - 6 | G4 6 | - 6' },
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
/** Onde cada seção começa, em colcheias. */
export const startOf = (name: Section['name']): number => { let at = 0; for (const s of SONG) { if (s.name === name) break; at += s.chords.length * 6; } return at; };
/** 0 é o menu; as arenas escolhem o seu em `MapDef.music`. */
export const ARRANGEMENTS: readonly Arrangement[] = [
  { eighth: 0.43, shift: -5, drums: 0, harp: 0.9, choir: 1, bells: 1 },
  { eighth: 0.285, shift: -4, drums: 0.8, harp: 0.9, choir: 1, bells: 0.8 },
  { eighth: 0.31, shift: -7, drums: 0.75, harp: 0.7, choir: 1.25, bells: 1.1 },
  { eighth: 0.26, shift: -2, drums: 1, harp: 0.75, choir: 1.15, bells: 0.6 },
  { eighth: 0.295, shift: -3, drums: 0.7, harp: 1, choir: 1, bells: 1.2 },
  // A história: a masmorra quase sem tambor, só coro e sino; e o chefe, no mesmo tom e com tudo.
  { eighth: 0.37, shift: -7, drums: 0.3, harp: 0.45, choir: 1.4, bells: 1.25 },
  { eighth: 0.245, shift: -7, drums: 1, harp: 0.6, choir: 1.4, bells: 0.9 },
];
