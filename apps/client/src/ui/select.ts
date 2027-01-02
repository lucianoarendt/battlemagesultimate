import type { MapChoice } from '@bm/protocol';
import { myMaps } from '../story/progress.ts';
import { MAGES, MAGE_IDS, MAPS, type MAP_IDS, DRAWN_MAPS, type MageId } from '@bm/sim';
import { enterSound, sfx } from '../audio/sfx.ts';
import { SOLO_LABELS } from '../input/controls.ts';
import type { Seat as Place } from '../input/seats.ts';
import type { Assets } from '../render/assets.ts';
import { Cue } from './cue.ts';
import { clear, h } from './dom.ts';
import { Portrait, abilityIcon, bust } from './portrait.ts';
import { sigil } from './sigil.ts';

export interface Seat { name: string; mage: MageId; ready: boolean; note?: string }
export interface SelectState {
  seats: [Seat | null, Seat | null];
  /** Lugares que quem está nesta tela pode mexer. */ mine: (0 | 1)[];
  map: MapChoice; canMap: boolean;
  action: string; hint: string;
  /** Por que um mago ainda não pode ser escolhido naquele lugar; nulo quando pode. */ lock?: (seat: 0 | 1, id: MageId) => string | null;
  /** Modo de dois: cada jogador tem o seu cursor na fileira e confirma sozinho. */ duo?: { cursors: [MageId, MageId]; ready: [boolean, boolean]; help: [Node[], Node[]] };
}
export interface SelectHandlers { mage(seat: 0 | 1, id: MageId): void; map(id: MapChoice): void; action(): void; back(): void }

/** Ao abrir a tela, em que segundo cada lado entra: um depois do outro, para dar para ver e ouvir os dois. */
const OPENING = [0.05, 0.6] as const;

/** Um lado do duelo: o mago em tamanho de cartaz, com o nome embaixo. */
class Side {
  readonly el: HTMLButtonElement;
  readonly portrait: Portrait;
  private readonly name = h('strong');
  private readonly who = h('span');
  private readonly note = h('em');
  readonly help = h('p', { class: 'help' });
  private readonly cue: Cue;
  private readonly i: 0 | 1;
  private readonly assets: Assets;
  constructor(assets: Assets, i: 0 | 1, onPick: () => void) {
    this.i = i; this.assets = assets; this.cue = new Cue(OPENING[i]); this.portrait = new Portrait(assets, i === 1);
    this.el = h('button', { 'data-side': '', class: `duelist s${i}`, 'data-seat': String(i), onclick: onPick }, h('i', { class: 'light' }), this.portrait.el, h('div', { class: 'tag' }, this.name, h('div', {}, this.who, this.note), this.help));
    this.el.prepend(sigil());
  }
  /** Animação e som do mago escolhido. Escolher outro no meio corta a anterior. */
  flash(mage: MageId): void {
    this.cue.pick(mage); this.portrait.set(mage); this.portrait.enter(); this.assets.mage(mage); this.assets.giant(mage); // já adianta a folha da arena
    this.el.style.setProperty('--c', MAGES[mage].color);
    enterSound(mage, this.i === 0 ? -1 : 1);
    this.el.classList.remove('burst'); void this.el.offsetWidth; this.el.classList.add('burst');
    this.el.dataset['entries'] = String(Number(this.el.dataset['entries'] ?? 0) + 1); // para os testes contarem
  }
  private seated: MageId | null = null;
  tick(dt: number): void { if (this.cue.tick(dt) && this.seated) this.flash(this.seated); this.portrait.tick(dt); }
  update(seat: Seat | null, mine: boolean, active: boolean, choosable: boolean): void {
    this.seated = seat?.mage ?? null;
    if (this.cue.update(this.seated, !!seat?.ready && !choosable, this.portrait.arriving)) this.flash(this.seated!);
    this.portrait.set(this.cue.waiting ? null : this.seated);
    if (seat) this.el.style.setProperty('--c', MAGES[seat.mage].color);
    this.name.textContent = seat ? MAGES[seat.mage].name : '';
    this.who.textContent = seat?.name ?? 'Esperando rival…';
    this.note.textContent = seat?.note ?? (seat?.ready && !choosable ? 'Pronto' : '');
    this.el.classList.toggle('empty', !seat); this.el.classList.toggle('active', active); this.el.classList.toggle('sealed', !!seat?.ready && !choosable);
    this.el.disabled = !mine || !choosable;
    this.el.setAttribute('aria-pressed', String(active));
    this.el.setAttribute('aria-label', seat ? `${seat.name}: ${MAGES[seat.mage].name}` : 'Esperando rival');
  }
}

