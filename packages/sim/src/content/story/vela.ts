import type { ProjectileSpec, StatusSpec } from '../types.ts';

/** A alma que velou o Necromante por mil anos. Ajuda pouco, de propósito: a dungeon continua sendo dele. */
export const WISP = {
  speed: 230, /** Quanto da velocidade pedida ela alcança a cada tick. */ glide: 0.24,
  /** Até onde se afasta dele. */ reach: { x: 250, y: 140 },
  /** Segundos entre fagulhas e entre um amparo e outro. */ spark: 0.5, guard: 14,
  /** Distância para amparar. */ near: 84, shield: { k: 'shield', t: 4, v: 8 } satisfies StatusSpec,
} as const;
export const WISP_SPARK: ProjectileSpec = { type: 'projectile', id: 'wisp_spark', speed: 270, radius: 5, damage: 2, life: 0.8 };
export const WISP_KIT = [
  { name: 'Fagulha', desc: 'Uma centelha fraca, para cutucar quem está longe.' },
  { name: 'Amparo', desc: 'Perto do Necromante, a chama dela amortece o golpe que ele levar.' },
] as const;
