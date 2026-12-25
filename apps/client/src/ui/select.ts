import type { MapChoice } from '@bm/protocol';
import { MAGES, MAGE_IDS, MAPS, MAP_IDS, type MageId } from '@bm/sim';
import { sfx } from '../audio/sfx.ts';
import { SOLO_LABELS } from '../input/controls.ts';
import type { Assets } from '../render/assets.ts';
import { clear, h } from './dom.ts';
import { Preview, abilityIcon, bust } from './portrait.ts';

export interface Seat { name: string; mage: MageId; ready: boolean; note?: string }
export interface SelectState {
  seats: [Seat, Seat | null];
  /** Lugares que quem está nesta tela pode mexer. */ mine: (0 | 1)[];
  map: MapChoice; canMap: boolean;
  action: string; actionOff?: boolean;
}
export interface SelectHandlers { mage(seat: 0 | 1, id: MageId): void; map(id: MapChoice): void; action(): void; back(): void }

/** Escolha de mago e mapa. Serve para sala online, treino e dois no teclado. */
export class SelectScreen {
  readonly el: HTMLElement;
  private readonly previews: [Preview, Preview];
  private readonly plates: [HTMLElement, HTMLElement];
  private readonly cards = new Map<MageId, HTMLElement>();
  private readonly maps = new Map<MapChoice, HTMLElement>();
  private readonly info = h('div', { class: 'info' });
  private readonly go: HTMLButtonElement;
  private readonly tabs = h('div', { class: 'tabs' });
  private readonly assets: Assets;
  private seat: 0 | 1 | null = null;
  private shown: MageId | null = null;
  private state!: SelectState;

  constructor(assets: Assets, title: string, extra: HTMLElement | null, on: SelectHandlers) {
    this.assets = assets;
    this.previews = [new Preview(assets), new Preview(assets, true)];
    this.plates = [h('div', { class: 'plate' }), h('div', { class: 'plate' })];
    this.go = h('button', { class: 'btn primary big', 'data-testid': 'action', onclick: () => { sfx('ui'); on.action(); } });
    const grid = h('div', { class: 'mages', role: 'group', 'aria-label': 'Magos' }, ...MAGE_IDS.map((id) => {
      const b = h('button', { class: 'card', 'data-mage': id, 'aria-label': MAGES[id].name, onclick: () => { if (this.seat !== null) { sfx('ui'); on.mage(this.seat, id); } }, onpointerenter: () => this.describe(id), onpointerleave: () => this.describe(null) }, bust(assets, id), h('span', {}, MAGES[id].name));
      b.style.setProperty('--c', MAGES[id].color); this.cards.set(id, b);
      return b;
    }));
    const maps = h('div', { class: 'maps', role: 'group', 'aria-label': 'Mapas' }, ...([...MAP_IDS, 'sorteio'] as MapChoice[]).map((id) => {
      const c = h('canvas', { width: '96', height: '60', 'aria-hidden': 'true' });
      this.thumb(c, id);
      const b = h('button', { class: 'map', 'data-map': id, title: id === 'sorteio' ? 'Um dos quatro, na sorte' : MAPS[id].desc, onclick: () => { sfx('ui'); on.map(id); } }, c, h('span', {}, id === 'sorteio' ? 'Sorteio' : MAPS[id].name));
      this.maps.set(id, b);
      return b;
    }));
    this.el = h('section', { class: 'screen select' },
      h('header', {}, h('button', { class: 'btn', onclick: () => on.back() }, '← Voltar'), h('h1', {}, title), extra ?? h('span')),
      h('div', { class: 'stage left' }, this.previews[0].el, this.plates[0]),
      h('div', { class: 'middle' }, this.tabs, grid, this.info),
      h('div', { class: 'stage right' }, this.previews[1].el, this.plates[1]),
      h('footer', {}, maps, this.go));
  }

  private thumb(c: HTMLCanvasElement, id: MapChoice): void {
    const g = c.getContext('2d')!;
    if (id !== 'sorteio') {
      g.fillStyle = id === 'vulcao' ? '#dd4a14' : '#3580bd'; g.fillRect(0, 0, 96, 60);
      g.drawImage(this.assets.ground[id], 230, 180, 690, 431, 0, 0, 96, 60);
      return;
    }
    MAP_IDS.forEach((m, i) => { g.fillStyle = m === 'vulcao' ? '#dd4a14' : '#3580bd'; g.fillRect(i * 24, 0, 24, 60); g.drawImage(this.assets.ground[m], 400, 200, 170, 425, i * 24, 0, 24, 60); });
    g.font = '30px BattleMages'; g.textAlign = 'center'; g.fillStyle = '#140b12'; g.fillText('?', 50, 42); g.fillStyle = '#fff2c0'; g.fillText('?', 48, 40);
  }

  update(s: SelectState): void {
    this.state = s;
    if (this.seat === null || !s.mine.includes(this.seat)) this.seat = s.mine[0] ?? null;
    s.seats.forEach((seat, i) => {
      this.previews[i as 0 | 1].set(seat?.mage ?? null);
      const p = this.plates[i as 0 | 1]; clear(p);
      p.append(h('strong', {}, seat?.name ?? 'Esperando rival…'), h('span', {}, seat ? MAGES[seat.mage].name : 'mande o código ou o link'), h('em', { class: seat?.ready ? 'ok' : '' }, seat ? (seat.note ?? (seat.ready ? 'PRONTO' : 'escolhendo')) : ''));
    });
    for (const [id, el] of this.cards) { el.classList.toggle('p1', s.seats[0].mage === id); el.classList.toggle('p2', s.seats[1]?.mage === id); el.setAttribute('aria-pressed', String(this.seat !== null && s.seats[this.seat]?.mage === id)); }
    for (const [id, el] of this.maps) { el.classList.toggle('on', s.map === id); el.toggleAttribute('disabled', !s.canMap); el.setAttribute('aria-pressed', String(s.map === id)); }
    this.go.textContent = s.action; this.go.disabled = !!s.actionOff;
    clear(this.tabs);
    if (s.mine.length > 1) for (const i of s.mine) this.tabs.append(h('button', { class: `btn ${this.seat === i ? 'on' : ''}`, 'data-seat': String(i), onclick: () => { this.seat = i; sfx('ui'); this.update(this.state); } }, `Escolher ${s.seats[i]!.name}`));
    this.describe(null);
  }

  private describe(id: MageId | null): void {
    const mage = id ?? (this.seat === null ? null : this.state?.seats[this.seat]?.mage) ?? 'necromante';
    if (mage === this.shown) return;
    this.shown = mage;
    const def = MAGES[mage], row = MAGE_IDS.indexOf(mage);
    clear(this.info);
    this.info.style.setProperty('--c', def.magic);
    this.info.append(h('h2', {}, def.name, h('small', {}, def.title)), h('p', { class: 'lore' }, def.lore),
      h('ul', {}, ...def.abilities.map((a, i) => h('li', {}, abilityIcon(this.assets, row, i), h('div', {}, h('b', {}, a.name, h('kbd', {}, SOLO_LABELS[i]!)), h('span', {}, a.desc))))));
  }

  tick(dt: number): void { this.previews.forEach((p) => p.update(dt)); }
}
