import QRCode from 'qrcode';
import PDFDocument from 'pdfkit';

export function verifyUrlFor(tokenId, serial) {
  const base = (process.env.PUBLIC_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
  return `${base}/obra/${tokenId}/${serial}`;
}

export async function labelPng(url) {
  return QRCode.toBuffer(url, { type: 'png', width: 600, margin: 2, errorCorrectionLevel: 'M' });
}

/** Printable label (~9x6 cm) to stick on the back of the artwork. */
export async function labelPdf({ url, title, artist, tokenId, serial }) {
  const qr = await labelPng(url);
  const doc = new PDFDocument({ size: [255, 170], margin: 12 });
  const chunks = [];
  doc.on('data', (c) => chunks.push(c));
  const done = new Promise((resolve) => doc.on('end', () => resolve(Buffer.concat(chunks))));
  doc.image(qr, 10, 14, { width: 130 });
  doc.font('Helvetica-Bold').fontSize(13).text('SELLO', 148, 18);
  doc.font('Helvetica').fontSize(7).text('Certificado de autenticidad', 148, 34);
  doc.font('Helvetica-Bold').fontSize(9).text(title || 'Obra', 148, 52, { width: 100 });
  doc.font('Helvetica').fontSize(8).text(artist || '', 148, doc.y + 2, { width: 100 });
  doc.fontSize(6).text(`Hedera ${tokenId} #${serial}`, 148, 124, { width: 100 });
  doc.fontSize(6).text('Escaneá para verificar', 148, 136, { width: 100 });
  doc.end();
  return done;
}

const MALBEC = '#6b1f3a';
const INK = '#1a1614';
const MUTED = '#6b625a';
const TYPE_ES = { MINT: 'Certificada', SALE: 'Vendida', RESALE: 'Revendida', TRANSFER: 'Transferida sin pago' };

async function fetchImage(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname === 'images.unsplash.com') u.searchParams.set('fm', 'jpg');
    const res = await fetch(u, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const type = res.headers.get('content-type') || '';
    if (!/jpe?g|png/.test(type)) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  }
}

/** A4 certificate of authenticity: photo, data, provenance, royalties, QR and Hedera proofs. */
export async function certificatePdf(data, url) {
  const [qr, photo] = await Promise.all([labelPng(url), fetchImage(data.artwork?.imageUrl)]);
  const doc = new PDFDocument({ size: 'A4', margin: 48, info: { Title: `Certificado Sello · ${data.artwork?.title || ''}` } });
  const chunks = [];
  doc.on('data', (c) => chunks.push(c));
  const done = new Promise((resolve) => doc.on('end', () => resolve(Buffer.concat(chunks))));
  const W = doc.page.width;
  const H = doc.page.height;

  doc.rect(0, 0, W, H).fill('#f6f1e8');
  doc.lineWidth(1).strokeColor(MALBEC).rect(24, 24, W - 48, H - 48).stroke();
  doc.lineWidth(0.5).rect(30, 30, W - 60, H - 60).stroke();

  doc.fillColor(MALBEC).font('Helvetica-Bold').fontSize(10).text('CERTIFICADO DE AUTENTICIDAD', 56, 60, { characterSpacing: 2 });
  doc.fillColor(INK).font('Times-Bold').fontSize(30).text('Sello.', 56, 78);
  doc.fillColor(MALBEC).font('Times-Bold').fontSize(16).text(`N.º ${String(data.serial).padStart(4, '0')}`, W - 200, 66, { width: 144, align: 'right' });
  doc.circle(W - 92, 118, 26).lineWidth(1).strokeColor(MALBEC).stroke();
  doc.fontSize(8).font('Helvetica-Bold').fillColor(MALBEC).text('SELLO', W - 118, 110, { width: 52, align: 'center' });
  doc.fontSize(6).font('Helvetica').text('HEDERA', W - 118, 121, { width: 52, align: 'center' });

  let y = 160;
  if (photo) {
    try {
      doc.image(photo, 56, y, { fit: [W - 112, 260], align: 'center', valign: 'center' });
      y += 272;
    } catch {
      // Unsupported image: skip it.
    }
  }
  const a = data.artwork || {};
  doc.fillColor(INK).font('Times-Bold').fontSize(24).text(a.title || 'Obra', 56, y);
  doc.fillColor(MUTED).font('Helvetica').fontSize(11).text(`${a.artist || ''} · ${a.technique || ''} · ${a.year || ''} · ${a.size || ''}`, 56, doc.y + 4);
  y = doc.y + 14;

  doc.fillColor(MALBEC).font('Helvetica-Bold').fontSize(9).text('DUEÑO ACTUAL', 56, y, { characterSpacing: 1 });
  doc.fillColor(INK).font('Helvetica').fontSize(12).text(`${data.owner?.alias || ''} (${data.owner?.accountId || ''})`, 56, doc.y + 2);
  if (data.registry?.official) {
    doc.fillColor(MALBEC).font('Helvetica-Bold').fontSize(9).text(`COLECCIÓN OFICIAL · contrato ${data.registry.contractId}`, 56, doc.y + 8, { characterSpacing: 1 });
  }
  y = doc.y + 14;

  doc.fillColor(MALBEC).font('Helvetica-Bold').fontSize(9).text('PROCEDENCIA (Hedera Consensus Service)', 56, y, { characterSpacing: 1 });
  y = doc.y + 6;
  for (const ev of data.timeline || []) {
    const when = ev.consensusTimestamp ? new Date(Number(ev.consensusTimestamp.split('.')[0]) * 1000).toLocaleDateString('es-AR') : '';
    const who = ev.type === 'MINT' ? `a ${ev.to}` : `de ${ev.from} a ${ev.to}`;
    const price = ev.priceHbar ? ` · ${ev.priceHbar} HBAR` : '';
    doc.circle(60, y + 5, 2.5).fill(MALBEC);
    doc.fillColor(INK).font('Helvetica').fontSize(10).text(`${TYPE_ES[ev.type] || ev.type} ${who}${price}  ${when}`, 70, y, { width: W - 300 });
    y = doc.y + 4;
  }
  doc.fillColor(INK).font('Helvetica-Bold').fontSize(11)
    .text(`Regalías pagadas a la artista: ${data.royaltiesPaidHbar} HBAR`, 56, y + 6);

  const qrSize = 120;
  doc.image(qr, W - 56 - qrSize, H - 56 - qrSize - 30, { width: qrSize });
  doc.fillColor(MUTED).font('Helvetica').fontSize(7).text('Escaneá para verificar en vivo', W - 56 - qrSize, H - 80, { width: qrSize, align: 'center' });
  doc.fillColor(MUTED).fontSize(7).text(
    `Token ${data.tokenId} · serie #${data.serial} · Hedera Testnet\n${data.hashscan?.token || ''}\n${url}\n` +
    'La autenticidad y el historial de esta obra viven en Hedera: este papel es solo una copia.',
    56, H - 120, { width: W - 112 - qrSize - 16 },
  );
  doc.end();
  return done;
}
