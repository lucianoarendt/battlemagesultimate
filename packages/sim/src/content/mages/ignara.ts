import type { MageDef } from '../types.ts';

export const ignara: MageDef = {
  id: 'ignara', name: 'Ignara', title: 'A Forja Viva',
  lore: 'Nasci na boca do vulcão com o cabelo pegando fogo, e nunca vi motivo para apagar!',
  color: '#e8622c', magic: '#ff9a3d', speed: 166, manaRegen: 15, prefer: 200,
  abilities: [
    {
      name: 'Bola de Fogo', desc: 'Explode ao tocar e queima.',
      mana: 14, cooldown: 0.52, windup: 0.1, ai: { use: 'poke', range: 400 },
      effects: [{ type: 'projectile', id: 'fireball', speed: 345, radius: 10, damage: 9, life: 1.5, explode: { radius: 42, damage: 4 }, status: [{ k: 'burn', t: 1.2, v: 2 }] }],
    },
    {
      name: 'Meteoro', desc: 'Uma rocha em brasa cai onde você apontar.',
      mana: 42, cooldown: 7.5, windup: 0.2, ai: { use: 'area', range: 340 },
      effects: [{ type: 'zone', id: 'meteor', at: 'aim', range: 350, radius: 60, delay: 0.8, duration: 0, damage: 25, knockback: 240, status: [{ k: 'burn', t: 2, v: 3 }] }],
    },
    {
      name: 'Sopro de Dragão', desc: 'Leque curto de chamas.',
      mana: 38, cooldown: 6.5, windup: 0.15, ai: { use: 'burst', range: 130 },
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
      name: 'Dragão da Forja', desc: 'Um dragão de fogo atravessa a arena serpenteando na direção da mira e deixa o chão em chamas. Saia do caminho dele.',
      mana: 0, cooldown: 0, windup: 1, ai: { use: 'area', range: 480 },
      effects: [
        { type: 'zone', id: 'ult_dragon', at: 'self', radius: 0, delay: 0, duration: 3.5, damage: 0, scene: true },
        { type: 'zone', id: 'dragon_fire', at: 'self', radius: 74, delay: 0.6, duration: 3, every: 0.5, damage: 22, tick: 3, knockback: 150, status: [{ k: 'burn', t: 1.2, v: 3 }], count: 18, step: 60, weave: 50, stepDelay: 0.1 },
      ],
    },
  ],
};
