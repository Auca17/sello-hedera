import { MIRROR } from './config.js';

async function get(path) {
  const res = await fetch(`${MIRROR}${path}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Mirror Node ${res.status} on ${path}`);
  return res.json();
}

export async function getToken(tokenId) {
  return get(`/tokens/${tokenId}`);
}

export async function getNft(tokenId, serial) {
  return get(`/tokens/${tokenId}/nfts/${serial}`);
}

export async function listNfts(tokenId) {
  const out = [];
  let next = `/tokens/${tokenId}/nfts?limit=100`;
  while (next) {
    const page = await get(next);
    if (!page) break;
    out.push(...page.nfts);
    next = page.links?.next ? page.links.next.replace('/api/v1', '') : null;
  }
  return out;
}

export async function getTransaction(mirrorTxId) {
  const data = await get(`/transactions/${mirrorTxId}`);
  return data?.transactions?.[0] || null;
}

/** All Sello events in the HCS topic, decoded and in consensus order. */
export async function topicEvents(topicId) {
  const out = [];
  let next = `/topics/${topicId}/messages?limit=100&order=asc`;
  while (next) {
    const page = await get(next);
    if (!page) break;
    for (const m of page.messages) {
      try {
        const ev = JSON.parse(Buffer.from(m.message, 'base64').toString('utf8'));
        if (ev.app === 'sello') out.push({ ...ev, consensusTimestamp: m.consensus_timestamp, sequence: m.sequence_number });
      } catch {
        // Ignore non-JSON messages.
      }
    }
    next = page.links?.next ? page.links.next.replace('/api/v1', '') : null;
  }
  return out;
}

/** Royalty fees (tinybars) assessed to `collector` in a transaction. */
export function assessedTo(tx, collector) {
  return (tx?.assessed_custom_fees || [])
    .filter((f) => f.collector_account_id === collector && !f.token_id)
    .reduce((sum, f) => sum + BigInt(f.amount), 0n);
}
