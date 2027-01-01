import { describe, expect, it } from 'vitest';
import { Pace } from '../src/pace.ts';

/** Quantos quadros saem em dois segundos numa tela de `hz`, já com a taxa conhecida. */
function shown(hz: number, cap = true): number { const p = new Pace(cap); let t = 1000, n = 0; for (let i = 0; i < hz; i++) p.due(t += 1000 / hz); for (let i = 0; i < hz * 2; i++) if (p.due(t += 1000 / hz)) n++; return n / 2; }

describe('ritmo dos quadros', () => {
  it('numa tela rápida de celular, corta para 60 ou perto disso', () => { expect(shown(120)).toBe(60); expect(shown(144)).toBe(72); expect(shown(165)).toBeCloseTo(82.5, 0); });
  it('em telas de 60 e 90 Hz não pula nada', () => { expect(shown(60)).toBe(60); expect(shown(90)).toBe(90); });
  it('no computador, nunca corta', () => { expect(shown(144, false)).toBe(144); });
  it('numa tela de 120 Hz com quadros pesados, o atraso não vira um segundo pulo', () => {
    const p = new Pace(true), tick = 1000 / 120; let t = 1000, n = 0; for (let i = 0; i < 60; i++) p.due(t += tick);
    const from = t; while (t < from + 2000) if (p.due(t)) { n++; t += tick * 2; /* 12 ms de trabalho perdem um pedido */ } else t += tick;
    expect(n / 2).toBeGreaterThanOrEqual(59);
  });
});
