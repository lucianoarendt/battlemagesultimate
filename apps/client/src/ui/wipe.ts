import { sfx } from '../audio/sfx.ts';
import { applyVolume } from '../audio/synth.ts';
import { PADS_KEY } from '../input/pads.ts';
import { SETTINGS_KEY, forgetSettings } from '../settings.ts';
import { STORY_KEY, blank, progress, toCode } from '../story/progress.ts';
import { h } from './dom.ts';
import { focusMain } from './nav.ts';

type What = 'historia' | 'tudo';
/** Só chaves deste jogo, uma a uma: outros projetos podem morar no mesmo endereço. Guardou algo novo no navegador? Ponha aqui. */
const KEYS: Record<What, readonly string[]> = { historia: [STORY_KEY], tudo: [STORY_KEY, SETTINGS_KEY, PADS_KEY] };

function erase(what: What): boolean {
  try { for (const k of KEYS[what]) localStorage.removeItem(k); } catch { return false; }
  Object.assign(progress, blank()); if (what === 'tudo') { forgetSettings(); applyVolume(); } return true;
}
/** Outra aba do jogo ainda tem tudo na memória e gravaria de volta. Ela recarrega quando esta apaga. */
export function followWipe(): void { addEventListener('storage', (e) => { if (e.newValue === null && e.key && KEYS.tudo.includes(e.key)) location.reload(); }); }

const btn = (label: string, id: string, on: () => void, cls = 'link'): HTMLButtonElement => h('button', { class: cls, 'data-testid': id, onclick: () => { sfx('ui'); on(); } }, label);
const many = (n: number, one: string, more: string): string => (n === 1 ? `1 ${one}` : `${n} ${more}`);

/** Apagar o que o navegador guarda. Não tem volta, então a escolha e a confirmação são passos separados, e o foco começa sempre na saída. */
export function wipePanel(close: () => void): HTMLElement {
  const el = h('section', { class: 'screen center shade levar apagar', role: 'alertdialog', 'aria-label': 'Apagar dados salvos' });
  const show = (...parts: (HTMLElement | null)[]): void => { el.replaceChildren(...parts.filter((x) => x !== null)); focusMain(el); };
  const out = (label: string, id: string, on: () => void): HTMLButtonElement => { const b = btn(label, id, on, 'main'); b.dataset['back'] = ''; return b; };
  const choose = (): void => show(h('h1', {}, 'Apagar dados salvos'), h('p', { class: 'sub' }, 'O jogo guarda tudo neste navegador. O que você quer apagar?'),
    btn('Só a história', 'wipe-story', () => confirm('historia')), btn('Tudo, com os ajustes e os controles', 'wipe-all', () => confirm('tudo')), out('Cancelar', 'wipe-cancel', close));
  const confirm = (what: What): void => {
    const p = progress, books = Object.keys(p.boons).length, code = h('input', { id: 'progresso', readonly: true, value: toCode(p), 'aria-label': 'Código do progresso' }), said = h('p', { class: 'small', role: 'status' });
    const copy = btn('Copiar o código do progresso', 'wipe-copy', () => { const fail = (): void => { code.select(); said.textContent = 'Copie o texto do campo.'; }; if (!navigator.clipboard) { fail(); return; } void navigator.clipboard.writeText(code.value).then(() => { said.textContent = 'Copiado. Guarde o código em um lugar seguro.'; }, fail); });
    show(h('h1', {}, what === 'tudo' ? 'Apagar tudo?' : 'Apagar a história?'),
      h('p', { class: 'sub' }, `Você perde ${many(p.done.length, 'capítulo vencido', 'capítulos vencidos')}, ${many(p.frag, 'fragmento de alma', 'fragmentos de alma')} e ${many(books, 'livro', 'livros')}, e os magos salvos voltam a ficar presos.${what === 'tudo' ? ' O seu nome, os ajustes e os controles configurados também somem.' : ''}`),
      h('p', { class: 'sub' }, 'Isso não tem volta, mas com este código você recupera a história depois, em "Levar o progresso".'),
      code, copy, said, out('Não apagar', 'wipe-no', choose), btn(what === 'tudo' ? 'Sim, apagar tudo' : 'Sim, apagar a história', 'wipe-yes', () => done(what), 'link perigo'));
  };
  const done = (what: What): void => {
    if (!erase(what)) { show(h('h1', {}, 'Não deu para apagar'), h('p', { class: 'sub' }, 'O navegador não deixou o jogo mexer nos dados salvos.'), out('Voltar', 'wipe-cancel', close)); return; }
    sfx('seal'); show(h('h1', {}, 'Apagado'), h('p', { class: 'sub' }, what === 'tudo' ? 'O jogo está como na primeira vez em que você o abriu.' : 'A história recomeça na Cripta.'), out('Recomeçar', 'wipe-done', () => { location.replace(location.pathname); }));
  };
  choose(); return el;
}
