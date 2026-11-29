// Demo of the anti-counterfeit check: a forger creates a collection that COPIES the official name
// ("Sello · <artist>") and mints a fake certificate. It is a real HTS NFT, but it is not in the
// SelloRegistry smart contract, so the verification page flags it as NOT official.
import { TokenCreateTransaction, TokenType, TokenSupplyType, TokenMintTransaction, Hbar } from '@hiero-ledger/sdk';
import { operator, ARTIST_NAME, HASHSCAN } from '../server/config.js';
import { getClient } from '../server/hedera.js';

const client = getClient();
const op = operator();
const base = (process.env.PUBLIC_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');

const create = await new TokenCreateTransaction()
  .setTokenName(`Sello · ${ARTIST_NAME}`)
  .setTokenSymbol('SELLO')
  .setTokenMemo('Counterfeit demo: not registered in SelloRegistry')
  .setTokenType(TokenType.NonFungibleUnique)
  .setDecimals(0).setInitialSupply(0)
  .setSupplyType(TokenSupplyType.Finite).setMaxSupply(10)
  .setTreasuryAccountId(op.id)
  .setSupplyKey(op.key.publicKey)
  .setMaxTransactionFee(new Hbar(40))
  .execute(client);
const { tokenId } = await create.getReceipt(client);
const mint = await new TokenMintTransaction().setTokenId(tokenId).setMetadata([Buffer.from('fake-certificate')]).execute(client);
const { serials } = await mint.getReceipt(client);
const serial = serials[0].toNumber();
console.log(`Fake collection ${tokenId}  ${HASHSCAN}/token/${tokenId}`);
console.log(`Verify (should show NOT official): ${base}/obra/${tokenId}/${serial}`);
client.close();
