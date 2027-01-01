import { describe, expect, it } from 'vitest';
import { Meter, reportOf } from '../src/meter.ts';

describe('medidor de desempenho', () => {
  it('separa por lugar e acha os quadros lentos', () => {
    const m = new Meter(); for (let i = 0; i < 198; i++) m.frame('Luta', 16, 4); m.frame('Luta', 100, 50); m.frame('Luta', 100, 50); m.frame('Menus', 20, 1);
    const rows = m.rows(); expect(rows).toHaveLength(1); // um quadro de menu não diz nada
    expect(rows[0]!.fps).toBeCloseTo(59.4, 1); expect(rows[0]!.low).toBeCloseTo(10, 5);
    expect(reportOf(rows, ['Aparelho: X'])).toContain('Luta: 59 quadros/s, piores 10');
  });
  it('a aba escondida não conta como travada', () => { const m = new Meter(); m.frame('Luta', 5000, 1); expect(m.rows()).toHaveLength(0); expect(m.lately()).toBeNull(); });
});
