import 'dotenv/config';
import { Client, PrivateKey, AccountId } from '@hiero-ledger/sdk';

export const HASHSCAN = 'https://hashscan.io/testnet';
export const MIRROR = 'https://testnet.mirrornode.hedera.com/api/v1';

export function assertTestnet() {
  const network = process.env.HEDERA_NETWORK || 'testnet';
  if (network !== 'testnet') {
    throw new Error(`Sello only runs on Hedera testnet (HEDERA_NETWORK=${network}).`);
  }
}

// Accepts DER, or raw hex (ECDSA first, then ED25519).
export function parseKey(raw) {
  if (!raw) throw new Error('Missing private key');
  const s = raw.trim();
  if (s.startsWith('30')) return PrivateKey.fromStringDer(s);
  try {
    return PrivateKey.fromStringECDSA(s);
  } catch {
    return PrivateKey.fromStringED25519(s);
  }
}

export function operator() {
  if (!process.env.OPERATOR_ID || !process.env.OPERATOR_KEY) {
    throw new Error('Set OPERATOR_ID and OPERATOR_KEY in .env (see .env.example).');
  }
  return { id: AccountId.fromString(process.env.OPERATOR_ID), key: parseKey(process.env.OPERATOR_KEY) };
}

export function makeClient() {
  assertTestnet();
  const op = operator();
  return Client.forTestnet().setOperator(op.id, op.key);
}

export const ALIASES = {
  artist: 'Lucía Ferrer (artista)',
  buyerA: 'Galería Andes',
  buyerB: 'Martín (coleccionista)',
};
export const ARTIST_NAME = 'Lucía Ferrer';

const ENV_PREFIX = { artist: 'ARTIST', buyerA: 'BUYER_A', buyerB: 'BUYER_B' };

// Custodial demo accounts. Keys stay on the server and are never sent to the browser.
export function demoAccounts() {
  const out = {};
  for (const [k, prefix] of Object.entries(ENV_PREFIX)) {
    const id = process.env[`${prefix}_ID`];
    const key = process.env[`${prefix}_KEY`];
    if (id && key) out[k] = { key: k, alias: ALIASES[k], id: AccountId.fromString(id), privateKey: parseKey(key) };
  }
  return out;
}

export function publicAccount(acc) {
  return acc ? { key: acc.key, alias: acc.alias, accountId: acc.id.toString() } : null;
}

export function txUrl(txId) {
  return `${HASHSCAN}/transaction/${txId}`;
}

// SDK "0.0.1@123.456" -> mirror "0.0.1-123-456"
export function toMirrorTxId(txId) {
  const [acc, ts] = String(txId).split('@');
  return `${acc}-${ts.replace('.', '-')}`;
}
