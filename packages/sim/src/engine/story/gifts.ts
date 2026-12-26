import { MAX_HP } from '../../constants.ts';
import { ARMOR_DEEP, BOLT_DEEP, SPARK_DEEP, BONE_BURST, GLIDE_DEEP, NOVA_DEEP, SHARD_DEEP, EMBER_DEEP, FLAME_DEEP, METEOR_DEEP, DRAIN_DEEP, KEEL_DEEP, ORB_DEEP, ROOTS_DEEP, STORY, THORNS_DEEP } from '../../content/story/relics.ts';
import type { Effect } from '../../content/types.ts';
import type { MatchState, StoryState } from '../../state.ts';

/** O que relíquias e melhorias mudam. Só olha para o estado; quem aplica são os sistemas do tick. */
const has = (st: StoryState | undefined, id: string): boolean => !!st?.relics.includes(id);
const level = (st: StoryState | undefined, id: string): number => st?.boons[id] ?? 0;

export const owns = (s: MatchState, id: string): boolean => has(s.story, id);
export const maxHp = (s: MatchState): number => MAX_HP + 10 * level(s.story, 'vida');
export const manaScale = (s: MatchState): number => 1 + 0.12 * level(s.story, 'mana');
export const cooldownScale = (s: MatchState): number => (has(s.story, 'pressa') ? 0.75 : 1) * (1 - 0.07 * level(s.story, 'sombra'));
/** Quem está nas mãos de uma pessoa agora: o mago que ela conduz, e o outro quando há duas pessoas. */
export const handled = (s: MatchState, i: number): boolean => !s.story || i === s.story.lead || s.story.coop;
/** Com dois magos em campo, o que cada um rende. */
const share = (s: MatchState, i: number): number => (!s.story?.duo ? 1 : s.story.coop ? STORY.pair : handled(s, i) ? 1 : STORY.mate);
export const powerScale = (s: MatchState, i: number): number => share(s, i) * (has(s.story, 'coroa_rachada') ? 1.35 : 1) * (1 + 0.06 * level(s.story, 'poder'));
export const armorScale = (s: MatchState, i: number): number => (s.story ? STORY.taken : 1) * (handled(s, i) ? 1 : STORY.guard) * (has(s.story, 'manto_antigo') ? 0.8 : 1);
export const chargeScale = (s: MatchState): number => (has(s.story, 'coracao_frio') ? 2 : 1);
export const harvests = (s: MatchState): boolean => has(s.story, 'colheita');
export const wakes = (s: MatchState): { wait: number; hp: number } => (has(s.story, 'lanterna') ? { wait: 6, hp: 0.7 } : { wait: 12, hp: 0.4 });
export const keepsFaith = (s: MatchState): boolean => has(s.story, 'amizade_antiga');
export const risesAgain = (s: MatchState): boolean => has(s.story, 'segunda_morte') && !s.story!.rose;
/** Quanto dura o fogo que a Ignara põe num inimigo. */
export const burnScale = (s: MatchState, src: number): number => (has(s.story, 'forja_no_peito') && s.mages[src as 0 | 1]?.kind === 'ignara' ? 2 : 1);
/** Quanto mais dura o chão que a Nívea faz. */
export const freezeHold = (s: MatchState): number => (has(s.story, 'inverno_eterno') ? 2 : 1);
export const boneBurst = (s: MatchState): typeof BONE_BURST | null => (has(s.story, 'ossos_instaveis') ? BONE_BURST : null);

/** Os efeitos de uma magia, já com as relíquias. */
export function gifted(s: MatchState, effects: readonly Effect[]): readonly Effect[] {
  const st = s.story;
  if (!st) return effects;
  const out = effects.map((e): Effect => {
    if (e.type === 'projectile' && e.id === 'soul_orb') { const orb = has(st, 'orbe_faminto') ? ORB_DEEP : e; return has(st, 'alma_gemea') ? { ...orb, count: 2, spread: 0.2 } : orb; }
    if (e.type === 'summon' && e.id === 'skeleton' && has(st, 'legiao')) return { ...e, count: e.count + 1 };
    if (e.type === 'zone' && e.id === 'drain' && has(st, 'sede_carmesim')) return DRAIN_DEEP;
    if (e.type === 'projectile' && e.id === 'wooden_arrow' && has(st, 'flecha_gemea')) return { ...e, count: 2, spread: 0.2 };
    if (e.type === 'zone' && e.id === 'roots' && has(st, 'raiz_profunda')) return ROOTS_DEEP;
    if (e.type === 'wall' && e.id === 'thorn_wall' && has(st, 'espinho_voraz')) return THORNS_DEEP;
    if (e.type === 'projectile' && e.id === 'fireball' && has(st, 'faisca_gemea')) return { ...e, count: 2, spread: 0.2 };
    if (e.type === 'zone' && e.id === 'meteor' && has(st, 'estrela_cadente')) return METEOR_DEEP;
    if (e.type === 'projectile' && e.id === 'flame' && has(st, 'folego_do_dragao')) return FLAME_DEEP;
    if (e.type === 'dash' && e.id === 'ember_dash' && has(st, 'pegada_de_brasa')) return EMBER_DEEP;
    if (e.type === 'projectile' && e.id === 'ice_shard') { const shard = has(st, 'inverno_eterno') ? SHARD_DEEP : e; return has(st, 'lasca_gemea') ? { ...shard, count: 2, spread: 0.2 } : shard; }
    if (e.type === 'zone' && e.id === 'frost_nova' && has(st, 'nova_funda')) return NOVA_DEEP;
    if (e.type === 'status' && e.status.k === 'shield' && s.story && effects.some((x) => x.type === 'projectile' && x.id === 'ice_splinter') && has(st, 'pele_de_lago')) return ARMOR_DEEP;
    if (e.type === 'dash' && e.id === 'glide' && has(st, 'patins_antigos')) return GLIDE_DEEP;
    if (e.type === 'projectile' && e.id === 'spark' && has(st, 'pergunta_partida')) return SPARK_DEEP;
    if (e.type === 'zone' && e.id === 'bolt' && has(st, 'linha_de_pipa')) return BOLT_DEEP;
    if (e.type === 'dash' && e.id === 'canoe' && has(st, 'quilha_de_osso')) return KEEL_DEEP;
    return e;
  });
  if (has(st, 'passo_faminto') && effects.some((e) => e.type === 'blink')) out.push({ type: 'heal', amount: 4 });
  return out;
}
