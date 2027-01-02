/** As folhas que chegam durante o jogo: baixa cada uma no primeiro uso e solta as que ninguém mais vai usar. */
export class Sheets<T> {
  private readonly got = new Map<string, T | null>();
  private readonly load: (name: string) => Promise<T>;
  /** Muda a cada `keep`: quem esperava as folhas de um lugar de onde já se saiu desiste. */
  private epoch = 0;
  constructor(load: (name: string) => Promise<T>) { this.load = load; }

  /** A folha, ou nulo enquanto não chega. Falhou? Tenta de novo no próximo quadro que precisar. */
  get(name: string): T | null {
    const old = this.got.get(name); if (old !== undefined) return old;
    this.got.set(name, null); // se a soltarem antes de chegar, não volta sozinha
    this.load(name).then((i) => { if (this.got.get(name) === null) this.got.set(name, i); }, () => { if (this.got.get(name) === null) this.got.delete(name); });
    return null;
  }
  has(names: readonly string[]): boolean { return names.every((n) => !!this.got.get(n)); }
  /** Fica só com estas. As outras voltam a baixar se alguém pedir, e aí vêm do que o navegador guardou. */
  keep(names: Iterable<string>): void {
    this.epoch++; const wanted = new Set(names);
    for (const n of this.got.keys()) if (!wanted.has(n)) this.got.delete(n);
  }
  /** Solta estas no meio de um capítulo: quem espera outras continua esperando. */
  drop(names: Iterable<string>): void { for (const n of names) this.got.delete(n); }
  /** Espera todas chegarem. Falso se um `keep` passou no meio: a pessoa já foi para outro lugar. */
  async ready(names: readonly string[]): Promise<boolean> {
    const { epoch } = this;
    while (this.epoch === epoch) { if (names.map((n) => this.get(n)).every(Boolean)) return true; await new Promise((r) => setTimeout(r, 40)); }
    return false;
  }
  /** As que já chegaram, das que começam assim. */
  some(...starts: string[]): T[] { return [...this.got].flatMap(([n, i]) => (i && starts.some((s) => n.startsWith(s)) ? [i] : [])); }
}
