import type { MageDef } from '../types.ts';

export const amora: MageDef = {
  id: 'amora', name: 'Amora', title: 'A Maga do Amor',
  lore: 'Manda cartinha para o rival antes da luta. E depois também.',
  color: '#f06a9c', magic: '#ff9cc4', speed: 164, manaRegen: 15, prefer: 250,
  abilities: [
    {
      name: 'Coraçãozinho', desc: 'Voa devagar e faz uma curva leve atrás do rival.',
      mana: 13, cooldown: 0.56, windup: 0.1, ai: { use: 'poke', range: 400 },
      effects: [{ type: 'projectile', id: 'love_heart', speed: 335, radius: 8, damage: 7, life: 1.45, homing: 1 }],
    },
    {
      name: 'Beijo Encantado', desc: 'Quem recebe anda até ela por um instante, sem atacar. Usar a mobilidade quebra o encanto.',
      mana: 45, cooldown: 10, windup: 0.22, ai: { use: 'burst', range: 320 },
      effects: [{ type: 'projectile', id: 'kiss', speed: 300, radius: 12, damage: 9, life: 1.2, status: [{ k: 'charm', t: 1, v: 0.6 }] }],
    },
    {
      name: 'Escudo de Carinho', desc: 'Escudo de 20 pontos por 4 segundos, que cura aos poucos.',
      mana: 40, cooldown: 12, windup: 0.1, ai: { use: 'defend', range: 999 },
      effects: [{ type: 'status', status: { k: 'shield', t: 4, v: 20 } }, { type: 'status', status: { k: 'regen', t: 4, v: 3 } }],
    },
    {
      name: 'Laço de Fita', desc: 'Rodopia para longe. A fita que fica no chão puxa e atrasa o rival.',
      mana: 28, cooldown: 6.5, windup: 0, ai: { use: 'escape', range: 200 },
      effects: [
        { type: 'zone', id: 'ribbon', at: 'self', radius: 84, delay: 0.3, duration: 0, damage: 7, knockback: -260, status: [{ k: 'slow', t: 1, v: 0.35 }] },
        { type: 'dash', id: 'twirl', distance: 190, time: 0.34, damage: 0, radius: 14 },
      ],
    },
    {
      name: 'Chuva de Corações', desc: 'Corações enormes caem onde ela mira. Cada um que acerta também cura a Amora.',
      mana: 80, cooldown: 33, windup: 0.4, ai: { use: 'area', range: 340 },
      effects: [{ type: 'zone', id: 'heart_rain', at: 'aim', range: 340, radius: 46, delay: 0.55, duration: 0, damage: 10, lifesteal: 0.4, count: 13, scatter: 115, stepDelay: 0.17, status: [{ k: 'slow', t: 0.8, v: 0.3 }] }],
    },
  ],
};
