import type { MageDef } from '../types.ts';

export const nivea: MageDef = {
  id: 'nivea', name: 'Nívea', title: 'A Última Geada',
  lore: 'Fala baixo e anda devagar. Quem corre dela escorrega.',
  color: '#8fd3ea', magic: '#aef0ff', speed: 156, manaRegen: 17, prefer: 270,
  abilities: [
    {
      name: 'Lasca de Gelo', desc: 'Cada acerto esfria; o quarto congela o rival.',
      mana: 13, cooldown: 0.54, windup: 0.1, ai: { use: 'poke', range: 430 },
      effects: [{ type: 'projectile', id: 'ice_shard', speed: 350, radius: 8, damage: 8, life: 1.35, freezes: 30, status: [{ k: 'chill', t: 3.5, v: 1 }, { k: 'slow', t: 0.8, v: 0.18 }] }],
    },
    {
      name: 'Nova Glacial', desc: 'Onda de frio ao redor que congela por um momento.',
      mana: 42, cooldown: 9, windup: 0.25, ai: { use: 'burst', range: 95 },
      effects: [{ type: 'zone', id: 'frost_nova', at: 'self', radius: 104, delay: 0.1, duration: 0, damage: 13, freezes: true, status: [{ k: 'stun', t: 0.8 }, { k: 'slow', t: 2, v: 0.35 }] }],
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
        trail: { type: 'zone', id: 'frost_trail', at: 'self', radius: 26, delay: 0, duration: 3, every: 0.3, damage: 1, freezes: true, status: [{ k: 'slow', t: 0.6, v: 0.45 }] },
      }],
    },
    {
      name: 'Colosso da Nevasca', desc: 'A nevasca toma a arena inteira: o vento empurra, lanças de gelo caem perto do rival e um colosso golpeia o chão duas vezes onde ela mirou.',
      mana: 0, cooldown: 0, windup: 1, ai: { use: 'area', range: 330 },
      effects: [
        { type: 'zone', id: 'ult_storm', at: 'arena', radius: 760, delay: 0.5, duration: 6, every: 0.6, damage: 0, wind: 40, status: [{ k: 'slow', t: 0.8, v: 0.22 }] },
        { type: 'zone', id: 'colossus_slam', at: 'aim', range: 330, radius: 112, delay: 1.2, duration: 1, damage: 22, knockback: 180, freezes: true, status: [{ k: 'chill', t: 3, v: 2 }], count: 2, stepDelay: 2.7 },
        { type: 'zone', id: 'ice_lance', at: 'enemy', radius: 40, delay: 0.75, duration: 0.9, damage: 11, status: [{ k: 'chill', t: 2.5, v: 1 }], count: 13, scatter: 85, wait: 0.9, stepDelay: 0.38 },
      ],
    },
  ],
};
