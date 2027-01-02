import { FOES, MAGES, MAGE_IDS, type MageId, type MatchState, RELICS, SOUL_BOW, TICK_RATE, canSwap, clamp, cooldownScale, BLINK, dialAt, dungeonOf, maxHp, secs, swapSlot, ultReady, WISP, WISP_KIT, wispNear } from '@bm/sim';
import { sfx, ultSound } from '../audio/sfx.ts';
import type { Assets } from '../render/assets.ts';
import { paired } from '../story/gramado-modo.ts';
import type { Tale } from '../story/tales.ts';
import { CutIns } from './cutin.ts';
import { h } from './dom.ts';
import { type Voice, voiceColor, voiceMark } from './voices.ts';
import { relicIcon } from './relic-icon.ts';
import { abilityIcon, bust, wispBust, wispIcon } from './portrait.ts';

function bind(apply: (v: string) => void): (v: string | number) => void { let old: string | null = null; return (v) => { const s = String(v); if (s !== old) { old = s; apply(s); } }; }

type Set = (v: string | number) => void;
interface Slot { el: HTMLElement; cap: HTMLElement; cd: Set; left: Set; cls: Set; again: Set }
/** Um mago no painel: retrato, vida, mana, carga e a barra de magias dele. */
interface Seat { side: HTMLElement; bar: HTMLElement; slots: Slot[]; hp: Set; num: Set; mana: Set; ult: Set; full: Set; low: Set; name: Set; note: Set; cls: Set; place: Set }

function seatOf(assets: Assets, kind: MageId, swap: HTMLElement | null): Seat {
  const fill = (): HTMLElement => h('i', { class: 'fill' }), hp = fill(), trail = h('i', { class: 'trail' }), mana = fill(), charge = fill(), num = h('b'), name = h('strong'), note = h('em');
  const side = h('div', { class: 'side' }, bust(assets, kind), h('div', { class: 'meters' }, h('div', { class: 'who' }, name, note, swap), h('div', { class: 'bar hp' }, trail, hp, num), h('div', { class: 'bar mana' }, mana), h('div', { class: 'bar ult', role: 'img', 'aria-label': 'Carga da suprema' }, charge, h('b', {}, 'Suprema'))));
  side.style.setProperty('--c', MAGES[kind].magic);
  const slots = MAGES[kind].abilities.map((a, k): Slot => {
    const cd = h('i', { class: 'cd' }), l = h('b'), cap = h('kbd');
    const el = h('div', { class: 'slot', title: `${a.name}: ${a.desc}` }, abilityIcon(assets, MAGE_IDS.indexOf(kind), k), cd, l, h('i', { class: 'cadeado', 'aria-label': 'Ainda não lembrada' }), cap);
    return { el, cap, again: bind((v) => el.classList.toggle('again', v === '1')), cd: bind((v) => { cd.style.height = `${v}%`; }), left: bind((v) => { l.textContent = v; }), cls: bind((v) => { for (const c of ['cooling', 'poor', 'trancada']) el.classList.toggle(c, c === v); }) };
  });
  const bar = h('div', { class: 'abilities' }, ...slots.map((x) => x.el));
  return {
    side, bar, slots, hp: bind((v) => { hp.style.width = trail.style.width = `${v}%`; }), num: bind((v) => { num.textContent = v; }), mana: bind((v) => { mana.style.width = `${v}%`; }), ult: bind((v) => { charge.style.width = `${v}%`; }),
    full: bind((v) => { side.classList.toggle('charged', v === '1'); if (v === '1') sfx('ready'); }), low: bind((v) => side.classList.toggle('low', v === '1')), name: bind((v) => { name.textContent = v; }), note: bind((v) => { note.textContent = v; }),
    cls: bind((v) => { side.className = `side ${v} ${side.classList.contains('charged') ? 'charged' : ''} ${side.classList.contains('low') ? 'low' : ''}`; }), place: bind((v) => { bar.hidden = !v; bar.className = `abilities ${v}`; }),
  };
}

/** Quem pede "sozinha" quando a IA conduz. */
export const ELAS: ReadonlySet<MageId> = new Set<MageId>(['ignara', 'nivea', 'cronos', 'amora']);

