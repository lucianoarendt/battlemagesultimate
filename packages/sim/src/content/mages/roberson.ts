import type { MageDef } from '../types.ts';

export const roberson: MageDef = {
  id: 'roberson', name: 'Roberson', title: 'O Barqueiro Corcunda',
  lore: 'Leva embora as almas de tudo o que é vivo e atende a última súplica de cada uma. Por isso, quando ele pede, a natureza escuta.',
  color: '#c9c9c9', magic: '#5fc77b', speed: 164, manaRegen: 16, prefer: 220, sails: true,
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
      name: 'Investida da Barca', desc: 'Ergue a proa e atropela tudo pela frente.',
      mana: 30, cooldown: 6.5, windup: 0.05, ai: { use: 'engage', range: 220 },
      effects: [{ type: 'dash', id: 'canoe', distance: 235, time: 0.42, damage: 14, radius: 22, knockback: 330 }],
    },
    {
      name: 'Floresta Amaldiçoada', desc: 'Uma árvore-caveira rompe o chão onde ele mirou e raízes colossais se abrem dela em três anéis. Entre um anel e outro há passagem.',
      mana: 0, cooldown: 0, windup: 1, ai: { use: 'area', range: 330 },
      effects: [
        { type: 'zone', id: 'ult_tree', at: 'aim', range: 330, radius: 0, delay: 0, duration: 4.4, damage: 0, scene: true },
        { type: 'zone', id: 'skull_tree', at: 'aim', range: 330, radius: 88, delay: 0.95, duration: 0, damage: 24, knockback: 170 },
        { type: 'zone', id: 'grave_roots', at: 'aim', range: 330, radius: 42, delay: 0.72, duration: 0.9, damage: 18, status: [{ k: 'root', t: 0.7 }], count: 7, ring: 142, wait: 0.7 },
        { type: 'zone', id: 'grave_roots', at: 'aim', range: 330, radius: 42, delay: 0.72, duration: 0.9, damage: 18, status: [{ k: 'root', t: 0.7 }], count: 10, ring: 230, wait: 1.15 },
        { type: 'zone', id: 'grave_roots', at: 'aim', range: 330, radius: 42, delay: 0.72, duration: 0.9, damage: 18, status: [{ k: 'root', t: 0.7 }], count: 13, ring: 318, wait: 1.6 },
      ],
    },
  ],
};
