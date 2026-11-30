// Builds the blog: posts/*.md -> public/. Run with `node build.js`.
const fs = require('fs');
const matter = require('gray-matter');
const markdownIt = require('markdown-it');

const site = {
  title: "benc's blog",
  description: "Ben's personal blog. I write mostly about code, policy, and my life.",
  url: 'https://blog.benc.io',
};

const md = markdownIt({ html: true });

// Footnote definitions ([^n]: ...) sit at the end of each post. Render them the way
// gatsby-remark-numbered-footnotes did, so the existing CSS still applies.
function render(markdown) {
  const [body, ...defs] = markdown.split(/^\[\^(\w+)\]:/m);
  let html = md.render(
    body.replace(
      /\[\^(\w+)\]/g,
      '<sup id="fnref-$1"><a href="#fn-$1" class="footnote-ref">$1</a></sup>',
    ),
  );
  if (!defs.length) return html;
  html += '<div class="footnotes">\n<hr>\n<ol>\n';
  for (let i = 0; i < defs.length; i += 2) {
    const text = md.render(defs[i + 1].replace(/^[ \t]+/gm, '').trim());
    html += `<li id="fn-${defs[i]}">\n${text}<a href="#fnref-${defs[i]}" class="footnote-backref">↩</a>\n</li>\n`;
  }
  return html + '</ol>\n</div>\n';
}

const escape = (s) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
const formatDate = (d) =>
  d.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
// Matches Gatsby's old timeToRead, which (thanks to a sanitize-html typo) counted words in the HTML markup too.
function readingTime(html) {
  const words = require('lodash.words')(
    html.replace(/<\/?(img|sup|h1|h2)\b[^>]*>| (class|id)="[^"]*"/g, ''),
  );
  const minutes = Math.max(1, Math.round(words.length / 265));
  const cups = Math.round(minutes / 5);
  const icons = cups > 5 ? '🍱'.repeat(Math.round(cups / Math.E)) : '☕️'.repeat(cups || 1);
  return `${icons} ${minutes} min read`;
}

const posts = fs
  .readdirSync('posts')
  .filter((f) => f.endsWith('.md'))
  .map((file) => {
    const source = fs.readFileSync(`posts/${file}`, 'utf8');
    const { data, content } = matter(source);
    const html = render(content);
    const date = new Date(data.date);
    return {
      ...data,
      date,
      slug: file.replace(/\.md$/, ''),
      file,
      source,
      html,
      meta: `${formatDate(date)} • ${readingTime(html)}`,
    };
  })
  .sort((a, b) => b.date - a.date);

function page({ title, description = site.description, path, header, body }) {
  const fullTitle = title ? `${title} — ${site.title}` : site.title;
  const ogTitle = escape(title || site.title);
  const desc = escape(description);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no">
<title>${escape(fullTitle)}</title>
<meta name="description" content="${desc}">
<meta name="theme-color" content="#282c35">
<meta property="og:url" content="${site.url}${path}">
<meta property="og:title" content="${ogTitle}">
<meta property="og:description" content="${desc}">
<meta name="twitter:card" content="summary">
<meta name="twitter:creator" content="@bcoops222">
<meta name="twitter:title" content="${ogTitle}">
<meta name="twitter:description" content="${desc}">
<link rel="alternate" type="application/rss+xml" title="Ben Cooper's Blog" href="/rss.xml">
<link rel="icon" href="/favicon.ico">
<link rel="apple-touch-icon" href="/icon.png">
<link rel="stylesheet" href="/style.css">
</head>
<body class="light">
<div class="container">
<header class="site-header">${header}</header>
${body}
</div>
</body>
</html>
`;
}

const smallHeader = `<h3><a href="/">${escape(site.title)}</a></h3>`;
const externalLink = (href, text) =>
  `<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;

const index = page({
  path: '',
  header: `<h1><a href="/">${escape(site.title)}</a></h1>`,
  body: `<aside>
<div class="bio"><img src="/me.png" alt="Benjamin Cooper"><p><a href="https://twitter.com/bcoops222">Ben Cooper's</a> blog. <br> I write mostly about code, policy, and my life.</p></div>
</aside>
<main>
${posts
  .map(
    (p) => `<article>
<header><h3 class="post-link"><a href="/${p.slug}/" rel="bookmark">${escape(p.title)}</a></h3><small>${p.meta}</small></header>
<p>${p.spoiler}</p>
</article>`,
  )
  .join('\n')}
</main>
<footer class="site-footer">
<div class="rss">${externalLink('/rss.xml', 'rss')}</div>
${[
  externalLink('https://mobile.twitter.com/bcoops222', 'twitter'),
  externalLink('https://github.com/bencooper222', 'github'),
  externalLink('https://stackoverflow.com/users/5041889/ben-cooper', 'stack overflow'),
  externalLink('https://resume.benc.io', 'resume'),
].join(' • ')}
</footer>`,
});

const postPage = (p) =>
  page({
    title: p.title,
    description: p.spoiler,
    path: `/${p.slug}/`,
    header: smallHeader,
    body: `<main>
<article>
<header>
<h1 class="post-title">${escape(p.title)}</h1>
<p class="post-meta">${p.meta}</p>
</header>
<div>${p.html}</div>
<footer>
<p>${externalLink(
      `https://mobile.twitter.com/search?q=${encodeURIComponent(`${site.url}/${p.slug}/`)}`,
      'Discuss on Twitter',
    )} • ${externalLink(`https://github.com/bencooper222/benc-blog/edit/master/posts/${p.file}`, 'Edit on GitHub')}</p>
</footer>
</article>
</main>`,
  });

const cdata = (s) => `<![CDATA[${s}]]>`;
const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:content="http://purl.org/rss/1.0/modules/content/" version="2.0">
<channel>
<title>${cdata("Ben Cooper's Blog")}</title>
<description>${cdata(site.description)}</description>
<link>${site.url}</link>
<lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${posts
  .map((p) => {
    const url = `${site.url}/${p.slug}/`;
    const footer = `<div style="margin-top: 55px; font-style: italic;">(This is an article posted to my blog at blog.benc.io. You can read it online by <a href="${url}">clicking here</a>.)</div>`;
    return `<item>
<title>${cdata(p.title)}</title>
<description>${cdata(p.spoiler)}</description>
<link>${url}</link>
<guid isPermaLink="false">${url}</guid>
<pubDate>${p.date.toUTCString()}</pubDate>
<content:encoded>${escape(p.html.replace(/(href|src)="\//g, `$1="${site.url}/`) + footer)}</content:encoded>
</item>`;
  })
  .join('\n')}
</channel>
</rss>
`;

fs.rmSync('public', { recursive: true, force: true });
fs.cpSync('static', 'public', { recursive: true });
const write = (path, content) => {
  fs.mkdirSync(require('path').dirname(`public/${path}`), { recursive: true });
  fs.writeFileSync(`public/${path}`, content);
};
write('index.html', index);
write('rss.xml', rss);
write('404.html', page({ path: '/404/', header: smallHeader, body: '<main><h1>Nope.</h1></main>' }));
for (const p of posts) {
  write(`${p.slug}/index.html`, postPage(p));
  write(`${p.slug}.md`, p.source);
}
console.log(`Built ${posts.length} posts into public/`);
