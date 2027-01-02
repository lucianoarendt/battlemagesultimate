import { DUNGEONS, type LawnStage, MAPS, type MageId, type MatchState, StoryBtn, type StoryBeat, TICK_RATE, TILE, maxHp } from '@bm/sim';
import type { StoryHud } from '../ui/story-hud.ts';
import { LENDS, LOW, PARTS, STAFF, TAKES, TIPS, WALK, onFall, onScore, stayed } from './gramado-falas.ts';
import type { Moment, Said, Tale } from './tales.ts';

/** O que o capítulo pede a quem conduz a história. */
export interface Desk {
  readonly state: MatchState; readonly hud: StoryHud; readonly tale: Tale;
  /** Toca uma cena uma vez só por capítulo, e segue. */ once(id: Moment, then?: () => void): void;
  hint(secs: number, text: string): void; talk(lines: readonly Said[], wait?: number): void; later(secs: number, run: () => void): void;
  /** Põe um papel na tela. */ paper(letter: Tale['letter'], then?: () => void): void;
  /** Guarda a volta. */ bank(): void; /** A música da luta com o Barão. */ fight(): void;
}
/** O que a pergunta de antes do duelo mostra agora: nada, a escolha, ou só a espera de quem não escolhe. */
export interface Asking { left: number; mine: boolean }
/** Etapas em que o segundo mago é o Barão, e ninguém mais troca de mago. */
const PAIRED: ReadonlySet<LawnStage> = new Set<LawnStage>(['duelo', 'mais', 'volta', 'cais']);
export const paired = (s: MatchState): boolean => !!s.story?.lawn && PAIRED.has(s.story.lawn.stage);
/** As alas que têm conversa antes do último passo do mago. */
const TALK: Partial<Record<MageId, Moment>> = { nivea: 'nivea_fala', voltaire: 'voltaire_fala', cronos: 'crona_fala', amora: 'amora_fala' };
const SCENE: Partial<Record<MageId, Moment>> = { roberson: 'roberson', ignara: 'ignara', nivea: 'nivea', voltaire: 'voltaire', cronos: 'crona', amora: 'amora' };
const ROOMS = DUNGEONS.gramado.rooms;
const inRoom = (id: string, p: { x: number; y: number }): boolean => { const [a, b, w, h] = ROOMS.find((r) => r.id === id)!.rect, x = p.x / TILE, y = p.y / TILE; return x >= a && y >= b && x < a + w && y < b + h; };

/** A placa das máquinas de poda, na quarta sala. */
const PLATE = MAPS.masmorra_gramado.objects.find((o) => o.k === 'letter' && inRoom('respostas', o))!;
/** Conduz o que só existe no Gramado: as despedidas, os encaixes, a roda, o duelo e a caminhada. Uma por capítulo jogado; `fresh` a cada tentativa. */
export class LawnScript {
  /** Quedas em cada parte da luta com o Barão. */ private readonly falls = { posts: 0, duel: 0 };
  /** O que já foi dito nesta tentativa. */ private said = new Set<string>();
  /** O placar anterior, como vem em `score`. */ private was = 0; /** A máscara rachou só na derrota. */ private whole = false;
  private readonly desk: Desk;
  constructor(desk: Desk) { this.desk = desk; }
  fresh(): void { this.said = new Set(); this.was = 0; this.whole = false; }
  private first(key: string): boolean { if (this.said.has(key)) return false; this.said.add(key); return true; }
  private get lawn() { return this.desk.state.story!.lawn!; }

