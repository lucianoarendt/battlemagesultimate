let byKeyboard = false;
const visible = (e: HTMLElement): boolean => e.getClientRects().length > 0;
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;
export type Dir = keyof typeof DIRS;
const KEY_DIRS: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const first = (el: Element): void => { (el.querySelector<HTMLElement>('.main:not(:disabled)') ?? el.querySelector<HTMLElement>('button:not(:disabled)'))?.focus({ preventScroll: true }); };
/** Quem está no teclado ou no controle já chega com a ação principal em foco. */
export function focusMain(el: HTMLElement): void { if (byKeyboard) first(el); }

/**
 * Quanto custa ir de um botão a outro numa direção; infinito se ele não fica para esse lado. Conta a borda, não o centro: um botão largo logo acima não é vizinho da direita.
 * Para os lados, a mesma linha vem antes de tudo. Para cima e para baixo, a linha mais próxima, com um desconto para quem está alinhado.
 */
function distance(from: DOMRect, to: DOMRect, dx: number, dy: number): number {
  const wide = Math.min(from.right, to.right) - Math.max(from.left, to.left), tall = Math.min(from.bottom, to.bottom) - Math.max(from.top, to.top);
  const x = to.left + to.width / 2 - from.left - from.width / 2, y = to.top + to.height / 2 - from.top - from.height / 2;
  if (dx) {
    if (x * dx <= 0 || wide > Math.min(from.width, to.width) / 2) return Infinity;
    const row = tall > Math.min(from.height, to.height) / 2;
    return row ? Math.max(0, -wide) + Math.abs(y) * 0.1 : wide <= 0 && Math.abs(x) > Math.abs(y) ? 1e4 + Math.max(0, -wide) + Math.abs(y) * 2 : Infinity;
  }
  if (y * dy <= 0 || tall > Math.min(from.height, to.height) / 2) return Infinity;
  return Math.max(0, -tall) + Math.max(0, -wide) * 0.25 + Math.abs(x) * 0.02;
}

/** Anda entre os botões da tela com setas ou controle, e volta com Esc ou com o botão de voltar. Só vale fora da luta. */
export class Nav {
  private readonly ui: HTMLElement;
  /** Campo de texto escolhido pelo controle. */
  onType: (input: HTMLInputElement) => void = () => undefined;
  constructor(ui: HTMLElement, active: () => boolean, raw: () => boolean) {
    this.ui = ui;
    addEventListener('pointerdown', () => { this.mark(false, false); });
    addEventListener('keydown', (e) => {
      this.mark(true, false);
      const top = this.top, here = document.activeElement;
      if (!top || !active()) return;
      if (e.code === 'Escape') { e.preventDefault(); this.back(true); return; }
      const dir = KEY_DIRS[e.code];
      if (!dir || raw() || (here instanceof HTMLInputElement && here.type !== 'checkbox' && DIRS[dir][0] && (here.type === 'range' || here.value))) return;
      e.preventDefault(); this.move(dir);
    });
  }
  get top(): Element | null { return [...this.ui.children].filter((e) => e.matches('.screen')).at(-1) ?? null; }
  /** O foco aparece sempre que se anda sem mouse. */
  mark(keys: boolean, pad: boolean): void { byKeyboard = keys || pad; document.documentElement.classList.toggle('by-pad', pad); }

  move(dir: Dir): void {
    const { top } = this, here = document.activeElement as HTMLElement | null; if (!top) return;
    if (!here || !top.contains(here) || here === top) { first(top); return; }
    const [dx, dy] = DIRS[dir];
    if (dx && here instanceof HTMLInputElement && here.type === 'range') { here.value = String(Number(here.value) + dx * 5); for (const ev of ['input', 'change']) here.dispatchEvent(new Event(ev, { bubbles: true })); return; }
    const from = here.getBoundingClientRect();
    let best: HTMLElement | null = null, cost = Infinity;
    for (const el of top.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)')) {
      if (el === here || !visible(el) || (dy && 'side' in el.dataset)) continue; // [data-side]: coluna alta, só se chega pelos lados
      if (dx && el.closest('[data-grupo]') !== here.closest('[data-grupo]')) continue; // de lado, uma fileira só leva a ela mesma
      const c = distance(from, el.getBoundingClientRect(), dx, dy);
      if (c < cost) { cost = c; best = el; }
    }
    // [data-grupo]: quem entra numa fileira cai no item escolhido dela, e não no mais perto. Assim, passar por ela não muda a escolha.
    const group = best?.closest('[data-grupo]'), kept = group && !group.contains(here) ? group.querySelector<HTMLElement>('[aria-current=true]') : null;
    if (best && kept) { const a = kept.getBoundingClientRect(), b = best.getBoundingClientRect(); if (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.height, b.height) / 2) best = kept; }
    best?.focus();
  }
  ok(): void {
    const { top } = this, here = document.activeElement as HTMLElement | null; if (!top) return;
    if (!here || !top.contains(here)) { first(top); return; }
    if (here instanceof HTMLInputElement && here.type !== 'range' && here.type !== 'checkbox') this.onType(here); else here.click();
  }
  /** `key`: veio do teclado. A tela de teste usa todos os botões do controle, então lá só o Esc fecha. */
  back(key = false): void { this.top?.querySelector<HTMLElement>(key ? '[data-back]' : '[data-back]:not([data-back="tecla"])')?.click(); }
  del(): void { this.top?.querySelector<HTMLElement>('[data-del]')?.click(); }
}
