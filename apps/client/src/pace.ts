/** Intervalos guardados para adivinhar a taxa da tela. */
const SAMPLE = 40;
/**
 * Num celular de 120 Hz o navegador pede 120 quadros por segundo, o dobro do trabalho e do calor, para uma luta que se decide a 30.
 * Aqui a tela rápida mostra um quadro sim, outro não. Abaixo de 110 Hz nada é pulado: 90 dividido por dois daria 45.
 */
export class Pace {
  private readonly cap: boolean;
  /** `cap` falso deixa passar tudo: no computador, quem tem tela rápida fica com todos os quadros. */
  constructor(cap: boolean) { this.cap = cap; }
  private last = 0; private shown = -Infinity; private readonly gaps: number[] = [];
  /** Se este pedido do navegador vira um quadro do jogo. Conta por tempo, e não por vez: quem já se atrasou não pula de novo. */
  due(now: number): boolean {
    const gap = now - this.last; this.last = now;
    if (gap > 0 && gap < 100) { this.gaps.push(gap); if (this.gaps.length > SAMPLE) this.gaps.shift(); }
    if (now - this.shown < ((this.every - 0.5) * 1000) / this.hz) return false;
    this.shown = now; return true;
  }
  /** Um quadro pesado atrasa o pedido seguinte; os intervalos mais curtos é que dizem a taxa da tela. */
  get hz(): number { if (this.gaps.length < SAMPLE) return 60; return 1000 / [...this.gaps].sort((a, b) => a - b)[Math.floor(SAMPLE * 0.25)]!; }
  private get every(): number { return !this.cap || this.hz < 110 ? 1 : Math.max(1, Math.floor((this.hz + 5) / 60)); }
}
