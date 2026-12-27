import { MAGES, MAGE_IDS, type MatchState, SUDDEN_DEATH, TICK_RATE, canSwap, clamp, secs, swapSlot, ultReady } from '@bm/sim';
import { sfx, ultSound } from '../audio/sfx.ts';
import type { Assets } from '../render/assets.ts';
import { h } from './dom.ts';
import { CutIns } from './cutin.ts';
import { abilityIcon, bust } from './portrait.ts';

/** Só mexe no DOM quando o valor muda. */
function bind(apply: (v: string) => void): (v: string | number) => void {
  let old: string | null = null;
  return (v) => { const s = String(v); if (s !== old) { old = s; apply(s); } };
}
interface Side { ult: (v: number) => void; full: (v: string) => void; hp: (v: number) => void; mana: (v: number) => void; pips: (v: number) => void; low: (v: string) => void }
interface Slot { el: HTMLElement; cd: (v: string | number) => void; left: (v: string | number) => void; cls: (v: string) => void; /** A habilidade espera um segundo aperto. */ again: (v: string) => void }

export class Hud {
  readonly el: HTMLElement;
  private readonly sides: Side[] = [];
  private readonly bars: { seat: 0 | 1; slots: Slot[] }[] = [];
  private readonly keys: Partial<Record<0 | 1, HTMLElement[]>> = {};
  private readonly clock: (v: string | number) => void;
  private readonly say = h('div', { class: 'announce', 'aria-live': 'polite' });
  private readonly note = h('div', { class: 'note', role: 'status' });
  /** A entrada "VS" cobre o começo da contagem. */
  hushed = false;
  private readonly cutins: CutIns;
  private lastCount = 0; private sudden = false;

