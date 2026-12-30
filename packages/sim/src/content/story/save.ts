import { TILE } from '../../constants.ts';
import type { StorySave } from '../../state.ts';
import { MAPS } from '../maps/index.ts';
import { DUNGEONS, DUNGEON_IDS, type DungeonId, dungeonMap } from './index.ts';
import { BOONS, RELICS } from './relics.ts';
import type { DungeonDef } from './types.ts';

/** O que chega de fora (navegador, código colado, rede) vira algo que a dungeon entende, ou nada. */
const num = (v: unknown, max: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
const ints = (v: unknown, max: number): number[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is number => Number.isInteger(x) && x >= 0 && x <= max))] : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {});

export const isDungeonId = (v: unknown): v is DungeonId => typeof v === 'string' && (DUNGEON_IDS as string[]).includes(v);
/** Dá para jogar em dupla? Só onde há um segundo mago. */
export const forTwo = (id: DungeonId): boolean => !!(DUNGEONS[id] as DungeonDef).ally;

/** Nulo quando a fogueira não cabe nesta dungeon. */
export function saneSave(id: DungeonId, raw: unknown): StorySave | null {
  const sv = obj(raw), d: DungeonDef = DUNGEONS[id], rooms = sv['rooms'], map = MAPS[dungeonMap(id)], last = map.objects.length - 1, x = num(sv['x'], 1e6), y = num(sv['y'], 1e6);
  if (!Array.isArray(rooms) || rooms.length !== d.rooms.length || !x || !y || !map.grid[Math.floor(y / TILE)]?.[Math.floor(x / TILE)]) return null;
  return {
    x, y, known: [...new Set([...d.known, ...ints(sv['known'], 4)])].sort(),
    relics: Array.isArray(sv['relics']) ? [...new Set(sv['relics'].filter((r): r is string => typeof r === 'string' && Object.hasOwn(RELICS, r)))] : [],
    rooms: rooms.map((r) => (r === 2 ? 2 : 0)), lit: ints(sv['lit'], last), gone: ints(sv['gone'], last), frag: num(sv['frag'], 999), uc: num(sv['uc'], 100),
    ...(sv['duo'] === true && d.ally ? { duo: true } : {}),
  };
}
/** Só melhorias que existem, até o último nível de cada uma. */
export function saneBoons(raw: unknown): Record<string, number> {
  const b = obj(raw), out: Record<string, number> = {};
  for (const def of Object.values(BOONS)) { const n = num(b[def.id], def.costs.length); if (n) out[def.id] = n; }
  return out;
}
