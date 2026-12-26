/** Quem joga em cada lado no modo de dois. O teclado conta como dois aparelhos: a metade do WASD e a das setas. */
export type Token = 'left' | 'right' | `pad${number}`;
export type Seat = 0 | 1;
export const padToken = (i: number): Token => `pad${i}`;
export const padOf = (t: Token | null): number | null => (t?.startsWith('pad') ? Number(t.slice(3)) : null);
export const isKeys = (t: Token | null): boolean => t === 'left' || t === 'right';
const other = (s: Seat): Seat => (s === 0 ? 1 : 0);

export class Seats {
  readonly who: [Token | null, Token | null] = [null, null];
  get full(): boolean { return this.who[0] !== null && this.who[1] !== null; }
  of(t: Token): Seat | null { return this.who[0] === t ? 0 : this.who[1] === t ? 1 : null; }
  /** Um aparelho nunca ocupa os dois lugares. Devolve o lugar que ganhou, ou nulo se já estava sentado ou não há vaga. */
  join(t: Token): Seat | null {
    if (this.of(t) !== null) return null;
    const free = this.who.indexOf(null); if (free < 0) return null;
    this.who[free] = t; return free as Seat;
  }
  take(seat: Seat, t: Token): boolean { if (this.who[other(seat)] === t) return false; this.who[seat] = t; return true; }
  leave(t: Token): boolean { const s = this.of(t); if (s === null) return false; this.who[s] = null; return true; }
  /** Vai para o outro lado. Se houver alguém lá, os dois trocam. */
  move(t: Token, to: Seat): boolean { if (this.of(t) !== other(to)) return false; this.who.reverse(); return true; }
  /** Sozinho no teclado: o jogador usa as duas metades e o mouse. */
  soloKeys(seat: Seat): boolean { return isKeys(this.who[seat]) && !isKeys(this.who[other(seat)]); }
  /** Lugar comandado por uma metade do teclado, contando que quem está só usa as duas. */
  keysSeat(half: 'left' | 'right'): Seat | null { const s = this.of(half); if (s !== null) return s; return this.soloKeys(0) ? 0 : this.soloKeys(1) ? 1 : null; }
}
