import type { MageDef, ProjectileSpec } from '../types.ts';

/** Os espíritos que a árvore solta. Muros, objetos e espinhos seguram todos, menos no salto de saída. */
const CROW: ProjectileSpec = { type: 'projectile', id: 'spirit_crow', speed: 235, radius: 8, damage: 4, life: 2, homing: 0.6, over: 0.35 };
const WOLF: ProjectileSpec = { type: 'projectile', id: 'spirit_wolf', speed: 330, radius: 10, damage: 5, life: 1.25, knockback: 90, over: 0.25 };
const STAG: ProjectileSpec = { type: 'projectile', id: 'spirit_stag', speed: 310, radius: 18, damage: 9, life: 1.5, knockback: 420, pierce: true, over: 0.3 };

export const roberson: MageDef = {
  id: 'roberson', name: 'Roberson', title: 'O Barqueiro Corcunda',
  lore: 'Levo as almas de tudo o que é vivo e ouço a última súplica de cada uma, e por isso a natureza ouve as minhas.',
  color: '#c9c9c9', magic: '#5fc77b', speed: 164, manaRegen: 16, prefer: 220, sails: 1.25,
  abilities: [
    {
      name: 'Flecha de Madeira', desc: 'Galho torto com ponta de pedra. Rápida e pesada.',
      mana: 14, cooldown: 0.5, windup: 0.1, ai: { use: 'poke', range: 470 },
      effects: [{ type: 'projectile', id: 'wooden_arrow', speed: 390, radius: 8, damage: 12, life: 1.35, knockback: 110 }],
    },
    {
      name: 'Raízes Famintas', desc: 'Raízes brotam no alvo e prendem por um instante.',
      mana: 36, cooldown: 7, windup: 0.2, ai: { use: 'area', range: 330 },
      effects: [{ type: 'zone', id: 'roots', at: 'aim', range: 340, radius: 48, delay: 0.45, duration: 0, damage: 9, status: [{ k: 'root', t: 1.2 }] }],
    },
    {
      name: 'Muralha de Espinhos', desc: 'Ergue uma sebe que bloqueia magias e fere quem encosta.',
      mana: 38, cooldown: 10, windup: 0.2, ai: { use: 'defend', range: 260 },
      effects: [{ type: 'wall', id: 'thorn_wall', count: 7, spacing: 25, dist: 58, radius: 14, hp: 26, life: 5, contactDamage: 7, status: [{ k: 'slow', t: 0.8, v: 0.35 }] }],
    },
    {
      name: 'Investida da Barca', desc: 'Ergue a proa e atropela tudo pela frente. Na água e na lava, a barca vai mais longe, anda 25% mais rápido e não se queima.',
      mana: 30, cooldown: 6.5, windup: 0.05, ai: { use: 'engage', range: 220 },
      effects: [{ type: 'dash', id: 'canoe', distance: 235, time: 0.42, damage: 14, radius: 22, knockback: 330 }],
    },
    {
      name: 'Floresta Amaldiçoada', desc: 'Uma árvore-caveira rompe o chão onde ele mirou, cercada de raízes. Dela saem espíritos de bichos: corvos que fazem a curva, lobos que correm em linha reta e um cervo que arrasta quem pega.',
      mana: 0, cooldown: 0, windup: 1, ai: { use: 'area', range: 330 },
      effects: [
        { type: 'zone', id: 'ult_tree', at: 'aim', range: 330, radius: 0, delay: 0, duration: 5, damage: 0, scene: true },
        { type: 'zone', id: 'skull_tree', at: 'aim', range: 330, radius: 88, delay: 0.95, duration: 0, damage: 24, knockback: 170 },
        { type: 'zone', id: 'grave_roots', at: 'aim', range: 330, radius: 42, delay: 0.72, duration: 0.9, damage: 18, status: [{ k: 'root', t: 0.7 }], count: 7, ring: 142, wait: 0.7 },
        { type: 'zone', id: 'crow_call', at: 'aim', range: 330, radius: 0, delay: 0.6, duration: 0, damage: 0, scene: true, releases: CROW, swerve: 0.9, count: 2, wait: 1.1, stepDelay: 0.3 },
        { type: 'zone', id: 'wolf_call', at: 'aim', range: 330, radius: 0, delay: 0.7, duration: 0, damage: 0, scene: true, releases: WOLF, count: 3, wait: 1.9, stepDelay: 0.45 },
        { type: 'zone', id: 'stag_call', at: 'aim', range: 330, radius: 0, delay: 1, duration: 0, damage: 0, scene: true, releases: STAG, wait: 3.2 },
      ],
    },
  ],
};
