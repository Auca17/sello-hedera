import test from 'node:test';
import assert from 'node:assert/strict';
import { assessedTo } from '../server/mirror.js';

const ARTIST = '0.0.1001';
const PLATFORM = '0.0.1002';

test('assessedTo sums only HBAR fees for the given collector', () => {
  const tx = {
    assessed_custom_fees: [
      { amount: 2000000000, collector_account_id: ARTIST, token_id: null }, // 20 ℏ royalty
      { amount: 200000000, collector_account_id: PLATFORM, token_id: null }, // 2 ℏ platform
      { amount: 500000000, collector_account_id: ARTIST, token_id: null }, // 5 ℏ fallback
      { amount: 999, collector_account_id: ARTIST, token_id: '0.0.9999' }, // token fee: ignored
    ],
  };
  const total = assessedTo(tx, ARTIST);
  assert.equal(typeof total, 'bigint');
  assert.equal(total, 2500000000n);
});

test('assessedTo ignores fees collected by other accounts', () => {
  const tx = {
    assessed_custom_fees: [
      { amount: 2000000000, collector_account_id: ARTIST, token_id: null },
      { amount: 200000000, collector_account_id: PLATFORM, token_id: null },
    ],
  };
  assert.equal(assessedTo(tx, PLATFORM), 200000000n);
  assert.equal(assessedTo(tx, '0.0.4242'), 0n);
});

test('assessedTo handles null or malformed transactions', () => {
  assert.equal(assessedTo(null, ARTIST), 0n);
  assert.equal(assessedTo(undefined, ARTIST), 0n);
  assert.equal(assessedTo({}, ARTIST), 0n);
  assert.equal(assessedTo({ assessed_custom_fees: [] }, ARTIST), 0n);
});
