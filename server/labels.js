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
