// Application use cases: combine Hedera writes (hedera.js) with Mirror Node reads (mirror.js).
import crypto from 'node:crypto';
import { demoAccounts, publicAccount, txUrl, toMirrorTxId, HASHSCAN, operator, ARTIST_NAME } from './config.js';
import { mintArtwork, sell, currentOwner, tokenId } from './hedera.js';
import { topicEvents, getTransaction, assessedTo, listNfts, getNft } from './mirror.js';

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
  if (types.includes('RESALE')) return 'resold';
  if (types.includes('SALE')) return 'sold';
  return 'artist';
}

async function royaltiesFor(events, serialFilter) {
  const artistId = demoAccounts().artist.id.toString();
  const resales = events.filter((e) => e.type === 'RESALE' && (serialFilter == null || e.serial === serialFilter));
  const txs = await Promise.all(resales.map((e) => getTransaction(toMirrorTxId(e.txId)).catch(() => null)));
  const tinybars = txs.reduce((sum, tx) => sum + assessedTo(tx, artistId), 0n);
  return Number(tinybars) / 1e8;
}

export async function listArtworks() {
  const tid = process.env.TOKEN_ID;
  const events = (await topicEvents(process.env.TOPIC_ID)).filter((e) => e.tokenId === tid);
  const idx = await artworkIndex(events);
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

export async function verify(tokenIdStr, serialStr) {
  const serial = Number.parseInt(serialStr, 10);
  if (tokenIdStr !== process.env.TOKEN_ID || !Number.isInteger(serial) || serial < 1) return null;
  const events = (await topicEvents(process.env.TOPIC_ID)).filter((e) => e.tokenId === tokenIdStr && e.serial === serial);
  const idx = await artworkIndex(events);
  const artwork = idx.get(serial);
  const nft = await getNft(tokenIdStr, serial).catch(() => null);
  if (!artwork && !nft) return null;
  if (nft?.deleted) return null;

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
