import { TILE, CHAPTERS, type DungeonId, MAGES, MAPS, type MageId, RELICS, type SimEvent, type StorySave, TICK_RATE, type StoryBeat, dungeonMap, dungeonOf, maxHp } from '@bm/sim';
import { playMusic } from '../audio/music.ts';
import { sfx } from '../audio/sfx.ts';
import { OnlineStorySession } from '../game/online-story.ts';
import type { InputSource, StoryPlay } from '../game/session.ts';
import { StorySession } from '../game/story-session.ts';
import type { UiAct } from '../input/pads.ts';
import type { Assets } from '../render/assets.ts';
import { settings } from '../settings.ts';
import { BACKDROPS } from '../ui/backdrop.ts';
import { ChapterMap, HALL_STOP } from '../ui/chapter-map.ts';
import { Cine } from '../ui/cine.ts';
import { h } from '../ui/dom.ts';
import { shelfPanel } from '../ui/estante.ts';
import { type Ticking, waiting } from '../ui/menus.ts';
import { HALL_SHEETS, Santuario } from '../ui/santuario.ts';
import { ELAS, StoryHud } from '../ui/story-hud.ts';
import { askPanel, chapterEnd, fallen, lastScreen, letterPanel, whatNext } from '../ui/story-screens.ts';
import { PLAN, packed, progress, saveProgress } from './progress.ts';
import { ONCE_MORE } from './gramado-falas.ts';
import { ANSWER, type Desk, LawnScript, paired } from './gramado-modo.ts';
import { INSTEAD, MOMENTS, type Moment, type Said, TALES, type Tale, idleSheets, openingSheets, sheetsFor } from './tales.ts';

/** O que a história pede a quem costura as telas. */
export interface Host {
  readonly assets: Assets; readonly solo: InputSource;
  /** Troca a tela inteira. */ show(el: HTMLElement, moving?: Ticking): void;
  /** Põe uma janela por cima da luta parada. */ over(el: HTMLElement): void;
  arena(s: StoryPlay, hud: StoryHud): void;
  /** Na dungeon, uma segunda pessoa pode entrar. */ crew(on: boolean): void;
  /** O botão de trocar de mago. */ swapLabel(): string | Node;
  /** Liga ou desliga os comandos de luta. */ control(on: boolean): void;
  /** O nome do botão de cada magia no aparelho em uso, por quem conduz o herói ou pela segunda pessoa. */ labels(seat?: 0 | 1): (string | Node)[];
  /** Como se anda, mira e ataca no aparelho em uso. */ basics(): (string | Node)[];
  /** A pessoa anda com o mago fora da luta: confirmar e voltar vão para `act`. */ roam(act: (a: UiAct) => void): void;
  /** Para onde ela empurra. */ stroll(): [number, number];
  /** O botão de confirmar no aparelho em uso. */ okLabel(): string | Node;
  /** Abre uma sala para jogar este capítulo com um amigo. */ online(dungeon: DungeonId): void;
  /** Uma luta no gramado: duas pessoas neste aparelho ou, só com o toque, contra o Tales. */ rematch(): void;
  leave(): void; menu(): void; pause(): void;
}
/** A sala de quem joga em dupla pela rede. */
export interface Pair { /** Dono da sala: a fogueira é guardada no navegador dele. */ owner: boolean; /** Tentar de novo. */ again(): void; /** Voltar à sala. */ room(): void; /** Sair dela. */ quit(): void }

