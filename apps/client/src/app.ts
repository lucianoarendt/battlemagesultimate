import type { MapChoice } from '@bm/protocol';
import { type BotLevel, MAGES, MAGE_IDS, MAPS, MAP_IDS, type MageId, type MapId, type SimEvent, botInput, createBot } from '@bm/sim';
import { playMusic } from './audio/music.ts';
import { sfx } from './audio/sfx.ts';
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
import { type ResultScreen, mainMenu, options, result, waiting } from './ui/menus.ts';
import { type SelectState, SelectScreen } from './ui/select.ts';

const FAIL: Record<string, string> = {
  versao: 'O jogo foi atualizado. Recarregue a página.', 'sala-cheia': 'Essa sala já tem dois magos.', 'sala-inexistente': 'Sala não encontrada. Confira o código.',
  substituido: 'Você entrou nesta sala por outra aba.', rede: 'Não deu para falar com o servidor.', invalida: 'Algo deu errado na sala.',
};
const LEVEL_NAMES: Record<BotLevel, string> = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil' };
const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
const seed = (): number => Math.floor(Math.random() * 2 ** 31);
type Offline = 'treino' | 'duo';

/** Costura telas, partida e rede. Uma tela por vez em `ui`; a arena fica sempre atrás. */
export class App {
  readonly scene: Scene;
  private readonly ui: HTMLElement;
  private readonly assets: Assets;
  private readonly controls: Controls;
  private room: RoomClient | null = null;
  private lobby: LobbyView | null = null;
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
    this.ui = ui; this.assets = assets;
    this.scene = new Scene(canvas, assets);
    this.controls = new Controls(canvas);
    this.controls.toWorld = (x, y) => this.scene.toWorld(x, y);
    this.scene.onEvent = (e) => this.heard(e);
    addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.code === 'Escape' && this.hud) this.togglePause();
      if (e.code === 'KeyN') { saveSettings({ muted: !settings.muted }); applyVolume(); }
    });
  }

  start(): void {
    const code = new URLSearchParams(location.search).get('sala');
    if (code) this.enterRoom(code.toUpperCase()); else this.menu();
  }

  frame(now: number, dt: number): RenderState | null {
    const rs = this.scene.render(now, dt);
    this.select?.tick(dt); this.res?.tick(dt);
    if (rs && this.hud) { this.hud.update(rs.s); if (rs.s.phase === 'matchEnd' && !this.ended) this.finish(rs); }
    return rs;
  }

  // ---- telas
  private screen(...els: HTMLElement[]): void {
    clear(this.ui); this.select = null; this.hud = null; this.res = null; this.pausePanel = null;
    this.pad?.dispose(); this.pad = null; this.controls.enabled = false;
    this.ui.append(...els);
  }

  menu(message: string | null = null): void {
    this.room?.dispose(); this.room = null; this.lobby = null; this.stopQueue?.(); this.stopQueue = null;
    history.replaceState(null, '', location.pathname);
    this.demo();
    this.screen(mainMenu({
      quick: () => this.quick(), create: () => void this.create(), join: (c) => this.enterRoom(c),
      training: () => this.choose('treino'), duo: () => this.choose('duo'),
      options: () => { const o = options(() => o.remove(), null); this.ui.append(o); },
    }, message));
  }

  /** Dois bots lutam atrás do menu. */
  private demo(): void {
    const bots = [createBot(seed(), 'dificil'), createBot(seed(), 'dificil')] as const, map = pick(MAP_IDS), a = pick(MAGE_IDS);
    let s: LocalSession | null = null;
    const src = (i: 0 | 1): InputSource => () => botInput(bots[i], s!.state, i);
    s = new LocalSession({ map, mages: [a, pick(MAGE_IDS.filter((m) => m !== a))], seed: seed(), names: ['', ''], viewer: null, sources: [src(0), src(1)] });
    this.session = s; this.scene.show(s); playMusic(0);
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
    if (this.session && this.session.viewer !== null) this.demo();
    const levels = h('div', { class: 'tabs' }), drawLevels = (): void => { clear(levels); for (const l of ['facil', 'normal', 'dificil'] as const) levels.append(h('button', { class: `btn ${this.picks.level === l ? 'on' : ''}`, 'data-level': l, onclick: () => { this.picks.level = l; drawLevels(); } }, LEVEL_NAMES[l])); };
    drawLevels();
    const names: [string, string] = mode === 'duo' ? ['Jogador 1', 'Jogador 2'] : [settings.name.trim() || 'Você', 'Bot'];
    const refresh = (): void => sel.update({ seats: [{ name: names[0], mage: this.picks.mages[0], ready: true, note: ' ' }, { name: names[1], mage: this.picks.mages[1], ready: true, note: ' ' }], mine: [0, 1], map: this.picks.map, canMap: true, action: 'Lutar!' });
    const sel = new SelectScreen(this.assets, mode === 'duo' ? 'Dois no teclado' : 'Treino', mode === 'treino' ? levels : null, {
      mage: (seat, id) => { this.picks.mages[seat] = id; refresh(); }, map: (id) => { this.picks.map = id; refresh(); }, action: () => this.fightLocal(names), back: () => this.menu(),
    });
    this.screen(sel.el); this.select = sel; refresh();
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
    this.demo();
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
    if (!this.select) { this.demo(); this.buildLobby(); }
    const me = v.players[slot]!, foe = v.players[slot === 0 ? 1 : 0], seat = (p: typeof me): SelectState['seats'][0] => ({ name: p.name, mage: p.mage, ready: p.ready, ...(p.online ? {} : { note: 'caiu' }) });
    const [a, b] = v.players;
    this.select!.update({ seats: a ? [seat(a), b && seat(b)] : [{ name: 'Esperando…', mage: 'necromante', ready: false }, b && seat(b)], mine: me.ready ? [] : [slot], map: v.map, canMap: slot === 0 && !me.ready, action: me.ready ? (foe ? 'Esperando rival… (desistir)' : 'Esperando rival entrar…') : 'Pronto!' });
  }

  private buildLobby(): void {
    const room = this.room!, link = `${location.origin}/?sala=${room.code}`;
    const copy = h('button', { class: 'btn', onclick: () => { void navigator.clipboard?.writeText(link).then(() => { copy.textContent = 'Copiado!'; setTimeout(() => { copy.textContent = 'Copiar link'; }, 1500); }); } }, 'Copiar link');
    const mine = (): { mage: MageId; ready: boolean } => { const p = this.lobby!.players[room.slot]!; return { mage: p.mage, ready: p.ready }; };
    const sel = new SelectScreen(this.assets, 'Sala', h('div', { class: 'room' }, h('output', { 'data-testid': 'code' }, room.code), copy), {
      mage: (_s, id) => room.pick(id, false), map: (map) => room.send({ t: 'map', map }), action: () => room.pick(mine().mage, !mine().ready), back: () => { room.leave(); this.menu(); },
    });
    this.screen(sel.el); this.select = sel;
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
    this.screen(hud.el); this.hud = hud;
    if (hasTouch() && s.viewer !== null) { this.pad = touchPad(this.controls); this.ui.append(this.pad.el); }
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
    this.ui.append(this.pausePanel);
  }

  private heard(e: SimEvent): void {
    if (e.k === 'hit') { this.stats.damage[e.m === 0 ? 1 : 0] += e.dmg; }
    if (e.k === 'cast') this.stats.casts[e.m as 0 | 1]++;
    if (e.k !== 'phase' || !this.hud) return;
    const v = this.session?.viewer ?? null;
    if (e.p === 'fight') { this.hud.announce('LUTEM!', '', 800); sfx('go'); }
    if (e.p === 'roundEnd') {
      if (e.w < 0) this.hud.announce('EMPATE', '', 2200);
      else if (v === null) { this.hud.announce(`${this.session!.names[e.w as 0 | 1]} venceu`, 'good', 2200); sfx('win'); }
      else { const won = e.w === v; this.hud.announce(won ? 'RODADA GANHA' : 'RODADA PERDIDA', won ? 'good' : 'bad', 2200); sfx(won ? 'win' : 'lose'); }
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
    this.screen(r.el); this.res = r;
    document.title = 'BattleMages';
    if (this.room && this.lobby) this.rematchStatus(this.lobby, this.room.slot);
  }

  /** Só leitura, para os testes de ponta a ponta e para depurar com ?debug. */
  inspect(): unknown { const rs = this.session?.frame(performance.now()); return rs && { s: rs.s, viewer: this.session!.viewer, online: !!this.room, rtt: this.room?.session?.rtt }; }
}
