import { actingArm, gripHand, type Dir, INK, type Img, type Pose, along, aura, cape, coat, grimFace, grimRig, hex, longLegs, part, pauldron, ramp, shaft, spikes, strongArm } from './kit.ts';

const COAT = ramp('#0c1230', '#1a2657', '#2b3f86', '#4f6fc4');
const CAPE = ramp('#070a1c', '#0f1536', '#1b2454', '#2f3e80');
const GOLD = ramp('#6a4a10', '#b5841f', '#f0c040', '#fff2a4');
const HAT = ramp('#080c20', '#131a40', '#212d62', '#3c4f94');
const SKIN = ramp('#5e3f3a', '#a87560', '#dba684', '#f8d4b4');
const HAIR = ramp('#6c7698', '#aab6d6', '#e4ebfa', '#ffffff');
const COPPER = ramp('#33190f', '#6f3a22', '#b0683c', '#eab07c');
const LEATHER = ramp('#0e0d18', '#1f1c2e', '#36314c', '#5a5478');
const STEEL = ramp('#10121f', '#262b40', '#474f6c', '#8a95b8');
const SPARK = hex('#ffe95e'), HOT = hex('#fffde0'), ARC = hex('#8fd0ff');

/** Arco elétrico quebrado; muda a cada quadro. */
function arc(l: Img, x0: number, y0: number, x1: number, y1: number, f: number, amp = 3, w = 1, c = SPARK): void {
  let px = x0, py = y0; const small = l.s > 1 && Math.hypot(x1 - x0, y1 - y0) < 16;
  for (let i = 1; i <= 6; i++) {
    const j = i === 6 ? 0 : (((f * 7 + i * 13) % 5) - 2) * amp * 0.5, nx = x0 + ((x1 - x0) * i) / 6 + j, ny = y0 + ((y1 - y0) * i) / 6 - j * 0.6;
    if (small) l.hair(px, py, nx, ny, i % 2 ? c : HOT); else { l.line(px, py, nx, ny, c, w + (l.s > 1 ? 1 : 0)); l.hair(px, py, nx, ny, HOT); } px = nx; py = ny;
  }
}

