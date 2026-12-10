const paths = {
  play: '<path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M8 5h2v14H8zm6 0h2v14h-2z" fill="currentColor"/>',
  next: '<path d="m7 5 8 7-8 7m10-14v14"/>',
  folder: '<path d="M3 7V5.5A1.5 1.5 0 0 1 4.5 4h5l2 3H20a1 1 0 0 1 1 1v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/><path d="M3 9h18"/>',
  download: '<path d="M12 3v11m-4-4 4 4 4-4M4 16v4h16v-4"/>',
  library: '<path d="M3 4h4v16H3zm7 0h4v16h-4zm6 2 3-1 3 14-3 1z"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  'arrow-right': '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  'arrow-down': '<path d="M12 4v15m-6-6 6 6 6-6"/>',
  external: '<path d="M14 4h6v6m0-6-10 10m9-1v6H5V5h6"/>',
  network: '<circle cx="5" cy="12" r="2.5"/><circle cx="18" cy="5" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m7.2 10.8 8.6-4.6m-8.6 7 8.6 4.6"/>',
  code: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-14-2 18"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
  brief: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4M9 12h6m-6 4h6"/>',
  records: '<path d="M5 3h14v15H5zM8 21h14V7M8 7h8m-8 4h8m-8 3h4"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  unlink: '<path d="m8.5 15.5-1 1a3.5 3.5 0 0 1-5-5l4-4m9 1 1-1a3.5 3.5 0 0 1 5 5l-4 4M9 5l1 3m6 7 3 1M5 3l16 18"/>',
  link: '<path d="m9 15 6-6m-3-2 2-2a4 4 0 0 1 6 6l-3 3m-5 3-2 2a4 4 0 0 1-6-6l3-3"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
  dot: '<circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  refresh: '<path d="M20 9a8 8 0 1 0 0 7m0-13v6h-6"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4"/>',
  scope: '<circle cx="12" cy="12" r="6"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
};

export function icon(name, size = 16) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name] || ''}</svg>`;
}

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function html(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => entities[char]);
}

export function webLink(url, label, className = '') {
  try {
    const parsed = new URL(url);
    if (['https:', 'http:'].includes(parsed.protocol)) {
      return `<a class="${className}" href="${html(parsed.href)}" target="_blank" rel="noreferrer">${html(label)} ${icon('external', 13)}</a>`;
    }
  } catch { /* Imported records may have no published URL. */ }
  return `<span class="${className}">${html(label)}</span>`;
}

export function plural(count, unit) {
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
}

export function duration(ms) {
  const value = Number(ms);
  if (!Number.isFinite(value)) return '';
  return `${value.toLocaleString('en-US', { maximumFractionDigits: value < 10 ? 2 : 1 })} ms`;
}
