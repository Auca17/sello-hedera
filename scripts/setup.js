// Idempotent testnet setup: demo accounts, HCS provenance topic, NFT collection with royalties.
// Stores every created ID/key in .env so re-runs reuse them.
import fs from 'node:fs';
import {
  PrivateKey, Hbar, AccountCreateTransaction, TopicCreateTransaction, TokenCreateTransaction,
  TokenType, TokenSupplyType, CustomRoyaltyFee, CustomFixedFee, TokenAssociateTransaction,
} from '@hiero-ledger/sdk';
import { makeClient, operator, HASHSCAN, ARTIST_NAME, demoAccounts } from '../server/config.js';

const ENV_FILE = '.env';

function setEnv(name, value) {
  process.env[name] = value;
  let text = fs.existsSync(ENV_FILE) ? fs.readFileSync(ENV_FILE, 'utf8') : '';
  const re = new RegExp(`^${name}=.*$`, 'm');
  text = re.test(text) ? text.replace(re, `${name}=${value}`) : `${text.trimEnd()}\n${name}=${value}\n`;
  fs.writeFileSync(ENV_FILE, text);
}

const client = makeClient();
const op = operator();

async function ensureAccount(prefix, initialHbar) {
  if (process.env[`${prefix}_ID`] && process.env[`${prefix}_KEY`]) {
    console.log(`= ${prefix} reused ${process.env[`${prefix}_ID`]}`);
    return;
  }
  const key = PrivateKey.generateECDSA();
  const res = await new AccountCreateTransaction()
    .setECDSAKeyWithAlias(key)
    .setInitialBalance(new Hbar(initialHbar))
    .execute(client);
  const { accountId } = await res.getReceipt(client);
  setEnv(`${prefix}_ID`, accountId.toString());
  setEnv(`${prefix}_KEY`, key.toStringDer());
  console.log(`+ ${prefix} created ${accountId}  ${HASHSCAN}/account/${accountId}`);
}

await ensureAccount('ARTIST', 20);
await ensureAccount('BUYER_A', 300);
await ensureAccount('BUYER_B', 300);
const acc = demoAccounts();

if (!process.env.TOPIC_ID) {
  const res = await new TopicCreateTransaction()
    .setTopicMemo('Sello provenance log')
    .setSubmitKey(op.key.publicKey)
    .execute(client);
  const { topicId } = await res.getReceipt(client);
  setEnv('TOPIC_ID', topicId.toString());
  console.log(`+ HCS topic ${topicId}  ${HASHSCAN}/topic/${topicId}`);
} else {
  console.log(`= TOPIC reused ${process.env.TOPIC_ID}`);
}

if (!process.env.TOKEN_ID) {
  // The artist is the treasury: primary sales are fee-exempt; resales pay royalties.
  const royaltyArtist = new CustomRoyaltyFee()
    .setNumerator(10).setDenominator(100)
    .setFeeCollectorAccountId(acc.artist.id)
    .setFallbackFee(new CustomFixedFee().setHbarAmount(new Hbar(5)));
  const royaltyPlatform = new CustomRoyaltyFee()
    .setNumerator(1).setDenominator(100)
    .setFeeCollectorAccountId(op.id);
  const tx = new TokenCreateTransaction()
    .setTokenName(`Sello · ${ARTIST_NAME}`)
    .setTokenSymbol('SELLO')
    .setTokenMemo('Sello: certificados vivos para obras de arte')
    .setTokenType(TokenType.NonFungibleUnique)
    .setDecimals(0).setInitialSupply(0)
    .setSupplyType(TokenSupplyType.Finite).setMaxSupply(1000)
    .setTreasuryAccountId(acc.artist.id)
    .setAdminKey(op.key.publicKey)
    .setSupplyKey(op.key.publicKey)
    .setCustomFees([royaltyArtist, royaltyPlatform])
    // Token create with custom fees costs ~USD 2 (≈40 HBAR); the SDK default cap is lower.
    .setMaxTransactionFee(new Hbar(60))
    .freezeWith(client);
  await tx.sign(acc.artist.privateKey);
  const { tokenId } = await (await tx.execute(client)).getReceipt(client);
  setEnv('TOKEN_ID', tokenId.toString());
  console.log(`+ NFT collection ${tokenId}  ${HASHSCAN}/token/${tokenId}`);

  for (const buyer of [acc.buyerA, acc.buyerB]) {
    const assoc = new TokenAssociateTransaction()
      .setAccountId(buyer.id).setTokenIds([tokenId]).freezeWith(client);
    await assoc.sign(buyer.privateKey);
    await (await assoc.execute(client)).getReceipt(client);
    console.log(`+ ${buyer.alias} associated with ${tokenId}`);
  }
} else {
  console.log(`= TOKEN reused ${process.env.TOKEN_ID}`);
}

console.log('\nSetup done. IDs saved in .env');
client.close();
