import { CHAPTERS, type Chapter, type DungeonId, MAGES, type MageId } from '@bm/sim';
import { sfx } from '../audio/sfx.ts';
import type { Assets } from '../render/assets.ts';
import { type Progress, affordable, fromCode, shelfOpen, toCode } from '../story/progress.ts';
import { Backdrop } from './backdrop.ts';
import { CaptiveView } from './captive-view.ts';
import { h } from './dom.ts';
import { KEEPERS } from './estante.ts';
import type { Ticking } from './menus.ts';
import { focusMain } from './nav.ts';
import { Portrait, bust } from './portrait.ts';

export interface MapHandlers { play(dungeon: DungeonId, fresh: boolean): void; /** Abrir uma sala para jogar este capítulo com um amigo. */ online(dungeon: DungeonId): void; /** Rever as cenas do capítulo. */ scenes(dungeon: DungeonId): void; /** Entrar na biblioteca. */ hall(): void; replay(): void; back(): void; save(p: Partial<Progress>): void }
/** O Santuário ocupa o começo da trilha, antes do capítulo 1. */
export const HALL_STOP = 0;
const SOUL = '#6fb7ff', GRASS = '#7fae5a';
const openKey = (n: number): string => `mapa:${n}`;
const btn = (label: string, id: string, on: () => void, cls = 'link'): HTMLButtonElement => h('button', { class: cls, 'data-testid': id, onclick: () => { sfx('ui'); on(); } }, label);

/** Dá para jogar este capítulo? */
export const chapterOpen = (p: Progress, c: Chapter): boolean => !!c.dungeon && (c.n === 1 || p.done.includes(c.n - 1) || p.done.includes(c.n));

/** O mapa da história. O lugar escolhido toma a tela: o cenário dele atrás, o mago dele à direita, o nome e o que dá para fazer à esquerda. */
export class ChapterMap implements Ticking {
  readonly el: HTMLElement;
  private readonly assets: Assets; private readonly get: () => Progress; private readonly on: MapHandlers;
  private readonly back: Backdrop; private readonly hero: Portrait; private readonly captive: CaptiveView;
  private readonly stage: HTMLElement; private readonly words = h('div', { class: 'dizeres' });
  /** Os botões são sempre os mesmos: o que muda é o que dizem e fazem. Assim o foco não se perde quando a escolha muda. */
  private readonly main = h('button', { class: 'main', onclick: () => { this.go(); } });
  private readonly anew = btn('Recomeçar o capítulo', 'story-new', () => this.on.play(this.dungeon, true));
  private readonly friend = btn('Jogar em dupla online', 'story-online', () => this.on.online(this.dungeon));
  private readonly scenes = btn('Rever as cenas', 'story-scenes', () => this.on.scenes(this.dungeon));
  private readonly stops = new Map<number, HTMLButtonElement>();
  private at = -1; private settle = 0;

  constructor(assets: Assets, get: () => Progress, on: MapHandlers, at?: number) {
    this.assets = assets; this.get = get; this.on = on; this.back = new Backdrop(assets); this.hero = new Portrait(assets, true); this.captive = new CaptiveView(assets);
    const p = get(), next = CHAPTERS.find((c) => p.run && c.dungeon === p.run.dungeon) ?? CHAPTERS.find((c) => chapterOpen(p, c) && !p.done.includes(c.n)) ?? CHAPTERS.findLast((c) => p.done.includes(c.n)) ?? CHAPTERS[0]!;
    this.stage = h('div', { class: 'heroi' }, this.hero.el);
    const trail = h('div', { class: 'trilha', 'data-grupo': '', role: 'group', 'aria-label': 'Santuário e capítulos' }, this.hallStop(p), ...CHAPTERS.map((c) => this.chapterStop(p, c, c === next)));
    trail.style.setProperty('--feito', String(Math.min(1, (Math.max(0, ...p.done) + 0.5) / CHAPTERS.length)));
    this.el = h('section', { class: 'screen mapa' }, this.back.el, this.captive.el, this.stage, h('button', { class: 'link back', 'data-back': '', onclick: () => { sfx('ui'); on.back(); } }, '‹ Voltar'), h('div', { class: 'capa' }, this.words, h('div', { class: 'ir' }, h('div', { class: 'jogar' }, this.main, this.friend), h('div', { class: 'mais' }, this.anew, this.scenes, btn('Levar o progresso', 'carry', () => this.carry())))), trail);
    this.pick(at ?? next.n);
  }
  tick(dt: number): void { this.back.tick(dt); this.hero.tick(dt); this.captive.tick(dt); if (this.settle > 0 && (this.settle -= dt) <= 0) this.arrive(); }

