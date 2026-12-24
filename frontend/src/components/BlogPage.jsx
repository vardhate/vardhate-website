import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  AI_NOTE, BLOG_DESCRIPTION, BLOG_TITLE,
  bodyBlocks, formatDate, inlineParts, loadPublishedPosts, relatedPosts, slugFromPath
} from '../utils/blog';
import { HOME_DESCRIPTION, HOME_TITLE, SITE_URL, serviceForCategory } from '../utils/site';

// Everything is rendered as text, never as HTML.
const Inline = ({ text }) =>
  inlineParts(text).map((part, i) => {
    if (part.type === 'link') return <a key={i} href={part.href} target="_blank" rel="noopener noreferrer">{part.text}</a>;
    if (part.type === 'bold') return <strong key={i}>{part.text}</strong>;
    return part.text;
  });

const PostBody = ({ body }) =>
  bodyBlocks(body).map((block, i) => {
    if (block.type === 'heading') return <h2 key={i}>{block.text}</h2>;
    if (block.type === 'list') return <ul key={i}>{block.items.map((item, j) => <li key={j}><Inline text={item} /></li>)}</ul>;
    return <p key={i}><Inline text={block.text} /></p>;
  });

// Creates or updates one tag in <head>; a null value removes it.
const setHeadTag = (selector, tag, attributes) => {
  const existing = document.head.querySelector(selector);
  if (!attributes) {
    existing?.remove();
    return;
  }
  const element = existing || document.head.appendChild(document.createElement(tag));
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
};

const setPageMeta = ({ title, description, path, hidden }) => {
  document.title = title;
  setHeadTag('meta[name="description"]', 'meta', description && { name: 'description', content: description });
  setHeadTag('link[rel="canonical"]', 'link', path && { rel: 'canonical', href: SITE_URL + path });
  setHeadTag('meta[name="robots"]', 'meta', hidden && { name: 'robots', content: 'noindex' });
};

const PostMeta = ({ post }) => (
  <div className="blog-meta">
    {post.category && <span className="blog-category">{post.category}</span>}
    <time dateTime={post.date}>{formatDate(post.date)}</time>
    {post.minutes && <span>{post.minutes} min read</span>}
  </div>
);

const RelatedLinks = ({ post, posts, goTo }) => {
  const related = relatedPosts(post, posts);
  const service = serviceForCategory(post.category);
  return (
    <nav aria-label="Related">
      <h2>Read next</h2>
      <ul>
        {related.map(p => (
          <li key={p.slug}><a href={`/blog/${p.slug}`} onClick={e => goTo(e, p.slug)}>{p.title}</a></li>
        ))}
        <li><a href={`/services/${service.slug}`}>Our service: {service.name}</a></li>
      </ul>
    </nav>
  );
};

const BlogIntro = () => (
  <div className="blog-intro">
    <h1>Vardhate Blog</h1>
    <p>{BLOG_DESCRIPTION}</p>
  </div>
);

const BlogPage = () => {
  const [posts, setPosts] = useState(null);
  const [failed, setFailed] = useState(false);
  const [slug, setSlug] = useState(slugFromPath);

  useEffect(() => {
    let active = true;
    loadPublishedPosts()
      .then(list => active && setPosts(list))
      .catch(() => active && setFailed(true));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const syncSlug = () => setSlug(slugFromPath());
    window.addEventListener('popstate', syncSlug);
    return () => window.removeEventListener('popstate', syncSlug);
  }, []);

  const post = slug && posts ? posts.find(p => p.slug === slug) : null;

  useEffect(() => {
    if (!posts) return;
    if (post) setPageMeta({ title: `${post.title} | VARDHATE`, description: post.excerpt, path: `/blog/${post.slug}` });
    else if (slug) setPageMeta({ title: 'Post not available | VARDHATE', hidden: true });
    else setPageMeta({ title: BLOG_TITLE, description: BLOG_DESCRIPTION, path: '/blog' });
  }, [posts, post, slug]);

  useEffect(() => () => setPageMeta({ title: HOME_TITLE, description: HOME_DESCRIPTION, path: '/' }), []);

  const goTo = (event, nextSlug) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return; // let the browser open a new tab
    event.preventDefault();
    window.history.pushState({}, '', nextSlug ? `/blog/${nextSlug}` : '/blog');
    setSlug(nextSlug);
    document.querySelector('.room-stage-viewport')?.scrollTo(0, 0);
  };

  if (failed) return <p className="blog-note">The blog could not be loaded. Please refresh the page.</p>;
  if (!posts) return <p className="blog-note">Loading posts...</p>;

  if (slug) {
    return (
      <article className="blog-article">
        <a className="blog-back" href="/blog" onClick={e => goTo(e, null)}>
          <ArrowLeft size={16} /> All posts
        </a>
        {post ? (
          <>
            <PostMeta post={post} />
            <h1>{post.title}</h1>
            <PostBody body={post.body} />
            <p className="blog-ai-note">{AI_NOTE}</p>
            <RelatedLinks post={post} posts={posts} goTo={goTo} />
          </>
        ) : (
          <p className="blog-note">This post is not available.</p>
        )}
      </article>
    );
  }

  if (posts.length === 0) return <><BlogIntro /><p className="blog-note">The first post is coming soon.</p></>;

  return (
    <>
      <BlogIntro />
      <div className="blog-grid">
        {posts.map(p => (
          <a key={p.slug} className="blog-card" href={`/blog/${p.slug}`} onClick={e => goTo(e, p.slug)}>
            <PostMeta post={p} />
            <h2>{p.title}</h2>
            <p>{p.excerpt}</p>
          </a>
        ))}
      </div>
    </>
  );
};

export default BlogPage;
