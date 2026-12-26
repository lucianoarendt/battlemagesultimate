import { CODE_ALPHABET } from '@bm/protocol';
import { sfx } from '../audio/sfx.ts';
import { h } from './dom.ts';

/** Teclado na tela, para escrever com o controle. São botões comuns: o direcional anda e o de confirmar digita. */
export function keyboard(input: HTMLInputElement, done: () => void): HTMLElement {
  const code = input.id === 'codigo', max = Number(input.maxLength) > 0 ? input.maxLength : 14, chars = code ? CODE_ALPHABET : 'ABCDEFGHIJKLMNOPQRSTUVWXYZÇÃÉ0123456789';
  const show = h('output', { class: 'typed', 'data-testid': 'typed' }), ok = h('button', { class: 'main', 'data-testid': 'osk-ok', onclick: () => { sfx('ui'); el.remove(); done(); } }, 'Pronto');
  const put = (v: string): void => { input.value = v.slice(0, max); input.dispatchEvent(new Event('input', { bubbles: true })); draw(); };
  const draw = (): void => { show.textContent = code ? input.value.padEnd(max, '_') : input.value || '_'; };
  const key = (c: string): HTMLElement => h('button', { 'data-char': c, onclick: () => {
    sfx('rune'); const v = input.value; put(v + (code || !v || v.endsWith(' ') ? c : c.toLowerCase())); if (input.value.length >= max) ok.focus();
  } }, c);
  const erase = h('button', { class: 'link', 'data-del': '', onclick: () => { sfx('ui'); put(input.value.slice(0, -1)); } }, 'Apagar');
  const el = h('section', { class: 'screen center shade osk', role: 'dialog', 'aria-label': input.getAttribute('aria-label') ?? 'Escrever' }, h('p', { class: 'hint' }, code ? 'Código da sala' : 'Seu nome'), show,
    h('div', { class: 'keys' }, ...[...chars].map(key)), h('div', { class: 'row' }, erase, code ? null : h('button', { class: 'link', onclick: () => put(`${input.value} `) }, 'Espaço'), h('button', { class: 'link', 'data-back': '', onclick: () => { el.remove(); done(); } }, 'Fechar')), ok);
  draw();
  return el;
}