/** O que cada guarda lembra quando o Beijo pega, na ordem das portas. */
const HOMEWARD = ['A minha mãe está sozinha desde domingo. Pode passar, que eu vou para casa.', 'Eu tenho um irmão! Como é que eu fui esquecer de sentir falta dele?', 'Deixei o meu cachorro no balcão. Ele veio comigo até a porta, abanando o rabo.'] as const;
const NAMED = (id: MageId): string => `${ELAS.has(id) ? 'a' : 'o'} ${MAGES[id].name}`;
/** Conduz a história: mapa, cenas, tentativas na dungeon e o que cada acontecimento mostra na tela. */
export class StoryMode {
  private readonly host: Host;
  private session: StoryPlay | null = null;
  private pair: Pair | null = null;
  /** Quem joga junto pela rede, e a tentativa em curso. */
  private mate: string | null = null; private run = 0;
  /** A última tentativa cujo fim já apareceu aqui. */ private closed = 0;
  /** Já se explicou a Vela nesta tentativa. */ private guided = false;
  /** O que o aviso da dupla diz agora, e há quanto tempo o jogo espera a outra pessoa. */
  private told: string | null = null; private waited = 0;
  private hud: StoryHud | null = null;
  private cine: Cine | null = null;
  private panel: HTMLElement | null = null;
  private hall: Santuario | null = null;
  private queue: { t: number; run: () => void; /** Conversa pelo caminho: se cala quando outra sala começa. */ said?: boolean }[] = [];
  private dungeon: DungeonId = 'cripta';
  /** Fragmentos desta dungeon que já estão no bolso. */
  private banked = 0; private earned = 0; private falls = 0; private spent = 0;
  private get tale(): Tale { return TALES[this.dungeon]; }
  /** O aviso de quase cair já foi dado nesta tentativa. */ private warned = false;
  /** Já se disse, nesta tentativa, o que fazer quando o Ursão se curva. */ private bent = false;
  /** O passo da casa das engrenagens que a dica mostra agora. */ private step = '';
  /** O que só existe no Gramado. */ private lawn: LawnScript | null = null;
  /** A pergunta à segunda pessoa, antes do último duelo. */ private ask: { el: HTMLElement; tick(left: number): void; mine: boolean } | null = null;
  private hintFor = 0; private ticket = 0;
  constructor(host: Host) { this.host = host; }

  /** Uma cena ou janela tomou a tela: a pausa comum não se aplica. */
  get busy(): boolean { return !!this.cine || !!this.panel; }
  get watching(): boolean { return !!this.cine; }
  press(): void { this.cine?.press(); }
  /** Sai de tudo. Chamado sempre que outra parte do jogo assume a tela. */
  stop(): void { this.ticket++; this.pair = null; this.run = 0; this.mate = null; const c = this.cine; this.cine = null; c?.drop(); this.session = null; this.hud = null; this.panel = null; this.hall = null; this.queue = []; this.ask = null; }
  /** A pessoa trocou de aparelho. */
  relabel(): void { this.hall?.relabel(); }

  // ---- em dupla, pela rede
  /** Numa sala online: a partida acabou aqui e a pessoa ainda está vendo o fim. A sala espera. */
  get settling(): boolean { return !!this.pair && (!this.session || !!this.session.state.story!.over); }
  /** Quem está na sala com esta pessoa, ou ninguém. */
  crewmate(name: string | null): void {
    if (name === this.mate) return; const was = this.mate; this.mate = name; if (!this.hud || !this.pair) return;
    this.hud.mate = name ?? 'Seu amigo'; this.hud.announce(name ? `${name} entrou` : `${was} saiu`, 'lugar', 1800);
  }
  /** A sala começou uma tentativa, recomeçou da fogueira ou devolveu à dungeon quem tinha caído da rede. */
  async quest(s: OnlineStorySession, dungeon: DungeonId, mate: string | null, pair: Pair): Promise<void> {
    // Voltou depois do fim: só o vê quem jogava e caiu antes dele. Para os outros, vale a sala.
    if (s.late && (s.run !== this.run || s.run === this.closed)) return;
    const back = s.run === this.run, again = !!this.pair && !!this.hud && this.dungeon === dungeon, was = { banked: this.banked, earned: this.earned, falls: this.falls, spent: this.spent };
    this.stop(); this.pair = pair; this.mate = mate; this.dungeon = dungeon; this.run = s.run;
    if (!again && !await this.fetch()) return;
    const { ticket } = this; while (!s.authoritative) { await new Promise((r) => setTimeout(r, 30)); if (ticket !== this.ticket) return; }
    if (!again && !this.tale.parts) void this.host.assets.ready(this.tale.later);
    const { tick, story } = s.state, start = s.fresh && tick === 0;
    if (!again) this.lawn = null; Object.assign(this, again ? was : { earned: 0, falls: 0, spent: 0 }); if (!back) this.banked = story!.frag;
    if (start && pair.owner) this.forget();
    this.begin(s);
    if (start && !again) this.play('abertura', () => this.play('portao', () => this.hold(false))); else this.hold(false);
    if (this.dungeon === 'cripta' && s.fresh && !s.helper) this.hint(12, ...this.host.basics());
    if (s.late) this.beat('over', story!.over === 'vitoria' ? 1 : 0);
  }
  /** O que a pessoa precisa saber de quem joga com ela: por que o jogo parou, ou por que ela ainda não joga. */
  private tell(dt: number): void {
    const s = this.session; if (!(s instanceof OnlineStorySession) || !this.hud || s.offline) { this.told = null; return; }
    const st = s.state.story!, waits = s.paused && !s.away && !st.over; this.waited = waits ? this.waited + dt : 0; this.hud.watching = s.watching;
    const now = this.ask && !this.ask.mine ? null : this.waited > 0.7 ? `Esperando ${this.mate ?? 'a sala'}…` : !s.watching || this.busy || st.over ? null : paired(s.state) ? 'O duelo é dos dois. Você assiste daqui.' : 'Só um mago luta nesta parte. Você volta logo.';
    if (now !== this.told) { this.told = now; this.hud.notice(now); }
  }
  /** Na primeira vez em que alguém pega a Vela nesta tentativa, conta o que ela faz. */
  private guide(): void {
    const s = this.session, { hud } = this; if (!s || !hud) return; hud.helper = s.helper;
    const st = s.state.story!, on = !!st.wisp && (s.helper || !this.pair); if (!on || this.guided || this.busy) return; this.guided = true;
    const [spark, guard] = this.host.labels(s.helper ? 0 : 1), key = (l: string | Node | undefined): Node => h('kbd', {}, l ?? ''), { ally } = dungeonOf(st);
    this.hint(14, s.helper ? 'Você é a Vela: voa, e nada a acerta. ' : 'Jogador 2 é a Vela: voa, e nada a acerta. ', key(spark), ' solta uma fagulha, e ', key(guard), `, perto do Necromante, amortece o golpe que ele levar.${ally ? ` Depois do resgate, é a vez de jogar com ${NAMED(ally)}.` : ''}`);
  }
  /** Sair da sala, se houver uma, e seguir sozinho. */
  private part(then: () => void): void { this.pair?.quit(); this.pair = null; then(); }

