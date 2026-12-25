import { writeFileSync } from 'node:fs';
import opentype from 'opentype.js';
import { ACCENTED, GLYPHS, glyphCells } from './glyphs.ts';
import { Img, type RGBA, hex, mix } from './raster.ts';

const PX = 100, UP = 7;

/** Fonte vetorial em que 10px de corpo = 1 pixel por ponto. Use múltiplos de 10px. */
export function buildFont(file: string): void {
  const make = (ch: string): opentype.Glyph => {
    const path = new opentype.Path(), { cells, width } = glyphCells(ch);
    // Junta pixels vizinhos da mesma linha para não aparecer emenda.
    const seen = new Set(cells.map((c) => `${c.x},${c.y}`));
    for (const c of cells) {
      if (seen.has(`${c.x - 1},${c.y}`)) continue;
      let w = 1; while (seen.has(`${c.x + w},${c.y}`)) w++;
      const x0 = c.x * PX, x1 = (c.x + w) * PX, y1 = (UP - c.y) * PX, y0 = y1 - PX;
      path.moveTo(x0, y0); path.lineTo(x0, y1); path.lineTo(x1, y1); path.lineTo(x1, y0); path.close();
    }
    return new opentype.Glyph({ name: `u${ch.codePointAt(0)!.toString(16)}`, unicode: ch.codePointAt(0)!, advanceWidth: (width + 1) * PX, path });
  };
  const glyphs = [
    new opentype.Glyph({ name: '.notdef', unicode: 0, advanceWidth: 500, path: new opentype.Path() }),
    new opentype.Glyph({ name: 'space', unicode: 32, advanceWidth: 300, path: new opentype.Path() }),
    ...Object.keys(GLYPHS).map(make), ...ACCENTED.map(make),
  ];
  const font = new opentype.Font({ familyName: 'BattleMages', styleName: 'Regular', unitsPerEm: 1000, ascender: 1000, descender: -200, glyphs });
  writeFileSync(file, Buffer.from(font.toArrayBuffer()));
}

/** Letreiro do título: letras grandes com degradê, brilho e contorno duplo. */
export function buildLogo(file: string): void {
  const K = 6, words = ['BATTLE', 'MAGES'], widths = words.map((w) => [...w].reduce((a, c) => a + (glyphCells(c).width + 1) * K, -K));
  const W = Math.max(...widths) + 40, img = new Img(W, 130);
  const inks: [RGBA, RGBA][] = [[hex('#ffe9b0'), hex('#c8433a')], [hex('#dff1ff'), hex('#3f7fe0')]];
  words.forEach((word, wi) => {
    const l = new Img(W, 130);
    let x = Math.round((W - widths[wi]!) / 2); const y0 = 12 + wi * 56;
    for (const ch of word) {
      const { cells, width } = glyphCells(ch), on = new Set(cells.map((c) => `${c.x},${c.y}`)), [hi, lo] = inks[wi]!;
      for (const c of cells) for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) {
        const t = (c.y * K + j) / (7 * K), top = j === 0 && !on.has(`${c.x},${c.y - 1}`), bot = j >= K - 2 && !on.has(`${c.x},${c.y + 1}`);
        l.set(x + c.x * K + i, y0 + c.y * K + j, top ? hex('#ffffff') : bot ? mix(lo, hex('#10060c'), 0.55) : mix(hi, lo, Math.round(t * 6) / 6));
      }
      x += (width + 1) * K;
    }
    l.outline(hex('#1a0a12')); l.outline(hex('#1a0a12')); l.outline(hex('#5c151b'));
    img.blit(l);
  });
  img.save(file);
}
