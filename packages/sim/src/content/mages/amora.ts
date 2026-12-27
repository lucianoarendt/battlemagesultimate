import type { MageDef } from '../types.ts';

export const amora: MageDef = {
  id: 'amora', name: 'Amora', title: 'A Maga do Amor',
  lore: 'Mando uma cartinha para o rival antes da luta e outra depois, para ele não ficar triste!',
  color: '#f06a9c', magic: '#ff9cc4', speed: 164, manaRegen: 15, prefer: 250,
  abilities: [
    {
      name: 'Coraçãozinho', desc: 'Voa devagar e faz uma curva leve atrás do rival.',
      mana: 14, cooldown: 0.6, windup: 0.1, ai: { use: 'poke', range: 400 },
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
      name: 'Cupido Colossal', desc: 'Chovem corações atrás do rival e, no fim, o Cupido larga um coração gigante. Os que acertam curam a Amora; o gigante encanta.',
      mana: 0, cooldown: 0, windup: 1, ai: { use: 'area', range: 330 },
      effects: [
        { type: 'zone', id: 'ult_cupid', at: 'self', radius: 0, delay: 0, duration: 4.8, damage: 0, scene: true },
        { type: 'zone', id: 'heart_rain', at: 'enemy', radius: 44, delay: 0.75, duration: 0, damage: 7, lifesteal: 0.2, status: [{ k: 'slow', t: 0.6, v: 0.25 }], count: 12, scatter: 100, wait: 0.2, stepDelay: 0.17 },
        { type: 'zone', id: 'giant_heart', at: 'enemy', radius: 128, delay: 1.15, duration: 0, damage: 20, lifesteal: 0.2, status: [{ k: 'charm', t: 0.9, v: 0.6 }], wait: 2.5 },
      ],
    },
  ],
};
