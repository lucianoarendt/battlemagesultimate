import { BOONS, CHAPTERS, type DungeonId, MAGES, type MageId } from '@bm/sim';
import { relicIcon } from './relic-icon.ts';
import { sfx } from '../audio/sfx.ts';
import type { Assets } from '../render/assets.ts';
import { type Progress, buyBoon, fromCode, toCode } from '../story/progress.ts';
import { h } from './dom.ts';
import type { Ticking } from './menus.ts';
import { Portrait, bust } from './portrait.ts';
import { scorched } from './scorched.ts';
import { sigil } from './sigil.ts';

const btn = (label: string, id: string, on: () => void, cls = 'link'): HTMLButtonElement => h('button', { class: cls, 'data-testid': id, onclick: () => { sfx('ui'); on(); } }, label);

export interface MapHandlers { play(dungeon: DungeonId, fresh: boolean): void; /** Rever as cenas do capítulo. */ scenes(dungeon: DungeonId): void; replay(): void; back(): void; changed(p: Progress): void }
/** O mapa da história: os oito capítulos, as melhorias e o código que leva o progresso para outro lugar. */
export function chapterMap(assets: Assets, get: () => Progress, on: MapHandlers): HTMLElement {
  const p = get(), can = (n: number): boolean => !!CHAPTERS[n - 1]?.dungeon && (n === 1 || p.done.includes(n - 1) || p.done.includes(n)), next = CHAPTERS.find((c) => p.run && c.dungeon === p.run.dungeon) ?? CHAPTERS.find((c) => can(c.n) && !p.done.includes(c.n)) ?? CHAPTERS[0]!;
  let chosen = next;
  const cards = CHAPTERS.map((c) => {
    const done = p.done.includes(c.n), open = can(c.n), face = c.frees ? bust(assets, c.frees) : null;
    const el = h('button', { class: `capitulo ${done ? 'feito' : ''} ${open ? 'aberto' : 'fechado'} ${c === next && open ? 'atual' : ''}`, disabled: !open, 'data-chapter': String(c.n), onclick: () => { sfx('ui'); chosen = c; cards.forEach((x) => x.classList.toggle('atual', x === el)); go(); } }, h('i', { class: 'num' }, String(c.n)), h('div', { class: 'window' }, face), h('b', {}, c.name), h('span', {}, open ? (done ? 'Concluído' : c.tease) : c.tease));
    el.style.setProperty('--c', c.frees ? MAGES[c.frees].color : '#6b8f4a'); return el;
  });
  const shop = h('div', { class: 'santuario' }), draw = (): void => {
    const q = get(); shop.replaceChildren(h('h2', {}, 'Santuário ', h('em', { class: 'frag', 'data-testid': 'frag' }, String(q.frag))), ...Object.values(BOONS).map((b) => {
      const n = q.boons[b.id] ?? 0, cost = b.costs[n], can = cost !== undefined && q.frag >= cost;
      return h('button', { class: `graca ${n ? 'tem' : ''}`, disabled: !can, 'data-boon': b.id, onclick: () => { const r = buyBoon(get(), b.id); if (!r) return; sfx('altar'); on.changed(r); draw(); shop.querySelector<HTMLElement>(`[data-boon=${b.id}]:not(:disabled)`)?.focus(); } }, h('b', {}, b.name), h('span', {}, b.desc), h('i', { class: 'niveis' }, ...b.costs.map((_, i) => h('i', { class: i < n ? 'on' : '' }))), h('em', { class: cost === undefined ? '' : 'frag' }, cost === undefined ? 'Completo' : String(cost)));
    }));
  };
  draw();
  const code = h('input', { id: 'progresso', placeholder: 'Cole aqui o código', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Código do progresso' }), said = h('p', { class: 'small', role: 'status' });
  const copy = btn('Copiar meu código', 'copy-progress', () => { const t = toCode(get()); code.value = t; code.select(); void navigator.clipboard?.writeText(t).then(() => { said.textContent = 'Copiado. Cole em outro navegador.'; }, () => { said.textContent = 'Copie o texto ao lado.'; }); });
  const use = btn('Usar este código', 'use-progress', () => { const q = fromCode(code.value); if (!q) { said.textContent = 'Esse código está incompleto.'; return; } on.changed(q); on.replay(); });
  const carry = h('div', { class: 'levar', hidden: true }, copy, code, use, said), open = btn('Levar o progresso para outro lugar', 'carry', () => { carry.hidden = !carry.hidden; });
  const start = h('div', { class: 'ir' }), go = (): void => {
    const run = p.run && p.run.dungeon === chosen.dungeon, id = chosen.dungeon as DungeonId;
    start.replaceChildren(...[btn(run ? 'Continuar da fogueira' : p.done.includes(chosen.n) ? 'Jogar de novo' : 'Começar', 'story-go', () => on.play(id, !run), 'main'), run ? btn('Recomeçar o capítulo', 'story-new', () => on.play(id, true)) : null, p.done.includes(chosen.n) ? btn('Rever as cenas', 'story-scenes', () => on.scenes(id)) : null, open, carry].filter((x) => x !== null));
  };
  go();
  const el = h('section', { class: 'screen mapa' },
    h('button', { class: 'link back', 'data-back': '', onclick: () => on.back() }, '‹ Voltar'),
    h('header', {}, h('h1', {}, 'História'), h('p', { class: 'hint' }, 'Cada capítulo devolve um mago ao mundo, e ao duelo.')),
    h('div', { class: 'trilha' }, ...cards),
    h('div', { class: 'pe' }, start, shop));
  el.prepend(sigil());
  return el;
}

export function letterPanel({ title, lines, sign, burnt }: { title: string; lines: readonly string[]; sign: string; burnt?: boolean }, close: () => void): HTMLElement {
  return h('section', { class: 'screen center shade' }, h('div', { class: burnt ? 'carta queimada' : 'carta' }, ...(burnt ? scorched() : []), h('h2', {}, title), ...lines.map((l) => h('p', {}, l)), h('em', {}, sign)), btn('Guardar', 'letter-close', close, 'main'));
}

export function fallen(room: string, run: { /** Onde se levanta sem fogueira, e o que o jogo diz. */ bed: string; says: string; /** Fragmentos juntados nesta tentativa. */ frag: number; /** Já acendeu a fogueira. */ lit: boolean }, on: { retry(): void; map(): void }): HTMLElement {
  return h('section', { class: 'screen center shade queda' }, h('h1', {}, 'Você caiu'), h('p', { class: 'sub' }, `${room}. ${run.says}`), run.frag ? h('p', { class: 'sub' }, run.frag === 1 ? 'Você guardou 1 fragmento de alma. Gaste-o no mapa.' : `Você guardou ${run.frag} fragmentos de alma. Gaste-os no mapa.`) : null, btn(run.lit ? 'Levantar na fogueira' : run.bed, 'retry', on.retry, 'main'), h('button', { class: 'link', 'data-testid': 'to-map', 'data-back': '', onclick: () => { sfx('ui'); on.map(); } }, 'Voltar ao mapa'));
}
export interface Won { name: string; kind: MageId; first: boolean; frag: number; time: number; falls: number; relics: readonly string[]; freed: string }
export function chapterEnd(assets: Assets, w: Won, on: { map(): void; menu(): void }): Ticking {
  const p = new Portrait(assets); p.set(w.kind); p.play('select', 'victory');
  const hero = h('div', { class: 'summon' }, p.el); hero.prepend(sigil()); hero.style.setProperty('--c', MAGES[w.kind].color);
  const row = (a: string, b: string): HTMLElement => h('tr', {}, h('th', {}, a), h('td', {}, b));
  const el = h('section', { class: 'screen result good' }, hero, h('div', { class: 'column' }, h('h1', {}, 'Livre'), h('p', { class: 'sub' }, `${w.name}: capítulo concluído.`), h('p', { class: 'sub' }, w.freed),
    h('table', {}, h('tbody', {}, row('Tempo', `${Math.floor(w.time / 60)} min ${String(Math.floor(w.time % 60)).padStart(2, '0')} s`), row('Quedas', String(w.falls)), row('Fragmentos', `+${w.frag}`), h('tr', {}, h('th', {}, 'Relíquias'), h('td', { class: 'reliquias' }, ...(w.relics.length ? w.relics.map((r) => relicIcon(r)) : ['nenhuma']))))),
    btn('Gastar no santuário', 'to-map', on.map, 'main'), btn('Menu', 'menu', on.menu)));
  return { el, tick: (dt) => p.tick(dt) };
}
