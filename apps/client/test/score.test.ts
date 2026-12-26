import { describe, expect, it } from 'vitest';
import { ARRANGEMENTS, CHORDS, SONG, hertz, midi, notes, startOf, voiceOf } from '../src/audio/score.ts';

describe('partitura', () => {
  it.each(SONG.map((s) => [s.name, s] as const))('em "%s" toda voz fecha os compassos e só usa notas e acordes que existem', (_, s) => {
    for (const c of s.chords) expect(CHORDS[c], c).toBeDefined();
    for (const v of [s.lead, s.choir, s.bells]) if (v) {
      const bars = v.split('|').map((b) => notes(b));
      expect(bars.length).toBe(s.chords.length);
      for (const b of bars) { expect(b.reduce((n, x) => n + x[1], 0)).toBe(6); for (const [n] of b) if (n !== '-') midi(n); }
    }
  });
  it('a frase começa pelo tema de sempre: ré, mi, lá', () => {
    const lead = voiceOf('lead'), at = startOf('tema');
    expect([0, 2, 3].map((k) => lead.get(at + k)?.[0])).toEqual(['D5', 'E5', 'A5']);
  });
  it('a melodia transposta ainda sai numa caixa pequena', () => {
    for (const a of ARRANGEMENTS) for (const [n] of voiceOf('lead').values()) expect(hertz(midi(n) + a.shift)).toBeGreaterThan(330);
  });
});
