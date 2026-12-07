import test from 'node:test';
import assert from 'node:assert/strict';
import { amplitude, frequencyRanges, smoothIntensity, audioRailConfig } from '../src/app/config/audioRailConfig.ts';
import { InterfaceAudio } from '../src/app/services/interfaceAudio.ts';

test('RMS separates silence from actual signal and bands follow the marker count', () => {
  assert.equal(amplitude(new Float32Array(1024)), 0);
  assert.ok(Math.abs(amplitude(new Float32Array([0.5, -0.5])) - 0.5) < 1e-6);
  for (const count of [1, 7, 24, 37, 100]) {
    const ranges = frequencyRanges(count, 48000, 512);
    assert.equal(ranges.length, count);
    ranges.forEach(([start, end], i) => {
      assert.ok(start >= 1 && end > start && end <= 512);
      if (i) assert.ok(start >= ranges[i - 1][0]);
    });
    const low = ranges.findIndex(([start, end]) => start <= 4 && end > 4);
    const high = ranges.findIndex(([start, end]) => start <= 150 && end > 150);
    if (count > 7) assert.ok(high > low);
  }
});
test('attack is fast, release gradual, and smoothing is frame-rate independent', () => {
  assert.ok(smoothIntensity(0, 1, 40) > 0.6);
  assert.ok(smoothIntensity(1, 0, 40) > 0.8);
  const once = smoothIntensity(0, 1, 40);
  const twice = smoothIntensity(smoothIntensity(0, 1, 20), 1, 20);
  assert.ok(Math.abs(once - twice) < 1e-10);
  assert.equal(audioRailConfig.maxExpansionPx, 24);
});
test('only successfully played eligible sounds notify pulse listeners', async () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  class Context {
    state = 'running'; sampleRate = 48000; currentTime = 0; destination = {};
    createBuffer() { return { copyToChannel() {} }; }
    createGain() { return { gain: { value: 0, setValueAtTime() {} }, connect() {}, disconnect() {} }; }
    createBufferSource() { return { connect() {}, disconnect() {}, start() {}, stop() {} }; }
    async close() { this.state = 'closed'; }
  }
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { AudioContext: Context } });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { hidden: false } });
  const audio = new InterfaceAudio();
  let pulses = 0;
  const detach = audio.subscribePlayed(() => pulses++);
  try {
    audio.play(); assert.equal(pulses, 0);
    audio.setEnabled(true); await audio.activate();
    audio.play(); audio.play(); assert.equal(pulses, 1);
    audio.play('press'); assert.equal(pulses, 2);
    audio.setEnabled(false); audio.play(); assert.equal(pulses, 2);
    detach();
  } finally {
    audio.dispose();
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    if (originalDocument) Object.defineProperty(globalThis, 'document', originalDocument);
  }
});

test('Spotify uses fresh playback metadata only and procedural values stay smooth and bounded', async () => {
  const { spotifyAmbientActive } = await import('../src/app/services/railSpotify.ts');
  const { ambientIntensity } = await import('../src/app/config/audioRailConfig.ts');
  const now = Date.now();
  const state = { connection: 'live' as const, stale: false, updatedAt: now, data: {
    status: 'online' as const, user: { id: '123', username: 'fixture', displayName: 'Fixture' }, devices: [], activities: [],
    spotify: { song: 'Fixture', artist: 'Fixture', album: 'Fixture', start: now - 1000, end: now + 10000 },
  } };
  assert.equal(spotifyAmbientActive(state, now), true);
  assert.equal(spotifyAmbientActive({ ...state, stale: true }, now), false);
  assert.equal(spotifyAmbientActive({ ...state, connection: 'unavailable' }, now), false);
  assert.equal(spotifyAmbientActive(state, now + 10001), false);
  assert.equal(spotifyAmbientActive({ ...state, updatedAt: now - 300001 }, now), false);
  assert.equal(spotifyAmbientActive({ ...state, data: { ...state.data, spotify: null } }, now), false);
  for (let i = 0; i < 30; i++) {
    const a = ambientIntensity(i, 30, 1000), b = ambientIntensity(i, 30, 1016);
    assert.ok(a >= 0 && a <= 0.65); assert.ok(Math.abs(a - b) < 0.02);
    assert.equal(a, ambientIntensity(i, 30, 1000));
  }
});
