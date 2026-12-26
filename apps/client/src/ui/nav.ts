let byKeyboard = false;
const layer = (ui: HTMLElement): Element | null => [...ui.children].filter((e) => e.matches('.screen')).at(-1) ?? null;
const visible = (e: HTMLElement): boolean => e.getClientRects().length > 0;

/** Setas andam entre os botões da tela, Esc volta. Só vale fora da luta. */
export function installNav(ui: HTMLElement, active: () => boolean): void {
  addEventListener('pointerdown', () => { byKeyboard = false; });
  addEventListener('keydown', (e) => {
    byKeyboard = true;
    const top = layer(ui), here = document.activeElement as HTMLElement | null;
    if (!top || !active()) return;
    if (e.code === 'Escape') { e.preventDefault(); top.querySelector<HTMLElement>('[data-back]')?.click(); return; }
    const dir = ({ ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] } as const)[e.code as 'ArrowUp'];
    if (!dir || (here instanceof HTMLInputElement && (here.type === 'range' ? dir[0] : dir[0] && here.value))) return;
    e.preventDefault();
    if (!here || !top.contains(here)) { first(top); return; }
    const from = here.getBoundingClientRect(), cx = from.x + from.width / 2, cy = from.y + from.height / 2;
    let best: HTMLElement | null = null, cost = Infinity;
    for (const el of top.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)')) {
      if (el === here || !visible(el)) continue;
      const r = el.getBoundingClientRect(), dx = r.x + r.width / 2 - cx, dy = r.y + r.height / 2 - cy, along = dx * dir[0] + dy * dir[1], off = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]);
      if (along > 6 && along + off * 2.2 < cost) { cost = along + off * 2.2; best = el; }
    }
    best?.focus();
  });
}
const first = (el: Element): void => { (el.querySelector<HTMLElement>('.main:not(:disabled)') ?? el.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true }); };
/** Quem está no teclado já chega com a ação principal em foco. */
export function focusMain(el: HTMLElement): void { if (byKeyboard) first(el); }
