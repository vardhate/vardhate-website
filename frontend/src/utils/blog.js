// Blog posts live in frontend/public/blog-posts.json.
// A post appears by itself at 9:00 AM India time on its "date".
const PUBLISH_TIME = 'T09:00:00+05:30';

// Reading the list from GitHub means a post merged into main shows up without a new deploy.
// The copy shipped with the site is the fallback.
const SOURCES = [
  'https://raw.githubusercontent.com/vardhate/vardhate-website/main/frontend/public/blog-posts.json',
  '/blog-posts.json'
];
const FETCH_TIMEOUT_MS = 5000;

const publishTime = (post) => new Date(`${post.date}${PUBLISH_TIME}`).getTime();

const isValid = (post) =>
  Boolean(post && post.slug && post.title && typeof post.body === 'string') && !Number.isNaN(publishTime(post));

export const publishedPosts = (posts, now = Date.now()) =>
  posts
    .filter(post => isValid(post) && publishTime(post) <= now)
    .sort((a, b) => publishTime(b) - publishTime(a));

const fetchPosts = async (url) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`${url} returned ${res.status}`);
    const posts = await res.json();
    if (!Array.isArray(posts)) throw new Error(`${url} is not a list of posts`);
    return posts;
  } finally {
    clearTimeout(timer);
  }
};

export async function loadPublishedPosts() {
  let lastError;
  for (const url of SOURCES) {
    try {
      return publishedPosts(await fetchPosts(url));
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

// Splits text into plain, **bold** and [label](https://...) parts. Other link types stay plain text.
export const inlineParts = (text) =>
  text.split(/(\*\*.+?\*\*|\[[^\]]+\]\(https:\/\/[^\s)]+\))/g).filter(Boolean).map(part => {
    const link = part.match(/^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)$/);
    if (link) return { type: 'link', text: link[1], href: link[2] };
    if (/^\*\*.+\*\*$/.test(part)) return { type: 'bold', text: part.slice(2, -2) };
    return { type: 'text', text: part };
  });

// Post format: blank line between blocks, "## " for a heading, "- " for list items.
export const bodyBlocks = (body) =>
  body.split(/\n\s*\n/).map(block => {
    if (block.startsWith('## ')) return { type: 'heading', text: block.slice(3) };
    const lines = block.split('\n');
    if (lines.every(line => line.startsWith('- '))) return { type: 'list', items: lines.map(line => line.slice(2)) };
    return { type: 'paragraph', text: block };
  });

// The posts shown under an article: the closest matches by category, then the newest
export const relatedPosts = (post, posts) => {
  const others = posts.filter(p => p.slug !== post.slug);
  return [...others.filter(p => p.category === post.category), ...others.filter(p => p.category !== post.category)].slice(0, 3);
};

export const BLOG_TITLE = 'Blog: AI Tools, Ads and Consumer Psychology | VARDHATE';
export const BLOG_DESCRIPTION =
  'Practical guides from Vardhate on AI tools, video editing, ads and consumer psychology for businesses in India.';
export const AI_NOTE = 'Written with AI assistance.';

export const formatDate = (date) =>
  new Date(`${date}${PUBLISH_TIME}`).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata'
  });

export const slugFromPath = (path = window.location.pathname) => {
  const match = path.match(/^\/blog\/([^/]+)\/?$/);
  return match ? match[1] : null;
};

export const isBlogPath = (path = window.location.pathname) => /^\/blog(\/|$)/.test(path);
