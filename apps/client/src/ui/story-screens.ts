import { CHAPTERS, type Chapter, MAGES, type MageId } from '@bm/sim';
import { relicIcon } from './relic-icon.ts';
import { sfx } from '../audio/sfx.ts';
import type { Assets } from '../render/assets.ts';
import { h } from './dom.ts';
import type { Ticking } from './menus.ts';
import { Portrait } from './portrait.ts';
import { ASK, ONCE_MORE } from '../story/gramado-falas.ts';
import { LAST_SIZE, lastFrame } from '../story/gramado-fim.ts';
import type { Cine } from './cine.ts';
import { scorched } from './scorched.ts';
import { sigil } from './sigil.ts';

const btn = (label: string, id: string, on: () => void, cls = 'link'): HTMLButtonElement => h('button', { class: cls, 'data-testid': id, onclick: () => { sfx('ui'); on(); } }, label);

export function letterPanel({ head, title, lines, sign, burnt }: { head?: string; title: string; lines: readonly string[]; sign: string; burnt?: boolean }, close: () => void): HTMLElement {
  return h('section', { class: 'screen center shade' }, h('div', { class: `carta ${burnt ? 'queimada' : ''} ${lines.join('').length > 420 ? 'longa' : ''} ${head ? 'oficio' : ''}` }, ...(burnt ? scorched() : []), head ? h('small', {}, head) : null, h('h2', {}, title), ...lines.map((l) => h('p', {}, l)), sign ? h('em', {}, sign) : null), btn('Guardar', 'letter-close', close, 'main'));
}

export function fallen(room: string, run: { /** Onde se levanta sem fogueira, e o que o jogo diz. */ bed: string; says: string; /** Fragmentos juntados nesta tentativa. */ frag: number; /** Já acendeu a fogueira. */ lit: boolean }, on: { retry(): void; hall(): void; map(): void }): HTMLElement {
  return h('section', { class: 'screen center shade queda' }, h('h1', {}, 'Você caiu'), h('p', { class: 'sub' }, `${room}. ${run.says}`), run.frag ? h('p', { class: 'sub' }, run.frag === 1 ? 'Você guardou 1 fragmento de alma. Gaste-o no Santuário.' : `Você guardou ${run.frag} fragmentos de alma. Gaste-os no Santuário.`) : null, btn(run.lit ? 'Levantar na fogueira' : run.bed, 'retry', on.retry, 'main'), btn('Ir ao Santuário', 'to-hall', on.hall), h('button', { class: 'link', 'data-testid': 'to-map', 'data-back': '', onclick: () => { sfx('ui'); on.map(); } }, 'Voltar ao mapa'));
}
/** A pergunta à segunda pessoa, antes do último duelo. Quem não escolhe só vê a espera, sem botões. */
export function askPanel(mine: boolean, alone: boolean, on: { yes(): void; no(): void }): { el: HTMLElement; tick(left: number): void; sent(): void } {
  const count = h('p', { class: 'sub', role: 'status' }), say = h('p', { class: 'sub' }, !mine ? ASK.wait : alone ? ASK.you : ASK.says), yes = btn(ASK.yes, 'ask-yes', on.yes, 'main'), no = btn(ASK.no, 'ask-no', on.no);
  const el = h('section', { class: mine ? 'screen center shade pergunta' : 'espera' }, mine ? h('h1', {}, 'O último duelo') : null, say, count, ...(mine ? [yes, no] : []));
  return { el, tick: (left) => { const text = ASK.left(left); if (count.textContent !== text) count.textContent = text; }, sent: () => { yes.disabled = no.disabled = true; } };
}
/** O último quadro do jogo, igual ao de 2017, com um botão só embaixo dele. */
export function lastScreen(assets: Assets, on: { again(): void; go(): void }): HTMLElement {
  const [w, hh] = LAST_SIZE, canvas = h('canvas', { width: String(w), height: String(hh), 'aria-hidden': 'true' });
  lastFrame({ g: canvas.getContext('2d')!, assets, W: w, H: hh } as Cine);
  return h('section', { class: 'screen ultimo' }, canvas, btn(ONCE_MORE, 'once-more', on.again, 'main'), btn('Continuar', 'last-go', on.go));
}
/** O que vem depois de vencer o capítulo `n`. O último não abre outro: abre a arena e a estante. */
export function whatNext(n: number, chapters: readonly Chapter[] = CHAPTERS): string {
  const next = chapters.find((c) => c.n === n + 1);
  return !next ? 'O gramado agora é uma arena do x1, e há uma estante nova no Santuário.' : next.dungeon ? `${next.name} se abriu no mapa.` : `${next.name}: ainda sendo escrito.`;
}
export interface Won { /** Em vez de “Livre”. */ title?: string; name: string; kind: MageId; first: boolean; frag: number; time: number; falls: number; relics: readonly string[]; freed: string }
export function chapterEnd(assets: Assets, w: Won, on: { hall(): void; map(): void; menu(): void; /** Em dupla pela rede: de volta à sala, para o próximo capítulo. */ room?: () => void }): Ticking {
  const p = new Portrait(assets); p.set(w.kind); p.play('select', 'victory');
  const hero = h('div', { class: 'summon' }, p.el); hero.prepend(sigil()); hero.style.setProperty('--c', MAGES[w.kind].color);
  const row = (a: string, b: string): HTMLElement => h('tr', {}, h('th', {}, a), h('td', {}, b));
  const el = h('section', { class: 'screen result good' }, hero, h('div', { class: 'column' }, h('h1', {}, w.title ?? 'Livre'), h('p', { class: 'sub' }, `${w.name}: capítulo concluído.`), h('p', { class: 'sub' }, w.freed),
    h('table', {}, h('tbody', {}, row('Tempo', `${Math.floor(w.time / 60)} min ${String(Math.floor(w.time % 60)).padStart(2, '0')} s`), row('Quedas', String(w.falls)), row('Fragmentos', `+${w.frag}`), h('tr', {}, h('th', {}, 'Relíquias'), h('td', { class: 'reliquias' }, ...(w.relics.length ? w.relics.map((r) => relicIcon(r)) : ['nenhuma']))))),
    on.room ? btn('Voltar à sala', 'to-room', on.room, 'main') : null, btn('Ir ao Santuário', 'to-hall', on.hall, on.room ? 'link' : 'main'), btn('Voltar ao mapa', 'to-map', on.map), btn('Menu', 'menu', on.menu)));
  return { el, tick: (dt) => p.tick(dt) };
}
