import type { MageId } from '../mages/index.ts';
import type { ProjectileSpec, SummonSpec, ZoneSpec } from '../types.ts';

/** Um golpe de inimigo. O aviso no chão vem do `delay` da área; `windup` é o corpo se preparando. */
export interface FoeAttack {
  /** Nome da animação no cliente. */ anim: string;
  /** Distância do alvo, em px, em que o golpe vale a pena. */ min: number; max: number;
  windup: number; /** Parado depois do golpe. */ after: number; /** Espera até o próximo golpe. */ rest: number;
  /** Tempo preso ao golpe depois de soltar, quando a série é longa. Sem isto, sai da própria série. */ hold?: number;
  /** Só a partir desta fase do chefe. */ phase?: number;
  /** Só com dois magos de pé. */ duo?: boolean;
  /** Só até esta fase. */ last?: number;
  /** Peso no sorteio entre os golpes possíveis. */ weight?: number;
  /** Emenda no golpe com esta animação, se o alvo ficou ao alcance. */ follow?: string;
  /** Corre pelo trilho redondo e deixa o cobre vivo atrás de si: por quanto tempo e quantos radianos por segundo. */ brushes?: { time: number; turn: number; damage: number };
  /** Solta também tudo o que engoliu. */ returns?: boolean;
  /** Golpe do Cronômetro, endereçado a uma hora do mostrador: ver engine/story/clock.ts. */ dial?: 'hour' | 'sweep' | 'swing' | 'watches' | 'cards';
  /** Golpe do Ursão, pela parte do corpo de onde sai: ver engine/story/hug.ts. */ limb?: 'paw' | 'claws' | 'seams' | 'snout' | 'chest';
  /** Só sorrindo, ou só amargo. */ mood?: 'sweet' | 'sour';
  /** A câmera: alcance e metade da abertura do cone, e por quanto tempo prende quem olhava para ela. */ snap?: { range: number; half: number; time: number };
  effects: (ProjectileSpec | ZoneSpec)[];
  /** Chama inimigos em volta. */ calls?: { foe: string; count: number };
  /** Depois do aviso, avança em linha reta até bater em algo. */ rush?: { speed: number; time: number; radius: number; damage: number; knock: number; /** Abre o gelo fino por onde passa. */ cuts?: boolean };
}
export interface FoeDef {
  id: string; name: string; title?: string;
  hp: number; speed: number; radius: number;
  /** Distância que tenta manter. */ keep: number;
  /** Quanto resiste a empurrão: 1 não resiste, 0 não sai do lugar. */ push: number;
  /** Mortos-vivos mudam de lado diante do Portão dos Mortos. */ undead?: boolean;
  boss?: boolean;
  /** Máquina grande: sem barra de chefe final, mas com nome e vida no alto e pouca paciência para ficar presa. */ big?: boolean;
  /** Desenho emprestado de outro inimigo. */ look?: string;
  /** Foge ao chegar a esta fração da vida. */ flees?: number;
  /** Segura golpes que vêm da frente, menos logo depois de atacar. */ shield?: boolean;
  /** Fragmentos que deixa cair. */ coin?: number;
  /** Couraça que só se abre enquanto raízes o prendem: a partir de qual fase, e por quanto tempo. */ plated?: { phase: number; open: number };
  /** Feito de ferro: frio segura quase tudo, em brasa amolece, e em brasa na água racha. */ iron?: boolean;
  /** Anda sobre a água aberta. */ afloat?: boolean;
  /** Some na água e sai no buraco mais perto do alvo. */ dives?: boolean;
  /** Derrete o gelo fino a esta distância. */ melts?: number;
  /** O navio: casco duro, abre canal por onde passa, encalha em colunas de gelo. */ ship?: boolean;
  /** Duas destas ligam um arco entre si a até esta distância; sozinha, foge. */ links?: number;
  /** Engole tiros; depois de tanto dano, estoura. */ drinks?: number;
  /** Quem está a esta distância ataca mais depressa. */ hastens?: number;
  /** Voa: não pisa no cobre nem na poça. */ flies?: boolean;
  /** O Dínamo: preso ao trilho, engole tiros até sobrecarregar, e no escuro só vê o que brilha. */ dynamo?: boolean;
  /** Se cai frio, parte-se em dois destes. */ splits?: string;
  /** Anda com corda: perde força e para. A sirene lhe dá corda de novo e o devolve ao posto. */ clockwork?: boolean;
  /** Dá corda no autômato parado mais perto. */ winds?: boolean;
  /** Casinha presa à parede: solta um pássaro em linha reta depois do aviso. */ nest?: { speed: number; length: number };
  /** Refaz um turno gravado de quem joga, contra ele. */ tape?: boolean;
  /** Ao fugir, leva o carimbo embora. */ stamper?: boolean;
  /** O Cronômetro: preso ao eixo do mostrador, repete o turno anterior. */ clock?: boolean;
  /** O Ursão: os braços dele são a arena. */ hugs?: boolean;
  /** Muda com o perfume: ver engine/story/perfume.ts. */ heart?: boolean;
  /** Tem um frasquinho no peito, que quebra ao chegar a esta fração da vida. */ vial?: number;
  /** Anda e atira em fila com os da mesma leva. */ ranks?: boolean;
  /** Gira devagar: radianos por segundo. */ turns?: number;
  /** Presente fechado: não sofre dano até abrir. */ box?: boolean;
  /** Corre preso ao carrossel da sala. */ rail?: boolean;
  /** O Gramado (engine/story/posts.ts): corre para a roda lisa; tranca a última magia, de cima do banquinho; espelha os passos de quem joga e responde a cada magia; procura quem está num posto e corta a sebe. */
  mans?: boolean; bills?: boolean; mirrors?: boolean; prunes?: boolean;
  /** O Barão na primeira parte: ver engine/story/lawn.ts. */ baron?: boolean;
  attacks: FoeAttack[];
}
/** Todo inimigo também é uma invocação, para as magias já saberem acertá-lo. */
export const asSummon = (f: FoeDef): SummonSpec => ({ type: 'summon', id: f.id, count: 1, hp: f.hp, speed: f.speed, damage: 0, radius: f.radius, life: 9999, every: 1, ai: 'chase' });

