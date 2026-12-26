import { writeFileSync } from 'node:fs';
import opentype from 'opentype.js';

/**
 * Fonte dos títulos: capitulares de traço de pena, com pontas que se abrem. Minúscula vira versalete.
 * Cada letra é [largura, traços]. Traço = pontos "x,y" (y para cima, 100 = topo): dois são uma reta; 4, 7 ou 10 são curvas cúbicas.
 * "~" tira o alargamento das pontas (emendas), "^" deixa só no começo, "_" só no fim, e "*x,y" é um losango.
 */
const L: Record<string, [number, string]> = {
  A: [88, '^4,0 44,102|^84,0 43,102|~24,34 64,34'], B: [80, '14,0 14,100|~14,97 74,104 70,52 14,53|~14,53 84,57 84,-4 14,3'],
  C: [86, '78,84 50,112 6,104 6,50 6,-4 50,-12 80,16'], D: [96, '14,0 14,100|~14,97 108,106 108,-6 14,3'],
  E: [70, '14,0 14,100|_14,96 62,96|_14,52 52,52|_14,4 64,4'], F: [66, '14,0 14,100|_14,96 62,96|_14,52 52,52'],
  G: [92, '78,84 50,112 6,104 6,50 6,-4 50,-12 79,12|_79,10 79,44|58,44 90,44'], H: [92, '14,0 14,100|78,0 78,100|~14,52 78,52'],
  I: [28, '14,0 14,100'], J: [48, '34,100 34,50 38,-12 4,-14'], K: [80, '14,0 14,100|^70,100 16,44|_30,57 78,-2'], L: [66, '14,0 14,100|_14,4 62,4'],
  M: [108, '^12,0 20,98|~20,98 54,14|~54,14 88,98|_88,98 96,0'], N: [94, '^14,0 14,98|~14,98 80,2|_80,2 80,100'],
  O: [100, '~50,102 -9,102 -9,-2 50,-2|~50,102 109,102 109,-2 50,-2'], P: [74, '14,0 14,100|~14,97 80,105 80,42 14,47'],
  Q: [102, '~50,102 -9,102 -9,-2 50,-2|~50,102 109,102 109,-2 50,-2|56,22 96,-18'], R: [80, '14,0 14,100|~14,97 80,105 80,42 14,47|_36,48 80,-2'],
  S: [66, '58,86 40,110 4,102 8,74 14,48 60,56 60,26 60,-6 22,-10 6,15'], T: [78, '^39,0 39,96|2,96 76,96'],
  U: [90, '14,100 14,60 6,-2 45,-2 84,-2 76,60 76,100'], V: [86, '^4,100 44,0|^82,100 43,0'], W: [122, '^4,100 34,0|~34,0 61,82|~61,82 88,0|_88,0 118,100'],
  X: [82, '6,100 76,0|74,100 6,0'], Y: [80, '^4,100 40,47|^76,100 40,47|_40,50 40,0'], Z: [76, '^8,96 70,96|~70,96 7,4|_7,4 72,4'],
  0: [78, '~39,102 -6,102 -6,-2 39,-2|~39,102 84,102 84,-2 39,-2'], 1: [46, '^27,0 27,98|^8,80 27,98'], 2: [72, '^8,78 14,112 64,110 60,70 56,46 22,24 7,4|_7,4 68,4'],
  3: [70, '^8,88 30,112 66,98 56,68 50,56 36,54 26,54|_26,54 70,58 74,-4 38,-2 24,-2 12,4 6,14'], 4: [78, '^56,0 56,98|~56,98 7,30|_7,30 74,30'],
  5: [70, '_16,96 60,96|~16,96 13,58|_13,56 38,72 70,52 62,22 54,-6 18,-6 6,14'], 6: [74, '58,96 28,90 8,62 8,32 8,-14 66,-14 66,30 66,66 20,68 9,34'],
  7: [70, '^6,96 66,96|_66,96 24,0'], 8: [74, '~37,102 3,102 3,54 37,54|~37,102 71,102 71,54 37,54|~37,54 -4,54 -4,-2 37,-2|~37,54 78,54 78,-2 37,-2'],
  9: [74, '16,4 46,10 66,38 66,68 66,114 8,114 8,70 8,34 54,32 65,66'],
  '.': [26, '*13,5'], ',': [26, '*13,5|15,4 8,-18'], ':': [26, '*13,8|*13,56'], '…': [78, '*13,5|*39,5|*65,5'], '·': [30, '*15,48'], '!': [28, '14,102 14,30|*14,5'],
  '?': [62, '6,82 12,112 58,110 54,76 52,56 28,56 28,28|*28,5'], '-': [44, '5,46 39,46'], '+': [60, '6,46 54,46|30,22 30,70'], "'": [24, '12,102 12,78'], '"': [40, '12,102 12,78|28,102 28,78'],
  '/': [48, '4,-6 44,106'], '(': [38, '32,108 4,80 4,20 32,-8'], ')': [38, '6,108 34,80 34,20 6,-8'], '‹': [40, '32,82 8,48|8,48 32,14'], '›': [40, '8,82 32,48|32,48 8,14'], '×': [60, '10,72 50,20|50,72 10,20'],
};
const MARK: Record<string, string> = { '\u0301': '-5,112 13,132', '\u0300': '5,112 -13,132', '\u0302': '-16,112 0,130|0,130 16,112', '\u0303': '-20,114 -6,132 6,108 20,126', '\u0308': '*-12,120|*12,120', '\u0327': '-2,2 18,-10 6,-34 -14,-24' };
const ACCENTED = 'ÁÀÂÃÉÊÍÓÔÕÚÜÇ';

