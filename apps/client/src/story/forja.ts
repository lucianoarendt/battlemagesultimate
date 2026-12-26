import { FX, PROPS } from '../render/assets.ts';
import type { Cine } from '../ui/cine.ts';
import { shade } from './mor-cenas.ts';

/** Chama solta, no ar. `k` é o tamanho. */
export function flameAt(s: Cine, t: number, x: number, y: number, k: number, alpha = 1): void { const m = FX['flame']; if (!m || k <= 0) return; const { g } = s; g.save(); g.globalAlpha *= alpha; g.translate(Math.round(x), Math.round(y)); g.scale(k, k); g.drawImage(s.assets.fx, m.x + (Math.floor(t * 12) % m.n) * m.w, m.y, m.w, m.h, -m.ax, -m.ay, m.w, m.h); g.restore(); s.glow(x, y - 8 * k, 26 * k, '#ff9a3d', 0.7 * alpha); }
/** O interior da forja, com a luz do metal. */
export function forge(s: Cine, x: number, t: number, dark = 0): void { s.layer('forja', x); s.glow(s.W * 0.5, s.H * 0.45, s.W * 0.4, '#ff7a2a', 0.35 + 0.08 * Math.sin(t * 5)); if (dark) shade(s, dark); }
/** A Ignara dentro da fornalha-mãe, com a porta escancarada. */
export function hearth(s: Cine, x: number, y: number, t: number, k: number, hop = 0, inside = true): void {
  s.glow(x, y - 60 * k, 130 * k, '#ff8a2a', 0.8 + 0.12 * Math.sin(t * 8)); s.sprite('props', PROPS['fornalha_mae'], 0, x, y, { k });
  if (inside) s.mage('ignara', 'idle', t * 8, x, y - 5 * k - hop, { dir: 0, k: k * 0.95 }); s.sprite('props', PROPS['fornalha_porta'], inside ? 0 : 1, x, y, { k });
}
