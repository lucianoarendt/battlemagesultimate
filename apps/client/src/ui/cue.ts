import type { MageId } from '@bm/sim';

/** Respiro antes da entrada de quem chega a uma sala aberta: dá tempo de o navegador dele trocar um mago que ele ainda não salvou. */
const ARRIVAL = 0.35;

/**
 * Quando o mago de um lado da seleção faz a entrada. Uma vez por tela aberta, e depois só quando algo muda de verdade:
 * a mesma notícia repetida pela rede não toca de novo.
 */
export class Cue {
  /** Segundos que faltam para a entrada da abertura; nulo quando ela já tocou. */
  private wait: number | null = null;
  private opened = false; private sealed = false; private mage: MageId | null = null;
  private readonly delay: number;
  constructor(delay: number) { this.delay = delay; }

  /** Ainda não entrou: o palco fica vazio, sem ninguém parado antes da hora. */
  get waiting(): boolean { return this.wait !== null; }
  /** Notícia nova do lugar. Verdadeiro se é para entrar já. `busy`: ainda está entrando, então confirmar não recomeça. */
  update(mage: MageId | null, sealed: boolean, busy: boolean): boolean {
    const first = !this.opened, arrived = !this.mage, changed = mage !== this.mage, locked = sealed && !this.sealed;
    this.opened = true; this.mage = mage; this.sealed = sealed;
    if (!mage) { this.wait = null; return false; }
    if (first) { this.wait = this.delay; return false; }
    if (arrived) { this.wait = ARRIVAL; return false; }
    return !this.waiting && (changed || (locked && !busy));
  }
  /** A pessoa escolheu: entra na hora, e o que estava esperando é esquecido. */
  pick(mage: MageId): void { this.mage = mage; this.wait = null; }
  /** Verdadeiro no quadro em que a entrada da abertura começa. */
  tick(dt: number): boolean {
    if (this.wait === null || (this.wait -= dt) > 0) return false;
    this.wait = null; return true;
  }
}
