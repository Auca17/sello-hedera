# Sello — living certificates for physical art on Hedera

**Track Hedera · VÉRTICE Hackathon (Mendoza)**

**Live demo:** https://sello-hedera.vercel.app · **Sample certificate (resold, royalty paid):** https://sello-hedera.vercel.app/obra/0.0.11655320/1

| Testnet asset | HashScan |
|---|---|
| NFT collection (with royalty fees) | https://hashscan.io/testnet/token/0.0.11655320 |
| SelloRegistry smart contract | https://hashscan.io/testnet/contract/0.0.11655628 |
| HCS provenance topic | https://hashscan.io/testnet/topic/0.0.11655315 |
| Resale with automatic 10% royalty | https://hashscan.io/testnet/transaction/0.0.11655314@1795911963.655406597 |

Sello turns each physical artwork into a Hedera NFT certificate. Anyone can verify authenticity by
scanning the QR label on the back of the piece, and **every resale automatically pays the artist a
royalty**, enforced by Hedera Token Service instead of trust.

## Problem
- Artists and artisans in Mendoza sell physical work at fairs, galleries and online. Buyers can't
  easily verify that a piece is original, and fakes circulate.
- When a piece is resold, the artist earns nothing. Argentina's *droit de suite* exists on paper, but
  small artists almost never collect it.
- Paper certificates are easy to forge and easy to lose, and there is no public ownership history.

## How it works
1. **Certify:** the artist registers a piece, and Sello mints an HTS NFT in the artist's collection.
2. **Label:** Sello generates a QR label (PNG and printable PDF) that points to the public verification page.
3. **Verify:** the page reads the current owner, the full history and the royalties paid from the **Mirror Node** and **HCS**.
4. **Primary sale:** the NFT and the HBAR move in **one atomic transfer**: 97% to the artist and a 3% platform fee.
5. **Resale:** the NFT and the HBAR move in one transfer, and the **native HTS royalty fee** takes 10% for the artist and 1% for Sello automatically.
6. **Unpaid transfer (gift / off-market):** with no HBAR in the transaction, HTS charges the royalty **fallback fee (5 ℏ)** to the receiver and pays it to the artist. Nobody can move a certified piece and skip the artist.
7. **Official origin (anti-counterfeit):** the certificate shows "Colección oficial · registrada en contrato inteligente" only when the `SelloRegistry` smart contract lists the collection. Otherwise it warns the buyer.
   Live demo of a forged collection that copies the name: https://sello-hedera.vercel.app/obra/0.0.11655686/1 → "✗ Certificado NO oficial" (`npm run counterfeit`).
8. **Verification counter:** every QR scan is logged as a `VERIFY` event on HCS (throttled), and the certificate shows "Verificada N veces".
9. **Printable A4 certificate** (`/api/artworks/:serial/certificate.pdf`) with photo, provenance, royalties, official registry and QR.
10. **Live Hedera activity feed** (`/api/activity`) and **artist earnings curve** (`/api/earnings`: primary sales + HTS royalties read from the Mirror Node).
11. **Royalty simulator, in-browser QR scanner and link previews**: each certificate link unfurls on WhatsApp/X with the artwork photo.
12. **Embeddable widget for galleries** (`/widget.js`, demo at `/embed`) and **SVG badge** (`/api/artworks/:serial/badge.svg`): galleries show live Sello verification on their own sites.
13. **Artist profile** (`/artistas/lucia-ferrer`) and **pitch mode** (`/pitch`, keyboard slides with live Hedera data).
14. **Public gallery** (`/galeria`) with impact stats (pieces, resales, royalties paid, Hedera events), all read from Hedera.
15. Every event (MINT / SALE / RESALE / TRANSFER / VERIFY) is appended to an **HCS topic** as an immutable provenance log.

## Hedera usage
| Service | Usage |
|---|---|
| Hedera SDK (`@hiero-ledger/sdk`) | All transactions from the Node backend |
| Testnet | Everything runs on testnet; the server refuses to start on any other network |
| **HTS NFTs** | One NFT collection per artist (the artist is the treasury) and one NFT per artwork. The collection has native `CustomRoyaltyFee`s (10% artist + 1% platform, with a 5 ℏ fallback). Sales are atomic NFT+HBAR transfers |
| **HCS** | Provenance topic with a JSON event per mint, sale and resale. It also serves as the artwork index, so the server stores no state |
| **Smart Contracts** | `SelloRegistry` (Solidity, [`contracts/SelloRegistry.sol`](contracts/SelloRegistry.sol)) is the on-chain registry of official collections. Anyone can mint an NFT named after a real artist, but only collections registered here count as official. The verification page reads it through the Mirror Node `contracts/call` (free, no signature) |
| **Mirror Node** | The verification page reads the owner, the topic events and `assessed_custom_fees` (royalties actually paid) |

