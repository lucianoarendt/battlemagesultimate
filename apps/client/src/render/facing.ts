/** Para que lado o mago olha. Só contas, sem canvas: dá para testar cada fronteira. */
export const BODY = ['down', 'front', 'side', 'rear', 'up'] as const;
export interface Facing {
  /** 0 = de frente, 4 = de costas; as da esquerda são as mesmas, espelhadas. */ dir: 0 | 1 | 2 | 3 | 4;
  flip: boolean;
  /** Ajuste fino do braço e do cajado dentro da direção do corpo. */ off: -1 | 0 | 1;
}
const SECTOR = Math.PI / 4, FINE = Math.PI / 12;
/** Folga nas fronteiras: a mira precisa passar disto para o desenho trocar. */
export const SLACK = { body: Math.PI / 30, arm: Math.PI / 72 };

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
/** Ângulo da mira contado da frente do mago: 0 para baixo, positivo para a direita da tela. */
const turnOf = (aim: number): number => { const a = (aim / 1024) * Math.PI * 2; return Math.atan2(Math.cos(a), Math.sin(a)); };

/** `aim` em passos de 1024 por volta; `prev` é o que estava na tela, para não tremer na fronteira. */
export function facing(aim: number, prev: Facing | null = null): Facing {
  const turn = turnOf(aim), held = prev && (prev.flip ? -1 : 1) * prev.dir * SECTOR;
  let k = Math.round(turn / SECTOR);
  if (held !== null && Math.abs(wrap(turn - held)) < SECTOR / 2 + SLACK.body) k = Math.round(held / SECTOR);
  const dir = Math.abs(k) as Facing['dir'];
  // De frente e de costas os dois lados servem: fica o que já estava, e a mão do cajado não pula
  const flip = dir === 0 || dir === 4 ? prev?.flip ?? turn < 0 : k < 0;
  const rest = wrap((flip ? -turn : turn) - dir * SECTOR);
  let off = Math.max(-1, Math.min(1, Math.round(rest / FINE)));
  if (prev && prev.dir === dir && prev.flip === flip && Math.abs(rest - prev.off * FINE) < FINE / 2 + SLACK.arm) off = prev.off;
  return { dir, flip, off: (off || 0) as Facing['off'] };
}

export type Gait = 'walk' | 'back' | 'strafe';
/** Como as pernas andam, comparando para onde ele vai com para onde mira. */
export function gait(vx: number, vy: number, aim: number, prev: Gait = 'walk'): { gait: Gait; reverse: boolean } {
  const a = (aim / 1024) * Math.PI * 2, v = Math.hypot(vx, vy) || 1, along = (vx * Math.cos(a) + vy * Math.sin(a)) / v, across = (vx * Math.sin(a) - vy * Math.cos(a)) / v;
  const edge = prev === 'strafe' ? 0.5 : 0.36, g: Gait = along > edge ? 'walk' : along < -edge ? 'back' : 'strafe';
  return { gait: g, reverse: g === 'back' || (g === 'strafe' && across < 0) };
}
