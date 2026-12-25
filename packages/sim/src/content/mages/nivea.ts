import type { MageDef } from '../types.ts';

export const nivea: MageDef = {
  id: 'nivea', name: 'Nívea', title: 'A Última Geada',
  lore: 'Fala baixo e anda devagar. Quem corre dela escorrega.',
  color: '#8fd3ea', magic: '#aef0ff', speed: 156, manaRegen: 16, prefer: 270,
  abilities: [
    {
      name: 'Lasca de Gelo', desc: 'Cada acerto esfria; o quarto congela o rival.',
      mana: 13, cooldown: 0.54, windup: 0.1, ai: { use: 'poke', range: 430 },
      effects: [{ type: 'projectile', id: 'ice_shard', speed: 350, radius: 8, damage: 8, life: 1.35, status: [{ k: 'chill', t: 3.5, v: 1 }, { k: 'slow', t: 0.8, v: 0.18 }] }],
    },
    {
      name: 'Nova Glacial', desc: 'Onda de frio ao redor que congela por um momento.',
      mana: 45, cooldown: 10, windup: 0.25, ai: { use: 'burst', range: 95 },
      effects: [{ type: 'zone', id: 'frost_nova', at: 'self', radius: 104, delay: 0.1, duration: 0, damage: 13, status: [{ k: 'stun', t: 0.8 }, { k: 'slow', t: 2, v: 0.35 }] }],
    },
    {
      name: 'Couraça de Gelo', desc: 'Escudo de 30 pontos por 5 segundos, com lascas que saltam em volta.',
      mana: 40, cooldown: 12, windup: 0.1, ai: { use: 'defend', range: 999 },
      effects: [
        { type: 'status', status: { k: 'shield', t: 5, v: 30 } },
        { type: 'projectile', id: 'ice_splinter', speed: 260, radius: 6, damage: 5, life: 0.6, count: 8, spread: 5.5, status: [{ k: 'chill', t: 3.5, v: 1 }] },
      ],
    },
    {
      name: 'Deslize', desc: 'Patina para longe sobre uma trilha de gelo que atrasa o rival.',
      mana: 28, cooldown: 6, windup: 0, ai: { use: 'escape', range: 200 },
      effects: [{
        type: 'dash', id: 'glide', distance: 215, time: 0.36, damage: 0, radius: 14, trailEvery: 0.08,
        trail: { type: 'zone', id: 'frost_trail', at: 'self', radius: 26, delay: 0, duration: 3, every: 0.3, damage: 1, status: [{ k: 'slow', t: 0.6, v: 0.45 }] },
      }],
    },
    {
      name: 'Nevasca', desc: 'Tempestade que cobre meia arena, esfriando quem fica dentro.',
      mana: 80, cooldown: 33, windup: 0.4, ai: { use: 'area', range: 330 },
      effects: [{ type: 'zone', id: 'blizzard', at: 'aim', range: 340, radius: 140, delay: 0.5, duration: 4.5, every: 0.6, damage: 4, status: [{ k: 'slow', t: 0.8, v: 0.4 }, { k: 'chill', t: 2.5, v: 1 }] }],
    },
  ],
};