  private stop(n: number, name: string, color: string, cls: string, badge: string | null, ...art: (Node | null)[]): HTMLElement {
    const el = h('button', { class: `capitulo ${cls}`, 'data-chapter': String(n), onclick: () => { this.pick(n); this.main.focus({ preventScroll: true }); }, onfocus: () => this.pick(n) }, h('i', { class: 'mira', 'aria-hidden': 'true' }), h('div', { class: 'nicho' }, ...art), badge ? h('span', { class: 'aviso' }, badge) : null, h('b', {}, name));
    el.style.setProperty('--c', color); el.style.setProperty('--i', String(n)); this.stops.set(n, el); return el;
  }
  private hallStop(p: Progress): HTMLElement {
    const fresh = CHAPTERS.some((c) => shelfOpen(p, c.n) && !p.seen.includes(`estante:${c.n}`)), el = this.stop(HALL_STOP, 'Santuário', SOUL, 'aberto porta', fresh ? 'Estante nova' : affordable(p) ? 'Há o que ler' : null, h('i', { class: 'portal', 'aria-hidden': 'true' }));
    el.dataset['testid'] = 'sanctuary'; return el;
  }
  private chapterStop(p: Progress, c: Chapter, next: boolean): HTMLElement {
    const done = p.done.includes(c.n), open = chapterOpen(p, c), run = !!p.run && p.run.dungeon === c.dungeon, fresh = next && open && !done && c.n > 1 && !p.seen.includes(openKey(c.n));
    if (fresh) { this.on.save({ seen: [...p.seen, openKey(c.n)] }); setTimeout(() => { if (this.el.isConnected) { sfx('chain'); sfx('memory'); } }, 700); }
    return this.stop(c.n, c.name, c.frees ? MAGES[c.frees].color : GRASS, `${done ? 'feito' : ''} ${open ? 'aberto' : 'fechado'} ${fresh ? 'abrindo' : ''}`, run ? 'Na fogueira' : open && !done ? 'Novo' : null,
      c.frees ? bust(this.assets, c.frees) : null, h('i', { class: 'num' }, String(c.n)), h('i', { class: open ? 'selo' : 'cadeado', 'aria-hidden': 'true' }));
  }

  /** O lugar escolhido: um só, sempre o mesmo que os botões da esquerda usam. */
  private pick(n: number): void {
    if (n === this.at) return;
    const first = this.at < 0, dir = n > this.at ? 1 : -1; this.at = n; if (!first) sfx('ui');
    for (const [i, el] of this.stops) { el.classList.toggle('atual', i === n); el.setAttribute('aria-current', String(i === n)); }
    const c = CHAPTERS[n - 1], p = this.get(), open = !c || chapterOpen(p, c), color = c ? (c.frees ? MAGES[c.frees].color : GRASS) : SOUL;
    this.el.style.setProperty('--c', color); this.back.show(n, open, color, first ? 0 : dir);
    this.stage.classList.toggle('sombra', !open); this.stage.classList.add('fora'); this.captive.show(0); this.settle = first ? 0.05 : 0.16; // quem passa correndo pela trilha não dispara oito entradas
    this.words.replaceChildren(...(c ? this.chapterWords(p, c, open) : this.hallWords(p))); this.deeds(p, c, open); this.words.classList.remove('troca'); void this.words.offsetWidth; this.words.classList.add('troca');
  }
  private arrive(): void {
    const c = CHAPTERS[this.at - 1], p = this.get(), who: MageId | null = c ? c.frees : 'necromante';
    if (c && chapterOpen(p, c) && !p.done.includes(c.n) && CaptiveView.has(c.n)) { this.captive.show(c.n); return; } // ainda por salvar: o chefe e a prisão no lugar do mago livre
    this.stage.classList.remove('fora'); this.hero.set(who); this.hero.enter();
  }

