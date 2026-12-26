import { FOES, MAGES, MAGE_IDS, type MatchState, RELICS, SOUL_BOW, clamp, cooldownScale, dungeonOf, maxHp, secs, ultReady } from '@bm/sim';
import { sfx, ultSound } from '../audio/sfx.ts';
import type { Assets } from '../render/assets.ts';
import { CutIns } from './cutin.ts';
import { h } from './dom.ts';
import { relicIcon } from './relic-icon.ts';
import { abilityIcon, bust } from './portrait.ts';

function bind(apply: (v: string) => void): (v: string | number) => void { let old: string | null = null; return (v) => { const s = String(v); if (s !== old) { old = s; apply(s); } }; }

/** O que as almas dizem a cada relíquia: da dúvida ao reconhecimento. */
const SOULS = ['“Esse passo... nós conhecemos esse passo.”', '“É ele. O rei acordou.”', '“Majestade. Isto sempre foi seu.”', '“Leve, meu rei. E abra o portão por nós.”'];

/** O placar da história: um mago só, a vida do chefe no alto, relíquias e o que ainda falta lembrar. */
export class StoryHud {
  readonly el: HTMLElement;
  hushed = false;
  private readonly cutins: CutIns;
  private readonly say = h('div', { class: 'announce', 'aria-live': 'polite' });
  private readonly note = h('div', { class: 'note', role: 'status' });
  private readonly tip = h('div', { class: 'dica', role: 'status' });
  /** O que a alma mais próxima tem nas mãos. */
  private readonly gift = h('div', { class: 'oferta', role: 'status' });
  private readonly caps: HTMLElement[] = [];
  private readonly slots: { el: HTMLElement; cd: (v: string | number) => void; left: (v: string | number) => void; cls: (v: string) => void }[];
  private readonly set: Record<'hp' | 'num' | 'mana' | 'ult' | 'full' | 'low' | 'room' | 'frag' | 'relics' | 'soul' | 'boss' | 'bosshp' | 'half' | 'left', (v: string | number) => void>;

  constructor(assets: Assets, s: MatchState, name: string, labels: readonly (string | Node)[], onMenu: () => void) {
    this.cutins = new CutIns(assets);
    const { kind } = s.mages[0], fill = (): HTMLElement => h('i', { class: 'fill' }), hp = fill(), trail = h('i', { class: 'trail' }), mana = fill(), charge = fill(), num = h('b'), room = h('strong'), left = h('span'), frag = h('b'), relics = h('div', { class: 'reliquias' });
    const side = h('div', { class: 'side s0' }, bust(assets, kind), h('div', { class: 'meters' }, h('div', { class: 'who' }, h('strong', {}, name)), h('div', { class: 'bar hp' }, trail, hp, num), h('div', { class: 'bar mana' }, mana), h('div', { class: 'bar ult', role: 'img', 'aria-label': 'Carga da suprema' }, charge, h('b', {}, 'Suprema')), relics));
    side.style.setProperty('--c', MAGES[kind].magic);
    const bfill = fill(), btrail = h('i', { class: 'trail' }), bname = h('strong'), btitle = h('span'), boss = h('div', { class: 'chefe', hidden: true }, bname, h('div', { class: 'bar hp' }, btrail, bfill, h('i', { class: 'meio' })), btitle);
    this.slots = MAGES[kind].abilities.map((a, k) => {
      const cd = h('i', { class: 'cd' }), l = h('b'), cap = h('kbd', {}, labels[k]!); this.caps.push(cap);
      const el = h('div', { class: 'slot', title: `${a.name}: ${a.desc}` }, abilityIcon(assets, MAGE_IDS.indexOf(kind), k), cd, l, h('i', { class: 'cadeado', 'aria-label': 'Ainda não lembrada' }), cap);
      return { el, cd: bind((v) => { cd.style.height = `${v}%`; }), left: bind((v) => { l.textContent = v; }), cls: bind((v) => { for (const c of ['cooling', 'poor', 'trancada']) el.classList.toggle(c, c === v); }) };
    });
    const gift = this.gift;
    this.set = {
      soul: bind((v) => { const r = RELICS[v];  gift.className = `oferta ${v ? 'on' : ''} ${r?.rare ? 'rara' : ''}`; if (r) gift.replaceChildren(relicIcon(v), h('b', {}, r.name), h('span', {}, r.desc), h('em', {}, 'Fique ao lado da alma para aceitar')); else if (v) gift.replaceChildren(h('b', {}, SOULS[Number(v)] ?? ''), h('span', {}, 'As almas oferecem uma relíquia. Chegue perto para ver; você leva só uma.')); }),
      hp: bind((v) => { hp.style.width = trail.style.width = `${v}%`; }), num: bind((v) => { num.textContent = v; }), mana: bind((v) => { mana.style.width = `${v}%`; }), ult: bind((v) => { charge.style.width = `${v}%`; }),
      full: bind((v) => { side.classList.toggle('charged', v === '1'); if (v === '1') sfx('ready'); }), low: bind((v) => side.classList.toggle('low', v === '1')),
      room: bind((v) => { room.textContent = v; }), left: bind((v) => { left.textContent = v; }), frag: bind((v) => { frag.textContent = v; }),
      relics: bind((v) => relics.replaceChildren(...v.split(',').filter(Boolean).map((id) => relicIcon(id)))),
      boss: bind((v) => { boss.hidden = !v; const f = FOES[v]; if (f) { bname.textContent = f.name; btitle.textContent = f.title ?? ''; } }), bosshp: bind((v) => { bfill.style.width = btrail.style.width = `${v}%`; }), half: bind((v) => boss.classList.toggle('furia', v === '1')),
    };
    this.el = h('div', { class: 'hud historia' }, h('div', { class: 'top' }, side, h('div', { class: 'lugar' }, room, left, h('p', { class: 'frag', title: 'Fragmentos de alma' }, frag))), h('button', { class: 'gear', 'aria-label': 'Menu', onclick: onMenu }, h('i'), h('i')), this.cutins.el, boss, this.say, this.note, this.gift, this.tip, h('div', { class: 'abilities seat0' }, ...this.slots.map((x) => x.el)));
  }
  announce(text: string, cls = '', ms = 1200): void { const el = h('div', { class: cls }, text); this.say.replaceChildren(el); setTimeout(() => el.remove(), ms); }
  labels(_seat: 0 | 1, labels: readonly (string | Node)[]): void { this.caps.forEach((el, k) => el.replaceChildren(labels[k] ?? '')); }
  notice(text: string | null): void { this.note.textContent = text ?? ''; this.note.classList.toggle('on', !!text); }
  /** Uma dica curta, embaixo, perto dos botões. */
  hint(...what: (Node | string)[]): void { this.tip.replaceChildren(...what); this.tip.classList.toggle('on', what.length > 0); }
  glow(slot: number): void { const { el } = this.slots[slot]!; el.classList.remove('lembrada'); void el.offsetWidth; el.classList.add('lembrada'); }

