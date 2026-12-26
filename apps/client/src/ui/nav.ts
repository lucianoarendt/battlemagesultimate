let byKeyboard = false;
const visible = (e: HTMLElement): boolean => e.getClientRects().length > 0;
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;
export type Dir = keyof typeof DIRS;
const KEY_DIRS: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const first = (el: Element): void => { (el.querySelector<HTMLElement>('.main:not(:disabled)') ?? el.querySelector<HTMLElement>('button:not(:disabled)'))?.focus({ preventScroll: true }); };
/** Quem está no teclado ou no controle já chega com a ação principal em foco. */
export function focusMain(el: HTMLElement): void { if (byKeyboard) first(el); }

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
      if (!dir || raw() || (here instanceof HTMLInputElement && (here.type === 'range' ? DIRS[dir][0] : DIRS[dir][0] && here.value))) return;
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
    const from = here.getBoundingClientRect(), cx = from.x + from.width / 2, cy = from.y + from.height / 2;
    let best: HTMLElement | null = null, cost = Infinity;
    for (const el of top.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)')) {
      if (el === here || !visible(el)) continue;
      const r = el.getBoundingClientRect(), x = r.x + r.width / 2 - cx, y = r.y + r.height / 2 - cy, along = x * dx + y * dy, side = Math.abs(x * dy) + Math.abs(y * dx);
      // Quem está na mesma faixa ganha de quem está só perto em diagonal, mesmo com larguras bem diferentes.
      const gap = Math.max(0, side - (dx ? r.height + from.height : r.width + from.width) / 2), off = gap + side * 0.12;
      if (along > 6 && along + off * 2.2 < cost) { cost = along + off * 2.2; best = el; }
    }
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
