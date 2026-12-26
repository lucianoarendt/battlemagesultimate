import type { MageId } from '../mages/index.ts';
import type { ProjectileSpec, SummonSpec, ZoneSpec } from '../types.ts';

/** Um golpe de inimigo. O aviso no chão vem do `delay` da área; `windup` é o corpo se preparando. */
export interface FoeAttack {
  /** Nome da animação no cliente. */ anim: string;
  /** Distância do alvo, em px, em que o golpe vale a pena. */ min: number; max: number;
  windup: number; /** Parado depois do golpe. */ after: number; /** Espera até o próximo golpe. */ rest: number;
  /** Tempo preso ao golpe depois de soltar, quando a série é longa. Sem isto, sai da própria série. */ hold?: number;
  /** Só a partir desta fase do chefe. */ phase?: number;
  /** Peso no sorteio entre os golpes possíveis. */ weight?: number;
  effects: (ProjectileSpec | ZoneSpec)[];
  /** Chama inimigos em volta. */ calls?: { foe: string; count: number };
}
export interface FoeDef {
  id: string; name: string; title?: string;
  hp: number; speed: number; radius: number;
  /** Distância que tenta manter. */ keep: number;
  /** Quanto resiste a empurrão: 1 não resiste, 0 não sai do lugar. */ push: number;
  /** Mortos-vivos mudam de lado diante do Portão dos Mortos. */ undead?: boolean;
  boss?: boolean;
  attacks: FoeAttack[];
}
/** Todo inimigo também é uma invocação, para as magias já saberem acertá-lo. */
export const asSummon = (f: FoeDef): SummonSpec => ({ type: 'summon', id: f.id, count: 1, hp: f.hp, speed: f.speed, damage: 0, radius: f.radius, life: 9999, every: 1, ai: 'chase' });

export interface Spawn { foe: string; /** Célula do mapa. */ at: readonly [col: number, row: number] }
export interface RoomDef {
  id: string; name: string;
  /** Interior, em células: coluna, linha, largura, altura. */ rect: readonly [number, number, number, number];
  waves: Spawn[][];
  /** Lugar da magia que volta aqui, e quando. */ learn?: { slot: number; on: 'start' | 'altar' | 'fire' | 'half' };
  /** Vencida a sala, três almas surgem em volta desta célula e oferecem relíquias. */ relic?: { rare?: boolean; at: readonly [col: number, row: number] };
  /** Precisa acender todos os altares da sala. */ altars?: boolean;
  frag: number;
}
export interface DoorDef { /** Células: coluna, linha. */ cells: readonly (readonly [number, number])[]; /** Abre quando esta sala termina. */ after?: string; /** Fecha durante a luta destas salas. */ seals: readonly string[] }
export interface DungeonDef {
  chapter: number; map: string; name: string; hero: MageId; boss: string;
  /** Magias com que se começa. */ known: readonly number[];
  rooms: RoomDef[]; doors: DoorDef[];
}
export interface RelicDef { id: string; name: string; desc: string; rare?: boolean; /** Só aparece para quem já tem esta magia. */ slot?: number; mage?: MageId }
export interface BoonDef { id: string; name: string; desc: string; costs: readonly number[] }
