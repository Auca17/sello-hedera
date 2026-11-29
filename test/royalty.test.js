import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRIMARY_PLATFORM_FEE_PCT,
  ROYALTY_ARTIST_PCT,
  ROYALTY_PLATFORM_PCT,
} from '../server/hedera.js';

const TINYBARS_PER_HBAR = 100_000_000n;
const tinybars = (hbar) => BigInt(hbar) * TINYBARS_PER_HBAR;
const hbar = (t) => Number(t) / Number(TINYBARS_PER_HBAR);

test('fee percentages match the documented business model', () => {
  assert.equal(PRIMARY_PLATFORM_FEE_PCT, 3n);
  assert.equal(ROYALTY_ARTIST_PCT, 10n);
  assert.equal(ROYALTY_PLATFORM_PCT, 1n);
});

test('primary sale split: 100 ℏ -> 97 ℏ artist, 3 ℏ platform', () => {
  // Same integer math as sell() in server/hedera.js.
  const total = tinybars(100);
  const fee = (total * PRIMARY_PLATFORM_FEE_PCT) / 100n;
  const sellerGets = total - fee;
  assert.equal(hbar(fee), 3);
  assert.equal(hbar(sellerGets), 97);
  assert.equal(fee + sellerGets, total); // no dust lost to rounding
});

test('resale split: 200 ℏ -> 178 ℏ seller, 20 ℏ artist royalty, 2 ℏ platform', () => {
  // On a resale HTS deducts the royalties from the seller's proceeds.
  const total = tinybars(200);
  const artistFee = (total * ROYALTY_ARTIST_PCT) / 100n;
  const platformFee = (total * ROYALTY_PLATFORM_PCT) / 100n;
  const sellerGets = total - artistFee - platformFee;
  assert.equal(hbar(artistFee), 20);
  assert.equal(hbar(platformFee), 2);
  assert.equal(hbar(sellerGets), 178);
  assert.equal(artistFee + platformFee + sellerGets, total);
});
