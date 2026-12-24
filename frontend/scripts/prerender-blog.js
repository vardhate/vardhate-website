// Runs after "vite build". Writes plain HTML for every post that is live at build time, plus
// sitemap.xml and robots.txt, so search engines and AI crawlers can read posts without JavaScript.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import {
  AI_NOTE, BLOG_DESCRIPTION, BLOG_TITLE, SITE_URL,
  bodyBlocks, formatDate, inlineParts, publishedPosts
} from '../src/utils/blog.js';

const DIST = new URL('../dist/', import.meta.url);
const read = (path) => readFileSync(new URL(path, DIST), 'utf8');
const write = (path, text) => writeFileSync(new URL(path, DIST), text);

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const inlineHtml = (text) =>
  inlineParts(text).map(part => {
    if (part.type === 'link') return `<a href="${escapeHtml(part.href)}">${escapeHtml(part.text)}</a>`;
    if (part.type === 'bold') return `<strong>${escapeHtml(part.text)}</strong>`;
    return escapeHtml(part.text);
  }).join('');

const bodyHtml = (body) =>
  bodyBlocks(body).map(block => {
    if (block.type === 'heading') return `<h2>${escapeHtml(block.text)}</h2>`;
    if (block.type === 'list') return `<ul>${block.items.map(item => `<li>${inlineHtml(item)}</li>`).join('')}</ul>`;
    return `<p>${inlineHtml(block.text)}</p>`;
  }).join('\n');

const template = read('index.html');

const page = ({ title, description, path, type, content, data }) => {
  const url = SITE_URL + path;
  const head = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}">`,
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:type" content="${type}">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${SITE_URL}/assets/vardhate_icon.png">`,
    // "<" is escaped so that post text can never close the script tag
    data && `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
  ].filter(Boolean).join('\n  ');
  // Replacer functions keep "$" in post text literal
  return template
    .replace(/<title>.*?<\/title>/s, () => head)
    .replace('<div id="root"></div>', () => `<div id="root">${content}</div>`);
};

const posts = publishedPosts(JSON.parse(read('blog-posts.json')));
for (const post of posts) {
  if (!/^[a-z0-9-]+$/.test(post.slug)) throw new Error(`Bad slug: ${post.slug}`);
}

mkdirSync(new URL('blog/', DIST), { recursive: true });
for (const post of posts) {
  const path = `/blog/${post.slug}`;
  write(`blog/${post.slug}.html`, page({
    title: `${post.title} | VARDHATE`,
    description: post.excerpt,
    path,
    type: 'article',
    content: `<article><p><a href="/blog">All posts</a></p><h1>${escapeHtml(post.title)}</h1><p><time datetime="${post.date}">${formatDate(post.date)}</time></p>${bodyHtml(post.body)}<p>${AI_NOTE}</p></article>`,
    data: {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.excerpt,
      datePublished: `${post.date}T09:00:00+05:30`,
      mainEntityOfPage: SITE_URL + path,
      author: { '@type': 'Organization', name: 'Vardhate', url: SITE_URL },
      publisher: { '@type': 'Organization', name: 'Vardhate', url: SITE_URL }
    }
  }));
}

write('blog.html', page({
  title: BLOG_TITLE,
  description: BLOG_DESCRIPTION,
  path: '/blog',
  type: 'website',
  content: `<h1>Vardhate Blog</h1>${posts.map(post => `<h2><a href="/blog/${post.slug}">${escapeHtml(post.title)}</a></h2><p>${escapeHtml(post.excerpt)}</p>`).join('\n')}`
}));

const urls = [
  `<url><loc>${SITE_URL}/</loc></url>`,
  `<url><loc>${SITE_URL}/blog</loc></url>`,
  ...posts.map(post => `<url><loc>${SITE_URL}/blog/${post.slug}</loc><lastmod>${post.date}</lastmod></url>`)
];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);

console.log(`Prerendered ${posts.length} blog post(s)`);
