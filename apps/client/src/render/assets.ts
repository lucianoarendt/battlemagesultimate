import { type ArenaId, MAGE_IDS, MAP_IDS, MAPS, type MageId, type MapId } from '@bm/sim';
import atlas from './atlas.json';
import { Sheets } from './sheets.ts';

export interface SpriteMeta { x: number; y: number; w: number; h: number; ax: number; ay: number; n: number; /** A folha em que está, quando o conjunto se divide em várias (`tools/art/pages.ts`). */ s?: string }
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
  /** Espera folhas chegarem, para nada começar pela metade. Falso se a pessoa foi para outro lugar antes. */
  ready(names: readonly string[]): Promise<boolean>;
  /** Estas já chegaram? */
  has(names: readonly string[]): boolean;
  /** Solta toda folha fora desta lista: a memória de um celular não cabe a história inteira. */
  keep(names: Iterable<string>): void;
  /** Solta só estas, no meio de um capítulo. */
  drop(names: Iterable<string>): void;
  /** Quem entra em campo: magos, supremas e inimigos que já chegaram. */
  cast(): HTMLImageElement[];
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

/** As folhas de um mago em campo: o corpo e a suprema. */
export const mageSheets = (ids: readonly MageId[]): string[] => ids.flatMap((id) => [`mage_${id}`, `ult_${id}`]);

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
  const sheets = new Sheets(image);
  return {
    extra: (n) => sheets.get(n), mage: (id) => sheets.get(`mage_${id}`), giant: (id) => sheets.get(`ult_${id}`),
    ready: (n) => sheets.ready(n), has: (n) => sheets.has(n), keep: (n) => sheets.keep(n), drop: (n) => sheets.drop(n), cast: () => sheets.some('mage_', 'ult_', 'foes', 'ursao', 'gramado_jogo', 'barao'), big, ground, tide, props, fx, icons, water, lava,
  };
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
