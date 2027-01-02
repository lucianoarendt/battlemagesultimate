import { MAX_HP, ULT, secs } from '../../constants.ts';
import { RIBBON_DEEP, BUBBLE_DEEP, ARMOR_DEEP, BOLT_DEEP, SPARK_DEEP, BONE_BURST, GLIDE_DEEP, NOVA_DEEP, SHARD_DEEP, EMBER_DEEP, FLAME_DEEP, METEOR_DEEP, DRAIN_DEEP, KEEL_DEEP, ORB_DEEP, ROOTS_DEEP, STORY, THORNS_DEEP } from '../../content/story/relics.ts';
import { FOES } from '../../content/story/foes.ts';
import { dueling } from '../ctx.ts';
import type { Effect } from '../../content/types.ts';
import type { MatchState, StorySave, StoryState, Summon } from '../../state.ts';

/** O que relíquias e melhorias mudam. Só olha para o estado; quem aplica são os sistemas do tick. */
const has = (st: StoryState | undefined, id: string): boolean => !!st?.relics.includes(id);
const level = (st: StoryState | undefined, id: string): number => st?.boons[id] ?? 0;

export const owns = (s: MatchState, id: string): boolean => has(s.story, id);
export const maxHp = (s: MatchState): number => MAX_HP + 10 * level(s.story, 'vida');
export const manaScale = (s: MatchState): number => 1 + 0.12 * level(s.story, 'mana');
/** Quanto resta da recarga da magia no lugar `slot`. O 3 é a de movimento. */
export const cooldownScale = (s: MatchState, slot: number): number => (has(s.story, 'pressa') ? 0.75 : 1) * (1 - 0.07 * level(s.story, 'sombra')) * (slot === 3 ? 1 - 0.08 * level(s.story, 'fio') : 1);
/** De braço dado com o Tales, o passo é o dele. */
const ARM_PACE = 110 / 160;
export const paceScale = (s: MatchState): number => (1 + 0.04 * level(s.story, 'remada')) * (s.story?.lawn?.stage === 'volta' && (s.story.lawn.walk?.lit ?? 0) > 0.9 ? ARM_PACE : 1);
/** Quem está nas mãos de uma pessoa agora: o mago que ela conduz, e o outro quando há duas pessoas. */
export const handled = (s: MatchState, i: number): boolean => !s.story || i === s.story.lead || s.story.coop;
/** Com dois magos em campo, o que cada um rende. */
const share = (s: MatchState, i: number): number => (!s.story?.duo ? 1 : s.story.coop ? STORY.pair : handled(s, i) ? 1 : STORY.mate);
export const powerScale = (s: MatchState, i: number): number => share(s, i) * (has(s.story, 'coroa_rachada') ? 1.35 : 1) * (1 + 0.06 * level(s.story, 'poder')) * (s.story && s.mages[i as 0 | 1].hp < maxHp(s) * 0.3 ? 1 + 0.1 * level(s.story, 'cova') : 1);
/** O que muda conforme quem apanha: inimigo ainda inteiro, chefe ou máquina grande. */
export const preyScale = (s: MatchState, sm: Summon): number => { const f = FOES[sm.s]!; return (sm.hp >= f.hp ? 1 + 0.15 * level(s.story, 'neve') : 1) * (f.boss || f.big ? 1 + 0.05 * level(s.story, 'antena') : 1); };
/** No duelo, 1 para os dois. */
export const armorScale = (s: MatchState, i: number): number => (dueling(s) ? 1 : s.story ? STORY.taken : 1) * (handled(s, i) || dueling(s) ? 1 : STORY.guard) * (has(s.story, 'manto_antigo') ? 0.8 : 1) * (s.story?.duo && s.story.down[i ? 0 : 1] ? 1 - 0.08 * level(s.story, 'remo') : 1);
export const chargeScale = (s: MatchState): number => (has(s.story, 'coracao_frio') ? 2 : 1) * (1 + 0.08 * level(s.story, 'fornalha'));
export const harvests = (s: MatchState): boolean => has(s.story, 'colheita');
export const wakes = (s: MatchState): { wait: number; hp: number } => { const early = 1.5 * level(s.story, 'travessia'); return has(s.story, 'lanterna') ? { wait: 6 - early / 2, hp: 0.7 } : { wait: 12 - early, hp: 0.4 }; };
/** Com quanto da suprema a tentativa começa. */
export const firstCharge = (save: StorySave, boons: Record<string, number>): number => Math.max(save.uc, (ULT.full / 5) * (boons['sono'] ?? 0));
export const roomFrag = (s: MatchState, frag: number): number => Math.ceil(frag * (1 + 0.15 * level(s.story, 'dizimo') + (s.story?.fell ? 0 : 0.2 * level(s.story, 'postal'))) - 1e-9);
export const roomHeal = (s: MatchState): number => 4 * level(s.story, 'suplica');
/** Escudo do começo de uma luta. Quem volta de uma queda leva também o do Manual de Poda, só na primeira. */
export const roomShield = (s: MatchState, first = false): number => 6 * level(s.story, 'geada') + (first && s.story?.save.fell ? 10 * level(s.story, 'poda') : 0);
/** As Três Regras: conta mais um básico em `foe` e devolve quanto ele fere. */
export function thirdScale(s: MatchState, i: 0 | 1, foe: number): number {
  const st = s.story!, n = level(st, 'regras'); if (!n) return 1;
  const run = (st.streak ??= [[-1, 0], [-1, 0]])[i]; run[1] = run[0] === foe ? run[1] % 3 + 1 : 1; run[0] = foe;
  return run[1] === 3 ? 1 + 0.15 * n : 1;
}
/** Ticks que saem de cada recarga quando um inimigo cai. */
export const hurry = (s: MatchState): number => secs(0.3 * level(s.story, 'faisca'));
/** Escudo de quem entra na troca, e a parte de uma cura que vai para o outro mago. */
export const swapShield = (s: MatchState): number => 5 * level(s.story, 'vizinhanca');
export const sharedCure = (s: MatchState): number => (s.story?.duo ? 0.15 * level(s.story, 'cafune') : 0);
/** Remetente: com a Amora de pé, uma vez por sala, o outro não cai. */
export const spared = (s: MatchState, i: number): boolean => { const st = s.story, love = s.mages[i ? 0 : 1]; return has(st, 'remetente') && st!.duo && st!.at >= 0 && st!.sent !== st!.at && love.kind === 'amora' && !love.dead && !love.ghost; };
export const swapMana = (s: MatchState): number => 15 * level(s.story, 'calor');
/** Segundos a salvo depois de um golpe. */
export const grace = (s: MatchState): number => 0.2 * level(s.story, 'passo');
export const rareChance = (s: MatchState): number => 0.1 * level(s.story, 'pergunta');
export const keepsFaith = (s: MatchState): boolean => has(s.story, 'amizade_antiga');
export const risesAgain = (s: MatchState): boolean => has(s.story, 'segunda_morte') && !s.story!.rose;
/** Quanto dura o fogo que a Ignara põe num inimigo. */
export const burnScale = (s: MatchState, src: number): number => (has(s.story, 'forja_no_peito') && s.mages[src as 0 | 1]?.kind === 'ignara' ? 2 : 1);
/** Quanto mais dura o chão que a Nívea faz. */
export const freezeHold = (s: MatchState): number => (has(s.story, 'inverno_eterno') ? 2 : 1);
export const boneBurst = (s: MatchState): typeof BONE_BURST | null => (has(s.story, 'ossos_instaveis') ? BONE_BURST : null);

