import type { MapChoice } from '@bm/protocol';
import { type BotLevel, CHAPTERS, COUNTDOWN, type DungeonId, FOES, MAGES, MAGE_IDS, MAPS, DRAWN_MAPS, type MageId, type MapId, type SimEvent, botInput, canSwap, createBot, ultReady } from '@bm/sim';
import { playMusic } from './audio/music.ts';
import { enterSound, sfx } from './audio/sfx.ts';
import { applyVolume, audioBlocked, restAudio } from './audio/synth.ts';
import { LocalSession } from './game/local-session.ts';
import { StorySession } from './game/story-session.ts';
import { OnlineStorySession } from './game/online-story.ts';
import type { InputSource, RenderState, Session, StoryPlay } from './game/session.ts';
import { Controls, DUO_LABELS, SOLO_LABELS } from './input/controls.ts';
import { Select } from './input/pad-layout.ts';
import type { UiAct } from './input/pads.ts';
import { type Seat as Place, type Token, isKeys, padOf, padToken } from './input/seats.ts';
import { TouchPad, hasTouch } from './input/touch.ts';
import { type LobbyView, RoomClient, createRoom, quickMatch } from './net/room-client.ts';
import { type Assets, mageSheets } from './render/assets.ts';
import { Scene } from './render/scene.ts';
import { ultsOn } from './render/ult-view.ts';
import { myMages, myMaps, packed, progress } from './story/progress.ts';
import { StoryMode } from './story/story-mode.ts';
import { page } from './moldura.ts';
import { Meter } from './meter.ts';
import { Pace } from './pace.ts';
import type { PhoneHost } from './phone.ts';
import { saveSettings, settings } from './settings.ts';
import { clear, h } from './ui/dom.ts';
import { Hud } from './ui/hud.ts';
import type { StoryHud } from './ui/story-hud.ts';
import { type ResultScreen, type Ticking, mainMenu, options, result, waiting } from './ui/menus.ts';
import { glyph, slotGlyphs } from './ui/glyph.ts';
import { JoinScreen } from './ui/join.ts';
import { type Dir, Nav, focusMain } from './ui/nav.ts';
import { keyboard } from './ui/osk.ts';
import { abilityIcon, wispIcon } from './ui/portrait.ts';
import { MeterView, meterPanel } from './ui/meter-view.ts';
import { PadScreen, PadWizard } from './ui/pad-setup.ts';
import { type Seat, SelectScreen } from './ui/select.ts';
import { StoryRoom } from './ui/story-room.ts';
import { Veil } from './ui/veil.ts';
import { Versus } from './ui/versus.ts';
import { wipePanel } from './ui/wipe.ts';

const FAIL: Record<string, string> = {
  versao: 'O jogo foi atualizado. Recarregue a página.', 'sala-cheia': 'Essa sala já tem dois magos.', 'sala-inexistente': 'Sala não encontrada. Confira o código.',
  substituido: 'Você entrou nesta sala por outra aba.', rede: 'Não deu para falar com o servidor.', invalida: 'Algo deu errado na sala.',
};
const LEVEL_NAMES: Record<BotLevel, string> = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil' };
const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
const seed = (): number => Math.floor(Math.random() * 2 ** 31);
type Offline = 'treino' | 'duo';
type Raw = (t: Token, act: UiAct) => void;
/** Metade do teclado -> ação de tela, no modo de dois. */
const KEY_ACTS: Record<string, [Token, UiAct]> = {
  KeyW: ['left', 'up'], KeyS: ['left', 'down'], KeyA: ['left', 'left'], KeyD: ['left', 'right'], KeyF: ['left', 'ok'], Space: ['left', 'ok'], KeyG: ['left', 'back'],
  ArrowUp: ['right', 'up'], ArrowDown: ['right', 'down'], ArrowLeft: ['right', 'left'], ArrowRight: ['right', 'right'], KeyK: ['right', 'ok'], KeyJ: ['right', 'back'],
};