export interface Spawn { foe: string; /** Célula do mapa. */ at: readonly [col: number, row: number]; /** Para onde olha quem não gira, em radianos. */ face?: number; /** Fila de tantos, ombro a ombro, com o do meio nesta célula. */ line?: number }
/** Uma roda lisa e a boca do cano que ela liga, em células do mapa. `face`: para onde o vapor sai, em radianos. */
export interface SteamDef { wheel: readonly [col: number, row: number]; jet: readonly [col: number, row: number]; face: number }
export interface RoomDef {
  id: string; name: string;
  /** Interior, em células: coluna, linha, largura, altura. */ rect: readonly [number, number, number, number];
  waves: Spawn[][];
  /** Lugar da magia que volta aqui, e quando. */ learn?: { slot: number; on: 'start' | 'altar' | 'fire' | 'half' };
  /** Aqui se liberta o mago do capítulo, que está no objeto `cage`. */ rescue?: boolean;
  /** Só termina com todas as placas da sala pisadas ao mesmo tempo. */ plates?: boolean;
  /** Onda (a partir de 0) em que o chefe final se forma e tira o mago salvo da luta. */ forms?: number;
  /** O que acontece quando o chefe chega à metade. */ half?: { calls?: string; /** O chefe leva o herói para o fundo, e o mago salvo luta sozinho. */ sinks?: boolean; /** O mago salvo apaga a torre. */ dark?: boolean; /** O mago salvo gasta as cartas, e o perfume acaba. */ letters?: boolean; /** O chefe volta à barra cheia, e só na segunda metade perde a sirene. */ rewinds?: boolean; /** O mago salvo se apaga nesta célula e precisa de três chamas para voltar. */ ember?: readonly [col: number, row: number] };
  /** Vencida a sala, três almas surgem em volta desta célula e oferecem relíquias. */ relic?: { rare?: boolean; at: readonly [col: number, row: number] };
  /** Só termina com os relés e as urnas da sala acesos. */ relays?: boolean;
  /** Raios caem onde o herói está. */ storm?: boolean;
  /** O trilho redondo do chefe: centro, em células, raio, e quanto ele é achatado na vertical, para caber na tela. */ rail?: { at: readonly [col: number, row: number]; r: number; flat: number };
  /** Rajadas de vento nesta direção. */ gale?: readonly [x: number, y: number];
  /** A sirene da sala: de quantos em quantos segundos toca. `falls`: a primeira só toca quando tantos inimigos caem. `stolen`: todo eco já sai carimbado. */
  siren?: { every: number; falls?: number; stolen?: boolean };
  /** Só começa depois desta sala. */ needs?: string;
  /** Repete o fim da luta desta outra sala, com o eco de quem jogou. */ again?: string;
  /** As ondas só vêm quando alguém pisa aqui, em células. */ arena?: readonly [number, number, number, number];
  /** Só termina quando alguém chega aqui, em células. */ reach?: readonly [number, number, number, number];
  /** Um pêndulo cruza a sala a cada tantos segundos e fere os dois lados. */ pendulum?: number;
  /** Placa pisada fica presa. */ latch?: boolean;
  /** O mostrador do chefe: centro, em células, e os raios até as horas, em px. */ dial?: { at: readonly [col: number, row: number]; rx: number; ry: number };
  /** Precisa acender todos os altares da sala. */ altars?: boolean;
  /** Um guarda segura a porta depois da última onda. O que o faz parar de sorrir: nada, a torneira ou a placa. Depois disso, o Beijo abre. */ keeper?: 'kiss' | 'valve' | 'plate';
  /** De tempos em tempos, os canos enchem a sala de perfume. */ pipes?: boolean;
  /** O trilho dos cavalinhos: centro, em células, raio e achatamento. */ carousel?: { at: readonly [col: number, row: number]; r: number; flat: number };
  /** Quem anda com o herói nesta sala, num capítulo em que a companhia muda. */ mate?: MageId;
  /** Vencida a sala, a porta só abre quando este mago fica na roda com desenho. */ post?: MageId;
  /** Rodas lisas e o cano de cada uma. Com `hand`, todas ligam o mesmo, que gira no meio da sala: centro em células, comprimento em px. */ steam?: readonly SteamDef[]; hand?: { at: readonly [col: number, row: number]; length: number };
  /** O papel desta sala: uma placa, que só se lê, ou a Ordem de serviço. */ paper?: 'placa' | 'ordem';
  /** Ninguém chega aqui durante a luta, em células. */ island?: readonly [number, number, number, number];
  frag: number;
}
export interface DoorDef { /** Células: coluna, linha. */ cells: readonly (readonly [number, number])[]; /** Abre quando esta sala termina. */ after?: string; /** Fecha durante a luta destas salas. */ seals: readonly string[]; /** Só um trinco: abre quando alguém chega perto. */ latch?: boolean; /** Só abre no fim do capítulo. */ last?: boolean }
export interface DungeonDef {
  chapter: number; map: string; name: string; hero: MageId; /** Quem se salva no meio da dungeon. */ ally?: MageId; /** Quem acompanha o herói até o resgate, e então dá lugar a `ally`. */ escort?: MageId; /** Segundos que uma ponte de raízes aguenta antes de queimar. Sem isto, ela fica. */ burns?: number; boss: string;
  /** Magias com que se começa. */ known: readonly number[];
  rooms: RoomDef[]; doors: DoorDef[];
}
export interface RelicDef { id: string; name: string; desc: string; rare?: boolean; /** Só aparece para quem já tem esta magia. */ slot?: number; mage?: MageId; /** Só faz sentido com dois magos. */ duo?: boolean }
/** Um livro do Santuário. Os da mesa (`shelf` 0) valem sempre; os das estantes abrem com o capítulo `shelf` vencido, e só alguns vão na viagem. */
export interface BoonDef { id: string; name: string; /** O que cada nível dá. */ desc: string; /** O total no nível `n`, para mostrar o que muda. */ at: (n: number) => string; costs: readonly number[]; shelf: number }