export function drawVoltaire(dst: Img, dir: Dir, p: Pose): void {
  const r = grimRig(dir, p), { side, back, headX, headY, hx, hy, fx, fy } = r, near = !!p.acting && !side, gust = 2.4 + Math.sin(p.ph) * 1.4, drag = p.sway - (side ? p.lean * 0.7 : 0) - gust;
  const rod = (): void => {
    let tip = { x: 0, y: 0, ang: 0 };
    part(dst, (l) => { tip = shaft(l, hx, hy, r.ang, (17 - p.up * 0.3) * r.len, Math.min(r.butt, Math.max(3, -hy)), COPPER, 2); });
    const [cx, cy] = along(tip, 0, 9);
    aura(dst, cx, cy, 14, SPARK, 0.35 + p.glow * 0.7);
    // Bobina e garras de cobre segurando um raio preso
    part(dst, (l) => { for (let i = 0; i < 4; i++) { const [a, b] = along(tip, -3.2, i * 1.9 - 3), [c, d] = along(tip, 3.2, i * 1.9 - 2.2); l.limb(a, b, c, d, 0.9, 0.9, COPPER, i % 2 ? 0.25 : 0); } for (const s of [-1, 1]) { const [a, b] = along(tip, s * 2, 4), [c, d] = along(tip, s * 7, 9), [e, f] = along(tip, s * 3.4, 16); l.limb(a, b, c, d, 1.3, 1.1, COPPER); l.limb(c, d, e, f, 1.1, 0.3, COPPER, 0.15); } });
    part(dst, (l) => { l.disc(cx, cy + 0.4, 3.2, SPARK); l.disc(cx, cy + 0.4, 1.9, HOT); }, hex('#a06a0c'));
    part(dst, (l) => { arc(l, cx, cy, cx + 9 * Math.cos(p.f * 2.1), cy - 9 * Math.abs(Math.sin(p.f * 1.7 + 0.5)), p.f); if (p.glow > 0.4) { arc(l, cx, cy, cx - 10, cy + 6 * Math.cos(p.f), p.f + 3); arc(l, cx, cy, cx + 7, cy + 10, p.f + 5); } }, null);
  };
  const free = (): void => { strongArm(dst, r, -1, ...(p.fingers && p.hand ? p.hand : [fx, fy] as const), COAT, STEEL, { claw: true, out: !!(p.fingers && p.hand), ...(p.fingers && { fingers: p.fingers[1] }) }); if (p.still) return; part(dst, (l) => { arc(l, fx - 2, fy, fx - 7 - p.free * 0.4, fy + 7 - p.free * 1.4, p.f + 1, 4); arc(l, fx - 3, fy, fx - 10, fy - 3 - p.free * 0.6, p.f + 4, 4); }, null); };

  if (p.anim === 'select' && p.f > 3) storm(dst, p, headX, headY);
  if (back) { if (!p.bare) rod(); } else part(dst, (l) => cape(l, r, p, CAPE, { ragged: 4, wind: -7, w1: 16 }));
  // Cabelo longo levado pelo vento
  if (!back) part(dst, (l) => spikes(l, r, HAIR, side ? [[-4, -2, -13, 3, 3], [-4, 1, -14, 8, 2.8], [-3, 3, -11, 12, 2.6]] : [[-5, -1, -13, 4, 3], [-4, 1, -13, 10, 3], [5, -1, 7, 8, 2.8], [4, 2, 4, 12, 2.6]], drag * 0.6), HAT[1]!);
  if (side || back) free();
  longLegs(dst, r, p, LEATHER, STEEL);
  part(dst, (l) => {
    coat(l, r, p, COAT, { hem: 9.5, ragged: 2, w: 8.4 });
    if (back) return;
    const m = side ? 0 : r.cx * 0.8;
    l.poly([[r.lx * 0.4 + m - (side ? -0.5 : 1.4), r.hipY], [r.lx * 0.4 + m + 1.6, r.hipY], [p.sway + m * 1.3 + 4, -4.4], [p.sway + m * 1.3 - (side ? -0.5 : 4), -4.4]], LEATHER[1]!);
    for (const s of side ? [1] : [-1, 1]) { l.hair(s * 5.6 + r.lx, r.shY + 1, r.lx * 0.5 + m + s * 1.2, r.hipY, GOLD[2]!); l.hair(s * 1.6 + r.lx * 0.4 + m, r.hipY, s * 4.4 + p.sway + m * 1.3, -4.4, GOLD[1]!); }
    l.line(-4.8 + r.lx * 0.4, r.hipY, 4.8 + r.lx * 0.4, r.hipY, COPPER[1]!, 2); l.disc(r.lx * 0.4 + r.cx * 0.8, r.hipY, 1.9, GOLD[2]!);
    if (!side) l.poly([[r.lx, r.shY + 9], [r.lx + 2.4, r.shY + 9], [r.lx + 0.6, r.shY + 12], [r.lx + 2.4, r.shY + 12], [r.lx - 1.4, r.shY + 17], [r.lx - 0.2, r.shY + 13.4], [r.lx - 1.8, r.shY + 13.4]], SPARK);
  });
  if (back) part(dst, (l) => cape(l, r, p, CAPE, { ragged: 4, wind: -5, w1: 16 }));
  p.lap?.(dst);
  if (!side && !back) free();
  if (near) actingArm(dst, r, p, COAT, STEEL);
  for (const s of side ? [] : [-1, 1]) pauldron(dst, r, s, STEEL, GOLD, 1.1);
  part(dst, (l) => { for (const s of [-1, 1]) l.poly([[r.lx + s, r.shY + 3], [r.lx + s * 8, r.shY - 5], [r.lx + s * 6.5, r.shY + 3]], s < 0 ? CAPE[3]! : CAPE[1]!); });

  if (!back) {
    grimFace(dst, r, p, { skin: SKIN, eye: [hex('#3a2606'), hex('#ffc21a'), hex('#fffbe0')], brow: hex('#c4cde6'), mouth: 'none' });
    const mx = headX + (side ? 3 : r.turned ? 1.7 : 0), my = headY + 6;
    // Barba em pontas, toda para um lado, como fumaça de tempestade
    part(dst, (l) => { for (const [a, b, c, d, w] of side ? [[-3, 1, -9, 12, 2.6], [0, 2, -6, 16, 3], [2, 2, -1, 17, 2.6], [3, 1, 3, 11, 2]] as const : [[-4.4, -1, -8, 8, 2.4], [-2.6, 1, -7, 14, 2.8], [0, 2, -4.4, 19, 3.2], [2.6, 1, 0, 15, 2.8], [4.4, -1, 4.4, 9, 2.4]] as const) { const tx = mx + c + drag * 0.5, ty = my + d - p.fall * 6; l.lock(mx + a, my + b, mx + (a + c) / 2 + 0.6, my + d * 0.5, tx, ty, w, HAIR, 0.3); l.limb(mx + a + (tx - mx - a) * 0.75, my + b + (ty - my - b) * 0.75, tx - 0.8, ty + 1.8, w * 0.4, 0.2, HAIR, 0.1); } }, HAT[1]!);
    part(dst, (l) => { for (const s of side ? [1] : [-1, 1]) l.lock(mx + s * 0.4, my + 0.2, mx + s * 3.4, my - 0.4, mx + s * 6.6 + drag * 0.3, my + (s < 0 ? 0.6 : 2.4), 1.4, HAIR, 0); if (p.glow > 0.85 && p.anim !== 'enter') l.fill(mx - 1.6, my + 1, mx + 1.6, my + 2.6, () => INK); }, HAT[1]!);
  } else part(dst, (l) => { l.ball(headX, headY, 7, 7.6, HAIR); spikes(l, r, HAIR, [[-5, 1, -5, 12, 3], [-1, 3, 1, 15, 3], [3, 3, 7, 14, 3], [5, 1, 11, 9, 2.8]], 2); }, HAT[1]!);
  // Chapéu largo e rasgado; a ponta quebra com o vento
  const w = side ? 13 : r.diag ? 14 : 15, bx = headX + (side ? 0.5 : 0), by = headY - 5.6, tx = bx + (back ? -7 : -9) + drag * 0.8, ty = headY - 23 + p.fall * 6;
  if (p.hatless) part(dst, (l) => { l.ball(headX - (side ? 1 : 0), headY - 4, 7.4, 6, HAIR); spikes(l, r, HAIR, side ? [[-3, -7, -10, -6, 2.4], [1, -8, -4, -11, 2.4], [4, -7, 7, -1, 2]] : [[-5, -6, -8.4, 3, 2.6], [5, -6, 8, 2, 2.4], [-1, -8, -6, -2, 2.6], [2, -8, 5, -3, 2.4]], drag * 0.3); }, HAT[1]!);
  else {
  part(dst, (l) => { l.limb(bx, by - 2, bx - 1, by - 9, 6.8, 4.4, HAT); l.limb(bx - 1, by - 9, bx + (tx - bx) * 0.45, ty + 1.4, 4.2, 2.6, HAT); l.limb(bx + (tx - bx) * 0.45, ty + 1.4, tx, ty + 3, 2.5, 0.4, HAT); l.hair(bx - 2, by - 8, bx + 1, by - 11, HAT[0]!); });
  part(dst, (l) => l.fill(bx - w - 1, by - 7, bx + w + 1, by + 4, (x, y) => { const u = (x - bx) / w, dip = by + u * u * 2.2 - Math.abs(u) ** 4 * 3.6 + Math.sin(u * 8 + 1) * 0.35, t = 2.2 * Math.sqrt(Math.max(0, 1 - u * u)) + 0.4; return Math.abs(u) > 1 || Math.abs(y - dip) > t ? null : HAT[y < dip - t * 0.35 ? 3 : y < dip + t * 0.35 ? 2 : 0]!; }));
  part(dst, (l) => { l.limb(bx - 6, by - 3.4, bx + 6, by - 3.4, 1.1, 1.1, COPPER); if (!back) for (const s of side ? [4] : r.turned ? [-0.6, 4.4] : [-2.8, 2.8]) { l.disc(bx + s, by - 3.8, 2.3, GOLD[1]!); l.disc(bx + s, by - 3.8, 1.4, p.glow > 0.4 ? HOT : ARC); } });
  }
  if (p.glow > 0.6 && p.anim !== 'select') part(dst, (l) => { arc(l, tx, ty + 2, tx - 8, ty - 7, p.f + 1); arc(l, bx + 8, by, bx + 17, by - 8, p.f + 2); }, null);
  if (!back && !p.bare) rod();
  if (!near && p.fingers) actingArm(dst, r, p, COAT, STEEL); else if (!near) strongArm(dst, r, 1, hx - 1.3, hy, COAT, STEEL, { grip: r.ang }); else if (!back && !p.bare) gripHand(dst, r, STEEL);
  if (side) pauldron(dst, r, 1, STEEL, GOLD, 1.1, p.acting);
}

/** Seleção: o raio cai no cajado e a eletricidade corre em volta. */
function storm(dst: Img, p: Pose, x: number, y: number): void {
  aura(dst, 0, -36, 40, SPARK, p.f === 5 ? 0.8 : 0.35);
  part(dst, (l) => {
    if (p.f < 9) { arc(l, x + 12, -82, x + 14, y - 14, p.f, 9, 2); if (p.f % 2) arc(l, x - 30, -82, -26, -30, p.f + 2, 9, 1, ARC); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + p.f * 0.7; arc(l, Math.cos(a) * 34, -32 + Math.sin(a) * 28, Math.cos(a + 0.8) * 38, -32 + Math.sin(a + 0.8) * 30, p.f + i, 5, 1, i % 2 ? ARC : SPARK); }
  }, null);
}
