type Child = Node | string | null | false | undefined;
type Props = Record<string, string | boolean | ((e: Event) => void) | undefined>;

/** Cria elemento. `onclick` e afins viram ouvintes; o resto vira atributo. Texto nunca é interpretado como HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v !== undefined) el.setAttribute(k, v);
  }
  for (const c of children) if (c) el.append(c);
  return el;
}
export const clear = (el: Element): void => { el.replaceChildren(); };
