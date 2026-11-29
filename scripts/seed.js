// Curates the public gallery for the demo:
//   node scripts/seed.js --hide 1,2,3   -> appends HIDE events to HCS for test pieces
//   node scripts/seed.js                -> certifies the demo collection with real sales and resales
import { submitEvent, getClient } from '../server/hedera.js';
import { createArtwork, sellArtwork } from '../server/service.js';

const img = (id) => `https://images.unsplash.com/${id}?w=1200&q=80`;

const PIECES = [
  {
    title: 'Zonda', technique: 'Óleo sobre tela', year: 2025, size: '90 × 120 cm',
    imageUrl: img('photo-1541961017774-22349e4a1262'),
    sales: [{ to: 'buyerA', priceHbar: 40 }, { to: 'buyerB', priceHbar: 90 }],
  },
  {
    title: 'Botellas de acequia', technique: 'Gres esmaltado, serie de 3 piezas', year: 2024, size: '35 cm (alto)',
    imageUrl: img('photo-1565193566173-7a0ee3dbe261'),
    sales: [{ to: 'buyerB', priceHbar: 25 }],
  },
  {
    title: 'Deshielo', technique: 'Acrílico fluido sobre tela', year: 2024, size: '70 × 100 cm',
    imageUrl: img('photo-1574169208507-84376144848b'),
    sales: [{ to: 'buyerA', priceHbar: 30 }, { to: 'buyerB', priceHbar: 60 }],
  },
  {
    title: 'Cuencos de Uspallata', technique: 'Cerámica de alta temperatura', year: 2025, size: '12 cm Ø',
    imageUrl: img('photo-1610701596007-11502861dcfa'),
    sales: [],
  },
  {
    title: 'Noche en Potrerillos', technique: 'Acrílico y resina sobre madera', year: 2025, size: '60 × 60 cm',
    imageUrl: img('photo-1604871000636-074fa5117945'),
    sales: [],
  },
];

const hideArg = process.argv.indexOf('--hide');
if (hideArg !== -1) {
  const serials = process.argv[hideArg + 1].split(',').map((s) => Number.parseInt(s, 10)).filter(Number.isInteger);
  for (const serial of serials) {
    const txId = await submitEvent({ type: 'HIDE', tokenId: process.env.TOKEN_ID, serial, reason: 'test piece' });
    console.log(`- hidden #${serial}  ${txId}`);
  }
} else {
  for (const p of PIECES) {
    const { sales, ...artwork } = p;
    const minted = await createArtwork(artwork);
    console.log(`+ ${p.title} #${minted.serial}  ${minted.verifyUrl}`);
    for (const s of sales) {
      const r = await sellArtwork(String(minted.serial), s);
      console.log(`  ${r.type} -> ${r.to.alias} ${s.priceHbar} ℏ  ${r.hashscanUrl}`);
    }
  }
}
getClient().close();
