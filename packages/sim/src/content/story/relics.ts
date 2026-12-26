import type { DashSpec, Effect, ProjectileSpec, WallSpec, ZoneSpec } from '../types.ts';
import { MOLTEN_WALL } from './bigorna.ts';
import type { BoonDef, RelicDef } from './types.ts';

/** Valem até o fim da dungeon. Uma relíquia que lembra um mago, no nome ou no desenho, leva `mage` e só surge com ele em campo. O que cada uma faz está em engine/story/gifts.ts. */
export const RELICS: Record<string, RelicDef> = Object.fromEntries(([
  { id: 'alma_gemea', name: 'Alma Gêmea', desc: 'O orbe sai em dobro, um para cada lado da mira.', slot: 0, mage: 'necromante' },
  { id: 'legiao', name: 'Legião', desc: 'Um esqueleto a mais atende ao chamado.', slot: 1, mage: 'necromante' },
  { id: 'ossos_instaveis', name: 'Ossos Instáveis', desc: 'Seus esqueletos explodem quando caem.', slot: 1, mage: 'necromante' },
  { id: 'sede_carmesim', name: 'Sede Carmesim', desc: 'O Dreno Vital fere 40% mais e cura o dobro.', slot: 2, mage: 'necromante' },
  { id: 'passo_faminto', name: 'Passo Faminto', desc: 'Cada Passo Sombrio devolve 4 de vida.', slot: 3, mage: 'necromante' },
  { id: 'flecha_gemea', name: 'Flecha Gêmea', desc: 'A Flecha de Madeira sai em dobro, uma para cada lado da mira.', slot: 0, mage: 'roberson' },
  { id: 'raiz_profunda', name: 'Raiz Profunda', desc: 'As Raízes Famintas alcançam mais, prendem por mais tempo e ferem o dobro.', slot: 1, mage: 'roberson' },
  { id: 'espinho_voraz', name: 'Espinho Voraz', desc: 'A Muralha ganha dois espinhos e fere três vezes mais quem encosta.', slot: 2, mage: 'roberson' },
  { id: 'quilha_de_osso', name: 'Quilha de Osso', desc: 'A Investida da Barca fere o triplo, e nada atinge o Roberson durante ela.', slot: 3, mage: 'roberson' },
  { id: 'faisca_gemea', name: 'Faísca Gêmea', desc: 'A Bola de Fogo sai em dobro, uma para cada lado da mira.', slot: 0, mage: 'ignara' },
  { id: 'estrela_cadente', name: 'Estrela Cadente', desc: 'O Meteoro cai mais largo e fere 40% mais.', slot: 1, mage: 'ignara' },
  { id: 'folego_do_dragao', name: 'Fôlego do Dragão', desc: 'O Sopro de Dragão vai mais longe e atravessa os inimigos.', slot: 2, mage: 'ignara' },
  { id: 'pegada_de_brasa', name: 'Pegada de Brasa', desc: 'O Rastro de Brasa fica aceso o dobro do tempo e fere o dobro.', slot: 3, mage: 'ignara' },
  { id: 'lasca_gemea', name: 'Lasca Gêmea', desc: 'A Lasca de Gelo sai em dobro, uma para cada lado da mira.', slot: 0, mage: 'nivea' },
  { id: 'nova_funda', name: 'Nova Funda', desc: 'A Nova Glacial alcança mais, fere 50% mais e congela por mais tempo.', slot: 1, mage: 'nivea' },
  { id: 'pele_de_lago', name: 'Pele de Lago', desc: 'A Couraça de Gelo aguenta o dobro e dura mais.', slot: 2, mage: 'nivea' },
  { id: 'patins_antigos', name: 'Patins Antigos', desc: 'O Deslize vai mais longe, nada atinge a Nívea durante ele, e a trilha fere.', slot: 3, mage: 'nivea' },
  { id: 'pergunta_partida', name: 'Pergunta Partida', desc: 'A Faísca se divide em duas no primeiro ricochete.', slot: 0, mage: 'voltaire' },
  { id: 'linha_de_pipa', name: 'Linha de Pipa', desc: 'O Relâmpago salta de quem ele atinge para mais um inimigo.', slot: 1, mage: 'voltaire' },
  { id: 'vidro_cheio', name: 'Vidro Cheio', desc: 'Acertar a Orbe Estática com a Faísca faz a esfera explodir.', slot: 2, mage: 'voltaire' },
  { id: 'rastro_de_cobre', name: 'Rastro de Cobre', desc: 'O Telerraio deixa uma linha viva no chão por onde passou.', slot: 3, mage: 'voltaire' },
  { id: 'lanterna', name: 'Lanterna do Barqueiro', desc: 'Quem cai volta na metade do tempo e com mais vida.', mage: 'roberson', duo: true },
  { id: 'manto_antigo', name: 'Manto Antigo', desc: 'Você sofre 20% menos dano.' },
  { id: 'pressa', name: 'Pressa dos Mortos', desc: 'As habilidades voltam 25% mais rápido.' },
  { id: 'colheita', name: 'Colheita', desc: 'Cada inimigo vencido devolve 2 de vida e 20 de mana.' },
  { id: 'orbe_faminto', name: 'Orbe Faminto', desc: 'O orbe atravessa os inimigos e fere todos no caminho.', slot: 0, mage: 'necromante', rare: true },
  { id: 'coroa_rachada', name: 'Coroa Rachada', desc: 'Tudo o que você faz fere 35% mais.', rare: true },
  { id: 'amizade_antiga', name: 'Amizade Antiga', desc: 'Ao trocar de mago, quem entra fere 45% mais por 4 segundos.', mage: 'roberson', rare: true, duo: true },
  { id: 'segunda_morte', name: 'Segunda Morte', desc: 'Na primeira vez que cair, você levanta com 45 de vida.', rare: true },
  { id: 'forja_no_peito', name: 'Forja no Peito', desc: 'Tudo o que a Ignara queima arde o dobro do tempo.', slot: 0, mage: 'ignara', rare: true },
  { id: 'inverno_eterno', name: 'Inverno Eterno', desc: 'O chão que a Nívea faz sobre a água dura o dobro, e as lascas dela ferem 40% mais.', slot: 0, mage: 'nivea', rare: true },
  { id: 'oitavo', name: 'O Oitavo', desc: 'A cada oito acertos do Voltaire, um raio cai do céu no último alvo.', slot: 0, mage: 'voltaire', rare: true },
  { id: 'coracao_frio', name: 'Coração Insone', desc: 'A suprema enche duas vezes mais rápido.', slot: 4, rare: true },
] satisfies RelicDef[]).map((r) => [r.id, r]));