/** Quanto mais duram os escudos e as lentidões que o herói causa. */
const lasts = (s: MatchState): number => 1 + 0.12 * level(s.story, 'minuto');
export const slowScale = (s: MatchState, src: number): number => (src === 0 || src === 1 ? lasts(s) : 1);
const lasting = (s: MatchState, e: Effect): Effect => (e.type === 'status' && e.status.k === 'shield' && lasts(s) > 1 ? { ...e, status: { ...e.status, t: e.status.t * lasts(s) } } : e);
/** Vida que volta por segundo fora de luta, e quantas magias de cada luta não gastam recarga. */
export const restful = (s: MatchState): number => 0.5 * level(s.story, 'dormir');
export const spareCasts = (s: MatchState): number => level(s.story, 'reserva');
/** Seis e Dez: uma vez por sala, só para a Crona. */
export const turnsBack = (s: MatchState, i: number): boolean => has(s.story, 'seis_e_dez') && s.mages[i as 0 | 1].kind === 'cronos' && s.story!.at >= 0 && s.story!.six !== s.story!.at && s.mages[i as 0 | 1].hist.length > 0;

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
    if (e.type === 'zone' && e.id === 'time_bubble' && has(st, 'hora_de_almoco')) return lasting(s, BUBBLE_DEEP);
    if (e.type === 'projectile' && e.id === 'love_heart' && has(st, 'coracao_dobrado')) return { ...e, count: 2, spread: 0.2 };
    if (e.type === 'zone' && e.id === 'ribbon' && has(st, 'no_de_fita')) return RIBBON_DEEP;
    if (e.type === 'dash' && e.id === 'canoe' && has(st, 'quilha_de_osso')) return KEEL_DEEP;
    return lasting(s, e);
  });
  if (has(st, 'passo_faminto') && effects.some((e) => e.type === 'blink')) out.push({ type: 'heal', amount: 4 });
  return out;
}