  map(at?: number): void {
    this.stop(); this.host.leave();
    const m = new ChapterMap(this.host.assets, () => progress, { play: (dungeon, fresh) => { this.dungeon = dungeon; void this.enter(fresh); }, online: (dungeon) => this.host.online(dungeon), scenes: (dungeon) => { this.dungeon = dungeon; void this.reel(); }, hall: () => void this.sanctuary(), replay: () => this.map(), back: () => this.host.menu(), save: (p) => saveProgress(p) }, at);
    this.host.show(m.el, m);
  }
  /** A biblioteca. Entra-se pela porta, e dela se volta ao mapa. */
  private async sanctuary(): Promise<void> {
    this.stop(); this.host.leave(); const { host } = this, { ticket } = this, { assets } = host;
    const need = [...HALL_SHEETS, 'mage_necromante']; if (!assets.has(need)) { host.show(waiting('Abrindo o Santuário…', () => this.map(HALL_STOP))); if (!await assets.ready(need)) return; }
    if (ticket !== this.ticket) return;
    const hall = new Santuario({ assets, get: () => progress, save: (p) => saveProgress(p), stroll: () => host.stroll(), okLabel: () => host.okLabel(), leave: () => this.map(HALL_STOP), read: (shelf) => {
      hall.reading = true;
      const panel = shelfPanel(shelf, () => progress, { changed: (p) => { saveProgress(p); hall.refresh(); }, close: () => { panel.remove(); this.panel = null; hall.reading = false; } });
      this.panel = panel; host.over(panel);
    } });
    this.hall = hall; host.show(hall.el, hall); host.roam((a) => hall.act(a));
  }
  /** Todas as cenas do capítulo em sequência, para quem já o terminou. */
  private async reel(): Promise<void> {
    if (!await this.fetch()) return;
    if (!this.tale.need && !await this.host.assets.ready(this.tale.later)) return;
    this.host.show(h('section', { class: 'screen' })); playMusic(MAPS[dungeonMap(this.dungeon)].music);
    const next = (left: readonly Moment[]): void => { const [id, ...rest] = left; if (id) this.play(id, () => next(rest)); else { playMusic(0); this.map(); } };
    next(MOMENTS);
  }
  private async enter(fresh: boolean): Promise<void> {
    const run = fresh || progress.run?.dungeon !== this.dungeon ? null : progress.run; if (!await this.fetch(run?.save)) return;
    if (!this.tale.parts) void this.host.assets.ready(this.tale.later);
    this.lawn = null; this.falls = 0; this.spent = 0; this.earned = 0; this.banked = run?.save.frag ?? 0;
    if (run) { this.start(run.save); return; }
    this.forget();
    playMusic(MAPS[dungeonMap(this.dungeon)].music);
    this.host.show(h('section', { class: 'screen' })); this.play('abertura', () => this.play('portao', () => { this.start(); }));
  }
  /** Capítulo do começo: a fogueira se apaga, e as cenas voltam a tocar. */
  private forget(): void { const old = new Set([...MOMENTS, ...INSTEAD].map((id) => this.known(id))); saveProgress({ run: null, seen: progress.seen.filter((k) => !old.has(k)) }); }
  /** Traz as imagens da dungeon. Falso quando a pessoa já foi para outro lugar. */
  private async fetch(save?: StorySave): Promise<boolean> {
    const { assets } = this.host, ticket = ++this.ticket, { tale } = this;
    this.host.show(waiting(tale.entering, () => this.part(() => this.map())));
    assets.keep([...sheetsFor(this.dungeon), ...BACKDROPS]); // as do capítulo anterior saem da memória
    const need = tale.parts?.(save?.rooms ?? [], save?.duel ? 'duelo' : 'salas'), idle = need ? idleSheets(this.dungeon, save ? need : [...need, ...tale.first]) : []; assets.drop(idle); this.settled = '';
    return await assets.ready(openingSheets(this.dungeon).filter((n) => !idle.includes(n))) && ticket === this.ticket;
  }

