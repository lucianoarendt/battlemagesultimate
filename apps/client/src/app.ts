import type { MapChoice } from '@bm/protocol';
import { type BotLevel, COUNTDOWN, MAGES, MAGE_IDS, MAPS, MAP_IDS, type MageId, type MapId, type SimEvent, botInput, createBot, ultReady } from '@bm/sim';
import { playMusic } from './audio/music.ts';
import { enterSound, sfx } from './audio/sfx.ts';
import { applyVolume } from './audio/synth.ts';
import { LocalSession } from './game/local-session.ts';
import type { InputSource, RenderState, Session } from './game/session.ts';
import { Controls, DUO_LABELS, SOLO_LABELS } from './input/controls.ts';
import { hasTouch, touchPad } from './input/touch.ts';
import { type LobbyView, RoomClient, createRoom, quickMatch } from './net/room-client.ts';
import type { Assets } from './render/assets.ts';
import { Scene } from './render/scene.ts';
import { saveSettings, settings } from './settings.ts';
import { clear, h } from './ui/dom.ts';
import { Hud } from './ui/hud.ts';
import { type ResultScreen, type Ticking, mainMenu, options, result, waiting } from './ui/menus.ts';
import { focusMain, installNav } from './ui/nav.ts';
import { type Seat, SelectScreen } from './ui/select.ts';
import { Veil } from './ui/veil.ts';
import { Versus } from './ui/versus.ts';

const FAIL: Record<string, string> = {
  versao: 'O jogo foi atualizado. Recarregue a página.', 'sala-cheia': 'Essa sala já tem dois magos.', 'sala-inexistente': 'Sala não encontrada. Confira o código.',
  substituido: 'Você entrou nesta sala por outra aba.', rede: 'Não deu para falar com o servidor.', invalida: 'Algo deu errado na sala.',
};
const LEVEL_NAMES: Record<BotLevel, string> = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil' };
const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
const seed = (): number => Math.floor(Math.random() * 2 ** 31);
type Offline = 'treino' | 'duo';

