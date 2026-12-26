import type { ArenaId, MapId } from '@bm/sim';
import type { SfxName } from '../audio/sfx.ts';

/** Aparência de cada efeito pelo id usado na simulação. Id sem entrada cai em DEFAULT_LOOK. */
export interface Look {
  /** Do mais claro ao mais escuro: partículas gastam a lista. */ c: readonly string[];
  light: string;
  /** Usa o desenho de outro projétil. */ sprite?: string;
  cast?: SfxName; hit?: SfxName;
  /** Projétil gira sozinho em vez de apontar para onde vai. */ spin?: boolean;
}
const SOUL = ['#ffffff', '#c4e4ff', '#6fb7ff', '#3f7fe0'], FIRE = ['#fff4c4', '#ffd76b', '#ff9a3d', '#e8622c', '#7a2417'], ICE = ['#ffffff', '#d8f5fd', '#8ccbe6', '#4f97c4'];
const VOLT = ['#ffffff', '#fffde0', '#ffe95e', '#d1a52a'], TIME = ['#fff7cf', '#ffdd7a', '#d59bff', '#6440a0'], WOOD = ['#b9efc6', '#5fc77b', '#22b14c', '#614f46'], BLOOD = ['#ffd9d0', '#ff5a5a', '#c8202a', '#5c151b'], LOVE = ['#ffffff', '#ffd0e2', '#ff7aa8', '#e0356e'], GRAVE = ['#d0ffe4', '#7cc8a4', '#3f8a74', '#12302e'], BONE = ['#fff8e2', '#dfd2ae', '#a8977a', '#6a5a4a'], RUST = ['#ffe0b0', '#d8935a', '#a85a2c', '#3a1c14'], STEAM = ['#ffffff', '#c6cbdb', '#8d92a6', '#5c6072'], DUST = ['#c6bfdc', '#938bb0', '#6b6389', '#453e60'], SHADOW = ['#8f6bd0', '#4a2f7a', '#241438', '#120a1c'];
const BRASS = ['#fff6d0', '#f2d68c', '#c29a4a', '#57401f'], EARTH = ['#c8a478', '#98784c', '#5f452c', '#2a1c16'], SAWDUST = ['#fff0c8', '#f0c080', '#c48a5a', '#6e4424'];
export const DEFAULT_LOOK: Look = { c: ['#ffffff', '#cccccc', '#777777'], light: '#ffffff' };
export const LOOKS: Record<string, Look> = {
  soul_orb: { c: SOUL, light: '#5aa0ff', cast: 'soul', hit: 'hit' },
  drain: { c: BLOOD, light: '#ff3a4a', cast: 'drain' }, shadow_pool: { c: SHADOW, light: '#4a2f7a' }, giant_hand: { c: GRAVE, light: '#5fe0b0', cast: 'grab' }, scythe: { c: GRAVE, light: '#5fe0b0', cast: 'slash' },
  wooden_arrow: { c: ['#d89a70', '#b97a56', '#22b14c', '#5fc77b'], light: '#8fd08a', cast: 'arrow', hit: 'hit' },
  roots: { c: WOOD, light: '#5fc77b', cast: 'roots' }, skull_tree: { c: WOOD, light: '#7dff8a', cast: 'quake' }, grave_roots: { c: WOOD, light: '#5fc77b', cast: 'roots' },
  fireball: { c: FIRE, light: '#ff8a3a', cast: 'fire', hit: 'boom' }, flame: { c: FIRE, light: '#ff7a2a', cast: 'fire' }, meteor: { c: FIRE, light: '#ff7a2a', cast: 'boom' }, dragon_fire: { c: FIRE, light: '#ff7a2a', cast: 'fire' }, ember: { c: FIRE, light: '#ff6a1a' }, volcano_rock: { c: FIRE, light: '#ff7a2a', cast: 'boom' }, barrel_boom: { c: FIRE, light: '#ffb04a', cast: 'boom' },
  ice_shard: { c: ICE, light: '#7fdcff', cast: 'ice', hit: 'ice' }, ice_splinter: { c: ICE, light: '#7fdcff', cast: 'ice', hit: 'ice' }, frost_nova: { c: ICE, light: '#9fe8ff', cast: 'nova' }, frost_trail: { c: ICE, light: '#7fdcff' }, ice_lance: { c: ICE, light: '#a8e8ff', cast: 'ice' }, colossus_slam: { c: ICE, light: '#a8e8ff', cast: 'quake' },
  spark: { c: VOLT, light: '#ffe95e', cast: 'zap', hit: 'zap' }, static_orb: { c: VOLT, light: '#d8c8ff', cast: 'zap', spin: true }, bolt: { c: VOLT, light: '#fff3a0', cast: 'thunder' }, thunderclap: { c: VOLT, light: '#fff3a0', cast: 'thunder' }, sky_strike: { c: VOLT, light: '#fff3a0', cast: 'thunder' },
  judgment: { c: VOLT, light: '#fff3a0', cast: 'judgment' }, hour: { c: TIME, light: '#ffdd7a', cast: 'clock' }, echo_hand: { c: TIME, light: '#d59bff', cast: 'clock', hit: 'hit', spin: true, sprite: 'clock_hand' },
  clock_hand: { c: TIME, light: '#d59bff', cast: 'clock', hit: 'hit', spin: true }, time_bubble: { c: TIME, light: '#b07aff', cast: 'clock' }, midnight: { c: TIME, light: '#e0b0ff', cast: 'bell' },
  love_heart: { c: LOVE, light: '#ff8ab4', cast: 'love', hit: 'love' }, kiss: { c: LOVE, light: '#ff6aa0', cast: 'kiss', hit: 'charm' }, ribbon: { c: LOVE, light: '#ff9cc4', cast: 'love' }, heart_rain: { c: LOVE, light: '#ff7aa8', cast: 'charm' }, giant_heart: { c: LOVE, light: '#ff7aa8', cast: 'heartfall' },
  soul_orb_deep: { c: SOUL, light: '#8ab8ff', sprite: 'soul_orb', cast: 'soul', hit: 'hit' }, drain_deep: { c: BLOOD, light: '#ff3a4a', cast: 'drain' }, bone_burst: { c: BONE, light: '#c4e4ff', cast: 'bones' },
  bone_slash: { c: BONE, light: '#ffd9a0', cast: 'swing' }, pick_slash: { c: RUST, light: '#ffb070', cast: 'swing' }, mace_slam: { c: BONE, light: '#c0b8ff', cast: 'thud' }, grave_crack: { c: BONE, light: '#a090ff', cast: 'thud' },
  bone_arrow: { c: BONE, light: '#ff7a5a', cast: 'arrow', hit: 'hit' }, steam_shot: { c: STEAM, light: '#ffcf80', cast: 'blunder', hit: 'hit' }, dynamite: { c: FIRE, light: '#ffb04a', cast: 'boom' },
  chain_sweep: { c: RUST, light: '#ff9a50', cast: 'chain' }, chain_mill: { c: RUST, light: '#ff9a50', cast: 'swing' }, chain_mill_back: { c: RUST, light: '#ff6a3a', cast: 'swing' }, chain_cross: { c: RUST, light: '#ff9a50', cast: 'chain' }, chain_cross_a: { c: RUST, light: '#ff6a3a', cast: 'chain' }, chain_cross_b: { c: RUST, light: '#ff6a3a', cast: 'chain' }, chain_hook: { c: RUST, light: '#ff6a3a', cast: 'chain' }, jail_stomp: { c: DUST, light: '#b0a4ff', cast: 'quake' }, crypt_rock: { c: DUST, light: '#8f86c0', cast: 'thud' }, cell_key: { c: ['#ffffff', '#ffdd7a', '#d8aa3f', '#5f420f'], light: '#ffdd7a', cast: 'keys', hit: 'hit' },
  axe_chop: { c: STEAM, light: '#ffd9a0', cast: 'swing' }, thrown_axe: { c: STEAM, light: '#ffd9a0', cast: 'swing', hit: 'hit', spin: true }, lance_thrust: { c: STEAM, light: '#ffe6b0', cast: 'swing' }, lance_lane: { c: EARTH, light: '#ffe6b0', cast: 'swing' }, coal_bomb: { c: FIRE, light: '#ffb04a', cast: 'boom' }, cutter_lane: { c: SAWDUST, light: '#ffd9a0', cast: 'slash' },
  saw_lane: { c: SAWDUST, light: '#ffd9a0', cast: 'slash' }, saw_spin: { c: STEAM, light: '#ffffff', cast: 'slash' }, saw_disc: { c: STEAM, light: '#ffe6b0', cast: 'slash', hit: 'block', spin: true }, crane_log: { c: SAWDUST, light: '#ffd9a0', cast: 'thud' }, crane_hook: { c: STEAM, light: '#ffd9a0', cast: 'chain' }, crane_slam: { c: EARTH, light: '#ffd9a0', cast: 'quake' },
  furnace_fan: { c: FIRE, light: '#ff8a3a', cast: 'fire' }, hot_coal: { c: FIRE, light: '#ff8a3a', cast: 'fire', hit: 'hit' }, steam_vent: { c: STEAM, light: '#ffffff', cast: 'nova' },
  mor_cut: { c: STEAM, light: '#ffd9a0', cast: 'slash' }, mor_stomp: { c: EARTH, light: '#ffb070', cast: 'quake' }, mor_hook: { c: STEAM, light: '#ffb070', cast: 'chain' }, mor_fire: { c: FIRE, light: '#ff8a3a', cast: 'fire' }, mor_lane: { c: EARTH, light: '#ffb070', cast: 'quake' }, mor_drop: { c: STEAM, light: '#ffb070', cast: 'thud' }, mor_disc: { c: STEAM, light: '#ffe6b0', cast: 'slash', hit: 'block', spin: true }, mor_coal: { c: FIRE, light: '#ff8a3a', sprite: 'hot_coal', cast: 'fire', hit: 'hit' },
  smith_slam: { c: STEAM, light: '#ffb070', cast: 'thud' }, smith_crack: { c: FIRE, light: '#ff8a3a', cast: 'thud' }, bellows_fan: { c: FIRE, light: '#ff8a3a', cast: 'fire' }, slag_lane: { c: FIRE, light: '#ff8a3a', cast: 'swing' }, shard_bite: { c: FIRE, light: '#ff8a3a', cast: 'swing' }, cart_lane: { c: STEAM, light: '#ffb070', cast: 'chain' }, ladle_splash: { c: FIRE, light: '#ff8a3a', cast: 'splash' }, whip_crack: { c: BRASS, light: '#ffd9a0', cast: 'slash' },
  anvil_hammer: { c: FIRE, light: '#ffb04a', cast: 'quake' }, anvil_spall: { c: FIRE, light: '#ff8a3a', cast: 'thud' }, anvil_rift: { c: FIRE, light: '#ff8a3a', cast: 'thud' }, anvil_tongs: { c: STEAM, light: '#ffb070', cast: 'chain' }, anvil_pour: { c: FIRE, light: '#ff7a2a', cast: 'fire' }, anvil_bell: { c: BRASS, light: '#ffe08a', cast: 'bell' }, anvil_draw: { c: STEAM, light: '#ffd9a0', cast: 'fuse' }, anvil_blast: { c: FIRE, light: '#ff8a3a', cast: 'boom' }, anvil_spark: { c: FIRE, light: '#ff8a3a', cast: 'block', hit: 'hit' },
  meteor_deep: { c: FIRE, light: '#ff7a2a', cast: 'boom' }, flame_deep: { c: FIRE, light: '#ff7a2a', cast: 'fire', sprite: 'flame' }, ember_deep: { c: FIRE, light: '#ff6a1a' },
  roots_deep: { c: WOOD, light: '#5fc77b', cast: 'roots' }, thorn_wall_deep: { c: WOOD, light: '#5fc77b', cast: 'roots' }, canoe_deep: { c: WOOD, light: '#8df5c8' },
  altar_soul: { c: ['#e6fff6', '#8cf0cf', '#3fbf9a'], light: '#6fffd0', cast: 'altar', hit: 'hit' }, mirror: { c: ICE, light: '#ffffff', hit: 'block' },
};
export const look = (id: string): Look => LOOKS[id] ?? DEFAULT_LOOK;

