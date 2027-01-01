export const TICK_RATE = 30;
export const TILE = 32;
export const secs = (s: number): number => Math.round(s * TICK_RATE);

export const MAX_HP = 100;
export const MAX_MANA = 200;
/** Raio dos pés: colide com cenário. */
export const BODY_R = 12;
/** Corpo atingível: cápsula vertical que cobre o sprite (ver collision.ts). */
export const HURT_R = 12;
export const HURT_UP = 16;

export const ROUNDS_TO_WIN = 2;
export const COUNTDOWN = secs(3);
export const ROUND_END = secs(3.2);
/** Depois disso a arena passa a ferir os dois, para toda rodada acabar. */
export const SUDDEN_DEATH = secs(80);

/** Barra da suprema: enche jogando, nunca só esperando. */
export const ULT = {
  full: 100,
  /** No x1, por ponto de dano causado e sofrido em luta com o rival. Apanhar rende um pouco mais: quem está perdendo tem como virar. */
  dealt: 0.34, taken: 0.41,
  /** Por segundo de luta. */
  second: 0.1,
  /** O que sobra na barra de quem é interrompido no meio da conjuração. */
  broken: 50,
  /** Teto de dano direto de uma suprema: nenhuma derruba sozinha quem está inteiro. */
  cap: 60,
} as const;
/** Uma criatura solta por uma área decide o rumo este tanto antes de partir: dá para ver e sair da frente. */
export const RELEASE_LOCK = 0.4;
/** Quanto a investida de quem navega cresce sobre água ou lava. */
export const SURF_DASH = 1.2;
/** Carga por ponto de dano no modo história, onde os inimigos ainda têm o próprio desconto. */
export const STORY_CHARGE = { dealt: 0.5625, taken: 0.1875 } as const;
/** Repetições por volta de uma linha que serpenteia. */
export const WEAVE_PERIOD = 6;

export const Btn = { Up: 1, Down: 2, Left: 4, Right: 8, Basic: 16, Skill1: 32, Skill2: 64, Move: 128, Ult: 256 } as const;
export const BTN_MASK = 511;
/** Só no modo história: trocar de mago, e "há uma segunda pessoa jogando". Online, quem marca `Here` é o servidor. */
export const StoryBtn = { Swap: 512, Here: 1024,
  /** Resposta da segunda pessoa à pergunta antes do último duelo: jogar com o Barão, ou só assistir. Só valem enquanto `story.lawn.duel.ask` é maior que 0. */ Play: 2048, Pass: 4096 } as const;
export const SLOT_BTN = [Btn.Basic, Btn.Skill1, Btn.Skill2, Btn.Move, Btn.Ult] as const;
export const MAX_AIM_DIST = 640;
