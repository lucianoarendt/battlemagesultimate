// Ouve a música sem alto-falante: desenha cada clima fora do tempo real, mede e grava WAV e espectrograma.
// Uso, com `npm run dev` no ar: npx tsx tools/listen.ts <pasta> [segundos] [url]
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [, , out = 'test-results/musica', seconds = '80', url = 'http://localhost:5173'] = process.argv;
interface Heard { name: string; peak: number; rms: number; quietest: number; loudest: number; jump: number; dc: number; pcm: string; image: string }
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env['E2E_CHANNEL'] ?? 'msedge' });
const page = await browser.newPage();
await page.goto(url);
const takes = [['menu', 0, 0], ['floresta', 1, 1], ['cripta', 2, 2], ['vulcao', 3, 3], ['gelo', 4, 4], ['troca-menu-luta', 0, 3]] as const;
for (const [name, from, to] of takes) {
  const r: Heard = await page.evaluate(async ({ name, from, to, secs }) => {
    const path = '/src/audio/wind.ts', { MOODS, Wind, hall, whiteNoise } = await import(/* @vite-ignore */ path) as typeof import('../apps/client/src/audio/wind.ts');
    const rate = 44100, ctx = new OfflineAudioContext(2, rate * secs, rate), dry = ctx.createGain(), wet = ctx.createGain(), room = hall(ctx), comp = ctx.createDynamicsCompressor(), noise = whiteNoise(ctx);
    dry.gain.value = wet.gain.value = 1.1; // o volume da música no máximo
    dry.connect(comp); wet.connect(room); room.connect(comp); comp.connect(ctx.destination);
    let wind = new Wind(ctx, dry, wet, noise, MOODS[from]!, 0, 3.2);
    // Agenda aos poucos, como no jogo, e troca de clima no meio quando os dois são diferentes.
    for (let t = 0; t < secs - 0.5; t += 0.5) void ctx.suspend(t).then(() => {
      if (from !== to && t === Math.floor(secs / 2)) { wind.stop(t, 3.2); wind = new Wind(ctx, dry, wet, noise, MOODS[to]!, t, 3.2); }
      wind.schedule(t + 2.6); void ctx.resume();
    });
    const buf = await ctx.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1);
    let peak = 0, sum = 0, jump = 0, dc = 0, quietest = 9, loudest = 0;
    const pcm = new Int16Array(L.length * 2);
    for (let i = 0; i < L.length; i++) {
      const l = L[i]!, q = R[i]!; peak = Math.max(peak, Math.abs(l), Math.abs(q)); sum += l * l; dc += l;
      if (i) jump = Math.max(jump, Math.abs(l - L[i - 1]!));
      pcm[i * 2] = Math.max(-1, Math.min(1, l)) * 32767; pcm[i * 2 + 1] = Math.max(-1, Math.min(1, q)) * 32767;
    }
    for (let s = 4; s < secs - 1; s++) { let e = 0; for (let i = s * rate; i < (s + 1) * rate; i++) e += L[i]! ** 2; const v = Math.sqrt(e / rate); quietest = Math.min(quietest, v); loudest = Math.max(loudest, v); }
    // Espectrograma: tempo na horizontal, 60 Hz a 8 kHz em escala musical na vertical.
    const W = 1200, H = 320, N = 4096, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d')!, img = g.createImageData(W, H), re = new Float32Array(N), im = new Float32Array(N);
    for (let x = 0; x < W; x++) {
      const at = Math.floor((x / W) * (L.length - N));
      for (let i = 0; i < N; i++) { let j = 0; for (let b = 0; b < 12; b++) j |= ((i >> b) & 1) << (11 - b); re[j] = L[at + i]! * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)); im[j] = 0; }
      for (let size = 2; size <= N; size *= 2) for (let k = 0; k < size / 2; k++) { const a = (-2 * Math.PI * k) / size, wr = Math.cos(a), wi = Math.sin(a); for (let i = k; i < N; i += size) { const j = i + size / 2, tr = re[j]! * wr - im[j]! * wi, ti = re[j]! * wi + im[j]! * wr; re[j] = re[i]! - tr; im[j] = im[i]! - ti; re[i]! += tr; im[i]! += ti; } }
      for (let y = 0; y < H; y++) { const f = 60 * (8000 / 60) ** (1 - y / H), k = Math.round((f * N) / rate), db = 20 * Math.log10(Math.hypot(re[k]!, im[k]!) / N + 1e-7), v = Math.max(0, Math.min(1, (db + 95) / 70)), p = (y * W + x) * 4; img.data[p] = v * 255; img.data[p + 1] = v * v * 200; img.data[p + 2] = Math.sqrt(v) * 150; img.data[p + 3] = 255; }
    }
    g.putImageData(img, 0, 0);
    let s = ''; const bytes = new Uint8Array(pcm.buffer); for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return { name, peak, rms: Math.sqrt(sum / L.length), quietest, loudest, jump, dc: dc / L.length, pcm: btoa(s), image: c.toDataURL().split(',')[1]! };
  }, { name, from, to, secs: Number(seconds) });
  const data = Buffer.from(r.pcm, 'base64'), head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(44100, 24); head.writeUInt32LE(176400, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(data.length, 40);
  writeFileSync(`${out}/${name}.wav`, Buffer.concat([head, data])); writeFileSync(`${out}/${name}.png`, Buffer.from(r.image, 'base64'));
  const db = (v: number): string => (20 * Math.log10(v + 1e-9)).toFixed(1);
  console.log(`${name.padEnd(16)} pico ${db(r.peak)} dB · médio ${db(r.rms)} dB · 1 s mais baixo ${db(r.quietest)} · mais alto ${db(r.loudest)} · maior degrau ${r.jump.toFixed(3)} · DC ${r.dc.toFixed(5)}`);
}
await browser.close();
