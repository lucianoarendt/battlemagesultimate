import { WORLD_SPECS } from './world.ts';
import { FOES } from './story/foes.ts';
import { CLOCK_SPECS } from './story/cronometro.ts';
import { PARK_SPECS } from './story/brinquedos.ts';
import { LAWN_SPECS } from './story/barao.ts';
import { STORY_SPECS } from './story/relics.ts';
import { asSummon } from './story/types.ts';
import { MAGES } from './mages/index.ts';
import { MAPS } from './maps/index.ts';
import type { DashSpec, Effect, ProjectileSpec, SummonSpec, WallSpec, ZoneSpec } from './types.ts';

/** O estado guarda só o id do efeito; estes índices levam de volta à definição. */
export const PROJECTILES = new Map<string, ProjectileSpec>();
export const ZONES = new Map<string, ZoneSpec>();
export const WALLS = new Map<string, WallSpec>();
export const DASHES = new Map<string, DashSpec>();
export const SUMMONS = new Map<string, SummonSpec>();

/** Efeitos de supremas: somados, respeitam o teto de dano por uso. */
export const ULT_EFFECTS = new Set<string>();
/** Tiros do ataque básico de cada mago, com as versões que as relíquias trocam. */
export const BASICS = new Set<string>();

function register(e: Effect, ult = false): void {
  if (ult && 'id' in e) ULT_EFFECTS.add(e.id);
  switch (e.type) {
    case 'projectile': PROJECTILES.set(e.id, e); break;
    case 'zone': ZONES.set(e.id, e); if (e.releases) register(e.releases, ult); break;
    case 'wall': WALLS.set(e.id, e); break;
    case 'dash': DASHES.set(e.id, e); if (e.trail) register(e.trail); break;
    case 'summon': SUMMONS.set(e.id, e); if (e.strike) register(e.strike, ult); if (e.shoot) register(e.shoot, ult); break;
    default: break;
  }
}
WORLD_SPECS.forEach((e) => register(e));
STORY_SPECS.forEach((e) => register(e));
CLOCK_SPECS.forEach((e) => register(e));
PARK_SPECS.forEach((e) => register(e));
LAWN_SPECS.forEach((e) => register(e));
for (const f of Object.values(FOES)) { register(asSummon(f)); f.attacks.forEach((a) => a.effects.forEach((e) => register(e))); }
for (const mage of Object.values(MAGES)) mage.abilities.forEach((ab, slot) => ab.effects.forEach((e) => register(e, slot === 4)));
for (const mage of Object.values(MAGES)) for (const e of mage.abilities[0].effects) if ('id' in e) for (const id of [e.id, `${e.id}_deep`]) if (PROJECTILES.has(id)) BASICS.add(id);
for (const map of Object.values(MAPS)) for (const m of map.mechanics) if (m.type === 'meteors') register(m.zone);

export function spec<T>(index: Map<string, T>, id: string): T {
  const s = index.get(id);
  if (!s) throw new Error(`Efeito '${id}' não registrado`);
  return s;
}
