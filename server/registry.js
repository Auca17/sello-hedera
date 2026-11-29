// Read side of the SelloRegistry smart contract, via the Mirror Node's free eth_call simulation.
import { Interface } from 'ethers';
import { TokenId, ContractId } from '@hiero-ledger/sdk';
import { MIRROR, HASHSCAN } from './config.js';

const iface = new Interface(['function isOfficial(address token) view returns (bool official, string artist, uint64 registeredAt)']);
const cache = new Map();
const TTL_MS = 60_000;

export async function checkOfficial(tokenIdStr) {
  const registryId = process.env.REGISTRY_ID;
  if (!registryId) return null;
  const hit = cache.get(tokenIdStr);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  try {
    const data = iface.encodeFunctionData('isOfficial', [`0x${TokenId.fromString(tokenIdStr).toEvmAddress()}`]);
    const res = await fetch(`${MIRROR}/contracts/call`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ data, to: `0x${ContractId.fromString(registryId).toEvmAddress()}`, block: 'latest', estimate: false }),
    });
    if (!res.ok) return null;
    const { result } = await res.json();
    const [official, artist] = iface.decodeFunctionResult('isOfficial', result);
    const value = official
      ? { official: true, artist, contractId: registryId, hashscanUrl: `${HASHSCAN}/contract/${registryId}` }
      : { official: false, contractId: registryId, hashscanUrl: `${HASHSCAN}/contract/${registryId}` };
    cache.set(tokenIdStr, { at: Date.now(), value });
    return value;
  } catch {
    return null;
  }
}
