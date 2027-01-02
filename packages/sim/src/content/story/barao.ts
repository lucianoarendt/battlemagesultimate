import type { AbilityDef, Effect, ProjectileSpec, ZoneSpec } from '../types.ts';
import type { MageId } from '../mages/index.ts';
import type { FoeDef } from './types.ts';

/** O Barão Caldeira: os golpes de cada encaixe, as magias que os magos emprestam e o orbe do último duelo. */
const area = (id: string, z: Partial<ZoneSpec>): ZoneSpec => ({ type: 'zone', id, at: 'self', radius: 30, delay: 0.7, duration: 0, damage: 13, ...z });

export const BARON: FoeDef = {
  id: 'barao', name: 'O Barão Caldeira', title: 'Dono de tudo o que alguém largou', hp: 3000, speed: 150, radius: 22, keep: 0, push: 0, boss: true, baron: true,
  // Cada golpe sai de uma parte do corpo. Os cinco do meio seguem a ordem dos encaixes.
  attacks: [
    { anim: 'fogo', min: 0, max: 999, windup: 0.6, after: 0.4, rest: 1, effects: [area('barao_fogo', { radius: 20, length: 560, count: 3, turn: 0.42, damage: 14, tick: 4, duration: 2.5, every: 0.5, status: [{ k: 'burn', t: 1, v: 2 }] })] }, // grelha do peito
    { anim: 'geada', min: 0, max: 999, windup: 0.5, after: 0.4, rest: 1, hold: 1.5, effects: [area('barao_geada', { at: 'enemy', range: 900, radius: 42, delay: 0.8, count: 3, stepDelay: 0.5, damage: 12, tick: 2, duration: 2, every: 0.5, status: [{ k: 'slow', t: 0.8, v: 0.35 }] })] }, // luva esquerda
    { anim: 'raios', min: 0, max: 999, windup: 0.6, after: 0.4, rest: 1, hold: 1.4, effects: [area('barao_raios', { radius: 14, length: 520, count: 6, turn: Math.PI / 3 }), area('barao_raios_vao', { radius: 14, length: 520, count: 6, turn: Math.PI / 3, wait: 0.75 })] }, // tesoura erguida
    { anim: 'corrente', min: 0, max: 999, windup: 0.5, after: 0.3, rest: 0.6, effects: [area('barao_corrente', { at: 'enemy', range: 900, radius: 78, delay: 0.8, damage: 13, tick: 0, duration: 3, every: 0.3, status: [{ k: 'slow', t: 0.5, v: 0.5 }] })] }, // relógio de bolso
    { anim: 'cartas', min: 0, max: 999, windup: 0.6, after: 0.4, rest: 1, effects: [{ type: 'projectile', id: 'barao_carta', speed: 150, radius: 9, damage: 9, life: 4, homing: 1.1, count: 4, spread: 1.9 }] }, // lacre na lapela
    { anim: 'estocada', min: 0, max: 165, windup: 0.4, after: 0.45, rest: 1.6, effects: [area('barao_estocada', { radius: 15, length: 150, delay: 0.7, damage: 11, knockback: 110 })] }, // tesoura fechada
    { anim: 'fagulhas', min: 0, max: 999, windup: 0.01, after: 0, rest: 1, effects: [area('barao_fagulhas', { at: 'enemy', range: 900, radius: 28, delay: 0.95, count: 4, scatter: 95, stepDelay: 0.08, damage: 8 })] }, // cartola
    { anim: 'descarga', min: 0, max: 999, windup: 0.9, after: 0.5, rest: 1, effects: [area('barao_descarga', { radius: 130, delay: 0.6, damage: 13, knockback: 760 })] }, // válvula da caldeira
  ],
};
/** Lugar de cada golpe fora dos encaixes em `BARON.attacks`. */
export const LUNGE = 5, SPARKS = 6, VENT = 7;

/** Quem empresta em cada encaixe, e o efeito. */
export const SOCKET_MAGES: readonly MageId[] = ['ignara', 'nivea', 'voltaire', 'cronos', 'amora'];
export const LENT: readonly ZoneSpec[] = [
  area('lent_meteoro', { radius: 96, delay: 0.8, damage: 90, knockback: 0, status: [{ k: 'burn', t: 2, v: 3 }] }),
  area('lent_nova', { radius: 130, delay: 0.1, damage: 24 }),
  area('lent_raio', { radius: 16, length: 460, delay: 0.3, damage: 46 }),
  area('lent_bolha', { radius: 96, delay: 0.25, duration: 5, every: 0.5, damage: 3 }),
  area('lent_beijo', { radius: 40, delay: 0.1, damage: 8 }),
];

/** O vapor das rodas lisas: `mine` fere os inimigos, `theirs` o lado de quem joga. Três células de largura. */
export const STEAM_MINE: ZoneSpec = area('vapor_meu', { radius: 40, length: 1100, damage: 16, knockback: 0 });
export const STEAM_THEIRS: ZoneSpec = area('vapor_deles', { radius: 40, length: 1100, damage: 10 });

/** O orbe de 2017, com a velocidade de lá: dá tempo de ver e de sair. O Barão ergue a mão antes de lançar. */
const orb = (id: string): ProjectileSpec => ({ type: 'projectile', id, speed: 250, radius: 9, damage: 20, life: 3, knockback: 60 });
const only = (id: string, windup: number): AbilityDef => ({ name: 'Orbe da Alma', desc: 'Só vale o orbe, e cinco acertos derrubam.', mana: 20, cooldown: 0.5, windup, ai: { use: 'poke', range: 900 }, effects: [orb(id)] });
export const DUEL = { mana: 300, regen: 5, hits: 5, /** A salvo depois de um acerto. */ touch: 1, kit: [only('orbe_duelo', 0.1), only('orbe_barao', 0.3)] } as const;

export const LAWN_SPECS: readonly Effect[] = [...LENT, STEAM_MINE, STEAM_THEIRS, ...DUEL.kit.flatMap((a) => a.effects)];
