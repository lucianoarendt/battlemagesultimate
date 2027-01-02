import { actingArm, gripHand, type Dir, INK, type Img, type Pose, along, aura, bell, cape, coat, grimFace, grimRig, hex, part, pauldron, ramp, shaft, spikes, stride, strongArm } from './kit.ts';

const COAT = ramp('#1c0509', '#3f0c13', '#6b151c', '#96262a');
const CAPE = ramp('#07060b', '#100e17', '#1c1926', '#2c2839');
/** A saia de baixo do casaco, cinza-azulada como no primeiro jogo. */
const SKIRT = ramp('#12131a', '#22242f', '#363a49', '#525869');
const TRIM = hex('#c2302f'), TRIM_HI = hex('#ff8a6c');
const PLATE = ramp('#0b0a10', '#1d1a25', '#37323f', '#6a6272');
const BONE = ramp('#5f544f', '#a39686', '#dccfb8', '#fff6e2');
const SKIN = ramp('#6f5a63', '#b6a0a2', '#ead9d2', '#ffffff');
const HAIR = ramp('#0c0608', '#1e1012', '#35201d', '#6d4335');
const WOOD = ramp('#0a080d', '#1c1922', '#3a3645');
/** Couro gasto, mais claro que o casaco para o pé se destacar dele e do chão. */
const BOOT = ramp('#1a1418', '#43343a', '#6d5653', '#a18776');
const BLUE = hex('#6fb7ff'), RED = hex('#ff3b30');

/** O cajado do primeiro jogo: aro vermelho com pontas pretas. Agora o aro queima. */
function staffHead(dst: Img, tip: ReturnType<typeof shaft>, p: Pose): void {
  const [cx, cy] = along(tip, 0, 7), hot = p.glow > 0.5, fire = hot ? BLUE : RED;
  aura(dst, cx, cy, 14, fire, 0.45 + p.glow * 0.6);
  part(dst, (l) => { for (let i = 0; i < 7; i++) { const a = -1.57 + (i - 3) * 0.55, n = 3 + ((i * 5 + p.f * 3) % 4) + p.glow * 4; l.lock(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6, cx + Math.cos(a) * 8, cy + Math.sin(a) * 8 - 1, cx + Math.cos(a) * 7, cy + Math.sin(a) * 7 - n, 1.7, hot ? ramp('#2f6ad0', '#6fb7ff', '#d8efff') : ramp('#7a0f14', '#d62a22', '#ff8a4a'), 0); } }, null);
  part(dst, (l) => {
    l.disc(...along(tip, 0, 0), 1.8, hex('#167633')); l.set(tip.x - 0.6, tip.y - 0.6, hex('#3fbf62'));
    for (const [x, y] of [[0, 16], [-9.5, 9], [9.5, 9], [-6, 1.5], [6, 1.5]] as const) { const [px, py] = along(tip, x, y), [qx, qy] = along(tip, x * 0.6, 7 + (y - 7) * 0.6); l.limb(qx, qy, px, py, 1.6, 0.35, WOOD); }
    l.ring(cx, cy, 6.2, 2.1, TRIM); l.ring(cx, cy, 4.9, 0.8, hot ? BLUE : TRIM_HI);
  });
  part(dst, (l) => { l.disc(cx, cy, 2.2, hot ? hex('#bfe2ff') : RED); l.disc(cx - 0.5, cy - 0.5, 0.8, hex('#fff0ea')); });
}