export interface MapLook { /** De qual arena vêm as paredes e os enfeites. */ skin: ArenaId; ambient: string; border: 'round' | 'wall'; weather: 'polen' | 'poeira' | 'brasa' | 'neve'; torches: boolean; back: string; leaf: readonly string[]; dust: readonly string[] }
export const MAP_LOOKS: Record<MapId, MapLook> = {
  floresta: { skin: 'floresta', ambient: '#efe6cf', border: 'round', weather: 'polen', torches: false, back: '#1f4a1c', leaf: ['#b4e68c', '#51aa4c', '#22622c'], dust: ['#a8c98a', '#6d9a58'] },
  cripta: { skin: 'cripta', ambient: '#a09ac6', border: 'wall', weather: 'poeira', torches: true, back: '#0d0a18', leaf: ['#7be0c8', '#3f6655', '#28443a'], dust: ['#8a83a8', '#625c80'] },
  vulcao: { skin: 'vulcao', ambient: '#c29a8c', border: 'wall', weather: 'brasa', torches: false, back: '#140a0b', leaf: ['#ffd76b', '#d2702c', '#5a2016'], dust: ['#9a7a72', '#5e4543'] },
  gelo: { skin: 'gelo', ambient: '#b9d0ee', border: 'wall', weather: 'neve', torches: false, back: '#1a2c44', leaf: ['#ffffff', '#b2d6e6', '#74a8c4'], dust: ['#ffffff', '#cfe2ee'] },
  masmorra_floresta: { skin: 'floresta', ambient: '#a9b0b4', border: 'round', weather: 'polen', torches: false, back: '#1d4a22', leaf: ['#b4e68c', '#51aa4c', '#22622c'], dust: ['#98784c', '#5f452c'] },
  masmorra_vulcao: { skin: 'vulcao', ambient: '#a8848a', border: 'wall', weather: 'brasa', torches: false, back: '#0d090c', leaf: ['#ffd76b', '#d2702c', '#5a2016'], dust: ['#8a767a', '#4f4246'] },
  masmorra_cripta: { skin: 'cripta', ambient: '#716a9c', border: 'wall', weather: 'poeira', torches: false, back: '#07060d', leaf: ['#7be0c8', '#3f6655', '#28443a'], dust: ['#8a83a8', '#625c80'] },
};
