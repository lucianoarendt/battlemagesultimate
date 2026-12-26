import { MAX_HP } from '../../constants.ts';
import { BONE_BURST, DRAIN_DEEP, ORB_DEEP, STORY } from '../../content/story/relics.ts';
import type { Effect } from '../../content/types.ts';
import type { MatchState, StoryState } from '../../state.ts';

/** O que relíquias e melhorias mudam. Só olha para o estado; quem aplica são os sistemas do tick. */
const has = (st: StoryState | undefined, id: string): boolean => !!st?.relics.includes(id);
const level = (st: StoryState | undefined, id: string): number => st?.boons[id] ?? 0;

export const maxHp = (s: MatchState): number => MAX_HP + 10 * level(s.story, 'vida');
export const manaScale = (s: MatchState): number => 1 + 0.12 * level(s.story, 'mana');
export const cooldownScale = (s: MatchState): number => (has(s.story, 'pressa') ? 0.75 : 1) * (1 - 0.07 * level(s.story, 'sombra'));
export const powerScale = (s: MatchState): number => (has(s.story, 'coroa_rachada') ? 1.35 : 1) * (1 + 0.06 * level(s.story, 'poder'));
export const armorScale = (s: MatchState): number => (s.story ? STORY.taken : 1) * (has(s.story, 'manto_antigo') ? 0.8 : 1);
export const chargeScale = (s: MatchState): number => (has(s.story, 'coracao_frio') ? 2 : 1);
export const harvests = (s: MatchState): boolean => has(s.story, 'colheita');
export const risesAgain = (s: MatchState): boolean => has(s.story, 'segunda_morte') && !s.story!.rose;
export const boneBurst = (s: MatchState): typeof BONE_BURST | null => (has(s.story, 'ossos_instaveis') ? BONE_BURST : null);

/** Os efeitos de uma magia, já com as relíquias. */
export function gifted(s: MatchState, effects: readonly Effect[]): readonly Effect[] {
  const st = s.story;
  if (!st) return effects;
  const out = effects.map((e): Effect => {
    if (e.type === 'projectile' && e.id === 'soul_orb') { const orb = has(st, 'orbe_faminto') ? ORB_DEEP : e; return has(st, 'alma_gemea') ? { ...orb, count: 2, spread: 0.2 } : orb; }
    if (e.type === 'summon' && e.id === 'skeleton' && has(st, 'legiao')) return { ...e, count: e.count + 1 };
    if (e.type === 'zone' && e.id === 'drain' && has(st, 'sede_carmesim')) return DRAIN_DEEP;
    return e;
  });
  if (has(st, 'passo_faminto') && effects.some((e) => e.type === 'blink')) out.push({ type: 'heal', amount: 4 });
  return out;
}