/** Botas de guerra: cano com fivela de osso, bico de metal e sola grossa. De costas quem toca o chão é o manto. */
function boots(dst: Img, r: ReturnType<typeof grimRig>, p: Pose, ground: number): void {
  const { side, diag } = r, [vx, vy] = stride(r.dir, p);
  for (const s of [-1, 1]) part(dst, (l) => {
    const st = s * p.foot, x = s * (side ? 3 : diag ? 4.4 : 4.9) + st * vx * 6, y = ground - (st > 0.2 ? 2.6 : 0) + st * vy * 2.6 - (side && s < 0 ? 0.9 : 0), at = (...q: [number, number][]): [number, number][] => q.map(([a, b]) => [x + a, y + b]);
    // Cano, com o lado da luz
    l.poly(at([-2.6, -11], [2.6, -11], [2.4, -3], [-2.4, -3]), BOOT[1]!); l.poly(at([-2.6, -11], [-0.4, -11], [-0.6, -3], [-2.4, -3]), BOOT[2]!);
    if (side) {
      l.poly(at([-2.7, -3.6], [2.2, -4.4], [5.2, -3], [6.8, -1.9], [6.8, -0.6], [-2.8, -0.6]), BOOT[1]!); l.poly(at([-2.2, -3.6], [2.2, -4.4], [4.6, -3.1], [-2, -2.4]), BOOT[2]!);
      l.poly(at([3.8, -3.6], [6.9, -2], [6.9, -0.7], [3.8, -0.7]), PLATE[2]!); l.hair(x + 4, y - 3.3, x + 6.3, y - 2.1, PLATE[3]!);
      l.poly(at([-3, -1], [7.2, -1], [7.2, 0.2], [0.8, 0.2], [0.4, -0.3], [-0.4, 0.2], [-3, 0.2]), BOOT[0]!);
    } else if (diag) {
      l.poly(at([-2.7, -3.8], [2.2, -4.4], [5, -1.9], [4.6, 0.2], [0.6, 0.5], [-2.7, -1]), BOOT[1]!); l.poly(at([-2.4, -3.8], [1.6, -4.4], [2.6, -3], [-1.4, -2]), BOOT[2]!);
      l.poly(at([1.6, -3], [4.2, -2.8], [5.3, -1.4], [4.8, 0.1], [1, 0.3]), PLATE[2]!); l.hair(x + 2.2, y - 2.5, x + 4, y - 2.3, PLATE[3]!);
      l.line(x - 2.8, y - 0.8, x + 0.6, y + 0.6, BOOT[0]!, 1); l.line(x + 0.6, y + 0.6, x + 4.8, y + 0.4, BOOT[0]!, 1);
    } else {
      const o = s * 0.8; // de frente, os bicos abrem um pouco
      l.poly(at([-2.5, -4], [2.5, -4], [3.1 + o, -1.6], [2.7 + o, 0.2], [-2.7 + o, 0.2], [-3.1 + o, -1.6]), BOOT[1]!);
      l.poly(at([-2.2 + o * 0.6, -2.9], [2.2 + o * 0.6, -2.9], [2.9 + o, -1.3], [2.5 + o, 0], [-2.5 + o, 0], [-2.9 + o, -1.3]), PLATE[2]!); l.hair(x - 1.6 + o, y - 2.3, x + 0.8 + o, y - 2.3, PLATE[3]!);
      l.line(x - 2.6 + o, y + 0.5, x + 2.6 + o, y + 0.5, BOOT[0]!, 1);
    }
    l.line(x - 2.5, y - 5.4, x + 2.4, y - 5.4, BOOT[0]!, 1); l.rect(x + (side ? 0.4 : -0.9), y - 6.2, 1.9, 1.7, BONE[2]!);
  });
}