/** Escolha de mago e arena. Serve para sala online, treino e dois no teclado. */
export class SelectScreen {
  readonly el: HTMLElement;
  private readonly sides: [Side, Side];
  private readonly cards = new Map<MageId, HTMLElement>();
  private readonly maps = new Map<MapChoice, HTMLElement>();
  private readonly arena = h('canvas', { width: '232', height: '130', 'aria-hidden': 'true' });
  private readonly arenaName = h('b');
  private readonly hint = h('p', { class: 'hint', role: 'status' });
  private readonly go: HTMLButtonElement;
  /** Teclas ou botões ao lado de cada magia. */
  private labels: () => (string | Node)[] = () => [...SOLO_LABELS];
  private readonly spells = h('aside', { class: 'spells', hidden: true });
  private readonly more: HTMLButtonElement;
  private readonly assets: Assets;
  private seat: 0 | 1 | null = null;
  private state!: SelectState;
  /** As cores dos dois lados mudaram. */
  onColors: (left: string, right: string) => void = () => undefined;

  constructor(assets: Assets, extra: HTMLElement | null, on: SelectHandlers) {
    this.assets = assets;
    const focus = (i: 0 | 1) => (): void => { if (this.state.mine.length > 1) { this.seat = i; sfx('ui'); this.update(this.state); } };
    this.sides = [new Side(assets, 0, focus(0)), new Side(assets, 1, focus(1))];
    this.go = h('button', { class: 'main', 'data-testid': 'action', onclick: () => { sfx('seal'); on.action(); } });
    this.more = h('button', { class: 'link', 'data-testid': 'spells', 'aria-expanded': 'false', onclick: () => { sfx('ui'); this.toggleSpells(); } }, 'Ver magias');
    const grid = h('div', { class: 'mages', role: 'group', 'aria-label': 'Magos' }, ...MAGE_IDS.map((id) => {
      const b = h('button', { class: 'arch', 'data-mage': id, 'aria-label': MAGES[id].name, onclick: () => {
        if (this.seat === null || this.state.lock?.(this.seat, id)) return;
        this.sides[this.seat].flash(id); on.mage(this.seat, id);
      } }, h('div', { class: 'window' }, bust(assets, id)), h('span', {}, MAGES[id].name), h('em', { class: 'preso' }), h('i', { class: 'token t0' }, '1'), h('i', { class: 'token t1' }, '2'));
      b.style.setProperty('--c', MAGES[id].color); this.cards.set(id, b);
      return b;
    }));
    const maps = h('div', { class: 'maps', role: 'group', 'aria-label': 'Arenas' }, ...([...myMaps(), 'sorteio'] as MapChoice[]).map((id) => {
      const c = h('canvas', { width: '58', height: '34', 'aria-hidden': 'true' }), name = id === 'sorteio' ? 'Sorteio' : MAPS[id].name;
      this.thumb(c, id);
      const b = h('button', { 'data-map': id, 'aria-label': name, title: name, onclick: () => { sfx('ui'); on.map(id); } }, c);
      this.maps.set(id, b);
      return b;
    }));
    this.el = h('section', { class: 'screen select' },
      this.sides[0].el, this.sides[1].el,
      h('button', { class: 'link back', 'data-back': '', onclick: () => on.back() }, '‹ Voltar'),
      h('div', { class: 'altar' }, extra, h('div', { class: 'arena' }, this.arena, this.arenaName), maps, this.go, this.hint, this.more),
      grid, this.spells);
  }