/** O placar da história: um ou dois magos, a vida do chefe no alto, relíquias e o que ainda falta lembrar. */
export class StoryHud {
  /** O placar do duelo, na letra do caderno. */ private readonly tally = h('div', { class: 'placar', hidden: true, role: 'status' });
  readonly el: HTMLElement;
  hushed = false;
  /** Quem joga junto pela rede, e se esta pessoa por enquanto só assiste. */
  mate: string | null = null; watching = false;
  /** Esta pessoa conduz a Vela. */ helper = false;
  private readonly wisp: { side: HTMLElement; bar: HTMLElement; caps: HTMLElement[]; on: Set; note: Set; place: Set; owner: Set; slots: { cd: Set; left: Set; cls: Set }[] };
  private readonly keys: (readonly (string | Node)[])[] = [[], []];
  private readonly cutins: CutIns;
  private readonly say = h('div', { class: 'announce', 'aria-live': 'polite' });
  private readonly note = h('div', { class: 'note', role: 'status' });
  private readonly tip = h('div', { class: 'dica', role: 'status' });
  /** Conversa que não para o jogo. */
  private readonly chat = h('div', { class: 'conversa', role: 'status' });
  /** O relógio do turno: de ENTRAR até SAIR. */
  private readonly hand = h('i'); private readonly dial = h('div', { class: 'turno', hidden: true, role: 'img', 'aria-label': 'Relógio do turno' }, h('span', {}, 'Entrar'), h('b', {}, this.hand), h('span', {}, 'Sair'));
  /** O que a alma mais próxima tem nas mãos. */
  private readonly gift = h('div', { class: 'oferta', role: 'status' });
  private readonly seats: [Seat, Seat];
  private readonly kinds: [MageId, MageId];
  private readonly swaps: [HTMLElement, HTMLElement] = [h('kbd'), h('kbd')];
  private readonly player: string;
  private readonly set: Record<'room' | 'frag' | 'relics' | 'soul' | 'boss' | 'bosshp' | 'half' | 'score' | 'left' | 'duo' | 'letters', Set>;

  /** Dona da relíquia mais próxima, e a súplica dela. */ private plea = '';