  private start(save?: StorySave): void {
    const seed = Math.floor(Math.random() * 2 ** 31);
    this.begin(new StorySession({ dungeon: this.dungeon, seed, boons: packed(progress), ...(save ? { save } : {}) }, settings.name.trim() || 'Você', this.host.solo));
    if (this.dungeon === 'cripta' && (!save || !save.lit.length)) this.hint(12, ...this.host.basics());
  }
  /** Põe a tentativa na tela. */
  private begin(s: StoryPlay): void {
    this.queue = []; this.panel = null; this.warned = false; this.bent = false; this.step = ''; this.told = null; this.waited = 0; this.guided = false; this.ask = null;
    const hud = new StoryHud(this.host.assets, s.state, s.names[0], this.tale, () => this.host.pause());
    if (this.pair) hud.mate = this.mate ?? 'Seu amigo';
    if (this.dungeon === 'gramado') (this.lawn ??= new LawnScript(this.desk())).fresh();
    this.session = s; this.hud = hud; this.host.arena(s, hud); this.host.crew(true); playMusic(MAPS[s.state.map].music);
  }

  tick(dt: number): void {
    this.cine?.tick(dt); this.tell(dt); this.guide();
    const s = this.session; if (s instanceof OnlineStorySession && s.asked) s.hold((this.busy && !this.ask) || s.away);
    this.question();
    if (this.busy || this.session?.paused) return;
    for (const q of this.queue) q.t -= dt;
    const due = this.queue.filter((q) => q.t <= 0); this.queue = this.queue.filter((q) => q.t > 0);
    for (const q of due) q.run();
    this.warn(); this.gears(); this.tidy(); if (this.session) this.lawn?.tick();
    if (this.hintFor > 0 && (this.hintFor -= dt) <= 0) this.hud?.hint();
  }
  /** Em que parte do capítulo a memória está arrumada. */
  private settled = '';
  /** Mudou de parte: solta as folhas que ela não usa e traz as que usa. */
  private tidy(): void {
    const st = this.session?.state.story, { parts } = this.tale; if (!st || !parts) return;
    const key = `${st.rooms.join('')}${st.lawn?.stage}`; if (key === this.settled) return; this.settled = key;
    const need = parts(st.rooms, st.lawn?.stage), { assets } = this.host; assets.drop(idleSheets(this.dungeon, need)); void assets.ready(need);
  }
  private later(t: number, run: () => void): void { this.queue.push({ t, run }); }
  private hint(secs: number, ...what: (Node | string)[]): void { this.hintFor = secs; this.hud?.hint(...what); }
  /** Uma conversa pelo caminho: cada fala fica o tempo de ser lida. */
  private talk(lines: readonly Said[] | undefined, wait = 0): void {
    if (!lines?.length) return; let t = wait;
    for (const [who, text] of lines) { this.queue.push({ t, run: () => this.hud?.talk(who, text), said: true }); t += 1.6 + text.length * 0.055; }
    this.later(t, () => this.hud?.talk());
  }
  /** O que o Gramado pode pedir daqui. */
  private desk(): Desk {
    const state = (): Desk['state'] => this.session!.state, hud = (): StoryHud => this.hud!;
    return {
      get state() { return state(); }, get hud() { return hud(); }, tale: this.tale,
      once: (id, then = () => undefined) => this.once(id, then), hint: (secs, text) => this.hint(secs, text), later: (secs, run) => this.later(secs, run), bank: () => this.bank(this.session!.state.story!.save), fight: () => playMusic(this.tale.boss.music),
      talk: (lines, wait) => { this.queue = this.queue.filter((q) => !q.said); if (!wait) this.hud?.talk(); this.talk(lines, wait); },
      paper: (letter, then) => this.open(letterPanel(letter, () => { this.close(); then?.(); })),
    };
  }
  /** Antes do duelo, a segunda pessoa escolhe se joga com o Barão. O jogo espera, e a pergunta some sozinha. */
  private question(): void {
    const s = this.session, q = s && !this.cine && !s.state.story!.over ? this.lawn?.asking(!(s instanceof OnlineStorySession) || s.seated === 1) ?? null : null;
    if (!q) { if (this.ask) { const { el, mine } = this.ask; this.ask = null; el.remove(); if (mine) { this.panel = null; this.host.control(true); } } return; }
    if (!this.ask) {
      const say = (b: number): void => { s!.answer(b); panel.sent(); }, panel = askPanel(q.mine, s instanceof OnlineStorySession, { yes: () => say(ANSWER.yes), no: () => say(ANSWER.no) });
      this.ask = { ...panel, mine: q.mine }; if (q.mine) { this.panel = panel.el; this.host.over(panel.el); } else this.hud!.el.append(panel.el);
    }
    this.ask.tick(q.left);
  }
  /** O mago salvo avisa uma vez quando o herói está quase caindo. */
  private warn(): void {
    const s = this.session, low = this.tale.cries?.low; if (!s || !low || this.warned) return;
    const [hero, ally] = s.state.mages; if (!s.state.story!.duo || s.state.story!.at < 0 || hero.dead || ally.dead || ally.kind !== dungeonOf(s.state.story!).ally || hero.hp > maxHp(s.state) * 0.25) return;
    this.warned = true; this.talk([low]);
  }
  /** Na casa das engrenagens, a dica acompanha quem joga: um passo por vez, até as duas placas descerem. */
  private gears(): void {
    const s = this.session?.state, st = s?.story; if (!s || !st || this.dungeon !== 'relogio') return;
    const r = dungeonOf(st).rooms[st.at], here = r?.id === 'engrenagens' && st.wave >= r.waves.length && !st.offer && !s.sums.some((x) => x.e && x.hp > 0) && !st.given.includes(st.at);
    const [a, b, w, hh] = r?.rect ?? [0, 0, 0, 0], mine = (k: string): number[] => MAPS[s.map].objects.flatMap((o, i) => (o.k === k && o.x > a * TILE && o.x < (a + w) * TILE && o.y > b * TILE && o.y < (b + hh) * TILE ? [i] : []));
    const left = here ? mine('plate').filter((i) => !s.obj[i]!.v).length : 0, bones = s.sums.filter((x) => x.s === 'skeleton' && x.hp > 0).length, crona = s.mages[st.lead].kind === 'cronos';
    const step = !left ? '' : mine('gear').some((i) => s.obj[i]!.v) ? (bones ? 'passam' : 'faltam') : bones < left ? (crona ? 'volte' : 'chame') : crona ? 'bolha' : 'troque';
    if (step === this.step) return;
    this.step = step; if (!step) { this.hint(0.01); return; }
    const key = (slot: number): Node => h('kbd', {}, this.host.labels()[slot] ?? ''), swap = h('kbd', {}, this.host.swapLabel());
    const tips: Record<string, (Node | string)[]> = {
      chame: ['Chame os esqueletos do Necromante com ', key(1), '. Só eles cabem entre as engrenagens.'],
      volte: ['Troque para o Necromante com ', swap, ' e chame os esqueletos. Só eles cabem entre as engrenagens.'],
      troque: ['Os esqueletos estão prontos. Agora troque para a Crona com ', swap, '.'],
      bolha: ['Lance a Bolha do Tempo com ', key(2), ' em cima das engrenagens para elas pararem.'],
      passam: ['As engrenagens pararam, e os esqueletos vão sozinhos até as placas.'],
      faltam: ['As engrenagens pararam, mas falta quem passe entre elas. Chame os esqueletos do Necromante e lance a Bolha de novo.'],
    };
    this.hint(600, ...tips[step]!); if (step === 'chame') this.hud?.glow(1); if (step === 'bolha') this.hud?.glow(2);
  }
  private hold(on: boolean): void { this.session?.hold(on); this.host.control(!on); }

