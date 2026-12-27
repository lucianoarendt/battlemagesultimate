import { describe, expect, it, vi } from 'vitest';
import { TALES } from '../src/story/tales.ts';
import { type Shot, paced, stretch } from '../src/ui/cine.ts';

// Os módulos de desenho pedem o navegador ao carregar. Aqui só interessam os textos.
vi.hoisted(() => { vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined })); vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({}) }) }); });

describe('legendas das cinemáticas', () => {
  it('esticam imagem, som e texto juntos quando a frase não cabe', () => {
    const at: number[] = [], slow = paced({ secs: 4, draw: (_, t) => { at.push(t); }, lines: [[1, 'x'.repeat(68), 3]], cues: [[2, () => undefined]] });
    expect(slow.secs).toBe(8); expect(slow.lines![0]![0]).toBe(2); expect(slow.cues![0]![0]).toBe(4); slow.draw(null as never, 4); expect(at).toEqual([2]); expect(stretch(slow)).toBe(1);
  });
  // Esticar demais deixa a cena arrastada: daí em diante, quem tem de mudar é o roteiro do plano.
  for (const [dungeon, tale] of Object.entries(TALES)) for (const [moment, shots] of Object.entries(tale.scenes) as [string, readonly Shot[]][]) it(`${dungeon}, ${moment}: as frases cabem sem arrastar a cena`, () => {
    expect(shots.filter((s) => stretch(s) > 1.25).map((s) => `${stretch(s).toFixed(2)}: ${s.lines!.map((l) => l[1]).join(' / ')}`)).toEqual([]);
  });
  it('toda fala com travessão diz de quem é', () => {
    const mute = Object.values(TALES).flatMap((tale) => (Object.values(tale.scenes) as (readonly Shot[])[]).flat()).flatMap((s) => s.lines ?? []).filter(([, text, , who]) => text.startsWith('— ') && !who);
    expect(mute).toEqual([]);
  });
});