/** Costura telas, partida e rede. Uma tela por vez em `ui`; atrás dela, o véu de névoa e a arena. */
export class App {
  readonly scene: Scene;
  private readonly ui: HTMLElement;
  private readonly assets: Assets;
  private readonly controls: Controls;
  private readonly nav: Nav;
  /** Tela em que cada aparelho fala por si, em vez de mover um foco só. */
  private raw: Raw | null = null;
  /** No Santuário: as setas andam com o mago, e o resto confirma ou volta. */
  private roaming = false;
  private join: JoinScreen | null = null;
  private setup: PadWizard | PadScreen | null = null;
  /** Controles que a pessoa preferiu não configurar agora. */
  private readonly declined = new Set<number>();
  /** Lugar cujo controle caiu no meio da luta local. */
  private lost: Place | null = null;
  private deaf = 0;
  private readonly bar = h('div', { class: 'padbar', 'aria-hidden': 'true' });
  /** Apertaram um botão de controle. O navegador pode aceitar isso como gesto e liberar o som. */
  onGesture: () => void = () => undefined;
  private room: RoomClient | null = null;
  private lobby: LobbyView | null = null;
  private readonly veil = new Veil();
  /** Uma tela de celular muito rápida não precisa de todos os quadros. */
  readonly pace = new Pace(hasTouch());
  private readonly meter = new Meter();
  private readonly gauge = new MeterView(this.meter);
  /** Tela com retrato animado que está aberta. */
  private moving: Ticking | null = null;
  private versus: Versus | null = null;
  private select: SelectScreen | null = null;
  /** A sala da história em dupla, e o capítulo com que ela vai abrir. */
  private den: StoryRoom | null = null; private plan: DungeonId | null = null;
  private hud: Hud | StoryHud | null = null;
  private readonly story: StoryMode;
  private res: ResultScreen | null = null;
  private pausePanel: HTMLElement | null = null;
  private stopQueue: (() => void) | null = null;
  private pad: TouchPad | null = null;
  private session: Session | null = null;
  private stats = { damage: [0, 0] as [number, number], casts: [0, 0] as [number, number] };
  private picks: { mages: [MageId, MageId]; map: MapChoice; level: BotLevel } = { mages: ['necromante', 'roberson'], map: 'floresta', level: 'normal' };
  private offline: Offline = 'treino';
  private ended = false;
  private onlineOver: { winner: 0 | 1; reason: 'luta' | 'abandono' } | null = null;

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement, assets: Assets) {
    this.ui = ui; this.assets = assets; ui.before(this.veil.el); ui.after(this.bar, this.gauge.el);
    this.scene = new Scene(canvas, assets);
    this.controls = new Controls(canvas);
    this.story = new StoryMode({
      assets, solo: this.controls.solo, show: (el, moving) => { this.screen(el); this.moving = moving ?? null; }, over: (el) => this.overlayStory(el), arena: (s, hud) => this.enterStory(s, hud),
      crew: (on) => this.crew(on), swapLabel: () => this.swapLabel(), control: (on) => { this.controls.enabled = on; }, labels: (seat = 0) => this.labelsFor(seat), basics: () => this.basics(),
      roam: (act) => { this.roaming = true; this.raw = (_, a) => act(a); (document.activeElement as HTMLElement | null)?.blur(); }, stroll: () => this.controls.stroll(), okLabel: () => this.okLabel(), online: (d) => void this.create(d), leave: () => this.leaveArena(), rematch: () => this.rematch(), menu: () => this.menu(), pause: () => this.togglePause(),
    });
    this.controls.toWorld = (x, y) => this.scene.toWorld(x, y);
    this.scene.onEvent = (e) => this.heard(e);
    this.controls.assist = () => settings.assist; this.controls.lead = () => (this.room && !this.tale ? 0 : 0.5);
    this.nav = new Nav(ui, () => !this.controls.enabled, () => !!this.raw && !this.overlay);
    this.nav.onType = (input) => { this.ui.append(keyboard(input, () => { (input.id === 'codigo' ? this.ui.querySelector<HTMLElement>('[data-testid=join]:not(:disabled)') ?? input : input).focus(); })); this.ui.querySelector<HTMLElement>('.osk [data-char]')?.focus(); };
    const { pads } = this.controls;
    pads.onUi = (i, act) => this.padAct(i, act);
    pads.claim = (i) => this.claim(i);
    pads.onPress = (i) => { if (pads.pad(i)?.ready && i !== this.controls.guest) this.controls.use(i); this.onGesture(); this.versus?.skip(); };
    pads.onStranger = (i) => this.stranger(i);
    pads.onLost = (i) => { this.declined.delete(i); this.padLost(i); };
    this.controls.onUsing = () => this.relabel();
    addEventListener('pointerdown', () => this.versus?.skip());
    addEventListener('keydown', (e) => {
      if (!e.repeat) this.versus?.skip();
      if (e.target instanceof HTMLInputElement) return;
      if (this.story.watching && !this.setup) { if (!e.repeat && ['Enter', 'Space', 'Escape'].includes(e.code)) { e.preventDefault(); this.story.press(); } return; }
      if (this.raw && !this.overlay && !this.controls.enabled) {
        const k = KEY_ACTS[e.code] ?? (e.code === 'Enter' && !(e.target instanceof HTMLButtonElement) ? this.anyKeys() : null) ?? (this.roaming && ['Enter', 'KeyE'].includes(e.code) ? ['left', 'ok'] as [Token, UiAct] : null);
        if (k) { e.preventDefault(); if (!e.repeat || !['ok', 'back', 'start'].includes(k[1])) this.raw(k[0], k[1]); }
      }
      if (e.code === 'Escape' && !e.defaultPrevented && this.hud) this.togglePause();
      if (e.code === 'KeyN') { saveSettings({ muted: !settings.muted }); applyVolume(); }
    });
  }

  start(): void {
    const query = new URLSearchParams(location.search), code = query.get('sala');
    if (query.has('demo')) this.demo(); else if (code) this.enterRoom(code.toUpperCase()); else this.menu();
  }

  /** O que a arena mostrou no último quadro. */
  private seen: RenderState | null = null;
  frame(now: number, dt: number): RenderState | null {
    this.controls.poll(now); this.setup?.tick(dt); this.watch();
    const rs = this.seen = this.scene.render(now, dt);
    this.veil.tick(dt); this.moving?.tick(dt); this.story.tick(dt);
    if (this.versus && !this.versus.tick(dt)) { this.versus = null; this.scene.arrive(); if (this.hud) this.hud.hushed = false; }
    if (rs?.s.phase === 'matchEnd' && this.showcase) this.demo();
    if (this.pad && this.controls.using === 'keys') { const v = this.session?.viewer ?? null; if (v !== null) this.scene.reticle[v] = this.pad.aiming; }
    if (rs && this.hud) { this.hud.update(rs.s); this.pad?.el.classList.toggle('charged', rs.s.mages.some((m, i) => i === this.session?.viewer && ultReady(m))); this.pad?.el.classList.toggle('again', rs.s.mages.some((_, i) => i === this.session?.viewer && canSwap(rs.s, i as 0 | 1))); if (rs.s.phase === 'matchEnd' && !this.ended) this.finish(rs); }
    return rs;
  }

  /** Um quadro pronto, para o medidor. Só conta com ele ligado em Ajustes. */
  measure(gap: number, work: number): void { if (settings.meter) this.meter.frame(this.place(), gap, work); this.gauge.tick(); }
  private place(): string {
    if (this.story.watching) return 'Cinemáticas';
    if (!this.session || !this.seen) return 'Menus';
    const { s } = this.seen, boss = s.sums.some((m) => m.e && FOES[m.s]!.boss);
    return `${s.story ? 'História' : 'x1'}, ${MAPS[s.map].name}${boss ? ', chefe' : ''}${ultsOn(s).length ? ', com suprema' : ''}`;
  }

  // ---- telas
  private screen(...els: HTMLElement[]): void {
    clear(this.ui); this.raw = null; this.roaming = false; this.join = null; this.setup = null; this.lost = null; this.controls.pads.captive = null; this.select = null; this.den = null; this.hud = null; this.res = null; this.pausePanel = null; this.moving = null; this.versus = null;
    this.pad?.dispose(); this.pad = null; this.controls.enabled = false;
    this.ui.append(...els); if (els[0]) focusMain(els[0]);
  }

  // ---- controles
  /** Há uma janela por cima da tela: quem navega é o foco comum. */
  private get overlay(): boolean { return this.ui.querySelectorAll(':scope > .screen').length > 1 || (!!this.hud && !!this.pausePanel && this.lost === null); }
  private anyKeys(): [Token, UiAct] | null { const t = this.controls.seats.who.find(isKeys); return t ? [t, 'start'] : null; }
  private padAct(i: number, act: UiAct): void {
    if (this.controls.enabled) { if (act === 'start') this.togglePause(); return; }
    if (this.story.watching && !this.setup) { if (act === 'ok' || act === 'start' || act === 'back') this.story.press(); return; }
    this.nav.mark(false, true);
    if (act !== 'back' && performance.now() < this.deaf) return; // golpes do fim da luta não escolhem nada no resultado
    const t = padToken(i);
    if (this.raw && !this.overlay) { this.raw(t, act); return; }
    if (this.pausePanel && act === 'start' && this.nav.top === this.pausePanel) { this.togglePause(); return; }
    if (act === 'ok') { sfx('ui'); this.nav.ok(); } else if (act === 'back') this.nav.back(); else if (act === 'del') this.nav.del(); else if (act === 'start') this.ui.querySelector<HTMLElement>(':scope > .screen:last-of-type .main:not(:disabled)')?.focus(); else this.nav.move(act as Dir);
  }
  private stranger(i: number): void {
    if (this.setup || this.declined.has(i)) return;
    if (this.story.watching) return;
    if (this.hud) { this.hud.notice('Controle novo: configure no menu de pausa.'); setTimeout(() => this.hud?.notice(null), 3500); return; }
    this.wizard(i, () => undefined);
  }
  private wizard(i: number, after: () => void): void {
    const here = document.activeElement as HTMLElement | null;
    this.nav.mark(false, true);
    const w = new PadWizard(this.controls.pads, i, (ok) => { this.setup = null; if (!ok && this.controls.pads.pad(i)) this.declined.add(i); else this.declined.delete(i); this.join?.draw(); after(); if (!this.setup) { here?.focus(); if (ok) this.padScreen(i); } });
    this.setup = w; this.ui.append(w.el);
  }
  /** Testar e configurar. Depois do assistente ela abre sozinha: é a conferência. */
  private padScreen(i: number | null): void {
    const here = document.activeElement as HTMLElement | null;
    const s = new PadScreen(this.controls.pads, i, {
      back: () => { s.el.remove(); this.setup = null; this.relabel(); this.join?.draw(); (here?.isConnected ? here : null)?.focus(); },
      wizard: (k) => { s.el.remove(); this.setup = null; this.wizard(k, () => { if (!this.controls.pads.pad(k)?.ready) this.padScreen(k); }); },
    });
    this.setup = s; this.ui.append(s.el);
    s.el.querySelector<HTMLElement>('[data-pad]')?.focus(); // não em "Voltar": quem testa os botões aperta todos
  }
  /** O aparelho de cada mago em campo na história: o de quem conduz, o da segunda pessoa, ou nenhum, quando é da IA. */
  private storyPad(seat: Place): number | null {
    const s = this.tale; if (!s) return null;
    return seat === s.lead ? (this.controls.using === 'keys' ? null : this.controls.using) : this.controls.guest;
  }
  /** A tentativa na dungeon, local ou em dupla pela rede. */
  private get tale(): StoryPlay | null { return this.session?.story ? this.session as StoryPlay : null; }
  private swapLabel(): string | Node {
    const { pads, using } = this.controls, p = pads.pad(using === 'keys' ? null : using);
    return p?.ready ? glyph(p, Select) : hasTouch() ? '⇄' : 'Tab';
  }
  private okLabel(): string | Node {
    const { pads, using } = this.controls, p = pads.pad(using === 'keys' ? null : using);
    return p?.ready ? glyph(p, p.profile.swap ? 1 : 0) : hasTouch() ? 'Toque' : 'Enter';
  }
  /** Dentro da dungeon, ou fora dela. */
  private crew(on: boolean): void { const c = this.controls; c.crew = on; if (!on) { c.guest = null; c.mine.clear(); } this.seatGuest(); }
  private seatGuest(): void {
    const s = this.session; if (!(s instanceof StorySession)) return;
    s.guest = this.controls.guest === null ? null : this.controls.second; this.relabel();
  }
  /** Um controle que ainda não era de ninguém: quem está com ele? */
  private claim(i: number): boolean {
    const { controls: c } = this, s = this.session;
    if (s instanceof OnlineStorySession) { c.mine.add(i); return false; } // pela rede, este aparelho é de uma pessoa só
    if (!c.enabled || !c.stray(i) || !c.pads.pad(i)?.ready || !(s instanceof StorySession)) return false;
    const was = c.using; // responder a pergunta com o controle novo não tira o aparelho de quem já jogava
    s.paused = true; c.enabled = false; this.deaf = performance.now() + 500; this.nav.mark(false, true);
    const done = (run: () => void): void => { el.remove(); this.pausePanel = null; c.use(was); run(); s.paused = false; c.enabled = true; this.seatGuest(); };
    const mate = s.state.story!.duo ? MAGES[s.state.mages[s.lead === 0 ? 1 : 0].kind].name : 'a Vela', two = h('button', { class: 'main', 'data-testid': 'guest-in', onclick: () => done(() => { c.guest = i; this.hud?.announce('Jogador 2 entrou', 'lugar', 1600); }) }, `Jogador 2, com ${mate}`);
    const el = h('section', { class: 'screen center shade', role: 'alertdialog' }, h('h1', {}, 'Outro controle'), h('p', { class: 'sub' }, 'Quem está com ele?'), c.guest === null ? two : null,
      h('button', { class: c.guest === null ? 'link' : 'main', 'data-back': '', 'data-testid': 'guest-me', onclick: () => done(() => { c.mine.add(i); c.use(i); }) }, 'Sou eu, só troquei de controle'));
    this.pausePanel = el; this.ui.append(el); focusMain(el); return true;
  }
  /** No menu de pausa: tirar a segunda pessoa ou chamar uma. */
  private guestButton(close: () => void): HTMLElement | null {
    const c = this.controls; if (!c.crew || this.session instanceof OnlineStorySession) return null;
    if (c.guest !== null) return h('button', { class: 'link', 'data-testid': 'guest-out', onclick: () => { c.guest = null; this.seatGuest(); close(); this.hud?.announce('Jogador 2 saiu', 'lugar', 1600); } }, 'Tirar o jogador 2');
    return h('button', { class: 'link', 'data-testid': 'guest-call', onclick: () => { c.mine.clear(); close(); this.hud?.notice('Jogador 2: aperte um botão no seu controle.'); setTimeout(() => this.hud?.notice(null), 6000); } }, 'Chamar o jogador 2 (controle)');
  }
  private labelsFor(seat: Place): (string | Node)[] {
    const { tale } = this;
    if (tale) { const p = this.controls.pads.pad(this.storyPad(seat)); return p?.ready ? slotGlyphs(this.controls.pads, p) : !hasTouch() ? [...SOLO_LABELS] : tale.helper && seat === 0 ? ['O direcional direito', wispIcon(this.assets, 1)] : this.spellIcons(tale.state.mages[seat].kind); }
    const { controls: c } = this, duo = this.session ? this.session.viewer === null : false, at = duo ? padOf(c.seats.who[seat]) : c.using === 'keys' ? null : c.using, pad = c.pads.pad(at);
    if (pad?.ready) return slotGlyphs(c.pads, pad);
    if (duo && !c.seats.soloKeys(seat)) return [...DUO_LABELS[c.seats.who[seat] === 'right' ? 1 : 0]];
    return hasTouch() && !duo ? ['', '', '', '', ''] : [...SOLO_LABELS];
  }
  /** No toque, o botão de cada magia é o desenho dela. */
  private spellIcons(kind: MageId): Node[] { return MAGES[kind].abilities.map((_, k) => abilityIcon(this.assets, MAGE_IDS.indexOf(kind), k)); }
  /** Os botões desenhados na tela acompanham o último aparelho. */
  private relabel(): void {
    this.ui.classList.toggle('toque', !!this.pad && this.controls.using === 'keys'); // com um controle na mão, os botões saem da tela
    this.story.relabel();
    if (this.hud && this.tale) {
      for (const seat of [0, 1] as const) { this.hud.labels(seat, this.labelsFor(seat)); this.scene.reticle[seat] = this.storyPad(seat) !== null; }
      (this.hud as StoryHud).swapLabel(this.swapLabel()); return;
    }
    const v = this.session?.viewer ?? null;
    if (this.hud && this.session) for (const seat of v === null ? ([0, 1] as const) : [v]) {
      const at = v === null ? padOf(this.controls.seats.who[seat]) : null; if (at !== null && !this.controls.pads.pad(at)) continue; // caiu: os desenhos dele ficam até alguém assumir
      this.hud.labels(seat, this.labelsFor(seat)); this.scene.reticle[seat] = v === null ? padOf(this.controls.seats.who[seat]) !== null : this.controls.using !== 'keys'; }
    this.select?.setLabels(() => this.labelsFor(0));
  }
  private barKey = '';
  /** Rodapé com os botões de confirmar e voltar, enquanto se navega com o controle. */
  private watch(): void {
    const pad = this.controls.pads.pad(this.controls.using === 'keys' ? null : this.controls.using), on = !!pad?.ready && !this.controls.enabled && !(this.setup instanceof PadWizard), mute = on && audioBlocked() && !settings.muted, key = on ? `${pad.index}${pad.family}${!!pad.profile.swap}${mute}` : '';
    if (key === this.barKey) return;
    this.barKey = key; this.bar.classList.toggle('on', on);
    if (pad && on) { const [ok, no] = pad.profile.swap ? [1, 0] : [0, 1]; this.bar.replaceChildren(glyph(pad, ok), 'Escolher', glyph(pad, no), 'Voltar', ...(mute ? [h('span', {}, 'Clique ou aperte uma tecla para ligar o som')] : [])); }
  }
  /** Um controle sumiu. Local, a luta espera; online ela segue, sem comandos presos. */
  private padLost(i: number): void {
    const { seats } = this.controls, seat = seats.of(padToken(i));
    this.controls.mine.delete(i);
    if (this.controls.guest === i) { this.controls.guest = null; this.seatGuest(); this.hud?.announce('Jogador 2 saiu', 'lugar', 1600); return; } // a IA assume na hora
    if (this.join) { seats.leave(padToken(i)); this.join.draw(); return; }
    if (this.story.busy) return; // a cena segue; quem voltar pega o jogo parado ou no teclado
    if (!this.hud || this.ended) { if (seat !== null && this.offline === 'duo' && this.select) { seats.leave(padToken(i)); this.joinDuo(); } return; }
    if (this.session?.viewer === null && !this.session.story) { if (seat !== null) this.waitFor(seat); }
    else if (this.controls.using === i) { if (this.session instanceof LocalSession) this.waitFor(0); else { this.hud.notice(hasTouch() ? 'Controle desligado. Ligue de novo ou siga no toque.' : 'Controle desligado. Ligue de novo ou use o teclado.'); setTimeout(() => this.hud?.notice(null), 5000); } }
  }
  private waitFor(seat: Place): void {
    const s = this.session as LocalSession, { seats } = this.controls, duo = s.viewer === null && !(this.session as Session).story;
    if (this.lost !== null) return;
    this.pausePanel?.remove(); this.setup?.el.remove(); this.setup = null; this.controls.pads.captive = null;
    this.lost = seat; s.paused = true; this.controls.enabled = false;
    const el = h('section', { class: 'screen center shade lost', role: 'alertdialog' }, h('h1', {}, 'Controle desligado'), h('p', { class: 'sub' }, duo ? `${s.names[seat]}: ligue o controle e aperte um botão, ou aperte um botão em outro aparelho para continuar com ele.` : hasTouch() ? 'Ligue o controle e aperte um botão, ou siga no toque.' : 'Ligue o controle e aperte um botão, ou siga no teclado.'), duo || !hasTouch() ? null : h('button', { class: 'main', 'data-testid': 'go-touch', onclick: () => this.raw?.('left', 'ok') }, 'Seguir no toque'), h('button', { class: 'link', 'data-testid': 'leave', onclick: () => this.menu() }, 'Abandonar partida'));
    this.pausePanel = el; this.ui.append(el);
    const since = performance.now();
    this.raw = (t, act) => {
      const other = seats.who[seat === 0 ? 1 : 0];
      if (duo && t === other) { if (performance.now() - since < 1200) return; /* ainda estava lutando: não abandona sem querer */ if (act === 'ok') this.nav.ok(); else if (act in { up: 1, down: 1, left: 1, right: 1 }) this.nav.move(act as Dir); return; }
      if (act !== 'ok' && act !== 'start' && !isKeys(t)) return;
      if (duo) seats.take(seat, t);
      this.lost = null; this.raw = null; el.remove(); this.pausePanel = null; s.paused = false; this.controls.enabled = true; this.relabel();
    };
  }
  /** Sai da arena para as telas de névoa. */
  private leaveArena(): void { this.crew(false); this.session = null; this.scene.show(null); this.veil.set(1); playMusic(0); }

  menu(message: string | null = null): void {
    this.story.stop();
    this.room?.dispose(); this.room = null; this.lobby = null; this.plan = null; this.stopQueue?.(); this.stopQueue = null;
    page.history.replaceState(null, '', location.pathname);
    this.leaveArena();
    const m = mainMenu(this.assets, {
      story: () => this.story.map(), quick: () => this.quick(), create: () => void this.create(), join: (c) => this.enterRoom(c),
      training: () => this.choose('treino'), duo: () => { this.startDuo(); },
      options: () => { const o = options(() => { o.remove(); focusMain(m.el); }, null, { open: () => this.padScreen(null) }, this.measures(), h('button', { class: 'link', 'data-testid': 'wipe', onclick: (e) => { const here = e.currentTarget as HTMLElement, w = wipePanel(() => { w.remove(); here.focus(); }); sfx('ui'); this.ui.append(w); focusMain(w); } }, 'Apagar dados salvos')); this.ui.append(o); focusMain(o); }, color: (c) => this.veil.set(1, '#463c86', c),
    }, message);
    this.screen(m.el); this.moving = m;
  }

  /** Com ?demo no endereço: dois bots lutam sem parar, sem interface. Serve para gravar imagens. */
  private showcase = false;
  private demo(): void {
    this.showcase = true; this.veil.set(0); this.screen();
    const bots = [createBot(seed(), 'dificil'), createBot(seed(), 'dificil')] as const, map = pick(DRAWN_MAPS), a = pick(MAGE_IDS);
    let s: LocalSession | null = null;
    const src = (i: 0 | 1): InputSource => () => botInput(bots[i], s!.state, i);
    const mages: [MageId, MageId] = [a, pick(MAGE_IDS.filter((m) => m !== a))]; this.assets.keep(mageSheets(mages));
    s = new LocalSession({ map, mages, seed: seed(), names: ['', ''], viewer: null, sources: [src(0), src(1)] });
    this.session = s; this.scene.show(s);
  }

  private quick(): void {
    this.screen(waiting('Procurando rival…', () => this.menu()));
    this.stopQueue = quickMatch((code) => { this.stopQueue = null; this.enterRoom(code); }, () => { this.stopQueue = null; this.menu(FAIL['rede']); });
  }
  /** Com `plan`, a sala é da história: um capítulo em dupla. */
  private async create(plan: DungeonId | null = null): Promise<void> {
    this.story.stop(); this.leaveArena();
    this.screen(waiting('Abrindo sala…', () => this.menu()));
    try { const code = await createRoom(); this.plan = plan; this.enterRoom(code); } catch { this.menu(FAIL['rede']); }
  }

  private measures(): HTMLElement { return meterPanel(this.meter, () => this.pace.hz); }

  // ---- dois jogadores aqui
  private startDuo(): void {
    const { seats, using } = this.controls, first: Token = using === 'keys' ? 'left' : padToken(using);
    // Quem voltou já encontra os lugares de antes, se os aparelhos continuam ligados.
    for (const s of [0, 1] as const) { const p = padOf(seats.who[s]); if (p !== null && !this.controls.pads.pad(p)?.ready) seats.who[s] = null; }
    if (!seats.full && seats.of(first) === null) { seats.who[0] = seats.who[1] = null; seats.join(first); }
    this.joinDuo();
  }
  private joinDuo(): void {
    this.leaveArena(); this.offline = 'duo';
    const j = new JoinScreen(this.controls.seats, this.controls.pads, { next: () => this.chooseDuo(), back: () => this.menu() });
    this.screen(j.el); this.join = j;
    this.raw = (t, act) => { const { seats } = this.controls; if (act === 'start' && isKeys(t)) { if (seats.full) this.chooseDuo(); return; } if (!j.handle(t, act)) this.menu(); };
    (document.activeElement as HTMLElement | null)?.blur();
  }
  /** Cada um com o seu cursor na fileira de magos, ao mesmo tempo. */
  private chooseDuo(): void {
    const { seats, pads } = this.controls, names: [string, string] = ['Jogador 1', 'Jogador 2'], maps = [...myMaps(), 'sorteio'] as MapChoice[];
    if (!seats.full) { this.joinDuo(); return; }
    this.offline = 'duo'; this.leaveArena();
    const lock = this.lock(() => true); for (const i of [0, 1] as const) if (lock(i, this.picks.mages[i])) this.picks.mages[i] = 'necromante';
    const cursors: [MageId, MageId] = [...this.picks.mages], ready: [boolean, boolean] = [false, false], hands = ([0, 1] as const).filter((s) => isKeys(seats.who[s]));
    const help = (s: Place): Node[] => {
      const p = pads.pad(padOf(seats.who[s])), t = (x: string): Text => document.createTextNode(x), [ok, no] = p?.profile.swap ? [1, 0] : [0, 1];
      const yes = p ? glyph(p, ok) : h('kbd', {}, seats.who[s] === 'right' ? 'K' : 'F'), back = p ? glyph(p, no) : h('kbd', {}, seats.who[s] === 'right' ? 'J' : 'G');
      return ready[s] ? [back, t(' muda de ideia')] : [yes, t(' confirma  '), back, t(' volta')];
    };
    const go = (): void => this.fightLocal(names);
    const refresh = (): void => sel.update({ seats: [{ name: names[0], mage: this.picks.mages[0], ready: ready[0] }, { name: names[1], mage: this.picks.mages[1], ready: ready[1] }], mine: hands, map: this.picks.map, canMap: true, action: 'Lutar!', hint: ready[0] && ready[1] ? 'Confirme de novo para lutar.' : 'Lados escolhem o mago; cima e baixo, a arena.', duo: { cursors: [...cursors], ready: [...ready], help: [help(0), help(1)] }, lock });
    const sel = new SelectScreen(this.assets, null, { mage: (seat, id) => { this.picks.mages[seat] = cursors[seat] = id; ready[seat] = false; refresh(); }, map: (id) => { this.picks.map = id; refresh(); }, action: go, back: () => this.joinDuo() });
    this.openSelect(sel); refresh();
    this.raw = (t, act) => {
      const seat = isKeys(t) ? seats.keysSeat(t as 'left' | 'right') : seats.of(t); if (seat === null) return;
      const step = act === 'left' || act === 'up' ? -1 : 1;
      if (act === 'left' || act === 'right') { if (ready[seat]) return; cursors[seat] = MAGE_IDS[(MAGE_IDS.indexOf(cursors[seat]) + step + MAGE_IDS.length) % MAGE_IDS.length]!; sfx('ui'); }
      else if (act === 'up' || act === 'down') { this.picks.map = maps[(maps.indexOf(this.picks.map) + step + maps.length) % maps.length]!; sfx('ui'); }
      else if (act === 'back') { if (!ready[seat]) { this.joinDuo(); return; } ready[seat] = false; sfx('ui'); }
      else if (act === 'ok' || act === 'start') { if (ready[0] && ready[1]) { sfx('seal'); go(); return; } if (!ready[seat]) { if (lock(seat, cursors[seat])) { sfx('block'); return; } ready[seat] = true; this.picks.mages[seat] = cursors[seat]; sel.flash(seat, cursors[seat]); sfx('seal'); } }
      refresh();
    };
    (document.activeElement as HTMLElement | null)?.blur();
  }

  // ---- treino
  private choose(mode: Offline): void {
    if (mode === 'duo') { this.chooseDuo(); return; }
    this.offline = mode;
    this.leaveArena();
    const levels = h('div', { class: 'levels', role: 'group', 'aria-label': 'Nível do bot' }), drawLevels = (): void => { clear(levels); for (const l of ['facil', 'normal', 'dificil'] as const) levels.append(h('button', { class: this.picks.level === l ? 'on' : '', 'aria-pressed': String(this.picks.level === l), 'data-level': l, onclick: () => { this.picks.level = l; drawLevels(); } }, LEVEL_NAMES[l])); };
    drawLevels();
    const names: [string, string] = [settings.name.trim() || 'Você', 'Bot'], lock = this.lock((s) => s === 0);
    if (lock(0, this.picks.mages[0])) this.picks.mages[0] = 'necromante';
    const refresh = (): void => sel.update({ seats: [{ name: names[0], mage: this.picks.mages[0], ready: true }, { name: names[1], mage: this.picks.mages[1], ready: true }], mine: [0, 1], map: this.picks.map, canMap: true, action: 'Lutar!', hint: '', lock });
    const sel = new SelectScreen(this.assets, levels, {
      mage: (seat, id) => { this.picks.mages[seat] = id; refresh(); }, map: (id) => { this.picks.map = id; refresh(); }, action: () => this.fightLocal(names), back: () => this.menu(),
    });
    this.openSelect(sel); refresh();
  }

  private openSelect(sel: SelectScreen): void {
    sel.onColors = (a, b) => this.veil.set(1, a, b);
    this.screen(sel.el); this.select = sel; this.moving = sel; this.relabel();
  }

  private fightLocal(names: [string, string]): void {
    const need = mageSheets(this.picks.mages); this.assets.keep(need); // as outras folhas, da história e de quem foi só espiado, saem da memória
    const duo = this.offline === 'duo', bot = createBot(seed(), this.picks.level), map: MapId = this.picks.map === 'sorteio' ? pick(DRAWN_MAPS) : this.picks.map;
    let s: LocalSession | null = null;
    const foe: InputSource = duo ? this.controls.seat(1) : () => botInput(bot, s!.state, 1);
    s = new LocalSession({ map, mages: [...this.picks.mages], seed: seed(), names, viewer: duo ? null : 0, sources: [duo ? this.controls.seat(0) : this.controls.solo, foe] });
    // A contagem só anda com os dois magos e as supremas prontos: ninguém entra em campo invisível, e nada baixa no meio da luta.
    s.held = !this.assets.has(need); this.enterArena(s, map, s.state.mages.map((m) => m.kind) as [MageId, MageId]);
    if (s.held) void this.assets.ready(need).then(() => { s.held = false; this.scene.heat(); });
  }

  /** O botão do fim da história: o gramado, e os dois magos do primeiro jogo. Sem um segundo aparelho, o outro lado é o Tales. */
  private rematch(): void {
    this.room?.leave(); this.room = null; this.leaveArena(); this.picks = { mages: ['necromante', 'necromante'], map: 'gramado', level: 'normal' };
    if (hasTouch() && !this.controls.pads.list.some((p) => p.ready)) { this.offline = 'treino'; this.fightLocal([settings.name.trim() || 'Você', 'Tales']); } else this.startDuo();
  }

  // ---- sala online
  private enterRoom(code: string): void {
    this.leaveArena();
    this.screen(waiting('Entrando na sala…', () => this.menu()));
    page.history.replaceState(null, '', `?sala=${code}`);
    this.room?.dispose();
    this.room = new RoomClient(code, settings.name.trim() || 'Mago', this.controls.solo, {
      lobby: (v, slot) => this.showLobby(v, slot),
      quest: (s, dungeon) => {
        const room = this.room!, mate = this.lobby?.players[room.slot === 0 ? 1 : 0];
        void this.story.quest(s, dungeon, mate?.online ? mate.name : null, { owner: room.slot === 0, again: () => { if (this.lobby?.phase === 'lobby') this.backToDen(); else room.send({ t: 'again', want: 'revanche' }); }, // o servidor pode ter reiniciado: aí a sala reabre, com a fogueira guardada
          room: () => this.backToDen(), quit: () => { room.leave(); if (this.room === room) this.room = null; page.history.replaceState(null, '', location.pathname); } });
      },
      match: (s) => { this.onlineOver = null; this.pendingOnline = s; },
      over: (winner, reason) => { this.onlineOver = { winner, reason }; },
      pause: (p) => { const n = this.lobby?.players.find((_, i) => i !== this.room?.slot)?.name ?? 'O rival'; this.hud?.notice(p && !p.mine ? `${n} caiu. Esperando ${p.left} s…` : null); },
      reconnecting: (on) => this.hud?.notice(on ? 'Conexão perdida. Tentando voltar…' : null),
      failed: (c) => { this.room = null; this.menu(FAIL[c] ?? FAIL['rede']!); },
    }, this.lock(() => true)(1, 'roberson') ? 'necromante' : null);
  }
  private pendingOnline: Session | null = null;
  /** A arena só abre quando chega o primeiro estado do servidor. */
  pollOnline(): void {
    const s = this.pendingOnline, auth = this.room?.session?.authoritative;
    if (!s || !auth || s !== this.room?.session) return;
    this.pendingOnline = null; this.assets.keep(mageSheets(auth.mages.map((m) => m.kind)));
    this.enterArena(s, auth.map, [auth.mages[0].kind, auth.mages[1].kind]);
  }

  private showLobby(v: LobbyView, slot: 0 | 1): void {
    this.lobby = v;
    if (v.plan || this.plan) { this.showDen(v, slot); return; }
    if (v.phase === 'over') { this.rematchStatus(v, slot); return; }
    if (v.phase !== 'lobby') return;
    for (const p of v.players) if (p) { this.assets.mage(p.mage); this.assets.giant(p.mage); } // o do rival também, antes do "Lutar!"
    if (!this.select) { this.leaveArena(); this.buildLobby(); }
    if (this.lock(() => true)(slot, v.players[slot]!.mage)) { this.room!.pick('necromante', false); return; } // o lugar vem com um mago que esta pessoa ainda não salvou
    const me = v.players[slot]!, foe = v.players[slot === 0 ? 1 : 0], [a, b] = v.players;
    const seat = (p: typeof foe): Seat | null => p ? { name: p.name, mage: p.mage, ready: p.ready, ...(p.online ? {} : { note: 'caiu' }) } : null;
    this.select!.update({
      seats: [seat(a), seat(b)], mine: me.ready ? [] : [slot], map: v.map, canMap: slot === 0 && !me.ready, action: me.ready ? 'Mudar de ideia' : 'Pronto!',
      lock: this.lock((x) => x === slot), hint: !foe ? 'Mande o link para um amigo.' : me.ready ? `Esperando ${foe.name}…` : foe.ready ? `${foe.name} já está pronto.` : slot === 1 ? `${foe.name} escolhe a arena.` : '',
    });
  }

  // ---- história em dupla
  private sendPlan(dungeon: DungeonId, fire: boolean): void { const { run } = progress; this.room?.send({ t: 'plan', dungeon, boons: packed(progress), save: fire && run?.dungeon === dungeon ? run.save : null }); }
  private showDen(v: LobbyView, slot: 0 | 1): void {
    const mate = v.players[slot === 0 ? 1 : 0]; this.story.crewmate(mate?.online ? mate.name : null);
    if (!v.plan) { if (this.plan && slot === 0) this.sendPlan(this.plan, true); return; }
    this.plan = null;
    if (v.phase === 'match' || this.story.settling) return;
    if (!this.den) {
      const room = this.room!, link = `${location.origin}/?sala=${room.code}`;
      this.story.stop(); this.leaveArena();
      const den = new StoryRoom(this.assets, room.code, () => progress, { plan: (d, fire) => this.sendPlan(d, fire), begin: () => room.send({ t: 'begin' }), copy: (done) => void navigator.clipboard?.writeText(link).then(done), back: () => { room.leave(); this.menu(); } });
      this.screen(den.el); this.den = den; room.pick('necromante', true);
      if (slot === 0 && v.phase === 'lobby') this.sendPlan(v.plan.dungeon, true); // a fogueira e os livros podem ter mudado
    }
    this.den.update(v.plan, v.players, slot);
  }
  /** Do fim do capítulo de volta à sala. Se a outra pessoa já voltou, a sala está aberta. */
  private backToDen(): void {
    const { room, lobby } = this; if (!room || !lobby) { this.menu(); return; }
    this.story.stop(); if (lobby.phase === 'over') room.send({ t: 'again', want: 'sala' }); else this.showDen(lobby, room.slot);
  }

  private buildLobby(): void {
    const room = this.room!, link = `${location.origin}/?sala=${room.code}`;
    const copy = h('button', { class: 'link', onclick: () => { void navigator.clipboard?.writeText(link).then(() => { copy.textContent = 'Copiado!'; setTimeout(() => { copy.textContent = 'Copiar link'; }, 1500); }); } }, 'Copiar link');
    const mine = (): { mage: MageId; ready: boolean } => { const p = this.lobby!.players[room.slot]!; return { mage: p.mage, ready: p.ready }; };
    const sel = new SelectScreen(this.assets, h('div', { class: 'room' }, h('output', { 'data-testid': 'code' }, room.code), copy), {
      mage: (_s, id) => room.pick(id, false), map: (map) => room.send({ t: 'map', map }), action: () => room.pick(mine().mage, !mine().ready), back: () => { room.leave(); this.menu(); },
    });
    this.openSelect(sel);
  }

  private rematchStatus(v: LobbyView, slot: 0 | 1): void {
    if (!this.res) return;
    const me = v.players[slot], foe = v.players[slot === 0 ? 1 : 0];
    this.res.status(!foe ? 'O rival saiu. "Trocar mago" volta para a sala.' : !foe.online ? `${foe.name} caiu.` : me?.again ? `Esperando ${foe.name}…` : foe.again ? `${foe.name} quer revanche!` : '', !foe || !!me?.again);
  }

  // ---- arena
  private enterArena(s: Session, map: MapId, kinds: [MageId, MageId]): void {
    this.session = s; this.ended = false; this.stats = { damage: [0, 0], casts: [0, 0] };
    this.scene.show(s, s.viewer === null ? map : null);
    const rs = s.frame(performance.now())!;
    const keys = s.viewer === null ? ([0, 1] as const).map((seat) => ({ seat, labels: this.labelsFor(seat) })) : [{ seat: s.viewer, labels: this.labelsFor(s.viewer) }];
    const hud = new Hud(this.assets, rs.s, s.names, keys, () => this.togglePause());
    this.veil.set(0);
    this.screen(hud.el); this.hud = hud;
    if (s.viewer !== null) this.fingers();
    if (rs.s.phase === 'countdown' && rs.s.round === 1 && rs.s.pt > COUNTDOWN * 0.8) { this.versus = new Versus(this.assets, kinds, s.names); hud.hushed = true; this.ui.append(this.versus.el); sfx('versus'); enterSound(kinds[0], -1); enterSound(kinds[1], 1); }
    (document.activeElement as HTMLElement | null)?.blur(); this.controls.enabled = true; this.relabel();
    if (s.viewer === null) for (const seat of [0, 1] as const) { const p = padOf(this.controls.seats.who[seat]); if (p !== null && !this.controls.pads.pad(p)) this.waitFor(seat); }
    playMusic(MAPS[map].music);
    document.title = `${MAGES[kinds[0]].name} x ${MAGES[kinds[1]].name} · BattleMages`;
  }

  private fingers(): void { if (hasTouch()) { this.pad = new TouchPad(this.controls); this.ui.append(this.pad.el); } }

  // ---- história
  private enterStory(s: StoryPlay, hud: StoryHud): void {
    this.session = s; this.ended = false; this.scene.show(s); this.veil.set(0);
    this.screen(hud.el); this.hud = hud;
    this.fingers();
    this.seatGuest(); this.controls.enabled = true; this.relabel(); document.title = 'História · BattleMages';
  }
  /** Cena ou janela da história. Golpes que ainda vinham da luta não escolhem nada nela. */
  private overlayStory(el: HTMLElement): void { this.controls.enabled = false; this.deaf = performance.now() + 700; this.ui.append(el); if (!el.classList.contains('cine')) focusMain(el); }
  private basics(): (string | Node)[] {
    const p = this.controls.pads.pad(this.controls.using === 'keys' ? null : this.controls.using);
    if (p?.ready) return ['Ande com o analógico esquerdo, mire com o direito e ataque com ', h('kbd', {}, this.labelsFor(0)[0] ?? ''), '.'];
    return [hasTouch() ? 'Ande com o polegar esquerdo e segure o direito para atacar. A mira procura o inimigo; arraste para escolher outro.' : 'Ande com WASD, mire com o mouse e ataque com o clique.'];
  }
  /** Magos que esta pessoa ainda não salvou. Vale para os lugares dela; o bot luta com qualquer um. */
  private lock(mine: (seat: Place) => boolean): (seat: Place, id: MageId) => string | null {
    const free = myMages(); return (seat, id) => (!mine(seat) || free.includes(id) ? null : `Capítulo ${CHAPTERS.find((c) => c.frees === id)?.n ?? '?'}`);
  }

  private togglePause(): void {
    if (this.story.busy || !this.hud || this.ended || this.lost !== null) return;
    const local = this.session instanceof LocalSession ? this.session : null, far = this.session instanceof OnlineStorySession ? this.session : null; // em dupla, a pausa de um para os dois
    const close = (): void => { this.pausePanel?.remove(); this.pausePanel = null; this.controls.enabled = true; if (local) local.paused = false; far?.hold(false); };
    if (this.pausePanel) { close(); return; }
    if (local) local.paused = true; far?.hold(true);
    this.controls.enabled = false;
    this.pausePanel = options(close, () => { this.room?.leave(); this.room = null; this.menu(); }, { open: () => this.padScreen(this.controls.using === 'keys' ? null : this.controls.using) }, this.measures(), this.guestButton(close));
    this.ui.append(this.pausePanel); focusMain(this.pausePanel);
  }

  /** Vibração curta: dano forte, acerto leve, suprema longa. */
  private shake(seat: number, strong: number, weak: number, ms: number): void {
    if (!settings.rumble || !this.controls.enabled) return;
    const v = this.session?.viewer ?? null; if (strong && this.pad && this.controls.using === 'keys' && seat === v) { navigator.vibrate?.(Math.min(120, ms / 2)); return; }
    const i = this.session?.story ? this.storyPad(seat as Place) : v === null ? padOf(this.controls.seats.who[seat as Place]) : seat === v && this.controls.using !== 'keys' ? this.controls.using : null;
    if (i !== null) this.controls.pads.rumble(i, strong, weak, ms);
  }
  private heard(e: SimEvent): void {
    this.story.heard(e);
    if (e.k === 'foehit' && e.dmg >= 5 && this.tale) this.shake(this.tale.lead, 0, 0.2, 40);
    if (e.k === 'hit') { const p = Math.min(1, 0.25 + e.dmg / 40); this.shake(e.m, p, p * 0.6, 90 + e.dmg * 4); if (!this.session?.story) this.shake(e.m === 0 ? 1 : 0, 0, 0.25, 50); }
    if (e.k === 'cast' && e.slot === 4) { this.shake(0, 0.6, 0.8, 380); this.shake(1, 0.6, 0.8, 380); }
    if (e.k === 'hit') { this.stats.damage[e.m === 0 ? 1 : 0] += e.dmg; }
    if (e.k === 'cast') this.stats.casts[e.m as 0 | 1]++;
    if (e.k !== 'phase' || !this.hud) return;
    const v = this.session?.viewer ?? null;
    if (e.p === 'fight') { this.hud.announce('Lutem!', '', 800); sfx('go'); }
    if (e.p === 'roundEnd') {
      if (e.w < 0) this.hud.announce('Empate', '', 2200);
      else if (v === null) { this.hud.announce(`${this.session!.names[e.w as 0 | 1]} venceu`, 'good', 2200); sfx('win'); }
      else { const won = e.w === v; this.hud.announce(won ? 'Rodada ganha' : 'Rodada perdida', won ? 'good' : 'bad', 2200); sfx(won ? 'win' : 'lose'); }
    }
  }

  private finish(rs: RenderState): void {
    const s = this.session!, { s: st } = rs, w = (st.winner === 1 ? 1 : 0) as 0 | 1;
    // Online, espera a palavra do servidor para saber se foi luta ou abandono.
    if (this.room && !this.onlineOver) return;
    this.ended = true;
    const won = s.viewer === null || w === s.viewer, left = this.onlineOver?.reason === 'abandono';
    const r = result(this.assets, {
      title: s.viewer === null ? `${s.names[w]} venceu!` : won ? 'Vitória!' : 'Derrota', sub: left ? (won ? 'O rival abandonou a partida.' : 'Você ficou fora tempo demais.') : `${MAGES[st.mages[w].kind].name} venceu na arena ${MAPS[st.map].name}.`,
      winner: w, mages: [st.mages[0].kind, st.mages[1].kind], names: s.names, score: [...st.score], damage: this.stats.damage, casts: this.stats.casts, good: won,
    }, {
      again: () => { if (this.room) this.room.send({ t: 'again', want: 'revanche' }); else this.fightLocal(s.names); },
      change: () => { if (this.room) this.room.send({ t: 'again', want: 'sala' }); else this.choose(this.offline); },
      menu: () => { this.room?.leave(); this.menu(); },
    });
    this.veil.set(0.82, MAGES[st.mages[w].kind].color); this.controls.enabled = false;
    this.deaf = performance.now() + 900;
    this.screen(r.el); this.res = r; this.moving = r;
    document.title = 'BattleMages';
    if (this.room && this.lobby) this.rematchStatus(this.lobby, this.room.slot);
  }

  /** O que o celular pede ao jogo. */
  readonly phone: PhoneHost = {
    hidden: () => { restAudio(true); if ((this.session instanceof LocalSession || this.tale) && this.hud && !this.pausePanel) this.togglePause(); },
    shown: () => restAudio(false),
    busy: () => !!this.hud || this.story.busy || !!this.versus,
    back: () => {
      if (this.hud && !this.ended) { if (this.story.watching) this.story.press(); else if (this.nav.top && this.nav.top !== this.hud.el) this.nav.back(); else this.togglePause(); return true; }
      if (this.nav.top?.matches('.menu')) return false;
      this.nav.back(); return true;
    },
  };

  /** Só leitura, para os testes de ponta a ponta e para depurar com ?debug. */
  inspect(): unknown { const rs = this.session?.frame(performance.now()); return rs && { s: rs.s, viewer: this.session!.viewer, online: !!this.room, rtt: this.room?.session?.rtt }; }
}
