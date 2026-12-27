import type { MageDef } from '../types.ts';

export const voltaire: MageDef = {
  id: 'voltaire', name: 'Voltaire', title: 'O Para-Raios',
  lore: 'Sete raios já me atingiram, e gostei de seis, porque o sétimo me respondeu tudo.',
  color: '#e6c530', magic: '#ffe95e', speed: 176, manaRegen: 15, prefer: 230,
  abilities: [
    {
      name: 'Faísca', desc: 'Muito rápida e ricocheteia nas paredes.',
      mana: 11, cooldown: 0.36, windup: 0.06, ai: { use: 'poke', range: 420 },
      effects: [{ type: 'projectile', id: 'spark', speed: 470, radius: 6, damage: 7, life: 1.3, bounce: 2 }],
    },
    {
      name: 'Relâmpago', desc: 'Linha mira por um instante, depois o raio cai de uma vez.',
      mana: 38, cooldown: 6.5, windup: 0.1, ai: { use: 'poke', range: 420 },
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
      name: 'Avatar da Tempestade', desc: 'O céu se fecha e o avatar acorda: oito raios caçam o rival e um último golpe cai de uma vez sobre ele.',
      mana: 0, cooldown: 0, windup: 1, ai: { use: 'area', range: 700 },
      effects: [
        { type: 'zone', id: 'ult_avatar', at: 'self', radius: 0, delay: 0, duration: 5.6, damage: 0, scene: true },
        { type: 'zone', id: 'sky_strike', at: 'enemy', radius: 42, delay: 0.56, duration: 0, damage: 9, status: [{ k: 'slow', t: 0.4, v: 0.25 }], count: 8, wait: 0.3, stepDelay: 0.42 },
        { type: 'zone', id: 'judgment', at: 'enemy', radius: 108, delay: 1.35, duration: 0, damage: 28, knockback: 200, status: [{ k: 'stun', t: 0.4 }], wait: 3.8 },
      ],
    },
  ],
};
