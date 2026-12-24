import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SITE_URL } from '../src/utils/site.js';

const DIST = new URL('../dist/', import.meta.url);
export const read = (path) => readFileSync(new URL(path, DIST), 'utf8');
export const write = (path, text) => {
  const url = new URL(path, DIST);
  mkdirSync(new URL('.', url), { recursive: true });
  writeFileSync(url, text);
};

export const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Tags for <head>. Without a path the page gets no canonical address.
export const headTags = ({ title, description, path, type = 'website', data, noindex }) => {
  const url = path && SITE_URL + path;
  return [
    `<title>${escapeHtml(title)}</title>`,
    description && `<meta name="description" content="${escapeHtml(description)}">`,
    noindex && '<meta name="robots" content="noindex">',
    url && `<link rel="canonical" href="${url}">`,
    `<meta property="og:site_name" content="Vardhate">`,
    `<meta property="og:type" content="${type}">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    description && `<meta property="og:description" content="${escapeHtml(description)}">`,
    url && `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${SITE_URL}/assets/share.png">`,
    '<meta name="twitter:card" content="summary_large_image">',
    // "<" is escaped so that page text can never close the script tag
    data && `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
  ].filter(Boolean).join('\n  ');
};

export const breadcrumbs = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({
    '@type': 'ListItem', position: i + 1, name, item: SITE_URL + path
  }))
});

const appTemplate = read('index.html');

// A page that starts the interactive app. Its content is what crawlers read before JavaScript runs.
// Replacer functions keep "$" in the text literal.
export const appPage = ({ content, ...meta }) =>
  appTemplate
    .replace(/<title>.*?<\/title>/s, () => headTags(meta))
    .replace('<div id="root"></div>', () => `<div id="root">${content}</div>`);