## Business model
See the B2B page: https://sello-hedera.vercel.app/galerias

- Per-certificate fee for the artist or gallery (about USD 2–5, printed QR label included).
- **3% platform fee on primary sales** (implemented: same atomic transaction).
- **1% platform royalty on every resale** (implemented: native HTS custom fee). The artist gets 10%.
- B2B monthly plan for galleries and fairs (bulk certification, branded labels). This is the next step.
- Costs: Hedera fees are fractions of a cent per transaction, plus a few USD a month for hosting.

## Run it
```bash
npm install
cp .env.example .env      # set OPERATOR_ID / OPERATOR_KEY from https://portal.hedera.com (testnet)
npm run setup             # creates demo accounts, HCS topic and the royalty NFT collection (idempotent)
npm run registry          # compiles + deploys the SelloRegistry contract and registers the collection
npm run fund              # tops up the demo buyers to 300 ℏ (run before a live demo)
npm run e2e               # fund + mint -> sale 100 ℏ -> resale 200 ℏ -> unpaid transfer, asserts fees via Mirror Node
npm test                  # unit tests (no network, no HBAR spent)
npm start                 # http://localhost:3000
```
Pages: `/` (home) · `/artista` (certify and list pieces) · `/obra/:tokenId/:serial` (QR verification) ·
`/obra/:tokenId/:serial/vender` (demo sale panel). The API is documented in [`docs/API.md`](docs/API.md).

## Testing
```bash
npm test        # 19 unit tests (node:test): config, Mirror Node fee parsing, royalty math, QR labels. No network, no HBAR.
npm run e2e     # end-to-end on Hedera testnet (spends test HBAR): mint -> sale -> resale -> unpaid transfer, asserts exact amounts
```

## Deploy (Vercel)
1. `npm i -g vercel && vercel link`
2. Add the variables from your `.env` to the project: `HEDERA_NETWORK, OPERATOR_ID, OPERATOR_KEY, ARTIST_ID, ARTIST_KEY, BUYER_A_ID, BUYER_A_KEY, BUYER_B_ID, BUYER_B_KEY, TOKEN_ID, TOPIC_ID, REGISTRY_ID, PUBLIC_BASE_URL` (`vercel env add NAME production`).
3. `vercel deploy --prod`. `api/index.js` runs the Express app as one serverless function; `public/` is served statically (see `vercel.json`).
A `Dockerfile` is also included for any container host (`docker build -t sello . && docker run --env-file .env -p 3000:3000 sello`).

## What `npm run e2e` proves
- Buyer B owns the NFT after the resale.
- The artist received exactly 97 ℏ from the primary sale and the platform received 3 ℏ.
- On the resale, HTS automatically charged **20 ℏ royalty to the artist** (10% of 200) and 2 ℏ to the platform.
- The HCS topic holds MINT → SALE → RESALE in consensus order.
- On an unpaid transfer, HTS charged the **5 ℏ fallback fee** to the receiver for the artist.
- The script prints the HashScan link of every transaction.

## Honest limitations (MVP)
- **Custodial demo accounts:** private keys live only in the server `.env` and are never sent to the browser.
  Real wallets (HashPack / WalletConnect) are the next step.
- Metadata (HIP-412) is served by our API (`/m/:id`). Pinning it to IPFS is a next step.
- Testnet only.

## Architecture
```
public/            static frontend (vanilla HTML/CSS/JS, Spanish UI)
api/index.js       Vercel serverless entrypoint
server/app.js      Express app (routes)
server/config.js   env, keys, network guard
server/hedera.js   writes: mint, atomic sales, HCS events (SDK)
server/mirror.js   reads: Mirror Node REST
server/service.js  use cases (certify, sell, verify, list)
server/labels.js   QR PNG + printable PDF label
scripts/setup.js   testnet bootstrap
scripts/e2e.js     end-to-end proof
```