  private known(id: Moment): string { return this.tale.cut + (this.dungeon === 'cripta' && id === 'metade' ? 'memoria' : id === 'abraco' ? 'gesto' : id); }
  /** Toca uma cena com o jogo parado e segue dali. */
  private play(id: Moment, then: () => void): void {
    const shots = this.tale.scenes[id]; if (!shots) { then(); return; }
    if (this.session) this.hold(true);
    const need = this.tale.need?.(id), { assets } = this.host, { ticket } = this;
    if (need && !this.session) assets.drop(idleSheets(this.dungeon, need)); // de cena em cena, fora do jogo
    if (need && !assets.has(need)) { void assets.ready(need).then((ok) => { if (ok && ticket === this.ticket) this.play(id, then); }); return; }
    const key = this.known(id), mate = this.pair && !this.pair.owner ? this.mate : null; // o nome da história é o de quem joga com o Necromante
    this.cine = new Cine(this.host.assets, shots, () => { if (!this.cine) return; this.cine = null; if (!progress.seen.includes(key)) saveProgress({ seen: [...progress.seen, key] }); then(); }, mate ?? undefined);
    this.host.over(this.cine.el);
  }
  /** Como `play`, mas quem já viu a cena (e caiu depois dela) segue direto. */
  private once(id: Moment, then: () => void): void { const go = (): void => { this.hold(false); then(); }; if (progress.seen.includes(this.known(id))) go(); else this.play(id, go); }
  private open(el: HTMLElement): void { this.panel = el; this.hold(true); this.host.over(el); }
  private close(): void { this.panel?.remove(); this.panel = null; this.hold(false); }

