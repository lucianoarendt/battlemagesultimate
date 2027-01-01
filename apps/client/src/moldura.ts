import { hasTouch } from './input/touch.ts';

/*
 * No celular o jogo está sempre deitado, mesmo com o aparelho em pé ou a rotação travada. O navegador só deixa travar a tela depois de um toque,
 * então a página de fora é uma moldura: ela gira o jogo, que roda numa janela de dentro com largura e altura de tela deitada.
 * Assim medidas, dedos e regras de CSS continuam certos sem o jogo saber que foi girado.
 */
const ID = 'moldura';
const inside = (): boolean => { try { return window.frameElement?.id === ID; } catch { return false; } };
/** A página de verdade: é dela a tela cheia, o endereço e o histórico. */
export const page: Window & typeof globalThis = inside() ? window.parent as Window & typeof globalThis : window;
/** Com ?debug o jogo roda sem moldura, para testes e ferramentas. */
export const wantsFrame = (): boolean => hasTouch() && !inside() && !new URLSearchParams(location.search).has('debug');

export function frame(): void {
  const el = document.createElement('iframe'), probe = document.createElement('div');
  el.id = ID; el.title = 'BattleMages'; el.allow = 'fullscreen; gamepad; autoplay; screen-wake-lock; clipboard-write'; el.src = location.pathname + location.search;
  el.style.cssText = 'position:fixed;left:0;top:0;border:0;background:#07060d;transform-origin:0 0';
  probe.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  const fit = (): void => {
    const w = innerWidth, hh = innerHeight, tall = hh > w, { style } = el;
    style.width = `${tall ? hh : w}px`; style.height = `${tall ? w : hh}px`; style.transform = tall ? `translateX(${w}px) rotate(90deg)` : '';
    // O recorte da câmera, contado para o lado em que o jogo está.
    const p = getComputedStyle(probe), [t, r, b, l] = [p.paddingTop, p.paddingRight, p.paddingBottom, p.paddingLeft], root = el.contentDocument?.documentElement;
    for (const [name, v] of Object.entries(tall ? { '--st': r, '--sr': b, '--sb': l, '--sl': t } : { '--st': t, '--sr': r, '--sb': b, '--sl': l })) root?.style.setProperty(name, v);
  };
  el.addEventListener('load', () => { fit(); el.contentWindow?.focus(); });
  addEventListener('resize', fit); addEventListener('focus', () => el.contentWindow?.focus());
  document.body.replaceChildren(probe, el); fit();
}