  private thumb(c: HTMLCanvasElement, id: MapChoice): void {
    const g = c.getContext('2d')!, { width: w, height: hh } = c, strip = (m: (typeof MAP_IDS)[number], x: number, sx: number, sw: number, dw: number): void => { g.fillStyle = m === 'vulcao' ? '#dd4a14' : '#3580bd'; g.fillRect(x, 0, dw, hh); g.drawImage(this.assets.ground[m], sx, 190, sw, (sw * hh) / dw, x, 0, dw, hh); };
    if (id !== 'sorteio') { strip(id, 0, 230, 690, w); return; }
    DRAWN_MAPS.forEach((m, i) => strip(m, (i * w) / 4, 400, 170, w / 4));
    g.fillStyle = '#07060daa'; g.fillRect(0, 0, w, hh); g.font = `${Math.round(hh * 0.8)}px Runa`; g.textAlign = 'center'; g.fillStyle = '#ece7fb'; g.fillText('?', w / 2, hh * 0.78);
  }

  update(s: SelectState): void {
    const newMap = this.state?.map !== s.map;
    this.state = s;
    if (this.seat === null || !s.mine.includes(this.seat)) this.seat = s.mine[0] ?? null;
    this.sides.forEach((side, i) => { side.update(s.seats[i as Place], s.mine.includes(i as Place), this.seat === i && !s.duo, s.duo ? !s.duo.ready[i as Place] : s.mine.length > 1); side.help.replaceChildren(...(s.duo?.help[i as Place] ?? [])); });
    for (const [id, el] of this.cards) { const why = this.seat === null ? null : s.lock?.(this.seat, id) ?? null; el.classList.toggle('trancado', !!why); el.querySelector('.preso')!.textContent = why ?? ''; el.setAttribute('aria-label', why ? `${MAGES[id].name}: ${why}` : MAGES[id].name); el.classList.toggle('c0', s.duo?.cursors[0] === id && !s.duo.ready[0]); el.classList.toggle('c1', s.duo?.cursors[1] === id && !s.duo.ready[1]); el.classList.toggle('p0', s.seats[0]?.mage === id); el.classList.toggle('p1', s.seats[1]?.mage === id); el.setAttribute('aria-pressed', String(this.seat !== null && s.seats[this.seat]?.mage === id)); el.classList.toggle('locked', this.seat === null); }
    for (const [id, el] of this.maps) { el.classList.toggle('on', s.map === id); el.toggleAttribute('disabled', !s.canMap); el.setAttribute('aria-pressed', String(s.map === id)); }
    if (newMap) { this.thumb(this.arena, s.map); this.arenaName.textContent = s.map === 'sorteio' ? 'Sorteio' : MAPS[s.map].name; }
    this.go.textContent = s.action; this.hint.textContent = s.hint;
    if (!this.spells.hidden) this.fillSpells();
    this.onColors(s.seats[0] ? MAGES[s.seats[0].mage].color : '#40386a', s.seats[1] ? MAGES[s.seats[1].mage].color : '#40386a');
  }

  /** Confirmação pelo cursor de um jogador: o mago dele entra em cena. */
  flash(seat: Place, id: MageId): void { this.sides[seat].flash(id); }
  setLabels(f: () => (string | Node)[]): void { this.labels = f; if (!this.spells.hidden) this.fillSpells(); }

  /** As magias só aparecem para quem pede. */
  private toggleSpells(): void {
    this.spells.hidden = !this.spells.hidden;
    this.more.setAttribute('aria-expanded', String(!this.spells.hidden));
    if (!this.spells.hidden) this.fillSpells();
  }
  private fillSpells(): void {
    const id = this.state.seats[this.seat ?? 0]?.mage ?? 'necromante', def = MAGES[id], row = MAGE_IDS.indexOf(id), labels = this.labels();
    clear(this.spells); this.spells.style.setProperty('--c', def.magic);
    this.spells.append(h('h2', {}, def.title), ...def.abilities.map((a, i) => h('div', {}, abilityIcon(this.assets, row, i), h('p', {}, h('b', {}, a.name), a.desc), h('kbd', {}, labels[i] ?? ''))), h('button', { class: 'link', 'data-testid': 'close', onclick: () => { sfx('ui'); this.toggleSpells(); this.more.focus(); } }, 'Fechar'));
  }

  tick(dt: number): void { for (const s of this.sides) s.tick(dt); }
}
