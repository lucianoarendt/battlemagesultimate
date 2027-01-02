import type { StatusKind, StatusSpec } from './content/types.ts';
import type { MageId } from './content/mages/index.ts';
import type { MapId } from './content/maps/index.ts';
import type { DungeonId } from './content/story/index.ts';

/** Todo o estado é JSON puro: vai inteiro no snapshot e pode ser clonado, comparado e re-simulado. */
export interface Input {
  /** Botões (Btn). */ b: number;
  /** Mira, 0..AIM_STEPS-1. */ a: number;
  /** Distância da mira em px. */ d: number;
}
export const NO_INPUT: Readonly<Input> = { b: 0, a: 0, d: 0 };

/** `t` em ticks. */
export interface Status { k: StatusKind; t: number; v: number; /** Queimadura que não veio de golpe comum: da arena, não enche a barra de ninguém; de suprema, só a de quem queima. */ by?: 'arena' | 'ult' }
export type AnimKind = 'none' | 'cast' | 'skill' | 'ult' | 'hurt';

export interface Mage {
  kind: MageId;
  x: number; y: number;
  /** Velocidade própria (importa no gelo) e empurrão. */
  vx: number; vy: number; kx: number; ky: number;
  hp: number; mana: number;
  /** Carga da suprema, 0..100. Passa de uma rodada para a outra. */
  uc: number;
  /** A suprema ainda está em curso (na história, a barra descansa) e quanto dano a última causou. */
  us: boolean; ud: number;
  aim: number; ad: number;
  cd: number[];
  cast: { slot: number; t: number } | null;
  dash: { s: string; dx: number; dy: number; t: number; hit: boolean } | null;
  st: Status[];
  /** Histórico x,y,hp a cada 5 ticks (só magos com Retrocesso). */
  hist: number[];
  dead: boolean;
  /** Ticks até poder usar portal de novo. */
  pc: number;
  /** Visível a todos até este tick, mesmo em arbusto. */
  rv: number;
  an: AnimKind; at: number;
  /** Troca de lugar com uma cópia: 1 = falta soltar o botão, 2 = pronta. */ sw?: 1 | 2;
  /** O servidor esconde a posição real: não serve de alvo na predição. */
  ghost?: boolean;
}
export interface Projectile { id: number; s: string; o: number; x: number; y: number; vx: number; vy: number; t: number; b: number; h: number[]; back?: boolean; /** Cópia que atirou, para onde o tiro volta. */ m?: number; /** Já feriu na ida. */ w?: boolean }
export interface Zone { id: number; s: string; o: number; x: number; y: number; a: number; t: number; /** Comprimento desta faixa, quando é menor que o do efeito: o vapor para na primeira sebe. */ l?: number }
export interface Wall { id: number; s: string; o: number; x: number; y: number; hp: number; t: number }
export interface Summon { id: number; s: string; o: number; x: number; y: number; hp: number; t: number; cd: number; f: number; /** Só inimigos da história. */ e?: Foe; /** Só ecos: qual gravação do turno anterior ele refaz. */ tp?: number }
/** Corpo e cabeça de um inimigo. Tempos em ticks. */
export interface Foe {
  /** Golpe em curso (índice em `attacks`), ou -1. */ act: number;
  /** Quanto falta da preparação e da pausa depois do golpe. */ wind: number; after: number;
  /** Espera até poder golpear de novo. */ rest: number;
  /** Saindo do chão. */ rise: number; /** Não sofre dano. */ inv: number;
  phase: number; kx: number; ky: number; st: Status[];
  /** Tick do último golpe que levou. */ hurt: number;
  /** Está andando (animação). */ go: boolean;
  /** Já acertou alguém nesta investida. */ hit?: boolean;
  /** Só o ferro: ticks que ainda passa em brasa, e quantas vezes já rachou. */ hot?: number; cracks?: number;
  /** Posto a que a sirene o devolve, e quanto de corda ainda tem, em ticks. */ post?: { x: number; y: number }; coil?: number;
  /** Molhado, e congelado inteiro: ticks que faltam. */ wet?: number; ice?: number;
  /** Quanto já engoliu, e para que lado corre no trilho. */ fill?: number; spin?: number;
  /** Chefe preso (encalhado ou sobrecarregado): ticks que faltam, espera até poder encalhar no frio de novo, e quantas vezes já encalhou. */ stuck?: number; cool?: number; strands?: number;
  /** Na névoa do perfume; amargo por mais tantos ticks; frasquinho do peito já quebrado. */ smile?: boolean; sour?: number; broke?: boolean;
  /** Fila do soldadinho: quem manda e o lugar dele. */ line?: { lead: number; slot: number };
  /** Caixa aberta por mais tantos ticks. */ open?: number;
  /** O banquinho do cobrador: onde está, e quanto falta para a sineta (1 = à espera de uma magia, 0 = tocou, e ela está trancada). */ stool?: { x: number; y: number; t: number };
  /** O manequim acordou: ticks até o orbe sair, e para onde. */ shot?: { t: number; x: number; y: number };
  /** Mago preso na tenaz: quem, por quanto tempo, e quanto falta bater para soltar. */ hold?: { m: 0 | 1; t: number; left: number };
}
/** 0 = nunca entrou, 1 = lutando, 2 = vencida. */
export type RoomState = 0 | 1 | 2;
/** O que uma fogueira guarda. É tudo o que se precisa para voltar dela. */
export interface StorySave { x: number; y: number; known: number[]; relics: string[]; rooms: RoomState[]; lit: number[]; gone: number[]; frag: number; uc: number; /** O mago salvo já está junto. */ duo?: boolean; /** Quem volta daqui acabou de cair. */ fell?: boolean; /** Volta-se direto ao último duelo. */ duel?: boolean }
export interface StoryState {
  dungeon: DungeonId;
  /** Magias que o herói já lembrou. */ known: number[];
  /** O mago salvo já luta ao lado do herói. */ duo: boolean;
  /** Qual dos dois a primeira pessoa controla. O outro é da IA, ou da segunda pessoa quando `coop`. */ lead: 0 | 1; coop: boolean;
  /** O botão de troca estava apertado no tick anterior. */ held: boolean;
  /** Ticks até quem caiu se levantar; 0 = de pé. */ down: [number, number];
  /** O mago salvo foi tirado da luta pelo chefe. */ away: boolean;
  /** Último chão firme de quem navega, e há quantos ticks o parceiro não consegue chegar perto. */ bank: { x: number; y: number }; lost: number;
  relics: string[]; boons: Record<string, number>;
  rooms: RoomState[];
  /** Sala em luta, ou -1; próxima onda e espera até ela. */ at: number; wave: number; wait: number;
  /** As almas que oferecem uma relíquia cada, ou nulo. A sala só abre depois da escolha. */ offer: Soul[] | null;
  /** Salas em que as almas já ofereceram, na ordem. */ given: number[];
  /** Fragmentos de alma juntados nesta tentativa. */ frag: number;
  /** O mago salvo se apagou: onde está, quantas chamas recebeu, e a que o herói carrega (`from`: de que forno; `t`: ticks até se apagar). */
  ember?: { x: number; y: number; got: number; carry: { from: number; t: number } | null };
  /** Quem foi tirado da luta é o herói, e não o mago salvo. */ sunk?: boolean;
  /** A torre está apagada: o chefe só vê `spot`, onde algo brilhou por último. */ dark?: boolean; spot?: { x: number; y: number; t: number };
  /** Para-raios fincados, na ordem em que caíram, e o tick em que cada um entrou. */ rods?: { x: number; y: number; t: number }[];
  /** O oitavo raio já caiu. */ eighth?: boolean;
  /** Acertos do Voltaire, para a relíquia O Oitavo. */ hits?: number;
  /** O turno da sala com sirene, e o fim da luta de uma sala que será repetida. */ turn?: Turn; tapes?: Tape[]; clock?: ClockState;
  /** Último chão firme de cada mago, longe de ponte que se recolhe. */ firm?: [{ x: number; y: number }, { x: number; y: number }];
  /** Salas em que Seis e Dez já salvou, e magias sem recarga que restam nesta luta. */ six?: number; spare?: number;
  /** Sala em que o Remetente já salvou, e se alguém caiu nesta luta. */ sent?: number; fell?: boolean;
  /** As Três Regras: em quem cada mago vem acertando o básico, e quantas vezes seguidas. */ streak?: [[id: number, n: number], [id: number, n: number]];
  /** O lago congelou de vez: nada mais racha. */ winter?: boolean;
  /** Tick até o qual nada fere cada mago, depois de um golpe. */ safe?: [number, number];
  /** Já levantou uma vez com a Segunda Morte. */ rose: boolean;
  /** Névoa de perfume no chão, até o tick `t`, e se o guarda da porta já apareceu. */ mist?: { x: number; y: number; r: number; t: number }[]; door?: boolean;
  /** O abraço do Ursão. */ hug?: HugState;
  /** Só no Gramado. */ lawn?: LawnState;
  /** A Vela, que a segunda pessoa conduz enquanto há um mago só: mira, e ticks até a próxima fagulha e o próximo amparo. */ wisp?: Wisp;
  /** Ticks desde que a suprema foi usada. */ spent: number;
  save: StorySave;
  over: '' | 'morte' | 'vitoria';
}
/** Um turno gravado: por onde o mago andou (`p`: tick, x, y) e o que conjurou (`k`: tick, magia, mira, distância). */
export interface Tape { m: 0 | 1; kind: MageId; p: number[]; k: number[] }
/** O turno da sala: do último toque da sirene até o próximo. Tempos em ticks. */
export interface Turn {
  t: number; len: number; /** Quantas vezes já tocou. */ n: number;
  /** A corneta caiu: o que está aberto fica aberto. */ off: boolean;
  /** Gravando agora, e o que os ecos repetem. */ rec: [Tape, Tape]; play: Tape[];
  /** Quem levou o carimbo. */ mark: [boolean, boolean];
  /** Alavancas que alguém segurou neste turno, e as que o eco segura no turno inteiro. */ used: number[]; kept: number[];
  /** Postos de quem já caiu: voltam inteiros e vazios. */ fallen: { s: string; x: number; y: number; f: number }[]; husks: { s: string; x: number; y: number; f: number }[];
  /** Inimigos vencidos nesta sala. */ falls: number;
}
/** Um golpe do Cronômetro, com o lugar: `a` é o golpe, `h` a hora do mostrador, `r` o sorteio dele. */
export interface Tick { t: number; a: number; h: number; r: number }
export interface ClockState {
  /** Golpes do turno de agora, do anterior e os que ele ainda vai dar (só no futuro). */ log: Tick[]; old: Tick[]; next: Tick[];
  /** 1 o passado, 2 o futuro, 3 o presente. */ part: 1 | 2 | 3;
  /** Parou: faltam as duas alavancas. */ exit: boolean;
}
/** O abraço que é a arena do Ursão. Tempos em ticks. */
export interface HugState {
  /** 1 com perfume, 2 sem, 3 o último gesto. */ part: 1 | 2 | 3;
  /** Onde ele se senta. */ x: number; y: number;
  /** Aperto de agora e aquele para onde os braços vão: 0 aberto, 4 esmaga. */ w: number; to: number;
  /** Até a próxima carta. */ t: number; /** Peito escancarado. */ open: number; /** Atrás da Amora. */ chase: number;
  /** Suspiros a caminho do chão. */ sighs?: { x: number; y: number; t: number }[];
}
/** As etapas do Gramado: as salas, a primeira parte do Barão, ele vencendo, a roda da recusa, o duelo, o sexto orbe, a caminhada com o Tales e o cais. */
export type LawnStage = 'salas' | 'encaixes' | 'metade' | 'roda' | 'duelo' | 'mais' | 'volta' | 'cais';
/** O que é só do Gramado. Tempos em ticks. */
export interface LawnState {
  stage: LawnStage; /** Desde que a etapa começou. */ t: number;
  /** A roda com desenho da sala de agora já subiu (a onda acabou e a relíquia foi escolhida), e o caminho até ela já se abriu. */ up: boolean; way: boolean;
  /** Últimas magias usadas, a mais nova antes, e as que um cobrador trancou (`by`: id dele em `sums`). */ used: { m: 0 | 1; slot: number }[]; locks: { m: 0 | 1; slot: number; by: number }[];
  /** Roda lisa em que cada mago foi deixado quando se trocou de mago em cima dela: índice do objeto, ou -1. */ stay: [number, number];
  /** Há quantos ticks ninguém pisa numa roda lisa nesta luta: passou de `IDLE_WHEEL`, a vazia pisca. */ idle: number;
  /** O cano que gira na Divisão das Horas: centro, ângulo, comprimento e lado (0 parado, 1 fere os inimigos, 2 fere você, 3 os dois). */ hand?: { x: number; y: number; a: number; l: number; v: number; /** Quem ele acabou de ferir, e até quando o poupa: -1 e -2 são os magos. */ hits: [id: number, until: number][] };
  /** O trinco da estufa já foi aberto. */ latch?: boolean;
  /** A primeira parte do Barão. O corpo dele é o inimigo `barao` em `sums`. */ baron?: BaronState;
  /** A roda da recusa. */ ring?: RingState;
  /** O duelo, e também o que vem logo depois. O corpo do Barão é `mages[1]`. */ duel?: DuelState;
  /** Ao lado dele, no sexto orbe. */ near: number;
  /** A caminhada: o fogo no peito do Tales, 0 a 1, e há quanto tempo ele não anda. */ walk?: { lit: number; idle: number };
}
/** `espera` apara a sebe; `aviso` o próximo encaixe acende e ele vira a cabeça; `anda` pelo passeio; `engata` usa a magia do encaixe; `preso` o encaixe está trancado por você, e o peito, aberto; `solta` a descarga. */
export type BaronMode = 'espera' | 'aviso' | 'anda' | 'engata' | 'preso' | 'solta';
export interface BaronState {
  mode: BaronMode; /** Neste modo, e quanto ele ainda dura. */ t: number; left: number;
  /** Encaixe de agora (0 chama, 1 lágrima, 2 interrogação, 3 ampulheta, 4 lacre), ou -1, e o próximo ponto de `LAWN.path`. */ to: number; way: number;
  /** Metade da parte vencida: ele anda mais depressa, e os vigias entram. */ rage: boolean; /** Até os próximos dois. */ call: number;
  /** Magos que já emprestaram a magia, e a que está no primeiro botão agora: um encaixe, ou -1. */ lent: number[]; lend: number;
  /** Parado pela Nova ou pelo Beijo, e os golpes lentos da Bolha. */ daze: number; slow: boolean;
  /** Até a próxima leva de fagulhas. */ sparks: number;
}
/** As cinco luzes, na ordem dos encaixes. `k` de 0 a 1: quanto daquela parte ele já sente, e quanto aquele mago se apagou. `hold`: insistindo em cima dela. */
export interface RingState { x: number; y: number; r: number; /** Há quanto tempo ele está parado. */ idle: number; parts: { x: number; y: number; k: number; seen: boolean; near: number; hold: number }[] }
export interface DuelState {
  /** Acertos do herói e do Barão. */ score: [number, number];
  /** Ticks que a segunda pessoa ainda tem para responder se joga com o Barão; 0 = a luta corre, -1 = ainda não se sabe se há segunda pessoa. */ ask: number;
  /** O Barão está na mão da segunda pessoa. */ human: boolean;
  /** A máscara já rachou. */ mask: boolean; /** Quem deu o quinto acerto, ou -1. */ won: -1 | 0 | 1;
  /** Relíquias e livros apagados durante o duelo. */ kept: { relics: string[]; boons: Record<string, number> };
  /** O que a IA do Barão decidiu: andar, mira, até quando, e a hora do próximo tiro. */ mind: { b: number; a: number; next: number; shot: number; side: number; seen: number[] };
}
/** Uma alma com uma relíquia nas mãos. `v` sobe enquanto o herói fica ao lado dela. */
export interface Soul { id: string; x: number; y: number; v: number }
export interface Wisp { x: number; y: number; vx: number; vy: number; a: number; spark: number; guard: number }
export type StoryBeat = 'wisp' | 'room' | 'wave' | 'clear' | 'learn' | 'offer' | 'bow' | 'relic' | 'altar' | 'fire' | 'letter' | 'half' | 'rose' | 'turn' | 'over' | 'rescue' | 'swap' | 'down' | 'back' | 'bridge' | 'plate' | 'board' | 'land' | 'form' | 'bare' | 'crack' | 'splash' | 'burnt' | 'smother' | 'flame' | 'gutter' | 'fed' | 'blaze' | 'grab' | 'free'
  | 'creak' | 'plunge' | 'dunk' | 'freeze' | 'thaw' | 'column' | 'statue' | 'shatter' | 'aground' | 'grip' | 'sink' | 'winter' | 'dive' | 'gale'
  | 'siren' | 'blinkers' | 'stamp' | 'unstamp' | 'stolen' | 'lever' | 'wound' | 'spring' | 'rebuild' | 'fallen' | 'held' | 'gear' | 'rewound' | 'present' | 'exit'
  | 'flask' | 'sour' | 'vial' | 'kiss' | 'rebuff' | 'valve' | 'keeper' | 'serious' | 'choke' | 'opened' | 'whistle' | 'pipes' | 'flash' | 'pose'
  | 'squeeze' | 'tied' | 'untied' | 'crush' | 'bend' | 'chase' | 'caught' | 'lull' | 'embrace'
  | 'way' | 'post' | 'mate' | 'locked' | 'unlocked' | 'order' | 'latch' | 'meet' | 'socket' | 'lend' | 'vent' | 'take' | 'part' | 'refuse' | 'duel' | 'score' | 'mask' | 'fifth' | 'stay' | 'walk' | 'quay'
  | 'shock' | 'arc' | 'relay' | 'urn' | 'lift' | 'swallow' | 'overfill' | 'overload' | 'blackout' | 'eighth' | 'link' | 'hum';