  /** Acontecimentos da simulação, no quadro em que aparecem. */
  heard(e: SimEvent): void { if (e.k === 'story' && this.session) this.beat(e.e, e.v); }
  private beat(b: StoryBeat, v: number): void {
    const s = this.session!, st = s.state.story!, hud = this.hud!, def = dungeonOf(st), { tale } = this;
    if (this.lawn?.beat(b, v)) return;
    if (b === 'room') {
      this.queue = this.queue.filter((q) => !q.said);
      const r = def.rooms[v]!, last = v === def.rooms.length - 1, fight = (): void => { playMusic(tale.boss.music); hud.announce(r.forms === undefined ? tale.boss.name : r.name, r.forms === undefined ? 'bad' : 'lugar', 1800); };
      if (last) { if (r.forms === undefined) this.once('chefe', fight); else fight(); return; }
      if (v > 0) hud.announce(r.name, 'lugar', 1900);
      if (r.rescue) this.once('encontro', () => undefined);
      const tip = tale.enter[r.id]; if (tip) this.later(2.2, () => this.hint(9, tip));
      if (r.id === 'escritorio') this.once('cartao', () => undefined);
      if (r.id === 'cartas' && this.dungeon === 'parque') this.once('fervura', () => undefined);
      this.talk(tale.talks?.enter[r.id], 1.6);
    }
    if (b === 'clear' && v === 0) this.later(0.4, () => { hud.announce('A porta se abriu', 'lugar', 1600); });
    if (b === 'clear') { const tip = tale.clear[def.rooms[v]!.id]; if (tip) this.later(def.rooms[v]!.rescue ? 13 : 1.4, () => this.hint(9, tip)); this.talk(tale.talks?.clear[def.rooms[v]!.id], 2); }
    if (b === 'learn' && v !== 4) this.remember(v);
    if (b === 'altar') this.hint(0.01);
    if (b === 'fire') { this.later(0.2, () => { hud.announce('Fogueira acesa', 'lugar', 1700); }); this.bank(st.save); }
    if (b === 'offer') this.hint(0.01);
    if (b === 'relic') hud.announce(RELICS[st.relics.at(-1)!]!.name, 'memoria', 1800);
    if (b === 'letter') this.later(0.5, () => this.open(letterPanel(tale.notes?.[this.roomHere()] ?? tale.letter, () => this.close())));
    if (b === 'half') this.once('metade', () => { if (this.dungeon === 'cripta') this.remember(4); else this.hint(14, tale.half); if (this.dungeon === 'parque' && tale.cries) this.talk([tale.cries.late], 3); });
    if (b === 'siren' && v === 1 && !progress.seen.includes(this.known('sirene'))) this.once('sirene', () => this.hint(11, 'A sirene devolve as coisas ao lugar. O seu eco repete o que você fez no turno que passou.'));
    if (b === 'stamp') this.hint(6, `Carimbado: o seu eco vai trabalhar para a Companhia.${st.at === def.rooms.length - 1 ? '' : ' Derrube o apontador para apagar o carimbo.'}`);
    if (b === 'rebuild') hud.announce('A ponte voltou, até a sirene', 'lugar', 1600);
    if (b === 'held') hud.announce(tale.bridge, 'lugar', 1700);
    if (b === 'rewound') hud.announce('Ele voltou o relógio', 'bad', 1900);
    if (b === 'present') this.once('metade', () => { this.hint(14, tale.half); if (tale.cries) this.talk([tale.cries.late], 7); });
    if (b === 'exit') this.hint(30, 'Um mago em cada alavanca de SAIR: puxe uma, troque de mago com ', h('kbd', {}, this.host.swapLabel()), ' e puxe a outra.');
    if (b === 'eighth') this.once('oitavo', () => { this.hint(0.01); hud.announce('O oitavo raio', 'memoria', 2200); });
    if (b === 'lift') hud.announce('O elevador subiu', 'lugar', 1700);
    if (b === 'overload') hud.announce('Sobrecarga!', 'memoria', 1500);
    if (b === 'rose') hud.announce(v === 2 ? 'A carta voltou ao remetente' : 'Segunda Morte', 'memoria', 1800);
    if (b === 'opened') { const back = MAPS[s.state.map].objects.filter((o, i) => o.k === 'keeper' && s.state.obj[i]!.v === 3).length, line = HOMEWARD[(back - 1) % HOMEWARD.length]!; hud.announce('O guarda abriu a porta', 'lugar', 1700); this.talk([['guarda', line]], 0.5); if (this.roomHere() === 'cartas') this.later(6, () => this.once('assinada', () => undefined)); }
    if (b === 'tied') this.hint(12, 'As patas se fecharam no fundo da sala. Bata no laço de fita para abrir os braços dele.');
    if (b === 'untied') this.hint(6, 'O peito abriu. Bata agora, enquanto ele está sem defesa.');
    if (b === 'bend' && !this.bent) { this.bent = true; this.hint(8, 'Ele se curvou. Use o Beijo da Amora no peito dele antes que os braços se fechem.'); }
    if (b === 'lull') this.hint(60, 'O motor apagou, mas os braços dele continuam abertos. Entre no abraço.');
    if (b === 'embrace') this.hint(0.01);
    if (b === 'turn') hud.announce(v === 1 ? 'Um deles voltou para você' : `${v} voltaram para você`, 'lugar', 1600);
    if (b === 'rescue') this.play('resgate', () => { this.hold(false); this.host.crew(true); this.later(0.6, () => this.hint(12, `${tale.rescue} `, h('kbd', {}, this.host.swapLabel()), this.pair ? ' troca de mago.' : ' troca de mago. Tem outro controle? Aperte um botão nele para jogar em dupla.')); });
    if (b === 'down') hud.announce(`${MAGES[s.state.mages[v as 0 | 1].kind].name} caiu`, 'bad', 1500);
    if (b === 'bridge') { sfx('roots'); hud.announce(tale.bridge, 'lugar', 1700); }
    if (b === 'form') this.once('chefe', () => hud.announce(tale.boss.name, 'bad', 1800));
    if (b === 'blaze') { this.hint(0.01); hud.announce('A Ignara reacendeu!', 'memoria', 2200); }
    if (b === 'winter') { this.hint(0.01); hud.announce('O inverno voltou', 'memoria', 2200); }
    if (b === 'bare') hud.announce('A caldeira abriu!', 'memoria', 1300);
    if (b === 'over') { this.closed = this.run; this.host.control(false); playMusic(v === 1 ? 5 : 0); this.spent += s.state.tick / TICK_RATE; if (v === 1) this.triumph(); else { this.falls++; this.lawn?.fell(); this.later(this.lawn?.pause ?? 1.7, () => this.fell()); } }
  }
  /** Id da sala em que o herói está, mesmo das que não têm luta. */
  private roomHere(): string { const s = this.session!.state, m = s.mages[s.story!.lead], x = m.x / TILE, y = m.y / TILE; return dungeonOf(s.story!).rooms.find(({ rect: [a, b, w, h] }) => x >= a && y >= b && x < a + w && y < b + h)?.id ?? ''; }
  private remember(slot: number): void {
    const hero = this.session!.state.mages[0].kind, a = MAGES[hero].abilities[slot]!, key = this.host.labels()[slot];
    if (this.pair && (this.session!.lead !== 0 || this.session!.helper)) { sfx('memory'); this.hud!.announce(`${MAGES[hero].name} se lembrou: ${a.name}`, 'memoria', 2600); return; } // a magia é de quem conduz o herói
    sfx('memory'); this.hud!.glow(slot); this.hud!.announce(`Você se lembrou: ${a.name}`, 'memoria', 2600);
    this.later(0.6, () => this.hint(10, h('kbd', {}, key ?? ''), ` ${slot === 3 ? `${a.desc} Atravessa o abismo: aponte para o outro lado.` : a.desc}`));
  }
  /** O que a fogueira guarda também vai para o navegador. Fragmento guardado não se perde. */
  private bank(save: StorySave): void { const more = Math.max(0, save.frag - this.banked); this.banked = Math.max(this.banked, save.frag); this.earned += more; saveProgress({ frag: progress.frag + more, ...(this.pair && !this.pair.owner ? {} : { run: { plan: PLAN, dungeon: this.dungeon, save: structuredClone(save) } }) }); }

