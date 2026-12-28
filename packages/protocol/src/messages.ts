import type { ArenaId, Input, MageId, MatchState, SimEvent } from '@bm/sim';

/** Suba ao mudar o formato de qualquer mensagem ou do MatchState: clientes velhos recebem pedido para recarregar. */
export const PROTOCOL_VERSION = 6;
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 5;
export const MAX_NAME = 14;
export const MAX_MESSAGE = 400;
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
  | { t: 'leave' };

export type RoomPhase = 'lobby' | 'match' | 'over';
export interface LobbyPlayer { name: string; mage: MageId; ready: boolean; online: boolean; again: boolean }
export type ErrorCode = 'versao' | 'sala-cheia' | 'sala-inexistente' | 'substituido' | 'invalida';

export type ServerMessage =
  | { t: 'welcome'; v: number; slot: 0 | 1; token: string; code: string }
  | { t: 'lobby'; phase: RoomPhase; map: MapChoice; players: [LobbyPlayer | null, LobbyPlayer | null] }
  | { t: 'start'; map: ArenaId; mages: [MageId, MageId]; names: [string, string] }
  /** `lead`: com quantos ticks de folga chegou a última entrada deste jogador. */
  | { t: 's'; s: MatchState; ev: SimEvent[]; lead: number }
  | { t: 'pause'; slot: 0 | 1; left: number }
  | { t: 'resume' }
  | { t: 'over'; winner: 0 | 1; reason: 'luta' | 'abandono' }
  | { t: 'pong'; c: number; n: number }
  | { t: 'matched'; code: string }
  | { t: 'err'; code: ErrorCode };
