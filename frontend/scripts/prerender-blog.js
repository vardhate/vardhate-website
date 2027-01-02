// Runs after "vite build" and before prerender-pages.js. Writes plain HTML for every post that is live at build time, plus
// sitemap.xml and robots.txt, so search engines and AI crawlers can read posts without JavaScript.
import {
  AI_NOTE, BLOG_DESCRIPTION, BLOG_TITLE,
  bodyBlocks, formatDate, inlineParts, publishedPosts, relatedPosts
} from '../src/utils/blog.js';
import { AREAS, areaPath } from '../src/utils/areas.js';
import { SERVICES, SITE_URL, serviceForCategory } from '../src/utils/site.js';
import { appPage, breadcrumbs, escapeHtml, read, write } from './page-template.js';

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

const relatedHtml = (post, posts) => {
  const service = serviceForCategory(post.category);
  const links = [
    ...relatedPosts(post, posts).map(p => [`/blog/${p.slug}`, p.title]),
    [`/services/${service.slug}`, `Our service: ${service.name}`]
  ];
  return `<h2>Read next</h2><ul>${links.map(([href, text]) => `<li><a href="${href}">${escapeHtml(text)}</a></li>`).join('')}</ul>`;
};

const posts = publishedPosts(JSON.parse(read('blog-posts.json')));
for (const post of posts) {
  if (!/^[a-z0-9-]+$/.test(post.slug)) throw new Error(`Bad slug: ${post.slug}`);
}

for (const post of posts) {
  const path = `/blog/${post.slug}`;
  write(`blog/${post.slug}.html`, appPage({
    title: `${post.title} | VARDHATE`,
    description: post.excerpt,
    path,
    type: 'article',
    content: `<article><p><a href="/blog">All posts</a></p><h1>${escapeHtml(post.title)}</h1><p><time datetime="${post.date}">${formatDate(post.date)}</time></p>${bodyHtml(post.body)}<p>${AI_NOTE}</p>${relatedHtml(post, posts)}</article>`,
    data: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BlogPosting',
          headline: post.title,
          description: post.excerpt,
          image: `${SITE_URL}/assets/share.png`,
          datePublished: `${post.date}T09:00:00+05:30`,
          mainEntityOfPage: SITE_URL + path,
          author: { '@type': 'Organization', name: 'Vardhate', url: `${SITE_URL}/about` },
          publisher: { '@id': `${SITE_URL}/#business` }
        },
        breadcrumbs([['Home', '/'], ['Blog', '/blog'], [post.title, path]])
      ]
    }
  }));
}

write('blog.html', appPage({
  title: BLOG_TITLE,
  description: BLOG_DESCRIPTION,
  path: '/blog',
  type: 'website',
  content: `<h1>Vardhate Blog</h1><p>${BLOG_DESCRIPTION}</p>${posts.map(post => `<h2><a href="/blog/${post.slug}">${escapeHtml(post.title)}</a></h2><p>${escapeHtml(post.excerpt)}</p>`).join('\n')}`
}));

// Served for /blog/<slug> when a post went live after the last deploy. The app fills in the rest.
write('blog-post.html', appPage({ title: 'Vardhate Blog', content: '' }));

const urls = [
  ...['/', '/services', ...SERVICES.map(s => `/services/${s.slug}`), ...AREAS.map(areaPath), '/pricing', '/results', '/about', '/contact', '/blog']
    .map(path => `<url><loc>${SITE_URL}${path}</loc></url>`),
  ...posts.map(post => `<url><loc>${SITE_URL}/blog/${post.slug}</loc><lastmod>${post.date}</lastmod></url>`)
];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);

console.log(`Prerendered ${posts.length} blog post(s)`);