type P = [number, number];
const THICK = 15.5, THIN = 3.4, NIB = (22 * Math.PI) / 180, FLARE = 16;

function contour(stroke: string, weight: number): P[] {
  if (stroke[0] === '*') { const [x, y] = stroke.slice(1).split(',').map(Number) as P, r = 10.5 * weight; return [[x - r, y], [x, y + r], [x + r, y], [x, y - r]]; }
  const open = stroke[0] !== '~', p = stroke.replace(/[~_^]/g, '').split(' ').map((s) => s.split(',').map(Number) as P), line: P[] = [p[0]!];
  if (p.length === 2) for (let i = 1; i <= 12; i++) line.push([p[0]![0] + ((p[1]![0] - p[0]![0]) * i) / 12, p[0]![1] + ((p[1]![1] - p[0]![1]) * i) / 12]);
  else for (let k = 0; k + 3 < p.length; k += 3) for (let i = 1; i <= 14; i++) {
    const t = i / 14, u = 1 - t, c = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    line.push([0, 1].map((a) => c.reduce((s, w, j) => s + w * p[k + j]![a]!, 0)) as P);
  }
  const len = [0]; for (let i = 1; i < line.length; i++) len.push(len[i - 1]! + Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]));
  const total = len.at(-1)!, left: P[] = [], right: P[] = [];
  line.forEach(([x, y], i) => {
    const a = line[Math.max(0, i - 1)]!, b = line[Math.min(line.length - 1, i + 1)]!, dir = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const end = Math.min(stroke[0] === '_' ? Infinity : len[i]!, stroke[0] === '^' ? Infinity : total - len[i]!), flare = open && end < FLARE ? 1 + 0.6 * (1 - end / FLARE) ** 2 : 1;
    const w = ((THIN + (THICK - THIN) * Math.abs(Math.sin(dir - NIB))) * weight * flare) / 2;
    left.push([x - Math.sin(dir) * w, y + Math.cos(dir) * w]); right.push([x + Math.sin(dir) * w, y - Math.cos(dir) * w]);
  });
  return [...left, ...right.reverse()];
}

/** Distância com sinal até a borda do polígono: positiva dentro. */
function inside(poly: P[], x: number, y: number): number {
  let d = Infinity, wind = 0;
  poly.forEach(([ax, ay], i) => {
    const [bx, by] = poly[(i + 1) % poly.length]!, dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    d = Math.min(d, Math.hypot(ax + dx * k - x, ay + dy * k - y));
    const side = dx * (y - ay) - (x - ax) * dy;
    if (ay <= y && by > y && side > 0) wind++; else if (ay > y && by <= y && side < 0) wind--;
  });
  return wind ? d : -d;
}