  update(s: MatchState): void {
    const st = s.story!, m = s.mages[0], top = maxHp(s), def = dungeonOf(st), { set } = this;
    set.hp(clamp((m.hp / top) * 100, 0, 100)); set.num(Math.ceil(Math.max(0, m.hp))); set.mana(Math.round(clamp(m.mana / 2, 0, 100))); set.low(m.hp > 0 && m.hp <= top * 0.25 ? '1' : '0');
    const ult = st.known.includes(4); set.ult(ult ? Math.floor(m.uc) : 0); set.full(ult && ultReady(m) ? '1' : '0');
    if (st.at >= 0) { const r = def.rooms[st.at]!, n = s.sums.filter((x) => x.e).length; set.room(r.name); set.left(st.offer ? 'As almas esperam' : FOES[r.waves[0]?.[0]?.foe ?? '']?.boss ? '' : n ? `${n} de pé · onda ${st.wave} de ${r.waves.length}` : r.altars && st.wave >= r.waves.length ? 'Acenda os altares' : ''); } else { set.room(def.name); set.left(''); }
    const near = st.offer?.filter((o) => o.v >= 0 && Math.hypot(o.x - m.x, o.y - m.y) < 64).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
    set.soul(near?.id ?? (st.offer && st.offer[0]!.v >= -SOUL_BOW ? Math.min(st.given.length, SOULS.length) - 1 : '')); this.el.classList.toggle('ofertando', !!st.offer);
    set.frag(st.frag); set.relics(st.relics.join(','));
    const boss = s.sums.find((x) => x.e && FOES[x.s]!.boss); set.boss(boss?.s ?? ''); if (boss?.e) { set.bosshp(clamp((boss.hp / FOES[boss.s]!.hp) * 100, 0, 100)); set.half(boss.e.phase > 1 ? '1' : '0'); }
    for (const kind of this.cutins.update(s)) ultSound(kind);
    MAGES[m.kind].abilities.forEach((a, k) => {
      const slot = this.slots[k]!, cd = m.cd[k] ?? 0;
      if (!st.known.includes(k)) { slot.cd(0); slot.left(''); slot.cls('trancada'); return; }
      if (k === 4) { const ok = ultReady(m); slot.cd(ok ? 0 : 100 - Math.floor(m.uc)); slot.left(ok ? '' : `${Math.floor(m.uc)}%`); slot.cls(ok ? 'ready' : 'cooling'); return; }
      slot.cd(Math.round((cd / (secs(a.cooldown) * cooldownScale(s))) * 100)); slot.left(cd > 30 ? Math.ceil(cd / 30) : ''); slot.cls(cd > 0 ? 'cooling' : m.mana < a.mana ? 'poor' : 'ready');
    });
  }
}
