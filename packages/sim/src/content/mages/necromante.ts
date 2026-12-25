import type { MageDef } from '../types.ts';

export const necromante: MageDef = {
  id: 'necromante', name: 'Necromante', title: 'O Primeiro Mago',
  lore: 'Manto cor de sangue, olhar de quem já morreu uma vez. O orbe azul é o mesmo de sempre.',
  color: '#9d2a25', magic: '#6fb7ff', speed: 160, manaRegen: 15, prefer: 250,
  abilities: [
    {
      name: 'Orbe da Alma', desc: 'Orbe azul e branco que atravessa a arena.',
      mana: 14, cooldown: 0.5, windup: 0.1, ai: { use: 'poke', range: 430 },
      effects: [{ type: 'projectile', id: 'soul_orb', speed: 330, radius: 9, damage: 11, life: 1.5, knockback: 60 }],
    },
    {
      name: 'Erguer Esqueletos', desc: 'Dois esqueletos perseguem o rival por 9 segundos.',
      mana: 45, cooldown: 11, windup: 0.35, ai: { use: 'burst', range: 420 },
      effects: [{ type: 'summon', id: 'skeleton', count: 2, hp: 24, speed: 112, damage: 6, radius: 10, life: 9, every: 0.9, ai: 'chase' }],
    },
    {
      name: 'Dreno Vital', desc: 'Raio carmesim em linha: fere e devolve vida ao Necromante.',
      mana: 40, cooldown: 7, windup: 0.15, ai: { use: 'poke', range: 240 },
      effects: [{ type: 'zone', id: 'drain', at: 'self', radius: 15, length: 270, delay: 0.25, duration: 0, damage: 17, lifesteal: 0.8, status: [{ k: 'slow', t: 1, v: 0.3 }] }],
    },
    {
      name: 'Passo Sombrio', desc: 'Some e reaparece adiante. A sombra deixada para trás atrasa quem pisa.',
      mana: 30, cooldown: 6, windup: 0, ai: { use: 'escape', range: 160 },
      effects: [
        { type: 'zone', id: 'shadow_pool', at: 'self', radius: 42, delay: 0, duration: 2.2, every: 0.4, damage: 2, status: [{ k: 'slow', t: 0.6, v: 0.4 }] },
        { type: 'blink', id: 'shadow_step', distance: 150 },
      ],
    },
    {
      name: 'Marcha dos Condenados', desc: 'Mãos rompem o chão, prendem e ferem; três esqueletos sobem com elas.',
      mana: 80, cooldown: 32, windup: 0.45, ai: { use: 'area', range: 300 },
      effects: [
        { type: 'zone', id: 'grave_hands', at: 'aim', range: 320, radius: 98, delay: 0.55, duration: 3.6, every: 0.45, damage: 5, status: [{ k: 'slow', t: 0.6, v: 0.55 }] },
        { type: 'summon', id: 'skeleton', count: 3, hp: 24, speed: 112, damage: 6, radius: 10, life: 9, every: 0.9, ai: 'chase' },
      ],
    },
  ],
};
