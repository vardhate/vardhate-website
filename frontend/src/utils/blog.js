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

export const formatDate = (date) =>
  new Date(`${date}${PUBLISH_TIME}`).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata'
  });

export const slugFromPath = (path = window.location.pathname) => {
  const match = path.match(/^\/blog\/([^/]+)\/?$/);
  return match ? match[1] : null;
};

export const isBlogPath = (path = window.location.pathname) => /^\/blog(\/|$)/.test(path);
