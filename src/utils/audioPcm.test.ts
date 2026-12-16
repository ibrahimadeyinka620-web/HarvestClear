import test from 'node:test';
import assert from 'node:assert/strict';
import {
  base64Pcm16ToFloat32,
  float32ToInt16Array,
  pcmFloat32ToBase64,
} from './audioPcm';

test('float32ToInt16Array clamps and scales audio samples cleanly', () => {
  const samples = new Float32Array([-1.5, -1, 0, 0.5, 1, 1.5]);
  const int16 = float32ToInt16Array(samples);

  assert.equal(int16[0], -32768);
  assert.equal(int16[1], -32768);
  assert.equal(int16[2], 0);
  assert.ok(Math.abs(int16[3] - 16384) <= 1);
  assert.equal(int16[4], 32767);
  assert.equal(int16[5], 32767);
});

test('pcmFloat32ToBase64 and base64Pcm16ToFloat32 round-trip PCM audio accurately', () => {
  const original = new Float32Array([0, 0.25, -0.5, 0.75, -1]);
  const encoded = pcmFloat32ToBase64(original);
  const decoded = base64Pcm16ToFloat32(encoded);

  assert.equal(decoded.length, original.length);
  for (let i = 0; i < original.length; i += 1) {
    assert.ok(
      Math.abs(decoded[i] - original[i]) < 0.001,
      `Sample ${i} mismatch: ${decoded[i]} vs ${original[i]}`
    );
  }
});
