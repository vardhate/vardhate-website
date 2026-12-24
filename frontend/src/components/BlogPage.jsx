import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { formatDate, loadPublishedPosts, slugFromPath } from '../utils/blog';

const SITE_TITLE = document.title;

// **bold** is the only inline formatting. Everything is rendered as text, never as HTML.
const Inline = ({ text }) =>
  text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));

// Post format: blank line between blocks, "## " for a heading, "- " for list items.
const PostBody = ({ body }) =>
  body.split(/\n\s*\n/).map((block, i) => {
    if (block.startsWith('## ')) return <h3 key={i}>{block.slice(3)}</h3>;
    const lines = block.split('\n');
    if (lines.every(line => line.startsWith('- '))) {
      return <ul key={i}>{lines.map((line, j) => <li key={j}><Inline text={line.slice(2)} /></li>)}</ul>;
    }
    return <p key={i}><Inline text={block} /></p>;
  });

const PostMeta = ({ post }) => (
  <div className="blog-meta">
    {post.category && <span className="blog-category">{post.category}</span>}
    <time dateTime={post.date}>{formatDate(post.date)}</time>
    {post.minutes && <span>{post.minutes} min read</span>}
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
    document.title = post ? `${post.title} | VARDHATE` : 'Blog | VARDHATE';
    return () => { document.title = SITE_TITLE; };
  }, [post]);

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
          </>
        ) : (
          <p className="blog-note">This post is not available.</p>
        )}
      </article>
    );
  }

  if (posts.length === 0) return <p className="blog-note">The first post is coming soon.</p>;

  return (
    <div className="blog-grid">
      {posts.map(p => (
        <a key={p.slug} className="blog-card" href={`/blog/${p.slug}`} onClick={e => goTo(e, p.slug)}>
          <PostMeta post={p} />
          <h3>{p.title}</h3>
          <p>{p.excerpt}</p>
        </a>
      ))}
    </div>
  );
};

export default BlogPage;
