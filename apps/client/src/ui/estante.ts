import { BOONS, type BoonDef, CARRY, MAGES } from '@bm/sim';
import { sfx } from '../audio/sfx.ts';
import { type Progress, buyBoon, toggleCarry } from '../story/progress.ts';
import { BOOK_IDS, CASES, TALES_COLOR } from '../story/santuario-plan.ts';
import { h } from './dom.ts';
import { type Voice, voiceColor, voiceMark } from './voices.ts';

/** De quem é cada estante, e o que se ouve ao lado dela. */
export const KEEPERS: Record<number, { title: string; line: string; who?: Voice }> = {
  0: { title: 'Mesa do Santuário', line: 'Estes livros esperaram mil anos por você, e continuam abertos na página em que parou.' },
  1: { title: 'Estante do Necromante', line: 'Guardamos estes livros embaixo das lápides, majestade, para quando o senhor voltasse.' },
  2: { title: 'Estante do Roberson', line: 'Quem atravessa sempre me conta uma história, e eu escrevi as que pude.', who: 'roberson' },
  3: { title: 'Estante da Ignara', line: 'Fui eu que arrumei esta estante! Só queimei dois livros, e eles nem eram bons!', who: 'ignara' },
  4: { title: 'Estante da Nívea', line: 'A letra destes livros é pequena, então deixei uma vela perto deles.', who: 'nivea' },
  5: { title: 'Estante do Voltaire', line: 'Só confio em livros que terminam com uma pergunta, e por isso escrevi estes.', who: 'voltaire' },
  6: { title: 'Estante da Crona', line: 'Todos estes livros têm o marcador na penúltima página. Eu voltei para ler o final de cada um.', who: 'crona' },
  7: { title: 'Estante da Amora', line: 'Escrevi uma dedicatória em cada um destes livros, e você só vai achar se ler.', who: 'amora' },
  8: { title: 'Estante do Tales', line: 'Achei estes livros por aí e dei uso a eles, mas, se algum for seu, pode levar de volta.', who: 'tales' },
};
/** O que a Amora e o Tales escreveram na primeira página de cada livro deles. Só aparece em quem já foi lido. */
const DEDICATED: Readonly<Record<string, string>> = {
  vizinhanca: '“Para quem divide o guarda-chuva e finge que nem estava chovendo tanto.”', cafune: '“Para quem dorme de casaco, porque alguém tem que reparar.”', postal: '“Para a Dalva, que pediu um livro com selo.”',
  poda: '“Para quem ficou com a tesoura: comece pelo lado do sol, e não invente.”', regras: '“A terceira é a única que importa, e quem escreveu fui eu.”', remo: '“Escrevi este na barca, e por isso a minha letra saiu feia pela primeira vez.”',
};
export const booksOf = (shelf: number): BoonDef[] => Object.values(BOONS).filter((b) => b.shelf === shelf);

/** A capa de um livro, da folha `livros`. O tamanho vem do CSS. */
export function cover(id: string): HTMLElement {
  const at = (BOOK_IDS as readonly string[]).indexOf(id), el = h('i', { class: 'livro', 'aria-hidden': 'true' });
  el.style.backgroundPosition = `${(at / (BOOK_IDS.length - 1)) * 100}% 0`; el.style.backgroundSize = `${BOOK_IDS.length * 100}% 100%`; return el;
}
/** Os livros que vão na próxima viagem, com os lugares vazios. */
export function satchel(p: Progress): HTMLElement {
  return h('div', { class: 'viagem', 'aria-label': `Livros na viagem: ${p.carry.length} de ${CARRY}` }, h('span', {}, 'Na viagem'), ...Array.from({ length: CARRY }, (_, i) => h('i', { class: 'vaga', title: BOONS[p.carry[i] ?? '']?.name ?? 'Lugar vazio' }, p.carry[i] ? cover(p.carry[i]) : null)));
}

