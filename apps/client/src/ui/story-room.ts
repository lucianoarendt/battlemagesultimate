import type { LobbyPlayer, PlanView } from '@bm/protocol';
import { CHAPTERS, DUNGEONS, type DungeonDef, type DungeonId, MAGES, type MageId } from '@bm/sim';
import { sfx } from '../audio/sfx.ts';
import type { Assets } from '../render/assets.ts';
import type { Progress } from '../story/progress.ts';
import { chapterOpen } from './chapter-map.ts';
import { h } from './dom.ts';
import { bust, wispBust } from './portrait.ts';
import { sigil } from './sigil.ts';
import { ELAS } from './story-hud.ts';

export interface StoryRoomHandlers { /** O anfitrião escolheu o capítulo, e se continua da fogueira. */ plan(d: DungeonId, fire: boolean): void; begin(): void; copy(done: () => void): void; back(): void }
type Players = readonly [LobbyPlayer | null, LobbyPlayer | null];
const the = (id: MageId): string => `${ELAS.has(id) ? 'a' : 'o'} ${MAGES[id].name}`;

/** A sala de quem vai jogar a história em dupla: o link, quem já chegou e o capítulo. */
export class StoryRoom {
  readonly el: HTMLElement;
  private readonly title = h('h1'); private readonly role = h('p', { class: 'sub' }); private readonly hint = h('p', { class: 'hint', role: 'status' });
  private readonly seats = [h('div', { class: 'vaga-dupla' }), h('div', { class: 'vaga-dupla' })] as const;
  private readonly chapters = h('div', { class: 'levels', role: 'group', 'aria-label': 'Capítulo' }); private readonly from = h('div', { class: 'levels', role: 'group', 'aria-label': 'De onde começar' });
  private readonly go: HTMLButtonElement;
  private drawn = '';
  constructor(private readonly assets: Assets, code: string, private readonly get: () => Progress, private readonly on: StoryRoomHandlers) {
    this.go = h('button', { class: 'main', 'data-testid': 'room-begin', onclick: () => { sfx('seal'); on.begin(); } });
    const copy = h('button', { class: 'link', 'data-testid': 'copy-link', onclick: () => { sfx('ui'); on.copy(() => { copy.textContent = 'Copiado!'; setTimeout(() => { copy.textContent = 'Copiar link'; }, 1500); }); } }, 'Copiar link');
    this.el = h('section', { class: 'screen center sala-historia' }, h('button', { class: 'link back', 'data-back': '', onclick: () => { sfx('ui'); on.back(); } }, '‹ Sair da sala'),
      h('p', { class: 'num' }, 'História em dupla'), this.title, h('div', { class: 'dupla-lugares' }, ...this.seats), h('div', { class: 'room' }, h('output', { 'data-testid': 'code' }, code), copy), this.chapters, this.from, this.role, this.go, this.hint);
    this.el.prepend(sigil());
  }
  update(plan: PlanView, players: Players, slot: 0 | 1): void {
    const key = JSON.stringify([plan, players, slot]); if (key === this.drawn) return; this.drawn = key;
    const p = this.get(), d: DungeonDef = DUNGEONS[plan.dungeon], host = slot === 0, mate = players[host ? 1 : 0], second = d.escort ?? null, focus = document.activeElement instanceof HTMLElement ? document.activeElement.dataset['pick'] : undefined;
    this.title.textContent = CHAPTERS.find((c) => c.n === d.chapter)!.name;
    ([d.hero, second] as const).forEach((kind, i) => { // sem um segundo mago no começo, quem entra é a Vela
      const who = players[i], el = this.seats[i]!; el.classList.toggle('vazia', !who?.online); el.style.setProperty('--c', kind ? MAGES[kind].color : '#6fb7ff');
      el.replaceChildren(kind ? bust(this.assets, kind) : wispBust(this.assets), h('strong', {}, who ? who.name : 'Esperando…'), h('span', {}, who && !who.online ? 'caiu' : kind ? MAGES[kind].name : 'Vela'));
    });
    const pick = (id: string, label: string, on: boolean, run: () => void): HTMLElement => h('button', { class: on ? 'on' : '', 'data-pick': id, 'aria-pressed': String(on), onclick: () => { sfx('ui'); run(); } }, label);
    const saved = p.run?.dungeon === plan.dungeon, open = CHAPTERS.filter((c) => c.dungeon && chapterOpen(p, c));
    this.chapters.hidden = !host || open.length < 2; this.chapters.replaceChildren(...open.map((c) => pick(`cap${c.n}`, String(c.n), c.dungeon === plan.dungeon, () => this.on.plan(c.dungeon!, p.run?.dungeon === c.dungeon))));
    this.chapters.prepend(h('span', {}, 'Capítulo'));
    this.from.hidden = !host || !saved; this.from.replaceChildren(pick('fogueira', 'Da fogueira', plan.fire, () => this.on.plan(plan.dungeon, true)), pick('comeco', 'Do começo', !plan.fire, () => this.on.plan(plan.dungeon, false)));
    this.role.textContent = d.escort ? `Quem entra joga com ${the(d.escort)} e, depois do resgate, com ${the(d.ally!)}.` : `Quem entra é a Vela, a alma que velou o Necromante por mil anos. Ela ajuda só um pouco${d.ally ? `, e depois do resgate quem entrou joga com ${the(d.ally)}` : ''}.`;
    this.go.hidden = !host; this.go.textContent = mate?.online ? 'Começar' : 'Começar sem esperar';
    this.hint.textContent = !host ? (mate ? `${mate.name} escolhe o capítulo e começa.` : 'O dono da sala saiu.') : !mate ? 'Mande o link para um amigo. Ele pode entrar até no meio do capítulo.' : !mate.online ? `${mate.name} caiu.` : mate.ready ? `${mate.name} está na sala.` : `${mate.name} ainda está vendo o fim do capítulo.`;
    if (focus) this.el.querySelector<HTMLElement>(`[data-pick=${focus}]`)?.focus();
  }
}
