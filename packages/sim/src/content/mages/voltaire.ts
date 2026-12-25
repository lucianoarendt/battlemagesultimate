import type { MageDef } from '../types.ts';

export const voltaire: MageDef = {
  id: 'voltaire', name: 'Voltaire', title: 'O Para-Raios',
  lore: 'Foi atingido por um raio sete vezes. Gostou de seis.',
  color: '#e6c530', magic: '#ffe95e', speed: 176, manaRegen: 15, prefer: 230,
  abilities: [
    {
      name: 'Faísca', desc: 'Muito rápida e ricocheteia nas paredes.',
      mana: 11, cooldown: 0.38, windup: 0.06, ai: { use: 'poke', range: 420 },
      effects: [{ type: 'projectile', id: 'spark', speed: 470, radius: 6, damage: 7, life: 1.3, bounce: 2 }],
    },
    {
      name: 'Relâmpago', desc: 'Linha mira por um instante, depois o raio cai de uma vez.',
      mana: 40, cooldown: 7, windup: 0.1, ai: { use: 'poke', range: 420 },
      effects: [{ type: 'zone', id: 'bolt', at: 'self', radius: 13, length: 460, delay: 0.38, duration: 0, damage: 21, status: [{ k: 'stun', t: 0.35 }] }],
    },
    {
      name: 'Orbe Estática', desc: 'Esfera lenta que descarrega em quem estiver por perto.',
      mana: 40, cooldown: 9, windup: 0.2, ai: { use: 'burst', range: 260 },
      effects: [{ type: 'projectile', id: 'static_orb', speed: 95, radius: 13, damage: 10, life: 4, pierce: true, aura: { radius: 78, damage: 4, every: 0.4 } }],
    },
    {
      name: 'Telerraio', desc: 'Vira raio e reaparece adiante, eletrocutando os dois pontos.',
      mana: 32, cooldown: 6, windup: 0, ai: { use: 'escape', range: 170 },
      effects: [
        { type: 'zone', id: 'thunderclap', at: 'self', radius: 52, delay: 0.05, duration: 0, damage: 8, knockback: 160 },
        { type: 'blink', id: 'bolt_step', distance: 170 },
        { type: 'zone', id: 'thunderclap', at: 'self', radius: 52, delay: 0.05, duration: 0, damage: 8, knockback: 160 },
      ],
    },
    {
      name: 'Olho da Tempestade', desc: 'Sete raios caçam o rival, um atrás do outro.',
      mana: 80, cooldown: 32, windup: 0.4, ai: { use: 'area', range: 700 },
      effects: [{ type: 'zone', id: 'sky_strike', at: 'enemy', radius: 40, delay: 0.55, duration: 0, damage: 13, status: [{ k: 'slow', t: 0.5, v: 0.3 }], count: 7, stepDelay: 0.42 }],
    },
  ],
};