  constructor(private readonly assets: Assets, s: MatchState, name: string, private readonly tale: Pick<Tale, 'souls' | 'pleas' | 'givers' | 'away'>, onMenu: () => void) {
    this.cutins = new CutIns(assets); this.player = name;
    const room = h('strong'), left = h('span'), frag = h('b'), relics = h('div', { class: 'reliquias' });
    this.kinds = [s.mages[0].kind, s.mages[1].kind]; this.seats = [seatOf(assets, s.mages[0].kind, this.swaps[0]), seatOf(assets, s.mages[1].kind, this.swaps[1])];
    const bfill = h('i', { class: 'fill' }), btrail = h('i', { class: 'trail' }), bname = h('strong'), btitle = h('span'), letters = h('div', { class: 'apertos', hidden: true, role: 'img', 'aria-label': 'Cartas no peito do Ursão' }, ...Array.from({ length: 4 }, () => h('i'))), boss = h('div', { class: 'chefe', hidden: true }, bname, h('div', { class: 'bar hp' }, btrail, bfill, h('i', { class: 'meio' })), btitle, letters);
    const gift = this.gift; this.wisp = this.wispSeat();
    this.set = {
      soul: bind((v) => { const r = RELICS[v]; gift.className = `oferta ${v ? 'on' : ''} ${r?.rare ? 'rara' : ''}`; if (r) gift.replaceChildren(relicIcon(v), h('b', {}, r.name), h('span', {}, r.desc), ...(this.plea ? [h('q', {}, this.plea)] : []), h('em', {}, tale.givers.near)); else if (v) gift.replaceChildren(h('b', {}, tale.souls[Math.min(Number(v), tale.souls.length - 1)]!), h('span', {}, tale.givers.offer)); }),
      room: bind((v) => { room.textContent = v; }), left: bind((v) => { left.textContent = v; }), frag: bind((v) => { frag.textContent = v; }),
      relics: bind((v) => relics.replaceChildren(...v.split(',').filter(Boolean).map((id) => relicIcon(id)))),
      boss: bind((v) => { boss.hidden = !v; const f = FOES[v]; if (f) { bname.textContent = f.name; btitle.textContent = f.title ?? ''; boss.classList.toggle('maquina', !f.boss); } }), bosshp: bind((v) => { bfill.style.width = btrail.style.width = `${v}%`; }), half: bind((v) => boss.classList.toggle('furia', v === '1')),
      letters: bind((v) => { letters.hidden = v === ''; btitle.hidden = v !== ''; [...letters.children].forEach((el, i) => el.classList.toggle('on', i < Number(v))); letters.classList.toggle('acaba', Number(v) >= 3); }),
      score: bind((v) => { this.tally.hidden = !v; if (!v) return; const [mine, his] = v.split(',').map(Number), side = (who: string, n: number): HTMLElement => h('p', {}, h('b', {}, who), h('span', { 'aria-label': String(n) }, ...Array.from({ length: 5 }, (_, i) => h('i', { class: i < n ? 'on' : '' })))); this.tally.replaceChildren(side('Necromante', mine!), side('Barão', his!)); }),
      duo: bind((v) => { this.el.classList.toggle('dupla', v === '1' || v === '2'); this.el.classList.toggle('duo', v === '2' || v === '3'); this.el.classList.toggle('chama', v === '4'); }),
    };
    this.el = h('div', { class: 'hud historia' }, h('div', { class: 'top' }, h('div', { class: 'magos' }, this.seats[0].side, this.seats[1].side, this.wisp.side, relics), h('div', { class: 'lugar' }, room, left, h('p', { class: 'frag', title: 'Fragmentos de alma' }, frag), this.dial)), h('button', { class: 'gear', 'aria-label': 'Menu', onclick: onMenu }, h('i'), h('i')), this.cutins.el, boss, this.tally, this.say, this.note, this.gift, this.chat, this.tip, this.seats[0].bar, this.seats[1].bar, this.wisp.bar);
  }
  announce(text: string, cls = '', ms = 1200, sub?: string): void { const el = h('div', { class: cls }, text, sub ? h('small', {}, sub) : null); this.say.replaceChildren(el); setTimeout(() => el.remove(), ms); }
  private wispSeat(): StoryHud['wisp'] {
    const note = h('em'), side = h('div', { class: 'side vela', hidden: true }, wispBust(this.assets), h('div', { class: 'meters' }, h('div', { class: 'who' }, h('strong', {}, 'Vela'), note))), caps = [h('kbd'), h('kbd')]; side.style.setProperty('--c', '#6fb7ff');
    const made = WISP_KIT.map((a, k) => { const cd = h('i', { class: 'cd' }), l = h('b'), el = h('div', { class: 'slot', title: `${a.name}: ${a.desc}` }, wispIcon(this.assets, k), cd, l, caps[k]!); return { el, cd: bind((v) => { cd.style.height = `${v}%`; }), left: bind((v) => { l.textContent = v; }), cls: bind((v) => { for (const c of ['cooling', 'poor']) el.classList.toggle(c, c === v); }) }; });
    const bar = h('div', { class: 'abilities', hidden: true }, ...made.map((x) => x.el));
    return { side, bar, caps, slots: made, on: bind((v) => { side.hidden = v !== '1'; }), note: bind((v) => { note.textContent = v; }), place: bind((v) => { bar.hidden = !v; bar.className = `abilities vela ${v}`; }), owner: bind((v) => { this.wispKeys(Number(v) as 0 | 1); }) };
  }
  private wispKeys(seat: 0 | 1): void { this.wisp.caps.forEach((cap, k) => { const l = this.keys[seat]![k] ?? ''; cap.replaceChildren(typeof l === 'string' ? l : l.cloneNode(true)); }); }
  private flame(s: MatchState): void {
    const w = s.story!.wisp, { wisp } = this, mine = this.helper; wisp.on(w ? '1' : '0'); wisp.place(!w ? '' : mine ? 'seat0' : this.mate ? '' : 'seat1'); wisp.owner(mine ? 0 : 1); if (!w) return;
    wisp.note(mine ? this.player : this.mate ?? 'Jogador 2'); const [spark, guard] = wisp.slots; spark!.cd(Math.round((w.spark / secs(WISP.spark)) * 100)); spark!.cls(w.spark ? 'cooling' : 'ready');
    guard!.cd(Math.round((w.guard / secs(WISP.guard)) * 100)); guard!.left(w.guard > 30 ? Math.ceil(w.guard / 30) : ''); guard!.cls(w.guard ? 'cooling' : wispNear(w, s.mages[0]) ? 'ready' : 'poor');
  }
  labels(seat: 0 | 1, labels: readonly (string | Node)[]): void {
    this.keys[seat] = labels.map((l) => (typeof l === 'string' ? l : l.cloneNode(true))); this.wispKeys(this.helper ? 0 : 1);
    this.seats[seat].slots.forEach(({ cap }, k) => cap.replaceChildren(labels[k] ?? ''));
  }
  /** O botão de trocar de mago, no aparelho de cada pessoa. */
  swapLabel(one: string | Node): void { const other = typeof one === 'string' ? one : one.cloneNode(true); this.swaps[0].replaceChildren(one); this.swaps[1].replaceChildren(other); }
  /** Quem fala, com a cor e o símbolo das cinemáticas; sem argumento, a conversa sai da tela. */
  talk(who?: Voice, text = ''): void { this.chat.classList.toggle('on', !!who); if (!who) return; this.chat.style.setProperty('--voz', voiceColor(who)); this.chat.replaceChildren(voiceMark(who), text); }
  /** O narrador, sem voz nem símbolo; sem texto, sai da tela. */
  narrate(text = ''): void { this.chat.classList.toggle('on', !!text); if (!text) return; this.chat.style.setProperty('--voz', '#2a2440'); this.chat.replaceChildren(text); }
  notice(text: string | null): void { this.note.textContent = text ?? ''; this.note.classList.toggle('on', !!text); }
  /** Uma dica curta, embaixo, perto dos botões. */
  hint(...what: (Node | string)[]): void { this.tip.replaceChildren(...what); this.tip.classList.toggle('on', what.length > 0); }
  glow(slot: number): void { const { el } = this.seats[0].slots[slot]!; el.classList.remove('lembrada'); void el.offsetWidth; el.classList.add('lembrada'); }

