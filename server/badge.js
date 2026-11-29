// Dynamic SVG verification badge (shields.io style) for galleries to embed next to an artwork.
const escapeXml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

// Rough text width for 11px sans-serif (good enough for a badge).
const textWidth = (s) => Math.ceil([...s].length * 6.6) + 12;

export function badgeSvg({ ok, title, theme = 'light' }) {
  const left = 'Sello';
  const right = ok ? `✓ Original${title ? ` · ${title}` : ''}` : '✗ No verificado';
  const lw = textWidth(left);
  const rw = Math.min(textWidth(right), 260);
  const w = lw + rw;
  const leftBg = theme === 'dark' ? '#f6f1e8' : '#1a1614';
  const leftFg = theme === 'dark' ? '#1a1614' : '#f6f1e8';
  const rightBg = ok ? '#6b1f3a' : '#b42318';
  const label = ok ? `Obra original certificada por Sello en Hedera: ${title || ''}` : 'Certificado no verificado por Sello';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="22" role="img" aria-label="${escapeXml(label)}">
  <title>${escapeXml(label)}</title>
  <clipPath id="r"><rect width="${w}" height="22" rx="4"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${lw}" height="22" fill="${leftBg}"/>
    <rect x="${lw}" width="${rw}" height="22" fill="${rightBg}"/>
  </g>
  <g font-family="Inter,Segoe UI,Helvetica,Arial,sans-serif" font-size="11" font-weight="600">
    <text x="${lw / 2}" y="15" fill="${leftFg}" text-anchor="middle">${escapeXml(left)}</text>
    <text x="${lw + 6}" y="15" fill="#fff" textLength="${rw - 12}" lengthAdjust="spacingAndGlyphs">${escapeXml(right)}</text>
  </g>
</svg>`;
}
