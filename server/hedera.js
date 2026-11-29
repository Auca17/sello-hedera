import {
  Hbar, TokenMintTransaction, TransferTransaction, TopicMessageSubmitTransaction,
  TokenNftInfoQuery, NftId, TokenId, TransactionId,
} from '@hiero-ledger/sdk';
import { makeClient, operator, demoAccounts } from './config.js';

let client;
export function getClient() {
  if (!client) client = makeClient();
  return client;
}

const TINYBARS_PER_HBAR = 100_000_000n;
export const PRIMARY_PLATFORM_FEE_PCT = 3n;
export const ROYALTY_ARTIST_PCT = 10n;
export const ROYALTY_PLATFORM_PCT = 1n;

export function tokenId() {
  if (!process.env.TOKEN_ID) throw new Error('TOKEN_ID missing: run `npm run setup` first.');
  return TokenId.fromString(process.env.TOKEN_ID);
}

export async function submitEvent(event) {
  const c = getClient();
  const msg = JSON.stringify({ app: 'sello', v: 1, ts: Date.now(), ...event });
  if (Buffer.byteLength(msg) > 1024) throw new Error('HCS event too large');
  const res = await new TopicMessageSubmitTransaction()
    .setTopicId(process.env.TOPIC_ID)
    .setMessage(msg)
    .execute(c);
  await res.getReceipt(c);
  return res.transactionId.toString();
}

export async function mintArtwork({ artworkId, metadataUri, artwork }) {
  const c = getClient();
  const uri = Buffer.from(metadataUri);
  if (uri.length > 100) throw new Error('NFT metadata pointer exceeds 100 bytes');
  const res = await new TokenMintTransaction().setTokenId(tokenId()).setMetadata([uri]).execute(c);
  const receipt = await res.getReceipt(c);
  const serial = receipt.serials[0].toNumber();
  const txId = res.transactionId.toString();
  const artist = demoAccounts().artist;
  await submitEvent({
    type: 'MINT', tokenId: tokenId().toString(), serial, artworkId, txId,
    to: artist.id.toString(), artwork,
  });
  return { serial, txId };
}

// Reads the owner straight from consensus nodes (no Mirror Node lag).
export async function currentOwner(serial) {
  const c = getClient();
  const [info] = await new TokenNftInfoQuery().setNftId(new NftId(tokenId(), serial)).execute(c);
  const owner = info.accountId.toString();
  // Treasury-held NFTs report the treasury account.
  return owner;
}

function hbarToTinybars(priceHbar) {
  return BigInt(priceHbar) * TINYBARS_PER_HBAR;
}

/**
 * Sells an artwork NFT from its current owner to `buyer` in ONE atomic transfer.
 * - Primary sale (seller = artist/treasury): buyer pays 97% to artist + 3% platform fee.
 * - Resale: buyer pays seller; HTS deducts 10% artist + 1% platform royalties automatically.
 * The buyer is the fee payer.
 */
export async function sell({ serial, seller, buyer, priceHbar }) {
  const c = getClient();
  const op = operator();
  const accounts = demoAccounts();
  const tid = tokenId();
  const total = hbarToTinybars(priceHbar);
  const isPrimary = seller.id.toString() === accounts.artist.id.toString();

  const tx = new TransferTransaction()
    .setTransactionId(TransactionId.generate(buyer.id))
    .addNftTransfer(tid, serial, seller.id, buyer.id)
    .addHbarTransfer(buyer.id, Hbar.fromTinybars((-total).toString()));

  let split;
  if (isPrimary) {
    const fee = (total * PRIMARY_PLATFORM_FEE_PCT) / 100n;
    tx.addHbarTransfer(seller.id, Hbar.fromTinybars((total - fee).toString()));
    tx.addHbarTransfer(op.id, Hbar.fromTinybars(fee.toString()));
    split = { sellerHbar: toHbar(total - fee), artistRoyaltyHbar: 0, platformHbar: toHbar(fee) };
  } else {
    tx.addHbarTransfer(seller.id, Hbar.fromTinybars(total.toString()));
    const artistFee = (total * ROYALTY_ARTIST_PCT) / 100n;
    const platformFee = (total * ROYALTY_PLATFORM_PCT) / 100n;
    split = {
      sellerHbar: toHbar(total - artistFee - platformFee),
      artistRoyaltyHbar: toHbar(artistFee),
      platformHbar: toHbar(platformFee),
    };
  }

  tx.freezeWith(c);
  await tx.sign(seller.privateKey);
  await tx.sign(buyer.privateKey);
  const res = await tx.execute(c);
  await res.getReceipt(c);
  const txId = res.transactionId.toString();
  const type = isPrimary ? 'SALE' : 'RESALE';

  await submitEvent({
    type, tokenId: tid.toString(), serial, txId,
    from: seller.id.toString(), to: buyer.id.toString(), priceHbar: Number(priceHbar),
  });
  return { type, txId, split };
}

/**
 * Transfers the NFT WITHOUT any HBAR payment (gift / off-market deal).
 * Because no fungible value is exchanged, HTS charges the royalty FALLBACK fee to the receiver
 * and pays it to the artist: nobody can move a certified piece and skip the artist.
 */
export async function giftTransfer({ serial, from, to }) {
  const c = getClient();
  const tid = tokenId();
  const tx = new TransferTransaction()
    .setTransactionId(TransactionId.generate(to.id))
    .addNftTransfer(tid, serial, from.id, to.id)
    .freezeWith(c);
  await tx.sign(from.privateKey);
  await tx.sign(to.privateKey);
  const res = await tx.execute(c);
  await res.getReceipt(c);
  const txId = res.transactionId.toString();
  await submitEvent({ type: 'TRANSFER', tokenId: tid.toString(), serial, txId, from: from.id.toString(), to: to.id.toString() });
  return { txId };
}

function toHbar(tinybars) {
  return Number(tinybars) / Number(TINYBARS_PER_HBAR);
}