  private hallWords(p: Progress): HTMLElement[] {
    const n = affordable(p);
    return [h('p', { class: 'num' }, 'Entre um capítulo e outro'), h('h1', {}, 'Santuário'), h('p', { class: 'sub' }, 'Os magos que você salvou guardam aqui os livros que deixam você mais forte.'),
      h('p', { class: 'estado' }, h('em', { class: 'frag', 'data-testid': 'frag' }, String(p.frag)), n ? ` ${n === 1 ? '1 livro' : `${n} livros`} ao seu alcance` : ' Junte mais fragmentos de alma para ler')];
  }
  private chapterWords(p: Progress, c: Chapter, open: boolean): HTMLElement[] {
    const done = p.done.includes(c.n), run = !!p.run && p.run.dungeon === c.dungeon, prior = CHAPTERS[c.n - 2];
    const state = !c.dungeon ? 'Este capítulo ainda está sendo escrito.' : !open ? `Abre quando você vencer o capítulo ${c.n - 1}, ${prior?.name}.` : done ? 'Concluído' : run ? 'A fogueira deste capítulo está acesa.' : !c.frees ? 'Ao vencer, uma estante nova aparece no Santuário.' : `Ao vencer, você abre a ${KEEPERS[c.n]!.title} no Santuário.`;
    return [h('p', { class: 'num' }, `Capítulo ${c.n}`), h('h1', {}, c.name), h('p', { class: 'sub' }, c.tease), h('p', { class: `estado ${done ? 'ok' : ''}` }, state)];
  }
  /** O que dá para fazer no lugar escolhido. */
  private deeds(p: Progress, c: Chapter | undefined, open: boolean): void {
    const run = !!c && !!p.run && p.run.dungeon === c.dungeon, done = !!c && p.done.includes(c.n);
    this.main.textContent = !c ? 'Entrar' : !open ? 'Trancado' : run ? 'Continuar da fogueira' : done ? 'Jogar de novo' : 'Começar';
    this.main.dataset['testid'] = !c ? 'enter-hall' : open ? 'story-go' : 'story-locked'; this.main.classList.toggle('trancado', !open); this.main.setAttribute('aria-disabled', String(!open));
    this.friend.hidden = !open || !c?.dungeon; this.anew.hidden = !run; this.scenes.hidden = !done;
  }
  private get dungeon(): DungeonId { return CHAPTERS[this.at - 1]!.dungeon as DungeonId; }
  private go(): void {
    const c = CHAPTERS[this.at - 1], p = this.get(), { main } = this; if (!c) { sfx('ui'); this.on.hall(); return; }
    if (!chapterOpen(p, c)) { sfx('block'); main.classList.remove('treme'); void main.offsetWidth; main.classList.add('treme'); return; }
    sfx('ui'); this.on.play(this.dungeon, p.run?.dungeon !== c.dungeon);
  }

  /** O progresso mora no navegador; o código o leva para outro. */
  private carry(): void {
    const here = document.activeElement as HTMLElement | null, code = h('input', { id: 'progresso', placeholder: 'Cole aqui o código', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Código do progresso' }), said = h('p', { class: 'small', role: 'status' });
    const copy = btn('Copiar meu código', 'copy-progress', () => { const t = toCode(this.get()); code.value = t; code.select(); void navigator.clipboard?.writeText(t).then(() => { said.textContent = 'Copiado. Cole em outro navegador.'; }, () => { said.textContent = 'Copie o texto do campo.'; }); });
    const use = btn('Usar este código', 'use-progress', () => { const q = fromCode(code.value); if (!q) { said.textContent = 'Esse código está incompleto.'; return; } this.on.save(q); this.on.replay(); });
    const el = h('section', { class: 'screen center shade levar', role: 'dialog', 'aria-label': 'Levar o progresso' }, h('h1', {}, 'Levar o progresso'), h('p', { class: 'sub' }, 'O seu progresso fica neste navegador, mas este código o leva para outro.'), copy, code, use, said, h('button', { class: 'main', 'data-back': '', 'data-testid': 'carry-close', onclick: () => { sfx('ui'); el.remove(); here?.focus(); } }, 'Fechar'));
    this.el.after(el); focusMain(el);
  }
}