  private fell(): void {
    const s = this.session; if (!s) return;
    const st = s.state.story!, room = st.at >= 0 ? dungeonOf(st).rooms[st.at]!.name : dungeonOf(st).name;
    const more = Math.max(0, st.frag - this.banked); // o que se juntou fica, para a próxima tentativa sair mais forte
    this.earned += more; if (more) saveProgress({ frag: progress.frag + more });
    const duel = !!this.lawn?.dueling;
    this.open(fallen(room, { bed: duel ? ONCE_MORE : this.tale.bed, says: this.tale.falls?.[this.roomHere()] ?? this.tale.fallen, frag: more, lit: !duel && st.save.lit.some((i) => MAPS[s.state.map].objects[i]?.k === 'fire') }, { retry: () => { if (this.pair) this.pair.again(); else this.start(st.save); }, hall: () => this.part(() => void this.sanctuary()), map: () => this.part(() => this.map()) }));
  }
  /** A vitória respira antes do fim. No Parque, a cena do abraço só toca depois que alguém entra nele, no clarão do toque. */
  private triumph(): void {
    if (!this.tale.scenes.abraco || progress.seen.includes(this.known('abraco'))) this.later(3, () => this.win());
    else this.later(0.8, () => this.once('abraco', () => this.win()));
  }
  private win(): void {
    const s = this.session; if (!s) return;
    const st = s.state.story!, def = dungeonOf(st), first = !progress.done.includes(def.chapter), more = Math.max(0, st.frag - this.banked), frag = this.earned + more;
    saveProgress({ frag: progress.frag + more, done: [...new Set([...progress.done, def.chapter])], ...(this.pair && !this.pair.owner ? {} : { run: null }) });
    const close = (): void => {
      const { pair } = this; this.host.leave(); playMusic(0);
      const end = chapterEnd(this.host.assets, { name: def.name, kind: def.hero, first, frag, time: this.spent, falls: this.falls, relics: st.relics, freed: whatNext(def.chapter), ...(def.chapter === CHAPTERS.length ? { title: 'Fim' } : {}) }, { hall: () => this.part(() => void this.sanctuary()), map: () => this.part(() => this.map()), menu: () => this.part(() => this.host.menu()), ...(pair ? { room: () => pair.room() } : {}) });
      this.stop(); this.pair = pair; this.host.show(end.el, end); sfx('win');
    };
    // O último quadro fica na tela, em silêncio, até alguém escolher.
    this.play('fim', () => { if (!this.lawn) { close(); return; } playMusic(0); this.hold(true); const last = lastScreen(this.host.assets, { again: () => this.part(() => { this.stop(); this.host.rematch(); }), go: () => { last.remove(); this.panel = null; close(); } }); this.panel = last; this.host.over(last); });
  }
}
