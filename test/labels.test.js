import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyUrlFor, labelPng } from '../server/labels.js';

function withEnv(name, value, fn) {
  const prev = process.env[name];
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
  try {
    return fn();
  } finally {
    if (prev === undefined) delete process.env[name];
    else process.env[name] = prev;
  }
}

test('verifyUrlFor uses PUBLIC_BASE_URL and strips a trailing slash', () => {
  withEnv('PUBLIC_BASE_URL', 'https://sello-hedera.vercel.app/', () => {
    assert.equal(
      verifyUrlFor('0.0.11655320', 1),
      'https://sello-hedera.vercel.app/obra/0.0.11655320/1',
    );
  });
});

test('verifyUrlFor defaults to localhost when PUBLIC_BASE_URL is unset', () => {
  withEnv('PUBLIC_BASE_URL', undefined, () => {
    assert.equal(verifyUrlFor('0.0.1', 7), 'http://localhost:3000/obra/0.0.1/7');
  });
});

test('labelPng returns a PNG buffer', async () => {
  const buf = await labelPng('https://sello-hedera.vercel.app/obra/0.0.1/1');
  assert.ok(Buffer.isBuffer(buf));
  assert.ok(buf.length > 100);
  // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
  assert.deepEqual([...buf.subarray(0, 4)], [0x89, 0x50, 0x4e, 0x47]);
});