/** Une os traços num contorno só. Sobrepostos, o Windows abre furos nas emendas. */
function union(polys: P[][]): P[][] {
  const S = 1.5, xs = polys.flat().map((p) => p[0]), ys = polys.flat().map((p) => p[1]), x0 = Math.min(...xs) - 3, y0 = Math.min(...ys) - 3, w = Math.ceil((Math.max(...xs) + 3 - x0) / S), h = Math.ceil((Math.max(...ys) + 3 - y0) / S);
  const v = Array.from({ length: h + 1 }, (_, j) => Array.from({ length: w + 1 }, (_, i) => Math.max(...polys.map((p) => inside(p, x0 + i * S, y0 + j * S))) || -1e-6));
  const next = new Map<string, string>(), at = new Map<string, P>();
  const cut = (i: number, j: number, k: number, l: number): string => {
    const a = v[j]![i]!, b = v[l]![k]!, t = a / (a - b), id = i < k || j < l ? `${i},${j},${k},${l}` : `${k},${l},${i},${j}`;
    at.set(id, [x0 + (i + (k - i) * t) * S, y0 + (j + (l - j) * t) * S]); return id;
  };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const c: [number, number][] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], on = c.map(([a, b]) => v[b]![a]! > 0), ins: string[] = [], outs: string[] = [];
    for (let e = 0; e < 4; e++) { const a = c[e]!, b = c[(e + 1) % 4]!; if (on[e] && !on[(e + 1) % 4]) outs.push(cut(...a, ...b)); if (!on[e] && on[(e + 1) % 4]) ins.push(cut(...a, ...b)); }
    outs.forEach((o, k) => next.set(o, ins[k]!));
  }
  const loops: P[][] = [];
  while (next.size) {
    const loop: P[] = []; let id = next.keys().next().value!;
    while (next.has(id)) { loop.push(at.get(id)!); const n = next.get(id)!; next.delete(id); id = n; }
    if (loop.length > 6) loops.push(simplify([...loop, loop[0]!]).slice(0, -1));
  }
  return loops;
}
function simplify(p: P[]): P[] {
  if (p.length < 3) return p;
  const [ax, ay] = p[0]!, [bx, by] = p.at(-1)!, len = Math.hypot(bx - ax, by - ay); let far = 0, k = 0;
  for (let i = 1; i < p.length - 1; i++) { const [x, y] = p[i]!, d = len ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / len : Math.hypot(x - ax, y - ay); if (d > far) { far = d; k = i; } }
  return far < 0.16 ? [p[0]!, p.at(-1)!] : [...simplify(p.slice(0, k + 1)).slice(0, -1), ...simplify(p.slice(k))];
}

export function buildDisplayFont(file: string): void {
  const glyph = (ch: string, k: number): opentype.Glyph => {
    const [base, mark] = ch.normalize('NFD').toUpperCase() as unknown as [string, string?], [w, strokes] = L[base]!, path = new opentype.Path(), weight = k < 1 ? 1.08 : 1;
    const shift = (s: string, dx: number): P[] => contour(s, weight).map(([x, y]) => [x + dx, y]);
    const polys = [...strokes.split('|').map((s) => shift(s, 0)), ...(mark ? MARK[mark]!.split('|').map((s) => shift(s, w / 2)) : [])];
    for (const loop of union(polys)) {
      loop.forEach(([x, y], i) => { const X = Math.round(x * 7 * k), Y = Math.round(y * 7 * k); if (i) path.lineTo(X, Y); else path.moveTo(X, Y); });
      path.close();
    }
    const code = ch.codePointAt(0)!;
    return new opentype.Glyph({ name: `u${code.toString(16)}`, unicode: code, advanceWidth: Math.round((w + 5) * 7 * k), path });
  };
  const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', ...ACCENTED];
  const glyphs = [
    new opentype.Glyph({ name: '.notdef', unicode: 0, advanceWidth: 500, path: new opentype.Path() }), new opentype.Glyph({ name: 'space', unicode: 32, advanceWidth: 260, path: new opentype.Path() }),
    ...Object.keys(L).filter((c) => !/[A-Z]/.test(c)).map((c) => glyph(c, 1)), ...letters.map((c) => glyph(c, 1)), ...letters.map((c) => glyph(c.toLowerCase(), 0.8)),
  ];
  writeFileSync(file, Buffer.from(new opentype.Font({ familyName: 'BattleMages Runa', styleName: 'Regular', unitsPerEm: 1000, ascender: 960, descender: -240, glyphs }).toArrayBuffer()));
}
