> **Team note:** original planning brief, kept so every teammate's machine can continue the work.
> References to other projects/tracks were removed on purpose (track rules).
> Current status and new features are tracked at the end of this file ("Status").

Ya leí el track. Lo que manda:

Obligatorio, o los descalifican: el SDK de Hedera, la testnet y HTS para crear y manejar NFTs.
Suma puntos: HCS, Mirror Node, Agent Kit, smart contracts, IPFS y WalletConnect.
Tema: un problema real de una industria artística o creativa, con modelo de negocio sostenible.
Puntaje: 50% solidez de la propuesta, 25% integración con Hedera y 25% pitch.
Cierre: hoy 28/11 a las 23:59, por Google Form.
⚠️ La regla dice que mostrar código de otro track en el pitch puede descalificar. Repo nuevo y nombre nuevo; no mencionar proyectos de otros tracks.
3 ideas
Idea	Hedera	Riesgo
1 ⭐	Sello: certificado de autenticidad NFT para obras físicas de artistas mendocinos, con regalías automáticas en cada reventa	NFT de HTS con regalía nativa (custom royalty fee) + HCS como bitácora + Mirror Node	Bajo: lo central de HTS hace todo el trabajo
2	Entradas NFT para músicos independientes, sin reventa abusiva, con regalías	HTS con regalías	Idea muy vista
3	Ruta de murales con NFT coleccionable	HTS	Se parece a un proyecto de otro track: riesgo de descalificación
Recomiendo la 1. Resuelve un problema real (falsificaciones, y el artista no cobra nada cuando su obra se revende), y la regalía es una función nativa de los NFT de HTS: Hedera hace el trabajo pesado, que es justo lo que pide el 25% de integración. Se demuestra en vivo en 2 minutos.

Abajo va el PRD completo para pegarle a tu agente (Devin, Cursor o yo). Está en inglés porque es para el agente; los textos de la app van en español.

Markdown


# PRD — Sello: living certificates for Mendoza art (Hedera track, VÉRTICE Hackathon)

