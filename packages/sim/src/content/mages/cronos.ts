import type { MageDef } from '../types.ts';

export const cronos: MageDef = {
  id: 'cronos', name: 'Crona', title: 'A Relojoeira do Vazio',
  lore: 'Já vi esta luta acabar de todos os jeitos, e voltei para escolher o melhor.',
  color: '#8d5fd3', magic: '#d59bff', speed: 164, manaRegen: 15, prefer: 240,
  abilities: [
    {
      name: 'Ponteiro', desc: 'Vai longe e volta até ela. Na volta, pode ferir de novo.',
      mana: 15, cooldown: 0.56, windup: 0.1, ai: { use: 'poke', range: 420 },
      effects: [{ type: 'projectile', id: 'clock_hand', speed: 400, radius: 9, damage: 9, life: 3, boomerang: { out: 1.2, damage: 3 }, pierce: true }],
    },
    {
      name: 'Miragem', desc: 'Dois futuros iguais a ela atacam junto. Aperte de novo para trocar de lugar com um deles.',
      mana: 50, cooldown: 14, windup: 0.1, ai: { use: 'burst', range: 380 },
      effects: [
        {
          type: 'summon', id: 'mirage', count: 2, hp: 12, speed: 160, damage: 0, radius: 11, life: 5, every: 1, ai: 'double',
          shoot: { type: 'projectile', id: 'mirage_hand', speed: 400, radius: 9, damage: 2, life: 3, boomerang: { out: 1.2, damage: 1 }, pierce: true },
        },
        { type: 'status', status: { k: 'invis', t: 1.8 } },
        { type: 'status', status: { k: 'haste', t: 1.8, v: 0.25 } },
      ],
    },
    {
      name: 'Bolha do Tempo', desc: 'Dentro dela, o rival e as magias dele quase param.',
      mana: 45, cooldown: 11, windup: 0.2, ai: { use: 'area', range: 300 },
      effects: [{ type: 'zone', id: 'time_bubble', at: 'aim', range: 320, radius: 80, delay: 0.25, duration: 3.5, every: 0.5, damage: 3, projectileSlow: 0.25, status: [{ k: 'slow', t: 0.6, v: 0.55 }] }],
    },
    {
      name: 'Retrocesso', desc: 'Volta para onde estava há 2,5 segundos e recupera parte da vida perdida.',
      mana: 40, cooldown: 11, windup: 0, ai: { use: 'escape', range: 200 },
      effects: [{ type: 'rewind', seconds: 2.5, healRatio: 0.5 }],
    },
    {
      name: 'Meia-Noite', desc: 'Um relógio colossal se abre no chão e o ponteiro varre as doze horas. A última badalada cai sob o rival: se pegar, ele para no tempo por 2 segundos, e tudo o que ela acertar nesse intervalo dói de uma vez no fim.',
      mana: 0, cooldown: 0, windup: 1, ai: { use: 'burst', range: 215 },
      effects: [
        { type: 'zone', id: 'ult_clock', at: 'self', radius: 0, delay: 0, duration: 6.4, damage: 0, scene: true },
        { type: 'zone', id: 'hour', at: 'self', radius: 11, length: 225, delay: 0.75, duration: 0, damage: 8, count: 12, turn: Math.PI / 6, wait: 0.15, stepDelay: 0.15 },
        { type: 'zone', id: 'midnight', at: 'enemy', radius: 150, delay: 1.2, duration: 0, damage: 6, halts: 2, wait: 2.5 },
        {
          type: 'summon', id: 'echo', count: 3, hp: 12, speed: 120, damage: 0, radius: 11, life: 5, every: 1.5, ai: 'decoy',
          shoot: { type: 'projectile', id: 'echo_hand', speed: 230, radius: 8, damage: 5, life: 1.7 },
        },
      ],
    },
  ],
};
