import type { Img } from './raster.ts';

/** Poses compartilhadas: cada mago traduz estes números para as próprias partes. */
/** Os cinco corpos desenhados: frente, 3/4 de frente, lado, 3/4 de costas e costas. Espelhados, dão as oito direções. */
export const DIRS = ['down', 'front', 'side', 'rear', 'up'] as const;
export type Dir = (typeof DIRS)[number];

export const ANIMS = { idle: 6, walk: 8, strafe: 8, cast: 5, skill: 6, ult: 8, hurt: 3, death: 8, victory: 8, dash: 4, select: 14, enter: 6 } as const;
export type Anim = keyof typeof ANIMS;
export const FPS: Record<Anim, number> = { idle: 7, walk: 13, strafe: 13, cast: 17, skill: 13, ult: 11, hurt: 12, death: 9, victory: 9, dash: 14, select: 11, enter: 12 };
/** `select` e `enter` só existem nos retratos grandes: a pose de escolha e a chegada pela lateral. */
/** O cajado aponta para a mira. */
export const AIMED_ANIMS = ['idle', 'walk', 'strafe', 'cast', 'skill', 'dash'] as const satisfies readonly Anim[];
/** Só o corpo vira. A vitória é sempre de frente. */
export const TURNED_ANIMS = ['ult', 'hurt', 'death'] as const satisfies readonly Anim[];
export const BIG_ANIMS = ['idle', 'select', 'victory', 'enter'] as const satisfies readonly Anim[];

export type Fingers = 'solta' | 'aberta' | 'aponta' | 'polegar' | 'punho';
export interface Pose {
  anim: Anim; f: number; n: number;
  /** Fase cíclica em radianos. */ ph: number;
  /** Subida do corpo (negativo = para cima). */ bob: number;
  /** Inclinação para a frente, em px no topo. */ lean: number;
  /** Balanço da barra do manto. */ sway: number;
  /** Abertura extra do manto. */ flare: number;
  /** Passo: -1..1. */ foot: number;
  /** Quanto a mão do cajado sobe e avança. */ up: number; reach: number;
  /** Ângulo do cajado, 0 = em pé. */ staff: number;
  /** Mão livre sobe. */ free: number;
  /** Brilho da magia 0..1. */ glow: number;
  /** Queda 0..1. */ fall: number;
  /** Pescoço. */ nod: number;
  /** O sorriso falha: boca caída e testa franzida. Só nos cartazes. */ sad?: boolean;
  /** A serena se fecha: 0 sorri, 0.35 perde o sorriso, 1 está brava. */ mad?: number;
  /** Sem o cajado: as duas mãos ficam livres para a cena. Com 'uma', o braço livre fica por conta de quem desenha a cena; com 'duas', os dois. */ bare?: boolean | 'uma' | 'duas';
  /** Pose de cinemática, vista de perto: o braço do cajado também nasce embaixo da ombreira, e a mão sem cajado se solta. */ acting?: boolean;
  /** Onde a mão livre está, em pontos a partir do pé. */ hand?: readonly [x: number, y: number];
  /** Mão livre sem faísca, para segurar alguma coisa. */ still?: boolean;
  /** Os dedos, com o polegar do lado de cima: a mão do cajado, sem ele, e a mão livre. Sem isto a mão é a garra da arena. */ fingers?: readonly [near: Fingers, far: Fingers];
  /** Sentado ou de joelhos: quem desenha a cena cobre o colo, e os braços ainda passam por cima. */ lap?: (l: Img) => void;
  /** O Roberson sem a barca dele: nas cenas, a barca é outra e cabe todo mundo. */ ashore?: boolean;
  /** O Voltaire de cabeça descoberta. */ hatless?: boolean;
  /** Mira, em radianos a partir da frente e para a direita da tela; nulo segura o cajado em pé. */ aim: number | null;
}

