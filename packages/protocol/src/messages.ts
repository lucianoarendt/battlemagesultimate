import type { ArenaId, DungeonId, Input, MageId, MatchState, SimEvent, StorySave, Tape } from '@bm/sim';

/** Suba ao mudar o formato de qualquer mensagem ou do MatchState: clientes velhos recebem pedido para recarregar. */
export const PROTOCOL_VERSION = 9;
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 5;
export const MAX_NAME = 14;
export const MAX_MESSAGE = 400;
/** Só o plano da história é maior: leva a fogueira e as melhorias. */
export const MAX_PLAN = 8000;
/** Texto puro respondido pela borda sem acordar a sala. */
export const KEEPALIVE = 'ka';
export const KEEPALIVE_REPLY = 'ok';

export type MapChoice = ArenaId | 'sorteio';

export type ClientMessage =
  | { t: 'hello'; v: number; name: string; token?: string; /** Mago que a pessoa ainda não pode usar não vai nem de padrão: chega já com este. */ mage?: MageId }
  | { t: 'pick'; mage: MageId; ready: boolean }
  | { t: 'map'; map: MapChoice }
  /** Intenção para o tick `n`. Enviada quando muda, mais um batimento. */
  | ({ t: 'i'; n: number } & Input)
  | { t: 'ping'; c: number }
  | { t: 'again'; want: 'revanche' | 'sala' }
  | { t: 'leave' }
  /** O anfitrião diz que capítulo a sala vai jogar e de onde. Uma sala com plano é de história, não de luta. */
  | { t: 'plan'; dungeon: DungeonId; boons: Record<string, number>; save: StorySave | null }
  | { t: 'begin' }
  /** Na história: estou carregando, vendo uma cena, lendo ou no menu. A dungeon espera por todos. */
  | { t: 'busy'; on: boolean };

export type RoomPhase = 'lobby' | 'match' | 'over';
export interface LobbyPlayer { name: string; mage: MageId; ready: boolean; online: boolean; again: boolean }
/** O capítulo que a sala vai jogar. `fire`: continua de uma fogueira. */
export interface PlanView { dungeon: DungeonId; fire: boolean }
/** Um objeto do mapa que mudou: índice, hp, t, v. */
export type ObjPatch = [i: number, hp: number, t: number, v: number];
export type ErrorCode = 'versao' | 'sala-cheia' | 'sala-inexistente' | 'substituido' | 'invalida';

export type ServerMessage =
  | { t: 'welcome'; v: number; slot: 0 | 1; token: string; code: string }
  | { t: 'lobby'; phase: RoomPhase; map: MapChoice; players: [LobbyPlayer | null, LobbyPlayer | null]; /** Só em sala de história. */ plan?: PlanView }
  | { t: 'start'; map: ArenaId; mages: [MageId, MageId]; names: [string, string] }
  /** `lead`: com quantos ticks de folga chegou a última entrada deste jogador. */
  | { t: 's'; s: MatchState; ev: SimEvent[]; lead: number }
  /** Começa uma tentativa na dungeon, ou devolve a ela quem se reconectou (mesmo `run`). `fresh`: capítulo do começo, com a cena de abertura. */
  | { t: 'quest'; dungeon: DungeonId; run: number; fresh: boolean; /** Já acabou: vai para quem volta depois do fim. */ over: boolean }
  /** O estado da história. O mapa vai só com o que mudou (`obj`), porque um capítulo tem até mil objetos. `seat`: 0 conduz `lead`; 1, o outro mago. */
  | { t: 'q'; s: MatchState; obj: ObjPatch[]; ev: SimEvent[]; lead: number; seat: 0 | 1; /** No Relógio, o que os ecos repetem, quando muda. A gravação em curso não vai: só o servidor precisa dela. */ play?: Tape[] }
  /** A dungeon parou ou voltou a andar. `ask`: responda com `busy` depois de mostrar o que acabou de chegar. */
  | { t: 'hold'; on: boolean; ask: boolean }
  | { t: 'pause'; slot: 0 | 1; left: number }
  | { t: 'resume' }
  | { t: 'over'; winner: 0 | 1; reason: 'luta' | 'abandono' }
  | { t: 'pong'; c: number; n: number }
  | { t: 'matched'; code: string }
  | { t: 'err'; code: ErrorCode };
