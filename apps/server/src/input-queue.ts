import { type Input, NO_INPUT } from '@bm/sim';

const MAX_AHEAD = 20;
/** Mais de três batimentos do cliente sem nenhuma entrada (aba escondida, página travada): solta os botões. */
const SILENT_TICKS = 45;

/** Guarda as entradas de um jogador e entrega a certa em cada tick. */
export class InputQueue {
  private pending: { n: number; i: Input }[] = [];
  private current: Input = { ...NO_INPUT };
  /** Folga, em ticks, da última entrada recebida. Negativo = chegou atrasada. */
  lead = 0;
  private quiet = 0;

  push(n: number, i: Input, now: number): void {
    this.lead = n - now; this.quiet = 0;
    const at = Math.min(Math.max(n, now + 1), now + MAX_AHEAD);
    const tail = this.pending[this.pending.length - 1];
    if (this.pending.length >= MAX_AHEAD * 2) this.pending.shift();
    this.pending.push({ n: tail ? Math.max(at, tail.n) : at, i });
  }
  /** Duas entradas no mesmo tick: vale a última, mas um toque rápido de botão não se perde. */
  take(tick: number): Input {
    if (++this.quiet > SILENT_TICKS && this.current.b) this.release();
    let taps = 0, moved = false;
    while (this.pending[0] && this.pending[0].n <= tick) {
      this.current = this.pending.shift()!.i;
      taps |= this.current.b & ~15;
      moved = true;
    }
    return moved ? { ...this.current, b: this.current.b | taps } : this.current;
  }
  release(): void { this.pending = []; this.current = { ...NO_INPUT, a: this.current.a, d: this.current.d }; }
}
