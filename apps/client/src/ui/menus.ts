import { CODE_LENGTH, MAX_NAME, cleanCode, isCode } from '@bm/protocol';
import { MAGES, MAGE_IDS, type MageId } from '@bm/sim';
import { sfx } from '../audio/sfx.ts';
import { applyVolume } from '../audio/synth.ts';
import type { Assets } from '../render/assets.ts';
import { showButtons, appleHint, canFill, canInstall, fill, installApp, unfill } from '../phone.ts';
import { hasTouch } from '../input/touch.ts';
import { calm, saveSettings, settings } from '../settings.ts';
import { h } from './dom.ts';
import { Portrait } from './portrait.ts';
import { sigil } from './sigil.ts';

/** Atalhos de tela que dependem do controle ligado. */
export interface PadLinks { open(): void }
export interface MenuHandlers { story(): void; quick(): void; create(): void; join(code: string): void; training(): void; duo(): void; options(): void; color(c: string): void }
export interface Ticking { el: HTMLElement; tick(dt: number): void }
const btn = (label: string, id: string, on: () => void, cls = 'link'): HTMLButtonElement => h('button', { class: cls, 'data-testid': id, onclick: () => { sfx('ui'); on(); } }, label);

export function mainMenu(assets: Assets, on: MenuHandlers, message: string | null): Ticking {
  const name = h('input', { id: 'nome', maxlength: String(MAX_NAME), value: settings.name, placeholder: 'Seu nome', 'aria-label': 'Seu nome', autocomplete: 'off', spellcheck: 'false', oninput: (e) => saveSettings({ name: (e.target as HTMLInputElement).value }) });
  const code = h('input', { id: 'codigo', maxlength: String(CODE_LENGTH), placeholder: 'Código', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Código da sala', oninput: () => { code.value = cleanCode(code.value); join.disabled = !isCode(code.value); } });
  const join = h('button', { class: 'link', type: 'submit', 'data-testid': 'join', disabled: true }, 'Entrar');
  // Quem voltou de uma sala com problema já encontra o campo do código aberto.
  const friend = h('div', { class: 'friend', hidden: !message }, btn('Criar sala', 'create', on.create), h('form', { onsubmit: (e) => { e.preventDefault(); if (isCode(code.value)) on.join(code.value); } }, code, join));
  const open = btn('Jogar com amigo', 'friend', () => { friend.hidden = !friend.hidden; open.setAttribute('aria-expanded', String(!friend.hidden)); });
  open.setAttribute('aria-expanded', String(!friend.hidden));

  // Um mago por vez sai do círculo.
  const portrait = new Portrait(assets), circle = h('div', { class: 'summon' }, portrait.el);
  circle.prepend(sigil());
  let i = Math.floor(Math.random() * MAGE_IDS.length), wait = 0;
  const call = (): void => { const id = MAGE_IDS[i++ % MAGE_IDS.length]!; portrait.set(id); portrait.play('select'); circle.style.setProperty('--c', MAGES[id].color); on.color(MAGES[id].color); wait = 7; };
  const el = h('section', { class: 'screen menu' }, circle,
    h('div', { class: 'column' },
      h('h1', { 'aria-label': 'BattleMages' }, h('span', {}, 'Battle'), h('span', {}, 'Mages')),
      message ? h('p', { class: 'warn', role: 'alert' }, message) : null,
      btn('Partida rápida', 'quick', on.quick, 'main'), btn('História', 'story', on.story), open, friend,
      btn('Treinar', 'training', on.training), btn('Dois jogadores aqui', 'duo', on.duo)),
    h('footer', {}, name, hasTouch() && canFill() ? btn('Tela cheia', 'fill', fill, 'link encher') : null, btn('Ajustes', 'options', on.options)));
  return { el, tick: (dt) => { if ((wait -= dt) <= 0 && (!calm() || !portrait.mage)) call(); portrait.tick(dt); } };
}

export function waiting(text: string, cancel: () => void): HTMLElement {
  const el = h('section', { class: 'screen center waiting' }, h('p', { role: 'status' }, text), h('button', { class: 'link', 'data-testid': 'cancel', 'data-back': '', onclick: cancel }, 'Cancelar'));
  el.prepend(sigil());
  return el;
}

export function options(back: () => void, leave: (() => void) | null, pad: PadLinks, measures: HTMLElement, more: HTMLElement | null = null): HTMLElement {
  const slider = (label: string, key: 'sound' | 'music' | 'touch', min = '0'): HTMLElement => h('label', {}, h('span', {}, label), h('input', { type: 'range', min, max: '100', value: String(settings[key] * 100), oninput: (e) => { saveSettings({ [key]: Number((e.target as HTMLInputElement).value) / 100 }); applyVolume(); showButtons(); }, onchange: () => sfx('rune') }));
  const check = (label: string, key: 'muted' | 'shake' | 'assist' | 'rumble' | 'meter'): HTMLElement => h('label', {}, h('span', {}, label), h('input', { type: 'checkbox', checked: settings[key], onchange: (e) => { saveSettings({ [key]: (e.target as HTMLInputElement).checked }); applyVolume(); measures.hidden = !settings.meter; } }));
  const touch = hasTouch(), full = touch && canFill() ? h('label', {}, h('span', {}, 'Tela cheia'), h('input', { type: 'checkbox', 'data-testid': 'full', checked: settings.full, onchange: (e) => { const on = (e.target as HTMLInputElement).checked; saveSettings({ full: on }); if (on) fill(); else unfill(); } })) : null;
  const row = (a: string, ...b: string[]): HTMLElement => h('tr', {}, h('th', {}, a), ...b.map((x) => h('td', {}, x)));
  const keys = h('table', { hidden: true }, h('thead', {}, row('', 'Mouse', 'Só teclado', 'Jogador 2', 'Controle')), h('tbody', {}, row('Andar', 'WASD', 'WASD ou setas', 'Setas', 'Analógico esquerdo'), row('Atacar', 'Clique', 'F', 'K', 'R2 ou R1'), row('Habilidade 1', 'Q', 'G', 'J', 'L1 ou quadrado'), row('Habilidade 2', 'E', 'H', 'L', 'L2 ou bola'), row('Mobilidade', 'Espaço', 'Espaço', 'M', 'Xis'), row('Suprema', 'R', 'T', 'I', 'Triângulo'), row('Trocar de mago (história)', 'Tab ou X', 'Tab ou X', '', 'Select ou R3')));
  const show = btn('Ver controles', 'controls', () => { keys.hidden = !keys.hidden; show.textContent = keys.hidden ? 'Ver controles' : 'Esconder controles'; });
  const close = btn(leave ? 'Continuar' : 'Voltar', 'back', back, 'main'); close.dataset['back'] = '';
  return h('section', { class: 'screen center shade options' },
    h('h1', {}, leave ? 'Pausa' : 'Ajustes'),
    h('div', { class: 'settings' }, slider('Efeitos', 'sound'), slider('Música', 'music'), touch ? slider('Botões na tela', 'touch', '15') : null, check(touch ? 'Mudo' : 'Mudo (N)', 'muted'), check('Tremor de tela', 'shake'), check(touch ? 'Ajuda de mira' : 'Ajuda de mira no controle', 'assist'), check(touch ? 'Vibração' : 'Vibração do controle', 'rumble'), check('Medidor de desempenho', 'meter'), full),
    measures,
    !leave && canInstall() ? btn('Instalar no celular', 'install', installApp) : null, !leave && appleHint() ? h('p', { class: 'small' }, 'Para jogar em tela cheia no iPhone: Compartilhar, Adicionar à Tela de Início.') : null,
    leave ? more : null, btn('Testar e configurar controle', 'pads', pad.open), keys, show, leave ? null : more, close, leave ? btn('Abandonar partida', 'leave', leave) : null);
}

export interface ResultInfo { title: string; sub: string; winner: 0 | 1; mages: [MageId, MageId]; names: [string, string]; score: [number, number]; damage: [number, number]; casts: [number, number]; good: boolean }
export interface ResultScreen extends Ticking { status(text: string, waiting: boolean): void }
export function result(assets: Assets, r: ResultInfo, on: { again(): void; change(): void; menu(): void }): ResultScreen {
  const win = new Portrait(assets), say = h('p', { class: 'hint', role: 'status' }), again = btn('Revanche', 'rematch', on.again, 'main');
  win.set(r.mages[r.winner]); win.play('select', 'victory');
  const col = (i: 0 | 1): HTMLElement => h('div', { class: `line s${i} ${i === r.winner ? 'won' : ''}` }, h('strong', {}, r.names[i]), h('b', {}, String(r.score[i])), h('span', {}, `${Math.round(r.damage[i])} de dano · ${r.casts[i]} magias`));
  const hero = h('div', { class: 'summon' }, win.el);
  hero.prepend(sigil()); hero.style.setProperty('--c', MAGES[r.mages[r.winner]].color);
  const el = h('section', { class: `screen result ${r.good ? 'good' : 'bad'}` }, hero,
    h('div', { class: 'column' }, h('h1', {}, r.title), h('p', { class: 'sub' }, r.sub), h('div', { class: 'score' }, col(0), col(1)), again, say, h('div', { class: 'row' }, btn('Trocar mago', 'change', on.change), btn('Menu', 'menu', on.menu))));
  return { el, tick: (dt) => win.tick(dt), status: (t, w) => { say.textContent = t; again.disabled = w; } };
}
