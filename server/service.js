// Application use cases: combine Hedera writes (hedera.js) with Mirror Node reads (mirror.js).
import crypto from 'node:crypto';
import { demoAccounts, publicAccount, txUrl, toMirrorTxId, HASHSCAN, operator, ARTIST_NAME } from './config.js';
import { mintArtwork, sell, giftTransfer, currentOwner, tokenId, submitEvent, PRIMARY_PLATFORM_FEE_PCT } from './hedera.js';
import { checkOfficial } from './registry.js';

const FALLBACK_FEE_HBAR = 5;
import { topicEvents, getTransaction, assessedTo, listNfts, getNft, getToken } from './mirror.js';

// Recently minted artworks, so they appear before the Mirror Node catches up.
const recent = new Map();

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function baseUrl() {
  return (process.env.PUBLIC_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
}

function accountByIdStr(id) {
  return Object.values(demoAccounts()).find((a) => a.id.toString() === id) || null;
}

function aliasOf(id) {
  if (!id) return null;
  if (id === operator().id.toString()) return 'Sello';
  return accountByIdStr(id)?.alias || id;
}

function ownerView(id) {
  const acc = accountByIdStr(id);
  return acc ? publicAccount(acc) : { accountId: id, alias: id, key: null };
}

export function getConfig() {
  const acc = demoAccounts();
  return {
    network: 'testnet',
    tokenId: process.env.TOKEN_ID || null,
    topicId: process.env.TOPIC_ID || null,
    hashscanBase: HASHSCAN,
    accounts: ['artist', 'buyerA', 'buyerB'].map((k) => publicAccount(acc[k])).filter(Boolean),
    platform: { alias: 'Sello', accountId: operator().id.toString() },
  };
}

function cleanStr(v, max) {
  if (typeof v !== 'string') return '';
  return v.trim().slice(0, max);
}

export async function createArtwork(body) {
  const artwork = {
    title: cleanStr(body.title, 80),
    technique: cleanStr(body.technique, 60),
    year: Number.parseInt(body.year, 10),
    size: cleanStr(body.size, 30),
    imageUrl: cleanStr(body.imageUrl, 400),
    artist: ARTIST_NAME,
    ...(body.test === true ? { test: true } : {}),
  };
  if (!artwork.title) throw new HttpError(400, 'El título es obligatorio.');
  if (!Number.isInteger(artwork.year) || artwork.year < 1000 || artwork.year > 2100) {
    throw new HttpError(400, 'El año no es válido.');
  }
  if (artwork.imageUrl && !/^https?:\/\//.test(artwork.imageUrl)) {
    throw new HttpError(400, 'La URL de la foto tiene que empezar con http:// o https://');
  }
  const artworkId = crypto.randomBytes(6).toString('hex');
  const metadataUri = `${baseUrl()}/m/${artworkId}`;
  const { serial, txId } = await mintArtwork({ artworkId, metadataUri, artwork });
  const tid = tokenId().toString();
  recent.set(serial, { artworkId, serial, tokenId: tid, ...artwork, createdAt: new Date().toISOString(), mintTxId: txId });
  return {
    artworkId, tokenId: tid, serial, txId,
    hashscanUrl: txUrl(txId),
    verifyUrl: `${baseUrl()}/obra/${tid}/${serial}`,
  };
}

/** Artworks indexed by serial, rebuilt from the HCS MINT events (+ fresh local mints). */
/**
 * Gallery curation: test pieces are hidden by a HIDE event on the HCS topic (or flagged test at mint).
 * Hidden pieces still verify normally by QR; they are only left out of the gallery, listing and stats.
 */
function curated(events) {
  const hidden = new Set(events.filter((e) => e.type === 'HIDE' || (e.type === 'MINT' && e.artwork?.test)).map((e) => e.serial));
  return events.filter((e) => e.type !== 'HIDE' && !hidden.has(e.serial));
}

async function artworkIndex(events) {
  const tid = process.env.TOKEN_ID;
  const map = new Map();
  for (const ev of events) {
    if (ev.type === 'MINT' && ev.tokenId === tid) {
      map.set(ev.serial, {
        artworkId: ev.artworkId, serial: ev.serial, tokenId: ev.tokenId, ...ev.artwork,
        createdAt: new Date(Number(ev.consensusTimestamp.split('.')[0]) * 1000).toISOString(),
        mintTxId: ev.txId,
      });
    }
  }
  for (const [serial, a] of recent) if (!map.has(serial)) map.set(serial, a);
  return map;
}

export async function getMetadata(artworkId) {
  const events = await topicEvents(process.env.TOPIC_ID);
  const idx = await artworkIndex(events);
  const a = [...idx.values()].find((x) => x.artworkId === artworkId);
  if (!a) throw new HttpError(404, 'No encontramos esta obra.');
  return {
    name: a.title,
    creator: a.artist,
    description: `${a.title} — ${a.technique}, ${a.year}, ${a.size}. Certificado de autenticidad emitido por Sello.`,
    image: a.imageUrl || undefined,
    type: 'image/jpeg',
    properties: { technique: a.technique, year: a.year, size: a.size, verifyUrl: `${baseUrl()}/obra/${a.tokenId}/${a.serial}` },
  };
}

function statusOf(events, serial) {
  const types = events.filter((e) => e.serial === serial).map((e) => e.type);
  if (types.includes('RESALE') || types.includes('TRANSFER')) return 'resold';
  if (types.includes('SALE')) return 'sold';
  return 'artist';
}

// Events whose transaction carries HTS custom fees (royalty or fallback fee).
const ROYALTY_EVENTS = new Set(['RESALE', 'TRANSFER']);

async function royaltiesFor(events, serialFilter) {
  const artistId = demoAccounts().artist.id.toString();
  const resales = events.filter((e) => ROYALTY_EVENTS.has(e.type) && (serialFilter == null || e.serial === serialFilter));
  const txs = await Promise.all(resales.map((e) => getTransaction(toMirrorTxId(e.txId)).catch(() => null)));
  const tinybars = txs.reduce((sum, tx) => sum + assessedTo(tx, artistId), 0n);
  return Number(tinybars) / 1e8;
}

export async function listArtworks() {
  const tid = process.env.TOKEN_ID;
  const events = curated((await topicEvents(process.env.TOPIC_ID)).filter((e) => e.tokenId === tid));
  const idx = await artworkIndex(events);
  for (const [serial, a] of idx) if (a.test) idx.delete(serial);
  const nfts = await listNfts(tid).catch(() => []);
  const owners = new Map(nfts.map((n) => [n.serial_number, n.account_id]));
  const artistId = demoAccounts().artist.id.toString();
  const artworks = [...idx.values()]
    .sort((a, b) => b.serial - a.serial)
    .map((a) => ({
      ...a,
      owner: ownerView(owners.get(a.serial) || artistId),
      status: statusOf(events, a.serial),
    }));
  return { artworks, royaltiesTotalHbar: await royaltiesFor(events, null) };
}

// One VERIFY event per viewer and certificate every 10 minutes (keeps HCS costs and spam down).
const VERIFY_THROTTLE_MS = 10 * 60_000;
const lastVerify = new Map();

function shouldLogVerify(viewer, serial) {
  if (!viewer) return false;
  const key = `${viewer}|${serial}`;
  const now = Date.now();
  if (now - (lastVerify.get(key) || 0) < VERIFY_THROTTLE_MS) return false;
  lastVerify.set(key, now);
  if (lastVerify.size > 5000) lastVerify.clear();
  return true;
}

const NON_TIMELINE = new Set(['HIDE', 'VERIFY']);
// VERIFY events submitted by this instance, keyed by serial -> Set of ts (until the Mirror Node indexes them).
const pendingVerifies = new Map();

export async function verify(tokenIdStr, serialStr, { viewer } = {}) {
  const serial = Number.parseInt(serialStr, 10);
  if (!/^0\.0\.\d+$/.test(tokenIdStr) || !Number.isInteger(serial) || serial < 1) return null;
  if (tokenIdStr !== process.env.TOKEN_ID) return verifyForeign(tokenIdStr, serial);
  const registryPromise = checkOfficial(tokenIdStr);
  const serialEvents = (await topicEvents(process.env.TOPIC_ID)).filter((e) => e.tokenId === tokenIdStr && e.serial === serial);
  const mirrorVerifies = serialEvents.filter((e) => e.type === 'VERIFY');
  const indexed = new Set(mirrorVerifies.map((e) => e.ts));
  const pending = pendingVerifies.get(serial) || new Set();
  for (const ts of pending) if (indexed.has(ts)) pending.delete(ts);
  let verifications = mirrorVerifies.length + pending.size;
  const events = serialEvents.filter((e) => !NON_TIMELINE.has(e.type));
  const idx = await artworkIndex(events);
  const artwork = idx.get(serial);
  const nft = await getNft(tokenIdStr, serial).catch(() => null);
  if (!artwork && !nft) return null;
  if (nft?.deleted) return null;

  if (shouldLogVerify(viewer, serial)) {
    // Log the verification on HCS; don't let a slow submit block the page for long.
    const ts = Date.now();
    const logged = submitEvent({ type: 'VERIFY', tokenId: tokenIdStr, serial, ts }).then(() => true, () => false);
    const ok = await Promise.race([logged, new Promise((r) => setTimeout(() => r(false), 2500))]);
    if (ok) {
      pending.add(ts);
      pendingVerifies.set(serial, pending);
      verifications += 1;
    }
  }

  const ownerId = nft?.account_id || demoAccounts().artist.id.toString();
  const timeline = events.map((e) => ({
    type: e.type,
    from: e.type === 'MINT' ? null : aliasOf(e.from),
    to: aliasOf(e.to),
    priceHbar: e.priceHbar ?? null,
    txId: e.txId,
    hashscanUrl: txUrl(e.txId),
    consensusTimestamp: e.consensusTimestamp,
  }));
  if (!timeline.length && artwork) {
    timeline.push({ type: 'MINT', from: null, to: aliasOf(demoAccounts().artist.id.toString()), priceHbar: null,
      txId: artwork.mintTxId, hashscanUrl: txUrl(artwork.mintTxId), consensusTimestamp: null });
  }
  return {
    found: true,
    artwork: artwork ? {
      title: artwork.title, technique: artwork.technique, year: artwork.year, size: artwork.size,
      imageUrl: artwork.imageUrl, artist: artwork.artist,
    } : null,
    tokenId: tokenIdStr,
    serial,
    owner: ownerView(ownerId),
    timeline,
    royaltiesPaidHbar: await royaltiesFor(events, serial),
    verifications,
    registry: await registryPromise,
    hashscan: { token: `${HASHSCAN}/token/${tokenIdStr}/${serial}`, topic: `${HASHSCAN}/topic/${process.env.TOPIC_ID}` },
  };
}

export async function sellArtwork(serialStr, body) {
  const serial = Number.parseInt(serialStr, 10);
  const price = Number(body.priceHbar);
  if (!Number.isInteger(serial) || serial < 1) throw new HttpError(400, 'Número de serie inválido.');
  if (!Number.isInteger(price) || price < 1 || price > 10000) {
    throw new HttpError(400, 'El precio tiene que ser un número entero entre 1 y 10000 ℏ.');
  }
  const accounts = demoAccounts();
  const buyer = accounts[body.to];
  if (!buyer || body.to === 'artist') throw new HttpError(400, 'Comprador inválido.');

  let ownerId;
  try {
    ownerId = await currentOwner(serial);
  } catch {
    throw new HttpError(404, 'No encontramos ese certificado.');
  }
  const seller = accountByIdStr(ownerId);
  if (!seller) throw new HttpError(400, 'El dueño actual no es una cuenta de la demo.');
  if (seller.id.toString() === buyer.id.toString()) throw new HttpError(400, 'El comprador ya es el dueño de la obra.');

  const { type, txId, split } = await sell({ serial, seller, buyer, priceHbar: price });
  return {
    type, txId, hashscanUrl: txUrl(txId),
    from: publicAccount(seller), to: publicAccount(buyer), priceHbar: price, split,
  };
}

async function ownedDemoAccount(serial) {
  let ownerId;
  try {
    ownerId = await currentOwner(serial);
  } catch {
    throw new HttpError(404, 'No encontramos ese certificado.');
  }
  const owner = accountByIdStr(ownerId);
  if (!owner) throw new HttpError(400, 'El dueño actual no es una cuenta de la demo.');
  return owner;
}

export async function transferArtwork(serialStr, body) {
  const serial = Number.parseInt(serialStr, 10);
  if (!Number.isInteger(serial) || serial < 1) throw new HttpError(400, 'Número de serie inválido.');
  const accounts = demoAccounts();
  const to = accounts[body.to];
  if (!to || body.to === 'artist') throw new HttpError(400, 'Destinatario inválido.');
  const from = await ownedDemoAccount(serial);
  if (from.key === 'artist') throw new HttpError(400, 'La artista vende desde "Vender": la primera venta no paga regalía.');
  if (from.id.toString() === to.id.toString()) throw new HttpError(400, 'El destinatario ya es el dueño de la obra.');
  const { txId } = await giftTransfer({ serial, from, to });
  return { type: 'TRANSFER', txId, hashscanUrl: txUrl(txId), from: publicAccount(from), to: publicAccount(to), fallbackFeeHbar: FALLBACK_FEE_HBAR };
}

export async function getStats() {
  const tid = process.env.TOKEN_ID;
  const all = await topicEvents(process.env.TOPIC_ID);
  const events = curated(all.filter((e) => e.tokenId === tid));
  const count = (t) => events.filter((e) => e.type === t).length;
  const platformId = operator().id.toString();
  const feeTxs = await Promise.all(events.filter((e) => ROYALTY_EVENTS.has(e.type))
    .map((e) => getTransaction(toMirrorTxId(e.txId)).catch(() => null)));
  const platformRoyalties = feeTxs.reduce((s, tx) => s + assessedTo(tx, platformId), 0n);
  const primaryFees = events.filter((e) => e.type === 'SALE')
    .reduce((s, e) => s + (BigInt(e.priceHbar) * 100_000_000n * 3n) / 100n, 0n);
  return {
    artworks: count('MINT'),
    sales: count('SALE'),
    resales: count('RESALE'),
    transfers: count('TRANSFER'),
    verifications: count('VERIFY'),
    volumeHbar: events.reduce((s, e) => s + (e.priceHbar || 0), 0),
    royaltiesHbar: await royaltiesFor(events, null),
    platformHbar: Number(platformRoyalties + primaryFees) / 1e8,
    topicMessages: all.length,
  };
}

/**
 * A certificate from ANOTHER collection: if the NFT exists on Hedera but its collection is not in the
 * SelloRegistry smart contract, it is flagged as counterfeit (even if it copies the artist's name).
 */
async function verifyForeign(tokenIdStr, serial) {
  const [token, nft, registry] = await Promise.all([
    getToken(tokenIdStr).catch(() => null),
    getNft(tokenIdStr, serial).catch(() => null),
    checkOfficial(tokenIdStr),
  ]);
  if (!token || token.type !== 'NON_FUNGIBLE_UNIQUE' || !nft || nft.deleted) return null;
  if (registry?.official) return null; // Another official Sello collection: not served by this instance yet.
  return {
    found: true,
    counterfeit: true,
    tokenId: tokenIdStr,
    serial,
    tokenName: token.name,
    owner: ownerView(nft.account_id),
    artwork: null,
    timeline: [],
    royaltiesPaidHbar: 0,
    registry: registry || { official: false },
    hashscan: { token: `${HASHSCAN}/token/${tokenIdStr}/${serial}` },
  };
}

const tsToIso = (ts) => new Date(Number(String(ts).split('.')[0]) * 1000).toISOString();

/** Latest curated events on the HCS topic, newest first. */
export async function getActivity(limit = 20) {
  const tid = process.env.TOKEN_ID;
  const events = curated((await topicEvents(process.env.TOPIC_ID)).filter((e) => e.tokenId === tid));
  const idx = await artworkIndex(events);
  return {
    events: events.slice(-Math.min(Math.max(limit, 1), 50)).reverse().map((e) => ({
      type: e.type,
      serial: e.serial,
      title: idx.get(e.serial)?.title || null,
      imageUrl: idx.get(e.serial)?.imageUrl || null,
      from: e.from ? aliasOf(e.from) : null,
      to: e.to ? aliasOf(e.to) : null,
      priceHbar: e.priceHbar ?? null,
      consensusTimestamp: e.consensusTimestamp,
      hashscanUrl: e.txId ? txUrl(e.txId) : `${HASHSCAN}/topic/${process.env.TOPIC_ID}`,
    })),
  };
}

/** Artist income over time: 97 % of primary sales + HTS royalties/fallback fees read from the Mirror Node. */
export async function getEarnings() {
  const tid = process.env.TOKEN_ID;
  const artistId = demoAccounts().artist.id.toString();
  const events = curated((await topicEvents(process.env.TOPIC_ID)).filter((e) => e.tokenId === tid));
  const idx = await artworkIndex(events);
  const feeEvents = events.filter((e) => ROYALTY_EVENTS.has(e.type));
  const txs = await Promise.all(feeEvents.map((e) => getTransaction(toMirrorTxId(e.txId)).catch(() => null)));
  const royaltyByTx = new Map(feeEvents.map((e, i) => [e.txId, Number(assessedTo(txs[i], artistId)) / 1e8]));

  let cumulative = 0;
  let royalties = 0;
  let primary = 0;
  const points = [];
  for (const e of events) {
    let amount = 0;
    let kind;
    if (e.type === 'SALE') {
      amount = (e.priceHbar * (100 - Number(PRIMARY_PLATFORM_FEE_PCT))) / 100;
      kind = 'primary';
      primary += amount;
    } else if (ROYALTY_EVENTS.has(e.type)) {
      amount = royaltyByTx.get(e.txId) || 0;
      kind = 'royalty';
      royalties += amount;
    } else continue;
    if (!amount) continue;
    cumulative += amount;
    points.push({
      ts: tsToIso(e.consensusTimestamp), kind, amountHbar: amount, cumulativeHbar: Math.round(cumulative * 1e8) / 1e8,
      title: idx.get(e.serial)?.title || null, serial: e.serial,
    });
  }
  return { artist: ARTIST_NAME, totalHbar: cumulative, royaltiesHbar: royalties, primaryHbar: primary, points };
}

/** Lightweight artwork lookup for link previews (no Hedera writes, no VERIFY logging). */
export async function artworkPreview(tokenIdStr, serialStr) {
  const serial = Number.parseInt(serialStr, 10);
  if (tokenIdStr !== process.env.TOKEN_ID || !Number.isInteger(serial)) return null;
  const events = (await topicEvents(process.env.TOPIC_ID)).filter((e) => e.tokenId === tokenIdStr && e.serial === serial);
  return (await artworkIndex(events)).get(serial) || null;
}
