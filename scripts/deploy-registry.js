// Compiles and deploys the SelloRegistry smart contract, then registers the official collection.
// Idempotent: reuses REGISTRY_ID from .env if present. Run: npm run registry
import fs from 'node:fs';
import solc from 'solc';
import {
  ContractCreateFlow, ContractExecuteTransaction, ContractFunctionParameters, TokenId, Hbar,
} from '@hiero-ledger/sdk';
import { HASHSCAN, ARTIST_NAME } from '../server/config.js';
import { getClient } from '../server/hedera.js';

function setEnv(name, value) {
  process.env[name] = value;
  let text = fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8') : '';
  const re = new RegExp(`^${name}=.*$`, 'm');
  text = re.test(text) ? text.replace(re, `${name}=${value}`) : `${text.trimEnd()}\n${name}=${value}\n`;
  fs.writeFileSync('.env', text);
}

const client = getClient();

if (!process.env.REGISTRY_ID) {
  const source = fs.readFileSync('contracts/SelloRegistry.sol', 'utf8');
  const input = {
    language: 'Solidity',
    sources: { 'SelloRegistry.sol': { content: source } },
    settings: { evmVersion: 'paris', optimizer: { enabled: true, runs: 200 }, outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } } },
  };
  const out = JSON.parse(solc.compile(JSON.stringify(input)));
  const errors = (out.errors || []).filter((e) => e.severity === 'error');
  if (errors.length) throw new Error(errors.map((e) => e.formattedMessage).join('\n'));
  const compiled = out.contracts['SelloRegistry.sol'].SelloRegistry;
  fs.writeFileSync('contracts/SelloRegistry.abi.json', JSON.stringify(compiled.abi, null, 2));

  const res = await new ContractCreateFlow()
    .setBytecode(compiled.evm.bytecode.object)
    .setGas(1_000_000)
    .execute(client);
  const { contractId } = await res.getReceipt(client);
  setEnv('REGISTRY_ID', contractId.toString());
  console.log(`+ SelloRegistry deployed ${contractId}  ${HASHSCAN}/contract/${contractId}`);
} else {
  console.log(`= SelloRegistry reused ${process.env.REGISTRY_ID}`);
}

const tokenAddress = TokenId.fromString(process.env.TOKEN_ID).toEvmAddress();
const reg = await new ContractExecuteTransaction()
  .setContractId(process.env.REGISTRY_ID)
  .setGas(200_000)
  .setMaxTransactionFee(new Hbar(5))
  .setFunction('register', new ContractFunctionParameters().addAddress(tokenAddress).addString(ARTIST_NAME))
  .execute(client);
await reg.getReceipt(client);
console.log(`+ Registered ${process.env.TOKEN_ID} (${ARTIST_NAME})  ${HASHSCAN}/transaction/${reg.transactionId}`);
client.close();
