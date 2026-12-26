import { describe, expect, it } from 'vitest';
import { Cue } from '../src/ui/cue.ts';

const run = (c: Cue, secs: number): number => { let n = 0; for (let t = 0; t < secs; t += 1 / 60) if (c.tick(1 / 60)) n++; return n; };

describe('entrada dos magos ao abrir a seleção', () => {
  it('o mago padrão entra uma vez, com o palco vazio até lá', () => {
    const c = new Cue(0.5);
    expect(c.update('necromante', false, false)).toBe(false); expect(c.waiting).toBe(true);
    expect(run(c, 0.4)).toBe(0); expect(run(c, 3)).toBe(1); expect(c.waiting).toBe(false);
  });
  it('o segundo entra depois do primeiro', () => {
    const a = new Cue(0.05), b = new Cue(0.55); a.update('necromante', false, false); b.update('roberson', false, false);
    expect(run(a, 0.3)).toBe(1); expect(run(b, 0.3)).toBe(0); expect(run(b, 0.4)).toBe(1);
  });
  it('a mesma notícia repetida não toca de novo, nem antes nem depois', () => {
    const c = new Cue(0.2); let n = 0;
    for (let i = 0; i < 100; i++) { if (c.update('amora', false, false)) n++; if (c.tick(1 / 60)) n++; }
    expect(n).toBe(1);
  });
  it('trocar antes ou durante a entrada substitui a que esperava', () => {
    const c = new Cue(0.5); c.update('necromante', false, false); c.pick('ignara');
    expect(c.waiting).toBe(false); expect(c.update('ignara', false, true)).toBe(false); expect(run(c, 2)).toBe(0);
  });
  it('se o mago muda pela rede antes de entrar, entra só o novo', () => {
    const c = new Cue(0.3); c.update('necromante', false, false);
    expect(c.update('nivea', false, false)).toBe(false); expect(run(c, 1)).toBe(1);
  });
  it('o rival entra quando chega, e de novo só se sair e voltar', () => {
    const c = new Cue(0.5);
    expect(c.update(null, false, false)).toBe(false); expect(run(c, 1)).toBe(0);
    expect(c.update('voltaire', false, false)).toBe(false); expect(run(c, 1)).toBe(1); expect(c.update('voltaire', false, false)).toBe(false); expect(run(c, 1)).toBe(0);
    c.update(null, false, false); c.update('voltaire', false, false); expect(run(c, 1)).toBe(1);
  });
  it('quem chega com um mago preso e é corrigido na hora entra uma vez só', () => {
    const c = new Cue(0.5); c.update(null, false, false); c.update('roberson', false, false); run(c, 0.1);
    expect(c.update('necromante', false, false)).toBe(false); expect(run(c, 1)).toBe(1);
  });
  it('confirmar no meio da entrada não a recomeça; parado, celebra', () => {
    const c = new Cue(0); c.update('cronos', false, false); run(c, 0.1);
    expect(c.update('cronos', true, true)).toBe(false);
    c.update('cronos', false, false); expect(c.update('cronos', true, false)).toBe(true);
  });
});
