// End-to-end proof on Hedera testnet: mint -> primary sale (100 HBAR) -> resale (200 HBAR).
// Asserts ownership, the 97/3 split, the 10% + 1% HTS royalties and the HCS event order via Mirror Node.
import { demoAccounts, operator, txUrl, toMirrorTxId, HASHSCAN } from '../server/config.js';
import { createArtwork, sellArtwork, transferArtwork } from '../server/service.js';
import { getClient } from '../server/hedera.js';
import { getNft, getTransaction, topicEvents, assessedTo } from '../server/mirror.js';

const HBAR = 100_000_000n;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function retry(label, fn, tries = 15) {
  for (let i = 0; i < tries; i++) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await sleep(2000);
  }
  throw new Error(`Timed out waiting for Mirror Node: ${label}`);
}

function check(cond, msg) {
  if (!cond) {
    console.error(`FAIL ${msg}`);
    process.exitCode = 1;
  } else {
    console.log(`PASS ${msg}`);
  }
}

const acc = demoAccounts();
const artist = acc.artist.id.toString();
const buyerB = acc.buyerB.id.toString();
const platform = operator().id.toString();
const tokenId = process.env.TOKEN_ID;

console.log('1) Minting certificate...');
const minted = await createArtwork({
  title: 'Viñedo al atardecer', technique: 'Óleo sobre tela', year: 2025, size: '60x80 cm',
  imageUrl: 'https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?w=800', test: true,
});
console.log(`   serial ${minted.serial}  ${minted.hashscanUrl}`);

console.log('2) Primary sale artist -> Galería Andes (100 HBAR)...');
const sale = await sellArtwork(String(minted.serial), { to: 'buyerA', priceHbar: 100 });
console.log(`   ${sale.hashscanUrl}`);

console.log('3) Resale Galería Andes -> Martín (200 HBAR)...');
const resale = await sellArtwork(String(minted.serial), { to: 'buyerB', priceHbar: 200 });
console.log(`   ${resale.hashscanUrl}`);

console.log('4) Verifying on Mirror Node...');
const nft = await retry('owner', async () => {
  const n = await getNft(tokenId, minted.serial);
  return n?.account_id === buyerB ? n : null;
});
check(nft.account_id === buyerB, `Buyer B (${buyerB}) owns NFT ${tokenId} #${minted.serial}`);

const saleTx = await retry('sale tx', () => getTransaction(toMirrorTxId(sale.txId)));
const net = (tx, id) => tx.transfers.filter((t) => t.account === id).reduce((s, t) => s + BigInt(t.amount), 0n);
check(net(saleTx, artist) === 97n * HBAR, `Artist received 97 HBAR from the primary sale (got ${Number(net(saleTx, artist)) / 1e8})`);
check(net(saleTx, platform) === 3n * HBAR, `Platform received 3 HBAR fee from the primary sale (got ${Number(net(saleTx, platform)) / 1e8})`);

const resaleTx = await retry('resale tx', () => getTransaction(toMirrorTxId(resale.txId)));
check(assessedTo(resaleTx, artist) === 20n * HBAR, `HTS royalty: artist received 20 HBAR (10% of 200) — ${Number(assessedTo(resaleTx, artist)) / 1e8}`);
check(assessedTo(resaleTx, platform) === 2n * HBAR, `HTS royalty: platform received 2 HBAR (1% of 200) — ${Number(assessedTo(resaleTx, platform)) / 1e8}`);

const events = await retry('HCS events', async () => {
  const evs = (await topicEvents(process.env.TOPIC_ID)).filter((e) => e.tokenId === tokenId && e.serial === minted.serial);
  return evs.length >= 3 ? evs : null;
});
check(events.map((e) => e.type).join(',') === 'MINT,SALE,RESALE', `HCS log in order: ${events.map((e) => e.type).join(' -> ')}`);

console.log('5) Gift transfer Martín -> Galería Andes WITHOUT payment...');
const gift = await transferArtwork(String(minted.serial), { to: 'buyerA' });
console.log(`   ${gift.hashscanUrl}`);
const giftTx = await retry('gift tx', () => getTransaction(toMirrorTxId(gift.txId)));
check(assessedTo(giftTx, artist) === 5n * HBAR, `HTS fallback fee: artist received 5 HBAR on an unpaid transfer — ${Number(assessedTo(giftTx, artist)) / 1e8}`);

console.log('\nHashScan links:');
console.log(`  Mint:    ${txUrl(minted.txId)}`);
console.log(`  Sale:    ${txUrl(sale.txId)}`);
console.log(`  Resale:  ${txUrl(resale.txId)}`);
console.log(`  Gift:    ${txUrl(gift.txId)}`);
console.log(`  NFT:     ${HASHSCAN}/token/${tokenId}/${minted.serial}`);
console.log(`  Topic:   ${HASHSCAN}/topic/${process.env.TOPIC_ID}`);
console.log(`  Verify:  ${minted.verifyUrl}`);
console.log(process.exitCode ? '\nE2E FAILED' : '\nE2E PASSED');
getClient().close();