export function drawNecromante(dst: Img, dir: Dir, p: Pose): void {
  const r = grimRig(dir, p, { tall: 4, waist: 7 }), { side, back, headX, headY, hx, hy, fx, fy } = r, drag = p.sway * 0.9 - (side ? p.lean * 0.6 : 0) + Math.sin(p.ph) * 0.4;
  const floor = Math.min(0, r.by + 4) * 0.8 - p.fall * 0.5, hem = floor - (back ? 0.6 : side ? 2.4 : 3.6) * (1 - p.fall * 0.8);
  const staff = (): void => { let tip = { x: 0, y: 0, ang: 0 }; part(dst, (l) => { tip = shaft(l, hx, hy, r.ang, (21 - p.up * 0.35 - Math.max(0, p.up - 9)) * r.len, Math.min(r.butt, Math.max(3, -hy)), WOOD); }); staffHead(dst, tip, p); };
  const free = (): void => { if (p.bare !== 'uma') strongArm(dst, r, -1, ...(p.hand ?? [fx, fy] as const), COAT, PLATE, { claw: true, out: !!p.hand, ...(p.fingers && { fingers: p.fingers[1] }) }); }, near = !!p.acting && !side;

  if (p.anim === 'select' && p.f > 3) souls(dst, p);
  if (back) { if (!p.bare) staff(); } else part(dst, (l) => cape(l, r, p, CAPE, { ragged: 2, wind: -3, bottom: floor - 1, w1: 16 }));
  if (!back) part(dst, (l) => spikes(l, r, HAIR, side ? [[-4, -3, -9, 7, 3], [-2, 0, -7, 11, 3]] : [[-5, -2, -9, 8, 3], [5, -2, 8, 8, 3], [-3, 2, -5, 12, 2.6], [3, 2, 4, 12, 2.6]], drag), INK);
  if (side || back) free();
  // De frente e de perfil a barra cobre as canelas e só os bicos das botas escapam; atrás, o manto arrasta no chão.
  if (!back && p.fall < 0.35) boots(dst, r, p, floor);
  part(dst, (l) => bell(l, { x: 0, top: r.hipY - 2, bottom: hem, w0: 4.6, w1: (side ? 11.5 : 13.5) + p.flare * 0.7 + p.fall * 5, curve: 1.7, lean: r.lx * 0.4, sway: p.sway * 1.5 - (side ? 2 + p.lean * 0.5 : 0), ramp: SKIRT, folds: 6, phase: p.ph + p.sway, ragged: 1.2 }));
  part(dst, (l) => {
    coat(l, r, p, COAT, { hem: 10, bottom: -6.5, ragged: 3 });
    if (back) return;
    // Casaco aberto sobre couro preto, com fivelas de osso
    const m = side ? 0 : r.cx * 0.8;
    l.poly([[r.lx + m - (side ? 0 : 3), r.shY + 1], [r.lx + m + 3, r.shY + 1], [r.lx * 0.4 + m + 1.5, r.hipY], [p.sway + m * 1.4 + 3.6, hem - 2], [p.sway + m * 1.4 + 1.6, hem - 0.8], [p.sway + m * 1.4 - (side ? 0 : 1.2), hem - 1.6], [p.sway + m * 1.4 - (side ? 0 : 3.6), hem - 2.4], [r.lx * 0.4 + m - (side ? 0 : 1.5), r.hipY]], CAPE[1]!);
    for (const s of side ? [1] : [-1, 1]) { l.hair(s * 3.2 + r.lx + m, r.shY + 1, s * 1.8 + r.lx * 0.4 + m, r.hipY, TRIM); l.hair(s * 1.8 + r.lx * 0.4 + m, r.hipY, s * 3.8 + p.sway + m * 1.4, hem - 2.4, TRIM); }
    for (let i = 0; i < 3; i++) l.hair(r.lx * 0.7 + m - 1.8 + i * 0.2, r.shY + 5 + i * 3 * r.k, r.lx * 0.7 + m + 1.8 - i * 0.2, r.shY + 5 + i * 3 * r.k, BONE[1]!);
    l.line(-4.6 + r.lx * 0.4, r.hipY, 4.6 + r.lx * 0.4, r.hipY, PLATE[0]!, 2);
  });
  if (!back) part(dst, (l) => { const x = r.lx * 0.4 + r.cx * 0.8, y = r.hipY + 0.5; l.disc(x, y - 0.4, 2.2, BONE[2]!); l.rect(x - 1, y + 1.2, 2, 1.4, BONE[1]!); l.set(x - 0.9, y - 0.2, INK); l.set(x + 0.9, y - 0.2, INK); }); // fivela de caveira
  if (back) part(dst, (l) => cape(l, r, p, CAPE, { ragged: 2, wind: 2, bottom: floor - 0.6, w1: 16 }));
  p.lap?.(dst);
  if (!back && !side) free();
  if (near) actingArm(dst, r, p, COAT, PLATE);
  for (const s of side ? [1] : [-1, 1]) if (!side || back) pauldron(dst, r, s, PLATE, BONE);
  // Gola alta em lâminas
  part(dst, (l) => { for (const s of [-1, 1]) l.poly([[r.lx + s * 1.5, r.shY + 4], [r.lx + s * (side ? 7 : 10), r.shY - 9], [r.lx + s * 6.5, r.shY + 2]], s < 0 ? COAT[2]! : COAT[1]!); });
  if (!back) grimFace(dst, r, p, { skin: SKIN, eye: [hex('#2a0308'), hex('#ff2a2a'), hex('#ffe0c8')], brow: HAIR[0]!, only: 'right', mouth: p.anim === 'victory' || (p.anim === 'select' && p.f > 8) ? 'smirk' : 'flat' });
  part(dst, (l) => {
    if (back) { l.ball(headX, headY - 1.5, 7.6, 8, HAIR); spikes(l, r, HAIR, [[-5, 0, -8, 9, 3], [-2, 2, -3, 12, 3], [2, 2, 3, 12, 3], [5, 0, 8, 9, 3]], drag); spikes(l, r, HAIR, [[-4, -6, -12, -6, 1.8], [-3, -7, -8.5, -12, 2], [0, -8, -1, -15, 2], [3, -8, 6, -13.5, 1.9], [5, -6, 11.5, -7, 1.7], [-2, -7, -5, 0, 2.6], [2, -7, 3.5, 1, 2.6], [0, -9, -0.5, 3, 2.4]], drag * 0.3); return; }
    l.fill(headX - 8, headY - 10, headX + 8, headY + 1, (x, y) => { const u = (x - headX) / 7.4, v = (y - headY + 1) / 8.6; return u * u + v * v > 1 || y > headY - 3.4 + Math.abs(u) ** 2 * 3 ? null : HAIR[v < -0.5 && u < 0.1 && u > -0.6 ? 2 : 1]!; });
    spikes(l, r, HAIR, side ? [[-4, -6, -9, 4, 2.8], [-1, -7, -3, 5.5, 2.8], [2, -8, 3.5, 0.5, 2.4], [4, -7, 8, -2, 2]] : [[-5, -5, -8.5, 6, 2.6], [5, -5, 8.4, 5, 2.4], [3, -8, 6.6, -2.4, 2], [1, -8, 0.6, 0.6, 2.1], [-2, -8, -3, 5.6, 3.2], [-4, -7, -5.6, 4.6, 2.8]], drag);
    spikes(l, r, HAIR, [[-4, -6, -12, -7, 1.7], [-3, -7, -8.5, -12, 1.9], [0, -8, -2, -15, 1.9], [3, -8, 5.5, -13.5, 1.8], [5, -6, 11, -8, 1.6]], drag * 0.3);
  }, INK);
  if (!back && !p.bare) staff();
  if (near) { if (!back && !p.bare) gripHand(dst, r, PLATE); } else { if (p.acting) actingArm(dst, r, p, COAT, PLATE); else strongArm(dst, r, 1, hx - 1.3, hy, COAT, PLATE, { grip: r.ang }); }
  if (side) pauldron(dst, r, 1, PLATE, BONE, 1, p.acting);
  if (p.free > 5) aura(dst, fx - 1, fy - 3, 9, BLUE, p.glow);
}

/** Seleção: almas azuis sobem em espiral em volta dele. */
function souls(dst: Img, p: Pose): void {
  for (let i = 0; i < 8; i++) {
    const t = ((p.f - 3) / 9 + i / 8) % 1, a = i * 0.9 + t * 5, x = Math.cos(a) * (31 - t * 6), y = -2 - t * 68, k = Math.sin(t * Math.PI);
    aura(dst, x, y, 7, BLUE, k);
    part(dst, (l) => { l.lock(x, y, x - 3, y + 5, x - Math.sin(a) * 6, y + 12, 2.8 * k, ramp('#2f6ad0', '#6fb7ff', '#d8efff'), 0); l.poly([[x - 1.8, y - 0.8], [x - 0.3, y + 0.2], [x - 1.4, y + 0.6]], INK); l.poly([[x + 1.8, y - 0.8], [x + 0.3, y + 0.2], [x + 1.4, y + 0.6]], INK); }, null);
  }
}
