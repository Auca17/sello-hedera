// Tops up the demo buyers so the live demo / e2e never runs out of test HBAR.
// Sources: the artist's surplus above ARTIST_KEEP (custodial demo account), then the operator.
import { Hbar, TransferTransaction } from '@hiero-ledger/sdk';
import { demoAccounts, operator, txUrl, MIRROR } from '../server/config.js';
import { getClient } from '../server/hedera.js';

const TARGET = BigInt(process.env.FUND_TARGET_HBAR || 300) * 100_000_000n;
const ARTIST_KEEP = 30n * 100_000_000n;
const OPERATOR_KEEP = 60n * 100_000_000n;

const client = getClient();
const acc = demoAccounts();
const op = operator();

// Read once from the Mirror Node, then tracked locally (the mirror lags a few seconds).
const cache = new Map();
async function balance(id) {
  const key = id.toString();
  if (!cache.has(key)) {
    const res = await fetch(`${MIRROR}/balances?account.id=${key}`);
    const data = await res.json();
    cache.set(key, BigInt(data.balances?.[0]?.balance ?? 0));
  }
  return cache.get(key);
}

async function move(from, fromKey, to, amount) {
  const tx = new TransferTransaction()
    .addHbarTransfer(from, Hbar.fromTinybars((-amount).toString()))
    .addHbarTransfer(to, Hbar.fromTinybars(amount.toString()))
    .freezeWith(client);
  if (fromKey) await tx.sign(fromKey);
  const res = await tx.execute(client);
  await res.getReceipt(client);
  cache.set(from.toString(), (await balance(from)) - amount);
  cache.set(to.toString(), (await balance(to)) + amount);
  return res.transactionId.toString();
}

for (const buyer of [acc.buyerA, acc.buyerB]) {
  let missing = TARGET - (await balance(buyer.id));
  if (missing <= 0n) {
    console.log(`= ${buyer.alias} already has enough HBAR`);
    continue;
  }
  const artistSpare = (await balance(acc.artist.id)) - ARTIST_KEEP;
  if (artistSpare > 0n) {
    const amt = artistSpare < missing ? artistSpare : missing;
    const id = await move(acc.artist.id, acc.artist.privateKey, buyer.id, amt);
    console.log(`+ ${Number(amt) / 1e8} ℏ artist -> ${buyer.alias}  ${txUrl(id)}`);
    missing -= amt;
  }
  if (missing > 0n) {
    const opSpare = (await balance(op.id)) - OPERATOR_KEEP;
    const amt = opSpare < missing ? opSpare : missing;
    if (amt <= 0n) {
      console.log(`! Operator is low on HBAR: press "Refill" at portal.hedera.com`);
      continue;
    }
    const id = await move(op.id, null, buyer.id, amt);
    console.log(`+ ${Number(amt) / 1e8} ℏ operator -> ${buyer.alias}  ${txUrl(id)}`);
  }
}
for (const [k, a] of Object.entries({ operator: { id: op.id }, ...acc })) {
  console.log(`  ${k.padEnd(8)} ${Number(await balance(a.id)) / 1e8} ℏ`);
}
client.close();
