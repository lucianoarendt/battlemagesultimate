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
  { id: 'ponteiro_dos_segundos', name: 'Ponteiro dos Segundos', desc: 'O Ponteiro que acerta na ida fere o dobro na volta.', slot: 0, mage: 'cronos' },
  { id: 'outra_manha', name: 'Outra Manhã', desc: 'Cada miragem que some devolve 15 de mana.', slot: 1, mage: 'cronos' },
  { id: 'hora_de_almoco', name: 'Hora de Almoço', desc: 'Quem sai da Bolha do Tempo continua lento por 2 segundos.', slot: 2, mage: 'cronos' },
  { id: 'caminho_de_volta', name: 'Caminho de Volta', desc: 'O Retrocesso fere quem estiver entre ela e o ponto de retorno.', slot: 3, mage: 'cronos' },
  { id: 'coracao_dobrado', name: 'Coração Dobrado', desc: 'O Coraçãozinho sai em dobro, um para cada lado da mira.', slot: 0, mage: 'amora' },
  { id: 'beijo_na_testa', name: 'Beijo na Testa', desc: 'O Beijo Encantado que acerta alguém volta na metade do tempo.', slot: 1, mage: 'amora' },
  { id: 'colo', name: 'Colo', desc: 'O Escudo de Carinho cobre também o outro mago.', slot: 2, mage: 'amora', duo: true },
  { id: 'no_de_fita', name: 'Nó de Fita', desc: 'A fita do Laço prende por 1 segundo quem ela puxou.', slot: 3, mage: 'amora' },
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
  { id: 'seis_e_dez', name: 'Seis e Dez', desc: 'Uma vez por sala, um golpe fatal devolve a Crona a três segundos antes.', slot: 3, mage: 'cronos', rare: true },
  { id: 'remetente', name: 'Remetente', desc: 'Uma vez por sala, com a Amora de pé, o golpe que derrubaria o outro mago o deixa com 1 de vida e um escudo.', slot: 2, mage: 'amora', rare: true, duo: true },
  { id: 'coracao_frio', name: 'Coração Insone', desc: 'A suprema enche duas vezes mais rápido.', slot: 4, rare: true },
] satisfies RelicDef[]).map((r) => [r.id, r]));

