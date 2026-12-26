// Folha de contato para olhar a arte de perto. Uso: npx tsx tools/art/preview.ts <mago> <saida.png> [escala] [anims] [dirs] [resolução]
import { MAGE_ART } from './mages/index.ts';
import { ANIMS, DIRS, type Anim, type Dir, pose } from './pose.ts';
import { FRAME, layer } from './parts.ts';
import { Img, hex } from './raster.ts';

const [, , who = 'necromante', out = 'preview.png', scale = '2', anims = 'idle,walk,cast,skill,ult,hurt,death,victory,dash', dirs = DIRS.join(','), res = '1'] = process.argv;
const s = Number(res);
const k = Number(scale), rows = who.split(',').flatMap((w) => anims.split(',').flatMap((a) => dirs.split(',').map((d) => [w as keyof typeof MAGE_ART, a as Anim, d as Dir] as const)));
const cell = 80 * s, X0 = 8 * s, Y0 = 6 * s, cols = Math.max(...rows.map((r) => ANIMS[r[1]]));
const img = new Img(cols * cell * k, rows.length * cell * k);
img.rect(0, 0, img.w, img.h, hex('#5d8a55'));
rows.forEach(([w, a, d], j) => {
  for (let f = 0; f < ANIMS[a]; f++) {
    const fr = layer(s);
    MAGE_ART[w](fr, d, pose(a, f));
    for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) {
      const i = ((y + Y0) * FRAME * s + x + X0) * 4;
      if (fr.d[i + 3]) img.rect((f * cell + x) * k, (j * cell + y) * k, k, k, [fr.d[i]!, fr.d[i + 1]!, fr.d[i + 2]!, fr.d[i + 3]!]);
    }
  }
});
img.save(out);
