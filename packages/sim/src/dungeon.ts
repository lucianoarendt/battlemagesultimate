import { MAPS } from './content/maps/index.ts';
import { DUNGEONS, type DungeonId, dungeonMap } from './content/story/index.ts';
import { firstCharge, maxHp } from './engine/story/gifts.ts';
import { resumeDuel } from './engine/story/duel.ts';
import { freshLawn, mateOf } from './engine/story/posts.ts';
import { setTheStage } from './engine/story/story.ts';
import { initialObject } from './engine/world.ts';
import { freshMage } from './match.ts';
import type { DungeonDef } from './content/story/types.ts';
import type { MatchState, StorySave } from './state.ts';

export interface DungeonConfig { dungeon: DungeonId; seed: number; boons?: Record<string, number>; /** De qual fogueira voltar. */ save?: StorySave }

/** Uma dungeon é uma partida sem rodadas nem rival: `step` a avança como qualquer outra. */
export function createDungeon(cfg: DungeonConfig): MatchState {
  const def: DungeonDef = DUNGEONS[cfg.dungeon], id = dungeonMap(cfg.dungeon), map = MAPS[id], [at] = map.spawns;
  const save = cfg.save ?? { ...at, known: [...def.known], relics: [], rooms: def.rooms.map(() => 0 as const), lit: [], gone: [], frag: 0, uc: 0 };
  // Quem está ao lado do herói: o mago do capítulo, se já foi solto; antes disso, a escolta, se houver.
  const free = !!save.duo && (!def.escort || map.objects.some((o, i) => o.k === 'cage' && save.gone.includes(i))), near = mateOf(def, save.rooms), duo = free || !!def.escort || !!near;
  const uc = firstCharge(save, cfg.boons ?? {}), hero = freshMage(def.hero, save.x, save.y, 256, uc), ally = freshMage(near ?? (free ? def.ally : def.escort ?? def.ally) ?? def.hero, save.x + (duo ? 40 : 0), save.y, 256, uc);
  const s: MatchState = {
    tick: 0, rng: cfg.seed | 0, nid: 0, map: id, phase: 'fight', pt: 0, round: 1, score: [0, 0], winner: -1, ft: 0,
    // O segundo lugar é do mago salvo na dungeon. Até lá, e na Cripta inteira, o Necromante está sozinho.
    mages: [hero, duo ? ally : { ...ally, dead: true, ghost: true }],
    proj: [], zones: [], walls: [], sums: [], obj: map.objects.map((o) => initialObject(o.k)),
    story: { dungeon: cfg.dungeon, known: [...save.known], duo, lead: 0, coop: false, held: false, down: [0, 0], away: false, bank: { x: save.x, y: save.y }, lost: 0, relics: [...save.relics], boons: { ...cfg.boons }, rooms: [...save.rooms], at: -1, wave: 0, wait: 0, offer: null, given: def.rooms.flatMap((r, i) => (r.relic && save.rooms[i] === 2 ? [i] : [])), frag: save.frag, rose: false, spent: 0, save: structuredClone(save), over: '', ...(def.rooms.some((r) => r.mate) ? { lawn: freshLawn() } : {}) },
  };
  hero.hp = ally.hp = maxHp(s);
  setTheStage(s);
  if (save.duel && s.story!.lawn) resumeDuel({ s, map, ev: [] });
  return s;
}