const dec = (v: number): string => String(Math.round(v * 10) / 10).replace('.', ',');
/** Melhorias permanentes, compradas com fragmentos de alma no Santuário. Só valem na história. O que cada uma faz está em engine/story/gifts.ts. */
export const BOONS: Record<string, BoonDef> = Object.fromEntries(([
  { id: 'vida', shelf: 0, name: 'Corpo que não cede', desc: 'Você tem 10 de vida a mais por nível.', at: (n) => `+${n * 10} de vida`, costs: [4, 8, 14] },
  { id: 'poder', shelf: 0, name: 'Orbe mais aceso', desc: 'Tudo o que você faz fere 6% mais por nível.', at: (n) => `+${n * 6}% de dano`, costs: [4, 8, 14] },
  { id: 'mana', shelf: 0, name: 'Fôlego de cripta', desc: 'A mana volta 12% mais rápido por nível.', at: (n) => `+${n * 12}% de mana`, costs: [3, 6, 10] },
  { id: 'sombra', shelf: 0, name: 'Sombra ligeira', desc: 'As magias voltam 7% mais rápido por nível.', at: (n) => `-${n * 7}% de recarga`, costs: [5, 9, 15] },

  { id: 'cova', shelf: 1, name: 'À Beira da Cova', desc: 'Com menos de 30% da vida, você fere 10% mais por nível.', at: (n) => `+${n * 10}% de dano no perigo`, costs: [12, 20, 30] },
  { id: 'sono', shelf: 1, name: 'Sono Leve', desc: 'Cada tentativa começa com pelo menos 20% da suprema por nível.', at: (n) => `${n * 20}% da suprema`, costs: [12, 20, 30] },
  { id: 'dizimo', shelf: 1, name: 'Dízimo das Almas', desc: 'Cada sala vencida rende 15% mais fragmentos por nível.', at: (n) => `+${n * 15}% de fragmentos`, costs: [12, 20, 30] },

  { id: 'remada', shelf: 2, name: 'Remada Longa', desc: 'Vocês andam 4% mais rápido por nível.', at: (n) => `+${n * 4}% de passo`, costs: [16, 26, 38] },
  { id: 'travessia', shelf: 2, name: 'Travessia Adiada', desc: 'Com dois magos em campo, quem cai volta 1,5 segundo mais cedo por nível.', at: (n) => `volta ${dec(n * 1.5)} s antes`, costs: [16, 26, 38] },
  { id: 'suplica', shelf: 2, name: 'Súplica Atendida', desc: 'Cada sala vencida devolve 4 de vida por nível.', at: (n) => `+${n * 4} de vida por sala`, costs: [16, 26, 38] },

  { id: 'faisca', shelf: 3, name: 'Faísca Inquieta', desc: 'Cada inimigo vencido adianta as recargas em 0,3 segundo por nível.', at: (n) => `-${dec(n * 0.3)} s por inimigo`, costs: [20, 32, 46] },
  { id: 'calor', shelf: 3, name: 'Calor Emprestado', desc: 'Na troca de magos, quem entra ganha 15 de mana por nível.', at: (n) => `+${n * 15} de mana na troca`, costs: [20, 32, 46] },
  { id: 'fornalha', shelf: 3, name: 'Fornalha Acesa', desc: 'A suprema enche 8% mais rápido por nível.', at: (n) => `+${n * 8}% de suprema`, costs: [20, 32, 46] },

  { id: 'geada', shelf: 4, name: 'Casca de Geada', desc: 'Cada luta começa com um escudo de 6 por nível.', at: (n) => `escudo de ${n * 6}`, costs: [24, 38, 54] },
  { id: 'neve', shelf: 4, name: 'Primeira Neve', desc: 'O primeiro golpe em um inimigo inteiro fere 15% mais por nível.', at: (n) => `+${n * 15}% no primeiro golpe`, costs: [24, 38, 54] },
  { id: 'passo', shelf: 4, name: 'Passo Seguro', desc: 'Depois de um golpe, nada fere você por 0,2 segundo por nível.', at: (n) => `${dec(n * 0.2)} s a salvo`, costs: [24, 38, 54] },

  { id: 'pergunta', shelf: 5, name: 'Pergunta Certa', desc: 'Cada oferta tem 10% de chance por nível de trazer uma relíquia rara.', at: (n) => `${n * 10}% de chance`, costs: [28, 44, 62] },
  { id: 'fio', shelf: 5, name: 'Fio Condutor', desc: 'A magia de movimento volta 8% mais rápido por nível.', at: (n) => `-${n * 8}% de recarga`, costs: [28, 44, 62] },
  { id: 'antena', shelf: 5, name: 'Antena Alta', desc: 'Você fere chefes e máquinas grandes 5% mais por nível.', at: (n) => `+${n * 5}% contra chefes`, costs: [28, 44, 62] },

  { id: 'minuto', shelf: 6, name: 'Minuto Guardado', desc: 'Os escudos e as lentidões que você causa duram 12% mais por nível.', at: (n) => `+${n * 12}% de duração`, costs: [32, 50, 70] },
  { id: 'dormir', shelf: 6, name: 'Hora de Dormir', desc: 'Fora de luta, sua vida volta aos poucos: 0,5 por segundo por nível, até a metade.', at: (n) => `+${dec(n * 0.5)} de vida por segundo`, costs: [32, 50, 70] },
  { id: 'reserva', shelf: 6, name: 'Corda Reserva', desc: 'Em cada luta, a primeira magia não gasta recarga. Cada nível vale para mais uma.', at: (n) => (n === 1 ? '1 magia sem recarga' : `${n} magias sem recarga`), costs: [32, 50, 70] },

  { id: 'vizinhanca', shelf: 7, name: 'Boa Vizinhança', desc: 'Na troca de magos, quem entra ganha um escudo de 5 por nível.', at: (n) => `escudo de ${n * 5} na troca`, costs: [36, 56, 78] },
  { id: 'cafune', shelf: 7, name: 'Cafuné', desc: 'De toda cura que um mago recebe, 15% por nível vai também para o outro.', at: (n) => `${n * 15}% da cura para o outro`, costs: [36, 56, 78] },
  { id: 'postal', shelf: 7, name: 'Cartão-Postal', desc: 'A sala vencida sem ninguém cair rende 20% mais fragmentos por nível.', at: (n) => `+${n * 20}% sem quedas`, costs: [36, 56, 78] },

  { id: 'poda', shelf: 8, name: 'Manual de Poda', desc: 'Quando você volta de uma queda, a primeira luta começa com um escudo de 10 por nível.', at: (n) => `escudo de ${n * 10}`, costs: [40, 62, 86] },
  { id: 'regras', shelf: 8, name: 'As Três Regras', desc: 'O terceiro golpe básico seguido no mesmo inimigo fere 15% mais por nível.', at: (n) => `+${n * 15}% no terceiro golpe`, costs: [40, 62, 86] },
  { id: 'remo', shelf: 8, name: 'Remar em Dupla', desc: 'Com o outro mago caído, você sofre 8% menos dano por nível.', at: (n) => `-${n * 8}% de dano sofrido`, costs: [40, 62, 86] },
] satisfies BoonDef[]).map((b) => [b.id, b]));
/** Quantos livros das estantes vão numa viagem. O limite é o que mantém a história difícil: melhoria nova é escolha, não soma. */
export const CARRY = 3;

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
export const BUBBLE_DEEP: ZoneSpec = { type: 'zone', id: 'time_bubble_deep', at: 'aim', range: 320, radius: 80, delay: 0.25, duration: 3.5, every: 0.5, damage: 3, projectileSlow: 0.25, status: [{ k: 'slow', t: 2, v: 0.55 }] };
export const RIBBON_DEEP: ZoneSpec = { type: 'zone', id: 'ribbon_deep', at: 'self', radius: 84, delay: 0.3, duration: 0, damage: 7, knockback: -260, status: [{ k: 'root', t: 1 }, { k: 'slow', t: 1.6, v: 0.35 }] };
export const STORY_SPECS = [RIBBON_DEEP, BUBBLE_DEEP, SPARK_DEEP, BOLT_DEEP, ORB_BLAST, COPPER_TRAIL, EIGHTH, SKY_BOLT, JAR_BLAST, SHARD_DEEP, NOVA_DEEP, GLIDE_DEEP, MOLTEN_WALL, METEOR_DEEP, FLAME_DEEP, EMBER_DEEP, ORB_DEEP, DRAIN_DEEP, BONE_BURST, ROOTS_DEEP, THORNS_DEEP, KEEL_DEEP];
