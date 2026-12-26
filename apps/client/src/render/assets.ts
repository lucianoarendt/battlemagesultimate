import { type ArenaId, MAGE_IDS, MAP_IDS, MAPS, type MageId, type MapId } from '@bm/sim';
import atlas from './atlas.json';

export interface SpriteMeta { x: number; y: number; w: number; h: number; ax: number; ay: number; n: number }
export type AnimName = keyof typeof atlas.anims;
export const ATLAS = atlas;
export const PROPS = atlas.props as Record<string, SpriteMeta>;
export const FX = atlas.fx as Record<string, SpriteMeta>;
/** Inimigos da história, na folha `foes`, e os cartazes das cinemáticas, na folha `posters`. */
export const FOES = atlas.foes as Record<string, SpriteMeta>;
export const POSTERS = atlas.posters as Record<string, SpriteMeta>;
/** Criaturas das supremas, por mago. */
export const GIANTS = atlas.giants as Record<MageId, Record<string, SpriteMeta>>;

export interface Assets {
  /** Cartazes: os mesmos magos com o triplo da resolução. */
  big: Record<MageId, HTMLImageElement>;
  /** Folha da arena, com todas as direções. É grande: cada uma só é baixada quando o mago aparece. Nulo enquanto não chega. */
  mage(id: MageId | 'nivea_brava'): HTMLImageElement | null;
  /** Criaturas da suprema dele. Também só baixa quando o mago aparece. */
  giant(id: MageId): HTMLImageElement | null;
  /** Folhas da história, baixadas no primeiro uso. Nulo enquanto não chegam. */
  extra(name: string): HTMLImageElement | null;
  /** Espera folhas da história chegarem, para uma cinemática não começar pela metade. */
  ready(names: readonly string[]): Promise<void>;
  ground: Record<ArenaId, HTMLImageElement>;
  tide: Partial<Record<ArenaId, HTMLImageElement>>;
  props: HTMLImageElement; fx: HTMLImageElement; icons: HTMLImageElement; water: HTMLImageElement; lava: HTMLImageElement;
}

async function image(name: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = `/art/${name}.png`;
  await img.decode();
  return img;
}

function sheets(prefix: string): (id: string) => HTMLImageElement | null {
  const got = new Map<string, HTMLImageElement | null>();
  return (id) => {
    if (!got.has(id)) { got.set(id, null); image(prefix + id).then((i) => got.set(id, i), () => got.delete(id)); } // falhou: tenta de novo no próximo quadro que precisar
    return got.get(id) ?? null;
  };
}

/** Chão pronto do mapa: o das arenas já veio na abertura; o das dungeons chega quando se entra. */
export const groundOf = (a: Assets, id: MapId): HTMLImageElement | null => (id in a.ground ? a.ground[id as ArenaId] : a.extra(`ground_${id}`));

export async function loadAssets(progress: (p: number) => void): Promise<Assets> {
  let done = 0, total = 0;
  const get = async (n: string): Promise<HTMLImageElement> => { total++; const i = await image(n); progress(++done / total); return i; };
  const all = async <K extends string>(keys: K[], prefix: string): Promise<Record<K, HTMLImageElement>> =>
    Object.fromEntries(await Promise.all(keys.map(async (k) => [k, await get(prefix + k)] as const))) as Record<K, HTMLImageElement>;
  const tides = MAP_IDS.filter((id) => MAPS[id].mechanics.some((m) => m.type === 'tide'));
  const [big, ground, tide, props, fx, icons, water, lava] = await Promise.all([
    all(MAGE_IDS, 'big_'), all(MAP_IDS, 'ground_'), all(tides, 'tide_'), get('props'), get('fx'), get('icons'), get('water'), get('lava'),
    document.fonts.load('10px BattleMages'), document.fonts.load('10px Runa'),
  ]);
  const extra = sheets('');
  const ready = async (names: readonly string[]): Promise<void> => { while (names.some((n) => !extra(n))) await new Promise((r) => setTimeout(r, 40)); };
  return { extra, ready, mage: sheets('mage_'), giant: sheets('ult_'), big, ground, tide, props, fx, icons, water, lava };
}

/** Desenha um quadro de props/fx com o ponto de apoio em (x, y). */
export function blit(g: CanvasRenderingContext2D, img: HTMLImageElement, m: SpriteMeta, frame: number, x: number, y: number, rot = 0, scale = 1): void {
  const sx = m.x + (Math.floor(frame) % m.n) * m.w;
  if (!rot && scale === 1) { g.drawImage(img, sx, m.y, m.w, m.h, Math.round(x) - m.ax, Math.round(y) - m.ay, m.w, m.h); return; }
  g.save();
  g.translate(Math.round(x), Math.round(y));
  if (rot) g.rotate(rot);
  if (scale !== 1) g.scale(scale, scale);
  g.drawImage(img, sx, m.y, m.w, m.h, -m.ax, -m.ay, m.w, m.h);
  g.restore();
}