/** Uma estante aberta: escolhe-se um livro, e embaixo está o que ele faz e o que dá para fazer com ele. */
export function shelfPanel(shelf: number, get: () => Progress, on: { changed(p: Progress): void; close(): void }): HTMLElement {
  const books = booksOf(shelf), keeper = KEEPERS[shelf]!, mage = CASES.find((c) => c.shelf === shelf)?.mage;
  let chosen = books[0]!;
  const cards = books.map((b) => h('button', { class: 'tomo', 'data-boon': b.id, onclick: () => { sfx('ui'); pick(b); (buy.disabled ? (take.hidden || take.disabled ? null : take) : buy)?.focus(); }, onfocus: () => pick(b) }, cover(b.id), h('b', {}, b.name), h('i', { class: 'niveis' }, ...b.costs.map(() => h('i')))));
  const desc = h('p'), now = h('p', { class: 'muda' }), top = h('div', { class: 'bolsa' });
  const buy = h('button', { class: 'main', 'data-testid': 'learn', onclick: () => learn() }), take = h('button', { class: 'link', 'data-testid': 'carry-book', onclick: () => pack() });
  const pick = (b: BoonDef): void => { chosen = b; draw(); };
  const learn = (): void => {
    const next = buyBoon(get(), chosen.id); if (!next) { sfx('block'); return; }
    on.changed(next); sfx('altar'); sfx('memory'); const card = cards[books.indexOf(chosen)]!; card.classList.remove('aprendido'); void card.offsetWidth; card.classList.add('aprendido'); draw(); if (buy.disabled) card.focus();
  };
  const pack = (): void => { const next = toggleCarry(get(), chosen.id); if (!next) { sfx('block'); return; } sfx(next.carry.includes(chosen.id) ? 'seal' : 'ui'); on.changed(next); draw(); };
  function draw(): void {
    const p = get(), n = p.boons[chosen.id] ?? 0, cost = chosen.costs[n], goes = p.carry.includes(chosen.id);
    cards.forEach((c, i) => { const b = books[i]!, k = p.boons[b.id] ?? 0; c.className = `tomo ${b === chosen ? 'atual' : ''} ${k ? 'tem' : ''} ${p.carry.includes(b.id) ? 'vai' : ''} ${c.classList.contains('aprendido') ? 'aprendido' : ''}`; c.setAttribute('aria-current', String(b === chosen)); c.querySelectorAll('.niveis i').forEach((e, j) => e.classList.toggle('on', j < k)); });
    desc.replaceChildren(chosen.desc, ...(n && DEDICATED[chosen.id] ? [h('br'), h('q', {}, DEDICATED[chosen.id]!)] : []));
    now.replaceChildren(...(n ? [h('span', {}, `Nível ${n}: `), h('b', {}, chosen.at(n))] : [h('span', {}, 'Você ainda não leu este livro.')]), ...(cost === undefined ? [] : [h('span', {}, n ? '  Depois: ' : ' Ele dá '), h('b', { class: 'vem' }, chosen.at(n + 1))]));
    const short = cost === undefined ? 0 : cost - p.frag;
    buy.disabled = cost === undefined || short > 0; buy.replaceChildren(...(cost === undefined ? ['Livro completo'] : [n ? `Subir ao nível ${n + 1} ` : 'Aprender ', h('em', { class: 'frag' }, String(cost))]));
    const full = !goes && p.carry.length >= CARRY;
    take.hidden = !shelf || !n; take.textContent = goes ? 'Deixar na estante' : full ? 'Na viagem só cabem três livros' : 'Levar na viagem'; take.disabled = full;
    top.replaceChildren(h('em', { class: 'frag', 'data-testid': 'frag' }, String(p.frag)), ...(short > 0 ? [h('span', {}, short === 1 ? 'Falta 1 fragmento de alma' : `Faltam ${short} fragmentos de alma`)] : []), shelf ? satchel(p) : h('span', {}, 'Os livros da mesa valem sempre.'));
  }
  draw();
  const said = keeper.line ? h('p', { class: `recado ${keeper.who ? 'dita' : ''}` }, keeper.who ? voiceMark(keeper.who) : null, keeper.line) : null; if (keeper.who) said?.style.setProperty('--voz', voiceColor(keeper.who));
  const el = h('section', { class: 'screen shade estante', role: 'dialog', 'aria-label': keeper.title },
    h('button', { class: 'link back', 'data-back': '', 'data-testid': 'shelf-back', onclick: () => { sfx('ui'); on.close(); } }, '‹ Fechar'),
    h('header', {}, h('h1', {}, keeper.title), said), h('div', { class: 'tomos', 'data-grupo': '' }, ...cards), h('div', { class: 'pagina' }, desc, now, h('div', { class: 'atos' }, buy, take)), top);
  el.style.setProperty('--c', mage === 'tales' ? TALES_COLOR : mage ? MAGES[mage].color : '#6fb7ff'); return el;
}
