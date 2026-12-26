// Codificador de GIF animado, sem dependências. Cada quadro é RGB em base64.
import { writeFileSync } from 'node:fs';

export function saveGif(out: string, frames: readonly string[], W: number, H: number, FPS: number): void {
  const rgb = frames.map((f) => Buffer.from(f, 'base64'));
  // Paleta única: as 255 cores mais usadas em 4 bits por canal; o resto vai para a mais próxima. 255 = "igual ao quadro anterior".
  const count = new Map<number, [number, number, number, number]>();
  const key = (r: number, g: number, b: number): number => ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
  for (const f of rgb) for (let i = 0; i < f.length; i += 3) {
    const k = key(f[i]!, f[i + 1]!, f[i + 2]!), c = count.get(k);
    if (c) { c[0]++; c[1] += f[i]!; c[2] += f[i + 1]!; c[3] += f[i + 2]!; } else count.set(k, [1, f[i]!, f[i + 1]!, f[i + 2]!]);
  }
  const pal = [...count.values()].sort((a, b) => b[0] - a[0]).slice(0, 255).map(([n, r, g, b]) => [r / n, g / n, b / n].map(Math.round) as [number, number, number]);
  const near = new Map<number, number>();
  const index = (r: number, g: number, b: number): number => {
    const k = key(r, g, b); let best = near.get(k);
    if (best === undefined) { let d = Infinity; best = 0; pal.forEach((p, i) => { const e = (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2; if (e < d) { d = e; best = i; } }); near.set(k, best); }
    return best;
  };

  function lzw(px: Uint8Array): Buffer<ArrayBuffer> {
    const bytes: number[] = []; let acc = 0, bits = 0, size = 9, next = 258, dict = new Map<number, number>();
    const put = (c: number): void => { acc |= c << bits; bits += size; while (bits >= 8) { bytes.push(acc & 255); acc >>>= 8; bits -= 8; } };
    put(256);
    let cur = px[0]!;
    for (let i = 1; i < px.length; i++) {
      const k = (cur << 8) | px[i]!, hit = dict.get(k);
      if (hit !== undefined) { cur = hit; continue; }
      put(cur); dict.set(k, next++); cur = px[i]!;
      if (next - 1 === 1 << size && size < 12) size++;
      if (next === 4096) { put(256); dict = new Map(); next = 258; size = 9; }
    }
    put(cur); put(257); if (bits) bytes.push(acc & 255);
    const parts: Buffer<ArrayBuffer>[] = [];
    for (let i = 0; i < bytes.length; i += 255) { const b = bytes.slice(i, i + 255); parts.push(Buffer.from([b.length, ...b])); }
    return Buffer.concat([Buffer.from([8]), ...parts, Buffer.from([0])]);
  }
  const u16 = (v: number): number[] => [v & 255, v >> 8];
  const chunks = [Buffer.from('GIF89a'), Buffer.from([...u16(W), ...u16(H), 0xf7, 0, 0]), Buffer.from(Array.from({ length: 256 }, (_, i) => pal[i] ?? [0, 0, 0]).flat()), Buffer.from([0x21, 0xff, 11, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0])];
  let last: Uint8Array | null = null;
  for (const f of rgb) {
    const px = new Uint8Array(W * H), diff = new Uint8Array(W * H);
    for (let i = 0; i < px.length; i++) { px[i] = index(f[i * 3]!, f[i * 3 + 1]!, f[i * 3 + 2]!); diff[i] = last && last[i] === px[i] ? 255 : px[i]!; }
    chunks.push(Buffer.from([0x21, 0xf9, 4, 0b101, ...u16(100 / FPS), 255, 0, 0x2c, 0, 0, 0, 0, ...u16(W), ...u16(H), 0]), lzw(diff));
    last = px;
  }
  writeFileSync(out, Buffer.concat([...chunks, Buffer.from([0x3b])]));
  console.log(`${out}: ${rgb.length} quadros`);
}