/** Costura telas, partida e rede. Uma tela por vez em `ui`; atrás dela, o véu de névoa e a arena. */
export class App {
  readonly scene: Scene;
  private readonly ui: HTMLElement;
  private readonly assets: Assets;
  private readonly controls: Controls;
  private room: RoomClient | null = null;
  private lobby: LobbyView | null = null;
  private readonly veil = new Veil();
  /** Tela com retrato animado que está aberta. */
  private moving: Ticking | null = null;
  private versus: Versus | null = null;
  private select: SelectScreen | null = null;
  private hud: Hud | null = null;
  private res: ResultScreen | null = null;
  private pausePanel: HTMLElement | null = null;
  private stopQueue: (() => void) | null = null;
  private pad: { el: HTMLElement; dispose: () => void } | null = null;
  private session: Session | null = null;
  private stats = { damage: [0, 0] as [number, number], casts: [0, 0] as [number, number] };
  private picks: { mages: [MageId, MageId]; map: MapChoice; level: BotLevel } = { mages: ['necromante', 'roberson'], map: 'floresta', level: 'normal' };
  private offline: Offline = 'treino';
  private ended = false;
  private onlineOver: { winner: 0 | 1; reason: 'luta' | 'abandono' } | null = null;

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement, assets: Assets) {
    this.ui = ui; this.assets = assets; ui.before(this.veil.el);
    this.scene = new Scene(canvas, assets);
    this.controls = new Controls(canvas);
    this.controls.toWorld = (x, y) => this.scene.toWorld(x, y);
    this.scene.onEvent = (e) => this.heard(e);
    installNav(ui, () => !this.controls.enabled);
    addEventListener('pointerdown', () => this.versus?.skip());
    addEventListener('keydown', (e) => {
      if (!e.repeat) this.versus?.skip();
      if (e.target instanceof HTMLInputElement) return;
      if (e.code === 'Escape' && !e.defaultPrevented && this.hud) this.togglePause();
      if (e.code === 'KeyN') { saveSettings({ muted: !settings.muted }); applyVolume(); }
    });
  }

  start(): void {
    const query = new URLSearchParams(location.search), code = query.get('sala');
    if (query.has('demo')) this.demo(); else if (code) this.enterRoom(code.toUpperCase()); else this.menu();
  }

  frame(now: number, dt: number): RenderState | null {
    const rs = this.scene.render(now, dt);
    this.veil.tick(dt); this.moving?.tick(dt);
    if (this.versus && !this.versus.tick(dt)) { this.versus = null; this.scene.arrive(); if (this.hud) this.hud.hushed = false; }
    if (rs?.s.phase === 'matchEnd' && this.showcase) this.demo();
    if (rs && this.hud) { this.hud.update(rs.s); this.pad?.el.classList.toggle('charged', rs.s.mages.some((m, i) => i === this.session?.viewer && ultReady(m))); if (rs.s.phase === 'matchEnd' && !this.ended) this.finish(rs); }
    return rs;
  }

  // ---- telas
  private screen(...els: HTMLElement[]): void {
    clear(this.ui); this.select = null; this.hud = null; this.res = null; this.pausePanel = null; this.moving = null; this.versus = null;
    this.pad?.dispose(); this.pad = null; this.controls.enabled = false;
    this.ui.append(...els); if (els[0]) focusMain(els[0]);
  }
  /** Sai da arena para as telas de névoa. */
  private leaveArena(): void { this.session = null; this.scene.show(null); this.veil.set(1); playMusic(0); }

  menu(message: string | null = null): void {
    this.room?.dispose(); this.room = null; this.lobby = null; this.stopQueue?.(); this.stopQueue = null;
    history.replaceState(null, '', location.pathname);
    this.leaveArena();
    const m = mainMenu(this.assets, {
      quick: () => this.quick(), create: () => void this.create(), join: (c) => this.enterRoom(c),
      training: () => this.choose('treino'), duo: () => this.choose('duo'),
      options: () => { const o = options(() => { o.remove(); focusMain(m.el); }, null); this.ui.append(o); focusMain(o); }, color: (c) => this.veil.set(1, '#463c86', c),
    }, message);
    this.screen(m.el); this.moving = m;
  }

  /** Com ?demo no endereço: dois bots lutam sem parar, sem interface. Serve para gravar imagens. */
  private showcase = false;
  private demo(): void {
    this.showcase = true; this.veil.set(0); this.screen();
    const bots = [createBot(seed(), 'dificil'), createBot(seed(), 'dificil')] as const, map = pick(MAP_IDS), a = pick(MAGE_IDS);
    let s: LocalSession | null = null;
    const src = (i: 0 | 1): InputSource => () => botInput(bots[i], s!.state, i);
    s = new LocalSession({ map, mages: [a, pick(MAGE_IDS.filter((m) => m !== a))], seed: seed(), names: ['', ''], viewer: null, sources: [src(0), src(1)] });
    this.session = s; this.scene.show(s);
  }

  private quick(): void {
    this.screen(waiting('Procurando rival…', () => this.menu()));
    this.stopQueue = quickMatch((code) => { this.stopQueue = null; this.enterRoom(code); }, () => { this.stopQueue = null; this.menu(FAIL['rede']); });
  }
  private async create(): Promise<void> {
    this.screen(waiting('Abrindo sala…', () => this.menu()));
    try { this.enterRoom(await createRoom()); } catch { this.menu(FAIL['rede']); }
  }

  // ---- treino e dois no teclado
  private choose(mode: Offline): void {
    this.offline = mode;
    this.leaveArena();
    const levels = h('div', { class: 'levels', role: 'group', 'aria-label': 'Nível do bot' }), drawLevels = (): void => { clear(levels); for (const l of ['facil', 'normal', 'dificil'] as const) levels.append(h('button', { class: this.picks.level === l ? 'on' : '', 'aria-pressed': String(this.picks.level === l), 'data-level': l, onclick: () => { this.picks.level = l; drawLevels(); } }, LEVEL_NAMES[l])); };
    drawLevels();
    const names: [string, string] = mode === 'duo' ? ['Jogador 1', 'Jogador 2'] : [settings.name.trim() || 'Você', 'Bot'];
    const refresh = (): void => sel.update({ seats: [{ name: names[0], mage: this.picks.mages[0], ready: true }, { name: names[1], mage: this.picks.mages[1], ready: true }], mine: [0, 1], map: this.picks.map, canMap: true, action: 'Lutar!', hint: '' });
    const sel = new SelectScreen(this.assets, mode === 'treino' ? levels : null, {
      mage: (seat, id) => { this.picks.mages[seat] = id; refresh(); }, map: (id) => { this.picks.map = id; refresh(); }, action: () => this.fightLocal(names), back: () => this.menu(),
    });
    this.openSelect(sel); refresh();
  }

  private openSelect(sel: SelectScreen): void {
    sel.onColors = (a, b) => this.veil.set(1, a, b);
    this.screen(sel.el); this.select = sel; this.moving = sel;
  }

  private fightLocal(names: [string, string]): void {
    const duo = this.offline === 'duo', bot = createBot(seed(), this.picks.level), map: MapId = this.picks.map === 'sorteio' ? pick(MAP_IDS) : this.picks.map;
    let s: LocalSession | null = null;
    const foe: InputSource = duo ? this.controls.duo(1) : () => botInput(bot, s!.state, 1);
    s = new LocalSession({ map, mages: [...this.picks.mages], seed: seed(), names, viewer: duo ? null : 0, sources: [duo ? this.controls.duo(0) : this.controls.solo, foe] });
    this.enterArena(s, map, s.state.mages.map((m) => m.kind) as [MageId, MageId]);
  }

  // ---- sala online
  private enterRoom(code: string): void {
    this.leaveArena();
    this.screen(waiting('Entrando na sala…', () => this.menu()));
    history.replaceState(null, '', `?sala=${code}`);
    this.room?.dispose();
    this.room = new RoomClient(code, settings.name.trim() || 'Mago', this.controls.solo, {
      lobby: (v, slot) => this.showLobby(v, slot),
      match: (s) => { this.onlineOver = null; this.pendingOnline = s; },
      over: (winner, reason) => { this.onlineOver = { winner, reason }; },
      pause: (p) => { const n = this.lobby?.players.find((_, i) => i !== this.room?.slot)?.name ?? 'O rival'; this.hud?.notice(p && !p.mine ? `${n} caiu. Esperando ${p.left} s…` : null); },
      reconnecting: (on) => this.hud?.notice(on ? 'Conexão perdida. Tentando voltar…' : null),
      failed: (c) => { this.room = null; this.menu(FAIL[c] ?? FAIL['rede']!); },
    });
  }
  private pendingOnline: Session | null = null;
  /** A arena só abre quando chega o primeiro estado do servidor. */
  pollOnline(): void {
    const s = this.pendingOnline, auth = this.room?.session?.authoritative;
    if (!s || !auth || s !== this.room?.session) return;
    this.pendingOnline = null;
    this.enterArena(s, auth.map, [auth.mages[0].kind, auth.mages[1].kind]);
  }

  private showLobby(v: LobbyView, slot: 0 | 1): void {
    this.lobby = v;
    if (v.phase === 'over') { this.rematchStatus(v, slot); return; }
    if (v.phase !== 'lobby') return;
    if (!this.select) { this.leaveArena(); this.buildLobby(); }
    const me = v.players[slot]!, foe = v.players[slot === 0 ? 1 : 0], [a, b] = v.players;
    const seat = (p: typeof foe): Seat | null => p ? { name: p.name, mage: p.mage, ready: p.ready, ...(p.online ? {} : { note: 'caiu' }) } : null;
    this.select!.update({
      seats: [seat(a), seat(b)], mine: me.ready ? [] : [slot], map: v.map, canMap: slot === 0 && !me.ready, action: me.ready ? 'Mudar de ideia' : 'Pronto!',
      hint: !foe ? 'Mande o link para um amigo.' : me.ready ? `Esperando ${foe.name}…` : foe.ready ? `${foe.name} já está pronto.` : slot === 1 ? `${foe.name} escolhe a arena.` : '',
    });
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
    const keys = s.viewer === null ? ([0, 1] as const).map((seat) => ({ seat, labels: DUO_LABELS[seat] })) : [{ seat: s.viewer, labels: hasTouch() ? ['', '1', '2', '3', '4'] : SOLO_LABELS }];
    const hud = new Hud(this.assets, rs.s, s.names, keys, () => this.togglePause());
    this.veil.set(0);
    this.screen(hud.el); this.hud = hud;
    if (hasTouch() && s.viewer !== null) { this.pad = touchPad(this.controls); this.ui.append(this.pad.el); }
    if (rs.s.phase === 'countdown' && rs.s.round === 1 && rs.s.pt > COUNTDOWN * 0.8) { this.versus = new Versus(this.assets, kinds, s.names); hud.hushed = true; this.ui.append(this.versus.el); sfx('versus'); enterSound(kinds[0], -1); enterSound(kinds[1], 1); }
    this.controls.enabled = true;
    playMusic(MAPS[map].music);
    document.title = `${MAGES[kinds[0]].name} x ${MAGES[kinds[1]].name} · BattleMages`;
  }

  private togglePause(): void {
    if (!this.hud || this.ended) return;
    const local = this.session instanceof LocalSession ? this.session : null;
    const close = (): void => { this.pausePanel?.remove(); this.pausePanel = null; this.controls.enabled = true; if (local) local.paused = false; };
    if (this.pausePanel) { close(); return; }
    if (local) local.paused = true;
    this.controls.enabled = false;
    this.pausePanel = options(close, () => { this.room?.leave(); this.room = null; this.menu(); });
    this.ui.append(this.pausePanel); focusMain(this.pausePanel);
  }

  private heard(e: SimEvent): void {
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
    this.screen(r.el); this.res = r; this.moving = r;
    document.title = 'BattleMages';
    if (this.room && this.lobby) this.rematchStatus(this.lobby, this.room.slot);
  }

  /** Só leitura, para os testes de ponta a ponta e para depurar com ?debug. */
  inspect(): unknown { const rs = this.session?.frame(performance.now()); return rs && { s: rs.s, viewer: this.session!.viewer, online: !!this.room, rtt: this.room?.session?.rtt }; }
}
