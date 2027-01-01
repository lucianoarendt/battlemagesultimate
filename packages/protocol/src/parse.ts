import { AIM_STEPS, BTN_MASK, MAX_AIM_DIST, StoryBtn, isDungeonId, isMageId, isMapId, saneBoons, saneSave } from '@bm/sim';
import { CODE_ALPHABET, CODE_LENGTH, type ClientMessage, MAX_MESSAGE, MAX_NAME, MAX_PLAN, type ServerMessage } from './messages.ts';

const int = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;

/** Todos os botões que o aparelho pode mandar. `Here` é só do servidor. */
const FREE = BTN_MASK | StoryBtn.Swap | StoryBtn.Play | StoryBtn.Pass;

/** Tira caracteres de controle e invisíveis, junta espaços e corta. */
export function cleanName(v: string): string {
  const s = v.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim();
  return [...s].slice(0, MAX_NAME).join('') || 'Mago';
}

export const cleanCode = (v: string): string => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH);
export const isCode = (v: string): boolean => v.length === CODE_LENGTH && [...v].every((c) => CODE_ALPHABET.includes(c));

/** Única porta de entrada do que vem do navegador. Devolve null para qualquer coisa fora do contrato. */
export function parseClientMessage(raw: unknown): ClientMessage | null {
  if (typeof raw !== 'string' || raw.length > MAX_PLAN) return null;
  let o: unknown;
  try { o = JSON.parse(raw); } catch { return null; }
  if (typeof o !== 'object' || o === null || Array.isArray(o)) return null;
  const m = o as Record<string, unknown>;
  if (raw.length > MAX_MESSAGE && m['t'] !== 'plan') return null;
  switch (m['t']) {
    case 'hello': {
      if (!int(m['v'], 0, 1e6) || typeof m['name'] !== 'string') return null;
      const token = m['token'], mage = m['mage'];
      if (mage !== undefined && !isMageId(mage)) return null;
      if (token !== undefined && (typeof token !== 'string' || token.length > 64)) return null;
      return { t: 'hello', v: m['v'], name: cleanName(m['name']), ...(token ? { token } : {}), ...(mage ? { mage } : {}) };
    }
    case 'pick': return isMageId(m['mage']) && typeof m['ready'] === 'boolean' ? { t: 'pick', mage: m['mage'], ready: m['ready'] } : null;
    case 'map': return m['map'] === 'sorteio' || isMapId(m['map']) ? { t: 'map', map: m['map'] } : null;
    case 'i':
      return int(m['n'], 0, 1e9) && int(m['b'], 0, FREE) && !(Number(m['b']) & StoryBtn.Here) && int(m['a'], 0, AIM_STEPS - 1) && int(m['d'], 0, MAX_AIM_DIST)
        ? { t: 'i', n: m['n'], b: m['b'], a: m['a'], d: m['d'] } : null;
    case 'ping': return typeof m['c'] === 'number' && Number.isFinite(m['c']) ? { t: 'ping', c: m['c'] } : null;
    case 'again': return m['want'] === 'revanche' || m['want'] === 'sala' ? { t: 'again', want: m['want'] } : null;
    case 'leave': return { t: 'leave' };
    case 'plan': {
      const dungeon = m['dungeon']; if (!isDungeonId(dungeon)) return null;
      const save = m['save'] === null ? null : saneSave(dungeon, m['save']);
      return save || m['save'] === null ? { t: 'plan', dungeon, boons: saneBoons(m['boons']), save } : null;
    }
    case 'begin': return { t: 'begin' };
    case 'busy': return typeof m['on'] === 'boolean' ? { t: 'busy', on: m['on'] } : null;
    default: return null;
  }
}

/** O servidor é confiável; aqui basta proteger contra texto que não é mensagem. */
export function parseServerMessage(raw: unknown): ServerMessage | null {
  if (typeof raw !== 'string') return null;
  try {
    const o = JSON.parse(raw) as ServerMessage | null;
    return o && typeof o.t === 'string' ? o : null;
  } catch { return null; }
}
