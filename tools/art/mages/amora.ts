import { type Dir, type Img, type Pose, along, arm, aura, bell, cap, cheek, dress, face, fringe, heart, hex, legs, part, ramp, rig, shaft } from './kit.ts';

const DRESS = ramp('#a02c62', '#dd5a90', '#ff94b8', '#ffd0de');
const CREAM = ramp('#c88fb0', '#f6d6e4', '#fff6f8', '#ffffff');
const SKIN = ramp('#a06a72', '#efb9ae', '#ffe6da', '#ffffff');
const HAIR = ramp('#a83c78', '#ee7cae', '#ffb3cf', '#fff0f4');
const GOLD = ramp('#8a5a20', '#d69c3a', '#ffd66a', '#fff6c0');
const LOVE = ramp('#c01f55', '#ff4f82', '#ffb0c8', '#ffffff');
const EDGE = hex('#5a1840'), ROSE = hex('#ff86b0');

export function drawAmora(dst: Img, dir: Dir, p: Pose): void {
  const r = rig(dir, p), { side, back, headX, headY, hx, hy, fx, fy, k } = r, drag = p.sway * 1.3 - (side ? p.lean * 0.8 : 0);
  const wand = (): void => {
    if (p.bare) return;
    let tip = { x: 0, y: 0, ang: 0 };
    part(dst, (l) => { tip = shaft(l, hx, hy, r.ang, (13) * r.len, Math.min(r.butt, Math.max(3, Math.min(11, -hy))), GOLD); });
    const [cx, cy] = along(tip, 0, 6);
    aura(dst, cx, cy, 13, ROSE, 0.25 + p.glow * 0.75);
    part(dst, (l) => { for (const s of [-1, 1]) for (const [d, y] of [[8, 2], [7, -1]] as const) l.lock(cx, cy, cx + s * 5, cy - 3 + y, cx + s * d, cy - y - 2, 1.8, CREAM, 0); }, EDGE);
    part(dst, (l) => heart(l, cx, cy, 5 + p.glow, LOVE), EDGE);
  };
  const free = (): void => { if (p.bare === 'uma') return; arm(dst, r, -1, fx, fy, CREAM, SKIN, 2.6, LOVE[2]); };
  // Capinha de ombros com broche; sai por cima dos braços
  const capelet = (): void => part(dst, (l) => {
    bell(l, { x: r.lx * 0.7, top: r.shY, bottom: r.shY + 5.5 * k, w0: 4.4, w1: side ? 6 : 7.6, curve: 0.8, ramp: DRESS, folds: 6, phase: p.sway, ragged: 1.5 });
    if (!back) heart(l, r.lx + r.cx, r.shY + 2, 1.8, LOVE);
  }, EDGE);
  // Cachos altos, presos por corações
  const curl = (s: number): void => {
    const x = headX + s * (side ? 6 : r.diag ? 8.6 : 9.5) - r.cx * (r.diag ? 0.6 : 0), y = headY - 5;
    part(dst, (l) => {
      for (let i = 0; i < 6; i++) { const t = i / 5, q = x + s * (4 + Math.sin(t * 3) * 3.4) + drag * t * t; l.ball(q, y + 2 + i * 4 * k, 4.4 - i * 0.45, 3, HAIR, i % 2 ? -0.16 : 0.1); }
      const ex = x + s * 4.6 + drag, ey = y + 24 * k; l.lock(ex, ey - 1, ex + s * 3, ey + 3, ex + s * 4, ey - 1, 1.8, HAIR, 0);
    }, EDGE);
    part(dst, (l) => heart(l, x + s, y - 0.5, 2.7, LOVE), EDGE);
  };

  if (p.anim === 'select' && p.f > 3) shower(dst, p);
  if (back && dir !== 'up') wand();
  if (!back) { curl(-1); if (!side) curl(1); }
  if (side || back) free();
  if (p.acting && !back) part(dst, (l) => l.limb(headX - (side ? 1 : 0), headY + 6, r.lx + r.cx * 0.5, r.shY + 2, 2.2, 2.5, SKIN), EDGE); // nas cenas o corpo se afasta da cabeça; o pescoço liga os dois
  legs(dst, r, p, CREAM, DRESS);
  part(dst, (l) => dress(l, r, p, { ramp: CREAM, w0: 3, w1: 12, bottom: -4, folds: 7, ragged: 1.5 }), EDGE);
  part(dst, (l) => dress(l, r, p, { ramp: DRESS, w0: 4.2, w1: 12, bottom: -7, curve: 1.6, folds: 5, hem: CREAM[2]! }), EDGE);
  p.lap?.(dst);
  if (!side && !back) free();
  if (back) part(dst, (l) => { // laço grande nas costas
    const x = r.lx + r.cx, y = r.hipY - 1;
    for (const s of [-1, 1]) { l.lock(x, y, x + s * 4.2, y - 4, x + s * 7, y, 2.8, LOVE, 0.3); l.lock(x, y, x + s * 2, y + 4, x + s * 4, y + 8, 1.6, LOVE, 0); }
    l.disc(x, y, 1.3, GOLD[2]!);
  }, EDGE);
  if (back) capelet();

  if (!back) face(dst, r, p, { skin: SKIN, eye: [hex('#5c1238'), hex('#b8206a'), hex('#ff5c9c'), hex('#ffd0e2')], brow: HAIR[0]!, blush: hex('#ff8a9c'), lashes: true, pupil: 'heart', wide: 1.05, rest: 'smile' });
  cheek(dst, r, SKIN, EDGE);
  part(dst, (l) => {
    cap(l, r, HAIR, { line: back ? 0 : -4 });
    if (back) { for (const a of [-7, -2.5, 2.5, 7]) if (!r.diag || a < 5) l.lock(headX + a, headY, headX + a * 1.1, headY + 4, headX + a, headY + 8 - Math.abs(a) * 0.3, 3.4, HAIR, 0); }
    // A franja se abre em coração
    else fringe(l, r, HAIR, r.turned ? [[-6, -7.5, 7, 2.8], [-1, -4, 0.5, 3.4], [3, 2, -2, 3], [5, 9, 0, 2.8]] : [[-7.5, -10.5, 8, 2.6], [7.5, 10.5, 8, 2.6], [-2, -8, 0.5, 3.4], [2, 8, 0.5, 3.4], [-1, -4, -2, 3], [1, 4, -2, 3]], drag * 0.3);
    l.lock(headX, headY - 10, headX - 6, headY - 17, headX - 1, headY - 16, 1.5, HAIR, 0); l.lock(headX, headY - 10, headX + 6, headY - 17, headX + 1, headY - 16, 1.5, HAIR, 0); // antena em coração
  }, EDGE);
  if (back) { curl(-1); curl(1); }
  if (p.free > 6 && !p.bare) { aura(dst, fx - 1, fy - 5, 8, ROSE, 1); part(dst, (l) => heart(l, fx - 1, fy - 5 - (p.f % 2), 3.2, LOVE), EDGE); }
  if (!back || dir === 'up') wand();
  arm(dst, r, 1, hx - 1.3, hy, CREAM, SKIN, 2.6, LOVE[2], r.ang); capelet();
}

/** Seleção: um coração de luz cresce atrás dela e chovem corações. */
function shower(dst: Img, p: Pose): void {
  const t = Math.min(1, (p.f - 3) / 4), beat = 1 + 0.06 * Math.sin(p.f * 1.6);
  aura(dst, 0, -30, 36, ROSE, 0.6 * t);
  part(dst, (l) => heart(l, 0, -32, 27 * t * beat + 2, [hex('#e83a7a', 144), hex('#ff6c9c', 160), hex('#ff8cb2', 160)]), null);
  for (let i = 0; i < 10; i++) part(dst, (l) => heart(l, ((i * 41) % 86) - 43, -4 - ((i * 23 + p.f * 6) % 74), 1.8 + (i % 3), LOVE), EDGE);
}
