// Ouve a música sem alto-falante: desenha cada arranjo fora do tempo real, confere as notas com a partitura, mede e grava.
// Uso, com `npm run dev` no ar: npx tsx tools/listen.ts <pasta> [segundos] [url]. Sem segundos, uma volta inteira e o começo da seguinte.
// TAKES=menu,gelo escolhe quais.
// Grava <nome>.wav, <nome>.png (espectrograma) e, com SAMPLES=1, um trecho curto em .m4a.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [, , out = 'test-results/musica', seconds = '0', url = 'http://localhost:5173'] = process.argv;
interface Heard { name: string; peak: number; rms: number; quietest: number; loudest: number; jump: number; seam: number; right: number; total: number; over: number; small: number; lows: number; busy: number; mix: [string, number][]; wrong: string; clip: string; dc: number; pcm: string; image: string }
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env['E2E_CHANNEL'] ?? 'msedge' });
const page = await browser.newPage();
await page.addInitScript('globalThis.__name = (f) => f'); // o tsx embrulha funções com isto
await page.goto(`${url}/favicon.png`); // uma página sem o jogo: salvar um arquivo não a recarrega no meio da medição
const takes = [['menu', 0], ['floresta', 1], ['cripta', 2], ['vulcao', 3], ['gelo', 4]] as const, only = process.env['TAKES']?.split(',');
for (const [name, index] of takes) if (!only || only.includes(name)) {
  const r: Heard = await page.evaluate(async ({ name, index, asked, sample }) => {
    const path = '/src/audio/song.ts', sheet = '/src/audio/score.ts';
    const { FAMILIES, Song, arrangement, hall, whiteNoise } = await import(/* @vite-ignore */ path) as typeof import('../apps/client/src/audio/song.ts');
    const { LENGTH, hertz, midi, startOf, voiceOf } = await import(/* @vite-ignore */ sheet) as typeof import('../apps/client/src/audio/score.ts');
    const rate = 44100, how = arrangement(index), begin = 0.3, loop = LENGTH * how.eighth, secs = asked || Math.ceil(begin + loop + 12);
    const render = async (mute?: 'lead' | 'back', solo?: string): Promise<AudioBuffer> => {
      const ctx = new OfflineAudioContext(2, rate * secs, rate), dry = ctx.createGain(), wet = ctx.createGain(), room = hall(ctx), comp = ctx.createDynamicsCompressor();
      dry.gain.value = wet.gain.value = 1.1; // o volume da música no máximo
      if (mute || solo) { dry.connect(ctx.destination); room.connect(ctx.destination); } else { dry.connect(comp); room.connect(comp); comp.connect(ctx.destination); }
      wet.connect(room);
      const song = new Song(ctx, dry, wet, whiteNoise(ctx), how, 0, 0.5); if (mute) song[mute].gain.value = 0; if (solo) for (const f of FAMILIES) if (f !== solo) song.parts[f].gain.value = 0;
      // Agenda aos poucos, como no jogo.
      for (let t = 0; t < secs - 0.5; t += 0.5) void ctx.suspend(t).then(() => { song.schedule(t + 2.6); void ctx.resume(); });
      return ctx.startRendering();
    };
    const began = performance.now(), buf = await render(), spent = (performance.now() - began) / 1000, only = (await render('back')).getChannelData(0), rest = (await render('lead')).getChannelData(0), L = buf.getChannelData(0), R = buf.getChannelData(1);
    // Afinação: em cada nota da melodia, qual das alturas possíveis é a mais forte na mistura completa?
    const power = (d: Float32Array, at: number, n: number, f: number): number => { let c = 0, s = 0; for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n), x = (d[at + i] ?? 0) * w, p = (2 * Math.PI * f * i) / rate; c += x * Math.cos(p); s += x * Math.sin(p); } return Math.hypot(c, s) / n; };
    let right = 0, total = 0, louder = 0; const misses: string[] = [];
    for (const [step, [note, len]] of voiceOf('lead')) {
      const m = midi(note) + how.shift, at = Math.round((begin + (step + len * 0.3) * how.eighth) * rate), n = Math.round(Math.min(0.2, Math.max(0.1, len * 0.6 * how.eighth)) * rate); // janela curta: o vibrato espalha a nota numa longa
      if (at + n > L.length) continue;
      let best = 0, heard = 0; for (let k = 69 + how.shift; k <= 89 + how.shift; k++) { const v = power(L, at, n, hertz(k)); if (v > best) { best = v; heard = k; } }
      total++; if (heard === m) right++; else misses.push(`${note}@${step} ouvi ${heard - how.shift}`);
      louder += 20 * Math.log10(power(only, at, n, hertz(m)) / (Math.max(...[-2, -1, 0, 1, 2].map((q) => power(rest, at, n, hertz(m + q)))) + 1e-9));
    }
    // Caixinha de celular: sem nada abaixo de 350 Hz, quanto a melodia ainda fica acima do resto, enquanto ela toca. E quanto da energia está abaixo de 120 Hz.
    const pass = async (d: Float32Array, type: BiquadFilterType, f: number): Promise<Float32Array> => { const c = new OfflineAudioContext(1, d.length, rate), b = c.createBuffer(1, d.length, rate), s = c.createBufferSource(); b.copyToChannel(new Float32Array(d), 0); s.buffer = b; let o: AudioNode = s; for (let i = 0; i < 2; i++) { const q = c.createBiquadFilter(); q.type = type; q.frequency.value = f; o = o.connect(q); } o.connect(c.destination); s.start(); return (await c.startRendering()).getChannelData(0); };
    const energy = (d: Float32Array, a = 0, b = d.length): number => { let e = 0; for (let i = a; i < b; i++) e += d[i]! ** 2; return e; };
    const thin = [await pass(only, 'highpass', 350), await pass(rest, 'highpass', 350)] as const; let up = 0, under = 0;
    for (const [step, [, len]] of voiceOf('lead')) { const a = Math.round((begin + step * how.eighth) * rate), b = Math.min(L.length, a + Math.round(len * how.eighth * rate)); up += energy(thin[0], a, b); under += energy(thin[1], a, b); }
    const small = 10 * Math.log10(up / under), lows = energy(await pass(L, 'lowpass', 120)) / energy(L);
    // Quanto cada família soa enquanto a flauta toca, em dB, já com a sala.
    const mix: [string, number][] = [];
    for (const f of FAMILIES) { const d = (await render(undefined, f)).getChannelData(0); let e = 0, n = 0; for (const [step, [, len]] of voiceOf('lead')) { const a = Math.round((begin + step * how.eighth) * rate), b = Math.min(d.length, a + Math.round(len * how.eighth * rate)); if (b > a) { e += energy(d, a, b); n += b - a; } } mix.push([f, 10 * Math.log10(e / n + 1e-12)]); }
    // Emenda: o maior degrau em volta da volta da música, comparado com o maior da música toda.
    let seam = 0; const turn = Math.round((begin + loop) * rate); for (let i = turn - rate / 10; i < turn + rate / 10 && i < L.length; i++) seam = Math.max(seam, Math.abs(L[i]! - L[i - 1]!));
    // Trecho para ouvir: menu do começo do tema; luta do fim do tema até a ponte.
    let clip = '';
    if (sample) {
      const live = new AudioContext(), out = live.createMediaStreamDestination(), src = live.createBufferSource(), g = live.createGain(), from = begin + startOf(index ? 'resposta' : 'tema') * how.eighth, long = (index ? 192 : 120) * how.eighth;
      src.buffer = buf; src.connect(g).connect(out); g.gain.setValueAtTime(0, live.currentTime); g.gain.linearRampToValueAtTime(1, live.currentTime + 0.4); g.gain.setValueAtTime(1, live.currentTime + long - 2); g.gain.linearRampToValueAtTime(0, live.currentTime + long);
      const rec = new MediaRecorder(out.stream, { mimeType: 'audio/mp4;codecs=mp4a.40.2', audioBitsPerSecond: 160_000 }), parts: Blob[] = []; rec.ondataavailable = (e) => parts.push(e.data);
      rec.start(); src.start(0, from); await new Promise((ok) => setTimeout(ok, long * 1000)); await new Promise((ok) => { rec.onstop = ok; rec.stop(); });
      const raw = new Uint8Array(await new Blob(parts).arrayBuffer()); for (let i = 0; i < raw.length; i += 32768) clip += String.fromCharCode(...raw.subarray(i, i + 32768)); clip = btoa(clip);
    }
    let peak = 0, sum = 0, jump = 0, dc = 0, quietest = 9, loudest = 0;
    const pcm = new Int16Array(L.length * 2);
    for (let i = 0; i < L.length; i++) {
      const l = L[i]!, q = R[i]!; peak = Math.max(peak, Math.abs(l), Math.abs(q)); sum += l * l; dc += l;
      if (i) jump = Math.max(jump, Math.abs(l - L[i - 1]!));
      pcm[i * 2] = Math.max(-1, Math.min(1, l)) * 32767; pcm[i * 2 + 1] = Math.max(-1, Math.min(1, q)) * 32767;
    }
    for (let s = 1; s < secs - 1; s++) { let e = 0; for (let i = s * rate; i < (s + 1) * rate; i++) e += L[i]! ** 2; const v = Math.sqrt(e / rate); quietest = Math.min(quietest, v); loudest = Math.max(loudest, v); }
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
    return { name, seam, right, total, over: louder / total, small, lows, busy: spent / secs, mix, wrong: misses.slice(0, 6).join(', '), clip, peak, rms: Math.sqrt(sum / L.length), quietest, loudest, jump, dc: dc / L.length, pcm: btoa(s), image: c.toDataURL().split(',')[1]! };
  }, { name, index, asked: Number(seconds), sample: !!process.env['SAMPLES'] });
  const data = Buffer.from(r.pcm, 'base64'), head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(44100, 24); head.writeUInt32LE(176400, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(data.length, 40);
  writeFileSync(`${out}/${name}.wav`, Buffer.concat([head, data])); writeFileSync(`${out}/${name}.png`, Buffer.from(r.image, 'base64'));
  if (r.clip) writeFileSync(`${out}/${name}.m4a`, Buffer.from(r.clip, 'base64'));
  const db = (v: number): string => (20 * Math.log10(v + 1e-9)).toFixed(1);
  const lvl = Object.fromEntries(r.mix) as Record<string, number>, sum = (...v: number[]): number => 10 * Math.log10(v.reduce((n, x) => n + 10 ** (x / 10), 0));
  console.log(`${name.padEnd(16)} ${r.mix.map(([f, v]) => `${f} ${v.toFixed(1)}`).join(' · ')} · sopro sobre a harpa ${(sum(lvl['flauta']!, lvl['coro']!) - lvl['harpa']!).toFixed(1)} dB`);
  console.log(`${name.padEnd(16)} pico ${db(r.peak)} dB · médio ${db(r.rms)} dB · 1 s mais baixo ${db(r.quietest)} · mais alto ${db(r.loudest)} · maior degrau ${r.jump.toFixed(3)} (na volta ${r.seam.toFixed(3)}) · DC ${r.dc.toFixed(5)}\n${''.padEnd(16)} notas certas ${r.right}/${r.total} · melodia ${r.over.toFixed(1)} dB acima do fundo (${r.small.toFixed(1)} em caixa pequena) · graves ${(r.lows * 100).toFixed(0)}% · processador ${(r.busy * 100).toFixed(1)}%${r.wrong && ` · ${r.wrong}`}`);
}
await browser.close();
