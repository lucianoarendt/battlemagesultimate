/** Vocabulário declarativo do conteúdo. Um mago novo combina estes efeitos; não precisa de código no motor. */

export type StatusKind =
  | 'slow' | 'root' | 'stun' | 'burn' | 'chill' | 'haste' | 'shield' | 'invis' | 'power' | 'invuln' | 'regen' | 'air' | 'charm';

/** `v`: slow/haste/power = fração; burn/regen = por segundo; shield = pontos; chill = acúmulos; charm = fração da velocidade ao andar até o rival. `t` em segundos. */
export interface StatusSpec { k: StatusKind; t: number; v?: number }

export interface ProjectileSpec {
  type: 'projectile'; id: string;
  speed: number; radius: number; damage: number; life: number;
  count?: number; spread?: number;
  pierce?: boolean; bounce?: number; homing?: number; knockback?: number;
  status?: StatusSpec[]; lifesteal?: number;
  explode?: { radius: number; damage: number };
  /** Depois de `out` segundos, ou numa parede, volta até onde quem atirou estiver e pode acertar de novo, com `damage`. */
  boomerang?: { out: number; damage: number };
  /** Nos primeiros tantos segundos passa por cima do cenário: sai do alto de alguma coisa. */
  over?: number;
  /** No primeiro ricochete, vira duas. */
  splits?: boolean;
  /** Carimba quem atinge: ver engine/story/siren.ts. */
  stamps?: boolean;
  /** Frio: põe chão sobre a água por onde voa, com esta largura. */
  freezes?: number;
  /** Fere ao redor enquanto voa. */
  aura?: { radius: number; damage: number; every: number };
}

export interface ZoneSpec {
  type: 'zone'; id: string;
  /** `arena`: centro do mapa. */
  at: 'self' | 'aim' | 'enemy' | 'arena';
  range?: number;
  radius: number;
  /** Com `length`, a área é uma faixa que sai do mago na direção da mira. */
  length?: number;
  delay: number; duration: number; every?: number;
  damage: number; /** Dano das batidas depois da primeira, se for outro. */ tick?: number; heal?: number; lifesteal?: number; /** Empurra para longe do centro; negativo puxa. */ knockback?: number;
  status?: StatusSpec[];
  /** Repetições: em linha (`step`), espalhadas (`scatter`), com atraso crescente (`stepDelay`). */
  count?: number; step?: number; scatter?: number; stepDelay?: number;
  /** Espera antes de a série inteira começar. */
  wait?: number;
  /** Com `step`: a linha serpenteia, desviando até tanto para os lados, com `WEAVE_PERIOD` repetições por volta. */
  weave?: number;
  /** Repetições em volta do ponto, a esta distância. */
  ring?: number;
  /** Com `length`: cada repetição gira tanto (radianos) em relação à anterior. */
  turn?: number;
  /** Vento na direção da mira, em px por segundo, empurrando o rival o tempo todo. */
  wind?: number;
  /** Puxa quem está dentro para o centro, em px por segundo, enquanto dura. */
  pull?: number;
  /** O sopro também esquenta o ferro do próprio lado. */
  stokes?: boolean;
  /** Quem é atingido fica preso no braço do chefe. */
  grabs?: boolean;
  /** Abre o gelo fino por onde passa. */
  cuts?: boolean;
  /** Frio: põe chão sobre a água. */
  freezes?: boolean;
  /** Com `length`: atravessada, com o meio no ponto escolhido. */
  across?: boolean;
  /** Finca um para-raios; a tempestade liga um ao outro na ordem em que caíram. */
  plants?: boolean;
  /** Salta de quem foi atingido para mais tantos inimigos. */
  leaps?: number;
  /** Carimba quem atinge. */
  stamps?: boolean;
  /** Corta as sebes que alcança. */
  prunes?: boolean;
  /** Som: não fere quem tem uma parede ou um pilar no caminho. */
  echo?: boolean;
  /** Com `length`: ao acabar, vira esta muralha ao longo da faixa. */
  hardens?: string;
  /** Só marca lugar e tempo, para o cliente desenhar por cima. Não fere ninguém. */
  scene?: boolean;
  follow?: boolean;
  /** Na história: os mortos-vivos pequenos a esta distância passam para o lado de quem conjurou. */
  claims?: number;
  /** No fim do aviso, solta isto do centro, atrás do inimigo. A direção segue a presa e trava `RELEASE_LOCK` segundos antes. */
  releases?: ProjectileSpec;
  /** Com `releases`: sai aberto este tanto (radianos), uma vez para cada lado. */
  swerve?: number;
  /** Para o tempo por tantos segundos se pegar alguém: ver engine/halt.ts. */
  halts?: number;
  /** Multiplica a velocidade de projéteis inimigos dentro da área. */
  projectileSlow?: number;
}

