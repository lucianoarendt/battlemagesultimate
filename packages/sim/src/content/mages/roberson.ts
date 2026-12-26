import type { MageDef } from '../types.ts';

export const roberson: MageDef = {
  id: 'roberson', name: 'Roberson', title: 'O Barqueiro Corcunda',
  lore: 'Ninguém sabe de onde veio, nem por que não larga a barca. A floresta obedece a ele.',
  color: '#c9c9c9', magic: '#5fc77b', speed: 164, manaRegen: 16, prefer: 220,
  abilities: [
    {
      name: 'Flecha de Madeira', desc: 'Galho torto com ponta de pedra. Rápida e pesada.',
      mana: 14, cooldown: 0.5, windup: 0.1, ai: { use: 'poke', range: 470 },
      effects: [{ type: 'projectile', id: 'wooden_arrow', speed: 390, radius: 8, damage: 12, life: 1.35, knockback: 110 }],
    },
    {
      name: 'Raízes Famintas', desc: 'Raízes brotam no alvo e prendem por um instante.',
      mana: 40, cooldown: 8, windup: 0.2, ai: { use: 'area', range: 330 },
      effects: [{ type: 'zone', id: 'roots', at: 'aim', range: 340, radius: 48, delay: 0.45, duration: 0, damage: 9, status: [{ k: 'root', t: 1.2 }] }],
    },
    {
      name: 'Muralha de Espinhos', desc: 'Ergue uma sebe que bloqueia magias e fere quem encosta.',
      mana: 40, cooldown: 11, windup: 0.2, ai: { use: 'defend', range: 260 },
      effects: [{ type: 'wall', id: 'thorn_wall', count: 7, spacing: 25, dist: 58, radius: 14, hp: 26, life: 5, contactDamage: 7, status: [{ k: 'slow', t: 0.8, v: 0.35 }] }],
    },
    {
      name: 'Investida da Barca', desc: 'Ergue a proa e atropela tudo pela frente.',
      mana: 30, cooldown: 6.5, windup: 0.05, ai: { use: 'engage', range: 220 },
      effects: [{ type: 'dash', id: 'canoe', distance: 235, time: 0.42, damage: 14, radius: 22, knockback: 330 }],
    },
    {
      name: 'Ira da Floresta', desc: 'Uma fileira de raízes gigantes avança enquanto flechas saem para todos os lados.',
      mana: 80, cooldown: 32, windup: 0.4, ai: { use: 'area', range: 340 },
      effects: [
        { type: 'zone', id: 'great_roots', at: 'self', radius: 50, delay: 0.35, duration: 0, damage: 17, knockback: 160, status: [{ k: 'root', t: 0.7 }], count: 7, step: 62, stepDelay: 0.11 },
        { type: 'projectile', id: 'wooden_arrow', speed: 390, radius: 8, damage: 12, life: 1.35, knockback: 110, count: 10, spread: 5.65 },
      ],
    },
  ],
};
