import type { MageDef } from '../types.ts';

export const necromante: MageDef = {
  id: 'necromante', name: 'Necromante', title: 'O Primeiro Mago',
  lore: 'Já morri uma vez, e de lá só trouxe o manto cor de sangue e este orbe, que ainda é o mesmo.',
  color: '#9d2a25', magic: '#6fb7ff', speed: 160, manaRegen: 15, prefer: 250,
  abilities: [
    {
      name: 'Orbe da Alma', desc: 'Orbe azul e branco que atravessa a arena.',
      mana: 14, cooldown: 0.5, windup: 0.1, ai: { use: 'poke', range: 430 },
      effects: [{ type: 'projectile', id: 'soul_orb', speed: 330, radius: 9, damage: 11, life: 1.5, knockback: 60 }],
    },
    {
      name: 'Erguer Esqueletos', desc: 'Dois esqueletos perseguem o rival por 9 segundos.',
      mana: 45, cooldown: 13, windup: 0.35, ai: { use: 'burst', range: 420 },
      effects: [{ type: 'summon', id: 'skeleton', count: 2, hp: 24, speed: 112, damage: 6, radius: 10, life: 9, every: 0.9, ai: 'chase' }],
    },
    {
      name: 'Dreno Vital', desc: 'Raio carmesim em linha: fere e devolve vida ao Necromante.',
      mana: 40, cooldown: 7, windup: 0.15, ai: { use: 'poke', range: 240 },
      effects: [{ type: 'zone', id: 'drain', at: 'self', radius: 15, length: 270, delay: 0.25, duration: 0, damage: 17, lifesteal: 0.5, status: [{ k: 'slow', t: 1, v: 0.3 }] }],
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
      name: 'Portão dos Mortos', desc: 'O portão se abre: mãos colossais agarram o chão sob o rival, uma após a outra, e o Ceifador sai para caçá-lo.',
      mana: 0, cooldown: 0, windup: 1, ai: { use: 'area', range: 420 },
      effects: [
        { type: 'zone', id: 'ult_gate', at: 'self', radius: 0, delay: 0, duration: 4.6, damage: 0, scene: true, claims: 460 },
        { type: 'zone', id: 'giant_hand', at: 'enemy', radius: 56, delay: 0.75, duration: 0.7, damage: 12, status: [{ k: 'slow', t: 0.5, v: 0.25 }], count: 4, wait: 0.35, stepDelay: 0.85 },
        {
          type: 'summon', id: 'reaper', count: 1, hp: 60, speed: 104, damage: 0, radius: 16, life: 8, every: 1.7, ai: 'chase',
          strike: { type: 'zone', id: 'scythe', at: 'self', radius: 52, delay: 0.6, duration: 0.3, damage: 12, lifesteal: 0.3 },
        },
      ],
    },
  ],
};