export interface WallSpec {
  type: 'wall'; id: string;
  count: number; spacing: number; dist: number; radius: number; hp: number; life: number;
  contactDamage: number; status?: StatusSpec[];
}
export interface DashSpec {
  type: 'dash'; id: string;
  distance: number; time: number; damage: number; radius: number;
  knockback?: number; status?: StatusSpec[]; invuln?: boolean;
  trail?: ZoneSpec; trailEvery?: number;
}
export interface BlinkSpec { type: 'blink'; id: string; distance: number }
export interface SummonSpec {
  type: 'summon'; id: string;
  count: number; hp: number; speed: number; damage: number; radius: number; life: number; every: number;
  /** `tape`: refaz um turno gravado (engine/story/siren.ts). `double`: luta como a dona, repete o básico dela e pode trocar de lugar com ela (engine/futures.ts). */
  ai: 'chase' | 'decoy' | 'double' | 'tape';
  /** Em vez de ferir ao encostar, marca o golpe no chão, com aviso. */
  strike?: ZoneSpec;
  /** Atira no rival a cada `every` segundos; `double` só atira junto com a dona. */
  shoot?: ProjectileSpec;
}
export interface StatusEffect { type: 'status'; status: StatusSpec }
export interface HealEffect { type: 'heal'; amount: number }
export interface RewindEffect { type: 'rewind'; seconds: number; healRatio: number }

export type Effect =
  | ProjectileSpec | ZoneSpec | WallSpec | DashSpec | BlinkSpec | SummonSpec | StatusEffect | HealEffect | RewindEffect;

export interface AbilityDef {
  name: string; desc: string;
  /** A suprema não usa nenhum dos dois: sai da barra de carga (ver engine/charge.ts). */
  mana: number; cooldown: number;
  /** Preparação antes do efeito, em segundos. O mago anda devagar durante ela. */
  windup: number;
  effects: Effect[];
  /** Dica para o bot: quando vale a pena usar. */
  ai: { use: 'poke' | 'burst' | 'area' | 'defend' | 'escape' | 'engage'; range: number };
}

export interface MageDef {
  id: string; name: string; title: string; lore: string;
  /** Cor principal (UI) e cor da magia (luz, partículas). */
  color: string; magic: string;
  speed: number; manaRegen: number;
  /** Navega, a esta velocidade em relação ao chão seco: água e lava não o freiam nem o ferem. Na história, quem o controla também cruza a funda e leva o outro mago a bordo. */
  sails?: number;
  /** Distância que o bot tenta manter. */
  prefer: number;
  /** Ordem fixa: básico, habilidade 1, habilidade 2, mobilidade, suprema. */
  abilities: [AbilityDef, AbilityDef, AbilityDef, AbilityDef, AbilityDef];
}

export type ObjectKind = 'barrel' | 'crystal' | 'bush' | 'portal' | 'rune' | 'mushroom' | 'altar' | 'mirror' | 'door' | 'fire' | 'pillar' | 'letter' | 'sprout' | 'gap' | 'plate' | 'cage' | 'hearth' | 'tank'
  /** Gelo fino, gelo podre, água funda que só o frio cobre, parede de gelo sujo e toco de gelo que vira coluna. */
  | 'sheet' | 'rotten' | 'water' | 'rime' | 'column'
  /** Trilho de cobre, poça, a bobina de onde vem a corrente, o relé do Voltaire e a urna do Necromante. */
  | 'wire' | 'puddle' | 'source' | 'relay' | 'urn'
  /** Corneta da sirene, alavanca, grade que ela abre, ponte quebrada, roldana da ponte da saída e engrenagem que fecha a passagem. */
  | 'horn' | 'lever' | 'grate' | 'stump' | 'pulley' | 'gear'
  /** Frasco de perfume no pedestal, torneira que o corta e guarda que segura a porta. */
  | 'flask' | 'valve' | 'keeper'
  /** O Gramado: roda lisa e a boca do cano que ela liga, roda com desenho (o posto de um mago), sebe que se corta e a cabine do guarda. */
  | 'wheel' | 'jet' | 'post' | 'hedge' | 'booth';
export interface MapObject { k: ObjectKind; x: number; y: number; /** Par do portal. */ link?: number }

export type Mechanic =
  | { type: 'meteors'; every: number; count: number; zone: ZoneSpec }
  /** Células '-' viram lava durante `high` segundos, depois de `low` segundos secas. */
  | { type: 'tide'; low: number; high: number; warn: number }
  | { type: 'spikes'; period: number; active: number; warn: number; damage: number };

export interface MapSource {
  id: string; name: string; desc: string;
  ambient: string; music: number;
  mechanics: Mechanic[];
  /** Grade ASCII; legenda em content/legend.ts. */
  grid: string[];
}