/** Melhorias permanentes, compradas com fragmentos de alma. Só valem na história. */
export const BOONS: Record<string, BoonDef> = Object.fromEntries(([
  { id: 'vida', name: 'Corpo que não cede', desc: '+10 de vida por nível', costs: [4, 8, 14] },
  { id: 'poder', name: 'Orbe mais aceso', desc: '+6% de dano por nível', costs: [4, 8, 14] },
  { id: 'mana', name: 'Fôlego de cripta', desc: '+12% de mana por nível', costs: [3, 6, 10] },
  { id: 'sombra', name: 'Sombra ligeira', desc: 'Recargas 7% menores por nível', costs: [5, 9, 15] },
] satisfies BoonDef[]).map((b) => [b.id, b]));

/** Na história, apanhar custa mais caro e roubar vida rende menos que no duelo. O dano do herói é o mesmo. */
export const STORY = { /** Quanto ferem os dois magos quando a IA, ou outra pessoa, joga com um deles: juntos rendem 1,6 vez um só. */ mate: 0.6, pair: 0.8, /** Parte do dano que a IA sofre. */ guard: 0.5,  /** Dano que o herói sofre. */ taken: 1.8, /** Parte do roubo de vida que sobra. */ steal: 0.5 } as const;

/** Versões de efeitos que só existem com uma relíquia. */
export const ORB_DEEP: ProjectileSpec = { type: 'projectile', id: 'soul_orb_deep', speed: 330, radius: 10, damage: 11, life: 1.5, knockback: 60, pierce: true };
export const DRAIN_DEEP: ZoneSpec = { type: 'zone', id: 'drain_deep', at: 'self', radius: 17, length: 270, delay: 0.25, duration: 0, damage: 24, lifesteal: 1, status: [{ k: 'slow', t: 1, v: 0.3 }] };
export const BONE_BURST: ZoneSpec = { type: 'zone', id: 'bone_burst', at: 'self', radius: 58, delay: 0.1, duration: 0, damage: 18, knockback: 160 };
export const ROOTS_DEEP: ZoneSpec = { type: 'zone', id: 'roots_deep', at: 'aim', range: 360, radius: 66, delay: 0.45, duration: 0, damage: 18, status: [{ k: 'root', t: 2 }] };
export const THORNS_DEEP: WallSpec = { type: 'wall', id: 'thorn_wall_deep', count: 9, spacing: 25, dist: 58, radius: 14, hp: 34, life: 5, contactDamage: 21, status: [{ k: 'slow', t: 0.8, v: 0.35 }] };
export const KEEL_DEEP: DashSpec = { type: 'dash', id: 'canoe_deep', distance: 235, time: 0.42, damage: 42, radius: 26, knockback: 330, invuln: true };
export const METEOR_DEEP: ZoneSpec = { type: 'zone', id: 'meteor_deep', at: 'aim', range: 350, radius: 82, delay: 0.8, duration: 0, damage: 35, knockback: 280, status: [{ k: 'burn', t: 2, v: 3 }] };
export const FLAME_DEEP: ProjectileSpec = { type: 'projectile', id: 'flame_deep', speed: 330, radius: 12, damage: 8, life: 0.85, count: 7, spread: 1.05, pierce: true, status: [{ k: 'burn', t: 2, v: 3 }] };
export const EMBER_DEEP: DashSpec = { type: 'dash', id: 'ember_dash_deep', distance: 190, time: 0.27, damage: 12, radius: 20, trailEvery: 0.07, trail: { type: 'zone', id: 'ember_deep', at: 'self', radius: 24, delay: 0, duration: 4.8, every: 0.5, damage: 6, status: [{ k: 'burn', t: 1, v: 2 }] } };
export const SHARD_DEEP: ProjectileSpec = { type: 'projectile', id: 'ice_shard_deep', speed: 370, radius: 10, damage: 11.2, life: 1.35, freezes: 38, status: [{ k: 'chill', t: 3.5, v: 1 }, { k: 'slow', t: 0.8, v: 0.18 }] };
export const NOVA_DEEP: ZoneSpec = { type: 'zone', id: 'frost_nova_deep', at: 'self', radius: 146, delay: 0.1, duration: 0, damage: 20, freezes: true, status: [{ k: 'stun', t: 1.4 }, { k: 'slow', t: 2, v: 0.35 }] };
export const ARMOR_DEEP: Effect = { type: 'status', status: { k: 'shield', t: 8, v: 60 } };
export const GLIDE_DEEP: DashSpec = { type: 'dash', id: 'glide_deep', distance: 280, time: 0.42, damage: 0, radius: 14, invuln: true, trailEvery: 0.08, trail: { type: 'zone', id: 'frost_trail_deep', at: 'self', radius: 32, delay: 0, duration: 4, every: 0.3, damage: 4, freezes: true, status: [{ k: 'slow', t: 0.6, v: 0.45 }] } };
export const SPARK_DEEP: ProjectileSpec = { type: 'projectile', id: 'spark_deep', speed: 470, radius: 6, damage: 7, life: 1.3, bounce: 2, splits: true };
export const BOLT_DEEP: ZoneSpec = { type: 'zone', id: 'bolt_deep', at: 'self', radius: 13, length: 460, delay: 0.38, duration: 0, damage: 21, leaps: 1, status: [{ k: 'stun', t: 0.35 }] };
export const ORB_BLAST: ZoneSpec = { type: 'zone', id: 'orb_blast', at: 'self', radius: 104, delay: 0.05, duration: 0, damage: 30, knockback: 220 };
export const COPPER_TRAIL: ZoneSpec = { type: 'zone', id: 'copper_trail', at: 'self', radius: 22, delay: 0, duration: 3.2, every: 0.4, damage: 5 };
export const EIGHTH: ZoneSpec = { type: 'zone', id: 'eighth', at: 'self', radius: 46, delay: 0.35, duration: 0, damage: 32, status: [{ k: 'stun', t: 0.5 }] };
/** O céu da Torre, que não escolhe lado. */
export const SKY_BOLT: ZoneSpec = { type: 'zone', id: 'sky_bolt', at: 'self', radius: 40, delay: 1, duration: 0, damage: 13, status: [{ k: 'stun', t: 0.25 }] };
/** Um condensador que engoliu demais. */
export const JAR_BLAST: ZoneSpec = { type: 'zone', id: 'jar_blast', at: 'self', radius: 92, delay: 0.45, duration: 0, damage: 24, knockback: 260 };
export const STORY_SPECS = [SPARK_DEEP, BOLT_DEEP, ORB_BLAST, COPPER_TRAIL, EIGHTH, SKY_BOLT, JAR_BLAST, SHARD_DEEP, NOVA_DEEP, GLIDE_DEEP, MOLTEN_WALL, METEOR_DEEP, FLAME_DEEP, EMBER_DEEP, ORB_DEEP, DRAIN_DEEP, BONE_BURST, ROOTS_DEEP, THORNS_DEEP, KEEL_DEEP];
