// Run with Vite serving locally. Uses the same synthesis and Web Audio filter as production.
import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined });
try {
  const page = await browser.newPage();
  await page.goto(process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:5173');
  const samples = await page.evaluate(async () => {
    const modulePath = '/src/app/config/soundConfig.ts';
    const { createMechanicalTick, mechanicalTickPreset: p, soundConfig } = await import(modulePath);
    const context = new OfflineAudioContext(1, 48000 * 1.4, 48000);
    const buffer = context.createBuffer(1, Math.floor(p.duration * context.sampleRate), context.sampleRate);
    buffer.copyToChannel(createMechanicalTick(context.sampleRate), 0);
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = p.cutoff; filter.Q.value = p.filterQ;
    const gain = context.createGain(); gain.gain.value = soundConfig.masterGain;
    filter.connect(gain); gain.connect(context.destination);
    for (const time of [0.12, 0.6, 1.08]) {
      const source = context.createBufferSource(); source.buffer = buffer; source.connect(filter); source.start(time);
    }
    return Array.from((await context.startRendering()).getChannelData(0));
  });
  const wav = Buffer.alloc(44 + samples.length * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(48000, 24); wav.writeUInt32LE(96000, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((sample, i) => wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample)) * 32767), 44 + i * 2));
  await writeFile(new URL('../../previews/muted-mechanical-tick.wav', import.meta.url), wav);
  console.log(`Rendered three production-gain ticks: ${samples.length} samples at 48 kHz.`);
} finally { await browser.close(); }
