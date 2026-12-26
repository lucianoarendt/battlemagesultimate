// Os magos lado a lado: em cima o retrato, embaixo a arena ampliada. Uso: npx tsx tools/art/sheet.ts <saida.png>
import { MAGE_IDS } from '@bm/sim';
import { MAGE_ART } from './mages/index.ts';
import { FRAME, layer } from './parts.ts';
import { pose } from './pose.ts';
import { Img, hex } from './raster.ts';

const W = FRAME * 3, img = new Img(MAGE_IDS.length * W, W + 200);
img.rect(0, 0, img.w, img.h, hex('#1a1428'));
MAGE_IDS.forEach((id, i) => {
  const big = layer(3);
  MAGE_ART[id](big, 'down', pose('idle', 0));
  img.blit(big, i * W, 0);
  (['down', 'side', 'up'] as const).forEach((d, j) => {
    const fr = layer();
    MAGE_ART[id](fr, d, pose('idle', 1));
    for (let y = 0; y < 82; y++) for (let x = 0; x < 48; x++) {
      const o = ((y + 14) * FRAME + x + 24) * 4;
      if (fr.d[o + 3]) img.rect(i * W + j * 96 + x * 2, W + 20 + y * 2, 2, 2, [fr.d[o]!, fr.d[o + 1]!, fr.d[o + 2]!, fr.d[o + 3]!]);
    }
  });
});
img.save(process.argv[2] ?? 'magos.png');
