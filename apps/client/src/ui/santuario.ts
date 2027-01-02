import { CHAPTERS, MAGES, clamp } from '@bm/sim';
import { sfx } from '../audio/sfx.ts';
import type { UiAct } from '../input/pads.ts';
import { type Assets, PROPS, blit } from '../render/assets.ts';
import { Camera } from '../render/camera.ts';
import { type Facing, facing } from '../render/facing.ts';
import { Lighting } from '../render/lighting.ts';
import { drawMage, loopFrame } from '../render/mage-view.ts';
import { calm } from '../settings.ts';
import { type Progress, buyBoon, shelfOpen, shelfThere } from '../story/progress.ts';
import { BOOK, BOOK_IDS, CASE, CASES, type Case, DESK_X, DOOR_X, HALL, TALES_COLOR, TORCHES } from '../story/santuario-plan.ts';
import { ease, rnd, span } from './cine.ts';
import { h } from './dom.ts';
import { KEEPERS, booksOf, satchel } from './estante.ts';
import type { Ticking } from './menus.ts';
import { voiceColor, voiceMark } from './voices.ts';

export interface HallHost {
  readonly assets: Assets; get(): Progress; save(p: Partial<Progress>): void;
  /** Para onde a pessoa empurra. */ stroll(): [number, number];
  /** O botão de confirmar no aparelho em uso. */ okLabel(): string | Node;
  read(shelf: number): void; leave(): void;
}
/** Folhas que precisam ter chegado antes de a sala abrir. */
export const HALL_SHEETS = ['santuario', 'estantes', 'livros'] as const;
const SPEED = 168, NEAR = 56, REACH_Y = 304, STEP = 0.3, OPENING = 1.5, CELL_W = CASE.w + 24, CELL_H = CASE.h + 28, FOOT = HALL.wall + 8;
type G = CanvasRenderingContext2D;
type Spot = { k: 'porta'; x: number } | { k: 'estante'; x: number; shelf: number };
const SPOTS: readonly Spot[] = [{ k: 'porta', x: DOOR_X }, { k: 'estante', x: DESK_X, shelf: 0 }, ...CASES.map((c) => ({ k: 'estante' as const, x: c.x, shelf: c.shelf }))];
const hue = (c: Case): string => (c.mage === 'tales' ? TALES_COLOR : MAGES[c.mage].color);
const seenKey = (shelf: number): string => `estante:${shelf}`;
interface Bit { x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; c: string }

/** A biblioteca por dentro: o Necromante entra pela porta e anda até as estantes. Os magos já salvos cuidam das deles. */
export class Santuario implements Ticking {
  readonly el: HTMLElement;
  /** Uma estante está aberta por cima: ninguém anda. */
  reading = false;
  private readonly host: HallHost;
  private readonly canvas = h('canvas', { 'aria-hidden': 'true' });
  private readonly g: G = this.canvas.getContext('2d')!;
  private readonly cam = new Camera(); private readonly light = new Lighting();
  private readonly prompt = h('div', { class: 'convite', role: 'status', onclick: () => { this.act('ok'); } });
  private readonly purse = h('div', { class: 'bolsa' });
  private readonly me = { x: DOOR_X, y: HALL.wall + 6, moving: false, gait: 0 };
  private look: Facing = facing(256);
  private goal: { x: number; y: number; spot: Spot | null } | null = null;
  private t = 0; private stepAt = 0; private jolt = 0; private refused = 0; private leaving = 0; private shown = '';
  /** Estantes se abrindo agora: há quantos segundos. */
  private readonly opening = new Map<number, number>();
  private bits: Bit[] = [];