  /** Verdadeiro quando o acontecimento já foi todo tratado aqui. */
  beat(b: StoryBeat, v: number): boolean {
    const { desk } = this, { hud, tale } = desk, post = ROOMS[v]?.post;
    switch (b) {
      case 'room': {
        const r = ROOMS[v]!, sign = tale.signs?.[r.id];
        if (r.id === 'gramado') return true; // ele está de costas, e a luta só começa quando alguém chega perto
        hud.announce(r.name, 'lugar', 2600, sign); if (r.id === 'estufa') desk.once('estufa');
        const tip = tale.enter[r.id]; if (tip) desk.later(2.8, () => desk.hint(9, tip)); desk.talk(tale.talks?.enter[r.id] ?? [], 2); return true;
      }
      case 'way': { const id = post && TALK[post]; if (id) desk.once(id); return true; }
      case 'post': { const id = post && SCENE[post]; desk.hint(0.01, ''); if (id) desk.once(id, () => desk.later(0.5, () => desk.hint(8, stayed(post)))); return true; }
      case 'fire': if (this.first('bolo')) desk.talk(tale.talks?.enter['fogueira'] ?? [], 2); return false;
      case 'locked': if (this.first('locked')) { desk.hint(9, TIPS.locked); desk.talk(STAFF.collector, 0.6); } return true;
      case 'order': desk.paper(tale.letter, () => desk.once('ordem')); return true;
      case 'latch': desk.once('entrada'); return true;
      case 'meet': desk.once('chefe', () => { desk.fight(); hud.announce(tale.boss.name, 'bad', 1800); desk.later(1.4, () => desk.hint(12, TIPS.socket)); }); return true;
      case 'socket': if (this.first(`socket${v}`)) desk.talk([TAKES[v]!]); return true;
      case 'lend': desk.talk([LENDS[v]!]); return true;
      case 'take': desk.hint(0.01, ''); desk.once('metade'); return true;
      case 'part': { const p = PARTS[v]!; hud.narrate(p.feel); desk.talk([p.fades], 1.4 + p.feel.length * 0.055); return true; }
      case 'refuse': desk.bank(); hud.narrate(); desk.hint(0.01, ''); desk.once('recusa'); return true;
      case 'duel': this.was = 0; desk.fight(); desk.hint(9, TIPS.duel); return true;
      case 'score': { const line = onScore(this.was, v); this.was = v; if (line) desk.talk([line]); return true; }
      case 'mask': if (v) this.whole = true; else desk.once('mascara'); return true;
      case 'fifth': desk.talk([]); desk.hint(0.01, ''); desk.once(!v ? 'mais' : this.whole ? 'mais_dele_inteira' : 'mais_dele'); return true;
      case 'stay': desk.hint(0.01, ''); desk.once(v ? 'banco_dele' : 'banco', () => desk.once('nome', () => desk.hint(12, TIPS.walk))); return true;
      case 'walk': case 'quay': case 'mate': return true;
      default: return false;
    }
  }

  /** Um quadro do jogo correndo: o que depende do estado, e não de um acontecimento. */
  tick(): void {
    const { desk } = this, s = desk.state, st = s.story!, l = this.lawn, hero = s.mages[st.lead], room = ROOMS[st.at], low = hero.hp > 0 && hero.hp <= maxHp(s) * 0.25, t = l.t / TICK_RATE; if (st.over) return;
    if (l.stage === 'salas') {
      if (l.up && room && !st.offer && this.first(`up${st.at}`)) { const tip = desk.tale.posts?.[room.id]; if (tip) desk.hint(40, tip); }
      const quiet = !s.sums.some((x) => x.e && x.hp > 0);
      if (quiet && Math.hypot(PLATE.x - hero.x, PLATE.y - hero.y) < 44 && this.first('placa')) desk.paper(desk.tale.notes!['respostas']!);
      const lines = room && ({ lembrancas: STAFF.watch[0], horas: STAFF.watch[1] } as Record<string, readonly Said[] | undefined>)[room.id];
      if (lines && s.sums.some((x) => x.e && x.s === 'vigia' && x.hp > 0) && st.wave > 1 && this.first(`vigia${st.at}`)) desk.talk(lines);
    }
    if (l.stage === 'encaixes' && low && this.first('low')) desk.talk([LOW.posts]);
    if (l.stage === 'duelo' && low && l.duel && l.duel.score[1] >= 4 && this.first('lowduel')) desk.talk([LOW.duel], 1.8);
    if (l.stage === 'roda' && t > 6 && !l.ring?.parts.some((p) => p.seen) && this.first('parts')) desk.hint(12, TIPS.parts);
    if (l.stage === 'mais' && t > 5 && this.first('stay')) desk.hint(30, TIPS.stay);
    if (l.stage === 'volta' && inRoom('estufa', s.mages[1]) && this.first('walk')) desk.talk(WALK);
  }

  /** O que a segunda pessoa tem na tela enquanto o duelo espera a resposta dela. `second`: esta tela é dela, ou é a mesma para os dois. */
  asking(second: boolean): Asking | null { const d = this.lawn.duel; return this.lawn.stage === 'duelo' && d && d.ask > 0 ? { left: Math.ceil(d.ask / TICK_RATE), mine: second } : null; }
  /** Ele fala quando o herói cai. */
  fell(): void {
    const duel = this.lawn.stage === 'duelo', part = duel ? 'duel' : 'posts'; if (!duel && this.lawn.stage !== 'encaixes') return;
    this.desk.talk([onFall(duel, ++this.falls[part])], 0.5);
  }
  /** Quanto esperar antes da tela de queda, para dar tempo de ouvi-lo. */
  get pause(): number { return this.lawn.stage === 'salas' ? 1.7 : 4.2; }
  get dueling(): boolean { return this.lawn.stage === 'duelo'; }
}
export const ANSWER = { yes: StoryBtn.Play, no: StoryBtn.Pass } as const;
