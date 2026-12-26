import { writeFileSync } from 'node:fs';
import opentype from 'opentype.js';
import { ACCENTED, GLYPHS, glyphCells } from './glyphs.ts';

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