  constructor(host: HallHost, /** Volta de uma visita à estante? Senão, entra pela porta. */ at?: number) {
    this.host = host;
    if (at !== undefined) { this.me.x = at; this.me.y = 260; this.t = 1; } else this.goal = { x: DOOR_X + 72, y: 268, spot: null };
    this.el = h('section', { class: 'screen sala' }, this.canvas,
      h('button', { class: 'link back', 'data-back': '', 'data-testid': 'hall-back', onclick: () => { this.leave(); } }, '‹ Voltar ao mapa'),
      h('h1', {}, 'Santuário'), this.purse, this.prompt);
    this.canvas.addEventListener('pointerdown', (e) => { this.point(e); }); this.refresh();
  }
  /** Fragmentos e livros mudaram. */
  refresh(): void { const p = this.host.get(); this.purse.replaceChildren(h('em', { class: 'frag', 'data-testid': 'frag' }, String(p.frag)), satchel(p)); this.shown = ''; }
  /** Onde o Necromante está, para os testes. */
  get at(): { x: number; y: number } { return { x: this.me.x, y: this.me.y }; }

  act(a: UiAct): void {
    if (this.reading || this.leaving) return;
    if (a === 'back') { this.leave(); return; }
    if ((a !== 'ok' && a !== 'start') || this.t < 1) return; // o toque que abriu a porta não o manda de volta
    const s = this.near(); if (s) this.use(s);
  }
  private leave(): void { if (this.leaving) return; sfx('gate'); this.leaving = 0.001; if (calm()) this.host.leave(); }
  private use(s: Spot): void {
    this.goal = null;
    if (s.k === 'porta') { this.leave(); return; }
    if (this.opening.has(s.shelf)) return;
    if (!shelfOpen(this.host.get(), s.shelf)) { sfx('chain'); this.refused = 0.5; return; }
    sfx('ui'); this.host.read(s.shelf);
  }
  /** Clique ou toque: anda até ali; numa estante ou na porta, vai e abre. */
  private point(e: PointerEvent): void {
    if (this.reading || this.leaving) return;
    const box = this.canvas.getBoundingClientRect(), x = ((e.clientX - box.left) / box.width) * this.cam.w + this.cam.x, y = ((e.clientY - box.top) / box.height) * this.cam.h + this.cam.y;
    const spot = y < HALL.wall + 26 ? this.spots().find((s) => Math.abs(s.x - x) < 62) ?? null : null;
    this.goal = spot ? { x: spot.x, y: 250, spot } : { x: clamp(x, HALL.left, HALL.right), y: clamp(y, HALL.top, HALL.bottom), spot: null };
  }
  /** O que dá para abrir: a estante do Tales só existe depois do final. */
  private spots(): readonly Spot[] { const p = this.host.get(); return SPOTS.filter((s) => s.k === 'porta' || shelfThere(p, s.shelf)); }
  private near(): Spot | null { const { x, y } = this.me; if (y > REACH_Y) return null; const s = this.spots().reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)); return Math.abs(s.x - x) < NEAR ? s : null; }

  tick(dt: number): void {
    this.t += dt; this.jolt = Math.max(0, this.jolt - dt * 2); this.refused = Math.max(0, this.refused - dt);
    if (this.leaving && (this.leaving += dt) > 0.5) { this.leaving = -1; this.host.leave(); return; }
    if (this.leaving < 0) return;
    if (!this.reading && !this.leaving) this.walk(dt); else this.me.moving = false;
    this.unlock(dt); this.say();
    for (const b of this.bits) { b.t += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; } this.bits = this.bits.filter((b) => b.t < b.life);
    this.paint(dt);
  }
  private walk(dt: number): void {
    const { me } = this; let [dx, dy] = this.host.stroll(), speed = SPEED;
    if (dx || dy) this.goal = null;
    else if (this.goal) {
      const gx = this.goal.x - me.x, gy = this.goal.y - me.y, d = Math.hypot(gx, gy);
      if (d <= SPEED * dt) { const { spot } = this.goal; me.x = this.goal.x; me.y = this.goal.y; this.goal = null; if (spot) { this.look = facing(768, this.look); this.use(spot); } } else { dx = gx / d; dy = gy / d; speed = this.t < 0.9 ? 90 : SPEED; }
    }
    me.moving = Math.hypot(dx, dy) > 0.05; if (!me.moving) return;
    const entering = this.goal !== null && me.y < HALL.top;
    me.x = clamp(me.x + dx * speed * dt, HALL.left, HALL.right); me.y = clamp(me.y + dy * speed * 0.8 * dt, entering ? HALL.wall : HALL.top, HALL.bottom);
    this.look = facing((((Math.atan2(dy, dx) / (Math.PI * 2)) * 1024) + 1024) % 1024, this.look);
    if ((this.stepAt -= dt) <= 0) { this.stepAt = STEP; sfx('leaves', clamp((me.x - this.cam.x) / this.cam.w * 2 - 1, -1, 1) * 0.4); }
  }
  /** Estante nova solta as correntes quando o Necromante chega perto pela primeira vez. */
  private unlock(dt: number): void {
    const p = this.host.get();
    for (const c of CASES) {
      if (!shelfOpen(p, c.shelf) || p.seen.includes(seenKey(c.shelf)) || Math.abs(c.x - this.me.x) > 104) continue;
      this.host.save({ seen: [...p.seen, seenKey(c.shelf)] }); this.opening.set(c.shelf, 0); sfx('chain'); return;
    }
    for (const [shelf, was] of this.opening) {
      const t = was + dt; this.opening.set(shelf, t);
      if (was < 0.45 && t >= 0.45) { const c = CASES[shelf - 1]!; sfx('boom'); sfx('memory'); this.jolt = calm() ? 0 : 1; for (let i = 0; i < 46; i++) { const a = rnd(i + shelf * 50) * Math.PI * 2, v = 40 + rnd(i * 3) * 130; this.bits.push({ x: c.x, y: FOOT - 80, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: 150, t: 0, life: 0.7 + rnd(i * 7) * 0.8, c: i % 3 ? hue(c) : '#fff4cf' }); } }
      if (t > OPENING) this.opening.delete(shelf);
    }
  }
  private say(): void {
    const by = this.reading || this.leaving ? null : this.near(), s = by?.k === 'estante' && this.opening.has(by.shelf) ? null : by, open = s?.k === 'estante' && shelfOpen(this.host.get(), s.shelf), key = s ? `${s.k}${s.x}${open}` : '-';
    if (key === this.shown) return; this.shown = key; this.prompt.classList.toggle('on', !!s); if (!s) return;
    const ok = h('kbd', {}, this.host.okLabel());
    if (s.k === 'porta') { this.prompt.replaceChildren(h('p', { class: 'faz' }, ok, ' Voltar ao mapa')); return; }
    const k = KEEPERS[s.shelf]!;
    if (!open) { const c = CHAPTERS[s.shelf - 1]; this.prompt.replaceChildren(h('p', { class: 'recado' }, k.title), h('p', { class: 'faz' }, `Trancada até você vencer o capítulo ${s.shelf}, ${c?.name ?? ''}.`)); return; }
    const said = h('p', { class: `recado ${k.who ? 'dita' : ''}` }, k.who ? voiceMark(k.who) : null, k.line); if (k.who) said.style.setProperty('--voz', voiceColor(k.who));
    this.prompt.replaceChildren(said, h('p', { class: 'faz' }, ok, ` Abrir: ${k.title}`));
  }
  /** O aparelho em uso mudou: o botão do convite também. */
  relabel(): void { this.shown = ''; }

  // ---- desenho
  private fit(): void {
    const dpr = Math.min(3, devicePixelRatio || 1), pw = innerWidth * dpr, ph = innerHeight * dpr;
    let k = Math.max(1, Math.round(Math.min(ph / 380, pw / 200))); while (ph / k > HALL.h) k++;
    const w = Math.ceil(pw / k), hh = Math.ceil(ph / k);
    if (this.canvas.width !== w || this.canvas.height !== hh) { this.canvas.width = w; this.canvas.height = hh; }
    this.cam.w = w; this.cam.h = hh;
  }
  private paint(dt: number): void {
    this.fit(); const { g, cam, me, t } = this, { assets } = this.host, room = assets.extra('santuario'), sheet = assets.extra('estantes'); if (!room || !sheet) return;
    const still = calm(), gx = clamp(me.x - cam.w / 2, 0, Math.max(0, HALL.w - cam.w)) + (cam.w > HALL.w ? (HALL.w - cam.w) / 2 : 0), gy = clamp(me.y - cam.h * 0.7, 0, HALL.h - cam.h), k = this.t <= dt * 1.5 || this.t === 1 + dt ? 1 : 1 - Math.exp(-dt * 7);
    cam.x += (gx - cam.x) * k; cam.y += (gy - cam.y) * k; cam.shakeX = still ? 0 : Math.round(Math.sin(t * 71) * this.jolt ** 2 * 4); cam.shakeY = still ? 0 : Math.round(Math.cos(t * 83) * this.jolt ** 2 * 4);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false; g.fillStyle = '#040309'; g.fillRect(0, 0, cam.w, cam.h);
    g.save(); g.translate(-cam.ox, -cam.oy); g.drawImage(room, 0, 0);
    const p = this.host.get(); this.door(g);
    for (const c of CASES) if (shelfThere(p, c.shelf) && cam.sees(c.x, FOOT - 80, 90)) this.shelf(g, sheet, c, p);
    TORCHES.forEach((x, i) => { this.torch(g, x, i); });
    this.actors(g, p); this.motes(g);
    g.restore();
    this.light.apply(g, cam, '#a79ad2'); this.glow(g); this.iris(g);
  }
  /** As folhas da porta se abrem para ele entrar e para sair. */
  private door(g: G): void {
    const k = this.leaving ? ease(span(this.leaving, 0, 0.35)) : 1 - ease(span(this.t, 0.55, 1.1)); if (k <= 0) return;
    g.save(); g.beginPath(); g.arc(DOOR_X, 110, 31, Math.PI, 0); g.rect(DOOR_X - 31, 110, 62, HALL.wall - 110); g.clip();
    g.globalAlpha = k; g.fillStyle = '#8fb8ff'; g.fillRect(DOOR_X - 30 * k, 78, 60 * k, HALL.wall - 78); g.fillStyle = '#eaf4ff'; g.fillRect(DOOR_X - 16 * k, 84, 32 * k, HALL.wall - 84); g.restore();
    this.light.add(DOOR_X, 200, 130, '#9cc4ff', k);
  }
  private shelf(g: G, sheet: HTMLImageElement, c: Case, p: Progress): void {
    const i = c.shelf - 1, open = shelfOpen(p, c.shelf), fresh = open && !p.seen.includes(seenKey(c.shelf)), t = this.opening.get(c.shelf), x = c.x - CELL_W / 2, y = FOOT - (CASE.h + 18), color = hue(c);
    const lit = open && !fresh ? (t === undefined ? 1 : ease(span(t, 0.4, 1))) : 0;
    if (lit < 1) g.drawImage(sheet, i * CELL_W, CELL_H, CELL_W, CELL_H, x, y, CELL_W, CELL_H);
    if (lit > 0) { g.globalAlpha = lit; g.drawImage(sheet, i * CELL_W, 0, CELL_W, CELL_H, x, y, CELL_W, CELL_H); g.globalAlpha = 1; this.light.add(c.x, FOOT - 84, 104, color, 0.5 * lit); this.life(g, c); }
    const here = this.near(), rattle = (t !== undefined && t < 0.45) || (this.refused > 0 && here?.k === 'estante' && here.shelf === c.shelf) ? Math.round(Math.sin(this.t * 60) * 2) : 0, links = (dx: number, dy: number): void => { g.drawImage(sheet, CASES.length * CELL_W, 0, CELL_W, CELL_H, x + dx, y + dy, CELL_W, CELL_H); };
    if (!open || fresh || (t !== undefined && t < 0.45)) links(calm() ? 0 : rattle, 0);
    else if (t !== undefined) { // cada pedaço de corrente cai para o seu lado
      const f = t - 0.45, hw = CELL_W / 2, hh = CELL_H / 2; g.globalAlpha = 1 - span(f, 0.5, 1);
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) g.drawImage(sheet, CASES.length * CELL_W + a * hw, b * hh, hw, hh, x + a * hw + (a ? 1 : -1) * f * 46, y + b * hh + f * f * 210 - f * 26, hw, hh);
      g.globalAlpha = 1; this.light.add(c.x, FOOT - 84, 190, color, 1 - span(f, 0, 0.9));
    }
    if (lit === 1 && t === undefined && booksOf(c.shelf).some((b) => buyBoon(p, b.id))) this.beckon(g, c.x, FOOT - CASE.h - 22);
  }
  /** Um losango de alma sobre a estante que tem algo ao alcance do bolso. */
  private beckon(g: G, x: number, y: number): void {
    const b = calm() ? 0 : Math.round(Math.sin(this.t * 3 + x) * 2), Y = Math.max(y, this.cam.y + 40) + b;
    for (const [r, c] of [[7, '#1b3f78'], [6, '#6fb7ff'], [3, '#ffffff']] as const) { g.fillStyle = c; for (let j = -r; j <= r; j++) { const w = r - Math.abs(j); g.fillRect(x - w, Y + j, w * 2 + 1, 1); } }
    this.light.add(x, Y, 34, '#6fb7ff', 0.8);
  }
  /** Cada estante tem o seu jeito de estar viva. */
  private life(g: G, c: Case): void {
    if (calm()) return; const { t } = this, y0 = FOOT, dot = (x: number, y: number, s: number, col: string, a: number): void => { g.globalAlpha = a; g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), s, s); };
    if (c.mage === 'necromante') for (let i = 0; i < 6; i++) { const k = (t * 0.22 + rnd(i)) % 1; dot(c.x + (rnd(i * 5) - 0.5) * 100 + Math.sin(t * 2 + i) * 5, y0 - 10 - k * 170, 2, i % 2 ? '#ff5a6e' : '#a78bff', Math.sin(k * Math.PI) * 0.8); }
    if (c.mage === 'roberson') for (let i = 0; i < 5; i++) { const k = (t * 0.16 + rnd(i * 3)) % 1; dot(c.x + (rnd(i * 7) - 0.5) * 104 + Math.sin(t * 1.6 + i * 2) * 9, y0 - 158 + k * 165, 2, i % 2 ? '#a4d878' : '#f2a8d0', Math.min(1, (1 - k) * 4)); }
    if (c.mage === 'ignara') { for (let i = 0; i < 12; i++) { const k = (t * 0.6 + rnd(i * 9)) % 1; dot(c.x + (rnd(i * 4) - 0.5) * 34 + Math.sin(t * 3 + i) * 6 * k, y0 - 164 - k * 42, 2, k < 0.4 ? '#ffe08c' : '#ff8a2a', 1 - k); } this.light.add(c.x, y0 - 172, 74 + Math.sin(t * 9) * 4, '#ff9a3d', 0.9); }
    if (c.mage === 'tales') for (let i = 0; i < 5; i++) { const k = (t * 0.18 + rnd(i * 13)) % 1; dot(c.x + (rnd(i * 8) - 0.5) * 100 + Math.sin(t * 2 + i * 3) * 6, y0 - 140 + k * 146, 2, i % 2 ? '#7fae5a' : '#b8d890', Math.min(1, (1 - k) * 4)); } // o que a tesoura deixou cair
    if (c.mage === 'nivea') for (let i = 0; i < 10; i++) { const k = (t * 0.14 + rnd(i * 11)) % 1; dot(c.x + (rnd(i * 6) - 0.5) * 116 + Math.sin(t + i) * 6, y0 - 150 + k * 156, i % 3 ? 1 : 2, '#ffffff', Math.min(1, (1 - k) * 3)); }
    if (c.mage === 'voltaire' && (t * 1.3) % 1 < 0.34) { const beat = Math.floor(t * 1.3), frame = Math.floor(t * 22); g.globalAlpha = 1; for (const [w, col] of [[3, '#6a7dff'], [1, '#ffffff']] as const) { g.fillStyle = col; for (let x = -34; x <= 34; x += 2) { const e = 1 - Math.abs(x) / 36; const y = y0 - 172 - 10 * e + (rnd(frame * 31 + x) - 0.5) * 12 * e; g.fillRect(Math.round(c.x + x), Math.round(y), 2, w); } } this.light.add(c.x, y0 - 176, 90, beat % 2 ? '#b9c4ff' : '#ffe27a', 1); }
    g.globalAlpha = 1;
  }
  private torch(g: G, x: number, i: number): void {
    const f = calm() ? 0 : Math.floor(this.t * 9 + i * 3), y = 104; g.fillStyle = '#07060d'; g.fillRect(x - 5, y, 11, 5); g.fillStyle = '#8a6320'; g.fillRect(x - 4, y + 1, 9, 2); g.fillRect(x - 1, y + 3, 3, 14);
    for (const [w, hh, c] of [[4, 13, '#b3261a'], [3, 10, '#ff8a2a'], [2, 6, '#ffe08c']] as const) for (let j = 0; j < hh; j++) { const q = Math.max(0, Math.round(w * (1 - j / hh) ** 0.6 - rnd(f * 7 + j) * 0.8)); g.fillStyle = c; g.fillRect(x - q + Math.round(Math.sin(f * 0.9 + j * 0.5) * (j / hh) * 1.6), y - 1 - j, q * 2 + 1, 1); }
    this.light.add(x, y - 4, 96 + (calm() ? 0 : Math.sin(this.t * 11 + i * 2) * 4), '#ffb45e', 0.85);
  }
  private actors(g: G, p: Progress): void {
    const { me, t } = this, { assets } = this.host, list: { y: number; draw: () => void }[] = [];
    const shadow = (x: number, y: number, r = 15): void => { g.globalAlpha = 0.42; g.fillStyle = '#04030a'; g.beginPath(); g.ellipse(x, y, r, 5, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; };
    for (const c of CASES) {
      if (!shelfOpen(p, c.shelf) || !p.seen.includes(seenKey(c.shelf)) || (this.opening.get(c.shelf) ?? 1) < 0.5 || !this.cam.sees(c.x, 240, 90)) continue;
      if (c.mage === 'tales') continue; // em terra ele não fica: está na barca, remando
      const { mage } = c, x = c.x + 47, y = HALL.wall + 26, dx = me.x - x, dy = me.y - y, close = Math.hypot(dx, dy) < 130;
      if (c.shelf === 1) list.push({ y, draw: () => { shadow(x, y, 11); const bow = Math.hypot(dx, dy) < 84 ? 3 : close ? 1 : 0; blit(g, assets.props, PROPS['alma_dama']!, bow * 4 + (calm() ? 0 : Math.floor(t * 5) % 4), x, y); this.light.add(x, y - 24, 56, '#6fb7ff', 0.7); } });
      else { const f = facing(close ? (((Math.atan2(dy, dx) / (Math.PI * 2)) * 1024) + 1024) % 1024 : 256); list.push({ y, draw: () => { shadow(x, y); drawMage(g, assets, mage, { anim: 'idle', frame: calm() ? 0 : loopFrame('idle', t + c.shelf * 0.4), ...f }, x, y); } }); }
    }
    const fade = Math.min(span(this.t, 0.1, 0.5), this.leaving ? 1 - span(this.leaving, 0.1, 0.45) : 1);
    list.push({ y: me.y, draw: () => { g.globalAlpha = fade; if (fade === 1) shadow(me.x, me.y); this.books(g, p, false); drawMage(g, assets, 'necromante', { anim: me.moving ? 'walk' : 'idle', frame: calm() && !me.moving ? 0 : loopFrame(me.moving ? 'walk' : 'idle', t), ...this.look }, me.x, me.y, fade); this.books(g, p, true); g.globalAlpha = 1; } });
    for (const a of list.sort((a, b) => a.y - b.y)) a.draw();
    this.light.add(me.x, me.y - 26, 84, '#d8ccff', 0.7); this.light.add(DESK_X + 34, HALL.wall - 42, 60, '#ffd08a', 0.9); this.light.add(DESK_X, 70, 120, '#8fa8ff', 0.8); this.light.add(DESK_X, 262, 100, '#8f9cff', 0.5);
  }
  /** Os livros que ele leva giram em volta dele. */
  private books(g: G, p: Progress, front: boolean): void {
    const img = this.host.assets.extra('livros'); if (!img) return;
    p.carry.forEach((id, i) => {
      const a = (calm() ? 0 : this.t * 0.9) + (i / p.carry.length) * Math.PI * 2; if ((Math.sin(a) > 0) !== front) return;
      const at = (BOOK_IDS as readonly string[]).indexOf(id), w = BOOK.w / 2, hh = BOOK.h / 2; g.drawImage(img, at * BOOK.w, 0, BOOK.w, BOOK.h, Math.round(this.me.x + Math.cos(a) * 34 - w / 2), Math.round(this.me.y - 42 + Math.sin(a) * 9 + Math.sin(this.t * 2 + i) * 2 - hh / 2), w, hh);
    });
  }
  private motes(g: G): void {
    for (const b of this.bits) { g.globalAlpha = 1 - b.t / b.life; g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y), 2, 2); }
    if (!calm()) for (let i = 0; i < 46; i++) { const x = (rnd(i) * HALL.w + this.t * (3 + rnd(i * 2) * 6)) % HALL.w, y = 40 + ((rnd(i * 3) * 320 + Math.sin(this.t * 0.5 + i) * 10) % 330); g.globalAlpha = 0.16 + 0.3 * (0.5 + 0.5 * Math.sin(this.t * 1.3 + i)); g.fillStyle = '#e8dcff'; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
    g.globalAlpha = 1;
  }
  /** O luar que desce da rosácea até a mesa. */
  private glow(g: G): void {
    const X = DESK_X - this.cam.ox, Y = -this.cam.oy; if (X < -160 || X > this.cam.w + 160) return;
    g.save(); g.globalCompositeOperation = 'lighter'; for (const [w, a] of [[1, 0.05], [0.62, 0.05]] as const) { g.globalAlpha = a + (calm() ? 0 : Math.sin(this.t * 0.8) * 0.01); g.fillStyle = '#9fb4ff'; g.beginPath(); g.moveTo(X - 40 * w, Y + 62); g.lineTo(X + 40 * w, Y + 62); g.lineTo(X + 118 * w + 20, Y + 330); g.lineTo(X - 78 * w + 20, Y + 330); g.fill(); } g.restore();
  }
  /** A tela se abre a partir dele, e se fecha nele ao sair. */
  private iris(g: G): void {
    const { cam, me } = this, k = this.leaving ? 1 - span(this.leaving, 0.12, 0.48) : span(this.t, 0, 0.75); if (k >= 1) return;
    g.fillStyle = '#040309'; g.beginPath(); g.rect(0, 0, cam.w, cam.h); g.arc(me.x - cam.ox, me.y - 30 - cam.oy, Math.max(0, ease(k)) * Math.hypot(cam.w, cam.h), 0, Math.PI * 2, true); g.fill();
  }
}
