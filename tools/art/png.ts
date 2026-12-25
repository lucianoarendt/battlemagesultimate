import { crc32, deflateSync } from 'node:zlib';

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]), out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

/** PNG com paleta de até 256 cores (metade do tamanho em pixel art), ou RGBA quando não couber. */
export function encodePng(w: number, h: number, rgba: Uint8Array): Buffer {
  const px = new Uint32Array(rgba.buffer, rgba.byteOffset, w * h), index = new Map<number, number>();
  for (const c of px) if (!index.has(c)) { index.set(c, index.size); if (index.size > 256) break; }
  const indexed = index.size <= 256, bpp = indexed ? 1 : 4;
  const raw = Buffer.alloc((w * bpp + 1) * h);
  for (let y = 0; y < h; y++) {
    const at = y * (w * bpp + 1) + 1;
    if (indexed) for (let x = 0; x < w; x++) raw[at + x] = index.get(px[y * w + x]!)!;
    else raw.set(rgba.subarray(y * w * 4, (y + 1) * w * 4), at);
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = indexed ? 3 : 6;
  const chunks = [chunk('IHDR', head)];
  if (indexed) {
    const cols = [...index.keys()].map((c) => [c & 255, (c >> 8) & 255, (c >> 16) & 255, c >>> 24]);
    chunks.push(chunk('PLTE', Buffer.from(cols.flatMap((c) => c.slice(0, 3)))), chunk('tRNS', Buffer.from(cols.map((c) => c[3]!))));
  }
  chunks.push(chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ...chunks]);
}
