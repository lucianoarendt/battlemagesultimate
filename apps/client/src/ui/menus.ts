import { CODE_LENGTH, MAX_NAME, cleanCode, isCode } from '@bm/protocol';
import { sfx } from '../audio/sfx.ts';
import { applyVolume } from '../audio/synth.ts';
import type { Assets } from '../render/assets.ts';
import { saveSettings, settings } from '../settings.ts';
import { h } from './dom.ts';
import { Preview } from './portrait.ts';
import { MAGES, type MageId } from '@bm/sim';

export interface MenuHandlers { quick(): void; create(): void; join(code: string): void; training(): void; duo(): void; options(): void }
const btn = (label: string, id: string, on: () => void, cls = ''): HTMLButtonElement => h('button', { class: `btn ${cls}`, 'data-testid': id, onclick: () => { sfx('ui'); on(); } }, label);

export function mainMenu(on: MenuHandlers, message: string | null): HTMLElement {
  const name = h('input', { id: 'nome', maxlength: String(MAX_NAME), value: settings.name, placeholder: 'Seu nome', autocomplete: 'off', spellcheck: 'false', oninput: (e) => saveSettings({ name: (e.target as HTMLInputElement).value }) });
  const code = h('input', { id: 'codigo', maxlength: String(CODE_LENGTH), placeholder: 'CÓDIGO', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Código da sala', oninput: () => { code.value = cleanCode(code.value); join.disabled = !isCode(code.value); } });
  const join = h('button', { class: 'btn', type: 'submit', 'data-testid': 'join', disabled: true }, 'Entrar');
  return h('section', { class: 'screen menu' },
    h('div', { class: 'column' },
      h('img', { src: '/art/logo.png', alt: 'BattleMages', class: 'logo' }),
      message ? h('p', { class: 'warn', role: 'alert' }, message) : null,
      h('label', { class: 'name', for: 'nome' }, h('span', {}, 'Nome'), name),
      btn('Partida rápida', 'quick', on.quick, 'primary big'),
      h('div', { class: 'pair' }, btn('Criar sala', 'create', on.create), h('form', { onsubmit: (e) => { e.preventDefault(); if (isCode(code.value)) on.join(code.value); } }, code, join)),
      h('div', { class: 'pair' }, btn('Treinar contra bot', 'training', on.training), btn('Dois no teclado', 'duo', on.duo)),
      btn('Controles e opções', 'options', on.options, 'quiet')));
}

export function waiting(text: string, cancel: () => void): HTMLElement {
  return h('section', { class: 'screen center' }, h('div', { class: 'panel' }, h('div', { class: 'spinner' }), h('p', { role: 'status' }, text), btn('Cancelar', 'cancel', cancel)));
}

export function options(back: () => void, leave: (() => void) | null): HTMLElement {
  const slider = (label: string, key: 'sound' | 'music'): HTMLElement => h('label', {}, h('span', {}, label), h('input', { type: 'range', min: '0', max: '100', value: String(settings[key] * 100), oninput: (e) => { saveSettings({ [key]: Number((e.target as HTMLInputElement).value) / 100 }); applyVolume(); }, onchange: () => sfx('rune') }));
  const check = (label: string, key: 'muted' | 'shake'): HTMLElement => h('label', {}, h('span', {}, label), h('input', { type: 'checkbox', checked: settings[key], onchange: (e) => { saveSettings({ [key]: (e.target as HTMLInputElement).checked }); applyVolume(); } }));
  const row = (a: string, ...b: string[]): HTMLElement => h('tr', {}, h('th', {}, a), ...b.map((x) => h('td', {}, x)));
  return h('section', { class: 'screen center shade' }, h('div', { class: 'panel options' },
    h('h1', {}, leave ? 'Pausa' : 'Controles e opções'),
    h('div', { class: 'settings' }, slider('Efeitos', 'sound'), slider('Música', 'music'), check('Mudo (tecla N)', 'muted'), check('Tremor de tela', 'shake')),
    h('table', {}, h('thead', {}, row('', 'Mouse', 'Só teclado', 'Jogador 2')), h('tbody', {}, row('Andar', 'WASD', 'WASD ou setas', 'Setas'), row('Atacar', 'Clique', 'F', 'K'), row('Habilidade 1', 'Q', 'G', 'J'), row('Habilidade 2', 'E', 'H', 'L'), row('Mobilidade', 'Espaço', 'Espaço', 'M'), row('Suprema', 'R', 'T', 'I'))),
    h('p', { class: 'lore' }, 'Arbustos escondem quem não ataca. Barris explodem. Cristais quebrados devolvem mana.'),
    h('div', { class: 'pair' }, btn('Voltar', 'back', back, 'primary'), leave ? btn('Abandonar partida', 'leave', leave) : null)));
}

export interface ResultInfo { title: string; sub: string; winner: 0 | 1; mages: [MageId, MageId]; names: [string, string]; score: [number, number]; damage: [number, number]; casts: [number, number]; good: boolean }
export interface ResultScreen { el: HTMLElement; tick(dt: number): void; status(text: string, waiting: boolean): void }
export function result(assets: Assets, r: ResultInfo, on: { again(): void; change(): void; menu(): void }): ResultScreen {
  const pv = [new Preview(assets), new Preview(assets, true)] as const;
  pv.forEach((p, i) => { p.set(r.mages[i as 0 | 1]); p.hold = i === r.winner ? 'victory' : 'death'; });
  const say = h('p', { class: 'status', role: 'status' }), again = btn('Revanche', 'rematch', on.again, 'primary big');
  const col = (i: 0 | 1): HTMLElement => h('div', { class: `fighter ${i === r.winner ? 'won' : 'lost'}` }, pv[i].el, h('strong', {}, r.names[i]), h('span', {}, MAGES[r.mages[i]].name), h('dl', {}, h('dt', {}, 'Dano'), h('dd', {}, String(Math.round(r.damage[i]))), h('dt', {}, 'Magias'), h('dd', {}, String(r.casts[i]))));
  const el = h('section', { class: `screen center shade result ${r.good ? 'good' : 'bad'}` }, h('div', { class: 'panel' }, h('h1', {}, r.title), h('p', {}, r.sub), h('div', { class: 'versus' }, col(0), h('div', { class: 'score' }, `${r.score[0]} · ${r.score[1]}`), col(1)), again, h('div', { class: 'pair' }, btn('Trocar mago', 'change', on.change), btn('Menu', 'menu', on.menu)), say));
  return { el, tick: (dt) => pv.forEach((p) => p.update(dt)), status: (t, w) => { say.textContent = t; again.disabled = w; } };
}
