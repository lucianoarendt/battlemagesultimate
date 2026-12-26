import { sfx } from '../audio/sfx.ts';
import type { Pads } from '../input/pads.ts';
import { type Seat, type Seats, type Token, padOf } from '../input/seats.ts';
import { h } from './dom.ts';
import { PadArt, glyph } from './glyph.ts';
import { sigil } from './sigil.ts';

const keysArt = (half: 'left' | 'right' | 'all'): HTMLElement => {
  const cap = (c: string): HTMLElement => h('kbd', {}, c), cross = (a: string[]): HTMLElement => h('div', { class: 'cross' }, ...a.map(cap));
  return h('div', { class: 'keysart' }, half === 'right' ? cross(['↑', '←', '↓', '→']) : cross(['W', 'A', 'S', 'D']), h('span', {}, half === 'all' ? 'e mouse' : half === 'left' ? 'F G H T' : 'K J L I'));
};
export const deviceName = (seats: Seats, pads: Pads, seat: Seat): string => {
  const t = seats.who[seat], i = padOf(t);
  if (i !== null) return pads.pad(i)?.name ?? 'Controle desligado';
  return !t ? '' : seats.soloKeys(seat) ? 'Teclado e mouse' : t === 'left' ? 'Teclado, lado do WASD' : 'Teclado, lado das setas';
};

/** "Aperte um botão para entrar": cada jogador assume um aparelho e um lado. */
export class JoinScreen {
  readonly el: HTMLElement;
  private readonly slots: [HTMLButtonElement, HTMLButtonElement];
  private readonly go: HTMLButtonElement;
  private readonly say = h('p', { class: 'hint', role: 'status' });
  private readonly seats: Seats; private readonly pads: Pads;
  constructor(seats: Seats, pads: Pads, on: { next(): void; back(): void }) {
    this.seats = seats; this.pads = pads;
    const slot = (i: Seat): HTMLButtonElement => h('button', { class: `slotseat s${i}`, 'data-join': String(i), onclick: () => { this.click(i); } });
    this.slots = [slot(0), slot(1)];
    this.go = h('button', { class: 'main', 'data-testid': 'join-go', onclick: () => { sfx('seal'); on.next(); } }, 'Escolher magos');
    this.el = h('section', { class: 'screen join' }, h('button', { class: 'link back', 'data-back': '', onclick: () => on.back() }, '‹ Voltar'), h('h1', {}, 'Quem joga?'), h('div', { class: 'seats' }, ...this.slots), this.go, this.say,
      h('p', { class: 'small' }, 'O navegador só enxerga um controle depois do primeiro botão. Se ele não aparecer, aperte qualquer um.'));
    this.draw();
  }
  private click(i: Seat): void {
    const t = this.seats.who[i];
    if (t) this.seats.leave(t); else if (this.seats.of('left') === null) this.seats.take(i, 'left'); else this.seats.take(i, 'right');
    sfx('ui'); this.draw();
  }
  /** Um aparelho falou. Devolve falso se era "voltar" de quem não está sentado. */
  handle(t: Token, act: string): boolean {
    const seat = this.seats.of(t);
    if (act === 'back') { if (!this.seats.leave(t)) return false; sfx('ui'); }
    else if (seat === null) { if (padOf(t) !== null && act !== 'ok' && act !== 'start' && act !== 'del') return true; /* eixo sozinho não senta ninguém */ if (act === 'left' || act === 'right') { const to = act === 'left' ? 0 : 1; if (!this.seats.who[to]) this.seats.take(to, t); else this.seats.join(t); } else this.seats.join(t); if (this.seats.of(t) !== null) sfx('seal'); }
    else if (act === 'left' || act === 'right') { if (this.seats.move(t, act === 'left' ? 0 : 1)) sfx('ui'); }
    else if ((act === 'ok' || act === 'start') && this.seats.full) { this.go.click(); return true; }
    this.draw(); return true;
  }
  draw(): void {
    this.slots.forEach((el, k) => {
      const i = k as Seat, t = this.seats.who[i], pad = this.pads.pad(padOf(t)); el.classList.toggle('taken', !!t);
      const art = pad ? new PadArt().el : t ? keysArt(this.seats.soloKeys(i) ? 'all' : t as 'left' | 'right') : null;
      el.replaceChildren(h('strong', {}, `Jogador ${i + 1}`), art ?? h('p', {}, 'Aperte um botão para entrar'), h('span', { 'data-testid': `device-${i}` }, deviceName(this.seats, this.pads, i)),
        t ? h('em', {}, ...(pad ? [glyph(pad, pad.profile.swap ? 0 : 1), ' sai do lugar'] : ['Clique para sair'])) : h('em', {}, 'Controle, WASD ou setas'));
      el.prepend(sigil());
    });
    this.go.disabled = !this.seats.full;
    this.say.textContent = this.seats.full ? 'Qualquer um dos dois confirma. Esquerda e direita trocam de lado.' : '';
  }
}
