import test from 'node:test';
import assert from 'node:assert/strict';
import { PrivateKey } from '@hiero-ledger/sdk';
import { toMirrorTxId, txUrl, parseKey, assertTestnet, HASHSCAN } from '../server/config.js';

const DER_ED25519 =
  '302e020100300506032b657004220420db484b828e64b2d8f12ce3c0a0e93a0b8cce7af1bb8f39c97732394482538e10';
const RAW_ECDSA = '7f109a9e3b0d8ecfba9cc23a3614433ce0fa7ddcc80f2a8f10b222179a5a80d6';

// Runs fn with env patched, always restoring the previous value afterwards.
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

test('toMirrorTxId converts SDK id to mirror format', () => {
  assert.equal(
    toMirrorTxId('0.0.11655314@1795911963.655406597'),
    '0.0.11655314-1795911963-655406597',
  );
});

test('toMirrorTxId handles other accounts and timestamps', () => {
  assert.equal(toMirrorTxId('0.0.1@2.3'), '0.0.1-2-3');
});

test('txUrl builds a testnet HashScan link', () => {
  const txId = '0.0.11655314@1795911963.655406597';
  assert.equal(txUrl(txId), `${HASHSCAN}/transaction/${txId}`);
});

test('parseKey accepts a DER-encoded key (starts with 30)', () => {
  const key = parseKey(DER_ED25519);
  assert.ok(key instanceof PrivateKey);
  assert.equal(key.toStringDer(), DER_ED25519);
});

test('parseKey accepts a raw ECDSA hex key', () => {
  const key = parseKey(RAW_ECDSA);
  assert.ok(key instanceof PrivateKey);
  assert.equal(key.toStringRaw().toLowerCase(), RAW_ECDSA);
});

test('parseKey trims surrounding whitespace', () => {
  const key = parseKey(`  ${RAW_ECDSA}\n`);
  assert.ok(key instanceof PrivateKey);
});

test('parseKey throws on invalid input', () => {
  assert.throws(() => parseKey('not-a-key'));
  assert.throws(() => parseKey('zz30'));
});

test('parseKey throws on missing key', () => {
  assert.throws(() => parseKey(''), /Missing private key/);
  assert.throws(() => parseKey(undefined), /Missing private key/);
});

test('assertTestnet passes on testnet and when unset', () => {
  withEnv('HEDERA_NETWORK', 'testnet', () => assert.doesNotThrow(() => assertTestnet()));
  withEnv('HEDERA_NETWORK', undefined, () => assert.doesNotThrow(() => assertTestnet()));
});

test('assertTestnet throws on mainnet and other networks', () => {
  withEnv('HEDERA_NETWORK', 'mainnet', () =>
    assert.throws(() => assertTestnet(), /testnet/));
  withEnv('HEDERA_NETWORK', 'previewnet', () =>
    assert.throws(() => assertTestnet(), /HEDERA_NETWORK=previewnet/));
});
