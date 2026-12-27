import { type Cine, ease, mixn, span } from '../ui/cine.ts';
import { look } from './neve.ts';

/** A máquina do Barão, com um encaixe para cada coisa tirada: a chama, a gota, a pergunta, a ampulheta e uma que ainda não se vê. `filled` de 0 a 1 encaixa a ampulheta. */
export function machine(s: Cine, t: number, secs: number, filled: number): void {
  const { g, W, H } = s, x = W / 2, y = H * 0.46; g.fillStyle = '#0a0709'; g.fillRect(0, 0, W, H);
  look(s, mixn(x, x - 40, ease(filled)), mixn(y, y + 40, ease(filled)), mixn(1, 1.5, ease(t / secs)), () => {
    s.glow(x, y, 200, '#b8401a', 0.45 + 0.08 * Math.sin(t * 3));
    for (const [r, c, n, v] of [[150, '#1c1418', 24, 0.14], [128, '#2a1e20', 0, 0], [84, '#171013', 16, -0.24]] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + t * v; g.save(); g.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); g.rotate(a); g.fillRect(-7, -7, 14, 14); g.restore(); } }
    g.strokeStyle = '#7a5528'; g.lineWidth = 3; for (const r of [128, 84]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i / 5) * 6.28, px = x + Math.cos(a) * 106, py = y + Math.sin(a) * 106, on = i === 3 ? span(filled, 0.7, 1) * (0.7 + 0.3 * Math.sin(t * 4)) : 0; g.fillStyle = '#7a5528'; g.beginPath(); g.arc(px, py, 21, 0, 7); g.fill(); g.fillStyle = '#050304'; g.beginPath(); g.arc(px, py, 17, 0, 7); g.fill(); s.glow(px, py, 40 * on, '#ffd76b', on);
      const slide = i === 3 ? (1 - ease(span(filled, 0, 0.7))) * 150 : 0; g.save(); g.translate(px - slide * 0.9, py + slide); g.strokeStyle = ['#b8602a', '#8ccbe6', '#ffe95e', '#e8c874', '#3a2a20'][i]!; g.lineWidth = 2.5; g.beginPath();
      if (i === 0) { g.moveTo(0, -11); g.quadraticCurveTo(12, 2, 5, 9); g.quadraticCurveTo(0, 12, -5, 9); g.quadraticCurveTo(-11, 2, -3, -3); g.closePath(); } else if (i === 1) { g.moveTo(0, -12); g.quadraticCurveTo(10, 3, 6, 7); g.arc(0, 4, 7, 0.4, 2.74); g.quadraticCurveTo(-10, 3, 0, -12); } else if (i === 2) { g.arc(0, -4, 6, -2.9, 1.2); g.lineTo(0, 7); g.moveTo(-1, 11); g.lineTo(1, 11); } else if (i === 3) { if (filled > 0) { g.fillStyle = '#ffd76b'; g.beginPath(); g.moveTo(-7, 9); g.lineTo(7, 9); g.lineTo(1, 1); g.lineTo(6, -6); g.lineTo(-6, -6); g.lineTo(-1, 1); g.closePath(); g.fill(); g.beginPath(); } g.moveTo(-8, -11); g.lineTo(8, -11); g.lineTo(-8, 11); g.lineTo(8, 11); g.closePath(); } else g.arc(0, 0, 8, 0, 7); g.stroke(); g.restore();
    }
    s.glow(x, H - 96, 120, '#b8602a', 0.55); g.fillStyle = '#040203'; g.beginPath(); g.ellipse(x, H + 40, 74, 120, 0, 0, 7); g.fill(); g.fillRect(x - 24, H - 172, 48, 74); g.fillRect(x - 42, H - 112, 84, 9); // o homem de cartola, de costas
  });
}
