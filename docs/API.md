# Sello API contract

All JSON. Base: same origin as the web app. Express serves `public/` statically.
Ownership and money are always read from the Hedera Mirror Node, never stored locally.

## GET /api/config
```json
{
  "network": "testnet",
  "tokenId": "0.0.123",
  "topicId": "0.0.456",
  "hashscanBase": "https://hashscan.io/testnet",
  "accounts": [
    { "key": "artist", "alias": "Lucía Ferrer (artista)", "accountId": "0.0.1001" },
    { "key": "buyerA", "alias": "Galería Andes", "accountId": "0.0.1002" },
    { "key": "buyerB", "alias": "Martín (coleccionista)", "accountId": "0.0.1003" }
  ],
  "platform": { "alias": "Sello", "accountId": "0.0.999" }
}
```

## POST /api/artworks
Body: `{ "title": "string", "technique": "string", "year": 2025, "size": "60x80 cm", "imageUrl": "https://..." }`
Result 201: `{ "artworkId": "abc123", "tokenId": "0.0.123", "serial": 4, "txId": "0.0.999@1700000000.123456789", "hashscanUrl": "https://hashscan.io/testnet/transaction/...", "verifyUrl": "https://host/obra/0.0.123/4" }`
Errors 400: `{ "error": "message in Spanish" }`

## GET /api/artworks
Result: `{ "artworks": [ { "artworkId", "tokenId", "serial", "title", "technique", "year", "size", "imageUrl", "createdAt", "owner": { "accountId", "alias", "key" }, "status": "artist" | "sold" | "resold" } ], "royaltiesTotalHbar": 20 }`

## POST /api/artworks/:serial/sell
Body: `{ "to": "buyerA" | "buyerB", "priceHbar": 100 }` (integer 1–10000). The seller is the current owner.
Result 200: `{ "type": "SALE" | "RESALE", "txId", "hashscanUrl", "from": {...account}, "to": {...account}, "priceHbar": 100, "split": { "sellerHbar": 89, "artistRoyaltyHbar": 10, "platformHbar": 1 } }`

## GET /api/verify/:tokenId/:serial
Result 200:
```json
{
  "found": true,
  "artwork": { "title", "technique", "year", "size", "imageUrl", "artist": "Lucía Ferrer" },
  "tokenId": "0.0.123", "serial": 4,
  "owner": { "accountId": "0.0.1003", "alias": "Martín (coleccionista)", "key": "buyerB" },
  "timeline": [
    { "type": "MINT" | "SALE" | "RESALE", "from": "alias", "to": "alias", "priceHbar": 100, "txId": "...", "hashscanUrl": "...", "consensusTimestamp": "1700000000.000000001" }
  ],
  "royaltiesPaidHbar": 20,
  "hashscan": { "token": "https://hashscan.io/testnet/token/0.0.123/4", "topic": "https://hashscan.io/testnet/topic/0.0.456" }
}
```
Not found: 404 `{ "found": false }`.

## GET /m/:artworkId
HIP-412 metadata JSON (name, description, image, type, properties).

## GET /api/artworks/:serial/label.png and /api/artworks/:serial/label.pdf
QR label pointing at `${PUBLIC_BASE_URL}/obra/:tokenId/:serial`.

## POST /api/artworks/:serial/transfer  (new)
Transfer WITHOUT payment (gift / off-market deal). HTS charges the royalty **fallback fee (5 ℏ)** to the
receiver automatically and pays it to the artist, so even an "unpaid" transfer cannot skip the artist.
Body: `{ "to": "buyerA" | "buyerB" }`. Only when the current owner is NOT the artist (the artist uses /sell).
Result 200: `{ "type": "TRANSFER", "txId", "hashscanUrl", "from": {...account}, "to": {...account}, "fallbackFeeHbar": 5 }`
Errors 400: `{ "error": "message in Spanish" }`.
Timeline events in /api/verify may now include `"type": "TRANSFER"` (priceHbar null). Royalties include fallback fees.

## GET /api/stats  (new)
`{ "artworks": 3, "sales": 2, "resales": 1, "transfers": 0, "volumeHbar": 300, "royaltiesHbar": 20, "platformHbar": 5, "topicMessages": 7 }`

## Round 4 additions to GET /api/verify/:tokenId/:serial
- `verifications`: number of times this certificate was verified (each verification page load is logged as a `VERIFY` event on HCS, throttled).
- `registry`: on-chain official-collection check against the `SelloRegistry` smart contract (Hedera Smart Contract Service):
  `{ "official": true, "artist": "Lucía Ferrer", "contractId": "0.0.789", "hashscanUrl": "https://hashscan.io/testnet/contract/0.0.789" }`
  or `{ "official": false }` when the token is not registered, or `null` if the check is unavailable.

## Round 5: counterfeit detection in GET /api/verify/:tokenId/:serial
If `tokenId` is NOT Sello's collection but the NFT exists on Hedera, the API returns 200 with:
`{ "found": true, "counterfeit": true, "tokenId", "serial", "tokenName": "Sello · Lucía Ferrer", "owner": { "accountId", "alias", "key": null }, "artwork": null, "timeline": [], "royaltiesPaidHbar": 0, "registry": { "official": false, "contractId", "hashscanUrl" }, "hashscan": { "token": "..." } }`
The UI must then show a RED "✗ Certificado NO oficial" state instead of the green badge.

## Round 6 (read-only, free)
### GET /api/activity?limit=20
Latest Sello events on the HCS topic (newest first), curated (no test/hidden pieces):
`{ "events": [ { "type": "MINT"|"SALE"|"RESALE"|"TRANSFER"|"VERIFY", "serial": 10, "title": "Zonda", "imageUrl": "...", "from": "alias|null", "to": "alias|null", "priceHbar": 90|null, "consensusTimestamp": "1795913123.266026981", "hashscanUrl": "https://hashscan.io/testnet/transaction/..." } ] }`
### GET /api/earnings
Artist income over time (primary sales 97 % + HTS royalties/fallback fees), oldest first, cumulative:
`{ "artist": "Lucía Ferrer", "totalHbar": 123.5, "royaltiesHbar": 15, "primaryHbar": 108.5, "points": [ { "ts": "2026-11-28T22:10:00.000Z", "kind": "primary"|"royalty", "amountHbar": 38.8, "cumulativeHbar": 38.8, "title": "Zonda", "serial": 10 } ] }`

### GET /api/artworks/:serial/certificate.pdf
A4 printable certificate of authenticity (photo, data, owner, official registry, HCS provenance, royalties, QR, Hedera proofs).

## Round 8
### GET /api/artworks/:serial/badge.svg
Dynamic SVG badge for embedding (like shields.io): "✓ Original · Sello" (Malbec) for official certificates, "✗ No verificado" (red) when not found. Cached 60 s. Query `?theme=dark` for dark backgrounds.
