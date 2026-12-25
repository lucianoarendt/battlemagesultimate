import type { MageDef } from '../types.ts';

export const ignara: MageDef = {
  id: 'ignara', name: 'Ignara', title: 'A Forja Viva',
  lore: 'Nasceu na boca do vulcão. O cabelo nunca apagou.',
  color: '#e8622c', magic: '#ff9a3d', speed: 166, manaRegen: 15, prefer: 200,
  abilities: [
    {
      name: 'Bola de Fogo', desc: 'Explode ao tocar e queima.',
      mana: 14, cooldown: 0.52, windup: 0.1, ai: { use: 'poke', range: 400 },
      effects: [{ type: 'projectile', id: 'fireball', speed: 345, radius: 10, damage: 9, life: 1.4, explode: { radius: 42, damage: 4 }, status: [{ k: 'burn', t: 1.2, v: 2 }] }],
    },
    {
      name: 'Meteoro', desc: 'Uma rocha em brasa cai onde você apontar.',
      mana: 45, cooldown: 8, windup: 0.2, ai: { use: 'area', range: 340 },
      effects: [{ type: 'zone', id: 'meteor', at: 'aim', range: 350, radius: 60, delay: 0.8, duration: 0, damage: 25, knockback: 240, status: [{ k: 'burn', t: 2, v: 3 }] }],
    },
    {
      name: 'Sopro de Dragão', desc: 'Leque curto de chamas.',
      mana: 40, cooldown: 7, windup: 0.15, ai: { use: 'burst', range: 130 },
      effects: [{ type: 'projectile', id: 'flame', speed: 290, radius: 11, damage: 7, life: 0.55, count: 7, spread: 1.05, status: [{ k: 'burn', t: 2, v: 3 }] }],
    },
    {
      name: 'Rastro de Brasa', desc: 'Dispara para a frente deixando o chão em chamas.',
      mana: 30, cooldown: 6, windup: 0, ai: { use: 'escape', range: 180 },
      effects: [{
        type: 'dash', id: 'ember_dash', distance: 190, time: 0.27, damage: 6, radius: 18, trailEvery: 0.07,
        trail: { type: 'zone', id: 'ember', at: 'self', radius: 22, delay: 0, duration: 2.4, every: 0.5, damage: 3, status: [{ k: 'burn', t: 1, v: 2 }] },
      }],
    },
    {
      name: 'Chuva de Meteoros', desc: 'O céu desaba sobre uma área enorme.',
      mana: 80, cooldown: 34, windup: 0.5, ai: { use: 'area', range: 320 },
      effects: [{ type: 'zone', id: 'meteor_small', at: 'aim', range: 340, radius: 46, delay: 0.75, duration: 0, damage: 13, knockback: 120, status: [{ k: 'burn', t: 1.5, v: 3 }], count: 13, scatter: 135, stepDelay: 0.15 }],
    },
  ],
};
