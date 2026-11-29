import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { assertTestnet } from './config.js';
import {
  getConfig, createArtwork, listArtworks, verify, sellArtwork, transferArtwork, getStats, getActivity, getEarnings, artworkPreview, getMetadata, HttpError,
} from './service.js';
import { labelPng, labelPdf, verifyUrlFor, certificatePdf } from './labels.js';
import { badgeSvg } from './badge.js';

assertTestnet();

const app = express();
const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
app.use(cors());
app.use(express.json({ limit: '50kb' }));

// Serialize Hedera writes: one mint/sale at a time avoids double-spends from double clicks.
let queue = Promise.resolve();
function exclusive(fn) {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

const wrap = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'Error al hablar con Hedera. Probá de nuevo.' : err.message });
  }
};

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/config', wrap(async (_req, res) => res.json(getConfig())));
app.get('/api/artworks', wrap(async (_req, res) => res.json(await listArtworks())));
app.post('/api/artworks', wrap(async (req, res) => {
  res.status(201).json(await exclusive(() => createArtwork(req.body || {})));
}));
app.post('/api/artworks/:serial/sell', wrap(async (req, res) => {
  res.json(await exclusive(() => sellArtwork(req.params.serial, req.body || {})));
}));
app.post('/api/artworks/:serial/transfer', wrap(async (req, res) => {
  res.json(await exclusive(() => transferArtwork(req.params.serial, req.body || {})));
}));
app.get('/api/activity', wrap(async (req, res) => res.json(await getActivity(Number.parseInt(req.query.limit, 10) || 20))));
app.get('/api/earnings', wrap(async (_req, res) => res.json(await getEarnings())));
app.get('/api/stats', wrap(async (_req, res) => res.json(await getStats())));
app.get('/api/verify/:tokenId/:serial', wrap(async (req, res) => {
  const data = await verify(req.params.tokenId, req.params.serial, { viewer: req.get('x-forwarded-for')?.split(',')[0].trim() || req.ip });
  if (!data) return res.status(404).json({ found: false });
  res.json(data);
}));
app.get('/m/:artworkId', wrap(async (req, res) => res.json(await getMetadata(req.params.artworkId))));

const label = (ext) => wrap(async (req, res) => {
  const tokenId = process.env.TOKEN_ID;
  const serial = Number.parseInt(req.params.serial, 10);
  if (!Number.isInteger(serial) || serial < 1) throw new HttpError(400, 'Número de serie inválido.');
  const url = verifyUrlFor(tokenId, serial);
  if (ext === 'png') {
    res.type('png').set('Content-Disposition', `inline; filename="sello-${serial}.png"`);
    return res.send(await labelPng(url));
  }
  const data = await verify(tokenId, String(serial));
  if (!data) throw new HttpError(404, 'No encontramos ese certificado.');
  res.type('pdf').set('Content-Disposition', `inline; filename="sello-${serial}.pdf"`);
  res.send(await labelPdf({ url, title: data.artwork?.title, artist: data.artwork?.artist, tokenId, serial }));
});
app.get('/api/artworks/:serial/certificate.pdf', wrap(async (req, res) => {
  const tokenId = process.env.TOKEN_ID;
  const data = await verify(tokenId, req.params.serial);
  if (!data) throw new HttpError(404, 'No encontramos ese certificado.');
  res.type('pdf').set('Content-Disposition', `inline; filename="certificado-sello-${data.serial}.pdf"`);
  res.send(await certificatePdf(data, verifyUrlFor(tokenId, data.serial)));
}));
app.get('/api/artworks/:serial/label.png', label('png'));
app.get('/api/artworks/:serial/label.pdf', label('pdf'));

app.get('/api/artworks/:serial/badge.svg', wrap(async (req, res) => {
  const tokenId = req.query.token || process.env.TOKEN_ID;
  const art = await artworkPreview(String(tokenId), req.params.serial).catch(() => null);
  const title = art?.title ? (art.title.length > 24 ? `${art.title.slice(0, 23)}…` : art.title) : '';
  res.type('image/svg+xml').set('Cache-Control', 'public, max-age=60');
  res.send(badgeSvg({ ok: Boolean(art), title, theme: req.query.theme === 'dark' ? 'dark' : 'light' }));
}));

app.use(express.static(publicDir));
const page = (file) => (_req, res) => res.sendFile(path.join(publicDir, file));
app.get('/artista', page('artista.html'));
app.get('/galeria', page('galeria.html'));
app.get('/galerias', page('galerias.html'));
app.get('/pitch', page('pitch.html'));
app.get('/embed', page('embed.html'));
app.get('/como-funciona', page('como-funciona.html'));
app.get('/faq', page('faq.html'));
app.get('/artistas/lucia-ferrer', page('perfil.html'));
app.get('/obra/:tokenId/:serial/vender', page('vender.html'));

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Certificate page with per-artwork link-preview tags (WhatsApp, X, LinkedIn). Falls back to the static page.
app.get('/obra/:tokenId/:serial', async (req, res) => {
  let html = await fs.readFile(path.join(publicDir, 'obra.html'), 'utf8');
  try {
    const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 2000));
    const art = await Promise.race([artworkPreview(req.params.tokenId, req.params.serial), timeout]);
    if (art) {
      const title = escapeHtml(`${art.title} · ${art.artist} — Obra original certificada`);
      const desc = escapeHtml(`${art.technique}, ${art.year}. Certificado vivo en Hedera: autenticidad, historial de dueños y regalías para la artista.`);
      const base = (process.env.PUBLIC_BASE_URL || '').replace(/\/$/, '');
      const tags = [
        `<meta property="og:type" content="article">`,
        `<meta property="og:url" content="${escapeHtml(`${base}${req.path}`)}">`,
        art.imageUrl ? `<meta property="og:image" content="${escapeHtml(art.imageUrl)}">` : '',
        `<meta name="twitter:card" content="summary_large_image">`,
      ].join('\n  ');
      html = html
        .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
        .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${title}">`)
        .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${desc}">`)
        .replace('</head>', `  ${tags}\n</head>`);
    }
  } catch {
    // Serve the plain page on any preview error.
  }
  res.type('html').send(html);
});

// Unknown routes: JSON for the API, the designed 404 page for everything else.
app.use('/api', (_req, res) => res.status(404).json({ error: 'No existe ese recurso.' }));
app.use((_req, res) => res.status(404).sendFile(path.join(publicDir, '404.html'), (err) => {
  if (err) res.status(404).type('text').send('Esta página no existe.');
}));

export default app;