export function pose(anim: Anim, f: number, aim: number | null = null): Pose {
  const n = ANIMS[anim], ph = (f / n) * Math.PI * 2, s = Math.sin(ph), c = Math.cos(ph);
  const p: Pose = { anim, f, n, ph, bob: 0, lean: 0, sway: s * 0.7, flare: 0, foot: 0, up: 0, reach: 0, staff: 0, free: 0, glow: 0, fall: 0, nod: 0, aim };
  const k = (a: readonly number[]): number => a[f] ?? 0;
  switch (anim) {
    case 'idle': Object.assign(p, { bob: s > 0.3 ? 1 : 0, up: s * 0.8, nod: c > 0.4 ? 1 : 0, glow: 0.12 + 0.1 * s }); break;
    case 'walk': Object.assign(p, { bob: -Math.abs(s) * 2.2, lean: 2, sway: Math.sin(ph) * 2.4, foot: s, up: -Math.abs(c) * 1.5, staff: s * 0.1, free: s * 2, nod: Math.abs(c) > 0.7 ? 1 : 0 }); break;
    // Passo de lado: as pernas cruzam o corpo, que continua virado para a mira
    case 'strafe': Object.assign(p, { bob: -Math.abs(s) * 1.8, sway: Math.sin(ph) * 2, foot: s, up: -Math.abs(c), staff: s * 0.06, free: s * 1.5 }); break;
    case 'cast': Object.assign(p, { lean: k([-1, -3, 4, 3, 1]), up: k([4, 8, 3, 2, 1]), reach: k([-2, -4, 7, 6, 2]), staff: k([-0.25, -0.5, 0.6, 0.45, 0.15]), glow: k([0.4, 0.9, 1, 0.6, 0.2]), sway: k([1, 2, -3, -2, -1]), free: k([1, 3, -2, -1, 0]), bob: k([0, -1, 1, 1, 0]) }); break;
    case 'skill': Object.assign(p, { bob: k([1, -1, -3, -3, -2, 0]), up: k([2, 8, 12, 12, 8, 3]), free: k([3, 9, 13, 13, 8, 3]), flare: k([0, 2, 5, 6, 4, 1]), glow: k([0.3, 0.7, 1, 1, 0.7, 0.3]), sway: s * 2, nod: -1 }); break;
    case 'ult': Object.assign(p, { bob: k([2, -1, -5, -8, -9, -9, -7, -2]), up: k([0, 6, 12, 14, 14, 14, 10, 4]), free: k([0, 6, 12, 15, 15, 15, 10, 4]), flare: k([0, 2, 6, 9, 8, 9, 6, 2]), glow: k([0.3, 0.6, 1, 1, 1, 1, 0.8, 0.4]), sway: Math.sin(ph * 2) * 2.5, nod: -1 }); break;
    case 'hurt': Object.assign(p, { lean: k([-5, -4, -2]), nod: k([-2, -1, 0]), bob: k([0, 1, 0]), free: k([6, 4, 1]), staff: k([-0.4, -0.3, -0.1]), sway: k([4, 2, 0]) }); break;
    case 'death': Object.assign(p, { fall: k([0.06, 0.18, 0.38, 0.6, 0.82, 0.96, 1, 1]), lean: k([-4, -2, 1, 2, 2, 1, 0, 0]), staff: k([-0.2, -0.1, 0.25, 0.7, 1.15, 1.42, 1.5, 1.5]), free: k([7, 5, 2, 0, 0, 0, 0, 0]), sway: k([2, 1, 0, 0, 0, 0, 0, 0]) }); break;
    case 'victory': Object.assign(p, { bob: k([2, -3, -7, -5, 0, 1, 0, 0]), up: k([2, 8, 13, 14, 13, 12, 13, 12]), free: k([0, 6, 11, 11, 9, 9, 10, 9]), flare: k([0, 1, 4, 5, 2, 0, 0, 0]), glow: k([0, 0.4, 0.9, 1, 0.8, 0.6, 0.8, 0.6]), staff: k([0, 0, 0.1, 0.12, 0, -0.08, 0, 0.08]), sway: s * 1.5 }); break;
    // Recolhe, abre com a magia e assenta numa pose de quem já ganhou.
    case 'select': Object.assign(p, { bob: k([1, 2, 3, 2, -2, -6, -8, -7, -4, -1, 0, 1, 0, 0]), up: k([0, -1, -2, 2, 9, 14, 15, 15, 14, 12, 11, 10, 10, 10]), free: k([0, -1, -2, 1, 7, 12, 14, 14, 12, 9, 7, 6, 6, 6]), flare: k([0, 0, -1, 0, 3, 6, 7, 6, 4, 2, 1, 0, 0, 0]), glow: k([0, 0.1, 0.3, 0.6, 0.9, 1, 1, 1, 0.95, 0.85, 0.7, 0.6, 0.5, 0.45]), staff: k([0, 0, -0.1, -0.15, 0, 0.1, 0.12, 0.1, 0.06, 0, 0, 0, 0, 0]), sway: k([0, 0, 1, 1, -2, -3, -1, 2, 3, 1, 0, -1, 0, 0]), nod: k([1, 2, 3, 2, 0, -1, -1, -1, 0, 0, 0, 0, 0, 0]) }); break;
    // 0 a 3 correm em ciclo, de lado; 4 freia; 5 pousa de frente.
    case 'enter': if (f < 4) { const q = (f / 4) * Math.PI * 2; Object.assign(p, { ph: q, lean: 6, sway: -5 + Math.sin(q * 2), foot: Math.sin(q + 0.4), bob: -Math.abs(Math.cos(q)) * 2, staff: 0.35, free: 2 + Math.sin(q) * 2, glow: 0.35, flare: 1 }); } else if (f === 4) Object.assign(p, { lean: -7, sway: 5, foot: 1, bob: 2, staff: -0.45, free: 9, up: 3, glow: 0.4, flare: 2 }); else Object.assign(p, { bob: 4, nod: 3, flare: 6, up: -3, free: -2, glow: 0.3, sway: 2 }); break;
    case 'dash': Object.assign(p, { lean: 9, sway: -7 + (f % 2) * 2, bob: -2, reach: 3, staff: 0.7, flare: 2, glow: 0.5, foot: f % 2 ? 1 : -1, free: -3 }); break;
  }
  return p;
}
