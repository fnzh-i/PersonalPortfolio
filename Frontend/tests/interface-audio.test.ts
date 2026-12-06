import test from 'node:test';
import assert from 'node:assert/strict';
import { createMechanicalTick, mechanicalTickPreset, soundConfig } from '../src/app/config/soundConfig.ts';
import { InterfaceAudio } from '../src/app/services/interfaceAudio.ts';

test('approved deterministic 39ms waveform stays bounded and decays quickly', () => {
  for (const rate of [44100, 48000, 96000]) {
    const samples = createMechanicalTick(rate);
    assert.equal(samples.length, Math.floor(rate * 0.039));
    assert.deepEqual(samples, createMechanicalTick(rate));
    assert.equal(Math.abs(samples[0]), 0);
    assert.ok(samples.every(Number.isFinite));
    assert.ok(Math.max(...samples.map(Math.abs)) < 1);
    const energy = (start: number, end: number) => samples.slice(start * rate, end * rate).reduce((sum, n) => sum + n * n, 0);
    assert.ok(energy(0.025, 0.039) < energy(0, 0.014) * 0.01);
  }
  assert.equal(mechanicalTickPreset.frequency, 1080);
  assert.equal(mechanicalTickPreset.cutoff, 2800);
  assert.equal(soundConfig.masterGain, 0.20);
});

test('one context and buffer, global cooldown, immediate mute and cleanup', async () => {
  let contexts = 0, buffers = 0, started = 0, stopped = 0, disconnected = 0;
  let now = 1000;
  const originalPerformance = globalThis.performance;
  Object.defineProperty(globalThis, 'performance', { configurable: true, value: { now: () => now } });
  class Node {
    gain = { value: 0, setValueAtTime() {} }; frequency = { value: 0 }; Q = { value: 0 };
    onended: (() => void) | null = null;
    connect() {} disconnect() { disconnected++; }
    start() { started++; } stop() { stopped++; }
  }
  class Context {
    state = 'suspended'; sampleRate = 48000; currentTime = 0; destination = {};
    constructor() { contexts++; }
    createBuffer() { buffers++; return { copyToChannel() {} }; }
    createBiquadFilter() { return new Node(); } createGain() { return new Node(); }
    createBufferSource() { return new Node(); }
    async resume() { this.state = 'running'; }
    async suspend() { this.state = 'suspended'; }
    async close() { this.state = 'closed'; }
  }
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { AudioContext: Context } });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { hidden: false } });
  const engine = new InterfaceAudio();
  assert.equal(await engine.activate(), false);
  engine.setEnabled(true);
  assert.equal(await engine.activate(), true);
  await engine.activate();
  engine.play(); engine.play();
  assert.equal(started, 1); assert.equal(contexts, 1); assert.equal(buffers, 1);
  now += 64;
  engine.play(); assert.equal(started, 1);
  now += 1;
  engine.play(); assert.equal(started, 2); // At 65ms the next current interaction is eligible.
  engine.setEnabled(false); engine.play();
  assert.equal(started, 2); assert.equal(stopped, 2);
  assert.ok(disconnected > 0);
  engine.dispose();
  engine.setEnabled(true); await engine.activate();
  assert.equal(contexts, 2); // Strict Mode can set up again after cleanup.
  engine.hide(); engine.play();
  assert.equal(started, 2);
  engine.dispose();
  Object.defineProperty(globalThis, 'performance', { configurable: true, value: originalPerformance });
});
