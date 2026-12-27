import { MAGES, type MageId } from '@bm/sim';
import { enterSound, sfx, ultSound } from '../audio/sfx.ts';
import { ATLAS } from '../render/assets.ts';
import { type Cine, type Shot, clamp01, ease, mixn, rnd, span } from '../ui/cine.ts';
import { drawEntrance } from '../ui/entrance.ts';

/** Altura dos olhos no cartaz: a mesma faixa das supremas. */
const EYES: Record<MageId, number> = { necromante: 72, roberson: 72, voltaire: 78, ignara: 112, nivea: 112, cronos: 112, amora: 112 };

/** Os olhos se abrem no escuro. */
export function eyes(kind: MageId, secs = 2.3): Shot {
  const c = MAGES[kind].magic;
  return {
    secs, fadeIn: 0.05, fadeOut: 0.12, cues: [[0.25, () => sfx('omen')]],
    draw(s: Cine, t: number) {
      const { big } = ATLAS, C = ATLAS.frame * big.scale, open = ease(span(t, 0.3, 0.75)) * (1 - span(t, secs - 0.35, secs - 0.12)), k = (s.W / 200) * (1 + t * 0.03), hh = 74 * k * open, y = s.H / 2;
      if (hh < 1) return;
      const { g } = s; g.save(); g.beginPath(); g.rect(0, y - hh / 2, s.W, hh); g.clip();
      g.fillStyle = '#0a0612'; g.fillRect(0, 0, s.W, s.H); s.glow(s.W / 2, y, s.W * 0.5, c, 0.8);
      g.drawImage(s.assets.big[kind], (big.anims.idle.at % big.cols) * C + C / 2 - 100, Math.floor(big.anims.idle.at / big.cols) * C + EYES[kind] + 8, 200, 74, s.W / 2 - 100 * k, y - 37 * k, 200 * k, 74 * k);
      g.restore(); g.fillStyle = c; g.globalAlpha = open; g.fillRect(0, y - hh / 2 - 2, s.W, 2); g.fillRect(0, y + hh / 2, s.W, 2); g.globalAlpha = 1;
    },
  };
}

/** Apresentação de um mago novo: olhos no escuro, a entrada dele e o nome. Serve para todos os capítulos. */
export function mageCard(kind: MageId, who: { kicker: string; epithet: string; says: string; /** Assenta em repouso, sem a pose de vitória da seleção. */ calm?: boolean }): Shot[] {
  const def = MAGES[kind], until = Math.max(6.3, 2.7 + who.says.length / 17), secs = until + 0.3; // a fala fica o tempo de ser lida
  return [eyes(kind), {
    secs, fadeIn: 0.12, fadeOut: 0.5,
    cues: [[0.05, () => { enterSound(kind, 1); }], [1.15, () => ultSound(kind)]],
    title: { at: 1.1, until: secs, place: 'lado', kicker: who.kicker, name: def.name, sub: who.epithet, color: def.magic },
    lines: [[2.7, who.says, until, kind === 'cronos' ? 'crona' : kind]],
    draw(s: Cine, t: number) {
      const { g, W, H } = s, x = W * 0.75, foot = H - 44, slam = clamp01((t - 1) / 0.25);
      // Faixas diagonais que correm atrás dele, na cor da magia.
      g.fillStyle = '#0b0714'; g.fillRect(0, 0, W, H);
      g.save(); g.globalAlpha = 0.5 * slam; g.fillStyle = def.color; g.beginPath(); g.moveTo(W * 0.52, 0); g.lineTo(W + 10, 0); g.lineTo(W + 10, H); g.lineTo(W * 0.36, H); g.closePath(); g.fill(); g.restore();
      for (let i = 0; i < 26; i++) { const q = (t * (0.35 + rnd(i) * 0.5) + rnd(i + 30)) % 1, w = 60 + rnd(i + 60) * 170, y = rnd(i + 90) * H; g.globalAlpha = 0.12 * slam; g.fillStyle = i % 3 ? def.magic : '#ffffff'; g.fillRect(Math.round(W * 1.2 - q * W * 1.6), Math.round(y), Math.round(w), 1 + (i % 3)); } g.globalAlpha = 1;
      s.glow(x, foot - 100, 210, def.magic, 0.7 * slam);
      g.save(); g.globalAlpha = 0.5; g.fillStyle = '#05030a'; g.beginPath(); g.ellipse(x, foot, 92, 15, 0, 0, 7); g.fill(); g.restore();
      const k = Math.min(1.25, (H - 40) / 240) * mixn(1, 1.05, ease(span(t, 1, 6.6)));
      g.save(); g.translate(Math.round(x), foot); g.scale(k, k); g.scale(-1, 1); drawEntrance(g, s.assets.big[kind], kind, t, -(W - x) / k - 40, who.calm); g.restore();
      s.souls(t, 22, W * 0.44, W, H, H * 0.9, ['#ffffff', def.magic, def.color]);
      s.flash(0.8 * (1 - span(t, 1, 1.3)) * (t >= 1 ? 1 : 0), def.magic);
    },
  }];
}
