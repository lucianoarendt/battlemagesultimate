import type { MageId } from '../../content/mages/index.ts';
import type { DungeonDef } from '../../content/story/types.ts';
import type { LawnState, RoomState } from '../../state.ts';

/** O mago que anda com o herói quando estas salas já foram vencidas, ou nenhum. */
export const mateOf = (def: DungeonDef, rooms: readonly RoomState[]): MageId | undefined => (def.rooms.some((r) => r.mate) ? def.rooms.find((r, i) => rooms[i] !== 2 && !(r.mate && !r.post))?.mate : undefined);
export const freshLawn = (): LawnState => ({ stage: 'salas', t: 0, up: false, way: false, used: [], locks: [], stay: [-1, -1], idle: 0, near: 0 });