/** Um por objeto do mapa, na mesma ordem. hp 0 = ausente até o tick `t`. `v` depende do tipo. */
export interface ObjState { hp: number; t: number; v: number }

/** O tempo parado pela suprema da Crona. Enquanto existe, só o lado de `o` age. */
export interface Halt {
  o: 0 | 1;
  /** Área que parou o tempo, tick em que parou e ticks que faltam. */ s: string; at: number; t: number;
  /** Dano que cada mago vai receber quando o relógio voltar, e em quantos golpes. */ pile: [Pile, Pile];
  /** Na história: golpes guardados para cada inimigo, na ordem. */ foes: { id: number; b: Blow }[];
}
export interface Pile { dmg: number; n: number }
/** Um golpe em inimigo da história. */
export interface Blow {
  dmg: number; /** Quem bateu: 0, 1 ou -1 (cenário). */ src: number;
  /** De onde vem o empurrão. */ x: number; y: number;
  knock?: number; status?: readonly StatusSpec[]; steal?: number;
  /** Saiu do ataque básico de um mago. */ basic?: boolean;
  /** Por dentro: escudo e couraça não contam. */ inside?: boolean;
}

export type Phase = 'countdown' | 'fight' | 'roundEnd' | 'matchEnd';
export interface MatchState {
  tick: number; rng: number; nid: number;
  map: MapId;
  phase: Phase; pt: number;
  round: number; score: [number, number];
  /** Vencedor da última rodada: 0, 1 ou -1 (empate). */
  winner: number;
  /** Ticks de luta na rodada; move maré, espinhos e morte súbita. */
  ft: number;
  mages: [Mage, Mage];
  proj: Projectile[]; zones: Zone[]; walls: Wall[]; sums: Summon[];
  obj: ObjState[];
  halt?: Halt;
  /** Só no modo história. Donos ali: 0 e 1 são o lado do jogador, 2 são os inimigos. */
  story?: StoryState;
}

