import type { ProjectileSpec, ZoneSpec } from '../types.ts';
import type { BoonDef, RelicDef } from './types.ts';

/** Valem até o fim da dungeon. O que cada uma faz está em engine/story/gifts.ts. */
export const RELICS: Record<string, RelicDef> = Object.fromEntries(([
  { id: 'alma_gemea', name: 'Alma Gêmea', desc: 'O orbe sai em dobro, um para cada lado da mira.', slot: 0, mage: 'necromante' },
  { id: 'legiao', name: 'Legião', desc: 'Um esqueleto a mais atende ao chamado.', slot: 1, mage: 'necromante' },
  { id: 'ossos_instaveis', name: 'Ossos Instáveis', desc: 'Seus esqueletos explodem quando caem.', slot: 1, mage: 'necromante' },
  { id: 'sede_carmesim', name: 'Sede Carmesim', desc: 'O Dreno Vital fere 40% mais e cura o dobro.', slot: 2, mage: 'necromante' },
  { id: 'passo_faminto', name: 'Passo Faminto', desc: 'Cada Passo Sombrio devolve 4 de vida.', slot: 3, mage: 'necromante' },
  { id: 'manto_antigo', name: 'Manto Antigo', desc: 'Você sofre 20% menos dano.' },
  { id: 'pressa', name: 'Pressa dos Mortos', desc: 'As habilidades voltam 25% mais rápido.' },
  { id: 'colheita', name: 'Colheita', desc: 'Cada inimigo vencido devolve 2 de vida e 20 de mana.' },
  { id: 'orbe_faminto', name: 'Orbe Faminto', desc: 'O orbe atravessa os inimigos e fere todos no caminho.', slot: 0, mage: 'necromante', rare: true },
  { id: 'coroa_rachada', name: 'Coroa Rachada', desc: 'Tudo o que você faz fere 35% mais.', rare: true },
  { id: 'segunda_morte', name: 'Segunda Morte', desc: 'Na primeira vez que cair, você levanta com 45 de vida.', rare: true },
  { id: 'coracao_frio', name: 'Coração Frio', desc: 'A suprema enche duas vezes mais rápido.', slot: 4, rare: true },
] satisfies RelicDef[]).map((r) => [r.id, r]));

/** Melhorias permanentes, compradas com fragmentos de alma. Só valem na história. */
export const BOONS: Record<string, BoonDef> = Object.fromEntries(([
  { id: 'vida', name: 'Corpo que não cede', desc: '+10 de vida por nível', costs: [4, 8, 14] },
  { id: 'poder', name: 'Orbe mais aceso', desc: '+6% de dano por nível', costs: [4, 8, 14] },
  { id: 'mana', name: 'Fôlego de cripta', desc: '+12% de mana por nível', costs: [3, 6, 10] },
  { id: 'sombra', name: 'Sombra ligeira', desc: 'Recargas 7% menores por nível', costs: [5, 9, 15] },
] satisfies BoonDef[]).map((b) => [b.id, b]));

/** Na história, apanhar custa mais caro e roubar vida rende menos que no duelo. O dano do herói é o mesmo. */
export const STORY = { /** Dano que o herói sofre. */ taken: 1.8, /** Parte do roubo de vida que sobra. */ steal: 0.5 } as const;

/** Versões de efeitos que só existem com uma relíquia. */
export const ORB_DEEP: ProjectileSpec = { type: 'projectile', id: 'soul_orb_deep', speed: 330, radius: 10, damage: 11, life: 1.5, knockback: 60, pierce: true };
export const DRAIN_DEEP: ZoneSpec = { type: 'zone', id: 'drain_deep', at: 'self', radius: 17, length: 270, delay: 0.25, duration: 0, damage: 24, lifesteal: 1, status: [{ k: 'slow', t: 1, v: 0.3 }] };
export const BONE_BURST: ZoneSpec = { type: 'zone', id: 'bone_burst', at: 'self', radius: 58, delay: 0.1, duration: 0, damage: 18, knockback: 160 };
export const STORY_SPECS = [ORB_DEEP, DRAIN_DEEP, BONE_BURST];