  update(s: MatchState): void {
    const st = s.story!, def = dungeonOf(st), { set } = this;
    set.duo(!st.duo ? (this.helper ? 4 : st.wisp && !this.mate ? 3 : 0) : st.coop && !this.mate ? 2 : 1);
    for (const i of [0, 1] as const) this.seat(s, i); this.flame(s);
    const m = s.mages[st.lead], r = st.at >= 0 ? def.rooms[st.at]! : null;
    if (r) { const n = s.sums.filter((x) => x.e).length; set.room(r.name); set.left(st.offer ? this.tale.givers.wait : !r.waves.length || FOES[r.waves[0]?.[0]?.foe ?? '']?.boss || st.at === def.rooms.length - 1 ? '' : n ? `${n} de pé · onda ${st.wave} de ${r.waves.length}` : st.wave < r.waves.length || st.given.includes(st.at) || st.rooms[st.at] === 2 ? '' : r.altars ? 'Acenda os altares' : r.plates ? 'Segure todas as placas' : ''); } else { set.room(def.name); set.left(''); }
    const near = st.offer?.filter((o) => o.v >= 0 && Math.hypot(o.x - m.x, o.y - m.y) < 64).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
    const nth = def.rooms.slice(0, Math.max(0, st.at)).filter((x) => x.relic).length, pleas = near && this.tale.pleas?.[st.offer!.indexOf(near)]; this.plea = pleas?.[nth % pleas.length] ?? '';
    set.soul(near?.id ?? (st.offer && st.offer[0]!.v >= -SOUL_BOW ? nth : '')); this.el.classList.toggle('ofertando', !!st.offer);
    const at = dialAt(s), { dial } = this; dial.hidden = at === null;
    if (at !== null) { this.hand.style.rotate = `${at * 360}deg`; dial.classList.toggle('acaba', st.turn!.len - st.turn!.t <= BLINK); }
    set.frag(st.frag); set.relics(st.relics.join(','));
    const l = st.lawn, duel = l?.stage === 'duelo' ? l.duel : undefined; set.score(duel && !duel.ask ? duel.score.join(',') : '');
    const all = l && (l.stage === 'roda' || l.stage === 'metade' || l.baron?.mode === 'espera') ? [] : s.sums.filter((x) => x.e && (FOES[x.s]!.boss || FOES[x.s]!.big)), boss = all.find((x) => FOES[x.s]!.boss) ?? all[0]; set.boss(boss?.s ?? '');
    if (boss?.e) { set.bosshp(clamp((boss.hp / FOES[boss.s]!.hp) * 100, 0, 100)); set.half(boss.e.phase > 1 ? '1' : '0'); }
    const hug = st.hug; set.letters(hug && hug.part < 3 ? Math.floor(hug.to + 0.01) : '');
    for (const kind of this.cutins.update(s)) ultSound(kind);
  }
  /** Quem estava neste lugar deu a vez a outro mago, como o Roberson à Ignara. */
  private recast(i: 0 | 1, kind: MageId): void {
    const old = this.seats[i], next = seatOf(this.assets, kind, this.swaps[i]); this.kinds[i] = kind; this.seats[i] = next;
    old.slots.forEach(({ cap }, k) => next.slots[k]!.cap.replaceChildren(...cap.childNodes)); old.side.replaceWith(next.side); old.bar.replaceWith(next.bar);
  }
  private seat(s: MatchState, i: 0 | 1): void {
    if (s.mages[i].kind !== this.kinds[i]) this.recast(i, s.mages[i].kind);
    const st = s.story!, taken = !!st.away && i === (st.sunk ? 0 : 1), m = s.mages[i], me = i === st.lead, q = this.seats[i], top = maxHp(s), alone = paired(s), known = (k: number): boolean => (alone ? k === 0 : i === 1 || st.known.includes(k));
    q.side.hidden = alone ? !me : i === 1 && !st.duo; q.cls(me ? 'conduz' : 'mate'); q.place(me ? (this.watching || this.helper ? '' : 'seat0') : st.duo && st.coop && !this.mate ? 'seat1' : '');
    if (q.side.hidden) return;
    q.name(alone && me && i === 1 ? this.player : st.duo ? MAGES[m.kind].name : this.helper ? this.mate ?? '' : this.player);
    q.note(taken ? this.tale.away : m.dead ? !st.duo ? '' : `levanta em ${Math.ceil(st.down[i] / TICK_RATE)} s` : m.ghost ? 'a bordo' : !st.duo ? '' : me ? (st.coop ? this.player : '') : st.coop ? this.mate ?? 'Jogador 2' : ELAS.has(m.kind) ? 'sozinha' : 'sozinho');
    const hp = m.dead || taken ? 0 : m.hp;
    q.hp(clamp((hp / top) * 100, 0, 100)); q.num(Math.ceil(Math.max(0, hp))); q.mana(Math.round(clamp(m.mana / 2, 0, 100))); q.low(hp > 0 && hp <= top * 0.25 ? '1' : '0');
    q.ult(known(4) ? Math.floor(m.uc) : 0); q.full(known(4) && ultReady(m) ? '1' : '0');
    MAGES[m.kind].abilities.forEach((a, k) => {
      const slot = q.slots[k]!, cd = m.cd[k] ?? 0;
      if (!known(k)) { slot.cd(0); slot.left(''); slot.cls('trancada'); return; }
      if (k === 4) { const ok = ultReady(m); slot.cd(ok ? 0 : 100 - Math.floor(m.uc)); slot.left(ok ? '' : `${Math.floor(m.uc)}%`); slot.cls(ok ? 'ready' : 'cooling'); return; }
      const again = k === swapSlot(m) && canSwap(s, i); slot.again(again ? '1' : '0');
      if (again) { slot.cd(0); slot.left('⇄'); slot.cls('ready'); return; }
      slot.cd(Math.round((cd / (secs(a.cooldown) * cooldownScale(s, k))) * 100)); slot.left(cd > 30 ? Math.ceil(cd / 30) : ''); slot.cls(cd > 0 ? 'cooling' : m.mana < a.mana ? 'poor' : 'ready');
    });
  }
}