export type SimEvent =
  | { k: 'cast'; m: number; slot: number }
  | { k: 'shoot'; s: string; x: number; y: number; o: number }
  | { k: 'impact'; s: string; x: number; y: number }
  | { k: 'hit'; m: number; x: number; y: number; dmg: number }
  | { k: 'block'; m: number; x: number; y: number }
  | { k: 'heal'; m: number; x: number; y: number; v: number }
  | { k: 'status'; m: number; s: StatusKind }
  | { k: 'zone'; s: string; x: number; y: number; a: number }
  | { k: 'blink'; m: number; x: number; y: number; x2: number; y2: number }
  /** A dona e uma cópia trocaram de lugar. */
  | { k: 'swap'; m: number; x: number; y: number; x2: number; y2: number }
  | { k: 'portal'; m: number; x: number; y: number; x2: number; y2: number }
  /** Um salto de corrente entre dois pontos. */
  | { k: 'spark'; x: number; y: number; x2: number; y2: number }
  | { k: 'break'; i: number }
  | { k: 'spawn'; i: number }
  | { k: 'rune'; i: number; m: number; v: number }
  | { k: 'bounce'; i: number; m: number }
  | { k: 'altar'; i: number; m: number }
  | { k: 'summon'; x: number; y: number; s: string }
  | { k: 'unsummon'; x: number; y: number; s: string }
  | { k: 'wallbreak'; x: number; y: number }
  | { k: 'death'; m: number; x: number; y: number }
  /** A badalada: o tempo parou, voltou a andar ou não pegou ninguém. */
  | { k: 'halt'; m: number; x: number; y: number; e: 'stop' | 'go' | 'miss' }
  /** Golpe guardado: a dor vem quando o relógio voltar. */
  | { k: 'pend'; x: number; y: number; dmg: number }
  | { k: 'phase'; p: Phase; w: number }
  | { k: 'foehit'; id: number; x: number; y: number; dmg: number }
  | { k: 'foedeath'; s: string; x: number; y: number }
  /** O escudo ou a couraça segurou o golpe. */
  | { k: 'foeblock'; id: number; x: number; y: number }
  | { k: 'foeact'; s: string; a: string; x: number; y: number }
  /** `v`: sala, magia, altar ou relíquia, conforme o momento. */
  | { k: 'story'; e: StoryBeat; v: number };