  constructor(assets: Assets, s: MatchState, names: [string, string], keys: { seat: 0 | 1; labels: readonly (string | Node)[] }[], onMenu: () => void) {
    this.cutins = new CutIns(assets);
    const side = (i: 0 | 1): HTMLElement => {
      const hp = h('i', { class: 'fill' }), trail = h('i', { class: 'trail' }), mana = h('i', { class: 'fill' }), num = h('b'), charge = h('i', { class: 'fill' }), pips = [h('i'), h('i')];
      const box = h('div', { class: `side s${i}` }, bust(assets, s.mages[i].kind), h('div', { class: 'meters' }, h('div', { class: 'who' }, h('strong', {}, names[i]), h('span', { class: 'pips' }, ...pips)), h('div', { class: 'bar hp' }, trail, hp, num), h('div', { class: 'bar mana' }, mana), h('div', { class: 'bar ult', role: 'img', 'aria-label': 'Carga da suprema' }, charge, h('b', {}, 'Suprema'))));
      box.style.setProperty('--c', MAGES[s.mages[i].kind].magic);
      const setHp = bind((v) => { hp.style.width = trail.style.width = `${v}%`; num.textContent = String(Math.ceil(Number(v))); });
      const full = bind((v) => { box.classList.toggle('charged', v === '1'); if (v === '1') sfx(keys.some((k) => k.seat === i) ? 'ready' : 'omen'); });
      this.sides.push({ ult: bind((v) => { charge.style.width = `${v}%`; }), full, hp: setHp, mana: bind((v) => { mana.style.width = `${v}%`; }), pips: bind((v) => pips.forEach((p, k) => p.classList.toggle('on', k < Number(v)))), low: bind((v) => box.classList.toggle('low', v === '1')) });
      return box;
    };
    const time = h('div', { class: 'clock' });
    this.clock = bind((v) => { time.textContent = v; time.classList.toggle('hot', v === '!!'); });
    const rows = keys.map(({ seat, labels }) => {
      const caps: HTMLElement[] = []; this.keys[seat] = caps;
      const kind = s.mages[seat].kind, slots = MAGES[kind].abilities.map((a, k): Slot => {
        const cd = h('i', { class: 'cd' }), left = h('b'), cap = h('kbd', {}, labels[k]!); caps.push(cap);
        const el = h('div', { class: 'slot', title: `${a.name}: ${a.desc}` }, abilityIcon(assets, MAGE_IDS.indexOf(kind), k), cd, left, cap);
        return { el, again: bind((v) => el.classList.toggle('again', v === '1')), cd: bind((v) => { cd.style.height = `${v}%`; }), left: bind((v) => { left.textContent = v; }), cls: bind((v) => { if (v === 'ready' && el.className.includes('cooling') && k > 0) { el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 300); } el.classList.toggle('cooling', v === 'cooling'); el.classList.toggle('poor', v === 'poor'); }) };
      });
      this.bars.push({ seat, slots });
      return h('div', { class: `abilities seat${seat}` }, ...slots.map((x) => x.el));
    });
    this.el = h('div', { class: `hud ${keys.length > 1 ? 'duo' : ''}` }, h('div', { class: 'top' }, side(0), time, side(1)), h('button', { class: 'gear', 'aria-label': 'Menu', onclick: onMenu }, h('i'), h('i')), this.cutins.el, this.say, this.note, ...rows);
  }

  announce(text: string, cls = '', ms = 1200): void {
    const el = h('div', { class: cls }, text);
    this.say.replaceChildren(el);
    setTimeout(() => el.remove(), ms);
  }
  /** O jogador trocou de aparelho: as teclas embaixo das habilidades acompanham. */
  labels(seat: 0 | 1, labels: readonly (string | Node)[]): void { this.keys[seat]?.forEach((el, k) => el.replaceChildren(labels[k] ?? '')); }
  notice(text: string | null): void { this.note.textContent = text ?? ''; this.note.classList.toggle('on', !!text); }

  update(s: MatchState): void {
    s.mages.forEach((m, i) => { const u = this.sides[i]!; u.hp(clamp(m.hp, 0, 100)); u.mana(Math.round(clamp(m.mana / 2, 0, 100))); u.ult(Math.floor(m.uc)); u.full(ultReady(m) ? '1' : '0'); u.pips(s.score[i as 0 | 1]); u.low(m.hp > 0 && m.hp <= 25 ? '1' : '0'); });
    for (const kind of this.cutins.update(s)) ultSound(kind);
    const left = Math.ceil((SUDDEN_DEATH - s.ft) / TICK_RATE);
    this.clock(left > 0 ? left : '!!');
    if (left <= 0 && !this.sudden && s.phase === 'fight') { this.sudden = true; this.announce('Morte súbita', 'bad', 1800); sfx('bell'); }
    if (left > 0) this.sudden = false;
    for (const { seat, slots } of this.bars) {
      const m = s.mages[seat];
      MAGES[m.kind].abilities.forEach((a, k) => {
        const cd = m.cd[k] ?? 0, slot = slots[k]!;
        if (k === 4) { const ok = ultReady(m); slot.cd(ok ? 0 : 100 - Math.floor(m.uc)); slot.left(ok ? '' : m.us ? '×' : `${Math.floor(m.uc)}%`); slot.cls(ok ? 'ready' : 'cooling'); return; }
        const again = k === swapSlot(m) && canSwap(s, seat); slot.again(again ? '1' : '0');
        if (again) { slot.cd(0); slot.left('⇄'); slot.cls('ready'); return; }
        slot.cd(Math.round((cd / secs(a.cooldown)) * 100)); slot.left(cd > 30 ? Math.ceil(cd / 30) : ''); slot.cls(cd > 0 ? 'cooling' : m.mana < a.mana ? 'poor' : 'ready');
      });
    }
    if (s.phase === 'countdown') {
      const n = Math.ceil(s.pt / TICK_RATE);
      if (n !== this.lastCount && n > 0 && n <= 3) { this.lastCount = n; if (this.hushed) return; if (n === 3) this.announce(`Rodada ${s.round}`, '', 950); else this.announce(String(n), 'count', 950); sfx('count'); }
    } else this.lastCount = 0;
  }
}
