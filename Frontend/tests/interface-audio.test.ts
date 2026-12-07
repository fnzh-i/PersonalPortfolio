import { createHash } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBubblePop, soundConfig, soundPreference } from '../src/app/config/soundConfig.ts';
import { InterfaceAudio } from '../src/app/services/interfaceAudio.ts';

test('authentic bubble pop is deterministic and resamples for device audio rates', () => {
  for (const rate of [44100, 48000, 96000]) {
    const samples = createBubblePop(rate);
    assert.equal(samples.length, Math.round(rate * 0.062));
    assert.deepEqual(samples, createBubblePop(rate));
    assert.ok(samples.every(Number.isFinite));
    assert.ok(Math.max(...samples.map(Math.abs)) <= 1);
    assert.ok(samples.some(value => Math.abs(value) > 0.01));
  }
  const samples = createBubblePop(48000);
  const pcm = Buffer.alloc(samples.length * 2);
  samples.forEach((sample, index) => pcm.writeInt16LE(Math.round(sample * 32768), index * 2));
  assert.equal(createHash('sha256').update(pcm).digest('hex'), 'fd5bceafacb53b466e05941a5f2107998cd08d73daabcdfea28ee19558383334');
  assert.equal(soundConfig.profile, 'satisfaction-bubble-pop');
  assert.equal(soundConfig.masterGain, 0.20);
});

test('one context and two buffers, hover and press cooldowns, immediate mute and cleanup', async () => {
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
  assert.equal(started, 1); assert.equal(contexts, 1); assert.equal(buffers, 2);
  now += 64;
  engine.play(); assert.equal(started, 1);
  now += 1;
  engine.play(); assert.equal(started, 2); // At 65ms the next current interaction is eligible.
  engine.play("press"); engine.play("press");
  assert.equal(started, 3); // An immediate press is distinct from hover, but cannot duplicate itself.
  engine.setEnabled(false); engine.play("press");
  assert.equal(started, 3); assert.equal(stopped, 3);
  assert.ok(disconnected > 0);
  engine.dispose();
  engine.setEnabled(true); await engine.activate();
  assert.equal(contexts, 2); // Strict Mode can set up again after cleanup.
  engine.hide(); engine.play();
  assert.equal(started, 3);
  engine.dispose();
  Object.defineProperty(globalThis, 'performance', { configurable: true, value: originalPerformance });
});

test('spacebar recording stays authentic and distinct from the hover pop', () => {
  const samples = createBubblePop(48000, 'press');
  assert.equal(samples.length, 3616);
  const pcm = Buffer.alloc(samples.length * 2);
  samples.forEach((sample, index) => pcm.writeInt16LE(Math.round(sample * 32768), index * 2));
  assert.equal(createHash('sha256').update(pcm).digest('hex'), '86751485f511a95831a7f79a3adf6fe345a0daad459a03a53124ddf10048cd9e');
  for (const rate of [44100, 96000]) {
    const resampled = createBubblePop(rate, 'press');
    assert.equal(resampled.length, Math.round(3616 * rate / 48000));
    assert.ok(resampled.every(sample => Number.isFinite(sample) && Math.abs(sample) <= 1));
  }
});

test('returning restores suspended and interrupted audio, including a pending hide, without enabling muted audio', async () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  let contexts = 0;
  let finishSuspend: (() => void) | undefined;
  const instances: Context[] = [];
  const visibility = { hidden: false };
  class Context {
    state = 'suspended'; sampleRate = 48000; currentTime = 0; destination = {};
    constructor() { contexts++; instances.push(this); }
    createBuffer() { return { copyToChannel() {} }; }
    createGain() { return { gain: { value: 0, setValueAtTime() {} }, connect() {}, disconnect() {} }; }
    async resume() { this.state = 'running'; }
    suspend() { return new Promise<void>(resolve => { finishSuspend = () => { this.state = 'suspended'; resolve(); }; }); }
    async close() { this.state = 'closed'; }
  }
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { AudioContext: Context } });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: visibility });
  const engine = new InterfaceAudio();
  try {
    assert.equal(await engine.restore(), false);
    assert.equal(contexts, 0);
    engine.setEnabled(true);
    assert.equal(await engine.activate(), true);
    visibility.hidden = true;
    engine.hide();
    assert.equal(await engine.restore(), false);
    visibility.hidden = false;
    const returning = engine.restore();
    finishSuspend!();
    assert.equal(await returning, true);
    assert.equal(instances.at(-1)!.state, 'running');
    instances.at(-1)!.state = 'interrupted';
    assert.equal(await engine.restore(), true);
    assert.equal(instances.at(-1)!.state, 'running');
    engine.setEnabled(false);
    instances.at(-1)!.state = 'suspended';
    assert.equal(await engine.restore(), false);
    assert.equal(instances.at(-1)!.state, 'suspended');
    engine.setEnabled(true);
    instances.at(-1)!.state = 'closed';
    assert.equal(await engine.activate(), true);
    assert.equal(contexts, 2);
  } finally {
    engine.dispose();
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow); else Reflect.deleteProperty(globalThis, 'window');
    if (originalDocument) Object.defineProperty(globalThis, 'document', originalDocument); else Reflect.deleteProperty(globalThis, 'document');
  }
});

test('sound defaults on while preserving explicit saved mute and enable preferences', () => {
  assert.equal(soundConfig.enabledByDefault, true);
  assert.equal(soundPreference(null), true);
  assert.equal(soundPreference('invalid'), true);
  assert.equal(soundPreference('true'), true);
  assert.equal(soundPreference('false'), false);
});
