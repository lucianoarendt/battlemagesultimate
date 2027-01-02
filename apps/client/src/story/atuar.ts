import { ATLAS, type SpriteMeta } from '../render/assets.ts';
import { type Cine, PAN_H, PAN_W, type Shot, clamp01, ease, mixn, span } from '../ui/cine.ts';
import type { Voice } from '../ui/voices.ts';
import { shadow } from './mor-cenas.ts';

/**
 * Ferramentas de atuação das cinemáticas. A câmera corre a cada quadro, e o corpo muda de pose só quando o gesto muda:
 * recolhe, faz, passa um pouco do ponto e segura. As cenas são escritas nas medidas do panorama (760 x 400), com o chão à vista em `FLOOR`.
 */
export const FLOOR = 356;

/** O quadro de agora. Cada marca diz quando entra e que quadro segura; uma lista de quadros repete, a `fps` por segundo. */
export function act(t: number, ...marks: readonly (readonly [at: number, f: number | readonly number[], fps?: number])[]): number {
  let m = marks[0]!; for (const n of marks) if (t >= n[0]) m = n;
  const [at, f, fps = 1.6] = m; return typeof f === 'number' ? f : f[Math.floor(Math.max(0, t - at) * fps) % f.length]!;
}
/** Os oito (ou `n`) quadros do passo, em laço. */
export const steps = (n = 8): number[] => Array.from({ length: n }, (_, i) => i);
/** Uma conta que vai de um valor a outro, parando em cada marca. */
export function track(t: number, ...marks: readonly (readonly [at: number, v: number])[]): number {
  let i = 0; while (i < marks.length - 1 && t >= marks[i + 1]![0]) i++;
  const [a, v] = marks[i]!, next = marks[i + 1]; return next ? mixn(v, next[1], ease(span(t, a, next[0]))) : v;
}
/** Chega a 1 com peso: passa do ponto, volta e assenta. */
export const spring = (t: number, at: number, d = 0.5): number => { const q = (t - at) / d; return q <= 0 ? 0 : 1 - Math.exp(-5 * q) * Math.cos(q * 9); };
/** Um pulinho: 0 no chão, 1 no alto. */
export const hop = (t: number, at: number, d = 0.3): number => { const q = (t - at) / d; return q <= 0 || q >= 1 ? 0 : 4 * q * (1 - q); };
/** Acende de uma vez e se apaga em `d` segundos. */
export const spark = (t: number, at: number, d = 0.45): number => (t < at ? 0 : 1 - span(t, at, at + d));
/** O tempo do golpe para por `d` segundos em `at`: quem usa este relógio congela no impacto, e a câmera não. */
export const impact = (t: number, at: number, d: number): number => (t < at ? t : t < at + d ? at : t - d);

type Eye = readonly [x: number, y: number, k: number];
/** A câmera: de um enquadramento a outro. Repita o mesmo para segurar, e ponha dois na mesma hora para cortar. */
export const camera = (t: number, ...marks: readonly (readonly [at: number, eye: Eye])[]): Eye => [0, 1, 2].map((i) => track(t, ...marks.map(([at, e]) => [at, e[i]!] as const))) as unknown as Eye;
/** Olha para um ponto do panorama, com o mesmo enquadramento em qualquer tela, sem deixar a beirada aparecer, e desenha nas medidas dele. */
export function stage(s: Cine, [x, y, near]: Eye, draw: () => void): void {
  const { g, W, H } = s, k = Math.max(near * Math.min(W / 640, H / 360), W / PAN_W, H / PAN_H), at = (v: number, half: number, full: number): number => Math.max(half, Math.min(full - half, v));
  g.save(); g.translate(W / 2, H / 2); g.scale(k, k); g.translate(-at(x, W / 2 / k, PAN_W), -at(y, H / 2 / k, PAN_H)); draw(); g.restore();
}
/** O cenário inteiro, nas medidas dele. */
export const scenery = (s: Cine, name: string): void => s.layer(name, 0, PAN_H - s.H);

interface Put { k?: number; flip?: boolean; alpha?: number; tint?: string; tk?: number; gray?: number; /** Estica (acima de 1) ou achata, sem mudar o volume. */ sq?: number; /** Gira em volta do pé. */ rot?: number }
/** O elenco de cada capítulo tem a sua folha: o nome do quadro diz em qual ele está. */
const CLOCK: Readonly<Record<string, SpriteMeta>> = ATLAS.relogio, PARK: Readonly<Record<string, SpriteMeta>> = ATLAS.parque, TOWER: Readonly<Record<string, SpriteMeta>> = ATLAS.tempestade, LAWN: Readonly<Record<string, SpriteMeta>> = ATLAS.gramado;
export function put(s: Cine, id: string, f: number, x: number, y: number, o: Put = {}): void {
  const { sq = 1, rot = 0, ...rest } = o, sheet = id in LAWN ? 'gramado' : id in PARK ? 'parque' : id in TOWER ? 'tempestade' : 'relogio', m = LAWN[id] ?? PARK[id] ?? TOWER[id] ?? CLOCK[id]; if (sq === 1 && !rot) { s.sprite(sheet, m, f, x, y, rest); return; }
  const { g } = s; g.save(); g.translate(x, y); g.rotate(rot); g.scale(1 / sq, sq); s.sprite(sheet, m, f, 0, 0, rest); g.restore();
}
/** Alguém em pé: a sombra fica no chão, mesmo quando o corpo sai dele (`up`). */
export function person(s: Cine, id: string, f: number, x: number, y: number, o: Put & { up?: number } = {}): void { const { up = 0, ...rest } = o; shadow(s, x, y + 1, (30 - Math.min(14, up * 0.2)) * (o.k ?? 1)); put(s, id, f, x, y - up, rest); }
/** Banha a cena toda de uma cor: `multiply` escurece, `lighter` acende. */
export function wash(s: Cine, c: string, a: number, how: GlobalCompositeOperation = 'multiply'): void { if (a <= 0) return; const { g } = s; g.save(); g.globalCompositeOperation = how; g.globalAlpha = clamp01(a); g.fillStyle = c; g.fillRect(-80, -80, PAN_W + 160, PAN_H + 160); g.restore(); }

type Line = NonNullable<Shot['lines']>[number];
/** Uma fala que fica na tela o tempo de ser lida. */
export const say = (at: number, text: string, who?: Voice): Line => (who ? [at, `— ${text}`, at + reading(text), who] : [at, text, at + reading(text)]);
export const reading = (text: string): number => Math.max(1.5, (text.length + 2) / 17 + 0.25);