Build time budget: 1h30–2h. Deadline: 28 Nov, 23:59 (submission via the track's Google Form).
Language: code/README in English; ALL user-facing UI copy in neutral Rioplatense Spanish.
This is a NEW project in a NEW repository. Do not copy code from any other track project. You may reuse only
generic patterns described in §12 (project skeleton, QR generation, Dockerfile/deploy).

## 1. One-liner
Sello turns each physical artwork into a Hedera NFT certificate: anyone can verify authenticity
by scanning a QR on the back of the piece, and every resale automatically pays the artist a
royalty — enforced by Hedera Token Service, not by trust.

## 2. Problem (real, local, verifiable)
- Artists and artisans in Mendoza (painters, ceramists, textile makers, wine-label illustrators)
  sell physical work at fairs, galleries and online. Buyers cannot easily verify a piece is
  original; fakes and unauthorized copies circulate.
- When a piece is resold (gallery, collector, online), the artist earns nothing. Argentina's
  "droit de suite" exists on paper but is practically never collected for small artists.
- Paper certificates are easy to forge and get lost; there is no public history of ownership.

## 3. Target users
- Artist (primary user): wants proof of authorship, a professional certificate, and income from resales.
- Buyer / collector: wants to verify authenticity and provenance before paying.
- Gallery / fair organizer (B2B customer): wants trustworthy certificates for the pieces it sells.

## 4. Solution
1. The artist registers a piece (title, technique, year, size, photo) → Sello mints an HTS NFT
   in the artist's collection. The collection has a native royalty fee: X% of every resale goes
   to the artist automatically.
2. Sello prints a QR label to stick on the back of the piece. Scanning it opens a public
   verification page: artwork data, artist, current owner, full ownership history and royalties
   paid — read from the Hedera Mirror Node.
3. Primary sale: artist → buyer, NFT and HBAR move in ONE atomic transfer; Sello's platform fee
   is part of the same transaction.
4. Resale: buyer → new buyer, NFT and HBAR in ONE transfer; HTS automatically deducts the
   artist's royalty from the HBAR paid. Nobody can resell through Sello without paying the artist.
5. Every event (mint, sale, resale, verification) is also appended to an HCS topic as an
   immutable, ordered provenance log.

## 5. Business model (sustainable — 50% of the score is proposal soundness)
- Per-certificate fee paid by the artist or gallery (e.g., ARS equivalent of USD 2–5 per piece,
  includes the printed QR label).
- Platform fee on primary sales: 3% added as an HBAR transfer in the same atomic transaction.
- Platform royalty on resales: 1% as a second HTS custom royalty fee (artist gets 10%).
- B2B: galleries and fairs pay a monthly plan to certify all their pieces (bulk mint, branded labels).
- Costs: Hedera fees are fractions of a cent; hosting a few USD/month.
Pitch rule: only state as "implemented" what the demo actually does (see §9 acceptance).

## 6. Hedera usage (map to the track requirements)
| Requirement | How Sello uses it | Mandatory? |
|---|---|---|
| Hedera SDK (`@hiero-ledger/sdk`) | All transactions from the Node backend | YES |
| Hedera Testnet | Everything runs on testnet | YES |
| HTS NFTs | One NFT collection per artist; one NFT per artwork; native royalty custom fees; atomic NFT+HBAR transfers | YES |
| HCS | Provenance topic: JSON event per mint/sale/resale | Optional (+points) — DO IT |
| Mirror Node | Verification page reads NFT info, transfer history and topic messages | Optional (+points) — DO IT |
| IPFS | Artwork metadata JSON (HIP-412) pinned to IPFS | Optional — only if time allows (fallback: metadata served by our API) |
| WalletConnect / HashPack | Real wallet for artist/buyer | Out of scope for the MVP (custodial demo accounts) |

## 7. Scope
### Must (demo-critical)
- M1 Operator setup + script that creates 3 demo accounts (Artist, Buyer A, Buyer B) funded with test HBAR.
- M2 Create the artist's NFT collection with royalty fees (artist 10%, platform 1%, fallback fee).
- M3 Mint an NFT for an artwork (metadata pointer ≤100 bytes) + HCS "MINT" event.
- M4 Primary sale (artist → Buyer A) atomic NFT+HBAR transfer with 3% platform fee + HCS "SALE".
- M5 Resale (Buyer A → Buyer B) atomic transfer; royalty auto-paid by HTS + HCS "RESALE".
- M6 Public verification page `/obra/:tokenId/:serial` (QR target) reading Mirror Node + HCS.
- M7 QR label generator (PNG + printable PDF) for each artwork.
- M8 Deployed URL + README + e2e script that prints HashScan links.
### Should
- Artist dashboard listing pieces with status (en poder del artista / vendida / revendida).
- "Royalties cobradas" total per artist on the dashboard (sum from Mirror Node).
### Won't (say "next step" in the pitch)
- Real wallets (HashPack/WalletConnect), fiat on-ramp, mainnet, smart contracts, AI agents, marketplace search.

## 8. User flows
### 8.1 Artist registers a piece (demo: ~30 s)
`/artista` → form (título, técnica, año, medidas, foto URL or upload) → "Certificar obra" →
backend mints → success screen shows HashScan link + "Descargar etiqueta QR".
### 8.2 Anyone verifies (demo: ~20 s)
Scan QR → `/obra/:tokenId/:serial` → big "✓ Obra original certificada" badge, artwork photo/data,
artist, current owner (alias), timeline from HCS (Certificada → Vendida → Revendida) with
HashScan links, and "Regalías pagadas al artista: N ℏ".
If the serial does not exist → "✗ No encontramos este certificado" (red).
### 8.3 Primary sale
`/obra/:tokenId/:serial/vender` (artist view) → choose buyer (demo accounts) + price in HBAR →
confirm → one TransferTransaction: NFT artist→buyer, HBAR buyer→artist (97%) and buyer→platform (3%).
### 8.4 Resale
Same screen as owner Buyer A → sell to Buyer B at a higher price → one TransferTransaction: NFT A→B,
HBAR B→A. HTS deducts 10% to the artist and 1% to the platform automatically from what A receives.
Verification page then shows the royalty.

## 9. Acceptance criteria (definition of done)
- `npm run setup` creates/reuses accounts and the collection; prints all IDs + HashScan links; idempotent (stores IDs in `.env`).
- `npm run e2e` runs: mint → primary sale (price 100 ℏ) → resale (price 200 ℏ) and asserts via Mirror Node:
  - Buyer B owns the NFT.
  - Artist received exactly 10% of 200 ℏ = 20 ℏ from the resale (royalty) plus 97 ℏ from the primary sale.
  - Platform received 3 ℏ (primary) + 2 ℏ (resale royalty).
  - HCS topic has MINT, SALE, RESALE messages in order.
  Prints HashScan links for every transaction.
- Verification page renders correctly at 375 px and desktop; shows the right owner after resale (Mirror Node may lag 3–8 s: show "Actualizando…" and poll).
- No private key in the repo (`.env` in `.gitignore`), no key ever sent to the browser.

## 10. Technical design
### 10.1 Stack
Node 20 + Express (ESM, plain JS), React + Vite front (or server-rendered HTML if short on time),
`@hiero-ledger/sdk`, `qrcode`, `pdfkit` (labels), `dotenv`, `cors`. Single service; Express serves the built front.
Deploy: Railway (Dockerfile) or Render. Testnet only: refuse to start if network ≠ testnet.

### 10.2 Accounts & keys
- OPERATOR (platform, pays fees, is "Sello"): testnet account from https://portal.hedera.com
  (ECDSA, comes with test HBAR). Env: `OPERATOR_ID`, `OPERATOR_KEY` (DER/hex).
- ARTIST, BUYER_A, BUYER_B: created by `scripts/setup.js` with `AccountCreateTransaction`
  (ECDSA keys, initial balance e.g. 300 ℏ for buyers, 20 ℏ for artist). Keys stored ONLY in server `.env`.
  This is a custodial demo; the pitch says real wallets (HashPack) are the next step.
- Collection: `TOKEN_ID`. HCS: `TOPIC_ID`.

### 10.3 SDK snippets (adapt; verify against the installed SDK version)
```js
import { Client, PrivateKey, AccountId, Hbar, TokenCreateTransaction, TokenType, TokenSupplyType,
  CustomRoyaltyFee, CustomFixedFee, TokenMintTransaction, TokenAssociateTransaction,
  TransferTransaction, AccountCreateTransaction, TopicCreateTransaction,
  TopicMessageSubmitTransaction } from '@hiero-ledger/sdk';

const client = Client.forTestnet().setOperator(process.env.OPERATOR_ID, PrivateKey.fromStringDer(process.env.OPERATOR_KEY));

// Account (demo users)
const key = PrivateKey.generateECDSA();
const acc = await (await new AccountCreateTransaction()
  .setECDSAKeyWithAlias(key)           // or .setKey(key.publicKey) on older SDKs
  .setInitialBalance(new Hbar(300))
  .execute(client)).getReceipt(client);
// acc.accountId

// NFT collection: ARTIST is treasury (primary sales are fee-exempt), royalties to artist + platform
const royaltyArtist = new CustomRoyaltyFee()
  .setNumerator(10).setDenominator(100)
  .setFeeCollectorAccountId(artistId)
  .setFallbackFee(new CustomFixedFee().setHbarAmount(new Hbar(5))); // if transferred with no value
const royaltyPlatform = new CustomRoyaltyFee()
  .setNumerator(1).setDenominator(100)
  .setFeeCollectorAccountId(operatorId);
const createTx = await new TokenCreateTransaction()
  .setTokenName('Sello · <Artist name>')
  .setTokenSymbol('SELLO')
  .setTokenType(TokenType.NonFungibleUnique)
  .setSupplyType(TokenSupplyType.Finite).setMaxSupply(1000)
  .setTreasuryAccountId(artistId)
  .setAdminKey(operatorKey.publicKey)
  .setSupplyKey(operatorKey.publicKey)          // platform mints on behalf of the artist
  .setCustomFees([royaltyArtist, royaltyPlatform])
  .freezeWith(client)
  .sign(artistKey);                             // treasury must sign
const tokenId = (await (await createTx.execute(client)).getReceipt(client)).tokenId;

// Mint: metadata ≤ 100 bytes → store a short URI to our metadata JSON (or ipfs://CID)
const mint = await (await new TokenMintTransaction()
  .setTokenId(tokenId)
  .setMetadata([Buffer.from(`${PUBLIC_BASE_URL}/m/${artworkId}`)])
  .execute(client)).getReceipt(client);
const serial = mint.serials[0].toNumber();

// Buyers must associate the token once (sign with buyer key)
await (await (await new TokenAssociateTransaction()
  .setAccountId(buyerId).setTokenIds([tokenId]).freezeWith(client).sign(buyerKey))
  .execute(client)).getReceipt(client);

// Primary sale: NFT artist→buyer, HBAR buyer→artist 97% and buyer→platform 3% (ONE atomic tx)
const sale = await new TransferTransaction()
  .addNftTransfer(tokenId, serial, artistId, buyerId)
  .addHbarTransfer(buyerId, new Hbar(-price))
  .addHbarTransfer(artistId, new Hbar(price * 0.97))
  .addHbarTransfer(operatorId, new Hbar(price * 0.03))
  .freezeWith(client);
await (await (await (await sale.sign(artistKey)).sign(buyerKey)).execute(client)).getReceipt(client);

// Resale: NFT A→B, HBAR B→A. HTS automatically takes 10% (artist) + 1% (platform) from A's HBAR.
const resale = await new TransferTransaction()
  .addNftTransfer(tokenId, serial, buyerAId, buyerBId)
  .addHbarTransfer(buyerBId, new Hbar(-price))
  .addHbarTransfer(buyerAId, new Hbar(price))
  .freezeWith(client);
await (await (await (await resale.sign(buyerAKey)).sign(buyerBKey)).execute(client)).getReceipt(client);

// HCS provenance log
const topicId = (await (await new TopicCreateTransaction().setTopicMemo('Sello provenance').execute(client)).getReceipt(client)).topicId;
await (await new TopicMessageSubmitTransaction().setTopicId(topicId)
  .setMessage(JSON.stringify({ type: 'RESALE', tokenId: tokenId.toString(), serial, from, to, priceHbar: price, ts: Date.now() }))
  .execute(client)).getReceipt(client);
Notes:

Use integer tinybars for money math (Hbar.fromTinybars), not floats, for the 97/3 split.
Royalty fees apply only when the NFT transfer is paired with fungible value (HBAR) in the same tx; otherwise the fallback fee is charged to the receiver.
The treasury/fee collectors are exempt from their own fees — that is why the artist is the treasury (primary sale = no royalty, by design).
10.4 Mirror Node (read side, no key needed)
Base: https://testnet.mirrornode.hedera.com/api/v1

NFT: /tokens/{tokenId}/nfts/{serial} (current owner account_id, metadata base64)
History: /tokens/{tokenId}/nfts/{serial}/transactions
Transaction detail (fees/royalties): /transactions/{transactionId} → assessed_custom_fees, transfers
HCS: /topics/{topicId}/messages (message base64 → JSON)
Links for humans: https://hashscan.io/testnet/transaction/{id}, /token/{tokenId}/{serial}, /topic/{topicId}.
10.5 API
Method	Path	Body / result
GET	/api/config	network, tokenId, topicId, demo accounts (id + alias only), hashscan base
POST	/api/artworks	{title, technique, year, size, imageUrl} → mint → {tokenId, serial, txId, verifyUrl}
GET	/api/artworks	list with current owner (Mirror Node)
GET	/m/:artworkId	HIP-412 metadata JSON (name, description, image, properties)
POST	/api/artworks/:serial/sell	{to: 'buyerA'
GET	/api/verify/:tokenId/:serial	owner, artwork data, timeline (HCS), royalties paid (assessed_custom_fees)
GET	/api/artworks/:serial/label.png and /label.pdf	QR label
Validation: priceHbar integer 1–10000; to only demo accounts; serial must exist.		
10.6 Data
SQLite or a JSON file: artworks(id, serial, title, technique, year, size, imageUrl, createdAt, mintTxId).
Ownership and money are NEVER stored as truth locally: always read from Mirror Node.

10.7 Screens (UI copy in Spanish)
/ — "Sello · certificados vivos para obras de arte". Two buttons: "Soy artista" / "Verificar una obra".
/artista — form + list of pieces with status chips and "Regalías cobradas: N ℏ".
/obra/:tokenId/:serial — verification page (the QR target). Big green/red badge, photo,
data, "Dueño actual", timeline (Certificada → Vendida → Revendida) with HashScan links, royalties.
/obra/:tokenId/:serial/vender — demo control panel: who sells (current owner), to whom, price; shows
the split BEFORE confirming ("El artista recibe 10 % de regalía automáticamente").
Design: clean gallery look, white background, black typography, one accent color; mobile-first; 18 px base text.
11. Implementation plan (1h30–2h, in this order — commit after each)
Time	Step
0:00–0:10	Testnet account at portal.hedera.com → .env. Scaffold repo (Express + Vite), Dockerfile.
0:10–0:30	scripts/setup.js: demo accounts, HCS topic, NFT collection with royalties (idempotent). Print HashScan links.
0:30–0:50	server/hedera.js: mint, associate, sell/resale, topic submit. scripts/e2e.js proving §9 with Mirror Node. If this works, the hard part is done.
0:50–1:15	API routes + verification page + artist form.
1:15–1:30	QR label (PNG/PDF), polish copy, error states.
1:30–1:45	Deploy (Railway/Render) with env vars; run e2e against deployed API; README with links.
1:45–2:00	Rehearse the demo; record backup video; submit the Google Form.
Cut order if late: IPFS → label PDF (keep PNG) → artist dashboard totals → React (use server-rendered HTML).	
12. Reuse from the previous project (patterns only, no code from other tracks)
Project skeleton: Express serving a Vite React build from one service; ESM; .env + .env.example; refuse to start on non-testnet.
QR generation script pattern with qrcode + pdfkit (PNG + printable PDF labels) and a "refuse localhost base URL" guard.
Dockerfile (multi-stage: build web, run server) and Railway deploy with variables pasted via Raw Editor.
e2e script style: run the full flow against the real network and print explorer links; assert exact amounts with integer math.
Mobile-first, accessible UI basics (18 px, AA contrast, 48 px buttons).
13. Demo script (2–3 min)
Artist certifies a painting live → NFT minted → print/show QR label.
A judge scans the QR → "✓ Obra original certificada", owner = artist.
Primary sale to Buyer A (100 ℏ) → page shows new owner.
Resale to Buyer B (200 ℏ) → page shows "Regalía pagada al artista: 20 ℏ" automatically → open HashScan: the royalty is in the same transaction, enforced by HTS.
Close: "Cada vez que esta obra cambie de manos, la artista cobra. Sin intermediarios, sin confiar en nadie."
14. Risks & mitigations
SDK API differences (setECDSAKeyWithAlias vs setKey): check the installed @hiero-ledger/sdk version first.
Mirror Node lag (3–8 s): poll with a loading state; e2e waits/retries.
Faucet limits: create demo accounts once; reuse via .env.
Custodial keys: acceptable for testnet demo; say it plainly in the pitch and README.
Disqualification rule: new repo, new name, never show the previous project in this pitch.

---

**Para arrancar ya:**
1. Creá la cuenta de testnet en https://portal.hedera.com: te da un Account ID y una clave privada con HBAR de prueba. Es más rápido que convertir la semilla de HashPack.
2. Repo nuevo. Pegale este PRD a Devin con el **paso 0:10–0:50 primero**: si el `e2e` muestra la regalía del 10% en HashScan, el resto es pantalla.


---
## Status (live)
- Live demo: https://sello-hedera.vercel.app — deployed on Vercel (`api/index.js` wraps the Express app; env vars set in the Vercel project).
- Done: M1–M8 + Should items. `npm run e2e` passes on testnet (97/3 split, 20 ℏ + 2 ℏ HTS royalties, HCS MINT→SALE→RESALE).
- Setup for a teammate: `git pull`, `npm install`, ask the team for the `.env` (never commit it), `npm start`.
- Do NOT re-run `npm run setup` with an empty `.env`: it would create a new collection. Reuse the shared `.env`.
- Done (round 2): unpaid transfer with the HTS 5 ℏ fallback fee (`POST /api/artworks/:serial/transfer`), public gallery `/galeria`, impact stats (`GET /api/stats`), share/print certificate, `npm run fund` (tops up demo buyers; run before the pitch).
- e2e: 7/7 checks pass on testnet.
- Done (round 3): premium design pass (Malbec accent, certificate-style verification page); gallery curated via HCS `HIDE` events (test pieces still verify by QR); demo collection seeded with `PUBLIC_BASE_URL=https://sello-hedera.vercel.app npm run seed` (serials 10–14). e2e pieces are flagged `test` and never reach the gallery.
- Done (round 4): `SelloRegistry` smart contract 0.0.11655628 (`npm run registry`, set `REGISTRY_ID` in .env and Vercel), official-origin badge on the certificate, HCS `VERIFY` counter ("Verificada N veces").
- Done (round 5): counterfeit detection (unregistered collections show "✗ Certificado NO oficial"; demo fake 0.0.11655686), B2B page `/galerias` with pricing.
- Done (round 6): landing with royalty simulator, live HCS activity feed, camera QR scanner, earnings chart, motion pass (ux-motion skill), A4 certificate PDF, per-artwork link previews.
- Done (rounds 7–8, 5 parallel Devin agents): mobile nav/footer/404, pitch mode /pitch, unit tests (npm test, 19 pass), artist profile /artistas/lucia-ferrer, embeddable widget /widget.js + /embed, SVG badge.
- HBAR: faucet refill used for today (operator ~910 ℏ). Avoid e2e runs; keep HBAR for the live demo.
- Before the pitch: press Refill at portal.hedera.com (operator), then `npm run fund`.
